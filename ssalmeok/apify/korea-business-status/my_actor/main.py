from __future__ import annotations

import json
import os
import re
from pathlib import Path
from urllib.parse import unquote

import httpx
from apify import Actor

STATUS_URL = "https://api.odcloud.kr/api/nts-businessman/v1/status"
BATCH = 100
STATUS_EN = {"01": "Active", "02": "Suspended", "03": "Closed"}
TAX_TYPE_EN = {
    "01": "VAT general taxpayer",
    "02": "VAT simplified taxpayer",
    "03": "VAT special-case taxpayer",
    "04": "VAT-exempt business",
    "05": "Non-profit or public body without taxable business",
    "06": "Organization with a unique number (non-business)",
    "07": "VAT simplified taxpayer (issues tax invoices)",
}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15081808/openapi.do and paste the 'Decoding' key into serviceKey."
)


class NtsError(RuntimeError):
    pass


def clean_brn(v: str) -> str:
    return re.sub(r"\D", "", str(v))


def brn_checksum_ok(brn: str) -> bool:
    if len(brn) != 10 or not brn.isdigit():
        return False
    weights = [1, 3, 7, 1, 3, 7, 1, 3, 5]
    total = sum(int(brn[i]) * weights[i] for i in range(9))
    total += (int(brn[8]) * 5) // 10
    return (10 - total % 10) % 10 == int(brn[9])


def fmt_brn(brn: str) -> str:
    return f"{brn[:3]}-{brn[3:5]}-{brn[5:]}" if len(brn) == 10 else brn


def iso(v: str | None) -> str | None:
    v = (v or "").strip()
    return f"{v[:4]}-{v[4:6]}-{v[6:8]}" if len(v) == 8 and v.isdigit() else None


def normalize(raw: dict, original: str) -> dict:
    brn = raw.get("b_no") or clean_brn(original)
    stt = (raw.get("b_stt_cd") or "").strip()
    tax = (raw.get("tax_type_cd") or "").strip()
    registered = not (raw.get("tax_type") or "").startswith("국세청에 등록되지 않은")
    return {
        "input": original,
        "businessNumber": brn,
        "businessNumberFormatted": fmt_brn(brn),
        "checksumValid": brn_checksum_ok(brn),
        "registered": registered and bool(stt or tax),
        "status": STATUS_EN.get(stt) or ("Not registered" if not registered else None),
        "statusCode": stt or None,
        "statusKo": (raw.get("b_stt") or "").strip() or None,
        "taxType": TAX_TYPE_EN.get(tax),
        "taxTypeCode": tax or None,
        "taxTypeKo": (raw.get("tax_type") or "").strip() or None,
        "closedOn": iso(raw.get("end_dt")),
        "taxTypeChangedOn": iso(raw.get("tax_type_change_dt")),
        "eInvoiceAppliedOn": iso(raw.get("invoice_apply_dt")),
        "isUnitTaxation": (raw.get("utcc_yn") or "").upper() == "Y",
        "previousTaxTypeKo": (raw.get("rbf_tax_type") or "").strip() or None,
    }


def invalid_row(original: str, reason: str) -> dict:
    brn = clean_brn(original)
    return {"input": original, "businessNumber": brn, "businessNumberFormatted": fmt_brn(brn),
            "checksumValid": False, "registered": False, "status": "Invalid number", "error": reason}


class NtsClient:
    def __init__(self, key: str, client: httpx.Client | None = None):
        key = key.strip()
        self.key = unquote(key) if "%" in key else key
        self.http = client or httpx.Client(timeout=30)

    def status(self, brns: list[str]) -> list[dict]:
        last = None
        for _ in range(3):
            try:
                res = self.http.post(STATUS_URL, params={"serviceKey": self.key, "returnType": "JSON"}, json={"b_no": brns})
                break
            except httpx.HTTPError as e:
                last = e
        else:
            raise NtsError(f"network error: {last}")
        try:
            data = res.json()
        except ValueError:
            raise NtsError(f"HTTP {res.status_code}: {res.text[:120]}")
        if data.get("status_code") != "OK":
            raise NtsError(f"SERVICE_KEY {data.get('msg') or data}" if res.status_code in (401, 403) or data.get("code") in (-4, -401)
                           else f"HTTP {res.status_code}: {data.get('msg') or data.get('status_code')}")
        return data.get("data") or []


SAMPLE_FILE = Path(__file__).with_name("sample_data.json")


async def push_samples(reason: str) -> None:
    rows = json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))
    await Actor.push_data({
        "type": "info",
        "message": (f"Sample mode: {reason} The next {len(rows)} rows are real results from a 2026-12-15 snapshot "
                    "of the official API (active, closed and unregistered numbers), so you can see the output format. Add your "
                    "free data.go.kr key (serviceKey input, see README) to check your own numbers."),
    })
    await Actor.push_data([{**r, "_sample": True} for r in rows])
    await Actor.set_status_message(f"Sample mode: returned {len(rows)} sample records. Add a free data.go.kr key for live checks.")


def make_client(key: str) -> NtsClient:
    fixtures = os.environ.get("KTA_FIXTURES")
    if fixtures:
        from tests.mock_nts import mock_client

        return NtsClient(key, mock_client(fixtures))
    return NtsClient(key)


async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await push_samples(f"no data.go.kr service key was given. {KEY_HELP}")
            return
        numbers = [str(n) for n in (inp.get("businessNumbers") or []) if str(n).strip()]
        if not numbers:
            await Actor.fail(status_message="Add at least one Korean business registration number (10 digits, e.g. 124-81-00998).")
            return
        valid: dict[str, str] = {}
        rows: list[dict] = []
        for n in numbers:
            brn = clean_brn(n)
            if len(brn) != 10:
                rows.append(invalid_row(n, "must be 10 digits"))
            elif not brn_checksum_ok(brn) and not inp.get("skipChecksum"):
                rows.append(invalid_row(n, "check digit does not match (typo?)"))
            else:
                valid.setdefault(brn, n)
        client = make_client(key)
        brns = list(valid)
        try:
            for i in range(0, len(brns), BATCH):
                for raw in client.status(brns[i:i + BATCH]):
                    rows.append(normalize(raw, valid.get(raw.get("b_no"), raw.get("b_no"))))
        except NtsError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg or "인증키" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg}).")
                return
            await Actor.fail(status_message=msg)
            return
        if rows:
            await Actor.push_data(rows, charged_event_name="check")
        active = sum(1 for r in rows if r.get("status") == "Active")
        await Actor.set_status_message(f"Checked {len(rows)} numbers: {active} active")

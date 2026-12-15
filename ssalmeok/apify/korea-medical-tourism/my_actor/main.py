from __future__ import annotations

import json
import os
from pathlib import Path

import httpx
from apify import Actor

from .kto import KtoApiError, KtoClient, iso_time, items_of, num, s

SERVICE = "MdclTursmService"
LANGS = {"en": "ENG", "ja": "JPN", "zh-CN": "CHS", "ru": "RUS"}
OPERATIONS = {"area": "areaBasedList", "nearby": "locationBasedList", "keyword": "searchKeyword"}
SKIP = {"contentid", "contentId", "contenttypeid", "title", "addr1", "addr2", "baseAddr", "detailAddr",
        "zipcode", "zipCd", "mapx", "mapy", "mapX", "mapY", "tel", "firstimage", "firstimage2", "orgImage",
        "thumbImage", "cpyrhtDivCd", "lDongRegnCd", "lDongSignguCd", "createdtime", "modifiedtime", "regDt",
        "mdfcnDt", "mlevel", "dist", "langDivCd"}
MEDICAL_FIELDS = {
    "mdclTursmDivInfo": "facilityCategory",
    "insttDevInfo": "institutionType",
    "mainMdlcSubjInfo": "mainSpecialties",
    "specProcMdlcInfo": "specialTreatments",
    "svcLangInfo": "languagesSupported",
    "onlineRsvtPsblYn": "onlineBooking",
    "coorResidYn": "internationalCoordinator",
    "specFcltyInfo": "foreignPatientFacilities",
    "gdsCnselCn": "consultationContact",
    "hmpgInfo": "website",
    "prSnsInfo": "socialMedia",
    "corprHsptlInfo": "partnerHospitals",
    "trtmntGdsKndInfo": "treatmentPackages",
    "histrCn": "history",
}


def pick(raw: dict, *keys: str):
    for k in keys:
        if s(raw.get(k)):
            return raw.get(k)
    return None


def medical_details(raw: dict) -> dict:
    out: dict = {}
    for k, name in MEDICAL_FIELDS.items():
        v = s(raw.get(k))
        if v is None:
            continue
        if name in ("languagesSupported", "mainSpecialties"):
            out[name] = [x.strip() for x in v.split(",") if x.strip()]
        elif name in ("onlineBooking", "internationalCoordinator"):
            out[name] = v.upper() == "Y"
        else:
            out[name] = v
    rest = {k: v for k, v in raw.items() if k not in MEDICAL_FIELDS and k not in ("contentId", "langDivCd") and s(v)}
    if rest:
        out["other"] = rest
    return out


KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15143913/openapi.do and paste the 'Decoding' key into serviceKey."
)


def normalize(raw: dict, language: str) -> dict:
    row = {
        "contentId": s(pick(raw, "contentId", "contentid")),
        "language": language,
        "name": s(raw.get("title")),
        "address": s(pick(raw, "baseAddr", "addr1")),
        "addressDetail": s(pick(raw, "detailAddr", "addr2")),
        "zipcode": s(pick(raw, "zipCd", "zipcode")),
        "latitude": num(pick(raw, "mapY", "mapy")),
        "longitude": num(pick(raw, "mapX", "mapx")),
        "distanceMeters": num(raw.get("dist")),
        "tel": s(raw.get("tel")),
        "imageUrl": s(pick(raw, "orgImage", "firstimage")),
        "thumbnailUrl": s(pick(raw, "thumbImage", "firstimage2")),
        "imageLicense": s(raw.get("cpyrhtDivCd")),
        "regionCode": s(raw.get("lDongRegnCd")),
        "districtCode": s(raw.get("lDongSignguCd")),
        "createdAt": iso_time(s(pick(raw, "regDt", "createdtime"))),
        "modifiedAt": iso_time(s(pick(raw, "mdfcnDt", "modifiedtime"))),
    }
    extra = {k: v for k, v in raw.items() if k not in SKIP and s(v)}
    if extra:
        row["attributes"] = extra
    return row


def build_params(inp: dict) -> dict:
    mode = inp.get("mode", "area")
    params: dict = {
        "arrange": inp.get("sort", "C"),
        "lDongRegnCd": inp.get("regionCode"),
        "lDongSignguCd": inp.get("districtCode") if inp.get("regionCode") else None,
    }
    if inp.get("onlyWithImage"):
        params["arrange"] = {"A": "O", "C": "Q", "D": "R", "E": "S"}.get(params["arrange"], "Q")
    if mode == "keyword":
        if not inp.get("keyword"):
            raise ValueError("mode 'keyword' needs the keyword input")
        params["keyword"] = inp["keyword"]
    elif mode == "nearby":
        if inp.get("latitude") is None or inp.get("longitude") is None:
            raise ValueError("mode 'nearby' needs latitude and longitude")
        params["mapX"] = inp["longitude"]
        params["mapY"] = inp["latitude"]
        params["radius"] = min(int(inp.get("radiusMeters", 5000)), 20000)
    elif mode != "area":
        raise ValueError(f"unknown mode '{mode}'")
    return params


def details(client: KtoClient, content_id: str) -> dict:
    out: dict = {}
    common = items_of(client.call("detailCommon", {"contentId": content_id}))
    if common:
        c = common[0]
        out["overview"] = s((c.get("overview") or "").replace("<br />", "\n").replace("<br>", "\n"))
        out["homepage"] = s(c.get("homepage"))
        out["telName"] = s(c.get("telname"))
    try:
        med = items_of(client.call("detailMdclTursm", {"contentId": content_id}))
    except KtoApiError as e:
        Actor.log.debug(f"detailMdclTursm skipped: {e}")
        med = []
    if med:
        out["medical"] = medical_details(med[0])
    try:
        intro = items_of(client.call("detailIntro", {"contentId": content_id}))
    except KtoApiError as e:
        Actor.log.debug(f"detailIntro skipped: {e}")
        intro = []
    if intro:
        info = {k: v for k, v in intro[0].items() if k not in ("contentId", "contentid", "langDivCd") and s(v) and v != "0"}
        if info:
            out["intro"] = info
    return out


def make_client(key: str, language: str) -> KtoClient:
    base = {"langDivCd": LANGS[language]}
    fixtures = os.environ.get("KTA_FIXTURES")
    if fixtures:
        from tests.mock import mock_transport

        return KtoClient(key, SERVICE, base, client=httpx.Client(transport=mock_transport(fixtures)))
    return KtoClient(key, SERVICE, base)



SAMPLE_FILE = Path(__file__).with_name("sample_data.json")


async def push_samples(reason: str) -> None:
    rows = json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))
    await Actor.push_data({
        "type": "info",
        "message": (f"Sample mode: {reason} The next {len(rows)} rows are real records from a 2026-12-15 snapshot "
                    "of the official API, so you can see the output format. Add your free data.go.kr key "
                    "(serviceKey input, see README) to get live, complete data."),
    })
    await Actor.push_data([{**r, "_sample": True} for r in rows])
    await Actor.set_status_message(f"Sample mode: returned {len(rows)} sample records. Add a free data.go.kr key for live data.")

async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await push_samples(f"no data.go.kr service key was given. {KEY_HELP}")
            return
        language = inp.get("language", "en")
        if language not in LANGS:
            await Actor.fail(status_message=f"language must be one of {list(LANGS)}")
            return
        mode = inp.get("mode", "area")
        limit = int(inp.get("maxItems", 100))
        with_details = bool(inp.get("includeDetails"))
        event = "facility-with-details" if with_details else "facility"
        try:
            params = build_params(inp)
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return
        client = make_client(key, language)
        Actor.log.info(f"mode={mode} language={language} limit={limit} details={with_details}")
        count = 0
        try:
            for raw in client.iter_list(OPERATIONS[mode], params, limit):
                row = normalize(raw, language)
                if with_details and row["contentId"]:
                    row.update(details(client, row["contentId"]))
                result = await Actor.push_data(row, charged_event_name=event)
                count += 1
                if result and result.event_charge_limit_reached:
                    break
        except KtoApiError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg.split(':', 1)[-1].strip()}).")
                return
            await Actor.fail(status_message=msg)
            return
        await Actor.set_status_message(f"Saved {count} facilities")

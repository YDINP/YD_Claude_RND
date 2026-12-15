from __future__ import annotations

import time
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from typing import Any, Iterator
from urllib.parse import unquote

import httpx


class DataGoKrError(RuntimeError):
    pass


def normalize_key(key: str) -> str:
    key = key.strip()
    return unquote(key) if "%" in key else key


def s(v: Any) -> str | None:
    if v is None:
        return None
    v = str(v).strip()
    return v or None


def num(v: Any) -> float | None:
    try:
        return float(v) if v not in (None, "") else None
    except (TypeError, ValueError):
        return None


def iso_date(v: str | None) -> str | None:
    v = s(v)
    if not v or len(v) < 8:
        return None
    return f"{v[0:4]}-{v[4:6]}-{v[6:8]}"


def _xml_text(text: str, tag: str) -> str | None:
    start = text.find(f"<{tag}>")
    if start < 0:
        return None
    end = text.find(f"</{tag}>", start)
    return text[start + len(tag) + 2:end].strip()


def parse_body(text: str, status: int) -> dict:
    """Return {"items": [...], "totalCount": int} from a JSON or XML data.go.kr response."""
    text = text.strip()
    if text.startswith("{"):
        import json

        data = json.loads(text)
        err = data.get("OpenAPI_ServiceResponse", {}).get("cmmMsgHeader")
        if err:
            raise DataGoKrError(f"{err.get('errMsg')} ({err.get('returnAuthMsg')})")
        if status >= 400:
            raise DataGoKrError(f"HTTP {status}")
        resp = data.get("response", data)
        header = resp.get("header", {})
        code = header.get("resultCode")
        if code not in ("00", "000", "0000", None):
            raise DataGoKrError(f"{code} {header.get('resultMsg')}")
        body = resp.get("body", {}) or {}
        items = body.get("items")
        if isinstance(items, dict):
            items = items.get("item")
        if items in (None, ""):
            items = []
        if isinstance(items, dict):
            items = [items]
        return {"items": items, "totalCount": int(body.get("totalCount") or 0)}
    if "<OpenAPI_ServiceResponse>" in text or "<cmmMsgHeader>" in text:
        raise DataGoKrError(f"{_xml_text(text, 'returnAuthMsg') or _xml_text(text, 'errMsg') or 'error'}")
    if not text.startswith("<"):
        raise DataGoKrError(f"HTTP {status}: {text[:120]}")
    root = ET.fromstring(text)
    code = root.findtext(".//header/resultCode")
    if code not in ("00", "000", "0000", None):
        raise DataGoKrError(f"{code} {root.findtext('.//header/resultMsg')}")
    items = [{child.tag: (child.text or "") for child in it} for it in root.findall(".//items/item")]
    return {"items": items, "totalCount": int(root.findtext(".//body/totalCount") or 0)}


@dataclass
class DataGoKrClient:
    service_key: str
    base_url: str
    base_params: dict | None = None
    timeout: float = 30.0
    client: httpx.Client | None = None

    def __post_init__(self) -> None:
        self.service_key = normalize_key(self.service_key)
        self._http = self.client or httpx.Client(timeout=self.timeout)

    def call(self, operation: str, params: dict) -> dict:
        query = {"serviceKey": self.service_key, **(self.base_params or {}),
                 **{k: v for k, v in params.items() if v not in (None, "")}}
        url = f"{self.base_url}/{operation}"
        last: Exception | None = None
        for _ in range(3):
            try:
                res = self._http.get(url, params=query)
                break
            except httpx.HTTPError as e:
                last = e
        else:
            raise DataGoKrError(f"network error calling {operation}: {last}")
        for wait in (1.5, 3, 6, None):
            try:
                return parse_body(res.text, res.status_code)
            except DataGoKrError as e:
                if wait is None or not ("PER_SECOND" in str(e) or "초당" in str(e)):
                    raise DataGoKrError(f"{operation}: {e}") from None
            time.sleep(wait)
            res = self._http.get(url, params=query)

    def iter_list(self, operation: str, params: dict, limit: int, page_size: int = 100) -> Iterator[dict]:
        page, sent = 1, 0
        while sent < limit:
            body = self.call(operation, {**params, "numOfRows": page_size, "pageNo": page})
            if not body["items"]:
                return
            for it in body["items"]:
                yield it
                sent += 1
                if sent >= limit:
                    return
            if page * page_size >= body["totalCount"]:
                return
            page += 1

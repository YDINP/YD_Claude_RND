from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Iterator
from urllib.parse import unquote

import httpx

BASE = "https://apis.data.go.kr/B551011"


class KtoApiError(RuntimeError):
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
    if not v or len(v) < 8:
        return None
    return f"{v[0:4]}-{v[4:6]}-{v[6:8]}"


def iso_time(v: str | None) -> str | None:
    if not v or len(v) < 14:
        return iso_date(v)
    return f"{v[0:4]}-{v[4:6]}-{v[6:8]}T{v[8:10]}:{v[10:12]}:{v[12:14]}+09:00"


def items_of(body: dict) -> list[dict]:
    items = body.get("items")
    if not items or not isinstance(items, dict):
        return []
    item = items.get("item")
    if item is None:
        return []
    return item if isinstance(item, list) else [item]


def _xml_reason(text: str) -> str | None:
    for tag in ("returnAuthMsg", "errMsg", "resultMsg"):
        start = text.find(f"<{tag}>")
        if start >= 0:
            end = text.find(f"</{tag}>", start)
            return text[start + len(tag) + 2:end].strip()
    return None


@dataclass
class KtoClient:
    service_key: str
    service: str
    base_params: dict | None = None
    timeout: float = 30.0
    client: httpx.Client | None = None

    def __post_init__(self) -> None:
        self.service_key = normalize_key(self.service_key)
        self._http = self.client or httpx.Client(timeout=self.timeout)

    def call(self, operation: str, params: dict) -> dict:
        query = {
            "serviceKey": self.service_key,
            "MobileOS": "ETC",
            "MobileApp": "ApifyKoreaData",
            "_type": "json",
            **(self.base_params or {}),
            **{k: v for k, v in params.items() if v not in (None, "")},
        }
        url = f"{BASE}/{self.service}/{operation}"
        last: Exception | None = None
        for _ in range(3):
            try:
                res = self._http.get(url, params=query)
                break
            except httpx.HTTPError as e:
                last = e
        else:
            raise KtoApiError(f"network error calling {operation}: {last}")
        text = res.text.strip()
        if not text.startswith("{"):
            raise KtoApiError(f"{operation}: {_xml_reason(text) or f'HTTP {res.status_code}'}")
        data = res.json()
        err = data.get("OpenAPI_ServiceResponse", {}).get("cmmMsgHeader")
        if err:
            raise KtoApiError(f"{operation}: {err.get('errMsg')} ({err.get('returnAuthMsg')})")
        if res.status_code >= 400:
            raise KtoApiError(f"{operation}: HTTP {res.status_code}")
        header = data.get("response", {}).get("header", {}) or data.get("header", {})
        code = header.get("resultCode")
        if code not in ("0000", "00", None):
            raise KtoApiError(f"{operation}: {code} {header.get('resultMsg')}")
        return data.get("response", {}).get("body", {}) or {}

    def iter_list(self, operation: str, params: dict, limit: int, page_size: int = 100) -> Iterator[dict]:
        page, sent = 1, 0
        while sent < limit:
            body = self.call(operation, {**params, "numOfRows": page_size, "pageNo": page})
            rows = items_of(body)
            if not rows:
                return
            for it in rows:
                yield it
                sent += 1
                if sent >= limit:
                    return
            if page * page_size >= int(body.get("totalCount") or 0):
                return
            page += 1

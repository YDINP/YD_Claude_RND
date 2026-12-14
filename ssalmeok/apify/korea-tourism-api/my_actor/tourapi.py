from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Iterator
from urllib.parse import unquote

import httpx

BASE = "https://apis.data.go.kr/B551011"

SERVICES = {
    "ko": "KorService2",
    "en": "EngService2",
    "ja": "JpnService2",
    "zh-CN": "ChsService2",
    "zh-TW": "ChtService2",
    "de": "GerService2",
    "fr": "FreService2",
    "es": "SpnService2",
    "ru": "RusService2",
}

CONTENT_TYPES_KO = {
    "12": "attraction", "14": "culture", "15": "festival", "25": "course",
    "28": "leisure", "32": "accommodation", "38": "shopping", "39": "restaurant",
}
CONTENT_TYPES_FOREIGN = {
    "76": "attraction", "78": "culture", "85": "festival", "75": "leisure",
    "80": "accommodation", "79": "shopping", "82": "restaurant", "77": "transport",
}
TYPE_IDS = {
    "ko": {v: k for k, v in CONTENT_TYPES_KO.items()},
    "foreign": {v: k for k, v in CONTENT_TYPES_FOREIGN.items()},
}

OPERATIONS = {
    "festivals": "searchFestival2",
    "keyword": "searchKeyword2",
    "area": "areaBasedList2",
    "nearby": "locationBasedList2",
    "stays": "searchStay2",
}


class TourApiError(RuntimeError):
    pass


def normalize_key(key: str) -> str:
    key = key.strip()
    return unquote(key) if "%" in key else key


def content_type_id(language: str, name: str | None) -> str | None:
    if not name:
        return None
    table = TYPE_IDS["ko" if language == "ko" else "foreign"]
    if name not in table:
        raise ValueError(f"contentType '{name}' is not available for language '{language}'")
    return table[name]


def _iso_date(v: str | None) -> str | None:
    if not v or len(v) < 8:
        return None
    return f"{v[0:4]}-{v[4:6]}-{v[6:8]}"


def _iso_time(v: str | None) -> str | None:
    if not v or len(v) < 14:
        return _iso_date(v)
    return f"{v[0:4]}-{v[4:6]}-{v[6:8]}T{v[8:10]}:{v[10:12]}:{v[12:14]}+09:00"


def _float(v: Any) -> float | None:
    try:
        return float(v) if v not in (None, "") else None
    except (TypeError, ValueError):
        return None


def _s(v: Any) -> str | None:
    if v is None:
        return None
    v = str(v).strip()
    return v or None


def normalize_item(raw: dict, language: str) -> dict:
    ctid = _s(raw.get("contenttypeid"))
    types = CONTENT_TYPES_KO if language == "ko" else CONTENT_TYPES_FOREIGN
    return {
        "contentId": _s(raw.get("contentid")),
        "contentTypeId": ctid,
        "contentType": types.get(ctid or ""),
        "language": language,
        "title": _s(raw.get("title")),
        "address": _s(raw.get("addr1")),
        "addressDetail": _s(raw.get("addr2")),
        "zipcode": _s(raw.get("zipcode")),
        "latitude": _float(raw.get("mapy")),
        "longitude": _float(raw.get("mapx")),
        "distanceMeters": _float(raw.get("dist")),
        "tel": _s(raw.get("tel")),
        "imageUrl": _s(raw.get("firstimage")),
        "thumbnailUrl": _s(raw.get("firstimage2")),
        "imageLicense": _s(raw.get("cpyrhtDivCd")),
        "regionCode": _s(raw.get("lDongRegnCd")),
        "districtCode": _s(raw.get("lDongSignguCd")),
        "category1": _s(raw.get("lclsSystm1")),
        "category2": _s(raw.get("lclsSystm2")),
        "category3": _s(raw.get("lclsSystm3")),
        "eventStartDate": _iso_date(_s(raw.get("eventstartdate"))),
        "eventEndDate": _iso_date(_s(raw.get("eventenddate"))),
        "createdAt": _iso_time(_s(raw.get("createdtime"))),
        "modifiedAt": _iso_time(_s(raw.get("modifiedtime"))),
    }


@dataclass
class TourApiClient:
    service_key: str
    language: str = "ko"
    timeout: float = 30.0
    client: httpx.Client | None = None

    def __post_init__(self) -> None:
        if self.language not in SERVICES:
            raise ValueError(f"unsupported language '{self.language}'")
        self.service_key = normalize_key(self.service_key)
        self._http = self.client or httpx.Client(timeout=self.timeout)

    def call(self, operation: str, params: dict) -> dict:
        query = {
            "serviceKey": self.service_key,
            "MobileOS": "ETC",
            "MobileApp": "ApifyKoreaTourism",
            "_type": "json",
            **{k: v for k, v in params.items() if v not in (None, "")},
        }
        url = f"{BASE}/{SERVICES[self.language]}/{operation}"
        last: Exception | None = None
        for _ in range(3):
            try:
                res = self._http.get(url, params=query)
                break
            except httpx.HTTPError as e:
                last = e
        else:
            raise TourApiError(f"network error calling {operation}: {last}")
        text = res.text.strip()
        if not text.startswith("{"):
            reason = _xml_reason(text) or f"HTTP {res.status_code}"
            raise TourApiError(f"{operation}: {reason}")
        data = res.json()
        err = data.get("OpenAPI_ServiceResponse", {}).get("cmmMsgHeader")
        if err:
            raise TourApiError(f"{operation}: {err.get('errMsg')} ({err.get('returnAuthMsg')})")
        if res.status_code >= 400:
            raise TourApiError(f"{operation}: HTTP {res.status_code}")
        header = data.get("response", {}).get("header", {}) or data.get("header", {})
        code = header.get("resultCode")
        if code not in ("0000", "00", None):
            raise TourApiError(f"{operation}: {code} {header.get('resultMsg')}")
        return data.get("response", {}).get("body", {}) or {}

    def iter_list(self, operation: str, params: dict, limit: int, page_size: int = 100) -> Iterator[dict]:
        page, sent = 1, 0
        while sent < limit:
            body = self.call(operation, {**params, "numOfRows": page_size, "pageNo": page})
            items = _items(body)
            if not items:
                return
            for it in items:
                yield it
                sent += 1
                if sent >= limit:
                    return
            total = int(body.get("totalCount") or 0)
            if page * page_size >= total:
                return
            page += 1

    def detail(self, content_id: str, content_type_id: str | None) -> dict:
        out: dict = {}
        common = _items(self.call("detailCommon2", {"contentId": content_id}))
        if common:
            c = common[0]
            out["overview"] = _s(c.get("overview"))
            out["homepage"] = _s(c.get("homepage"))
            out["telName"] = _s(c.get("telname"))
        if content_type_id:
            intro = _items(self.call("detailIntro2", {"contentId": content_id, "contentTypeId": content_type_id}))
            if intro:
                out["intro"] = {k: v for k, v in intro[0].items()
                                if k not in ("contentid", "contenttypeid") and _s(v)}
        return out


def _items(body: dict) -> list[dict]:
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

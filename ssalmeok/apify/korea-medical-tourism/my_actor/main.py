from __future__ import annotations

import os

import httpx
from apify import Actor

from .kto import KtoApiError, KtoClient, iso_time, items_of, num, s

SERVICE = "MdclTursmService"
LANGS = {"en": "ENG", "ja": "JPN", "zh-CN": "CHS", "ru": "RUS"}
OPERATIONS = {"area": "areaBasedList", "nearby": "locationBasedList", "keyword": "searchKeyword"}
SKIP = {"contentid", "contenttypeid", "title", "addr1", "addr2", "zipcode", "mapx", "mapy", "tel",
        "firstimage", "firstimage2", "cpyrhtDivCd", "lDongRegnCd", "lDongSignguCd", "createdtime",
        "modifiedtime", "mlevel", "dist", "langDivCd"}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15143913/openapi.do and paste the 'Decoding' key into serviceKey."
)


def normalize(raw: dict, language: str) -> dict:
    row = {
        "contentId": s(raw.get("contentid")),
        "language": language,
        "name": s(raw.get("title")),
        "address": s(raw.get("addr1")),
        "addressDetail": s(raw.get("addr2")),
        "zipcode": s(raw.get("zipcode")),
        "latitude": num(raw.get("mapy")),
        "longitude": num(raw.get("mapx")),
        "distanceMeters": num(raw.get("dist")),
        "tel": s(raw.get("tel")),
        "imageUrl": s(raw.get("firstimage")),
        "thumbnailUrl": s(raw.get("firstimage2")),
        "imageLicense": s(raw.get("cpyrhtDivCd")),
        "regionCode": s(raw.get("lDongRegnCd")),
        "districtCode": s(raw.get("lDongSignguCd")),
        "createdAt": iso_time(s(raw.get("createdtime"))),
        "modifiedAt": iso_time(s(raw.get("modifiedtime"))),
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
        out["overview"] = s(common[0].get("overview"))
        out["homepage"] = s(common[0].get("homepage"))
    for op, key in (("detailIntro", "intro"), ("detailMdclTursm", "medical")):
        try:
            rows = items_of(client.call(op, {"contentId": content_id}))
        except KtoApiError as e:
            Actor.log.debug(f"{op} skipped: {e}")
            continue
        if rows:
            out[key] = {k: v for k, v in rows[0].items() if k not in ("contentid", "langDivCd") and s(v)}
    return out


def make_client(key: str, language: str) -> KtoClient:
    base = {"langDivCd": LANGS[language]}
    fixtures = os.environ.get("KTA_FIXTURES")
    if fixtures:
        from tests.mock import mock_transport

        return KtoClient(key, SERVICE, base, client=httpx.Client(transport=mock_transport(fixtures)))
    return KtoClient(key, SERVICE, base)


async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await Actor.fail(status_message=KEY_HELP)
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
                msg = f"{msg}. {KEY_HELP}"
            await Actor.fail(status_message=msg)
            return
        await Actor.set_status_message(f"Saved {count} facilities")

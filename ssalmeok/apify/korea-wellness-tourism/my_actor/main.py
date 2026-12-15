from __future__ import annotations

import json
import os
from pathlib import Path

import httpx
from apify import Actor

from .kto import KtoApiError, KtoClient, iso_time, items_of, num, s

SERVICE = "WellnessTursmService"
LANGS = {"en": "ENG", "ko": "KOR", "ja": "JPN", "zh-CN": "CHS", "zh-TW": "CHT",
         "de": "GER", "fr": "FRE", "es": "SPN", "ru": "RUS"}
OPERATIONS = {"area": "areaBasedList", "nearby": "locationBasedList", "keyword": "searchKeyword"}
THEMES = {
    "hot_spring_spa": ("EX050100", "Hot spring / sauna / spa"),
    "jjimjilbang": ("EX050200", "Jjimjilbang (Korean bathhouse)"),
    "korean_medicine": ("EX050300", "Korean traditional medicine experience"),
    "healing_meditation": ("EX050400", "Healing / meditation"),
    "beauty_spa": ("EX050500", "Beauty spa"),
    "other_wellness": ("EX050600", "Other wellness"),
    "nature_healing": ("EX050700", "Nature healing / forest therapy"),
}
THEME_BY_CODE = {code: (key, label) for key, (code, label) in THEMES.items()}
SKIP = {"contentId", "contentid", "contentTypeId", "contenttypeid", "title", "baseAddr", "detailAddr", "addr1",
        "addr2", "zipCd", "zipcode", "mapX", "mapY", "mapx", "mapy", "tel", "orgImage", "thumbImage",
        "firstimage", "firstimage2", "cpyrhtDivCd", "lDongRegnCd", "lDongSignguCd", "regDt", "mdfcnDt",
        "createdtime", "modifiedtime", "mlevel", "dist", "langDivCd", "wellnessThemaCd"}
INTRO_FIELDS = {"usetime": "openingHours", "restdate": "closedDays", "parking": "parking",
                "infocenter": "infoPhone", "expguide": "experienceGuide", "expagerange": "ageRange",
                "useseason": "season", "opendate": "openedOn", "accomcount": "capacity"}
FACT_NAMES_EN = {
    "화장실": "Restrooms", "입장료": "Admission fees", "시설이용료": "Facility fees", "주차요금": "Parking fees",
    "내국인예약안내": "Reservations (Korean residents)", "외국인예약안내": "Reservations (foreign visitors)",
    "이용가능시설": "Available facilities", "한국어안내서비스": "Korean-language guide service",
    "외국어안내서비스": "Foreign-language guide service",
}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15144030/openapi.do and paste the 'Decoding' key into serviceKey."
)


def pick(raw: dict, *keys: str):
    for k in keys:
        if s(raw.get(k)):
            return raw.get(k)
    return None


def normalize(raw: dict, language: str) -> dict:
    code = s(raw.get("wellnessThemaCd"))
    theme = THEME_BY_CODE.get(code or "", (None, None))
    row = {
        "contentId": s(pick(raw, "contentId", "contentid")),
        "language": language,
        "name": s(raw.get("title")),
        "themeCode": code,
        "theme": theme[0],
        "themeName": theme[1],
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
    theme = inp.get("theme")
    if theme and theme not in THEMES:
        raise ValueError(f"theme must be one of {list(THEMES)}")
    params: dict = {
        "arrange": inp.get("sort", "C"),
        "lDongRegnCd": inp.get("regionCode"),
        "lDongSignguCd": inp.get("districtCode") if inp.get("regionCode") else None,
        "wellnessThemaCd": THEMES[theme][0] if theme else None,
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
        params["radius"] = min(int(inp.get("radiusMeters", 10000)), 20000)
    elif mode != "area":
        raise ValueError(f"unknown mode '{mode}'")
    return params


def _safe(client: KtoClient, op: str, params: dict) -> list[dict]:
    try:
        return items_of(client.call(op, params))
    except KtoApiError as e:
        Actor.log.debug(f"{op} skipped: {e}")
        return []


def details(client: KtoClient, content_id: str, content_type_id: str | None, with_images: bool) -> dict:
    out: dict = {}
    common = _safe(client, "detailCommon", {"contentId": content_id})
    if common:
        c = common[0]
        out["overview"] = s((c.get("overview") or "").replace("<br />", "\n").replace("<br>", "\n"))
        out["homepage"] = s(c.get("homepage"))
    ct = {"contentTypeId": content_type_id} if content_type_id else {}
    intro = _safe(client, "detailIntro", {"contentId": content_id, **ct})
    if intro:
        info = {INTRO_FIELDS[k]: s(v) for k, v in intro[0].items() if k in INTRO_FIELDS and s(v) and v != "0"}
        if info:
            out["visitInfo"] = info
    extra = _safe(client, "detailInfo", {"contentId": content_id, **ct})
    facts = [{"name": FACT_NAMES_EN.get(s(i.get("infoname")) or "", s(i.get("infoname"))), "text": s(i.get("infotext"))}
             for i in extra if s(i.get("infotext"))]
    if facts:
        out["facts"] = facts
    if with_images:
        imgs = _safe(client, "detailImage", {"contentId": content_id})
        if imgs:
            out["images"] = [{"url": s(i.get("orgImage")), "license": s(i.get("cpyrhtDivCd"))}
                             for i in imgs if s(i.get("orgImage"))]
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
        event = "place-with-details" if with_details else "place"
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
                    ctid = s(pick(raw, "contentTypeId", "contenttypeid"))
                    row.update(details(client, row["contentId"], ctid, bool(inp.get("includeImages"))))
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
        await Actor.set_status_message(f"Saved {count} wellness places")

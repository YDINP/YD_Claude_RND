from __future__ import annotations

import json
import os
from datetime import date
from pathlib import Path

import httpx
from apify import Actor

from .datagokr import DataGoKrClient, DataGoKrError, iso_date, s

BASE_URL = "https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService"
KINDS = {
    "public_holidays": "getRestDeInfo",
    "national_days": "getHoliDeInfo",
    "anniversaries": "getAnniversaryInfo",
    "solar_terms": "get24DivisionsInfo",
    "sundry_days": "getSundryDayInfo",
}
WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
NAMES_EN = {
    "1월1일": "New Year's Day", "신정": "New Year's Day", "설날": "Seollal (Lunar New Year)",
    "삼일절": "Independence Movement Day", "어린이날": "Children's Day", "부처님오신날": "Buddha's Birthday",
    "석가탄신일": "Buddha's Birthday", "현충일": "Memorial Day", "광복절": "Liberation Day",
    "추석": "Chuseok (Korean Thanksgiving)", "개천절": "National Foundation Day", "한글날": "Hangul Day",
    "기독탄신일": "Christmas Day", "크리스마스": "Christmas Day", "제헌절": "Constitution Day",
    "대체공휴일": "Substitute holiday", "임시공휴일": "Temporary public holiday",
    "국회의원선거일": "National Assembly election day", "대통령선거일": "Presidential election day",
    "전국동시지방선거": "Local elections day", "근로자의 날": "Labor Day", "노동절": "Labor Day",
    "소한": "Minor Cold", "대한": "Major Cold", "입춘": "Beginning of Spring", "우수": "Rain Water",
    "경칩": "Awakening of Insects", "춘분": "Spring Equinox", "청명": "Clear and Bright", "곡우": "Grain Rain",
    "입하": "Beginning of Summer", "소만": "Grain Buds", "망종": "Grain in Ear", "하지": "Summer Solstice",
    "소서": "Minor Heat", "대서": "Major Heat", "입추": "Beginning of Autumn", "처서": "End of Heat",
    "백로": "White Dew", "추분": "Autumn Equinox", "한로": "Cold Dew", "상강": "Frost's Descent",
    "입동": "Beginning of Winter", "소설": "Minor Snow", "대설": "Major Snow", "동지": "Winter Solstice",
    "한식": "Hansik (Cold Food Day)", "단오": "Dano Festival", "정월대보름": "Daeboreum (First Full Moon)",
    "초복": "Chobok (first dog day)", "중복": "Jungbok (middle dog day)", "말복": "Malbok (last dog day)",
    "칠석": "Chilseok", "삼짇날": "Samjinnal", "유두": "Yudu", "중양절": "Junggujeol", "동지(작은설)": "Winter Solstice",
}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15012690/openapi.do and paste the 'Decoding' key into serviceKey."
)


def name_en(name_ko: str | None) -> str | None:
    if not name_ko:
        return None
    if name_ko in NAMES_EN:
        return NAMES_EN[name_ko]
    if "대체" in name_ko:
        return "Substitute holiday"
    if "선거" in name_ko:
        return "Election day"
    if "임시" in name_ko:
        return "Temporary public holiday"
    for ko, en in NAMES_EN.items():
        if ko in name_ko:
            return en
    return None


def normalize(raw: dict, kind: str) -> dict:
    d = iso_date(s(raw.get("locdate")))
    name_ko = s(raw.get("dateName"))
    wd = WEEKDAYS[date.fromisoformat(d).weekday()] if d else None
    return {
        "date": d,
        "year": int(d[:4]) if d else None,
        "month": int(d[5:7]) if d else None,
        "weekday": wd,
        "nameKo": name_ko,
        "nameEn": name_en(name_ko),
        "kind": kind,
        "isHoliday": (s(raw.get("isHoliday")) or "N").upper() == "Y",
        "isWeekend": wd in ("Saturday", "Sunday") if wd else None,
        "isSubstitute": bool(name_ko and "대체" in name_ko),
        "countryCode": "KR",
    }


def years_from(inp: dict) -> list[int]:
    years = inp.get("years") or []
    if not years:
        y = date.today().year
        return [y, y + 1]
    out = sorted({int(y) for y in years})
    if any(y < 2000 or y > 2100 for y in out):
        raise ValueError("years must be between 2000 and 2100")
    return out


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


def make_client(key: str) -> DataGoKrClient:
    fixtures = os.environ.get("KTA_FIXTURES")
    base = {"_type": "json"}
    if fixtures:
        from tests.mock import mock_transport

        return DataGoKrClient(key, BASE_URL, base, client=httpx.Client(transport=mock_transport(fixtures)))
    return DataGoKrClient(key, BASE_URL, base)


async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await push_samples(f"no data.go.kr service key was given. {KEY_HELP}")
            return
        kinds = inp.get("kinds") or ["public_holidays"]
        bad = [k for k in kinds if k not in KINDS]
        try:
            if bad:
                raise ValueError(f"unknown kinds {bad}; use {list(KINDS)}")
            years = years_from(inp)
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return
        only_holidays = bool(inp.get("onlyDaysOff"))
        client = make_client(key)
        rows: list[dict] = []
        try:
            for year in years:
                for kind in kinds:
                    for raw in client.iter_list(KINDS[kind], {"solYear": year}, 1000):
                        row = normalize(raw, kind)
                        if only_holidays and not row["isHoliday"]:
                            continue
                        rows.append(row)
        except DataGoKrError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg or "등록되지 않은" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg.split(':', 1)[-1].strip()}).")
                return
            await Actor.fail(status_message=msg)
            return
        seen = set()
        unique = []
        for r in sorted(rows, key=lambda r: (r["date"] or "", r["kind"], r["nameKo"] or "")):
            k = (r["date"], r["kind"], r["nameKo"])
            if k not in seen:
                seen.add(k)
                unique.append(r)
        if unique:
            await Actor.push_data(unique, charged_event_name="day")
        await Actor.set_status_message(f"Saved {len(unique)} days for {years}")

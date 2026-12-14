from __future__ import annotations

import os
from collections import defaultdict
from datetime import date, timedelta

import httpx
from apify import Actor

from .kto import KtoApiError, KtoClient, iso_date, num, s

SERVICE = "DataLabService"
OPERATIONS = {"province": "metcoRegnVisitrDDList", "district": "locgoRegnVisitrDDList"}

PROVINCES_EN = {
    "서울특별시": "Seoul", "부산광역시": "Busan", "대구광역시": "Daegu", "인천광역시": "Incheon",
    "광주광역시": "Gwangju", "대전광역시": "Daejeon", "울산광역시": "Ulsan", "세종특별자치시": "Sejong",
    "경기도": "Gyeonggi", "강원도": "Gangwon", "강원특별자치도": "Gangwon", "충청북도": "Chungbuk",
    "충청남도": "Chungnam", "전라북도": "Jeonbuk", "전북특별자치도": "Jeonbuk", "전라남도": "Jeonnam",
    "경상북도": "Gyeongbuk", "경상남도": "Gyeongnam", "제주특별자치도": "Jeju",
}
VISITOR_TYPES = {"1": "local_resident", "2": "domestic_visitor", "3": "foreign_visitor"}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15101972/openapi.do and paste the 'Decoding' key into serviceKey."
)


def normalize(raw: dict, level: str) -> dict:
    region_ko = s(raw.get("areaNm"))
    row = {
        "date": iso_date(s(raw.get("baseYmd"))),
        "level": level,
        "regionCode": s(raw.get("areaCode")),
        "regionName": region_ko,
        "regionNameEn": PROVINCES_EN.get(region_ko or ""),
        "visitorTypeCode": s(raw.get("touDivCd")),
        "visitorType": VISITOR_TYPES.get(s(raw.get("touDivCd")) or ""),
        "visitorTypeName": s(raw.get("touDivNm")),
        "dayOfWeekCode": s(raw.get("daywkDivCd")),
        "dayOfWeekName": s(raw.get("daywkDivNm")),
        "visitors": num(raw.get("touNum")),
    }
    if level == "district":
        row["districtCode"] = s(raw.get("signguCode"))
        row["districtName"] = s(raw.get("signguNm"))
    return row


def date_range(inp: dict) -> tuple[str, str]:
    end = inp.get("endDate") or (date.today() - timedelta(days=7)).isoformat()
    start = inp.get("startDate") or (date.fromisoformat(end) - timedelta(days=6)).isoformat()
    if start > end:
        raise ValueError("startDate must be on or before endDate")
    return start.replace("-", ""), end.replace("-", "")


def filter_row(row: dict, inp: dict) -> bool:
    regions = [r.strip() for r in (inp.get("regions") or []) if r.strip()]
    if regions and not any(r in (row.get("regionName") or "", row.get("regionNameEn") or "",
                                 row.get("districtName") or "", row.get("regionCode") or "") for r in regions):
        return False
    types = inp.get("visitorTypes") or []
    return not types or row.get("visitorType") in types


def aggregate_monthly(rows: list[dict]) -> list[dict]:
    acc: dict[tuple, float] = defaultdict(float)
    days: dict[tuple, set] = defaultdict(set)
    meta: dict[tuple, dict] = {}
    for r in rows:
        if not r["date"] or r["visitors"] is None:
            continue
        k = (r["date"][:7], r["level"], r["regionCode"], r.get("districtCode"), r["visitorTypeCode"])
        acc[k] += r["visitors"]
        days[k].add(r["date"])
        meta[k] = r
    out = []
    for k, total in acc.items():
        m = meta[k]
        row = {key: m.get(key) for key in ("level", "regionCode", "regionName", "regionNameEn",
                                           "districtCode", "districtName", "visitorTypeCode",
                                           "visitorType", "visitorTypeName")}
        row.update({"month": k[0], "visitors": round(total, 1), "days": len(days[k]),
                    "dailyAverage": round(total / len(days[k]), 1)})
        out.append(row)
    return sorted(out, key=lambda r: (r["month"], r["regionCode"] or "", r.get("districtCode") or "", r["visitorTypeCode"] or ""))


def make_client(key: str) -> KtoClient:
    fixtures = os.environ.get("KTA_FIXTURES")
    if fixtures:
        from tests.mock import mock_transport

        return KtoClient(key, SERVICE, client=httpx.Client(transport=mock_transport(fixtures)))
    return KtoClient(key, SERVICE)


async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await Actor.fail(status_message=KEY_HELP)
            return
        level = inp.get("level", "province")
        if level not in OPERATIONS:
            await Actor.fail(status_message="level must be 'province' or 'district'")
            return
        try:
            start, end = date_range(inp)
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return
        monthly = bool(inp.get("monthlySummary"))
        limit = int(inp.get("maxItems", 100000))
        client = make_client(key)
        Actor.log.info(f"level={level} {start}..{end} monthly={monthly}")
        rows: list[dict] = []
        try:
            for raw in client.iter_list(OPERATIONS[level], {"startYmd": start, "endYmd": end}, 10**7, page_size=1000):
                row = normalize(raw, level)
                if filter_row(row, inp):
                    rows.append(row)
        except KtoApiError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg:
                msg = f"{msg}. {KEY_HELP}"
            await Actor.fail(status_message=msg)
            return
        out = aggregate_monthly(rows) if monthly else rows
        out = out[:limit]
        for i in range(0, len(out), 500):
            chunk = out[i:i + 500]
            result = await Actor.push_data(chunk, charged_event_name="stat-row")
            if result and result.event_charge_limit_reached:
                break
        await Actor.set_status_message(f"Saved {len(out)} rows ({start}..{end})")

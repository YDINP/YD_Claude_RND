from __future__ import annotations

import json
import os
import re
from datetime import date
from pathlib import Path

import httpx
from apify import Actor

from .datagokr import DataGoKrClient, DataGoKrError, num, s

BASE_URL = "https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade"
OPERATION = "getRTMSDataSvcAptTrade"
PYEONG_M2 = 3.305785
MAX_MONTHS = 60

# 5-digit LAWD codes (first 5 digits of the legal-dong code). Any other valid code can be passed as-is.
DISTRICT_TABLE = """11110 Seoul Jongno-gu 서울 종로구
11140 Seoul Jung-gu 서울 중구
11170 Seoul Yongsan-gu 서울 용산구
11200 Seoul Seongdong-gu 서울 성동구
11215 Seoul Gwangjin-gu 서울 광진구
11230 Seoul Dongdaemun-gu 서울 동대문구
11260 Seoul Jungnang-gu 서울 중랑구
11290 Seoul Seongbuk-gu 서울 성북구
11305 Seoul Gangbuk-gu 서울 강북구
11320 Seoul Dobong-gu 서울 도봉구
11350 Seoul Nowon-gu 서울 노원구
11380 Seoul Eunpyeong-gu 서울 은평구
11410 Seoul Seodaemun-gu 서울 서대문구
11440 Seoul Mapo-gu 서울 마포구
11470 Seoul Yangcheon-gu 서울 양천구
11500 Seoul Gangseo-gu 서울 강서구
11530 Seoul Guro-gu 서울 구로구
11545 Seoul Geumcheon-gu 서울 금천구
11560 Seoul Yeongdeungpo-gu 서울 영등포구
11590 Seoul Dongjak-gu 서울 동작구
11620 Seoul Gwanak-gu 서울 관악구
11650 Seoul Seocho-gu 서울 서초구
11680 Seoul Gangnam-gu 서울 강남구
11710 Seoul Songpa-gu 서울 송파구
11740 Seoul Gangdong-gu 서울 강동구
26110 Busan Jung-gu 부산 중구
26140 Busan Seo-gu 부산 서구
26170 Busan Dong-gu 부산 동구
26200 Busan Yeongdo-gu 부산 영도구
26230 Busan Busanjin-gu 부산 부산진구
26260 Busan Dongnae-gu 부산 동래구
26290 Busan Nam-gu 부산 남구
26320 Busan Buk-gu 부산 북구
26350 Busan Haeundae-gu 부산 해운대구
26380 Busan Saha-gu 부산 사하구
26410 Busan Geumjeong-gu 부산 금정구
26440 Busan Gangseo-gu 부산 강서구
26470 Busan Yeonje-gu 부산 연제구
26500 Busan Suyeong-gu 부산 수영구
26530 Busan Sasang-gu 부산 사상구
26710 Busan Gijang-gun 부산 기장군
27110 Daegu Jung-gu 대구 중구
27140 Daegu Dong-gu 대구 동구
27170 Daegu Seo-gu 대구 서구
27200 Daegu Nam-gu 대구 남구
27230 Daegu Buk-gu 대구 북구
27260 Daegu Suseong-gu 대구 수성구
27290 Daegu Dalseo-gu 대구 달서구
27710 Daegu Dalseong-gun 대구 달성군
28177 Incheon Michuhol-gu 인천 미추홀구
28185 Incheon Yeonsu-gu 인천 연수구
28200 Incheon Namdong-gu 인천 남동구
28237 Incheon Bupyeong-gu 인천 부평구
28245 Incheon Gyeyang-gu 인천 계양구
30110 Daejeon Dong-gu 대전 동구
30140 Daejeon Jung-gu 대전 중구
30170 Daejeon Seo-gu 대전 서구
30200 Daejeon Yuseong-gu 대전 유성구
30230 Daejeon Daedeok-gu 대전 대덕구
31110 Ulsan Jung-gu 울산 중구
31140 Ulsan Nam-gu 울산 남구
31170 Ulsan Dong-gu 울산 동구
31200 Ulsan Buk-gu 울산 북구
31710 Ulsan Ulju-gun 울산 울주군
36110 Sejong Sejong-si 세종 세종시
41111 Suwon Jangan-gu 수원 장안구
41113 Suwon Gwonseon-gu 수원 권선구
41115 Suwon Paldal-gu 수원 팔달구
41117 Suwon Yeongtong-gu 수원 영통구
41131 Seongnam Sujeong-gu 성남 수정구
41133 Seongnam Jungwon-gu 성남 중원구
41135 Seongnam Bundang-gu 성남 분당구
41150 Uijeongbu Uijeongbu-si 의정부 의정부시
41171 Anyang Manan-gu 안양 만안구
41173 Anyang Dongan-gu 안양 동안구
41192 Bucheon Wonmi-gu 부천 원미구
41194 Bucheon Sosa-gu 부천 소사구
41196 Bucheon Ojeong-gu 부천 오정구
41210 Gwangmyeong Gwangmyeong-si 광명 광명시
41220 Pyeongtaek Pyeongtaek-si 평택 평택시
41271 Ansan Sangnok-gu 안산 상록구
41273 Ansan Danwon-gu 안산 단원구
41281 Goyang Deogyang-gu 고양 덕양구
41285 Goyang Ilsandong-gu 고양 일산동구
41287 Goyang Ilsanseo-gu 고양 일산서구
41290 Gwacheon Gwacheon-si 과천 과천시
41310 Guri Guri-si 구리 구리시
41360 Namyangju Namyangju-si 남양주 남양주시
41390 Siheung Siheung-si 시흥 시흥시
41410 Gunpo Gunpo-si 군포 군포시
41430 Uiwang Uiwang-si 의왕 의왕시
41450 Hanam Hanam-si 하남 하남시
41461 Yongin Cheoin-gu 용인 처인구
41463 Yongin Giheung-gu 용인 기흥구
41465 Yongin Suji-gu 용인 수지구
41480 Paju Paju-si 파주 파주시
41500 Icheon Icheon-si 이천 이천시
41570 Gimpo Gimpo-si 김포 김포시
41591 Hwaseong Manse-gu 화성 만세구
41593 Hwaseong Hyohaeng-gu 화성 효행구
41595 Hwaseong Byeongjeom-gu 화성 병점구
41597 Hwaseong Dongtan-gu 화성 동탄구
41610 Gwangju-Gyeonggi Gwangju-si 경기광주 광주시
43111 Cheongju Sangdang-gu 청주 상당구
43112 Cheongju Seowon-gu 청주 서원구
43113 Cheongju Heungdeok-gu 청주 흥덕구
43114 Cheongju Cheongwon-gu 청주 청원구
44131 Cheonan Dongnam-gu 천안 동남구
44133 Cheonan Seobuk-gu 천안 서북구
47111 Pohang Nam-gu 포항 남구
47113 Pohang Buk-gu 포항 북구
48121 Changwon Uichang-gu 창원 의창구
48123 Changwon Seongsan-gu 창원 성산구
48125 Changwon Masanhappo-gu 창원 마산합포구
48127 Changwon Masanhoewon-gu 창원 마산회원구
48129 Changwon Jinhae-gu 창원 진해구
50110 Jeju Jeju-si 제주 제주시
50130 Jeju Seogwipo-si 제주 서귀포시"""

PARTY_EN = {"개인": "Individual", "법인": "Company", "공공기관": "Public institution", "기타": "Other"}
DEAL_METHOD_EN = {"중개거래": "Brokered", "직거래": "Direct"}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15126469/openapi.do and paste the 'Decoding' key into serviceKey."
)


def _norm(v: str) -> str:
    return re.sub(r"[\s\-_.,]", "", v).lower()


def _build_districts() -> tuple[dict[str, dict], dict[str, set[str]]]:
    by_code: dict[str, dict] = {}
    alias: dict[str, set[str]] = {}
    for line in DISTRICT_TABLE.splitlines():
        code, city, gu, city_ko, gu_ko = line.split()
        name = f"{city} {gu}" if city != gu.split("-")[0] else gu
        by_code[code] = {"code": code, "name": name, "nameKo": f"{city_ko} {gu_ko}"}
        base = gu.rsplit("-", 1)[0]
        for a in (f"{city} {gu}", f"{city} {base}", gu, base, f"{city_ko} {gu_ko}", gu_ko, gu_ko[:-1] if len(gu_ko) > 2 else gu_ko):
            alias.setdefault(_norm(a), set()).add(code)
    return by_code, alias


DISTRICTS, ALIASES = _build_districts()


def resolve_district(value: str) -> str:
    v = str(value).strip()
    if re.fullmatch(r"\d{5}", v):
        return v
    if re.fullmatch(r"\d{10}", v):
        return v[:5]
    codes = ALIASES.get(_norm(v))
    if not codes:
        raise ValueError(f"unknown district '{v}'. Use a name like 'Seoul Gangnam-gu' / '강남구' or a 5-digit LAWD code (e.g. 11680).")
    if len(codes) > 1:
        names = ", ".join(sorted(DISTRICTS[c]["name"] for c in codes))
        raise ValueError(f"'{v}' is ambiguous ({names}); add the city, e.g. 'Seoul {v}'.")
    return next(iter(codes))


def parse_month(v: str) -> tuple[int, int]:
    m = re.fullmatch(r"(\d{4})-?(\d{2})", str(v).strip())
    if not m or not 1 <= int(m.group(2)) <= 12:
        raise ValueError(f"month '{v}' must look like 2026-10")
    return int(m.group(1)), int(m.group(2))


def months_between(start: str | None, end: str | None, today: date | None = None) -> list[str]:
    today = today or date.today()
    if end:
        ey, em = parse_month(end)
    else:
        ey, em = today.year, today.month
    if start:
        sy, sm = parse_month(start)
    else:
        idx = ey * 12 + em - 1 - 2
        sy, sm = idx // 12, idx % 12 + 1
    a, b = sy * 12 + sm - 1, ey * 12 + em - 1
    if a > b:
        raise ValueError("startMonth must not be after endMonth")
    if b - a + 1 > MAX_MONTHS:
        raise ValueError(f"at most {MAX_MONTHS} months per run")
    if sy < 2006:
        raise ValueError("data starts in 2006-01")
    return [f"{i // 12}{i % 12 + 1:02d}" for i in range(a, b + 1)]


def short_date(v) -> str | None:
    v = s(v)
    m = re.fullmatch(r"(\d{2})\.(\d{2})\.(\d{2})", v or "")
    return f"20{m.group(1)}-{m.group(2)}-{m.group(3)}" if m else None


def normalize(raw: dict) -> dict:
    y, mo, d = (int(num(raw.get(k)) or 0) for k in ("dealYear", "dealMonth", "dealDay"))
    code = s(raw.get("sggCd"))
    dist = DISTRICTS.get(code or "", {})
    price_10k = int((s(raw.get("dealAmount")) or "0").replace(",", ""))
    area = num(raw.get("excluUseAr"))
    floor = num(raw.get("floor"))
    built = num(raw.get("buildYear"))
    cancelled = bool(s(raw.get("cdealType")))
    return {
        "dealDate": f"{y:04d}-{mo:02d}-{d:02d}" if y and mo and d else None,
        "dealYearMonth": f"{y:04d}-{mo:02d}" if y and mo else None,
        "districtCode": code,
        "districtName": dist.get("name"),
        "districtNameKo": dist.get("nameKo"),
        "neighborhoodKo": s(raw.get("umdNm")),
        "apartmentNameKo": s(raw.get("aptNm")),
        "buildingNo": s(raw.get("aptDong")),
        "lotNumber": s(raw.get("jibun")),
        "areaM2": area,
        "areaPyeong": round(area / PYEONG_M2, 1) if area else None,
        "floor": int(floor) if floor is not None else None,
        "builtYear": int(built) if built else None,
        "priceKrw": price_10k * 10000,
        "priceManWon": price_10k,
        "pricePerM2Krw": round(price_10k * 10000 / area) if area else None,
        "pricePerPyeongManWon": round(price_10k / (area / PYEONG_M2)) if area else None,
        "dealMethod": DEAL_METHOD_EN.get(s(raw.get("dealingGbn")) or "", s(raw.get("dealingGbn"))),
        "buyerType": PARTY_EN.get(s(raw.get("buyerGbn")) or "", s(raw.get("buyerGbn"))),
        "sellerType": PARTY_EN.get(s(raw.get("slerGbn")) or "", s(raw.get("slerGbn"))),
        "agentLocationKo": s(raw.get("estateAgentSggNm")),
        "registeredOn": short_date(raw.get("rgstDate")),
        "cancelled": cancelled,
        "cancelledOn": short_date(raw.get("cdealDay")) if cancelled else None,
        "landLeasehold": (s(raw.get("landLeaseholdGbn")) or "N").upper() == "Y",
        "currency": "KRW",
    }


def keep(row: dict, f: dict) -> bool:
    if row["cancelled"] and not f["includeCancelled"]:
        return False
    if f["name"] and f["name"] not in _norm(row["apartmentNameKo"] or ""):
        return False
    a = row["areaM2"] or 0
    if f["minArea"] is not None and a < f["minArea"]:
        return False
    if f["maxArea"] is not None and a > f["maxArea"]:
        return False
    p = row["priceManWon"]
    if f["minPrice"] is not None and p < f["minPrice"]:
        return False
    if f["maxPrice"] is not None and p > f["maxPrice"]:
        return False
    return True


SAMPLE_FILE = Path(__file__).with_name("sample_data.json")


async def push_samples(reason: str) -> None:
    rows = json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))
    await Actor.push_data({
        "type": "info",
        "message": (f"Sample mode: {reason} The next {len(rows)} rows are real deals from a 2026-12-15 snapshot "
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


def _opt(v) -> float | None:
    return None if v in (None, "") else float(v)


async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await push_samples(f"no data.go.kr service key was given. {KEY_HELP}")
            return
        try:
            codes = list(dict.fromkeys(resolve_district(d) for d in (inp.get("districts") or ["Seoul Gangnam-gu"])))
            months = months_between(inp.get("startMonth"), inp.get("endMonth"))
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return
        filters = {
            "includeCancelled": bool(inp.get("includeCancelled")),
            "name": _norm(inp.get("apartmentNameContains") or ""),
            "minArea": _opt(inp.get("minAreaM2")), "maxArea": _opt(inp.get("maxAreaM2")),
            "minPrice": _opt(inp.get("minPriceManWon")), "maxPrice": _opt(inp.get("maxPriceManWon")),
        }
        limit = int(inp.get("maxItems") or 10000)
        client = make_client(key)
        saved = 0
        try:
            for code in codes:
                for ym in months:
                    batch = []
                    for raw in client.iter_list(OPERATION, {"LAWD_CD": code, "DEAL_YMD": ym}, 100000, 1000):
                        row = normalize(raw)
                        if keep(row, filters):
                            batch.append(row)
                    batch.sort(key=lambda r: (r["dealDate"] or "", r["apartmentNameKo"] or ""))
                    batch = batch[: limit - saved]
                    if batch:
                        await Actor.push_data(batch, charged_event_name="deal")
                        saved += len(batch)
                    await Actor.set_status_message(f"{code} {ym}: saved {saved} deals so far")
                    if saved >= limit:
                        break
                if saved >= limit:
                    break
        except DataGoKrError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg or "등록되지 않은" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg.split(':', 1)[-1].strip()}).")
                return
            await Actor.fail(status_message=msg)
            return
        await Actor.set_status_message(f"Saved {saved} apartment deals for {len(codes)} districts, {months[0][:4]}-{months[0][4:]} to {months[-1][:4]}-{months[-1][4:]}")

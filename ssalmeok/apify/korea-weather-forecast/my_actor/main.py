from __future__ import annotations

import json
import math
import os
from collections import OrderedDict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
from apify import Actor

from .datagokr import DataGoKrClient, DataGoKrError, num, s

BASE_URL = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0"
KST = timezone(timedelta(hours=9))
MODES = {"forecast": "getVilageFcst", "ultra_short": "getUltraSrtFcst", "now": "getUltraSrtNcst"}
CITIES = {
    "Seoul": (37.5665, 126.9780), "Busan": (35.1796, 129.0756), "Incheon": (37.4563, 126.7052),
    "Daegu": (35.8714, 128.6014), "Daejeon": (36.3504, 127.3845), "Gwangju": (35.1595, 126.8526),
    "Ulsan": (35.5384, 129.3114), "Sejong": (36.4800, 127.2890), "Suwon": (37.2636, 127.0286),
    "Jeju": (33.4996, 126.5312), "Seogwipo": (33.2541, 126.5600), "Gangneung": (37.7519, 128.8761),
    "Sokcho": (38.2070, 128.5918), "Chuncheon": (37.8813, 127.7298), "Jeonju": (35.8242, 127.1480),
    "Gyeongju": (35.8562, 129.2247), "Pohang": (36.0190, 129.3435), "Yeosu": (34.7604, 127.6622),
    "Andong": (36.5684, 128.7294), "Pyeongchang": (37.3705, 128.3903),
}
SKY = {"1": "Clear", "3": "Mostly cloudy", "4": "Cloudy"}
PTY = {"0": "None", "1": "Rain", "2": "Rain/Snow", "3": "Snow", "4": "Shower", "5": "Drizzle",
       "6": "Drizzle/Snow flurries", "7": "Snow flurries"}
FIELDS = {"TMP": "temperatureC", "T1H": "temperatureC", "TMN": "minTemperatureC", "TMX": "maxTemperatureC",
          "POP": "precipitationProbabilityPct", "REH": "humidityPct", "WSD": "windSpeedMs",
          "VEC": "windDirectionDeg", "UUU": "windEastWestMs", "VVV": "windNorthSouthMs", "WAV": "waveHeightM",
          "LGT": "lightningKa"}

KEY_HELP = (
    "A free data.go.kr service key is required. Apply (auto-approved) at "
    "https://www.data.go.kr/data/15084084/openapi.do and paste the 'Decoding' key into serviceKey."
)


def latlon_to_grid(lat: float, lon: float) -> tuple[int, int]:
    re, grid, slat1, slat2, olon, olat, xo, yo = 6371.00877, 5.0, 30.0, 60.0, 126.0, 38.0, 43, 136
    d = math.pi / 180.0
    re /= grid
    sl1, sl2, olo, ola = slat1 * d, slat2 * d, olon * d, olat * d
    sn = math.log(math.cos(sl1) / math.cos(sl2)) / math.log(math.tan(math.pi * 0.25 + sl2 * 0.5) / math.tan(math.pi * 0.25 + sl1 * 0.5))
    sf = math.tan(math.pi * 0.25 + sl1 * 0.5) ** sn * math.cos(sl1) / sn
    ro = re * sf / math.tan(math.pi * 0.25 + ola * 0.5) ** sn
    ra = re * sf / math.tan(math.pi * 0.25 + lat * d * 0.5) ** sn
    theta = lon * d - olo
    if theta > math.pi:
        theta -= 2.0 * math.pi
    if theta < -math.pi:
        theta += 2.0 * math.pi
    theta *= sn
    return int(ra * math.sin(theta) + xo + 0.5), int(ro - ra * math.cos(theta) + yo + 0.5)


def base_datetime(mode: str, now: datetime) -> tuple[str, str]:
    now = now.astimezone(KST)
    if mode == "forecast":
        t = now - timedelta(minutes=15)
        hours = [h for h in (2, 5, 8, 11, 14, 17, 20, 23) if h <= t.hour]
        if not hours:
            t -= timedelta(days=1)
            h = 23
        else:
            h = hours[-1]
        return t.strftime("%Y%m%d"), f"{h:02d}00"
    if mode == "ultra_short":
        t = now - timedelta(minutes=45)
        return t.strftime("%Y%m%d"), f"{t.hour:02d}30"
    t = now - timedelta(minutes=40)
    return t.strftime("%Y%m%d"), f"{t.hour:02d}00"


def precip_mm(v: str | None) -> float | None:
    v = s(v)
    if v is None:
        return None
    if "없음" in v:
        return 0.0
    if "미만" in v:
        return 0.5
    if "이상" in v:
        return num(v.replace("mm 이상", "").replace("mm", "").strip())
    if "~" in v:
        lo, hi = v.replace("mm", "").split("~")
        return (num(lo) + num(hi)) / 2 if num(lo) is not None and num(hi) is not None else None
    return num(v.replace("mm", ""))


def snow_cm(v: str | None) -> float | None:
    v = s(v)
    if v is None:
        return None
    if "없음" in v:
        return 0.0
    if "미만" in v:
        return 0.5
    return num(v.replace("cm 이상", "").replace("cm", "").strip())


def pivot(items: list[dict], location: dict, mode: str) -> list[dict]:
    groups: "OrderedDict[tuple, dict]" = OrderedDict()
    for it in items:
        date_, time_ = (s(it.get("fcstDate")), s(it.get("fcstTime"))) if mode != "now" else (s(it.get("baseDate")), s(it.get("baseTime")))
        k = (date_, time_)
        g = groups.setdefault(k, {"location": location["name"], "latitude": location.get("lat"),
                                  "longitude": location.get("lon"), "gridX": location["nx"], "gridY": location["ny"],
                                  "time": f"{date_[:4]}-{date_[4:6]}-{date_[6:8]}T{time_[:2]}:{time_[2:]}:00+09:00" if date_ and time_ else None,
                                  "issuedAt": None, "mode": mode})
        if g["issuedAt"] is None and s(it.get("baseDate")) and s(it.get("baseTime")):
            b, bt = s(it["baseDate"]), s(it["baseTime"])
            g["issuedAt"] = f"{b[:4]}-{b[4:6]}-{b[6:8]}T{bt[:2]}:{bt[2:]}:00+09:00"
        cat, val = s(it.get("category")), s(it.get("fcstValue") if mode != "now" else it.get("obsrValue"))
        if cat in FIELDS:
            g[FIELDS[cat]] = num(val)
        elif cat == "SKY":
            g["skyCode"], g["sky"] = val, SKY.get(val or "")
        elif cat == "PTY":
            g["precipitationTypeCode"], g["precipitationType"] = val, PTY.get(val or "")
        elif cat in ("PCP", "RN1"):
            g["precipitationMm"] = precip_mm(val)
            g["precipitationText"] = val
        elif cat == "SNO":
            g["snowCm"] = snow_cm(val)
            g["snowText"] = val
    return list(groups.values())


def locations_from(inp: dict) -> list[dict]:
    out = []
    for name in inp.get("cities") or []:
        key = next((c for c in CITIES if c.lower() == str(name).strip().lower()), None)
        if not key:
            raise ValueError(f"unknown city '{name}'. Use one of {sorted(CITIES)} or the 'points' input.")
        lat, lon = CITIES[key]
        out.append({"name": key, "lat": lat, "lon": lon})
    for p in inp.get("points") or []:
        if p.get("latitude") is None or p.get("longitude") is None:
            raise ValueError("each point needs latitude and longitude")
        out.append({"name": p.get("name") or f"{p['latitude']},{p['longitude']}", "lat": float(p["latitude"]), "lon": float(p["longitude"])})
    if not out:
        out = [{"name": "Seoul", "lat": CITIES["Seoul"][0], "lon": CITIES["Seoul"][1]}]
    for loc in out:
        if not (32.5 <= loc["lat"] <= 39.0 and 124.0 <= loc["lon"] <= 132.0):
            raise ValueError(f"{loc['name']} is outside South Korea")
        loc["nx"], loc["ny"] = latlon_to_grid(loc["lat"], loc["lon"])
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
    base = {"dataType": "JSON"}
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
        mode = inp.get("mode", "forecast")
        try:
            if mode not in MODES:
                raise ValueError(f"mode must be one of {list(MODES)}")
            locations = locations_from(inp)
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return
        client = make_client(key)
        base_date, base_time = base_datetime(mode, datetime.now(KST))
        total = 0
        try:
            for loc in locations:
                items = list(client.iter_list(MODES[mode], {"base_date": base_date, "base_time": base_time,
                                                            "nx": loc["nx"], "ny": loc["ny"]}, 5000, page_size=1000))
                rows = pivot(items, loc, mode)
                if rows:
                    await Actor.push_data(rows, charged_event_name="forecast-row")
                total += len(rows)
                Actor.log.info(f"{loc['name']} grid=({loc['nx']},{loc['ny']}) rows={len(rows)}")
        except DataGoKrError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg or "등록되지 않은" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg.split(':', 1)[-1].strip()}).")
                return
            await Actor.fail(status_message=msg)
            return
        await Actor.set_status_message(f"Saved {total} rows for {len(locations)} locations (issued {base_date} {base_time} KST)")

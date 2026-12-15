import json
from datetime import datetime
from pathlib import Path

import httpx
import pytest

from my_actor.datagokr import DataGoKrClient, DataGoKrError
from my_actor.main import KST, BASE_URL, base_datetime, latlon_to_grid, locations_from, pivot, precip_mm, snow_cm
from tests.mock import mock_transport

FIX = Path(__file__).parent / "fixtures"


def client(key="GOOD"):
    return DataGoKrClient(key, BASE_URL, {"dataType": "JSON"}, client=httpx.Client(transport=mock_transport(str(FIX))))


def test_grid_known_points():
    assert latlon_to_grid(37.5665, 126.9780) == (60, 127)  # Seoul City Hall
    assert latlon_to_grid(33.4996, 126.5312) == (53, 38)   # Jeju City
    assert latlon_to_grid(35.1796, 129.0756) == (98, 76)   # Busan City Hall


def test_base_time_selection():
    assert base_datetime("forecast", datetime(2026, 12, 15, 5, 10, tzinfo=KST)) == ("20261215", "0200")
    assert base_datetime("forecast", datetime(2026, 12, 15, 5, 20, tzinfo=KST)) == ("20261215", "0500")
    assert base_datetime("forecast", datetime(2026, 12, 15, 1, 0, tzinfo=KST)) == ("20261214", "2300")
    assert base_datetime("ultra_short", datetime(2026, 12, 15, 10, 50, tzinfo=KST)) == ("20261215", "1030")
    assert base_datetime("now", datetime(2026, 12, 15, 0, 20, tzinfo=KST)) == ("20261214", "2300")


def test_pivot_rows():
    items = list(client().iter_list("getVilageFcst", {}, 5000, page_size=1000))
    rows = pivot(items, {"name": "Seoul", "lat": 37.5665, "lon": 126.978, "nx": 60, "ny": 127}, "forecast")
    assert len(rows) == 2
    r = rows[0]
    assert r["time"] == "2026-12-15T06:00:00+09:00" and r["issuedAt"] == "2026-12-15T05:00:00+09:00"
    assert r["temperatureC"] == -2 and r["sky"] == "Clear" and r["precipitationType"] == "None"
    assert r["precipitationMm"] == 0.0 and r["snowCm"] == 0.0 and r["minTemperatureC"] == -4.0


def test_precip_text():
    assert precip_mm("1mm 미만") == 0.5 and precip_mm("30.0~50.0mm") == 40.0 and precip_mm("50.0mm 이상") == 50.0
    assert precip_mm("2.5mm") == 2.5 and snow_cm("1cm 미만") == 0.5 and snow_cm("5.0cm 이상") == 5.0


def test_locations():
    locs = locations_from({"cities": ["seoul", "Jeju"], "points": [{"name": "Lotte Tower", "latitude": 37.5126, "longitude": 127.1025}]})
    assert [l["name"] for l in locs] == ["Seoul", "Jeju", "Lotte Tower"] and locs[0]["nx"] == 60
    assert locations_from({})[0]["name"] == "Seoul"
    with pytest.raises(ValueError):
        locations_from({"cities": ["Tokyo"]})
    with pytest.raises(ValueError):
        locations_from({"points": [{"latitude": 35.68, "longitude": 139.69}]})


def test_bad_keys():
    for k in ("BAD", "BADJSON"):
        with pytest.raises(DataGoKrError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
            list(client(k).iter_list("getVilageFcst", {}, 1))


def test_sample_data_is_bundled():
    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

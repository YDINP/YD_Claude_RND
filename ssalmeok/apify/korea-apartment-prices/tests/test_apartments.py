import json
from datetime import date
from pathlib import Path

import httpx
import pytest

from my_actor.datagokr import DataGoKrClient, DataGoKrError
from my_actor.main import BASE_URL, OPERATION, keep, months_between, normalize, resolve_district
from tests.mock import mock_transport

FIX = Path(__file__).parent / "fixtures"
ALL = {"includeCancelled": False, "name": "", "minArea": None, "maxArea": None, "minPrice": None, "maxPrice": None}


def rows(key="GOOD"):
    c = DataGoKrClient(key, BASE_URL, {"_type": "json"}, client=httpx.Client(transport=mock_transport(str(FIX))))
    return [normalize(r) for r in c.iter_list(OPERATION, {"LAWD_CD": "11680", "DEAL_YMD": "202610"}, 1000, 1000)]


def test_normalize_units():
    r = rows()
    assert len(r) == 6
    eunma = r[0]
    assert eunma["districtName"] == "Seoul Gangnam-gu" and eunma["apartmentNameKo"] == "은마"
    assert eunma["priceManWon"] == 317000 and eunma["priceKrw"] == 3_170_000_000
    assert eunma["areaM2"] == 76.79 and eunma["areaPyeong"] == 23.2
    assert eunma["pricePerM2Krw"] == round(3_170_000_000 / 76.79)
    assert eunma["dealDate"].startswith("2026-10-") and eunma["currency"] == "KRW"


def test_flags_and_filters():
    r = rows()
    cancelled = [x for x in r if x["cancelled"]]
    assert len(cancelled) == 1 and cancelled[0]["cancelledOn"] == "2026-12-09"
    assert any(x["landLeasehold"] for x in r) and any(x["dealMethod"] == "Direct" for x in r)
    assert len([x for x in r if keep(x, ALL)]) == 5
    assert len([x for x in r if keep(x, {**ALL, "includeCancelled": True})]) == 6
    assert [x["apartmentNameKo"] for x in r if keep(x, {**ALL, "name": "은마"})] == ["은마", "은마"]
    assert all(x["areaM2"] >= 80 for x in r if keep(x, {**ALL, "minArea": 80}))


def test_districts_and_months():
    assert resolve_district("Gangnam") == resolve_district("서울 강남구") == "11680"
    assert resolve_district("1168010300") == "11680"
    with pytest.raises(ValueError, match="ambiguous"):
        resolve_district("Jung-gu")
    with pytest.raises(ValueError, match="unknown"):
        resolve_district("Atlantis")
    assert months_between(None, None, date(2026, 1, 20)) == ["202511", "202512", "202601"]
    with pytest.raises(ValueError):
        months_between("2020-01", "2026-12")


def test_bad_key():
    with pytest.raises(DataGoKrError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
        rows("BADJSON")


def test_sample_data_is_bundled():
    data = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(data) == 5 and all("priceKrw" in r for r in data)

import json
from pathlib import Path

import httpx
import pytest

from my_actor.datagokr import DataGoKrClient, DataGoKrError, parse_body
from my_actor.main import BASE_URL, name_en, normalize, years_from
from tests.mock import mock_transport

FIX = Path(__file__).parent / "fixtures"


def client(key="GOOD"):
    return DataGoKrClient(key, BASE_URL, {"_type": "json"}, client=httpx.Client(transport=mock_transport(str(FIX))))


def test_list_and_normalize():
    rows = [normalize(r, "public_holidays") for r in client().iter_list("getRestDeInfo", {"solYear": 2027}, 100)]
    assert [r["date"] for r in rows] == ["2027-01-01", "2027-02-06", "2027-02-09", "2027-09-15"]
    assert rows[1]["nameEn"] == "Seollal (Lunar New Year)" and rows[1]["weekday"] == "Saturday" and rows[1]["isWeekend"]
    assert rows[2]["isSubstitute"] and rows[2]["nameEn"] == "Substitute holiday"
    assert all(r["countryCode"] == "KR" and r["isHoliday"] for r in rows)


def test_xml_parsing():
    body = parse_body((FIX / "xml_sample.xml").read_text(encoding="utf-8"), 200)
    assert body["totalCount"] == 1 and body["items"][0]["dateName"] == "한글날"
    assert normalize(body["items"][0], "public_holidays")["nameEn"] == "Hangul Day"


def test_bad_keys():
    for k in ("BAD", "BADJSON"):
        with pytest.raises(DataGoKrError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
            list(client(k).iter_list("getRestDeInfo", {}, 1))


def test_name_en_fallbacks():
    assert name_en("대체공휴일(어린이날)") == "Substitute holiday"
    assert name_en("제22대 국회의원선거") == "Election day"
    assert name_en("동지") == "Winter Solstice"


def test_years():
    assert years_from({"years": [2027, 2026, 2027]}) == [2026, 2027]
    assert len(years_from({})) == 2
    with pytest.raises(ValueError):
        years_from({"years": [1990]})


def test_sample_data_is_bundled():
    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

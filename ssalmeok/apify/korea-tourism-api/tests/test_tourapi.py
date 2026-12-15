from pathlib import Path

import httpx
import pytest

from my_actor.main import build_params
from my_actor.tourapi import TourApiClient, TourApiError, normalize_item, normalize_key
from tests.mock import mock_transport

FIX = str(Path(__file__).parent / "fixtures")


def client(key="GOOD", lang="ko"):
    return TourApiClient(key, lang, client=httpx.Client(transport=mock_transport(FIX)))


def test_pagination_stops_at_total():
    rows = list(client().iter_list("searchFestival2", {"eventStartDate": "20261215"}, limit=1000))
    assert len(rows) == 130


def test_limit_respected():
    assert len(list(client().iter_list("searchFestival2", {}, limit=7))) == 7


def test_empty_result():
    assert list(client().iter_list("searchKeyword2", {"keyword": "x"}, limit=10)) == []


def test_bad_key_raises_readable_error():
    with pytest.raises(TourApiError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
        list(client("BAD").iter_list("searchFestival2", {}, limit=1))


def test_bad_key_json_error_raises():
    with pytest.raises(TourApiError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
        list(client("BADJSON").iter_list("areaBasedList2", {}, limit=1))


def test_normalize():
    raw = {"contentid": "1", "contenttypeid": "85", "mapx": "126.9", "mapy": "37.5",
           "eventstartdate": "20261220", "modifiedtime": "20261201120000", "title": " A ", "tel": ""}
    row = normalize_item(raw, "en")
    assert row["contentType"] == "festival"
    assert row["latitude"] == 37.5 and row["longitude"] == 126.9
    assert row["eventStartDate"] == "2026-12-20"
    assert row["modifiedAt"] == "2026-12-01T12:00:00+09:00"
    assert row["title"] == "A" and row["tel"] is None


def test_detail():
    d = client().detail("900001", "15")
    assert d["overview"] and d["intro"]["eventplace"]


def test_encoded_key_is_decoded():
    assert normalize_key("abc%2Bdef%3D%3D") == "abc+def=="


def test_build_params_modes():
    p = build_params({"mode": "nearby", "latitude": 37.5, "longitude": 127.0, "contentType": "restaurant"}, "en")
    assert p["contentTypeId"] == "82" and p["mapX"] == 127.0 and p["radius"] == 2000
    p = build_params({"mode": "festivals", "eventStartDate": "2026-12-20"}, "ko")
    assert p["eventStartDate"] == "20261220" and "contentTypeId" not in p
    p = build_params({"mode": "area", "sort": "A", "onlyWithImage": True}, "ko")
    assert p["arrange"] == "O"
    with pytest.raises(ValueError):
        build_params({"mode": "keyword"}, "ko")
    with pytest.raises(ValueError):
        build_params({"mode": "area", "contentType": "course"}, "en")


def test_sample_data_is_bundled():
    import json
    from pathlib import Path

    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

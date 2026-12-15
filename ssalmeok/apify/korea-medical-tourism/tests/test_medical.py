from pathlib import Path

import httpx
import pytest

from my_actor.kto import KtoApiError, KtoClient
from my_actor.main import SERVICE, build_params, details, normalize
from tests.mock import mock_transport

FIX = str(Path(__file__).parent / "fixtures")


def client(key="GOOD"):
    return KtoClient(key, SERVICE, {"langDivCd": "ENG"}, client=httpx.Client(transport=mock_transport(FIX)))


def test_pagination_and_limit():
    assert len(list(client().iter_list("areaBasedList", {}, limit=1000))) == 150
    assert len(list(client().iter_list("areaBasedList", {}, limit=5))) == 5


def test_bad_keys():
    for k in ("BAD", "BADJSON"):
        with pytest.raises(KtoApiError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
            list(client(k).iter_list("areaBasedList", {}, limit=1))


def test_normalize_keeps_extra_attributes():
    raw = {"contentId": "1", "title": " A ", "mapX": "127", "mapY": "37.5", "baseAddr": "Seoul",
           "mdfcnDt": "20261201120000", "wellnessThemaCd": "EX050300", "tel": ""}
    row = normalize(raw, "en")
    assert row["name"] == "A" and row["latitude"] == 37.5 and row["tel"] is None and row["address"] == "Seoul"
    assert row["modifiedAt"] == "2026-12-01T12:00:00+09:00"
    assert row["attributes"] == {"wellnessThemaCd": "EX050300"}


def test_details_tolerates_missing_operation():
    d = details(client(), "800001")
    assert d["overview"] == "[MOCK] line1\nline2"
    m = d["medical"]
    assert m["languagesSupported"] == ["English", "Japanese"]
    assert m["onlineBooking"] is True and m["internationalCoordinator"] is False
    assert m["mainSpecialties"] == ["Dermatology"] and "socialMedia" not in m
    assert m["other"] == {"newField": "x"}
    assert "intro" not in d


def test_build_params():
    p = build_params({"mode": "nearby", "latitude": 37.5, "longitude": 127.0})
    assert p["mapX"] == 127.0 and p["radius"] == 5000
    assert build_params({"mode": "area", "onlyWithImage": True})["arrange"] == "Q"
    with pytest.raises(ValueError):
        build_params({"mode": "keyword"})


def test_sample_data_is_bundled():
    import json
    from pathlib import Path

    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

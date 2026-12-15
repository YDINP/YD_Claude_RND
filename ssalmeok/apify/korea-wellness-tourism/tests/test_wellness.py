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
    assert len(list(client().iter_list("areaBasedList", {}, limit=1000))) == 120
    assert len(list(client().iter_list("areaBasedList", {}, limit=3))) == 3


def test_bad_keys():
    for k in ("BAD", "BADJSON"):
        with pytest.raises(KtoApiError, match="SERVICE_KEY_IS_NOT_REGISTERED"):
            list(client(k).iter_list("areaBasedList", {}, limit=1))


def test_normalize_theme():
    row = normalize({"contentId": "1", "title": "A", "mapX": "128.6", "mapY": "36.5",
                     "wellnessThemaCd": "EX050200", "contentTypeId": "76"}, "en")
    assert row["theme"] == "jjimjilbang" and row["themeName"].startswith("Jjimjilbang")
    assert row["latitude"] == 36.5 and "attributes" not in row


def test_details_english_fields():
    d = details(client(), "700001", "76", with_images=True)
    assert d["overview"] == "[MOCK] a\nb"
    assert d["visitInfo"] == {"openingHours": "06:00-20:00", "closedDays": "Mondays",
                              "parking": "Available", "infoPhone": "+82-54-000"}
    assert d["facts"][0] == {"name": "Facility fees", "text": "[MOCK] Adults 6,500 won"}
    assert [i["license"] for i in d["images"]] == ["Type1", "Type3"]
    assert "images" not in details(client(), "700001", "76", with_images=False)


def test_build_params():
    p = build_params({"mode": "area", "theme": "nature_healing", "regionCode": "51"})
    assert p["wellnessThemaCd"] == "EX050700" and p["lDongRegnCd"] == "51"
    assert build_params({"mode": "nearby", "latitude": 37.5, "longitude": 127.0})["radius"] == 10000
    with pytest.raises(ValueError):
        build_params({"mode": "area", "theme": "sauna"})
    with pytest.raises(ValueError):
        build_params({"mode": "keyword"})


def test_sample_data_is_bundled():
    import json
    from pathlib import Path

    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

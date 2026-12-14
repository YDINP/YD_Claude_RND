from pathlib import Path

import httpx
import pytest

from my_actor.kto import KtoClient
from my_actor.main import SERVICE, aggregate_monthly, date_range, filter_row, normalize
from tests.mock import mock_transport

FIX = str(Path(__file__).parent / "fixtures")


def rows():
    c = KtoClient("GOOD", SERVICE, client=httpx.Client(transport=mock_transport(FIX)))
    return [normalize(r, "province") for r in c.iter_list("metcoRegnVisitrDDList", {}, 10**6, page_size=1000)]


def test_normalize_english_and_types():
    r = rows()
    assert len(r) == 18
    assert r[0]["regionNameEn"] == "Seoul" and r[0]["visitorType"] == "local_resident"
    assert r[0]["date"] == "2026-11-30" and r[0]["visitors"] == 1000.5


def test_filters():
    r = rows()
    jeju_foreign = [x for x in r if filter_row(x, {"regions": ["Jeju"], "visitorTypes": ["foreign_visitor"]})]
    assert len(jeju_foreign) == 3
    assert all(filter_row(x, {}) for x in r)


def test_monthly_aggregate():
    m = aggregate_monthly(rows())
    assert len(m) == 12
    nov = [x for x in m if x["month"] == "2026-11"]
    assert len(nov) == 6 and nov[0]["days"] == 1
    dec = [x for x in m if x["month"] == "2026-12"][0]
    assert dec["visitors"] == 2001.0 and dec["dailyAverage"] == 1000.5


def test_date_range():
    assert date_range({"startDate": "2026-11-01", "endDate": "2026-11-30"}) == ("20261101", "20261130")
    with pytest.raises(ValueError):
        date_range({"startDate": "2026-12-01", "endDate": "2026-11-01"})
    s, e = date_range({})
    assert s <= e

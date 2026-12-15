import json
from pathlib import Path

import pytest

from my_actor.main import NtsClient, NtsError, brn_checksum_ok, clean_brn, fmt_brn, normalize
from tests.mock_nts import mock_client


def test_checksum():
    assert brn_checksum_ok("1248100998")      # Samsung Electronics
    assert brn_checksum_ok("2208162517")      # NAVER
    assert not brn_checksum_ok("1248100999")
    assert not brn_checksum_ok("12345")
    assert clean_brn("124-81-00998") == "1248100998" and fmt_brn("1248100998") == "124-81-00998"


def test_status_normalize():
    c = NtsClient("GOOD", mock_client(""))
    raw = c.status(["1248100998", "2208162517", "1111111119"])
    rows = [normalize(r, r["b_no"]) for r in raw]
    assert rows[0]["status"] == "Active" and rows[0]["taxType"] == "VAT general taxpayer" and rows[0]["registered"]
    assert rows[1]["status"] == "Closed" and rows[1]["closedOn"] == "2020-01-31"
    assert rows[2]["registered"] is False and rows[2]["status"] == "Not registered"


def test_bad_key():
    with pytest.raises(NtsError, match="SERVICE_KEY"):
        NtsClient("BAD", mock_client("")).status(["1248100998"])


def test_sample_data_is_bundled():
    rows = json.loads((Path(__file__).parent.parent / "my_actor" / "sample_data.json").read_text(encoding="utf-8"))
    assert len(rows) == 5 and all(isinstance(r, dict) for r in rows)

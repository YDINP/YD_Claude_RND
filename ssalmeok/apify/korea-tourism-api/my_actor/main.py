from __future__ import annotations

import json
import os
from pathlib import Path
from datetime import date

import httpx
from apify import Actor

from .tourapi import OPERATIONS, TourApiClient, TourApiError, content_type_id, normalize_item

KEY_HELP = (
    "A free data.go.kr service key is required. Get one in ~5 minutes: "
    "https://www.data.go.kr/data/15101578/openapi.do (Korean) and "
    "https://www.data.go.kr/data/15101753/openapi.do (English) -> 'Apply for use'. "
    "Paste the 'Decoding' key into the serviceKey input."
)


def build_params(inp: dict, language: str) -> dict:
    mode = inp.get("mode", "festivals")
    params: dict = {
        "arrange": inp.get("sort", "C"),
        "lDongRegnCd": inp.get("regionCode"),
        "lDongSignguCd": inp.get("districtCode") if inp.get("regionCode") else None,
        "lclsSystm1": inp.get("category1"),
    }
    if inp.get("onlyWithImage"):
        params["arrange"] = {"A": "O", "C": "Q", "D": "R", "E": "S"}.get(inp.get("sort", "C"), "Q")
    if mode not in ("festivals", "stays"):
        params["contentTypeId"] = content_type_id(language, inp.get("contentType"))
    if mode == "festivals":
        params["eventStartDate"] = (inp.get("eventStartDate") or date.today().isoformat()).replace("-", "")
        if inp.get("eventEndDate"):
            params["eventEndDate"] = inp["eventEndDate"].replace("-", "")
    elif mode == "keyword":
        if not inp.get("keyword"):
            raise ValueError("mode 'keyword' needs the keyword input")
        params["keyword"] = inp["keyword"]
    elif mode == "nearby":
        if inp.get("latitude") is None or inp.get("longitude") is None:
            raise ValueError("mode 'nearby' needs latitude and longitude")
        params["mapX"] = inp["longitude"]
        params["mapY"] = inp["latitude"]
        params["radius"] = min(int(inp.get("radiusMeters", 2000)), 20000)
    return params


def make_client(key: str, language: str) -> TourApiClient:
    fixtures = os.environ.get("KTA_FIXTURES")
    if fixtures:
        from tests.mock import mock_transport

        return TourApiClient(key, language, client=httpx.Client(transport=mock_transport(fixtures)))
    return TourApiClient(key, language)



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

async def main() -> None:
    async with Actor:
        inp = await Actor.get_input() or {}
        key = inp.get("serviceKey") or os.environ.get("DATA_GO_KR_KEY")
        if not key:
            await push_samples(f"no data.go.kr service key was given. {KEY_HELP}")
            return
        language = inp.get("language", "ko")
        mode = inp.get("mode", "festivals")
        limit = int(inp.get("maxItems", 100))
        with_details = bool(inp.get("includeDetails"))
        event = "place-with-details" if with_details else "place"

        try:
            params = build_params(inp, language)
            client = make_client(key, language)
        except ValueError as e:
            await Actor.fail(status_message=str(e))
            return

        Actor.log.info(f"mode={mode} language={language} limit={limit} details={with_details}")
        count = 0
        try:
            for raw in client.iter_list(OPERATIONS[mode], params, limit):
                row = normalize_item(raw, language)
                if with_details and row["contentId"]:
                    row.update(client.detail(row["contentId"], row["contentTypeId"]))
                result = await Actor.push_data(row, charged_event_name=event)
                count += 1
                if result and result.event_charge_limit_reached:
                    Actor.log.info("Max charge reached, stopping.")
                    break
        except TourApiError as e:
            msg = str(e)
            if "SERVICE_KEY" in msg or "등록되지 않은" in msg:
                await push_samples(f"the data.go.kr key was rejected ({msg.split(':', 1)[-1].strip()}).")
                return
            await Actor.fail(status_message=msg)
            return
        await Actor.set_status_message(f"Saved {count} places")
        Actor.log.info(f"done: {count} items")

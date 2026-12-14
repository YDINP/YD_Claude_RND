from __future__ import annotations

import json
from pathlib import Path

import httpx

BAD_KEY_XML = (
    "<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg>"
    "<returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg>"
    "<returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>"
)


def mock_transport(fixtures_dir: str) -> httpx.MockTransport:
    root = Path(fixtures_dir)

    def handler(request: httpx.Request) -> httpx.Response:
        q = request.url.params
        if q.get("serviceKey") == "BAD":
            return httpx.Response(200, text=BAD_KEY_XML)
        if q.get("serviceKey") == "BADJSON":
            return httpx.Response(403, json={"OpenAPI_ServiceResponse": {"cmmMsgHeader": {
                "errMsg": "SERVICE_KEY_IS_NOT_REGISTERED_ERROR", "returnAuthMsg": "x", "returnReasonCode": "30"}}})
        op = request.url.path.rsplit("/", 1)[-1]
        page = q.get("pageNo", "1")
        dated = root / f"{op}_{q.get('startYmd')}.json"
        if q.get("startYmd") and q.get("startYmd") == q.get("endYmd") and q.get("numOfRows") == "1":
            f = dated if dated.exists() else None
            if f is None:
                body = {"response": {"header": {"resultCode": "0000", "resultMsg": "OK"},
                                     "body": {"items": "", "numOfRows": 1, "pageNo": 1, "totalCount": 0}}}
                return httpx.Response(200, json=body)
            return httpx.Response(200, text=f.read_text(encoding="utf-8"))
        f = root / f"{op}_p{page}.json"
        if not f.exists():
            f = root / f"{op}.json"
        if not f.exists():
            body = {"response": {"header": {"resultCode": "0000", "resultMsg": "OK"},
                                 "body": {"items": "", "numOfRows": 0, "pageNo": int(page), "totalCount": 0}}}
            return httpx.Response(200, json=body)
        return httpx.Response(200, text=f.read_text(encoding="utf-8"))

    return httpx.MockTransport(handler)

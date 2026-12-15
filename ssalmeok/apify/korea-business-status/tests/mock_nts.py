from __future__ import annotations

import json

import httpx

KNOWN = {
    "1248100998": {"b_stt": "계속사업자", "b_stt_cd": "01", "tax_type": "부가가치세 일반과세자", "tax_type_cd": "01",
                   "end_dt": "", "utcc_yn": "N", "tax_type_change_dt": "", "invoice_apply_dt": "",
                   "rbf_tax_type": "해당없음", "rbf_tax_type_cd": "99"},
    "2208162517": {"b_stt": "폐업자", "b_stt_cd": "03", "tax_type": "부가가치세 일반과세자", "tax_type_cd": "01",
                   "end_dt": "20200131", "utcc_yn": "N", "tax_type_change_dt": "", "invoice_apply_dt": "",
                   "rbf_tax_type": "해당없음", "rbf_tax_type_cd": "99"},
}


def mock_client(_fixtures: str) -> httpx.Client:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.params.get("serviceKey") == "BAD":
            return httpx.Response(401, json={"code": -4, "msg": "등록되지 않은 인증키 입니다."})
        body = json.loads(request.content)
        data = []
        for b in body["b_no"]:
            row = KNOWN.get(b, {"b_stt": "", "b_stt_cd": "", "tax_type": "국세청에 등록되지 않은 사업자등록번호입니다.",
                                "tax_type_cd": "", "end_dt": "", "utcc_yn": "", "tax_type_change_dt": "",
                                "invoice_apply_dt": "", "rbf_tax_type": "", "rbf_tax_type_cd": ""})
            data.append({"b_no": b, **row})
        return httpx.Response(200, json={"request_cnt": len(data), "match_cnt": len(data), "status_code": "OK", "data": data})

    return httpx.Client(transport=httpx.MockTransport(handler))

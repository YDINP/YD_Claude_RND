# 공통 규칙 — 쌀먹 잔여 작업 ({MD})
- 브라우저는 ego lite 만(`ego-browser skill` 먼저). 크롬·playwright MCP 금지. 로그인·자동입력 방지·인증번호는 사용자 몫(handOff).
- 결제·새 가입·약관 동의 금지(필요하면 그 화면까지 열고 handOff). 개인정보는 `tools/events/pii.mjs` 로만, 출력 금지.
- 쌀먹 워크트리 커밋 금지(파일만 남기면 코디가 커밋). 임시 파일 D:/Temp/misc-{MMDD}/<레인>.
- 한국어·쉬운 말. 끝나면 worker_done 10줄 이내(결과·만든 파일·사용자 몫).

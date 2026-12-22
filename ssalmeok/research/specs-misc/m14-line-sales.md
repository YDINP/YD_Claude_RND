<!-- model: sonnet -->
# 레인 m14 — 판매 페이지에 LINE Creators 숫자 추가

사용자가 ego lite 에서 LINE Creators Market 로그인을 마쳤다(12/22 21시). `ssalmeok/dashboard/sales-stats.mjs` 의 LINE 부분은 지금 «로그인 필요»만 표시한다.
1. `ego-browser skill` 먼저. ego lite space 에서 LINE Creators Market 판매자 화면을 열어 스티커 세트 수(판매 중·심사 중·반려), 이번 달·지난 달 판매/수익, 출금 가능 금액과 최소 출금선을 **읽기만** 한다(아무것도 누르거나 바꾸지 않음). 내부 JSON 이 있으면 그걸 쓴다.
2. sales-stats.mjs 에 LINE 읽기를 넣고 한 번 돌려 `sales-stats.json`·`sales.html`(build.py) 갱신, 화면 숫자와 대조.
3. 로그인이 다시 풀려 있으면 handOff 말고 코디에 보고. 크롬·playwright MCP 금지, 쿠키 지우기 금지.
worker_done 3줄: LINE 현재 숫자, 바꾼 파일, 남은 문제.

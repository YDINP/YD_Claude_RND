<!-- model: sonnet -->
# 레인 m13 — 판매처 전용 페이지 (현황판 blogs.html 처럼)

사용자 요청: «블로그처럼 판매류들도 페이지 따로 빼서 관리할 것». 본보기: `ssalmeok/dashboard/blogs.html`·`blog-stats.mjs`·`build.py`(블로그 페이지를 만든 방식 그대로 따라 하기).

## 대상 판매처 (먼저 `research/29-platform-sweep.md`, `targets.json` platforms, `line-stickers/`, `stock-next/`, `postype/`, `apify/` 로 확정)
KDP(우리 책 6권+), LINE 스티커, OGQ 마켓, 미리캔버스 템플릿(심사 20건), Adobe Stock, Magnific(Freepik), Apify 액터, 포스타입, 그 밖에 지금 계정이 있는 판매처. Etsy·Redbubble 은 제외.

## 수집기 `ssalmeok/dashboard/sales-stats.mjs` → `sales-stats.json`
- 판매처마다: 등록 상품 수, 심사 중/승인/거절 수, 오늘·이번 달 판매 건수·수익(통화 그대로 + 원화 환산), 출금 가능 잔액과 최소 출금액, 최근 판매 1건, 다음 할 일 한 줄(예: 미리캔버스 남은 업로드 11장·하루 8개).
- 로그인 필요한 판매자 화면은 `ego-browser` 스킬(먼저 `ego-browser skill`)로 ego lite space 에서 읽기. 내부 JSON 을 찾으면 그걸로. 로그인 풀림·로봇 확인은 handOff 없이 «로그인 필요»로 표시하고 코디에 알림. 크롬·playwright MCP 금지, 쿠키 지우기 금지. 판매 화면에서 아무것도 바꾸지 않음(읽기만).
- 하루 매출이 자주 안 바뀌므로 하루 3번(09·15·21시)이면 충분. 실패 판매처는 건너뛰고 오류 한 줄.
- 14일 기록 유지.

## 표시 `dashboard/sales.html` (build.py 가 생성)
- 맨 위: 이번 달 판매 합계(원), 오늘 판매, 출금 가능 합계, 심사 대기 합계.
- 판매처별 카드: 이름·판매자 화면 링크, 상품 수(승인/심사/거절), 오늘·이달 수익, 출금 가능·최소 출금선 막대, 최근 판매, 다음 할 일.
- 아래 14일 추이 표, 마지막 수집 시각, 로그인 필요 판매처 표시.
- index.html 위쪽 «블로그 통계» 링크 옆에 «판매» 링크, sales.html·blogs.html 서로 이동 링크.
- 블로그 페이지와 같은 디자인 톤, 숫자 크게.

## 자동 실행
작업 스케줄러 `Ssalmeok-SalesStats` 09·15·21시 숨김 실행(`D:/park/YD_Claude_RND/tools/hidden-tasks/` run-hidden.vbs + ASCII·CRLF .cmd + 한글 경로는 .mjs 로더, `ssalmeok-blog-stats.*` 본보기). 21시 실행은 판매가 있으면 텔레그램 «쌀먹 보고» 한 줄(`tg-note.mjs`).

## 끝
한 번 돌려 판매처 1곳 이상 실제 화면과 숫자 대조. worker_done 8줄 이내: 판매처별 현재 숫자, 만든 파일, 안 되는 판매처와 이유, 사용자 몫.

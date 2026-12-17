<!-- tab: 포인트 {MODE} {MD} -->
# 레인: naver-points — 네이버페이 포인트 ({MODE})

> **⏸ 12/17 22:45 보류**: 네이버 이용약관(시행 2026-12-16)이 사전 허락 없는 자동 로그인·게시·검색·클릭을 금지함(원문 확인: https://policy.naver.com/rules/service.html). 사용자 결정 전까지 이 레인을 실행하지 않는다.

## 목표
- morning: 정보글 링크 적립 + 미션 클릭, 잔액 확인
- evening: 쇼핑라이브 1원 카드 (방송 뒤, 21시 무렵)

## 도구
`tools/naver-points/README.md` 를 먼저 읽고 그대로 실행한다. 브라우저는 **ego lite**(12/13~, `ego-run.sh` 가 작업 공간을 만들고 끝나면 닫음).
- morning: `cd tools/naver-points && DLOG=dlog_{MMDD}.txt timeout 1700 bash ../agent-browser/ego-run.sh daily_log.mjs > dl_{MMDD}.out` (10분 넘게 걸림 — 백그라운드로 돌리고 끝날 때까지 기다림)
- evening: `cd tools/naver-points && timeout 1500 bash ../agent-browser/ego-run.sh live4.mjs > live_{MMDD}.out`
- 잔액: `bash ../agent-browser/ego-run.sh bal.mjs`
- 출력 끝에 `ego-run: 사용자 손이 필요한 상태로 남김` 이 보이면(로그인 풀림·권한 팝업) **ego 로그인 대기** 게이트로 보고하고 멈춘다. **9301 크롬으로 우회 금지(12/14 사용자: 무조건 ego lite)** — 막히면 ego 작업 공간 handOff 로 사용자에게 요청.

## 쓰는 파일
- `reports/공모전/네이버포인트_허가대기목록.md` — 날짜별 한 줄(적립액·잔액), 새로 본 동의형 미션은 A/B 표에 번호 붙여 추가
- `reports/공모전/CURRENT_STATUS.md` 의 오늘 표에 포인트 한 줄 (contests 레인과 같은 파일 — 자기 줄만 추가)

## 게이트
- 「알림받기」「구독」「동의」가 붙은 미션은 누르지 말고 허가 대기 목록에 추가 → 보고의 게이트 칸에 번호.
- 이미 허가된 항목(목록에 ✅ 사용자 허가)만 `store_alarm.mjs`·`brand_alarm.mjs` 로 `GO=1`.
- 잔액이 전날보다 줄었으면 사용자가 직접 썼을 수 있음 — 추정하지 말고 이상 칸에 적는다.

## 완료 증거
출력 로그의 적립 합계, `bal.mjs` 잔액, 허가 대기 목록 커밋 해시.
커밋: `chore(reports): {MD} 네이버포인트 +N원`

## 사용자 패스 목록
- DB손해보험 미션·페이지(12/14 사용자 "패스") — 열지도 누르지도 말 것, 동의·상담 신청 유도 페이지 포함.
- **보험 관련 미션 전부 제외**(12/15 사용자 "네이버포인트는 보험x") — 자동차보험료 확인·보험 상담·보장 분석 등 «보험»·«손보» 글자가 있는 카드는 열지도 누르지도 말 것(daily_log.mjs 필터 적용).

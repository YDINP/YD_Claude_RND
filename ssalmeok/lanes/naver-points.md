<!-- tab: 포인트 {MODE} {MD} -->
# 레인: naver-points — 네이버페이 포인트 ({MODE})

## 목표
- morning: 정보글 링크 적립 + 미션 클릭, 잔액 확인
- evening: 쇼핑라이브 1원 카드 (방송 뒤, 21시 무렵)

## 도구
`tools/naver-points/README.md` 를 먼저 읽고 그대로 실행한다.
- morning: `cd tools/naver-points && DLOG=dlog_{MMDD}.txt timeout 1700 node ../agent-browser/cdp-run.mjs 9301 daily_log.mjs > dl_{MMDD}.out` (10분 넘게 걸림 — 백그라운드로 돌리고 끝날 때까지 기다림)
- evening: `cd tools/naver-points && timeout 1500 node ../agent-browser/cdp-run.mjs 9301 live4.mjs > live_{MMDD}.out`
- 잔액: `bal.mjs`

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

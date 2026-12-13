# 네이버페이 포인트 스크립트

ego lite 브라우저에서 `tools/agent-browser/ego-run.sh`로 실행한다(2026-12-13~). 되돌리기: `bash ../agent-browser/ego-run.sh X.mjs` 대신 `node ../agent-browser/cdp-run.mjs 9301 X.mjs`(에이전트 Chrome, 프로필 contest). 결과는 `reports/공모전/네이버포인트_허가대기목록.md`에 날짜별 한 줄로 적는다.

| 파일 | 용도 | 실행 |
|---|---|---|
| `daily_log.mjs` | 아침 루틴: 정보글 링크(다모앙 오늘 글 + 퀘이사존·뽐뿌·루리웹 최근 [네이버페이] 글 6개씩, eventId 중복 제거) + 미션 클릭. 10분 넘게 걸려 백그라운드로 | `cd tools/naver-points && DLOG=dlog_MMDD.txt timeout 1700 bash ../agent-browser/ego-run.sh daily_log.mjs > dl_MMDD.out` |
| `links_only.mjs` | 아침 루틴 중 정보글 링크 적립만 따로(다모앙 외 추가분만 누름) | `DLOG=links_MMDD.txt timeout 1200 bash ../agent-browser/ego-run.sh links_only.mjs` |
| `live4.mjs` | 저녁 쇼핑라이브 1원 카드 (방송 뒤, 21시 무렵) | `cd tools/naver-points && timeout 1500 bash ../agent-browser/ego-run.sh live4.mjs > live_MMDD.out` |
| `store_alarm.mjs` | 「포인트 쉽게 받기」 브랜드스토어 알림받기 카드 열기 (`BRAND=`, `GO=1`이면 누름) — **사용자 허가 건만** | 위와 같은 방식 |
| `brand_alarm.mjs` / `ev_alarm.mjs` | 스토어·행사 페이지의 알림받기 버튼 상태 확인 (`GO=1`이면 누름) | 위와 같은 방식 |
| `daily.mjs` | daily_log 의 옛판. live4 앞부분(공용 함수)의 원본 | — |

- 출력 파일(`*.out`, `dlog_*.txt`)은 커밋하지 않는다.
- ego-run 은 끝나면 자기 작업 공간 탭만 닫는다(9301 판은 CDP `/json/close/<id>`로만 닫는다). Chrome 을 이미지 이름으로 종료하지 않는다.
- 2026-11-22 임시 폴더가 정리되어 스크립트가 사라진 일이 있어 이곳(D: 저장소)으로 옮겼다.

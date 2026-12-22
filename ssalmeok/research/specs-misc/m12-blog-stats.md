<!-- model: sonnet -->
# 레인 m12 — 블로그 하루 방문자·오늘 조회수 1위 글을 현황판에 띄우기

사용자 요청: «블로그들 하루 방문자랑 금일 제일 많은 뷰의 포스팅 볼 수 있게 만들어줘».

## 대상 블로그 (먼저 확인)
`ssalmeok/lanes/tistory-blog.md`, `lanes/naver-blog.md`, 메모리/문서로 목록 확정: 티스토리 3개(creator26748 «PC 해결 노트», gigi-pick-note «기기 고르는 노트», warning-light-note «집과 차 경고등 사전»), 네이버 블로그(자동 글쓰기 계정), 뭉게 워드프레스(ai-revenue-blog 이전처, 코드 `D:/Projects/Ben_Claude`·`ai-revenue-blog`), 라이프 블로그가 따로 살아 있으면 그것도.

## 수집기 `ssalmeok/dashboard/blog-stats.mjs`
- 블로그마다: 오늘 방문자, 어제 방문자, 누적(있으면), **오늘 조회수 1위 글 제목·URL·조회수**(오늘 값이 없으면 어제 1위로 표시하고 «어제» 표기).
- 티스토리·네이버는 관리자 통계 화면이 로그인 필요 → `ego-browser` 스킬(먼저 `ego-browser skill`)로 ego lite space 에서 열기(사용자 ego 프로필에 로그인돼 있음). 화면 긁기보다 통계 화면이 부르는 내부 JSON(네트워크) 을 찾아 쓰면 더 좋다. 로그인이 풀려 있으면 handOff 로 사용자에게(코디에 알림). 크롬·playwright MCP 금지, 쿠키 지우기 금지.
- 워드프레스는 REST·플러그인 통계(Jetpack/WP Statistics 등) 중 있는 것. Ben_Claude .env 의 앱 비밀번호를 스크립트 안에서만 읽고 출력 금지. 통계 수단이 없으면 «통계 없음»으로 두고 방법 제안만.
- 결과를 `ssalmeok/dashboard/blog-stats.json` 에 저장(날짜별 기록 14일 유지 → 7일 추이).
- 실패한 블로그는 건너뛰고 오류 한 줄 기록, 전체는 멈추지 않게.

## 표시
- `dashboard/build.py` 가 만드는 `index.html` 에 «블로그» 칸 추가: 블로그별 한 줄(이름 · 오늘 방문자 · 어제 대비 ↑↓ · 오늘 1위 글 제목 링크와 조회수) + 7일 작은 막대. 기존 디자인 톤 유지, 숫자 크게.
- 텔레그램은 하루 한 번 저녁 요약(`node ssalmeok/dashboard/tg-note.mjs`)에 블로그 합계·1위 글 한 줄 — 수집기에 `--tg` 옵션으로.

## 자동 실행
- 작업 스케줄러에 1시간마다(07~24시) 숨김 실행, 21:30 은 `--tg`. 숨김 실행은 `D:/park/YD_Claude_RND/tools/hidden-tasks/` 의 run-hidden.vbs + .cmd 패턴(.cmd 는 CRLF·ASCII만). 작업 이름 `Ssalmeok-BlogStats`.
- 한 번 직접 돌려 숫자가 실제 화면 값과 맞는지 블로그 1개 이상 대조.

## 끝
worker_done 8줄 이내: 블로그별 오늘 방문자·1위 글, 만든 파일, 안 되는 블로그와 이유, 사용자 몫.

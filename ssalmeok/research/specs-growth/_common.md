# 공통 규칙 — 포스팅 유입·디자인 고도화 레인 ({MD})

목표(사용자 12/20): «쌀먹류 최대한 돈 벌 수 있게», 포스팅(뭉게 WordPress mungge.com · 네이버 블로그 자동 글쓰기 · Threads 자동 게시)의 **유입을 늘리고 글 디자인을 고도화**할 방안을 여러 방면에서 조사하고, 바로 붙일 수 있는 형태(패치 초안·시제품)까지 만든다. 이 단계는 조사+시제품까지, 실제 사이트 반영은 코디네이터(팀장)가 모아서 한다.

## 현황 (먼저 읽기)
- 뭉게: D:/park/YD_Claude_RND/ai-revenue-blog (Astro 아님, WP 발행 스크립트 scripts/generate-post.mjs·publish-wordpress.mjs·generate-threads.mjs, 계산기 tools-new/). 최근 진단 `ssalmeok/research/36-mungge-monetization.md`(계산기 36개, 글 220편, 월 PV 약 3~4천, GA4 하루 40~80세션, 애드센스·쿠팡만 노출, 애드핏은 9/27부터 꺼짐). 12/19 급증: Threads 링크로 «회계·재무 자격증 TOP5» 글 122회.
- 네이버: D:/Projects/Ben_Claude/automation (naver-run.mjs 등, 매일 2편 예약 발행). 지금 다른 작업자가 붙여넣기 실패를 고치는 중 → **이 폴더 코드는 읽기만**, 바꿀 점은 패치 초안으로.
- 이미 다른 작업자가 하는 것(겹치지 말 것): 뉴스 수집 도구·«돈 되는 주제 후보» 시제품(ai-revenue-blog/tools-news/)과 수익 요소 규칙(계산기 링크·쿠팡·뉴스레터 CTA·시즌 캘린더) → `ssalmeok/research/37-news-feed-and-posting-monetization.md`. 레인은 **유입과 디자인**에 집중하고 수익 요소는 37번을 참조만.

## 지킬 것
- 브라우저는 ego lite 만(`ego-browser nodejs`, 스킬 `ego-browser` 먼저 `ego-browser skill` 로 안내 읽기). 크롬·playwright MCP·9301 금지(훅이 막음, 우회 금지). 로그인된 세션(Google Search Console·Gmail·뭉게 WP 관리자)은 **읽기만**.
- 실제 발행·수정 금지: WordPress 글/페이지/테마/플러그인/광고 설정, 네이버 글, Threads 게시. X 는 읽기만(좋아요·팔로우·게시 금지). Threads·더쿠 등에서 남의 글 자동 수집 금지(공식 API·공개 통계·우리 계정 기록만).
- 새 가입·결제·유료 API 키 금지. 키 없는 공개 API·오픈소스만.
- 커밋 금지(쌀먹 워크트리·ai-revenue-blog 둘 다, 여러 레인이 동시에 커밋하면 잠금 충돌) — 파일만 남기면 팀장이 커밋한다. 자기 레인 폴더·문서만 쓴다.
- 무거운 임시 파일·설치물은 D: 아래(예: D:/Temp/growth-{MMDD}/<레인>). CPU 90% 넘기지 말 것.
- 숫자는 출처(파일·URL)와 함께, 추정이면 «추정». «경쟁자 없음» 같은 단정은 직접 열어 확인한 것만.
- 한국어로 쓴다. 쉬운 말, 조어 금지.

## 끝낼 때
결과 문서를 지정 경로에 쓰고 `worker_done` 보고는 10줄 이내: 핵심 결론 3줄, «바로 붙일 것» 상위 5(예상 효과·작업량·위험), 만든 파일 경로, 팀장이 결정할 것.

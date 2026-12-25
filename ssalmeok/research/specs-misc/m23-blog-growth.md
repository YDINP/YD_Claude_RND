<!-- model: sonnet -->
# 레인 m23 — 블로그 GA4·SEO·애드센스 점검과 바로 할 수 있는 개선 (12/25)

대상: 티스토리 3곳(creator26748·gigi-pick-note·warning-light-note), 네이버 블로그, 뭉게 워드프레스(ai-revenue-blog). 먼저 읽기: `ssalmeok/lanes/tistory-blog.md`, `research/48~52`(티스토리 수익화), `dashboard/blog-stats.mjs`(현재 통계 수집 방식).
1. **GA4**: 뭉게 GA4 가 하루 1회 집계라 실시간이 없음 → 원인(데이터 API 동기화·속성 설정) 확인, 고칠 수 있으면 고치기. 티스토리 3곳에 GA4 측정 ID 연결돼 있는지(스킨 head), 없으면 스킨 편집으로 추가(같은 계정에 속성 새로 만들기는 OK, 결제·약관 화면은 멈춤).
2. **SEO**: CLAUDE.md 의 claude-seo 방식(플러그인 폴더 `$CLAUDE_CONFIG_DIR/plugins/cache/agricidaniel-claude-seo/claude-seo/2.6.3` 의 skills/seo/SKILL.md 읽고 스크립트 실행, 키 필요한 단계는 건너뜀)으로 5곳 빠른 점검: 색인(구글 서치콘솔·네이버 서치어드바이저 등록·사이트맵·RSS 제출 상태), 제목·설명 메타, 내부 링크, 깨진 링크, 페이지 속도. 티스토리 3곳의 서치콘솔/서치어드바이저 메타 태그 미등록이 남아 있으면 등록(소유 확인 자동입력 방지 글자가 뜨면 handOff 말고 «사용자 몫»으로 기록).
3. **애드센스·광고**: 블로그별 승인 조건 충족 여부(공개 글 수, 필수 페이지, 트래픽), 신청 가능한 곳과 날짜 추정, 뭉게의 현재 광고 상태(애드센스·애드핏). 신청 자체는 사용자 몫(본인 확인·세금 정보)이니 «신청 준비 완료 체크리스트»까지만.
4. 결과 문서 `ssalmeok/research/58-blog-growth-1225.md`: 블로그별 표(방문자·색인·광고 상태·바로 한 일·사용자 몫), 다음 2주 할 일 상위 5.
`ego-browser skill` 먼저. 크롬·playwright MCP 금지. 쌀먹 커밋은 코디가. worker_done 8줄.

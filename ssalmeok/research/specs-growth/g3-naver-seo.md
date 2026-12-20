<!-- tab: 유입 g3 네이버 -->
<!-- model: sonnet -->
# 레인 g3 — 네이버 검색 유입 (네이버 블로그 자동 글쓰기)

**질문:** 매일 2편 올리는 네이버 글이 검색 상위에 오르고 체류가 길어지려면 무엇을 바꿔야 하나?

1. 2026년 네이버 블로그 검색 로직(C-Rank, D.I.A+, 스마트블록, AI 브리핑 등) 공식 발표·신뢰할 만한 분석을 조사(스킬 `naver-blog-research` 로 상위 노출 글 실제 구조 확인 — 글자 수·이미지 수·소제목·키워드 배치·동영상·지도·표). 자동화·AI 글에 대한 네이버 정책(저품질·유사문서) 확인.
2. 우리 자동화(D:/Projects/Ben_Claude/automation 의 naver-run.mjs·naver-rewrite.mjs·naver-humanize.mjs·naver-publish.mjs·daily-topics.json, 로그 .logs/naver-run-daily.log, .naver-state.json — 읽기만)가 만든 최근 글 3~5편을 ego 로 열어 상위 글과 비교. 키워드 선정(검색광고 API 월 검색량만 보는지, 경쟁도·스마트블록 여부까지 보는지), 발행 시각, 태그, 이미지.
3. 산출물: 바꿀 점 우선순위 + 코드 패치 초안(diff, 적용은 팀장) + 키워드 선정 개선 규칙 → 문서 `ssalmeok/research/40-naver-seo.md` (+ 필요하면 `ssalmeok/research/specs-growth/out/g3/`).

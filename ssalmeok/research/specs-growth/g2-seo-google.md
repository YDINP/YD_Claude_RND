<!-- tab: 유입 g2 구글 SEO -->
<!-- model: opus -->
# 레인 g2 — 구글 검색 유입 (뭉게)

**질문:** 뭉게 유입의 절반 이상인 구글 검색에서 클릭을 가장 싸게 늘리는 수는?

1. Search Console(ego 로그인 세션, 읽기만): 실적 > 최근 3개월 검색어·페이지별 노출·클릭·CTR·순위를 표로 뽑는다(화면 텍스트 추출, 필요하면 내보내기 대신 표 읽기). «노출 많고 CTR 낮은 글»(순위 5~20) 상위 30, «순위 11~20 → 1페이지 가능» 후보, 색인 안 된 페이지 사유(페이지 > 색인 생성), 상단 알림 «다른 사이트 2개가 이 사이트로 이전 중» 이 무슨 뜻인지(설정 > 주소 변경) 확인.
2. 기술 SEO 점검: claude-seo 스크립트(전역 CLAUDE.md 의 방법: `$CLAUDE_CONFIG_DIR/plugins/cache/agricidaniel-claude-seo/claude-seo/2.6.3` 의 skills/seo/SKILL.md 읽고 scripts/claude-seo run) 로 사이트맵·robots·구조화 데이터(Article·FAQ·HowTo·계산기 SoftwareApplication/WebApplication)·canonical·중복·내부 링크·Core Web Vitals(PageSpeed Insights 공개 API, 키 없이 몇 건만).
3. 산출물: 글별 «새 제목·메타 설명 제안» CSV(현재/제안/근거 검색어), 구조화 데이터 조각, 내부 링크 보강 목록, 기술 문제 목록 → `D:/park/YD_Claude_RND/ai-revenue-blog/seo-1220/` + 문서 `ssalmeok/research/39-google-seo.md`. 제목 바꾸기는 클릭률 개선 근거가 있는 것만, 순위 잘 나오는 글 건드리는 위험도 표시.

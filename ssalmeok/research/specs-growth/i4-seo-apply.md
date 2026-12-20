<!-- tab: 반영 i4 검색 -->
<!-- model: sonnet -->
# 반영 레인 i4 — 구글 색인·404 정리 적용 (코디 결정 완료, 묻지 말고 진행)

g2 결과: `ssalmeok/research/39-google-seo.md`, 파일 `D:/park/YD_Claude_RND/ai-revenue-blog/seo-1220/`. 핵심: 구글 유입 0.4%, 병목은 색인(글 222편 중 56편만 색인, «발견됨-색인 안 됨» 828)과 404(색인 URL 64개·옛 주소 53개가 리디렉션 없이 404).

코디 결정:
1. `redirects-301.csv` 71줄을 Slim SEO Redirection(뭉게 WP 플러그인)에 등록. «중간» 23줄은 눈으로 맞는 글을 찾고, 못 찾으면 해당 카테고리 페이지로. 등록 전 플러그인의 기존 규칙 내보내기(백업). 등록 후 curl 로 71개 모두 301→200 확인.
2. GSC(ego 로그인 세션, 쓰기 허용): 죽은 태그 사이트맵 삭제, 살아 있는 사이트맵 재제출, URL 검사로 색인 요청 하루 10건(오늘은 계산기 10개를 이미 요청했으니 남은 할당량만: 조회·수익 상위 글부터). 주소 변경 설정은 건드리지 않음(유지).
3. noindex 6편: 글 내용이 얇거나 중복이면 noindex 유지, 정상 글이면 noindex 해제. 판단 근거를 문서에 표로.
4. 고아 글 117편 내부 링크(`internal-links-orphans.csv` 106편 짝): **i2 레인(기존 글 마크업 수리)이 끝난 뒤에만** — `ssalmeok/research/44-apply-site.md` 가 생기고 그 안에 «완료»가 적혀 있을 때 시작. 그 전이면 1~3 을 먼저 끝내고 기다린다(최대 2시간, 넘으면 4는 남은 일로 보고). 글 본문 끝 «관련 글» 블록에 덧붙이기(<!-- mg-fix-1220:orphan --> 표시, 멱등), 기존 내용 삭제 금지, 백업은 i2 백업 폴더 재사용 또는 새로.
5. 제목 변경은 근거 있는 6쪽만 적용(titles-meta.csv 에서 «근거 있음» 표시된 것).
6. Bing Webmaster 등록은 새 계정이 필요하니 하지 않음(코디가 사용자에게 모아서 요청).

도구: ego lite 뭉게 WP 관리자 세션(nonce + REST, 예시 쌀먹 `D:/Temp/ego1219/f01.mjs`), 플러그인 화면은 관리자 페이지 조작. GSC 는 ego 로그인 세션(예시 `D:/Temp/ego1219/s08.mjs` — 색인 요청 버튼은 «색인 생성 요청» 텍스트 위치를 찾아 마우스 클릭, 결과는 본문 «색인 생성 요청됨»으로 판정).
커밋: ai-revenue-blog seo-1220/ 변경분만, Korean conventional commit + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, `git push origin HEAD:master`(다른 레인과 잠금 겹치면 잠시 뒤 재시도).

끝: 문서 `ssalmeok/research/46-apply-seo.md` + worker_done 10줄.

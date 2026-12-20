<!-- tab: 반영 i3 네이버 -->
<!-- model: sonnet -->
# 반영 레인 i3 — 네이버 자동 글쓰기 개선 적용 (코디 결정 완료, 묻지 말고 진행)

붙여넣기 수리는 끝났다(커밋 b7883836, naver-publish.mjs, 12/24 08:00 예약 1편 성공). 이제 g3 결과(`ssalmeok/research/40-naver-seo.md`, 패치 `ssalmeok/research/specs-growth/out/g3/naver-g3.patch`, `kw-score.mjs`, `top-posts.json`)를 D:/Projects/Ben_Claude/automation 에 적용한다. 이 레인에 한해 naver-* 파일 수정 허용(공통 규칙의 naver 금지 문구는 이 레인에 적용 안 함).

코디 결정:
1. 본문과 무관한 사진 제외(사진 검색어·검증), 2. 키워드 점수 = 블로그 문서 수 ÷ 월 검색량(경쟁 낮고 수요 있는 것 우선, 기존 광고 경쟁도 방식 대체), 3. 카테고리 분리(주제별), 4. 본문에 «독자 상황·비교·주의점» 섹션(지어낸 경험담 금지, 사실·출처 기반), 5. 관련 글 링크 — 모두 적용. 하루 2편 유지. 백링크 1개는 «주제에 맞는 뭉게 계산기가 있으면 계산기, 없으면 뭉게 관련 글». «원문 AI 요약 자동 발행» 위험(네이버 AI 브리핑 인용 제외)은 재작성 지시를 «원문 구조 따라 쓰기 금지·자기 표·비교·체크리스트 추가»로 강화해 줄인다.
2. Codex 로그인 토큰 만료로 정기 실행의 그림 생성이 실패 중 → 확인만 하고, 재로그인은 사용자 몫이라 보고에 «사용자: codex login 필요» 로 적는다(Pexels 대체는 무관 사진 검증을 거치게).

방법: 패치 적용 → `node --check` → 실제 발행 없이 도는 모드(임시저장·dry)가 있으면 1편 생성해 본문·사진·카테고리·링크 확인. 실제 예약 발행 시험은 하루 2편 한도 안에서 1편만 허용(오늘 이미 1편 나갔으니 최대 1편 더).
커밋: Ben_Claude 저장소, Korean conventional commit + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, 현재 브랜치로 push. 다른 레인(i1)이 같은 저장소의 threads-* 를 커밋할 수 있으니 `.git/index.lock` 이 있으면 잠시 기다렸다 다시(오래된 0바이트 잠금만 지움).

끝: 문서 `ssalmeok/research/45-apply-naver.md` + worker_done 10줄.

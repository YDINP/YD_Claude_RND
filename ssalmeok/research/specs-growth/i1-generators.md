<!-- tab: 반영 i1 생성기 -->
<!-- model: sonnet -->
# 반영 레인 i1 — 글 생성기·Threads 생성기에 패치 적용 (코디 결정 완료, 묻지 말고 진행)

코디네이터가 아래를 모두 «적용»으로 정했다(사용자 위임: 돈 최대·선조치 후보고). 계약이 분명한 적용 작업이다.

적용할 것 (각 문서의 패치 초안):
1. g1 디자인: `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/patches/publish-wordpress.md-blocks.patch` (+ md-blocks.mjs) → 앞으로 나가는 글의 목록·# 제목이 정상 HTML 로. 문서 `ssalmeok/research/38-post-design-kit.md`.
2. 37번 수익 규칙: `ai-revenue-blog/tools-news/patches/` 의 diff 2개 (generate-post.mjs 계산기 자동 삽입·금융 글 쿠팡 끄기·뉴스레터 CTA·시즌 표, 716·721행 정규식 버그, Threads 우선순위). 문서 `ssalmeok/research/37-news-feed-and-posting-monetization.md`. 생활 주제 쿠팡 키워드(가습기·마스크·문풍지 등)는 승인됨. 네이버 백링크는 «주제에 맞는 계산기가 있으면 계산기, 없으면 뭉게 관련 글».
3. g4 Threads: `ssalmeok/research/specs-growth/out/g4/` 의 ai-revenue-blog.diff · threads-gen-run.diff · threads-publish-tick.mjs (7·12·21시 로컬 발행, 주제 태그, 훅 프롬프트). 문서 `ssalmeok/research/41-threads-sns-growth.md`. 하루 1→2건 + 1위 글 후속 2~3편은 2주 시험으로 켠다. ThreadsDaily 자동 답글 프롬프트에 «겪지 않은 경험담·가짜 개인사 금지, 정보·질문형으로만» 규칙을 넣는다(D:/Projects/Ben_Claude/automation 의 답글 생성 프롬프트 찾아서). 자동 팔로우는 코디가 이미 껐다(예약 작업 인자 --follow 0 --mutual 0).

방법:
- 패치끼리 같은 파일(generate-post.mjs 등)이 겹치면 순서대로 손으로 합친다. 기존 동작을 깨지 않게 `node --check`, 저장소의 기존 테스트(`npm test` 류·test-*.mjs)가 있으면 돌리고, generate-post.mjs 는 실제 LLM 호출 없이 도는 dry/샘플 모드가 있으면 그것으로 1편 렌더 확인(HTML 에 목록 <ul>·계산기 카드·CTA 확인, 금융 글에 쿠팡 없음 확인).
- D:/Projects/Ben_Claude/automation 의 naver-* 파일은 다른 작업자가 고치는 중이니 건드리지 말 것(threads-* 파일만).
- 예약 작업(Windows 작업 스케줄러)·GitHub Actions 변경이 필요하면: Threads 로컬 발행 작업 등록은 해도 된다(작업 이름 `BenClaude-ThreadsTick`, 기존 BenClaude-ThreadsPost 와 중복 게시가 안 되게 기존 쪽 시각/역할을 정리). 바꾼 내용은 보고에 적는다.
- 커밋: ai-revenue-blog 와 Ben_Claude 각각 Korean conventional commit + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, **push 까지 한다**(ai-revenue-blog: `git push origin HEAD:master`, Ben_Claude: 현재 브랜치 그대로). 쌀먹 워크트리는 커밋하지 말 것(팀장이 함).
- WP·Threads 에 실제 글을 새로 올리지는 말 것(다음 정기 실행에서 자연히 반영).

끝: 문서 `ssalmeok/research/43-apply-generators.md`(무엇을 어디에 적용, 시험 결과, 되돌리는 법) + worker_done 10줄.

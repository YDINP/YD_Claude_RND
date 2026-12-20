<!-- tab: 유입 g4 SNS -->
<!-- model: sonnet -->
# 레인 g4 — Threads·SNS 유입

**질문:** 12/19 처럼 Threads 에서 글 하나가 120회 유입을 만든 일을 매일 반복하려면?

1. 우리 Threads 자동 게시 구조 파악: ai-revenue-blog 의 scripts/generate-threads.mjs·PRD-threads-*.md·관련 로그·DB(있으면) 를 읽고, 12/19 유입을 만든 게시물이 어떤 것이었는지(게시 시각·문구·링크 위치) 찾기. 못 찾으면 그 사실과 찾을 방법.
2. 2026 Threads 성장 방법 조사(스킬 `last30days` 로 최근 30일 반응, 공식 Meta 자료): 훅 유형, 글 길이, 링크를 첫 댓글에 두는지, 이미지·캐러셀, 게시 시각·빈도, 주제 태그, 답글 전략, 계정 제재 위험. 한국 Threads 에서 정보성 글이 터지는 패턴.
3. 다른 채널 후보(X 는 읽기만이라 게시 제외; Pinterest·인스타·네이버 카페·카카오 뷰 등) 중 «자동화 가능 + 약관상 허용 + 유입 효과» 순 평가. 새 계정 가입이 필요한 건 «사용자 결정»으로.
4. 산출물: 훅 템플릿 20개(주제별), 게시 스케줄 제안, generate-threads.mjs 패치 초안(diff) → 문서 `ssalmeok/research/41-threads-sns-growth.md` (+ `ssalmeok/research/specs-growth/out/g4/`).

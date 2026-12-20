<!-- tab: 유입 g1 디자인 -->
<!-- model: sonnet -->
# 레인 g1 — 글 디자인 라이브러리·컴포넌트 키트

**질문:** 뭉게·네이버·Threads 글이 «읽히고, 오래 머물고, 클릭되게» 만드는 디자인 요소를 어떤 라이브러리·방식으로 붙일까?

1. 뭉게 현재 글 3편(급증 글 https://mungge.com/2026-07-14-education-accounting-finance-certificates-top5-2026/ , 계산기 1개, 최근 금융 글 1개)을 ego 로 열어 모바일 폭(390px)·데스크톱 스크린샷을 찍고 지금 쓰는 본문 클래스(mg-tldr, cpc-grid, mgt-card 등)와 테마(Kadence) 제약을 정리. 스킬 `impeccable`(critique) 을 써서 문제점 상위 10.
2. 본문에 넣을 경량 컴포넌트 키트 설계·구현: 핵심 요약, 목차, 비교표(모바일 가로 스크롤), 단계 카드, 체크리스트, 장단점, FAQ 접기(+FAQPage 구조화 데이터 조각), 계산기 CTA 카드, 쿠팡 카드 개선안, 읽기 진행 막대, 다음 글 추천. 외부 의존 없는 CSS(+최소 JS) 우선, 다크모드·접근성. 차트가 필요한 글용 경량 차트 라이브러리 비교(Chart.js·uPlot·Frappe 등 크기·라이선스).
3. 대표 이미지(OG·썸네일) 자동 생성 시제품: Node 로 글 제목→1200x630 이미지(satori/resvg-js 또는 @napi-rs/canvas, 한글 글꼴 OFL). 네이버용 본문 인포그래픽 이미지(HTML 이 안 되니 이미지로)도 같은 생성기로 1종.
4. 산출물: `D:/park/YD_Claude_RND/ai-revenue-blog/design-kit/` (kit.css, kit.js, 샘플 HTML, og 생성 스크립트와 결과 PNG 3장, README 적용법: Code Snippets 로 CSS 넣는 방법·generate-post.mjs 에서 쓰는 마크업 규칙) + 문서 `ssalmeok/research/38-post-design-kit.md` (전후 스크린샷 경로 포함).

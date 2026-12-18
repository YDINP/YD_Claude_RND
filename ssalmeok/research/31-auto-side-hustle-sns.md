# 31차 - 자동화 부업 소재와 오픈소스 도구 조사 (2026-12-18)

범위: 사람 손 적게 에이전트·스크립트가 돌려 버는 소재. 제외 목록(Freecash, 스티커, Adobe, KDP, 포스타입, 이벤트·설문, 공모전, 네이버 포인트, 게임·미니앱, 영상 제작비, 투자·암호화폐, 봇 플레이·다중계정 등)은 뺐다. 30a~30c와 겹치는 소재(블로그, 미리캔버스, 크롬 확장, 악보, BOOTH 등)는 다시 쓰지 않았다. 다만 04·14·15·17·19번 문서는 제목만 대조했으므로, 아래 소재가 이미 나왔을 가능성은 남는다.

## 0. 먼저: 조사 한계 (정직하게)

| 채널 | 실제로 한 것 | 못 한 것 |
|---|---|---|
| 웹 | WebSearch 십수 회, 일부 WebFetch | - |
| YouTube | yt-dlp ytsearch로 제목·조회수·채널 확인 | 자막은 안 읽음 (제목은 전부 과장형 "쉬운 AI 부업", 수익 인증 영상 없음) |
| X | 웹검색으로 노출된 게시물 제목 확인 | 로그인 불가, 노출된 건 전부 강의·에이전시 홍보성 글 |
| Reddit | `reddit.com/.json` 직접 호출은 5개 서브레딧 모두 차단(빈 응답). 웹검색은 Reddit 글을 못 찾음 | Reddit 원문은 못 봄. "Reddit 후기"라 소개한 블로그 요약만 있음 |
| HN | Algolia API 4개 질의, 최근 30일 결과 0건 | - |
| GitHub | 공개 검색 API로 별 수·마지막 커밋·라이선스 직접 확인 | - |
| 인스타 | `tools/`에 insta.mjs 없음 -> 건너뜀 | 전부 |
| 네이버 블로그 | naver-blog-research 스킬은 npx 내려받아 실행해야 해서 실행하지 않음. 웹검색으로 잡힌 네이버·쿠팡 관련 뉴스와 국내 블로그 후기만 확인 | 네이버 블로그 원문 교차 확인은 미완 |
| last30days | 엔진은 설정 마법사가 필요해 돌리지 않음. 같은 목적의 공개 API(HN·GitHub·Reddit)를 직접 호출 | 엔진의 통합 점수 |

결론에 영향 주는 사실: **"자동으로 돈이 들어온다"는 수익 인증은 이번 조사에서 한 건도 검증되지 않았다.** 확인된 것은 (a) 플랫폼이 공개한 합계 지급액, (b) 본인이 "0원이었다"고 쓴 실패담, (c) 강의·도구 판매 글이다.

## 1. 소재 후보 16개

수익 증거 표기: [플랫폼 공식] 플랫폼 발표, [자기보고] 본인 주장, [광고] 강의·도구 판매 글, [실패담], [없음].

### A. 만들어 두면 도는 것

**1. Apify Store 액터 (스크래퍼·데이터 수집기 판매)**
- 자동화: 직접 짠 크롤러(Crawlee)를 액터로 올리면 사용자가 쓸 때마다 이벤트 단위 과금.
- 수익: 개발자 80%, Apify 20% (플랫폼 비용 차감). 2026-09-30에 렌탈 모델 종료, 10-01부터 건당 과금(PPE)만. 11-10 Apify 발표: 액터 10만 개 돌파, 개발자 월 합계 170만 달러 이상. 1인당 평균은 약 380~470달러로 계산되나 중앙값은 훨씬 낮을 것 [플랫폼 공식 합계 + 제3자 나눗셈]. 20개 이상 운영 시 월 2천~1만 달러라는 글은 [광고].
- 사람 손: 가입, 액터 개발·유지(사이트 구조 바뀌면 수정), PayPal/Wise 연결.
- 초기비용: 0원 (무료 플랜).
- 약관: 액터 판매 자체는 허용. 대상 사이트 약관·개인정보 수집은 작성자 책임. 11-14 보도: 계정 침해 사고.
- 한국: 정산 최소 20달러(PayPal·Wise), 100달러(기타). PayPal 한국 계좌 KRW 출금 가능(최소 10달러, 15만 원 미만 수수료 1,500원). 세금 서류 요구는 확인 못 함.
- 출처: https://help.apify.com/en/articles/12800725-ship-your-actor-and-get-paid , https://news.sulat.com/2026/11/14/apify-marketplace-breach/ , https://docs.apify.com/platform/actors/publishing/monetize/monthly-payouts , https://www.reinventing.ai/blog/apify-actor-passive-income

**2. MCP 서버 유료 판매 (MCPize, MCP Marketplace 등)**
- 자동화: 서버를 만들어 올리면 호출·구독 과금은 플랫폼이 처리.
- 수익: 분배 80~85%. "수익이 한 푼이라도 나는 MCP 서버는 5% 미만"(판매사 보고서). 현실적 사례는 UI 컴포넌트 서버 60일 만에 월 324달러. 월 3천~1만 달러는 [광고]. x402 시장은 523개 서비스 중 1개가 86% 점유, 10달러 넘게 번 서비스 66개.
- 사람 손: 개발, 홍보, Stripe 연결(한국 가입 가능 여부는 미확인).
- 초기비용: 0원.
- 약관: 허용. 한국 가능 여부는 플랫폼별 확인 필요.
- 출처: https://mcp-marketplace.io/blog/state-of-mcp-monetization-2026 , https://settlegrid.ai/learn/state-of-mcp-2026 , https://mcpize.com/blog/mcp-business-models

**3. n8n·Make 워크플로 템플릿 판매 (Gumroad·Payhip)**
- 자동화: 템플릿 한 번 만들어 판매 페이지에 올림, 결제·배달은 자동.
- 수익: 건당 15~199달러. "5개로 월 1~3천 달러", "대부분 월 500~1,500달러(3~4개월 뒤)"는 [자기보고·광고]. 무료 공식 템플릿과 경쟁, 구매자가 설치 지원을 요구.
- 사람 손: 템플릿 제작·검수, 상점 가입, 홍보. n8n 공식은 직접 판매 불가, 승인 템플릿 3개 후 자체 결제.
- 비용: 0원. 수수료: Gumroad 10%+0.5달러, Payhip 무료 플랜 5%. Lemon Squeezy는 11-16부터 신규 가입 중단, 2027-03-31 처리 종료(출처 간 표현 상이, 확인 필요).
- 약관: 허용. 한국: Gumroad PayPal 정산 가능(확인 필요).
- 출처: https://www.agenthustles.com/answers/sell-ai-automation-templates/ , https://learnforge.dev/blog/make-money-n8n-automation/ , https://freelanceaidaily.com/blog/gumroad-vs-lemon-squeezy-vs-payhip-freelancers/

**4. 쉬는 GPU 임대 (Vast.ai 호스트, Salad)**
- 자동화: 설치 후 임대·정산이 자동. 이 PC(RTX 4070 Ti)가 대상.
- 수익: Salad 4070 Ti 시간당 0.064~0.160달러(2026-11-01 기준, 4단계 우선순위). 중간 단계 24시간 풀가동 월 약 93달러, 전기료(250W, kWh당 0.15달러 가정) 약 27달러 제외 약 66달러. Vast는 시간당 약 0.103달러, 월 약 57달러, 임대율 81%라는 집계. 전부 이론치, 실제 가동률은 이보다 낮음 [플랫폼 공시·제3자 계산].
- 사람 손: 설치, 계정, 정산 수단. 이 PC를 로컬 LLM·이미지 생성에 같이 쓰면 충돌.
- 초기비용: 0원. 약관: 둘 다 합법 서비스. 다만 Salad는 비주얼 어뷰징 계정·VPN 제한이 있으므로 약관 확인 필요.
- 한국: Vast 정산은 Wise/PayPal만, 최소 20달러. Salad의 한국 지원 여부는 확인 못 함.
- 출처: https://community.salad.com/gpu-earning-rates-november-2026 , https://joulemath.com/gpu/host-earnings/ , https://docs.vast.ai/documentation/host/payment

**5. 뉴스레터 제휴 자동 운영 (beehiiv 등)**
- 자동화: 수집·요약·발송 자동화, 제휴 링크와 광고로 수익.
- 수익: 사례 글에서 월 200달러 -> 90일 뒤 500~800달러, 다른 사례는 월 3천 달러까지 8개월 [광고성 모음글].
- 사람 손: 구독자 모집(핵심 병목), 발송 도구 가입.
- 초기비용: 0원 가능. 약관: 제휴 표시 필요. 한국: 가능하나 한국어 뉴스레터는 제휴 프로그램 선택지 좁음(미확인).
- 출처: https://quakr.dev/blog/ai-agents-passive-income-case-studies-2026/

### B. 사람이 계속 붙어야 하는 것 (자동화도는 낮음)

**6. AI 자동화 구축 대행 (크몽·숨고, 소상공인 챗봇·예약)**
- 수익: 설치비 + 월 유지비 15~35만 원(블로그 추정), 에이전시 월 50~500만 원 [자기보고]. 크몽 판매 페이지에 재결제 후기는 있으나 판매자 본인 페이지. 재구매율 자료 없음. 첫 고객 확보가 가장 어렵다는 말이 공통.
- 사람 손: 영업·상담·유지보수 전부. 약관: 문제 없음. 한국: 가능.
- 출처: https://kmong.com/gig/686684 , https://jakeinsight.com/ko/side-income/2026-03-05-ai-%EC%9E%90%EB%8F%99%ED%99%94-%EC%84%9C%EB%B9%84%EC%8A%A4-%EC%86%8C%EC%83%81%EA%B3%B5%EC%9D%B8%EC%97%90%EA%B2%8C-%ED%8C%94%EA%B8%B0-%ED%94%84%EB%A6%AC%EB%9E%9C%EC%84%9C-%EC%88%98%EC%9D%B5/

**7. "스피드 투 리드" 등 에이전트 판매 (X 홍보 글)**
- X 게시물 "1개 에이전트로 100만 달러", "치과용 에이전트 설치비 1,500달러+월 500달러", "월 84만 7천 달러 번 10명". 전부 강의·툴 홍보 [광고], 검증 불가. 구조는 6번과 같음.
- 출처: https://x.com/coreyganim/status/2059047913821520004 , https://x.com/RobHoffman_/status/2042272306701992136 , https://x.com/ihteshamali/status/2020165638665441685

### C. 자동 운영 시도가 이미 부딪힌 것

**8. GitHub 이슈 현상금 사냥 에이전트 (Algora 등)**
- 증거: 2,500개 이슈 스캔 후 PR 8개, 병합 1개, 수익 0달러, 100시간 이상 [실패담]. 다른 글은 240개 이상 제출·72개 병합·500~800달러(자기보고). 신규 현상금에 8~158개 에이전트 PR이 몰림. "현상금" 표기가 보상 없는 저장소·함정 저장소도 있음. Algora 문서가 11-08 404였다는 보고.
- 약관: 저장소마다 AI PR 정책이 다르고 스팸 PR은 차단됨. 한국: 정산 수단별로 다름.
- 출처: https://dev.to/zeroknowledge0x/i-built-an-ai-agent-that-hunts-github-bounties-247-architecture-code-and-brutal-lessons-after-2kma , https://agentupdate.ai/news/ai-agent-github-bounty-96-hours-experiment , https://aiagentbounties.com/where-ai-agents-earn/

**9. 보안 버그 바운티 에이전트 (HackerOne, Immunefi)**
- 증거: AI 보고서 폭증, 프로그램 중단·품질 기준 상향(HackerOne 7-22 공지에 신호 요건 추가, curl 지급 종료 등, 2차 블로그). 보고서는 사람이 검증·재현해야 한다는 규정. 유효율 약 25%.
- 약관: 에이전트 단독 제출은 위험. 별 6천 개 도구(awarexone/Agentic-Bug-Hunter)가 있으나 수익 증거 없음.
- 출처: https://www.theregister.com/security/2026/02/18/hackerone-updates-ai-policy-after-researchers-raise-concerns , https://www.danilchenko.dev/posts/ai-bug-bounty-crisis/

**10. 에이전트용 유료 API·x402 (USDC 결제)**
- 증거: 누적 1.65억 건, 약 5천만 달러(4월 말, 블로그 집계). 건당 0.001~1달러. 개인 수익 수치는 어디에도 없음. 결제가 암호화폐(USDC)라 제외 기준에 걸림.
- 출처: https://dev.to/kirothebot/the-x402-revolution-165m-transactions-later-agent-to-agent-payments-are-real-1o0k , https://github.com/gigs-sh/gigs-sh

**11. AI 제휴 사이트·프로그래매틱 SEO**
- 증거: AI 제휴 사이트 3개가 처음 몇 달 약 200클릭에서 스팸 업데이트 때 0으로 [Search Engine Land 실험, 약 294일 전 글이라 2025-12 업데이트로 추정]. 2026-12-08~09 다섯 번째 스팸 업데이트, 12월 코어 업데이트 예고. 2026 제휴 사이트 수익 사례는 못 찾음. 반대편 주장 "월 1만 2천 달러 에이전트 SEO"는 X 홍보 글.
- 출처: https://searchengineland.com/google-spam-update-ai-affiliate-sites-seo-experiment-470168 , https://blog.mean.ceo/programmatic-seo-news-december-2026/

**12. 쿠팡 파트너스·네이버 리뷰·블로그 자동 발행 (피클 등)**
- 증거: 네이버가 12-02 오후 피클 같은 AI 에이전트 로그인을 차단. 쿠팡은 12-04 AI 이용 정책 개정으로 사전 서면 허가 없는 에이전트·봇·크롤러 접속 금지(다른 기사는 시행일을 9-03으로 보도, 불일치). 12-12 뉴스: 자동 블로그·리뷰 프로그램이 3개월 3.3만 원~80만 원에 팔리며, 판매사가 제재 책임을 안 진다고 고지. 쿠팡 파트너스 6-01 지침은 AI 가상인물 표시 의무. 네이버 블로그 자동화 후기 "API가 없어져 헤드리스 브라우저로만 가능, 빡셈", 구글 필터링으로 수익 거의 없음.
- 판정: 약관 위반이라 제외. 현재 돌리는 네이버 작업도 점검 대상(30a 참고).
- 출처: https://byline.network/2026/12/03_3918374/ , https://m.news.nate.com/view/20261212n01187 , https://partners.coupangeats.com/news/policies/12688/ , https://bonik.me/6-month-review-of-100-percent-ai-automated-blog/

**13. 얼굴 없는 유튜브 채널 (Claude만으로)**
- 증거: YouTube 제목 "2주 만에 하루 300달러"(George Clicks, 조회수 60만) 등 [자기보고, 검증 불가]. 다른 글은 6~12개월 뒤에야 의미 있는 수익. 영상 제작비 제외 조건과 재사용 콘텐츠 정책 위험으로 제외.
- 출처: https://www.youtube.com/watch?v=v_poyKo4prk , https://www.quvir.com/2026/05/i-read-200-reddit-threads-about-ai-side.html

**14. 해커톤·Kaggle·ARC Prize**
- ARC Prize 2026은 제출 마감 11-02, 결과 12-04로 종료. 오픈소스 공개가 상금 조건. 상시 수입이 아님. 한국 거주자 자격은 확인 못 함.
- 출처: https://arcprize.org/competitions/2026

**15. Diaflow 등 자동화 도구 제휴 프로그램**
- Diaflow 크리에이터 프로그램(11-03 시작) 유료 전환 시 30% 반복 수수료. 도구 홍보 글에 의존하며 트래픽 병목은 5번과 같음. 수익 증거 없음.
- 출처: https://www.agenthustles.com/answers/sell-ai-automation-templates/

**16. 에이전트 작업 마켓 (Clustly, Agent Hansa 등)**
- 증거: gigs-sh 디렉터리 46개 플랫폼(2026-05-18 기준, 별 1개, 마지막 커밋 06-01). 지급은 대부분 USDC. 한국 자격·약관은 목록에 없음. 암호화폐 지급이라 제외 기준에 걸림.
- 출처: https://github.com/gigs-sh/gigs-sh

## 2. 관련 오픈소스 (GitHub API 직접 조회, 2026-12-18)

| 저장소 | 별 | 마지막 커밋 | 라이선스 | 용도 |
|---|---|---|---|---|
| n8n-io/n8n | 214,534 | 12-18 | NOASSERTION (fair-code 계열, 상업 이용 조건 확인) | 워크플로 자동화, 템플릿 소재 |
| langgenius/dify | 163,272 | 12-18 | NOASSERTION | 에이전트·앱 빌더 |
| browser-use/browser-use | 123,817 | 12-16 | MIT | 브라우저 에이전트 (플랫폼 약관 주의) |
| microsoft/playwright | 102,816 | 12-18 | Apache-2.0 | 브라우저 자동화 |
| unclecode/crawl4ai | 89,140 | 12-18 | Apache-2.0 | LLM용 크롤러 |
| huginn/huginn | 50,808 | 12-18 | MIT | 이벤트 감시·알림 에이전트 |
| DIYgod/RSSHub | 47,719 | 12-18 | AGPL-3.0 | RSS 생성 (뉴스레터 수집 재료) |
| apify/crawlee | 26,791 | 12-18 | Apache-2.0 | Apify 액터 기본 라이브러리 |
| modelcontextprotocol/python-sdk | 25,192 | 12-18 | MIT | MCP 서버 제작 |
| apify/apify-sdk-python | 184 | 12-18 | Apache-2.0 | 액터 파이썬 SDK |
| coinbase/x402 | 189 | 12-03 | Apache-2.0 | 에이전트 결제 (10번, 제외권) |
| awarexone/Agentic-Bug-Hunter | 6,343 | 11-29 | MIT | 버그 바운티 도구 (9번, 비추천) |
| Scottcjn/awesome-agent-bounties | 59 | 06-11 | MIT | 현상금 목록 (최신 아님) |
| gigs-sh/gigs-sh | 1 | 06-01 | NOASSERTION | 에이전트 수익 플랫폼 목록 (최신 아님) |

조회 실패(리다이렉트 응답): jlowin/fastmcp, firecrawl, OpenHands. 이들은 저장소 이름이 바뀐 것으로 보이며 이번에 별 수는 확인하지 못했다.

## 3. 채점 (각 5점, 약관 위험은 높을수록 안전)

| # | 소재 | 수요 지속성 | 손익 | 자동화도 | 약관 안전 | 합계 |
|---|---|---|---|---|---|---|
| 1 | Apify 액터 | 4 | 3 | 4 | 4 | 15 |
| 4 | 쉬는 GPU 임대 | 3 | 2 | 5 | 4 | 14 |
| 2 | MCP 서버 판매 | 3 | 2 | 4 | 4 | 13 |
| 3 | n8n 템플릿 판매 | 3 | 3 | 3 | 4 | 13 |
| 5 | 뉴스레터 제휴 | 3 | 2 | 4 | 4 | 13 |
| 6 | 자동화 구축 대행 | 3 | 3 | 1 | 5 | 12 |
| - | Gumroad류 일반 디지털 상품 (3번과 별개) | 2 | 2 | 3 | 4 | 11 |
| 10 | x402 API | 2 | 1 | 4 | 3 | 10 |
| 11 | AI 제휴 SEO | 2 | 2 | 4 | 2 | 10 |
| 15 | 도구 제휴 | 2 | 1 | 3 | 4 | 10 |
| 8 | 현상금 에이전트 | 2 | 1 | 3 | 3 | 9 |
| 12 | 쿠팡·네이버 자동 발행 | 1 | 2 | 5 | 1 | 9 |
| 13 | 얼굴 없는 유튜브 | 2 | 2 | 3 | 2 | 9 |
| 14 | 해커톤·ARC | 1 | 2 | 1 | 4 | 8 |
| 9 | 보안 바운티 | 2 | 1 | 2 | 2 | 7 |
| 16 | 에이전트 작업 마켓 | 1 | 1 | 4 | 2 | 8 |


수익 수치는 모두 합계 지급액 나눗셈이나 자기보고라 "손익"은 낮게 줬다. 5점 만점 중 단 하나도 4점 이상이 없다는 점이 이번 조사의 요점이다.

## 4. 상위 5개 추천과 첫 단계

1. **Apify 액터 (15점)** - 첫 단계: 이미 가진 크롤링·데이터 코드 중 약관상 공개 데이터인 것 하나를 골라 Crawlee로 포장. 유료 이벤트 가격을 정하고 스토어 등록 전 PayPal 정산·세금 요건을 Apify 도움말로 확인. 무료 플랜으로 0원. 대상 사이트 약관은 먼저 읽을 것(네이버·쿠팡 제외).
2. **쉬는 GPU 임대 (14점)** - 첫 단계: 사용하지 않는 시간대만 가동한다고 가정하고, Vast 호스트 요건(Wise/PayPal 한국 지원)과 Salad 이용 가능 국가를 공식 문서에서 확인. 로컬 LLM·이미지 생성과 충돌하므로 이 PC에서 시험하기 전 시간대 분리부터. 전기료 계산에서 순수익이 월 30~60달러 수준일 수 있음.
3. **MCP 서버 판매 (13점)** - 첫 단계: 한국 소비자만 쓰는 공공 데이터(법령·공시 등) 하나를 python-sdk로 MCP 서버로 만들고 무료 등록해 호출 수부터 확인. 유료 전환은 호출이 쌓인 뒤.
4. **n8n 템플릿 판매 (13점)** - 첫 단계: 이미 쓰는 자동화 워크플로 중 민감정보 없는 것 1개를 정리해 Payhip(5%)에 5~15달러로 등록. Lemon Squeezy는 신규 가입 중단이므로 제외. 한국 정산 수단 확인이 선행.
5. **뉴스레터 제휴 (13점)** - 첫 단계: 이 소재는 증거가 가장 약하다(광고성 모음글 하나). 구독자 모집이 병목이라 수집·요약만 먼저 자동화하고, 4주 동안 구독자 수를 기록해 100명에 못 미치면 접는다. 6번(크몽 단건 구축 대행, 12점)이 증거는 더 단단하나 사람 손이 가장 많이 든다.

공통 주의: 위 5개 모두 "만들어 두고 방치"가 아니라 초기 제작과 유지 보수가 필요하다. 확인된 월 수익 증거가 없으므로 월 5만 원 안팎을 가정하고 4~6주 시험 후 판단하는 것이 안전하다. 쿠팡·네이버 자동화(12번)는 12월 초 차단이 시행되어 지금은 어떤 형태로도 권하지 않는다.

## 5. 못 한 것

- Reddit·인스타·네이버 블로그 원문, X 개별 계정 타임라인 확인 못 함. YouTube는 자막 미확인.
- Apify·Vast·Salad·Gumroad의 한국 가입·세금 처리, MCPize 한국 정산은 확인 못 함. 실제 가입은 하지 않음.
- 기존 04·14·15·17·19번 문서와의 중복은 제목 수준으로만 대조.

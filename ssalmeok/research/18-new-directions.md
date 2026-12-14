# 쌀먹 10차 — 완전히 다른 방향 (2026-12-15)

조사 출발점은 이 PC와 에이전트가 가진 능력이다. 상시 켜진 RTX 4070 Ti 12GB 와 RAM 61GB, 로컬 LLM·이미지 생성, 코드 작성, 웹 자동화(ego lite), 번역, 데이터 분석을 놓고 찾았다.
지금까지 다룬 축(오퍼월·GPT, 태블릿 게임 봇, 앱테크, 설문, 공모전·이벤트, KDP, 블로그, 데이터 라벨링 계약)은 뺐다. 12/15 코디 지시에 따라 AI 이미지 스톡·POD·디지털 상품은 11차 워커가 맡으므로 여기서는 다루지 않는다.
가입·제출·로그인은 하지 않았다. 실측은 GPU 부하 40초 측정과 GitHub 바운티 목록 읽기(gh CLI, 읽기 전용) 두 가지다. 환율은 1 USD ≈ 1,400원으로 잡았다.

## 한 줄 결론
**PC 능력만으로 무인으로 돈이 들어오는 새 길은 이번에도 없다.** GPU 대여는 실측해 보니 한국 누진 요금에서 본전 근처라 기대값이 0원이다. 코드 바운티는 공개 목록의 대부분이 가짜(허니팟·테스트 토큰)고, 진짜인 Expensify 건은 한 건에 제안이 3~41개 몰린다.
그나마 걸어 볼 만한 건 두 가지다. ① **Apify 스토어에 한국 사이트 수집기를 올려 사용량만큼 받기**: 가입·본인 확인 1회 뒤에는 무인으로 돈다. 실제 사례가 13개 올려 3일에 순익 $14.12였다. ② **DACON 상금 대회**: 지속 개입이 필요하지만 판돈이 크다(총상금 2천만~7천만 원대).

## 본표 — 사용자 개입 0 (지금 연동된 계정만)

| # | 무엇 | 월 순익(보수) | 첫 수익까지 | 근거 | 판정 |
|---|---|---|---|---|---|
| 0-1 | **새 수입원 없음**: gh CLI 로 GitHub 는 로그인돼 있지만 바운티 대금은 Algora(Stripe)·Upwork 계정이 있어야 받는다. GitHub Sponsors 도 따로 가입해야 한다 | 0 | — | [14 문서](14-autonomous-routes.md) 25행, [Expensify 기여 절차](https://www.mintlify.com/Expensify/App/developers/contributing/getting-started) | 개입 0 으로 받을 수 있는 대금 경로가 없다 |
| 0-2 | **PC 유휴 전력 줄이기**(수입 아니라 절약): 쓰지 않는 GPU 작업은 끄고, ComfyUI·ollama 상주 VRAM 을 비우는 정도 | +0~3천 원 (추정) | 다음 검침 | 실측: GPU 유휴 14.8W·부하 262W (아래 실측 A) | 지금도 유휴는 15W 로 낮아서 줄일 여지가 작다. 태블릿 봇·cron 때문에 PC 를 재울 수도 없다 |

## 2군 — 가입 1회 뒤 무인

| # | 무엇 | 월 순익(보수, 비용·수수료 뺀 값) | 첫 수익까지 | 사용자 행동 | 최근 근거(날짜) | 위험 |
|---|---|---|---|---|---|---|
| 2-1 | **Apify 스토어 Actor 판매**: 한국 공개 데이터 수집기(공공데이터·수집을 허용한 사이트. 사례 작성자는 네이버 블로그·쇼핑 랭킹을 썼지만 약관상 우리는 제외)를 만들어 올리고, 남이 실행할 때마다 건당(pay-per-event) 받는 방식 | 0~3만 원. 실제 사례는 13개 공개 후 3일에 매출 $20.11, 플랫폼 비용 $5.99, 순익 $14.12였다. 이 속도가 이어진다는 근거는 없다 | 1~2개월(매월 11일 정산, PayPal 최소 $20·은행 최소 $100) | Apify 가입 1회 + **KYC 본인 확인**(신분증) + PayPal 연결. 이후 운영·수리는 에이전트 몫 | [dev.to 사례 2026-03-16](https://dev.to/sessionzero_ai/2000-runs-in-3-days-real-revenue-data-from-launching-13-korean-scrapers-on-apify-211h), [Apify 정산 문서](https://docs.apify.com/actors/publishing/monetize/monthly-payouts), [대여형 폐지 일정](https://docs.apify.com/platform/actors/publishing/monetize) | 수집 대상 사이트의 약관과 크롤링 정책을 지켜야 하고, 사이트 구조가 바뀌면 수리해야 한다. 같은 한국 수집기를 이미 낸 사람이 있다(경쟁 있음). 대여형(rental)은 2026-04-01 부터 새로 낼 수 없어서 건당 과금만 가능하다 |
| 2-2 | **주택용 에너지캐시백**(한전ON 신청) + 에이전트 전력 관리 | 0~6천 원 (추정. 예: 가구 350kWh 에서 5% 를 줄이면 캐시백 17.5×80원=1,400원에 요금 절감 약 4,500원) | 다음 달 요금에서 차감 | 한전ON 에서 신청 1회(가구 명의자) | [뉴시스 2026-06-27](https://www.newsis.com/view/NISX20260627_0003686181): 7~12월 검침분은 1% 만 줄여도 받고 단가는 최대 120원/kWh. [KDI 정책 자료](https://eiec.kdi.re.kr/policy/materialView.do?num=282525) | 직전 2년 같은 달 평균보다 가구 전체가 덜 써야 받는데, 에이전트는 PC 만 조절할 수 있다. 완화 기준은 2026년 한시라 2027년 기준은 확인하지 못했다 |
| 2-3 | **Salad(GPU 유휴 대여, Windows 에서 돎)** | **약 -1만~+1.5만 원 → 보수 0원**(실측 A) | 1~2주 | 가입·설치 1회 | 4070 Ti 시세는 [computeprices: Salad $0.080/h](https://computeprices.com/providers/salad/gpus/rtx4070ti)(고객가, 호스트 몫은 더 적음), [miningboard: 중앙값 $0.06/h·하루 $0.77](https://miningboard.com/de/rigs/nvidia-rtx-4070-ti). 4차 판정은 [04](04-passive-automation.md) 9·28~33행 | 대여 중에는 GPU 를 로컬 AI 작업에 못 쓴다. 대여로 사용량이 늘면 2-2 캐시백과 정면으로 부딪힌다. 소음·발열·마모도 생긴다. **추천하지 않음** |

## 부록 — 지속 개입 (건마다 사용자 승인·본인 작업)

| # | 무엇 | 월 기대(보수) | 사용자 개입 | 최근 근거(날짜) | 판정 |
|---|---|---|---|---|---|
| A-1 | **DACON 상금 대회**(국내 AI 경진대회) | 평균 0. 입상하면 건당 100만~2,000만 원 | 가입·팀 등록·제출·수상 시 본인 확인과 발표. 대회마다 외부 데이터·생성형 AI 사용 규칙이 다르다 | 2026 금융 AI Challenge 총상금 3,500만 원(~9/7), 딥보이스 탐지 총상금 4,200만 원(~9/30), BARAM 2026 총상금 2,000만 원(~8/14): [파이토치 한국 사용자 모임 공지](https://discuss.pytorch.kr/t/2026-ai-challenge-9-7/11232), [머니투데이 2026-08-04](https://www.mt.co.kr/industry/2026/08/04/2026080412140740440) | 판돈은 가장 크지만 리더보드 상위권 경쟁이 세다. 12월 현재 열린 대회는 확인하지 못했다. 공모전 축과 겹치는 부분이 있어 contests 레인 감시 목록에 «dacon.io 신규 대회»만 더하는 정도를 권한다 |
| A-2 | **Kaggle 상금 대회** | 평균 0 | 같음 | 12월 현재 열린 상금 대회를 찾지 못했다. Enveda $50k 는 12/7, Gemma $100k 는 11/25, ARC Prize 2026 은 11/2 에 마감됐다: [ARC Prize](https://arcprize.org/competitions/2026), [Google 블로그](https://blog.google/innovation-and-ai/technology/developers-tools/introducing-kaggle-community-hackathons/) | 세계 상위권과 겨뤄야 해서 이 PC 의 GPU 1장으로는 불리하다 |
| A-3 | **Expensify 오픈소스 버그 현상금**($250, Upwork 로 지급) | 0~수만 원 | Upwork 가입, GitHub 에 제안 글을 공개로 올리기(건마다 확인), 신규 기여자는 첫 PR 이 머지되기 전까지 새 건에 제안할 수 없다는 규칙 | 실측 B: 열린 15건, 건당 제안 3~41개. [Expensify 블로그](https://use.expensify.com/blog/expensify-powers-openai-swe-lancer-project) | 진짜로 돈을 주는 곳이지만 경쟁이 매우 세다. 첫 수익까지 1~2개월 이상 걸린다 |
| A-4 | **Algora 등 GitHub 바운티** | 0 | Algora 가입(Stripe), PR 공개 제출 | 실측 B: 최근 바운티 다수가 허니팟·테스트 토큰·크립토 저장소였다. [Bot Farms and Dead Repos](https://marchantdev.github.io/blog/bot-farms.html), [dev.to 1,500건 스캔(2026)](https://dev.to/dyclgtm/i-scanned-1500-github-bounties-with-an-ai-agent-the-public-bounty-market-is-broken-in-2026-33pg): $100 바운티에 2시간 만에 PR 11개 | **하지 않음.** 가짜 저장소에 시간을 쓰는 위험이 크고, AI 로 대량 제출하면 메인테이너 반발을 산다 |
| A-5 | **Gray Swan Arena**(AI 레드팀 탈옥 대회) | 0~수십만 원(상위권만) | 가입, 사람이 직접 공격 시도 | 2026-10-20 재개장, $300k 규모 IPI 대회(신청 11/2 마감): [Fortune 2026-10-20](https://fortune.com/2026/10/20/exclusive-ai-security-company-gray-swan-red-team-arena-contest-to-jailbreak-ai-agents/). 이전 대회 상위권은 $9.5k~10.9k | 다음 대회를 기다려야 한다. 자동화 공격이 허용되는지는 확인하지 못했다 |
| A-6 | **Topcoder** 챌린지 | 0 | 가입, 건마다 제출 | Marathon Match Tournament 2026 은 2026-06-01~2027-03-31: [internshala](https://internshala.com/competitions/?p=6877), 출금 최소 $25 | 일감 규모와 2026 지급 현황을 확인하지 못했다 |
| A-7 | **번역·MTPE**(ProZ·Upwork·LSP 프리랜서) | 시간당 2만~5만 원(사람 작업) | 지속 | 자가 표기 요율 EN→KO $0.08/단어: [ProZ 프로필](https://www.proz.com/profile/4087058), MTPE 구인: [CareerBuilder](https://www.careerbuilder.com/job-details/en-ko-freelance-translator-mt-post-editor-english-us-into-korean-ko-virginia-beach-va--369ed8e8-c191-4fb5-a956-e04df7c9fcfe) | 사람 작업이라 무인 목표와 맞지 않는다. 기계 번역 결과를 사람이 한 것처럼 납품하면 계약 위반이다 |
| A-8 | **Google Play 비공개 테스터**(12명·14일 규정) | 사실상 0 | 지속(14일 동안 실제 사용) | 판매자 쪽 시장만 있다(Fiverr 12명 패키지, Testers Community $15): [Fiverr](https://fiverr.com/androidtesters/12-testers-for-14-days), [levelup 글](https://levelup.gitconnected.com/the-12-tester-tax-google-plays-closed-testing-rule-is-quietly-killing-solo-devs-2cea83c2e338) | 테스터 개인이 받는 돈은 확인하지 못했다. 태블릿 여러 대로 테스터를 늘리면 다중 계정이 되므로 하지 않음 |

## 확인했지만 빼는 것

| 무엇 | 이유 | 근거 |
|---|---|---|
| huntr(AI/ML 오픈소스 버그 현상금) | 2026-06-30 에 OSS 취약점 접수를 끝내고 순위제 대회 플랫폼으로 바뀌었다 | [huntr 블로그](https://blog.huntr.com/huntr-2-0-stop-writing-reports-start-breaking-ai) |
| KISA 버그바운티 | 2026-10 보도에 따르면 포상 예산 3억 원이 소진됐다. 실력 있는 보안 연구자의 영역이기도 하다 | [아시아경제 2026-10-07](https://view.asiae.co.kr/en/article/2026100709065471641) |
| Civitai 크리에이터 프로그램 | Buzz 를 적립하려면 **유료 멤버십**이 필요하다(결제 제외 규칙). 6월 풀 $26,903 을 전체 창작자가 나눈다 | [Civitai 2026 크리에이터 프로그램](https://civitai.com/articles/33294/the-2026-creator-program-the-full-picture) |
| Vast.ai 호스팅 | Linux 와 포트 개방이 필요하고 남의 컨테이너가 이 PC 에서 돈다. 수익성은 Salad 와 같다 | [04](04-passive-automation.md) 29행 |
| Grass·Nosana·io.net·Clore·Bittensor 류 | 토큰으로 받는 구조(암호화폐 제외 규칙) | [04](04-passive-automation.md) 24·30~32행 |
| 대역폭 공유(Honeygain·Pawns 등) | KT 약관의 제3자 사업 제공 문제, 내 IP 가 남의 트래픽 출구가 됨 | [04](04-passive-automation.md) |
| Wirestock(AI 학습 데이터 라이선스) | 스톡 계열이라 11차 범위. 직접 찍은 사진이 있어야 한다 | [Wirestock 2026-01-27](https://wirestock.io/gen-ai-resources/ten-million-earned) |
| 국민DR(수요반응) | 수요관리 사업자를 거쳐 에어컨·조명 같은 큰 부하를 원격으로 줄이는 구조라 PC 1대로는 감축량이 작다. 2026 단가는 확인하지 못했다 | [경향신문 2023](https://www.khan.co.kr/article/202306022106025)(1,300원/kWh 사례, 오래된 자료) |

## 실측 A — GPU 전력과 대여 순익 (2026-12-15)

`nvidia-smi` 로 쟀고, 부하는 ComfyUI venv 의 torch 로 fp16 8192² 행렬곱을 40초 돌렸다.

| 상태 | GPU 전력 | 사용률 | 온도 |
|---|---|---|---|
| 유휴(평소 상태) | 14.8 W | 13% | 39℃ |
| 최대 부하 | 255~267 W (평균 약 261 W, 한도 285 W) | 99~100% | 69→77℃ |

- 대여 중 늘어나는 전력은 GPU 약 +245W 에 CPU·보드 몫을 더해(추정) **약 0.27 kW** 로 잡았다. 추론 작업은 이보다 낮을 수 있으니 이 값은 상한 쪽이다.
- 주택용 저압 누진 요금의 한계 단가는 2단계 214.6원·3단계 307.3원에 기후환경·연료비 약 14원을 더하고 부가세·전력기금 약 13%를 붙이면 **kWh당 약 259원(2단계)~364원(3단계)** 이다(추정).
- 대여 1시간 비용: 0.27 × 259~364 = **70~98원**.
- 대여 1시간 수입: 호스트 몫 $0.05~0.08 = **70~112원**(위 시세에 Salad 몫을 뺀 추정).
- 대여 1시간 순익: **-28원 ~ +42원**. 사용률 50%(월 365시간)를 가정하면 **월 -1만 ~ +1.5만 원**이고, 가운데 값은 0원 근처다. 4차(04)의 «전기료로 적자» 판정과 같은 결론이 나왔다. 가구 사용량이 300kWh 아래(1단계 120원)일 때만 흑자가 나지만, 대여 사용량 190kWh 가 더해지면 곧바로 2~3단계로 올라간다.

## 실측 B — 코드 바운티 현재 목록에서 고른 3건 (2026-12-15, 읽기 전용)

`gh search issues --label "💎 Bounty"` 의 최근 60건 가운데 금액이 큰 것은 대부분 SecureBananaLabs·UnsafeLabs·ClankerNation 저장소였다. 이 중 SecureBananaLabs 는 [Bot Farms 글](https://marchantdev.github.io/blog/bot-farms.html)과 [dev.to 사례](https://dev.to/dyclgtm/i-scanned-1500-github-bounties-with-an-ai-agent-the-public-bounty-market-is-broken-in-2026-33pg)에서 허니팟으로 지목된 곳이고, 다른 둘도 이슈를 대량으로 찍어 내는 같은 패턴(크립토 Solidity·$4k~8k 대량 발행)이다. «/bounty $» 문구 검색 결과(6,409건)도 테스트용·게임 내 바운티·토큰 저장소가 대부분이었다.
그래서 실제로 돈을 주는 Expensify/App 의 `Help Wanted`+`External` 15건에서 골랐다.

| 이슈 | 금액 | 상태 | 제안 수 | 우리 난이도 판정 |
|---|---|---|---|---|
| [#108530](https://github.com/Expensify/App/issues/108530) iOS 카드 교체 화면 드롭다운 | $250 | 담당자 2명 배정 | 3 | **불가**: iOS 전용이라 Mac·Xcode 가 있어야 재현할 수 있는데 이 PC 는 Windows |
| [#106265](https://github.com/Expensify/App/issues/106265) Bill 시스템 메시지 복사 시 불일치 | $175 | 이미 `Reviewing` | 25 | **중**: 웹에서 재현 가능. 다만 리뷰 단계라 새 제안이 채택될 가능성은 거의 없다 |
| [#107452](https://github.com/Expensify/App/issues/107452) 승인 워크플로 변경 시 보고서가 제출자에게 재배정되는 문제 | $250 | 기여자 1명 배정 | 28 | **상**: 승인 로직과 백엔드(비공개 Auth) 동작을 이해해야 한다 |

판정: 세 건 모두 지금 들어가서 받을 가능성이 낮다. 신규 기여자는 첫 PR 이 머지되기 전에는 새 건에 제안할 수 없다는 규칙도 있다. 기대값은 **월 0원**이다.

## 사용자 행동이 필요한 것
1. **(선택) Apify 가입과 KYC**. 하겠다고 하면 에이전트가 한국 수집기 1~2개를 만들어 1개월 시험 운영한다. 대상 사이트는 robots.txt 와 약관이 허용하는 곳만 고르고, 네이버처럼 자동 수집을 금지한 곳은 뺀다.
2. **(선택) 한전ON 에너지캐시백 신청**(가구 명의자).
3. GPU 대여·코드 바운티는 하지 않기를 권한다. 따로 결정할 것은 없다.

## 검증 못 한 것
- Salad 가 4070 Ti 호스트에게 실제로 주는 시간당 금액(공개 자료는 고객가만 있음). Reddit 후기도 이번 검색에서는 잡히지 않았다.
- PC 전체 벽 전력(측정기 없음). CPU·보드 몫은 추정값이다.
- Apify 사례는 한 사람의 공개 3일치뿐이다. 장기 매출과 한국 수집기 수요가 이어질지는 모른다.
- DACON·Kaggle 에서 12월 현재 열린 상금 대회 목록. 공식 사이트에서 다시 확인해야 한다.

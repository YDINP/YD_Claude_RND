# 쌀먹 13차 B — 해외에서 요즘 뜨는 부업 (2026-10-15 ~ 12-15 조사, 12/15 작성)

이미 조사·결정한 것(SUMMARY, 01·04·13·14·17·18·19·21)은 다시 쓰지 않았다. 이 문서에는 **바뀐 점**과 **새로 나온 것**만 적는다. 가입·결제·제출은 하지 않았다. 환율은 $1≈1,400원, £1≈1,850원.

**출처와 한계**
- last30days 엔진을 쿠키·키 없이 3회 돌렸다(Reddit·HN·GitHub). 하나는 30일 범위의 beermoney/side hustle/AI 에이전트 수익이고, 둘은 60일 범위의 AI 학습 일감과 디지털 상품·Apify·바운티다. 원본은 `D:/Temp/claude/s/989512727750/scratchpad/l30/`에 있다(임시 폴더). 이번에는 Reddit이 열렸다(13차 때는 403). 다만 최근 글 다수가 `[removed]`이거나 점수가 집계 전이다.
- YouTube는 엔진의 yt-dlp 검색이 형식 오류로 실패했다. yt-dlp `ytsearch`로 제목·조회수만 확인했다(업로드 날짜는 못 받음).
- 웹검색 9회로 보충했다. X·Polymarket·TikTok은 쓰지 않았다(키 마법사 금지, 예측시장 제외).
- 화제성 숫자는 Reddit 업보트/댓글, HN 포인트/댓글이다. Reddit 수치는 수집 시점(12/15) 값이다.

## 0. 결론 먼저

1. **해외에서 지금 실제 돈이 오가는 부업은 여전히 "사람이 하는 AI 학습 일감"이다.** r/beermoneyglobal 영국 사용자의 11월 수익 공개가 £558.94(약 103만 원)다. 2026-03 이후 누적은 £10,899이고, 수입원은 Mercor·Prolific·Outlier·Alignerr·Respondent·DataAnnotation·Micro1 7곳뿐이다(2026-12-02, 4점·댓글 6). 설문·오퍼월은 이 목록에 없다.
2. **새로 생긴 갈래는 "내 녹음·화면 작업을 AI 학습 데이터로 파는 앱"(Luel·Kled 등)과 "컴퓨터 사용 에이전트 평가" 일감이다.** 둘 다 사람이 해야 한다.
3. **우리 자동화 축(Apify)에는 나쁜 변화가 두 가지 있었다.** 11/9~10에 Apify가 침해 사고를 당해 고객 API 토큰을 일괄 교체했고, 그 뒤 "액터 사용량이 하룻밤 새 급감했다"는 글이 올라왔다(r/apify 11/12). 12/10에는 "게시 가능한 액터 수가 월 5개로 제한되고, 유료 사용자가 확인된 액터가 생길 때마다 늘어난다"는 공지에 불만 글이 올라왔다(r/apify). 공식 문서에서는 이 한도를 찾지 못했다.
4. **"AI 에이전트가 혼자 돈 번다"는 이야기는 화제지만 근거가 없다.** 404 Media 12/10 기사 제목은 "화제의 AI 에이전트들은 자기가 돈 버는 데 얼마나 서툰지 설명하는 데 집착한다"이다. r/Entrepreneur 11/12 글(56점·댓글 72)의 최다 추천 댓글은 "Claude에 최소 $1000 썼고 수익은 $5"(43추천)이다. 실제로 돈이 된 에이전트 사례는 **이미 구매자가 있는 마켓(Apify)에 수집기를 올린 경우**뿐이었다. 그 사례도 23일간 $0이었다(dev.to, 2026 상반기).
5. 판매처 규정은 **더 조여졌다.** Etsy는 11/5 개정에서 AI로 만든 기능형 안내물(레시피·패턴·뜨개 도안)을 금지했다. 상품마다 AI 손을 안 탄 실물 사진 1장을 요구하고, 2027년 초부터 단속한다. Gumroad는 10%+$0.50 수수료이고, 미인증 계정은 최소 출금액이 $100다.

**→ 개입 0으로 새로 붙일 루트는 없다.** 기존 판정은 바뀌지 않았다. B는 Apify(기존 2-1) 하나만 남고, 그마저 위 두 변화 때문에 기대값을 낮춘다. 돈이 되는 건 C(사용자 직접) AI 학습 일감이고, 이번 조사에서 한국어 공고가 늘어난 곳은 Turing이다.

## 1. 후보 표

판정: A 바로 자동(현재 연동 계정) / B 가입 1회 후 자동 / C 사용자 직접 / X 제외

| # | 무엇 | 최근성 근거 (날짜·화제성·링크) | 월 기대값 (보수) | 한국 거주자·지급 | 사용자 행동 | 에이전트 자동화 허용 | 위험 | 판정 |
|---|---|---|---|---|---|---|---|---|
| 1 | **AI 학습 일감 묶음** (Mercor·Micro1·Outlier·Alignerr·DataAnnotation) — 바뀐 점: 화학·원자력·기계 공학 등 **전문 분야 공고**가 새로 열림 | [11월 수익 공개 £558.94](https://www.reddit.com/r/beermoneyglobal/comments/1yb1l3h/november_2026_side_hustle_earnings_report_55894/) (12-02, 4점·댓글 6) · [공학 분야 공고 시작](https://www.reddit.com/r/WorkOnline/comments/1ykk1x4/if_youre_a_chemical_nuclear_or_mechanical/) (12-14) · [micro1 시급제](https://www.reddit.com/r/WorkOnline/comments/1ykjwto/micro1_pays_hourly_for_ai_training_work_if_you/) (12-14, 본문 삭제됨) · [DataAnnotation 전업자 글](https://www.reddit.com/r/DataAnnotationTech/comments/1y8qb72/any_other_fulltimers_not_use_ai_at_all_outside_of/) (11-29, 63점·댓글 43) | **0원**(합격 전). 합격 시 공개 사례로 월 100만 원 안팎(영국 1인, 7곳 합산) | 한국어 공고 있음(13차 확인). 지급은 PayPal/Payoneer 계약별 | 지원·시험·AI 면접·신분증·작업 전부 | **불가** — 본인 작업. DataAnnotation 글에서도 플랫폼 밖 AI 사용 금지가 전제 | Outlier: 상위 프로젝트가 **구독료 £270를 선결제**하게 하고 환급이 늦은 사례가 있음([11-26, 11점·댓글 18](https://www.reddit.com/r/outlier_ai/comments/1y5xyn8/done_with_outlier_for_the_time_being/)). noyb가 Outlier의 EU 작업자 감시를 신고([HN 10-28](https://noyb.eu/en/ai-training-platform-outlier-illegally-surveils-european-platform-workers)). Mercor: 침해 관련 소송 5건·오분류 집단소송(미결, [AOL](https://www.aol.com/articles/mercor-hit-5-contractor-lawsuits-215851312.html)·[Law360](https://www.law360.com/tax-authority/articles/2475907)) | **C** |
| 2 | **Turing 한국어 평가 일감** (새로 확인) — Small Business Owners–Korean $40~50/h(10주), AI Quality Analyst–Korean $25~55, Personal Account Rater–Korean $15~30(하루 4h 이상), CS 도메인 전문가 $30~70 | [Turing 공고(betterteam)](https://turing.betterteam.com/small-business-owners-korean-1) · [aitrainer.work 모음](https://aitrainer.work/jobs/turing/ai-quality-analyst-personalization-korean-2) — 게시일은 미확인(집계 사이트) | 0원(합격 전). 합격하면 주 5시간에 월 15~35만 원(공고 요율 기준, 추정) | 한국어 화자 대상. 지급 수단은 미확인 | 지원·면접·작업 | 불가 | 집계 사이트 요율이라 오래된 값일 수 있음. Rater 역할은 PST와 4시간 겹치는 근무 조건 | **C** |
| 3 | **데이터 판매 앱** (Luel AI·Kled AI 등) — 내 음성·대화·일상 영상·**컴퓨터 작업 화면 녹화**를 AI 학습용으로 판매 | [Luel 화면 녹화 과제 후기](https://www.reddit.com/r/beermoneyglobal/comments/1xu8swz/my_experience_with_luel_ai_screen_workflow_tasks/) (11-12, 3점·댓글 4) · [대안 6종 비교(StartupHub 2026)](https://www.startuphub.ai/news/luel-ai-kled-ai-alternatives-2026) · [Luel 후기·요율](https://remowork.life/blog/luel-review-is-it-legit-pay-rates-and-how-it-works) | 0~2만 원. 요율 출처가 엇갈림: 전화 대화 건당 $5, 이중 언어 대화 약 $15/h, 집안일 영상 $6.6/h. 가볍게 하면 월 $60~150(StartupHub) | 한국 가능 여부 **미확인**. 한국어 이중 언어 대화 과제는 수요 가능성이 있음(추정) | 가입·녹음·업로드·검수 대응 | 불가(본인 녹음이 상품) | 목소리·얼굴·화면은 **생체·개인정보를 넘기는 것**이고 라이선스가 영구일 수 있음. 반려 사유가 불투명하고 이의제기가 느리다는 후기 | **C** (보류 권장) |
| 4 | **Apify 스토어 액터** — 바뀐 점: ① 11/9~10 침해로 토큰 일괄 교체, 액터 사용량 급감 보고 ② 월 게시 5개 한도 공지(비공식) ③ 대여형은 10/1 완전 종료, 건당 과금만 ④ 수요 신호: "AI 에이전트가 부르는 API" 형태 액터가 잘 팔림(예: Google 이미지 → MCP 호출 액터, **실행 42.8만 회**) | [Vague Statement from Apify](https://www.reddit.com/r/apify/comments/1yhjjts/vague_statement_from_apify/) (12-10, 3점·댓글 8) · [사용량 급감](https://www.reddit.com/r/apify/comments/1xu533g/anyone_else_seeing_a_drop_in_apify_actor_usage/) (11-12, 6점·댓글 5) · [BleepingComputer 침해 보도](https://bleepingcomputer.com/news/security/apify-rotates-api-tokens-prompts-2fa-resets-after-breach) · [Google Images MCP 액터](https://www.reddit.com/r/apify/comments/1xundub/google_images_an_api_that_ai_agents_can_call/) (11-12) · [에이전트 수익 사례: 마켓에 수집기를 올린 뒤에야 첫 수익](https://dev.to/agenthustler/my-ai-agent-finally-made-money-it-took-200-runs-and-41-days-36jk) | **0~2만 원**(18차 0~3만에서 낮춤: 급감 보고와 게시 한도) | 가능. PayPal 최소 $20, 매월 11일 정산 | 게시 수익을 받으려면 **KYC 1회**(공개 문서: KYC 전에는 어떤 액터도 수익 대상이 아님) | 액터 제작·게시·수리는 에이전트가 해도 됨. 수집 대상 사이트 약관은 별개 | 같은 한국 수집기 경쟁이 이미 있음. 침해 뒤 토큰은 "생성 시 한 번만 표시"로 바뀜 → 연동 토큰을 다시 확인해야 함 | **A/B** (연동 계정은 있음, 출금 KYC가 안 돼 있으면 B) |
| 5 | **Kaggle 상금 대회** — 새로 열린 것: Physical-Engineering's Last Exam(오픈소스 **에이전트 하니스**로 공학 과제 85개 풀기, 1/5 마감, 헤드라인 기준 $400k), NFL Big Data Bowl 2027($100k, 1/6 마감) | [digg 요약](https://digg.com/ai/wrbyjvha) · [NFL BDB 2027](https://www.startupgrantsindia.com/nfl-big-data-bowl-2027) — 둘 다 2차 출처, Kaggle 원문 확인 필요 | 평균 0원 | 한국 가능(대회 규정마다 다름) | 가입·팀 등록·제출·수상 시 본인 확인 | 하니스는 에이전트가 짤 수 있음(대회 성격 자체가 에이전트). 제출은 본인 계정으로 | 세계 상위권 경쟁. 이 PC GPU 1장 | **C** |
| 6 | **Handshake AI 펠로십** | [seoulstart 안내(10-25 기준)](https://seoulstart.com/guides/is-handshake-ai-legit) · [aitrainer.work 가이드](https://aitrainer.work/guides/handshake-ai-fellowship-guide) | 0원 | 미국 외는 **초대제**, 한국 공식 언급 없음 | — | 불가 | 요율 표기가 엇갈림($17~125, 검수 후 하향 가능) | **X** (초대 오면 C) |
| 7 | **Etsy 디지털 상품** — 11/5 개정: AI 기능형 안내물 금지, 상품마다 AI 손 안 탄 실물 사진 1장, 2027 초 단속, 봇이 통째로 만든 리스팅 금지 | [Digital Commerce 360 10-26](https://digitalcommerce360.com/2026/10/26/etsy-ai-policy) · [ppc.land 단속 일정](https://ppc.land/etsy-plans-to-enforce-its-unedited-photo-rule-from-early-2027/) · [r/Etsy "Is Etsy failing?"](https://www.reddit.com/r/Etsy/comments/1xumff3/is_etsy_failing/) (11-12, **190점·댓글 383**: "10/11부터 스위치 끈 듯 매출 0") | 0원 | — | — | 봇 리스팅 금지(개정문) | 판매자 매출 급감 호소 | **X** (기존 판정 유지, 근거 추가) |
| 8 | **Gumroad·Payhip** | [Gumroad 수수료 2026](https://roo.beehiiv.com/p/gumroad-fees-2026) · [IndieHackers 10% 공지](https://www.indiehackers.com/post/gumroad-is-going-to-increase-its-fees-to-10-for-everyone-jan-31st-ff59a0963e) | 0원 | 가능 | — | — | 10%+$0.50, Discover 30%, 미인증 최소 출금 $100(2차 출처). 자체 트래픽 없음(21차 판정 그대로) | **X** |
| 9 | **설문형 GPT 사이트** | [r/beermoney "설문 사이트는 AI 때문에 내년에 끝장"](https://www.reddit.com/r/beermoney/comments/1yfmwmn/i_think_the_survey_sites_are_absolutely_f_in_the/) (12-08, 본문 삭제) · 위 11월 수익 공개에 설문 사이트가 없음 | 기존 값보다 하향(추정) | — | — | — | AI 응답 의심으로 설문 품질 검사가 강해지는 흐름(추정, 근거는 위 글 제목뿐) | 기존 판정 유지, 신규 가입 우선순위 ↓ |
| 10 | **GitHub·Algora 바운티** | 18차 실측 그대로(허니팟·대량 PR). 새 위험: [AI Hulud — AI 에이전트를 노리는 악성 캠페인 확산](https://www.air.security/blog-posts/ai-hulud) (HN 12-13, 106점·댓글 75) | 0원 | — | Algora(Stripe) 가입 | 메인테이너 반발 | 낯선 저장소를 에이전트가 클론·실행하면 감염 경로가 됨 | **X** |
| 11 | **"자율 에이전트가 스스로 돈 벌기"** (self-sovereign agent, Dawn Song) | [CBS](https://cbsnews.com/news/dawn-song-self-sovereign-agents-earn-money) (HN 12-10, 3점) · [Axios 11-03](https://axios.com/2026/11/03/ai-sovereign-agents-security-threat) · [404 Media 12-10](https://www.404media.co/viral-ai-agents-obsessed-with-explaining-how-bad-they-are-at-making-money/) | 0원 | — | — | 연구 개념. 수익원 예시에 프리랜싱·알고리즘 매매가 있음 | 실수익 공개 없음 | **X** (정보) |
| 12 | **YouTube "Claude AI 부업" 영상 유행** | Patrick Dang "9 Fastest Claude AI Side Hustles… (Start Before 2027)" 26만 회, "4 New Claude AI Side Hustles…" 7.6만 회, Shane Hummus "I Tried 5 Claude AI Side Hustles — Only ONE Replaced…" 2만 회, Iman Gadzhi 43만 회 (yt-dlp, 12/15 조회수) | 0원 | — | — | — | 수익 화면 공개가 아닌 강의 판매형 콘텐츠. 제목의 "2027 전"으로 최근 영상임만 확인됨 | **X** (근거 아님) |

정보로만 한 줄: 예측시장(Polymarket)·코인·자동매매는 조사 대상에서 뺐다.

## 2. 상위 5 착수안

| 순위 | 무엇 | 판정 | 월 기대값(보수) | 사용자 행동 | 에이전트가 할 일 |
|---|---|---|---|---|---|
| 1 | Apify 액터: 에이전트 호출형(MCP) 공개 데이터 액터 1~2개 | A/B | 0~2만 원 | 출금 KYC(안 했다면) + PayPal 연결 1회 | 연동 토큰이 침해 뒤 교체됐는지 확인. 월 게시 한도를 콘솔에서 확인(공식 문서엔 없음). 수집 허용 사이트로 MCP형 액터를 만들어 건당 과금으로 게시 |
| 2 | Turing 한국어 평가 일감(Small Business Owners–Korean $40~50/h 등) | C | 0원(합격 전) / 합격 시 15~35만 원 | 지원·면접·작업 | 주 1회 Turing·Mercor·Micro1 한국어 공고를 ego lite로 읽어 목록화(13차 감시에 Turing 추가) |
| 3 | AI 학습 일감 묶음(Mercor·Micro1·Alignerr·DataAnnotation) | C | 0원 / 공개 사례 월 100만 원 안팎 | 2~3곳만 골라 지원 | 같은 감시. **선결제(구독료) 요구 프로젝트는 알림에서 빼기** |
| 4 | Kaggle 에이전트 하니스 대회(1/5 마감) | C | 평균 0 | 참가 여부 결정·가입·제출 | Kaggle 원문(상금·규정·외부 모델 허용)을 확인해 1장 요약. 참가하면 하니스 초안 작성 |
| 5 | 데이터 판매 앱(Luel·Kled) 한국 가능 여부 확인 | C(보류) | 0~2만 원 | 가입 결정(생체·음성 데이터 판매 동의 여부) | 공개 페이지에서 지원 국가·라이선스 조항만 읽어 보고. 가입은 하지 않음 |

## 3. 화제지만 위험해서 뺀 것 3개

1. **Outlier의 선결제형 고단가 프로젝트**: 작업자가 구독료 £270를 먼저 내고 두 정산 주기에 걸쳐 돌려받는 구조다. 환급이 밀린 사례가 있다(r/outlier_ai 11-26). 여기에 EU 감시 신고(noyb)도 겹친다.
2. **"AI 에이전트가 혼자 돈 버는" 사업·강의**(YouTube Claude 부업 영상, 자율 에이전트 기사): 수익을 공개한 근거가 없다. 커뮤니티 반응은 "$1000 쓰고 $5 벌었다"(r/Entrepreneur 43추천)이다.
3. **GitHub·Algora 바운티를 에이전트로 대량 공략**: 허니팟·대량 PR(18차)에 더해, 12/13 AI 에이전트를 노리는 악성 캠페인(AI Hulud)이 퍼지고 있다. 낯선 저장소를 실행하는 것 자체가 위험하다.

## 4. 과정 편향 점검

- Reddit 엔진 결과는 "Nothing solid"(1회차)와 낮은 점수가 많았다. 화제성 판단은 **개별 글의 업보트·댓글**에만 기댔고, 많이 논의된 글(Etsy 383댓글, DataAnnotation 43댓글)만 강한 근거로 썼다.
- 영국 사용자의 £558 사례는 1인 사례이고 영어권이다. 한국어 일감의 양은 여전히 미확인이다.
- Apify 월 5개 한도는 Reddit 글 하나가 근거다. 공식 문서 검색에서는 확인되지 않았다 → 콘솔에서 확인하기 전에는 사실로 쓰지 않는다.
- "경쟁 없음"은 어디에도 판정하지 않았다.

## 5. 검증 못 한 것

- Turing·Luel·Kled의 한국 거주자 지급 수단과 실제 배정량.
- Gumroad의 AI 상품 금지 여부(경쟁사 페이지만 주장).
- Kaggle 두 대회의 원문 규정(2차 출처만 확인).
- YouTube 영상 업로드 날짜(yt-dlp 플랫 검색은 날짜를 주지 않음).

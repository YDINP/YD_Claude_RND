# 쌀먹 9차 — KDP 조사 한 번 더: 출발점 4개 (2026-12-15)

12/15 01:0x 사용자 "kdp조사 한번더 진행". 8차(15번 문서)는 «키워드를 정해 놓고 검색 1페이지를 재는» 한 가지 방식이었다. 이번엔 출발점을 넷으로 바꿨다: **A** 아마존 신작 순위(Hot New Releases), **B** 1~3월 판매 시즌, **C** 영어 외 마켓, **D** 형식 바꾸기. 마지막에 **같은 선반에 하루 몇 권이 새로 들어오는지(범람 속도)**를 따로 재서 A~D 후보를 다시 채점했다.

전제: 기존 KDP 계정·펜네임(Ben Whitaker, 시리즈 Clear Print Puzzles)만 쓴다. 광고비 0, 출간·KDP 초안 0(12/28 관문 전). 아마존은 ego lite 안에서만 조회했다.
- amazon.com·co.jp: `robots.txt` 탭에서 쿠키 없이 같은 출처 fetch(`credentials:'omit'`).
- amazon.de·fr·co.uk·es: 쿠키 없는 요청이 봇 확인에 막혔다. 그래서 각 사이트 첫 화면이 **"Hello, sign in"(비로그인)인 것을 확인한 뒤** 그 비로그인 세션으로만 읽었다. 로그인된 amazon.com 탭에서는 검색하지 않았다.
- 요청 간격 3.5~6.5초, 약 300쪽. 원본은 `kdp9-proto/amazon-measure-20261215b.json`, 스크립트는 `kdp9-proto/measure/`.

이미 본 키워드(GENRE-TEAM 1~3차 40여 개, 8차 17개)는 다시 재지 않았다. 다만 8차 1위(점잇기)는 UK·범람 속도로 한 번 더 교차 확인했다.

## 1. 결론

| 순위 | 후보 | 한 줄 | 월 기대값(보수) | 시제품 |
|---|---|---|---|---|
| **1** | **큰 글씨 점잇기(8차 1위 유지)** | UK 에서도 2026-11 신작 2r 가 **#10,141**, 04월작 16r #41,838 이다. 최근 신작 24권 중 B0HW(최근 1~3일 [추정]) 5권으로 범람이 덜하다. 그림 소스 문제는 그대로다 | 0~1.5만 원 | 8차 `kdp8-proto/dot2dot_*` |
| **2** | **봄 큰 글씨 워드서치, 영어(미국)+독일어(amazon.de) 동시** | 미국: 2026-01-10 출간 봄 워드서치가 12월에도 134r **#45,931**, 02-11 출간작 107r #75,613. 독일: 리뷰 2~4개 신작이 **#1,755·#3,097·#4,099**. 엔진 하나로 두 마켓에 내고 1월 중순 출간이면 시즌이 맞는다 | 0~1.5만 원 | **이번 `de_spring_sample.pdf` 7쪽** |
| **3** | **큰 글씨 코지 살인 미스터리 퍼즐** | 수요는 이번 조사에서 가장 강하다(Kill Grid V1 286r **#134**, 2026-09~11 인디 신작 6~110r 가 #1,167~#11,824). 그런데 **12/14 하루에만 "large print murder mystery" 신간이 약 15권** 나왔다. 지금 들어가면 묻힐 확률이 가장 높다 | 0~1만 원 | **이번 `mystery_sample.pdf` 9쪽** |

- **보수 기대값 0원이 기본이다.** 라이브 5권은 지금도 BSR 이 없고 리뷰 0이다(아래 6절). 원인은 장르보다 «첫 판매 장치가 없다»는 점이고, 위 셋 중 어느 것도 그걸 스스로 풀지 못한다. 월 기대값 상단은 «한 번이라도 BSR #10만 안에 들어 월 2~3권 팔릴 때»다.
- 인세 [추정, KDP 인쇄비 공식]: 미국 $9.99·130쪽 → 0.6×9.99 − (1.00+130×0.012) = **$3.43(약 4,500원)/권**. 독일 €9.99·130쪽(부가세 7% 제외 후 60%) → 약 **€3.4/권** [추정, EU 인쇄비 €0.60+€0.012/쪽 가정, 공식 표 확인 필요].
- 1~3위 점수 차가 3점 안이라 사실상 동률이다(4절). 순서를 가른 건 «범람 속도»와 «제작에 그림이 필요한가»다.

## 2. 출발점별 실측 [2026-12-15 KST]

표기: `리뷰r #BSR (출간일)`. 가격은 한국 IP 로 본 환산가다. 기준: 라이브 책 $9.99 = KRW 13,197 → **약 1,321원/$**. 「신작 근거」는 2025~26년 출간·리뷰 100 미만·BSR #15만 안이다.

### A. 신작 순위 (Hot New Releases, Books 하위 17개 분류 × 상위 100)
- **Movers & Shakers 는 비로그인으로 목록이 비어 왔다**(9개 분류 전부 0권). 그래서 A 는 Hot New Releases 만으로 봤다. 링크: [HNR Puzzles & Games](https://www.amazon.com/gp/new-releases/books/4402/) · [HNR Aging](https://www.amazon.com/gp/new-releases/books/282840/) · [HNR Art Therapy](https://www.amazon.com/gp/new-releases/books/14279737011/) · [HNR Memory Improvement](https://www.amazon.com/gp/new-releases/books/4743/) · [HNR Coloring Books for Grown-Ups](https://www.amazon.com/gp/new-releases/books/11357541011/) · [HNR Trivia](https://www.amazon.com/gp/new-releases/books/11871/)
- **Puzzles & Games 신작 상위 60권 중 일반 스도쿠·워드서치·크로스워드는 0권이다**(섞음 활동책·브랜드물 3권 제외). 반면 살인 미스터리 콘셉트는 15권이다. 6절 가설 2의 근거다.

| 묶음 | 신작 근거 (전부 2026-09~11 출간, 인디 B0 ASIN) | 판정 |
|---|---|---|
| 살인 미스터리 퍼즐 | [Kill Grid V2](https://www.amazon.com/dp/B0HMMRP7MZ) 56r **#1,167** · [Murdigma](https://www.amazon.com/dp/B0HQN1YSBP) 22r #4,611 · [Find The Killer](https://www.amazon.com/dp/B0HNW9LZ9D) 49r #5,168 · [Murder Tower](https://www.amazon.com/dp/B0HLLKQF6F) 110r #10,854 · [Uncover Search](https://www.amazon.com/dp/B0HM3SWQ7H) **6r #11,824** · 선두 [Kill Grid V1](https://www.amazon.com/dp/B0H7S181HY) 286r **#134**(2026-07) | 수요 최강, 범람 최강 → 3위 |
| 라인 트레이싱(선 따라 그리기) | [Comfort Lines Vol.2](https://www.amazon.com/dp/1967242348) **5r #1,772**(11-20) · [Line Tracing Christmas](https://www.amazon.com/dp/B0HMRM2775) 6r #9,302 · [Line Tracing for Adults](https://www.amazon.com/dp/B0HLR6NBY5) 2r #16,134 | 2025~26 새 장르. 선화가 필요하다(그림 소스 문제) → 4위 |
| 시니어 숨은그림찾기 | [Relaxing Senior Seek & Find](https://www.amazon.com/dp/B0HNH7177G) 90r **#3,882** · [Calming Senior S&F](https://www.amazon.com/dp/B0HQSDTZR1) 40r #9,558 · [Good Old Days S&F](https://www.amazon.com/dp/B0HQXTQ88P) 15r #26,080 · [Nostalgic S&F](https://www.amazon.com/dp/B0HR4VB632) 1r #74,436 | 장면 일러스트 100장이 필요하다 + 범람 최강 → 제외 |
| 향수 트리비아·베이비부머 | [WE LIVED IT!](https://www.amazon.com/dp/B0HMXD8YGN) 40r #6,441 · [Baby Boomer Crossword LP](https://www.amazon.com/dp/B0HL9LHQTF) 136r **#3,420** · [1960s&70s Trivia](https://www.amazon.com/dp/B0HQ4PXF7N) 103r #19,057 | 기존 향수 워드서치와 맞는다. 하지만 범람 2위(최신 16권 중 14권이 12/14 출간) → 보류 |
| 큰 글씨 크립토그램 | [Cryptograms LP](https://www.amazon.com/dp/B0HL1PPQKD) 15r #21,194 · [700 LP Cryptograms](https://www.amazon.com/dp/B0HPXD8B2C) 3r #67,864 | 코드만으로 만들 수 있다. 수요가 중간이다 → 5위 |
| 워드서치+트레이싱 혼합 | [Pocket Word Search & Ink Tracing V2](https://www.amazon.com/dp/B0HMP4DK6R) 35r #2,711 | 시리즈물 1건뿐이라 근거가 약하다 |
| 기억 활동책(8차 3위) | [Memory Activity Book for Seniors](https://www.amazon.com/dp/B0HL8ZFL9Y) 59r #68,264 · [Easy & Gentle](https://www.amazon.com/dp/B0HT54KT4F) 21r #55,689 | 8차 판정과 같다 |

### B. 1~3월 시즌 (미국, 지금 내면 맞출 수 있는 것)

| 키워드 | 결과 수 | 근거 | 판정 |
|---|---|---|---|
| spring word search large print | 4,000+ | [B0GG6CJ91B](https://www.amazon.com/dp/B0GG6CJ91B) 134r **#45,931**(2026-01-10, 약 $4.79) · [B0GN9XHCKX](https://www.amazon.com/dp/B0GN9XHCKX) 107r #75,613(2026-02-11) · Brain Games 221r #16,533 | **1월 출간 봄책이 12월까지 팔린다** → 2위 묶음 |
| easter word search large print | 4,000+ | 173r #133,810(2025-01) · 2026-01 출간 10r #1,211,461 | 부활절 단독은 약하다. 봄 책에 부활절 장을 넣는다 |
| valentines coloring book for adults | 20,000+ | [B0G6DR6W2X](https://www.amazon.com/dp/B0G6DR6W2X) 59r #29,341(2025-12) · [1997873095](https://www.amazon.com/dp/1997873095) 49r #86,852(2026-01) | 비시즌인데도 #3~9만이다. 그림 소스 문제로 보류 |
| valentines word search large print | 3,000+ | 최고 48r #390,453 · 2026-02 출간 0r #596,175 | **발렌타인 워드서치는 안 팔린다** → 제외 |
| 2027 planner large print | 6,000+ | [B0H9QD4NS6](https://www.amazon.com/dp/B0H9QD4NS6) 2r #53,883(2026-07) | 7월 출간작이 이미 자리 잡았다. 지금은 늦다 → 제외 |
| tax organizer log book | 6,000+ | 최고 43r #332,650 | 수요 약함 → 제외 |
| weight loss journal for women | 40,000+ | 234r #104,086(2023) · GLP-1 저널 2r #224,916 | 구작 독점 → 제외 |
| lent devotional journal 2027 | 243 | [B0GF9KT7RP](https://www.amazon.com/dp/B0GF9KT7RP) 11r #13,830 · 가톨릭 365일 0r #71,146 | 신앙 글쓰기가 필요하고 펜네임과 안 맞다 → 제외 |
| st patricks day activity book | 1,000+ | 최고 #871,402 | 제외 |
| new year goal planner workbook | 2,000+ | 2,480r #17,634(2019) 독점 | 제외 |
- 반대 증거: 같은 계정의 크리스마스 워드서치는 **크리스마스 대목에도 판매 0이었다**(12/14 대시보드). 시즌만으로는 첫 판매가 나오지 않는다. 그래서 B 단독이 아니라 C(독일)와 묶었다.

### C. 영어 외 마켓 (같은 KDP 계정으로 출간 가능한 언어만)

| 마켓 · 키워드 | 결과 수 | 신작 근거 | 판정 |
|---|---|---|---|
| **de** rätselbuch für senioren großdruck | 10,000+ | [B0HJSXQYCQ](https://www.amazon.de/dp/B0HJSXQYCQ) **4r #1,755**(2026-09) · [3690720184](https://www.amazon.de/dp/3690720184) 4r #4,099(2026-10) · [Krimi «Mord beim Tanztee»](https://www.amazon.de/dp/3911306113) 11r #13,316(2026-11) | **리뷰 문턱이 미국보다 한참 낮다** |
| **de** wortsuchrätsel großdruck | 6,000+ | [B0HM97QDT4](https://www.amazon.de/dp/B0HM97QDT4) **2r #3,097**(2026-10) · [B0H9HWRJSN](https://www.amazon.de/dp/B0H9HWRJSN) 25r #4,220 · 1r #18,992(2026-11) | 2위 묶음. 단 12/13~14 이틀에 신간 약 15권(아래 3절) |
| de sudoku großdruck senioren | 30,000+ | 출판사 시리즈 106r #1,072 · 24r #2,679 | 출판사 강세 |
| de punkt zu punkt für erwachsene | 1,000+ | 1r #21,721(2026-09, 출판사) · 4r #26,714 | 점잇기 독일판 후보(그림 문제 동일) |
| de gedächtnistraining für senioren | 20,000+ | 56r #3,340(2026-09) · 14r #10,694 | 글 위주 활동책이라 독일어 원어민 검수가 필수 |
| **co.uk** dot to dot for adults large print | 3,000+ | [B0HSK1HLVQ](https://www.amazon.co.uk/dp/B0HSK1HLVQ) **2r #10,141**(2026-11) · [B0GZ1L3NQ7](https://www.amazon.co.uk/dp/B0GZ1L3NQ7) 16r #41,838 | **영어책이라 그대로 UK 에 팔린다** → 8차 1위 보강 |
| co.uk large print word search | 50,000+ | 3,556r #969 · 321r #2,193 | 구작 독점 |
| fr sudoku gros caractères | 4,000+ | [B0HRSL965Z](https://www.amazon.fr/dp/B0HRSL965Z) 0r #57,915(2026-11) · 5r #32,499 | 프랑스는 수요가 작다 |
| fr mots mêlés gros caractères | 5,000+ | 891r #2,265(2020) 등 구작 | 제외 |
| fr point à relier adulte | 137 | 출판사(2822609xxx) 3r #12,200 | 출판사 독점 |
| es sopa de letras letra grande | 10,000+ | 552r #2,239 · 147r #1,301 · 17r #13,200 | 구작 강세 |
| **co.jp** 脳トレ ドリル 高齢者 | ? | [B0HHNN427M](https://www.amazon.co.jp/dp/B0HHNN427M) **KDP 페이퍼백 18r #2,685**(2026-09) · 무크 13r #4,094 | 일본도 인디 큰 글씨 뇌훈련책이 오른다. 일본어 문항이 필요하다 → 6위 |
| co.jp ナンプレ 大きい文字 | ? | 무크 1r #24,792 · KDP 0r #722,744 | 잡지 무크가 차지 → 제외 |
| co.jp 点つなぎ 大人 | ? | 무크 2r #59,182 | 제외 |
| it unisci i puntini adulti | – | 파싱 실패(결과 미확인) | 미확인 |
- 언어 지원: KDP 페이퍼백은 독일어·프랑스어·일본어를 지원하고, 일본어는 확장 유통과 하드커버가 안 된다 ([KDP Supported Languages](https://kdp.amazon.com/en_US/help/topic/G200673300)).
- 독일 BSR #3,000 의 하루 판매량은 미국보다 적다. 환산표는 따로 확인하지 않았다 [추정: 하루 3~8권].

### D. 형식 바꾸기

| 형식 | 실측 | 판정 |
|---|---|---|
| 하드커버 추가 | 이번 A 승자 다수가 페이퍼백+하드커버(+스파이럴)를 같이 낸다(Kill Grid V1·V2, Relaxing Senior S&F, WE LIVED IT!, Baby Boomer Crossword). 우리 5권은 페이퍼백만 있다 | **보조 레버.** 같은 상품 페이지에 묶여 선물 수요를 받는다. 단 8.5×11 원고를 하드커버 판형(최대 8.25×11 [추정, 공식 표에서 큰 판형 행을 못 봤다 — [Trim size](https://kdp.amazon.com/en_US/help/topic/G201834180) 확인 필요])으로 다시 짜야 하고, 하드커버 최소 75쪽이다 |
| 킨들(퍼즐) | 킨들 스토어 "large print word search" 433건. 상위가 «Kindle Scribe Only» 31r #49,582, 54r #79,756 | 7/29 전자책 조사(Ben_Claude `RESEARCH-ebook-viability.md`)의 «진입 비권장»을 뒤집을 근거가 없다. 페이퍼백과 별점이 합쳐진다 |
| 킨들(실용 논픽션) | [ChatGPT & AI for Seniors](https://www.amazon.com/dp/B0G7TFL4SN) 77r #54,469 · [iPhone guide for seniors](https://www.amazon.com/dp/0989709442) 29r #17,390(2026-09, 출판사) · 킨들 단독 iPhone 책 #15~89만 | 정확성 책임과 기기 버전마다 개정이 필요하다. 출판사·For Dummies 가 차지 → 제외 |
| 큰 판형 | 이미 8.5×11 이다 | 해당 없음 |

## 3. 범람 속도 — 이번에 새로 잰 것 (생존자 편향 점검)

신작 순위표는 «올라간 책»만 보여 준다. 같은 선반에 얼마나 많이 들어와서 묻히는지 보려고 **최신순 정렬**(`s=date-desc-rank`) 1페이지를 쟀다.

| 선반(최신순 상위 16~24권) | 최근 1~3일 ASIN(B0HW) | 출간일이 보인 쪽 |
|---|---|---|
| seek and find for seniors | **15/24** | – |
| nostalgia trivia for seniors | **14/16** | 14권이 12/14 출간 |
| murder mystery word search | **12/24** | – |
| murder mystery puzzle book large print | **11/16** | 15권이 12/14 출간 |
| line tracing book for adults | 10/24 | – |
| large print cryptograms | 6/24 | – |
| large print dot to dot | 5/24 | – |
| spring word search large print | 3/24 | – |
| large print sudoku for seniors | 0/24 (전부 B0HV) | – |
| de wortsuchrätsel großdruck | 4/16 | 12/13 12권 + 12/14 3권 |

- ASIN 앞자리를 출간 시점 대용으로 썼다 [추정: 12/14 출간 상세 페이지의 ASIN 이 모두 B0HW 로 시작함을 확인]. 그 날짜에 실제로 출간된 12/14 신간 5권(예: [Murder at Snowberry Inn](https://www.amazon.com/dp/B0HW2R4HFL))은 BSR 이 없고 리뷰가 0이다.
- 해석: 수요가 큰 신작 장르(숨은그림·향수 트리비아·살인 미스터리)일수록 같은 날 수십 권이 들어온다. AI 로 찍어 내는 출판으로 보인다 [추정]. **우리 책도 그 수십 권 가운데 하나가 될 뿐이다.** 점잇기·봄 워드서치·스도쿠 선반은 범람이 덜하지만 수요도 작다.

## 4. 통합 채점 (3차 GENRE-TEAM 가중치: 수요15·경쟁(범람 포함)15·차별화10·제작10·정책15·첫판매35, 총점 = Σ(가중치×점수)÷5)

| 후보 | 수요 | 경쟁 | 차별화 | 제작 | 정책 | 첫판매 | 총점 | 펜네임 적합 |
|---|---|---|---|---|---|---|---|---|
| 큰 글씨 점잇기(8차 1위, UK 보강) | 3 | 4 | 2 | 3 | 4 | 3 | **64** | 높음(시니어 큰 글씨) |
| 봄 큰 글씨 워드서치 미국+독일 | 3 | 3 | 2 | 5 | 3 | 3 | **63** | 높음(미국)/새 독일어 시리즈 |
| 코지 살인 미스터리 퍼즐 | 5 | 2 | 3 | 4 | 4 | 2 | **61** | 높음(퍼즐) |
| 일본 큰 글씨 뇌훈련 | 4 | 3 | 2 | 3 | 3 | 3 | 61 | 낮음(새 일본어 시리즈) |
| 큰 글씨 크립토그램 | 2 | 4 | 2 | 5 | 4 | 2 | 58 | 높음 |
| 라인 트레이싱 | 4 | 2 | 2 | 2 | 3 | 2 | 49 | 중간 |
| 시니어 숨은그림찾기 | 5 | 1 | 2 | 1 | 3 | 2 | 47 | 높음 |
| 시니어 기술 안내 전자책 | 3 | 3 | 2 | 2 | 2 | 2 | 46 | 낮음 |

- 1~3위가 3점 안이다. **이 표가 말하는 건 «분명한 1위가 없다»는 것이다.** 순서는 범람과 그림 필요 여부로만 갈렸다.
- 살인 미스터리를 범람 전 점수(경쟁 3·첫판매 3)로 매기면 71점으로 1위다. 즉 이 후보의 순위는 «12/14 하루 15권»이라는 한 번의 측정에 달려 있다. 1주 뒤 다시 재면 바뀔 수 있다.

## 5. 과정 편향 점검
1. **퍼즐·저콘텐츠만 보려는 편향.** 일부러 퍼즐 밖을 넣었다: 실용 전자책(아이폰·ChatGPT 시니어), 시즌 기록장(세금·다이어트·플래너), 신앙 저널. 데이터상 모두 졌다(구작·출판사 독점, #10만 밖). 그런데 **A 의 분류 17개를 고른 것도 나였다.** Business·Medical·Parenting 등 퍼즐과 먼 분류의 신작 순위는 보지 않았다. 결론이 퍼즐로 모인 데는 선택의 몫도 있다.
2. **생존자 편향.** 신작 순위표는 올라간 책만 보여 준다. 처음엔 살인 미스터리가 1위였다. 최신순으로 묻힌 책을 세어 보고 3위로 내렸다(3절).
3. **«코드로 만들 수 있다» 편향(8차와 같은 지적).** 시제품 2종 모두 코드만으로 만들 수 있는 것을 골랐다. 수요가 큰 숨은그림·트레이싱·컬러링은 그림이 필요해서 밀렸다. 그림 경로(생성 이미지 + AI 표기 «예»)를 열면 순위가 바뀐다.
4. **시제품을 먼저 만든 편향(8차에서 지적한 것의 반복).** 살인 미스터리 시제품은 범람 측정 **전에** 만들었다. 측정 후 3위로 내렸지만, 만든 것이 있으니 지키고 싶어지는 쪽으로 판단이 기울 수 있다.
5. **독일 판단의 원어민 공백.** 독일어 단어 목록과 문장은 Claude 가 썼다. 경쟁작 내지의 움라우트 처리도 확인하지 않았다(Look Inside 미확인). 리뷰 문턱이 낮다는 근거는 4권뿐이다.

## 6. 기존 책이 30일 판매 0인 이유 — 가설 3개와 검증 방법
지금 상태(12/15 실측): 라이브 페이퍼백 5권([B0HBW8YFGS](https://www.amazon.com/dp/B0HBW8YFGS) · [B0HBWD17BX](https://www.amazon.com/dp/B0HBWD17BX) · [B0HBYR6C3V](https://www.amazon.com/dp/B0HBYR6C3V) · [B0HBXWW4ZV](https://www.amazon.com/dp/B0HBXWW4ZV) · [B0HBY697PK](https://www.amazon.com/dp/B0HBY697PK)) 모두 **BSR 없음·리뷰 0**이다. 출간 후 한 권도 팔리지 않았다는 뜻이다. 7차 문서는 «라이브 6권»이라 했지만 저자 검색에는 5권만 나왔다(6번째는 이 워커가 못 찾음).

| # | 가설 | 지금 있는 근거 | 검증 방법 (무료·무인 우선) |
|---|---|---|---|
| **1** | **첫 판매가 없어서 정렬 바닥에 붙었다.** 도서 검색 순위는 판매 속도가 지배한다 | 7/28 진단: 저자 토큰을 빼면 자기 제목으로도 안 나온다. 그때 시리즈명 "Clear Print Puzzles" 검색에서는 우리 책이 #1·#2였다. **12/15 지금은 상위 6권 중 1권만 #5다.** 남의 «Large Print … for Seniors» 신간이 시리즈명 검색까지 앞질렀다 | ① 작가 토큰 실험과 시리즈명 순위를 14일 매일 기록한다(이번 ego fetch 방식, 무료). ② 사용자 결정 사항: 정당한 외부 유입을 한 번 넣고 BSR 이 생기는지 본다(본인 블로그 글 1편 링크 등. 리뷰 교환·구매 부탁은 금지) |
| **2** | **고른 선반이 신간이 오르는 선반이 아니다.** 일반 스도쿠·워드서치는 구작이 리뷰 수천 개로 막고 있다 | Puzzles & Games 신작 상위 60권 중 일반 스도쿠·워드서치 0권, 콘셉트물 15권(2-A). "large print sudoku for seniors" 최신순 24권이 모두 B0HV 다(새로 들어오는 사람도 적다 = 먹을 게 없는 선반 [추정]) | 신작 순위표(Puzzles & Games·Aging·Memory)를 14일 매일 저장하고, 일반 스도쿠·워드서치가 한 번이라도 들어오는지 센다 |
| **3** | **가격·가치 신호에서 진다.** 리뷰 0인데 경쟁작보다 비싸고 «분량»이 안 보인다 | 우리 $9.99~10.99(KRW 13,197~14,518). 같은 계열에서 팔리는 책은 [Spring WS 2400+ words](https://www.amazon.com/dp/B0GG6CJ91B) 약 $4.79, [Valentine LP WS](https://www.amazon.com/dp/B0CRCRX2MF) 약 $4.69, 5000 Words·2000 Words 식으로 분량을 제목에 박는다. 12/14 구매자 패널 15명도 "리뷰 0인데 비싸다"를 공통으로 지적했다 | ① 같은 선반 상위 20권의 가격·제목 속 숫자를 표로 만든다(이번 데이터로 무료). ② 사용자 결정 사항: 1권만 14일 동안 $6.99 로 내려 BSR 이 생기는지 본다(되돌릴 수 있음) |
- 표지는 4번째 가설로 남긴다. 12/14 시제품 검사에서 썸네일 문제는 상당 부분 풀렸다고 봤다.
- 세 가설 모두 «새 장르로 바꾸면 해결된다»는 결론으로 이어지지 않는다. 새 책도 1번 문제를 똑같이 겪는다.

## 7. 시제품 (출간·KDP 초안 없음, 로컬 PDF 만)
`ssalmeok/research/kdp9-proto/` — 글꼴은 OFL Andika(`D:/Temp/kdp8/fonts`, 저장소엔 넣지 않음). 문장·단어 목록은 Claude 가 썼으므로 KDP AI 표기는 텍스트 «예»가 사실대로다.

### 7-1. 봄 큰 글씨 워드서치 독일어판 (2위) — `de_spring_sample.pdf` 7쪽, `de_spring_contact.png`
- 구성: 표지 내지, 푸는 법, 퍼즐 4쪽(Erste Frühlingsboten · Ostern im Dorf · Im Gemüsegarten · Frühlingsspaziergang, 13×13~15×15, 칸 31~35pt, 단어 14개), 해답 1쪽.
- 정확성 장치: 단어마다 격자 안에서 **정확히 한 번만** 나오는지 검사한다(채움 글자가 우연히 같은 단어를 만들면 다시 생성).
- 1차 렌더에서 고친 것: ① 15칸 단어(SCHNEEGLÖCKCHEN)가 격자를 넘침 → 격자 크기를 최장 단어에 맞춤 ② 단어 목록이 쪽 밖으로 밀림 → 3열로 바꾸고 빌드 때 검사 ③ 채움 글자에 움라우트가 너무 많음(4.5%) → 실제 독일어 빈도에 가깝게 낮춤 ④ 긴 단어가 옆 열과 겹침 → 열 폭에 맞춰 글자 크기 자동 축소.
- 출간 전 남은 일: 독일어 원어민 검수(단어·안내문), 경쟁작 움라우트 처리 확인, 퍼즐 80~100개로 늘리기. 영어판(미국)은 같은 엔진에 영어 단어 목록만 넣으면 된다.

### 7-2. 큰 글씨 코지 살인 미스터리 (3위) — `mystery_sample.pdf` 9쪽, `mystery_contact.png`
- 구성: 표지 내지, 푸는 법, 사건 2개 × (이야기와 용의자 카드 → 워드서치 → 추리 격자), 해답 1쪽.
- 장치: 워드서치에서 단어를 다 찾고 **남은 글자를 차례로 읽으면 마지막 단서**가 나온다(예: FRANK WAS NOT IN THE GARDEN). 빌드 때 전수 검사로 두 가지를 확인한다.
  - 인쇄된 단서만으로는 답이 2~3개 남는다.
  - 마지막 단서를 더하면 답이 정확히 1개다.
  - 남는 칸 수가 문장 글자 수와 정확히 같고, 모든 단어가 한 번씩만 나온다.
- 1차 렌더에서 고친 것: 남은 글자 칸이 쪽 밖으로 밀림(빌드 검사 추가), 해답 문장이 오른쪽으로 넘침.
- 차별점 후보: 경쟁작(Kill Grid 등)은 «워드서치 + 이야기»가 많다. «워드서치가 마지막 단서를 숨긴다 + 추리 격자 + 큰 글씨 시니어»를 묶은 책은 이번 검색 1페이지에서 못 봤다(내지 미확인 — 같은 장치가 이미 있을 수 있다).

## 8. 코디·사용자 결정 항목 (게시 전, 12/28 관문)
1. **KDP 재개 자체**: 8/19 «추가 발행 0» 종결을 풀지. 9차도 «첫 판매 장치가 없으면 0원»이라는 8차 결론을 바꾸지 못했다.
2. 재개한다면 **새 책보다 6절 검증을 먼저 할지**. 14일 순위 기록은 무료·무인이고, 가격 $6.99 시험 1권은 사용자 조작이 필요하다.
3. 새 책을 낸다면 1~3위 중 무엇을, **1월 중순**(봄 시즌)에 맞출지. 2위를 고르면 독일어 원어민 검수 경로가 필요하다(없으면 미국 영어판만).
4. 독일어·일본어 새 시리즈명: 기존 "Clear Print Puzzles"를 독일어 책에 쓸지, 별도 시리즈로 할지.
5. 하드커버 추가(D): 기존 5권에 하드커버를 붙일지. 판형 재조판이 필요하고, 주 2권 한도에 형식별로 잡힌다(8차 4절).
6. 측정 한계: Movers & Shakers 는 비로그인으로 비어 왔다. 이탈리아는 파싱에 실패했다. BSR 은 한 번 잰 값이다.

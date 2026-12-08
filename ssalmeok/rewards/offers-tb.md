# TimeBucks·PrizeRebel·ySense 안드로이드 게임 오퍼 (12/9 00시 기준)

$1 ≈ 1,400원. PrizeRebel(ToroX)은 100pt = $1로 셈(추정). 9301 크롬에서 새 탭으로 목록·상세 API만 읽었고, 오퍼 클릭·설치·결제는 하지 않았다. 추적 URL은 `D:/Temp/ssalmeok-ops/tb-links.txt`(저장소 밖)에 있다.

## 태블릿에 붙일 1순위 2개

1. **Goblin Miner: Idle Merger** (TimeBucks·Prime): 최대 $1,420.98. 방치형 머지라 켜 두면 레벨이 오른다. 현실적인 목표는 L50(45일, $11.54)·L55($20.19)·L65($79.86)이다. 추적 링크 있음, 태블릿 로그인 없이 된다.
2. **Legendale: Island Adventure** (TimeBucks·Prime): 최대 $232.58. 레벨제 모험 머지. L9 1일 $1.01, L15 7일 $5.76, L25 20일 $20.16, 기한 없는 L30 $28.8·L40 $43.2·L50 $57.6. 과금 단계는 따로 있어서 빼도 된다. 추적 링크 있음.

차순위는 Sushi Parade($199.97)와 Crazy Aim($190.22)이다(TimeBucks·FalconLabs, 스테이지제라 무과금으로 깨기 좋음). 다만 아래 귀속 방식 때문에 태블릿에서 TimeBucks에 로그인하거나 사용자가 승인해야 한다.

## 귀속 방식 결론

| 오퍼월·공급사 | PC에서 링크 확보 | 태블릿 로그인 | 근거 |
|---|---|---|---|
| TimeBucks: **Prime(primeearn)** | **됨.** 목록 API의 `url`이 사용자 해시(`uh=`)가 박힌 완성 추적 링크(r.prmin.net)라 클릭하지 않고 읽었다 | **필요 없음** | TimeBucks 게임 모달 코드에 "App installs can't be tracked from a computer… show the QR to hand the game off to a phone. Prime: offer.url is already a finished tracking link, so nothing is started by encoding it"라고 적혀 있다. PC에서 Start를 누르면 같은 링크를 QR로 보여 준다. 즉 «PC에서 링크 → 폰에서 열기»가 공식 흐름이다 |
| TimeBucks: **FalconLabs** | 안 됨. 목록의 `url`은 `timebucks.com/redirects/falconlabs.php?g=…`라서 열 때 TimeBucks 로그인 쿠키가 필요하다. PC용 QR은 `GetFalconStartUrl`을 불러 클릭 기록을 만든 뒤 나오는데, 이건 클릭이라 하지 않았다 | **필요**(또는 PC에서 QR 발급 = 클릭 기록, 사용자 승인 필요) | 같은 모달 코드의 `gmFetchFalconQr` 주석에 "A click row may exist now"라고 되어 있다 |
| PrizeRebel: **ToroX** | 안 됨. 상세 API에는 링크가 없고, 시작 링크는 `GET /player/campaign/{id}/click`(클릭 기록)으로만 나온다 | **필요**(PrizeRebel 앱이나 웹에서 태블릿 로그인) | 오퍼월이 기기 판별(react-device-detect)과 verisoul 지문 수집을 한다. PC에서 받은 클릭을 태블릿에서 쓰면 불일치로 걸릴 위험이 있다 |
| ySense | 해당 없음 | — | Play 탭 안드로이드는 전략 게임 3개뿐(Game of Thrones $154.26, Doomsday $116.90, Lords Mobile $85.50, 모두 과금형). ySense의 TOROX 탭은 PC에서 iframe이 비어 목록이 안 나왔다 |

도움말에서 «같은 기기에서 클릭해야 함» 문구는 찾지 못했다. 대신 TimeBucks 코드 주석이 "컴퓨터에서는 설치 추적이 안 되니 QR로 폰에 넘긴다"고 밝힌다. Prime 링크를 태블릿 Chrome에서 열면 그 흐름과 같다.

## 테이스티 트레블

TimeBucks의 $280.71짜리 테이스티 트레블은 **iOS 전용**이다(platforms=["ios"]). 안드로이드 목록에는 없다. Screw Out 3D($28.45)와 Mystery Town도 iOS 전용이다. ToroX 안드로이드에 Screw Out 3D가 있지만 215pt(≈$2)에 불과하다.

## 후보 표

무과금 판정: 상=스테이지·레벨만으로 끝까지 노려 볼 만함, 중=마지막 몇 단계는 무과금으로 어려움, 하=사실상 과금·장기전.

| 게임 | 오퍼월 | 최대(≈원) | 마일스톤·기한 | 무과금? | 추적 링크 | 비고 |
|---|---|---|---|---|---|---|
| Goblin Miner: Idle Merger | TB·Prime | $1,420.98 ≈ 1,989,000 | L45까지 소액 / L50 $11.54·L55 $20.19(45일) / L65 $79.86·L70 $133(45일) / L75 $277·L80 $346(60일) / L85 $532 | 중 (방치형, L65 이상은 장기) | 확보 | **1순위** |
| Frogs Kitchen | TB·Prime | $1,424.06 ≈ 1,994,000 | Location 71까지 합계 ≈$9 / Loc78 $46.8 / Loc85 $93.6 / Loc92 $150 … Loc120 $374 (기한 표시 없음) | 중~하 (방치 타이쿤, 78 이후 급경사) | 확보 | 장기 방치용 |
| Legendale: Island Adventure | TB·Prime | $232.58 ≈ 326,000 | L9 1일 $1.01 / L15 7일 $5.76 / L25 20일 $20.16 / L30 $28.8 / L40 $43.2 / L50 $57.6 | 중 (에너지제 머지) | 확보 | **1순위** |
| Superheroes Idle RPG | TB·Prime | $264.20 ≈ 370,000 | 미션 #150 $24.79 / #250 $31 / #300 $36 / #340 $39 / 챕터10 $4.96 / 영웅 3명 Lv5 각 $35~41 | 중 (영웅 레벨은 뽑기 운) | 확보 | |
| Arrows – Puzzle Escape | TB·Prime | $179.57 ≈ 251,000 | L1000 $1.88 / L3389 $7.52 / L5309 $27.81 / L11000 $35.31 / L16000 $45 / L20000 $55.6 (기한 없음) | 상 (판이 짧은 퍼즐, 판 수가 많음) | 확보 | |
| Pixel Flow! | TB·Prime | $141.85 ≈ 199,000 | L1500 $5.64 / L2000 $11.28 / L2500 $16.9 / L3400 $28.2 / L5000 $50.7, 구매 단계 별도 | 상~중 | 확보 | |
| Drop Merge : Number Puzzle | TB·Prime | $71.68 ≈ 100,000 | 블록 1e $7.75 / 1o $19.37 / 1y $30.98, 구매 $1.55 별도 (기한 없음) | 상 | 확보 | |
| Merge Restaurant: Makeover | TB·Prime | $80.36 ≈ 112,000 | L13 10일 $1.52 / L18 15일 $5.32 / L20 20일 $11.39 / L30 30일 $18.98 / L40 45일 $34.17 | 중 | 확보 | ToroX에도 있음(11,805pt ≈ $118, 30일 안에 전 레벨), 링크 없음 |
| Idle Soap ASMR | TB·Prime | $36.63 ≈ 51,000 | 비누 #20 $4.26 / #30 $9.94 / #40 $18.46 | 상 | 확보 | ToroX 3,449pt와 비슷 |
| Car Out! 교통 체증 주차 | TB·Prime | $50.94 ≈ 71,000 | L4000 $10.7 / L5000 $14.27 / L10000 $17.83 | 상 (판 수 많음) | 확보 | |
| Sushi Parade | TB·FalconLabs | $199.97 ≈ 280,000 | 스테이지 24 $2.08 / 40 $6.53 / 70 $20.8 / 130 $73.45 / 250 $96.2 (TB 표시엔 기한 없음, ToroX판은 30일) | 상 | **미확보** (TB 로그인 필요) | ToroX판은 6,853pt ≈ $68 |
| Crazy Aim | TB·FalconLabs | $190.22 ≈ 266,000 | 스테이지 40 $6.53 / 70 $20.8 / 130 $62.4 / 200 $97.5 | 상 | 미확보 | ToroX 2,315pt |
| Rocket Hit | TB·FalconLabs | $205.48 ≈ 288,000 | 젬 누적 1만 $1.56 … 22만 $26 / 32만 $39 / 50만 $52 / 토너먼트 7회 5위 안 $36.4 | 중 | 미확보 | ToroX 10,305pt |
| Free My Cat | TB·FalconLabs | $157.30 ≈ 220,000 | 코인 7000 $14.56 / 2만 $39 / 5만 $97.5 | 중 | 미확보 | ToroX 5,412pt |
| Find the Teddy | TB·FalconLabs | $122.17 ≈ 171,000 | 스테이지 75 $11.05 / 105 $35.23 / 165 $70.2 | 상 | 미확보 | ToroX 4,187pt |
| Pengudoku (같은 구조: Knife King·Arrow Go!·Screw Scramble·Checkmate Chess·Color Block Escape·Draw Dots) | PR·ToroX | 9,348pt ≈ $93 ≈ 131,000 (각각) | 랭크 2~15 합 ≈ 790pt / 랭크 16 535 / 17 1,069 / 18 1,604 / 19 2,138 / 20 3,208. 30일 안 | 중 (16+ 연령) | 미확보 (클릭 API) | 7종이 같은 퍼블리셔 같은 표 |
| Sea Explorer | PR·ToroX | 10,067pt ≈ $100 ≈ 141,000 | 700m 107pt / 900m 535 / 1000m 1,337 / 2000m 8,019. 30일 | 중~하 | 미확보 | |
| Wild Fish | PR·ToroX | 17,995pt ≈ $180 ≈ 252,000 | 400m 86 / 700m 429 / 1200m 1,544 / 2000m 3,675 / 5000m 12,251 | 하 (끝 단계가 너무 큼) | 미확보 | |
| Magnet Miner / Wishing Well | PR·ToroX | 15,241pt ≈ $152 (각각) | 700m 127 / 900m 784 / 1000m 1,568 / 2000m(·1700m) 2,940 / 5000m(·3000m) 9,801. Magnet Miner 60일 | 하 | 미확보 | |
| Puffer Pals | PR·ToroX | 6,235pt ≈ $62 | 1일 안에 521판 809pt / 15000판 4,237 | 하 (1일 521판은 무리) | 미확보 | |

PrizeRebel·ToroX 중 Freecash에 없을 법한 상위 5개(무과금·기한·금액 기준): ① Merge Restaurant: Makeover(11,805pt) ② Pengudoku 계열 7종(각 9,348pt) ③ Sea Explorer(10,067pt) ④ Sushi Parade(6,853pt, TB가 3배) ⑤ Find The Teddy(4,187pt, TB가 3배). 이 가운데 ①④⑤는 TimeBucks에서 더 받거나 링크까지 확보돼 있다. Freecash 전체 목록과는 대조하지 않았고 HANDOFF의 13개만 봤다. 그래서 «Freecash에 없음»은 그 13개 기준이다.

## 제외

- 태블릿에 이미 설치: 기적의 검(TB $10.15), Mystery Town(TB iOS), XP Hero·Disney Solitaire·갓깨비·고양이 마법학교·Wood Block Jam·Woodoku·레전드 오브 슬라임은 목록에 없거나 제외했다.
- 전략·MMO(라이즈 오브 킹덤즈·Viking Rise·Whiteout·Lords Mobile·콜 오브 드래곤즈 49,391pt·퍼즐 앤 카오스 14,379pt·Hero Wars): 전투력·과금 단계라 뺐다.
- 소액(Tile Match·Word Search·Berry Factory·트럼프 왕국 등 $25 이하): 판 수에 비해 금액이 낮다.

## 태블릿 세션이 할 일

1. `tb-links.txt`에서 primeearn 줄의 Goblin Miner·Legendale 링크를 태블릿 Chrome으로 열어 Play 스토어 설치까지 진행한다. 설치 전에 같은 게임이 깔려 있으면 안 된다.
2. 설치하고 하루가 지나면 TimeBucks PC 게임 탭에서 해당 타일이 «In progress»(주황)로 바뀌었는지 확인한다. 바뀌었다면 귀속이 된 것이다.
3. FalconLabs·ToroX 오퍼는 태블릿에서 TimeBucks나 PrizeRebel에 로그인해야 한다(게이트: 사용자 확인).

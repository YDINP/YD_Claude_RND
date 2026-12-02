# 게임 카탈로그 — 신작 10종 (#3~#12)

> **구현 메모(2026-09-03, 웨이브 1 엔진 반영)**: 뮤테이션 type은 camelCase(`mystery`/`expandWild`/`upgrade`/`randomWild`). sheriff-sixgun은 확장 와일드가 행별 조건부 분포를 만들어 **monte-carlo**로 산출한다(해석식은 후속). ways 배수 단위는 총베팅/`ways.betDivisor`(기본 25). `upgrade`는 `{from,to,minCount,chance?}`. 검수는 2단계 — CI 게이트(games.test, 40만 스핀): |rtp−target| ≤ max(0.5pp, 3·SE); 정식 검수 리포트(run audit, MC 2천5백만 스핀): |rtp−target| ≤ 0.5pp 이고 ci95 반폭 ≤ 0.2pp.

작성일: 2026-09-03 · 작성자: game-design-director · 상태: 초안(엔진/렌더러/아트 착수 대기)
참조: `TELEGRAM_SLOT_HUB_PLAN.md` §3 §6 §8 · `docs/ART_DIRECTION.md` · `docs/SYMBOL_FX_PLAN.md` · `packages/slot-engine/README.md` · `games/_template/HOWTO.md`

## 0. 전제

| 항목 | 값 |
|---|---|
| 화폐 | 가상 코인 전용, 현금화 없음 (소셜 카지노) |
| RTP | 전 게임 기본 94.5% + 허브 잭팟 1.5% = 체감 96.0% |
| 권위 | 서버 권위. 클라이언트는 이미 받은 결과를 연출만 한다 |
| 아트 상속 | `ART_DIRECTION.md` §2 스타일 가이드를 상속하되, **팔레트 앵커와 무드는 게임별로 이탈 허용**. 심볼은 64px에서 실루엣이 구분되어야 하고 그림자는 굽지 않는다 |
| 프레임 | 버티컬 퍼스트. 릴 창 x 4–96%, y 14–86% (`prompts.json`이 SSOT) |
| 신규 게임 = 데이터 팩 | 코드는 엔진·렌더러에만. 게임은 `manifest.json` + `math.json` + `theme/` + `art/prompts.json` |

**메커닉은 "웨이브당 신규 엔진 프리미티브 2개"로 묶는다.** 게임마다 플레이어가 보는 메커닉은 전부 다르지만, 엔진이 새로 만드는 것은 웨이브당 2개뿐이고 나머지는 그 프리미티브의 파라미터 변형이다. 이것이 10종을 3주 안에 낼 수 있게 하는 유일한 장치다.

| 프리미티브 | 뜻 |
|---|---|
| **P1 `mutations`** | 정지 그리드를 평가 직전에 변형하는 순서 있는 파이프라인. 같은 RNG 스트림에서 재현 |
| **P2 `ways`** | 페이라인 없는 인접 카운트 곱 페이 모델 (243/1024, `bothWays`) |
| **P3 `cascade`** | 당첨 제거 → 리필 → 재평가 + 지속 배수 상태(사다리·오브·미터) |
| **P4 `cluster`** | 직교 인접 flood-fill 그룹 페이 + `pay-anywhere` 변형 |
| **P5 `respin`** | 잠금 셀 리스핀 상태 기계. 코인 값·잭팟 4단·워킹 와일드 공용 |
| **P6 `bonus`** | 서버 권위 인터랙티브 보너스 프레임워크 (`pick-me`, `wheel`) |

## 1. 카탈로그 한눈에

| # | id | 이름 (en / ko) | 스타일 | 그리드 | 페이 | 변동성 | 헤드라인 메커닉 | 프리미티브 | 웨이브 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | `royal-diamond-777` | Royal Diamond 777 / 로열 다이아몬드 777 | 클래식 | 5×3 | 10라인 | 중저 | 미스터리 심볼 일괄 공개 | P1 | 1 |
| 4 | `sheriff-sixgun` | Sheriff's Six-Gun / 보안관의 6연발 | 스타일라이즈드 3D | 5×3 | 20라인 | 중 | 확장 와일드 + 갬블 | P1 | 1 |
| 5 | `shiba-shrine` | Shiba Shrine / 시바 신사 | 큐트 애니멀 | 5×3 | 243 ways | 중 | 랜덤 와일드 드롭 | P2·P1 | 1 |
| 6 | `candy-cluster-pop` | Candy Cluster Pop / 캔디 클러스터 팝 | 캔디 글로스 | 6×5 | 클러스터 5+ | 중 | 클러스터 페이 + 텀블 배수 사다리 | P4·P3 | 2 |
| 7 | `olympus-nectar` | Olympus Nectar / 올림포스의 신주 | 스타일라이즈드 3D | 6×5 | 8+ 아무 위치 | 최고 | 텀블 + 누적 배수 오브 — **`volcano-forge`로 대체**(같은 형태 자리, 아래 #17) | P3·P4 | 2 |
| 8 | `magi-stella` | Magi Stella / 마기 스텔라 | 애니 셀셰이딩 | 5×4 | 1024 ways | 고 | 프리스핀 스티키 와일드 | P2·P1 | 2 |
| 9 | `kraken-cove` | Kraken Treasure Cave / 크라켄 보물 동굴 (**live**) | 카툰 3D 해양 | 5×3 | 20라인 | 고 | 코인 리스핀 + 촉수 감기(세로줄 ×2) + 보물 4단 | P5 | 3 |
| 10 | `hanbok-night-market` | Hanbok Night Market / 한복 야시장 | 민화 하이브리드 | 5×3 | 25라인 | 중고 | 말판 보너스(윷판 + 갈림길 지름길) — **live(2026-11-26)** | 말판(한 응답 보너스) | 3 |
| 11 | `idol-stage-live` | Idol Stage Live / 아이돌 스테이지 라이브 | 애니 아이돌 | 5×4 | 1024 ways (왼→오) | 고 | **live**: 무대 룰렛(3겹 고리) + 응원봉 불빛 2배 칸 — 원안 픽미·미터에서 바뀜, 아래 #11 출시판 메모 | P2·P6 | 3 |
| 12 | `mecha-nova` | Mecha Nova / 메카 노바 | 하드서피스 3D | 5×4 | 243 ways | 고 | 워킹 와일드 리스핀 + 바이 피처 | P5·P1 | 3 |
| 16 | `astral-clocktower` | Astral Clocktower / 별의 시계탑 | 스테인드글라스 + 황동 | **4×5** | 625 ways | 고 | 확장 와일드 빛기둥 + 층 승급 | (신규 0) | 2.5 |
| 17 | `volcano-forge` | Volcano Forge / 화산 대장간 (**live**) | 대장간 캐주얼 3D | 6×5 | 위치 무관 8+ | 고 | 낙하 연쇄 + 판 밖 화로 배율 줄(불씨·화로 가득 ×2) + 꺼지지 않는 화로 프리스핀 — 아래 #17 출시판 메모 | 위치 무관 지불·화로 줄(신규) | 신작 |
| 18 | `greenhouse-garden` | Growing Greenhouse / 자라는 온실 정원 | 유리 온실 스티커 보태니컬 | **자라는 판 4×4→8×8** (물리 8×8) | 클러스터 5+ | 고 | **live(2026-11-28)**: 판 성장 + 자라는 씨앗 배율 + 정원 프리스핀(판·씨앗 이월) | 신규 `growBoard` | 신작 |
| 19 | `aurora-ice-palace` | Aurora Ice Palace / 오로라 얼음 궁전 (**live**) | 서리 도자기·눈 인형 3D | **마름모 3·4·5·4·3** (19칸) | 가운데부터 720 ways | 고 | 얼려 두기 프리스핀(가장 큰 당첨 그림이 얼어 번짐 → 얼린 칸 수 보너스) + 오로라 배수 ×1/×2/×3/×5 | 새 격자(`reelHeights`)·`center` ways·`frostRespin` | 신작(5×3 아닌 판) |
| 20 | `marble-arcade` | Marble Arcade / 구슬 오락실 (**live**) | 레트로 오락실 장난감 3D | **릴 없음 — 핀 10줄 삼각 판**, 바닥 칸 11개 | 칸 값 × 구슬 배수(총 베팅 배수) | 고 | 판마다 먼저 켜지는 황금 핀(닿을 때마다 그 구슬 ×2) + 구슬 폭포(구슬 5개씩 6판, 켜진 핀이 끝까지 남음) | 신규 `pegBoard`(경로 비트 → 칸, 렌더러 핀 판 코어) | 신작(릴 없는 첫 판) |
| 21 | `poker-tea-house` | Poker Tea House / 포커 카드 찻집 (**live**) | 비 오는 밤 찻집 미니어처 3D | **5×5 카드 25장**(53장 덱 비복원) | 가로·세로·대각 12줄 포커 족보 | 고 | 얇아지는 덱 프리 딜(딜마다 낮은 숫자 4장이 빠짐, 딜 배수 ×1→×7) | `cardDeal`·`cardLines`·렌더러 딜(뒤집기) 공개 모드 | 신작(릴 없는 판) |

보류 컨셉(v2 후보): 북유럽 신화, 사이버펑크 야경, 이집트. 10종이 이미 스타일 패밀리 6개를 덮으므로 중복을 피해 뺐다.

---

## 2. 게임 명세

### #3 `royal-diamond-777` — Royal Diamond 777 / 로열 다이아몬드 777
> 물음표 타일이 한꺼번에 같은 심볼로 뒤집히는, 브라스 라운지의 정통 후속작.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×3 / 10 페이라인 · 변동성 중저 · 적중률 실측 약 35.0%(5릴 권장 상단) |
| RTP 94.5 구성 | 라인 76.9 + 스캐터 2.7 + 프리스핀 14.9 (미스터리는 라인 안에서 작동해 따로 떼지 않는다) · 해석 RTP 94.4697% |
| RTP 산출 | **analytic** — 공개 심볼로 조건부화하면 릴 독립이 복원된다 |
| 공수 (엔진/렌더/허브/아트) | 6 / 4 / 2 / 10 h |

**컨셉·아트** — 스타일: 클래식 글로시 3D 토이 렌더(`classic-777` 조형 언어 직계). 팔레트(구현): 블랙 벨벳 `#0d0c14`, 플래티넘 `#d7dbe0`, 다이아 시안 `#8fe3f2`, 벨벳 레드 `#8f1f2e`. 프레임·배경의 실제 모습은 `games/royal-diamond-777/README.md`가 정본이다(2026-11-26 검수 갱신).
심볼(10): `wild` `mystery` `scatter` `seven` `diamond` `bar3` `bar2` `bar1` `bell` `cherry`

**메커닉** — 트리거: 릴 스트립 47/46/49/51/54칸에 릴당 `mystery` 2~3칸, `P(화면에 1개 이상) ≈ 0.51`(구현값). 스트립은 첫 화면용으로 원형 회전돼 있다(골든 갱신 기록은 `GOLDEN_BASELINE.md` §3). 상태: `STOP → MYSTERY_SCAN → REVEAL(가중 1회 추첨, 화면 전 미스터리 칸을 같은 심볼로) → EVALUATE`, 캐리 상태 없음. 수학: `revealWeights`만이 손잡이다. 고배당 가중을 올리면 분산이 오르고 RTP도 같이 오른다. 엣지: 공개 풀에서 `wild`·`scatter` 제외(공개 후 스캐터 트리거 금지) · 칸마다 따로 뽑지 않고 **스핀당 1회 추첨**(따로 뽑으면 상관이 사라져 해석식이 깨진다) · `revealWeights` 심볼은 전부 페이테이블에 존재. `RoundState`: 추가 없음. 공개 좌표는 `SpinResult.features.mysteryReveal`.

**UX** — 화면: 물음표 타일 그대로 착지 후 전 타일이 동시에 크로스페이드로 리빌(기존 심볼 슬롯 재사용, 신규 레이어 불필요). 배너: `MYSTERY REVEAL` 소형 팝 + 카드 뒤집기 SFX + medium haptic, 이후 기존 승리 FX로 이어짐. 배경: 전환 없음, 리빌 순간 골드 광선 플래시 300ms만.

```json
"mutations": [
  { "type": "mystery", "symbol": "mystery", "scope": "grid",
    "weights": { "seven": 4, "diamond": 6, "bar3": 8, "bell": 14, "cherry": 26 } }
]
```
아트: 심볼 10 + 시트 3 + frame + bg + bg-freespins + thumb = 17장.

---

### #4 `sheriff-sixgun` — Sheriff's Six-Gun / 보안관의 6연발
> 보안관 배지가 릴을 통째로 덮고, 딴 돈은 동전 한 번 던지기에 두 배가 되거나 사라진다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×3 / 20 페이라인 · 변동성 중 · 적중률 목표 30% |
| RTP 94.5 구성 | 라인 68.0 + 확장 와일드 18.5 + 스캐터·프리스핀 8.0 (갬블은 EV 중립, 기여 0) |
| RTP 산출 | **analytic** — 확장 여부가 그 릴 창에만 의존해 릴 독립이 유지된다 |
| 공수 | 8 / 6 / 5 / 10 h |

**컨셉·아트** — 스타일: 스타일라이즈드 3D 웨스턴(먼지 낀 무광 금속 + 가죽). 팔레트: 사막 황토 `#c9884a`, 세이지 `#7e9a72`, 선셋 오렌지 `#e2683a`, 밤하늘 `#1b2437`. 프레임: 목재 살룬 간판 + 철제 리벳, 상단 마퀴에 밧줄 레터링, 하단에 편자 몰딩.
심볼(10): `wild` `scatter` `sheriff` `bandit` `revolver` `dynamite` `horseshoe` `whiskey` `cactus` `boot`

**메커닉** — 트리거: 릴 1·2·3(0부터, 화면상 2·3·4번 릴) 창에 `wild` 1개 이상이면 그 릴 전체 확장(릴당 `q ≈ 0.12`, 스핀당 확장 `≈ 0.30`). 갬블은 베팅 이상 당첨(`totalWin ≥ totalBet`)일 때만 제안(베팅 미만 당첨은 손실 판이라 권하지 않는다, 2026-11-27). 상태: `STOP → EXPAND_SCAN(reel∈{1,2,3}) → EVALUATE → (win≥bet) GAMBLE_OFFER → GAMBLE_FLIP(×2 | 0) →(≤5회) COLLECT`. 수학: 갬블은 `p=0.5, payout=2×`로 기대값 중립이라 RTP를 바꾸지 않고 분산만 키운다. 엣지: `gambleSteps ≤ 5` **그리고** `win × 2^steps ≤ maxWinCap`, 먼저 걸리는 쪽에서 강제 수령 · 갬블 결과는 서버가 결정하고 라운드 레코드에 기록, 재전송은 멱등키로 방어 · 확장은 스캐터 칸을 덮지 않는다(덮으면 프리스핀 RTP가 흔들린다). `RoundState`: `gamble?: { pendingWin: number; steps: number; maxSteps: number }`.

**UX** — 화면(구현): 와일드 착지 시 그 릴이 황금 기둥으로 차오르며 튕긴다(별도 배너 없음). 당첨 후 동전 던지기 시트 — 앞면/뒷면 고르기, 성공 50%·×2·최대 5단, 제안은 다음 스핀이나 만료 때 자동 회수. 프리스핀을 여는 스핀에는 두 배 도전을 열지 않는다(2026-11-26). 갬블 승리 시 배당 재롤업. 배경: 갬블 모달 동안 딤 α0.6, 상시 배경 교체 없음.

```json
"mutations": [
  { "type": "expandWild", "symbol": "wild", "reels": [1, 2, 3], "minCount": 1, "coverScatter": false }
],
"gamble": { "type": "coin-flip", "chance": 0.5, "payout": 2, "maxSteps": 5 }
```
아트: 심볼 10 + frame + bg + bg-freespins + thumb + 승리 시트 3장(wild·sheriff·scatter). 더블업 동전 그림은 허브가 팩의 wild·scatter 심볼을 그대로 쓴다.

---

### #5 `shiba-shrine` — Shiba Shrine / 시바 신사
> 신사 마당 위로 시바 발자국 도장이 쾅 찍혀 와일드가 되는, 페이라인 없는 243길 축제.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×3 / 243 ways(배수 기준 = **웨이당 베팅액** = 총 베팅액 / 25) · 변동성 중 · 적중률 실측 35.4% |
| RTP 94.5 구성 | ways 59.8 + 스캐터 5.8 + 프리스핀 29.3 (와일드 드롭은 ways 안에서 작동) · 정식 감사 94.881%(25M) |
| RTP 산출 | **monte-carlo**, 필요 스핀 수는 팩별 산출(`manifest.auditSpins`, §4 개정 2026-09-03) — 드롭의 배치 배타성이 릴 간 상관을 만든다 |
| 공수 | 12 / 6 / 2 / 11 h |

**컨셉·아트** — 스타일: 큐트 애니멀 치비 토이 렌더(둥근 실루엣, 굵은 외곽, 무광 도자기 질감). 팔레트: 사쿠라 핑크 `#f6c0cf`, 토리이 주홍 `#e05a3c`, 민트 `#8fd6c0`, 밤 남색 `#243252`. 프레임: 붉은 토리이 기둥 두 개 + 시메나와 새끼줄, 상단에 등롱 두 개.
심볼(10): `wild` `scatter` `shiba` `panda` `capy` `tanuki` `cat` `koi` `dango` `charm`

**메커닉** — 트리거: 매 스핀 `chance = 0.20`으로 와일드 낙하, 개수 가중 `{1:60, 2:30, 3:10}` → 스핀당 기대 추가 와일드 0.30. 대상은 릴 1~3. 상태: `STOP → DROP_ROLL(p) → DROP_PLACE(후보칸 균등, 기존 wild/scatter 칸 제외) → WAYS_EVAL`. 수학: `chance`와 `countWeights`가 드롭 몫을 거의 선형으로 지배한다. 엣지: 후보칸이 요구 개수보다 적으면 가능한 만큼만(예외 아님) · 드롭은 스캐터를 덮지 않는다 · ways에서 와일드는 릴 카운트에 합산되므로 드롭 1개가 최대 3⁴배 경로를 만든다 → `maxWinCap` 필수. `RoundState`: 추가 없음, 좌표는 `features.wildDrops`.

**UX** — 화면(구현): 정지 뒤 발자국 인장이 위에서 떨어져 칸을 와일드로 바꾼다(약 0.5초), 확정 후 당첨 FX. 심볼 이름은 «발자국 와일드»·«신사 방울». 처음 기획한 마스코트 스윕 시트와 `SHRINE BLESSING` 배너는 구현되지 않았다 — 공용 렌더러 부품(마스코트 스윕 레이어)과 팩 아트가 함께 필요해 백로그로 남긴다.

```json
"payModel": { "type": "ways", "ways": 243, "adjacentFrom": 0, "bothWays": false },
"mutations": [
  { "type": "randomWild-drop", "chance": 0.2, "countWeights": { "1": 60, "2": 30, "3": 10 },
    "reels": [1, 2, 3], "coverScatter": false }
]
```
아트: 심볼 10 + frame + bg + bg-freespins + thumb + 승리 시트. (마스코트 스윕 시트는 미발주 — 위 UX 참고.)

---

### #6 `candy-cluster-pop` — Candy Cluster Pop / 캔디 클러스터 팝
> 사탕 다섯 개가 붙기만 하면 터지고, 터질 때마다 배수가 올라간다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 6×5 / 클러스터 5+ (직교 인접, 배수 기준 = 총 베팅액) · 변동성 중(2026-11-26 검수 수정) |
| RTP 94.5 구성 | 기본 게임(클러스터·텀블 + 스캐터) 86.0 + 주문 카드 라운드 8.5. 평균 연쇄 1.38(검수 수정 후 실측, 이전 1.19), 라운드 평균 13.2스핀. 1.6은 엔진 리필 규칙 없이는 적중률 게이트(≤60%)와 충돌한다 |
| RTP 산출 | **monte-carlo**, 필요 스핀 수는 팩별 산출(`manifest.auditSpins`, §4 개정 2026-09-03) — 연쇄가 그리드 전체 상태에 의존해 닫힌 식이 없다 |
| 공수 | 20 / 14 / 3 / 11 h |

**컨셉·아트** — 스타일: 캔디 글로스(반투명 젤리 + 설탕 결정 표면). 팔레트: 하늘 `#8fd8f2`, 딸기 `#ff7aa8`, 라임 `#a8e05f`, 크림 `#fff1d6`. 프레임: 크림 프로스팅 테두리 + 웨이퍼 기둥, 마퀴에 짜낸 생크림 레터링.
심볼(10): `wild` `scatter` `heart` `star` `bean` `drop_red` `drop_blue` `drop_green` `drop_purple` `drop_yellow`

**메커닉** — 트리거: 직교 flood-fill 그룹 크기 ≥ 5. 상태: `DROP → FLOOD_FILL(≥5?) → PAY → REMOVE → REFILL(스트립 pull) → LADDER++ → FLOOD_FILL → …(그룹 없음) END`. 수학: 손잡이는 심볼 밀도, `minCluster`, 배수 사다리 `[1,2,3,5,8]`(검수 수정: ×12·×20은 130만 스핀에 1회라 그리지 않는다). 엣지: 한 셀은 정확히 한 그룹에만 속한다(방문 마킹 필수, 중복 지급 금지) · `maxCascades = 12` 하드 캡 · 리필은 릴별 순환 포인터로 스트립 고갈 방지 · 사다리는 유한 배열이고 마지막 값에서 고정, 매 스핀(주문 카드 라운드 포함) 시작 시 리셋. 스핀 간 이월은 주문 카드가 맡는다(`RoundState.carry.orders`).

**UX** — 화면: 클러스터 공통 외곽선 하이라이트, HUD 바로 아래 슬림 배수 미터(높이 8~10%) 상시 노출. 배너: 텀블마다 팝 SFX + 파열 파티클, 배수 상승 시 숫자 펀치 스케일 + light haptic, 3연쇄 이상에서 `CHAIN!` 텍스트 스택. 배경: 전환 없음, 미터는 다음 스핀 시작 시 ×1로 축소 리셋.

```json
"payModel": { "type": "cluster", "minCluster": 5, "adjacency": "orthogonal", "wildJoins": true },
"cascade": { "enabled": true, "maxCascades": 20, "refill": "strip-pull",
             "resetOn": "spin", "multiplierLadder": [1, 2, 3, 5] },
"paytable": { "drop_red": { "5": 1, "8": 5, "12": 25, "20": 200 } }
```
아트: 심볼 10 + frame(6×5 전용 와이드 창) + bg + bg-freespins + thumb + 파열 파티클 시트 = 15장.

---

### #7 `olympus-nectar` — Olympus Nectar / 올림포스의 신주
> 같은 심볼 여덟 개면 어디에 있든 터지고, 하늘에서 떨어진 배수 오브가 전부 합쳐진다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 6×5 / `pay-anywhere` 8개 이상 · 변동성 최고 · 적중률 목표 22% |
| RTP 94.5 구성 | pay-anywhere 62.0 + 배수 오브 22.5 + 프리스핀 10.0 |
| RTP 산출 | **monte-carlo**, 필요 스핀 수는 팩별 산출(`manifest.auditSpins`, §4 개정 2026-09-03) — 오브 100× 꼬리 때문에 SE가 다른 게임보다 크다 |
| 공수 | 14 / 12 / 3 / 12 h |

**컨셉·아트** — 스타일: 스타일라이즈드 3D 대리석·금, 극적인 상단 백라이트. 팔레트: 하늘 `#3a5aa8`, 번개 옐로 `#ffe07a`, 대리석 `#eae3d6`, 올리브 `#6f8f4a`. 프레임: 대리석 기둥 두 개 + 올리브 화관 마퀴, 하단은 구름 받침.
심볼(11): `wild` `scatter` `zeus` `crown` `hourglass` `ring` `chalice` `gem_red` `gem_blue` `gem_green` `gem_purple`

**메커닉** — 트리거: 한 심볼이 그리드 어디든 8개 이상. 오브는 셀당 `chance = 0.05`, 값 가중 `{2:50, 3:30, 5:15, 10:5, 100:1}`. 상태: `DROP → COUNT_ANY(≥8?) → PAY → REMOVE(해당 심볼 전부) → REFILL → COUNT_ANY → …(없음) ORB_COLLECT(Σorb × 누적 승리) → END`. 프리스핀에서는 오브 합이 `persistMultiplier`에 누적되어 스핀 간 유지된다. 수학: 오브 몫은 `chance × E[value] × P(승리 스핀)`로 1차 근사한 뒤 몬테카를로로 보정한다. 엣지: 오브는 자체 지급이 없고 승리가 있을 때만 회수, 승리 0인 연쇄에서는 소멸 · `combine: "sum"` 고정(곱하면 꼬리가 발산), 합 상한 `orbCap = 500` · 프리스핀 누적 배수는 종료 시 반드시 1로 리셋 · `maxCascades = 20`. `RoundState`: `cascade`, `persistMultiplier?: number`, `orbSum?: number`.

**UX** — 화면: 배수 오브가 상단에서 낙하해 릴 좌측 여백(폭 10%)에 세로 스택, 개수 초과 시 `+N` 축약 뱃지. 배너: 오브 낙하마다 쨍 SFX + light haptic, 최종 적용 시 `+×N 적용` 골드 텍스트 후 기존 롤업 규칙으로 카운트업. 배경: 전환 없음, 오브 5개 초과 시 앰비언트 톤만 미세하게 밝아진다.

```json
"payModel": { "type": "pay-anywhere", "minCount": 8 },
"cascade": { "enabled": true, "maxCascades": 20, "resetOn": "spin",
  "multiplierSpots": { "chance": 0.05, "valueWeights": { "2": 50, "3": 30, "5": 15, "10": 5, "100": 1 },
                       "combine": "sum", "cap": 500, "persistIn": "freespins" } }
```
아트: 심볼 11 + frame + bg + bg-freespins + thumb + 오브 3종 + 낙하 파티클 = 18장.

---

### #8 `magi-stella` — Magi Stella / 마기 스텔라
> 변신한 순간 화면에 박힌 별 와일드는 프리스핀이 끝날 때까지 사라지지 않는다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×4 / 1024 ways · 변동성 고 · 프리스핀 진입 `p ≈ 0.008` |
| RTP 94.5 구성 | base ways 76.0 + 프리스핀(스티키) 18.5 |
| RTP 산출 | **monte-carlo** 10M 진입 기준, SE ≈ 0.06%p — 프리스핀 내부 상태가 스핀 간 이월된다 |
| 공수 | 10 / 8 / 3 / 12 h |

**컨셉·아트** — 스타일: 애니 셀셰이딩 2D 일러스트 + 소프트 블룸(허브에서 유일하게 3D 토이 렌더를 벗어나는 패밀리, 서브컬처 라인의 기준점). 팔레트: 라벤더 `#b38bd9`, 사쿠라 `#ffb3d1`, 젬 시안 `#4fc3d9`, 밤 보라 `#241a3a`. 프레임: 회전하는 마법진 링 + 리본 매듭, 마퀴에 별 브로치.
심볼(11): `wild` `scatter` `stella` `luna` `noir` `familiar` `heart_gem` `moon_gem` `star_gem` `clover_gem` `ribbon`

**메커닉** — 트리거: 스캐터 3+ → 프리스핀 12회. 프리스핀 중 등장한 와일드는 잔여 스핀 동안 고정, 리트리거 스캐터 2+ → +5회. 상태: `BASE →(sc≥3) FS_ENTER(12) → FS_SPIN → STICKY_ADD(신규 wild 좌표 병합) → WAYS_EVAL →(left>0) FS_SPIN | (sc≥2) FS_ADD(+5) →(left=0) FS_END(sticky 비움)`. 수학: 스티키가 프리스핀 후반 기대값을 초선형으로 밀어 올리므로 `count × p < 1`만으로는 부족하고 `maxStickyCells`가 실질 상한이다. 엣지: `maxStickyCells = 12`(20칸 중), 포화 시 신규 와일드 무시 · 스티키 셀은 스트립을 돌리지 않으므로 ways 카운트에 항상 포함 · 스캐터는 스티키 셀을 덮어쓸 수 없다 → 스티키가 늘수록 리트리거 확률이 단조 감소해 발산이 자동 억제된다 · 종료 시 `stickyCells` null 강제. `RoundState`: `stickyCells?: [number, number][]`, `maxStickyCells?: number`.

**UX** — 화면: 프리스핀 진입 시 상단에 `남은 스핀 N` 상시 카운터, 스티키 와일드는 고정 칸에 별 프레임 오버레이가 계속 붙는다. 배너: `FREE SPIN GET!` 풀폭 배너 + 강한 haptic, 신규 고정마다 `LOCK` 스탬프 + SFX, 종료 시 총 획득 요약. 배경: 진입 시 크로스페이드 0.6~0.8초, 종료 시 역전환.

```json
"payModel": { "type": "ways", "ways": 1024, "adjacentFrom": 0 },
"scatter": { "symbol": "scatter", "pays": { "3": 2, "4": 8, "5": 40 },
             "freeSpins": { "trigger": 3, "count": 12, "multiplier": 1, "retrigger": true, "retriggerCount": 5 } },
"mutations": [ { "type": "sticky-wild", "symbol": "wild", "phase": "freespins", "maxCells": 12 } ]
```
아트: 심볼 11 + frame + bg + bg-freespins + thumb + 스티키 별 프레임 + 변신 컷인 1장 = 17장.

---

### #9 `kraken-cove` — Kraken Treasure Cave / 크라켄 보물 동굴 (**live**, 2026-11-26)
> 금화 6개가 뜨면 코인 리스핀. 세로 한 줄을 금화로 채우면 크라켄 촉수가 감아 숫자 코인이 2배, 15칸을 다 채우면 최고 보물.

정본: 기획서 `docs/PLAN_kraken-cove.md`(구현 계약 C-1~C-7), 팩 `games/kraken-cove/README.md`. 아래는 출시본 기준 요약이다(초안의 «크라켄 만»·인어·럼주·앵무새·«그랜드» 명칭은 버렸다).

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×3 / 20 라인(선은 그리지 않고 칸 강조) · 스캐터 없음, 코인 6개가 트리거 · 변동성 고 |
| RTP 94.5 구성 | 라인 65.98 + 코인 리스핀 28.77(숫자 12.43 · 촉수 보너스 5.10 · 보물 7.10 · 최고 4.14) — 정식 감사 **94.499%** ±0.172 (9천만 스핀, 4샤드, 13/13) |
| 진입·피처 | 진입 1/178.7, 피처 평균 51.4× (σ 96.2×, 최대 1,343×), 평균 리스핀 7.25, 15칸 0.74%, 진입 감기 26.4% / 도중 감기 56.2% |
| RTP 산출 | **monte-carlo**(`manifest.auditSpins` 9천만, σ̂ 8.33 → n* 80.6M) |
| 상한 | 라운드 지급 2,000×(`round.maxWinCap`), 감사 도달 0 |

**심볼(10, 빈칸 없음)**: `wild`(크라켄, 릴 2·3·4, 코인 대체 안 함) `coin` `crown` `compass` `seahorse` `pufferfish` `crab` `jellyfish` `starfish` `shell`.
**보물(이 게임 안의 상금, 허브 잭팟과 별개)**: 작은 ×20 · 중간 ×50 · 큰 ×200(코인 얼굴로 등장, 라운드당 단계별 1회) · 최고 ×1000(15칸 채움).

**메커닉** — 코인 금액(총 베팅 ×1·×2·×3·×5·×10 또는 보물)은 서버가 정한다. 코인 ≥ 6 → 코인 고정, 리스핀 3회, 새 코인이 붙으면 3회로 리셋, 0회 또는 15칸이면 정산.
세로줄 3칸이 코인으로 차면 촉수 감기(그 줄 숫자 코인 ×2, 줄마다 1회, 보물은 그대로). 종료 척도 M = 3×빈칸 + 남은 리스핀이라 리스핀은 구조상 최대 30회, 하드캡 40은 안전망.
리스핀 전체를 **트리거 스핀 응답 하나**에서 푼다(`features: coinBoard → coinRespin`, `respinWin`) — `game_states`·DB 마이그레이션 없음, 멱등 재전송·시드 공개 그대로. 새로고침 뒤 연출은 허브 `localStorage` 이어 보기(10분).

**UX** — 보물 띠(40px, 단계 점등, 최고 보물 지급 때 그 칸이 넓어지며 «+금액», 옆 칸은 금액만) + 리스핀 HUD(자리를 차지하지 않고 캔버스 위쪽에 뜨는 알약: 남은 횟수 점·«마지막!»·«판 채우기까지 N칸»·«판 가득!»), 코인 얼굴에 금액, 고정 링, 촉수 감기 ×2 뱃지 + 감기 뒤 두 배 코인 툭. 15칸이면 정산 전 0.7s 쉼. 정산 뒤 빅윈 오버레이는 롤업에 맞춰 큰 당첨 소리(복귀 뒤 라인 당첨은 작은 소리). 전환 클립 동안 스핀 버튼은 «기다림», 진입 클립 중 누른 STOP은 클립 뒤 압축. 컨트롤 위 WinStrip은 리스핀 중 «판 위 코인 N»(리스핀마다 오름) → 정산 때 코인이 하나씩 «모은 코인»으로. 복귀 뒤에는 종료 판을 다음 스핀까지 그대로 둔다(트리거 판의 라인 당첨이 있으면 그 판으로 돌아가 칸 강조). 진입·복귀 전환 클립 2편(금화 폭포 / 촉수가 금화를 쓸어 걷음), 동굴 배경, 사운드 프리셋 `deepsea`, 도움말 «코인 리스핀» 탭 6단계.

아트: 심볼 10 + frame + bg 2 + 소품 5(coin-small·medium·large, treasure-top, tentacle) + 승리 시트 3 + thumb = 22장, 클립 2편($2.79).

---

### #10 `hanbok-night-market` — Hanbok Night Market / 한복 야시장
> 청사초롱 세 개가 켜지면 야시장 한복판 윷판이 펼쳐진다. 윷을 던져 말을 옮기고, 갈림길에 딱 멈추면 지름길로 꺾어 결승 등불탑의 큰 상을 노린다.

> **개정(2026-11-26)**: 사용자 지시로 보너스를 **휠 → 말판**으로 바꿨다. 기본 게임 심볼 승급 뮤테이션은 뺐다. 실행 계획·수치·계약의 정본은 `docs/PLAN_hanbok-night-market.md`다. 아래는 요약이다.
> 이전 판(휠 + 승급)은 git 기록에 남아 있다. WAVE2 §9-2의 «트레일 보드 → #15»는 이 게임이 먼저 가져간다 — #15 컨셉은 다른 피처로 다시 정해야 한다.
> **출시(2026-11-26, `status: live`)**: 정식 감사 30M·4샤드 94.53%(±0.17%p, 게이트 13/13), 말판 1/175.6스핀·평균 38.5배·최대 200배. 통합 QA(기획서 §12 확인표 1회씩, 390/430, 체험판 포함)는 `docs/QA_LOG.md`와 `games/hanbok-night-market/CHECKLIST.md`. 플레이어 QA 뒤 2차: 꼬리표가 제 칸을 가리키는 말풍선 꼬리·결승 마무리 1.2s·«지름길!»은 외침 줄로. 3차: 최소 지급 판 요약 등식 수정(«식 = 바구니×배수, 아랫줄에서 최소 5배로»), 결승 탑 «+30» 딱지, 골든 해시에 이 팩 추가.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×3 / 25 페이라인 · 변동성 중고 · 말판 진입 `p ≈ 0.0057` (약 175스핀당 1회) |
| RTP 94.5 구성 | 라인 71.4 + 스캐터 지급 1.1 + 말판 21.9 (정확값 94.51%, 감사 MC 94.53%) |
| RTP 산출 | **monte-carlo**(정식 감사) + 말판 기대값은 엔진 정확 DP(`boardExpectation`)로 튜닝·교차 검증 |
| 공수 | 계획서 §14 (코어·연출·아트·사운드 각 1명, 약 5일) |

**컨셉·아트** — 스타일: 민화(民畵) 텍스처 + 부드러운 3D 하이브리드. 한지 결·먹선·오방색 평면 채색 위에 얕은 입체 조명과 야시장 등불 빛. 팔레트: 적 `#d8433c`, 청 `#2f6fb0`, 황 `#e8c34a`, 백 `#f2ece0`, 흑 `#1c1a18` + 등불 `#ffb765`. 프레임: 처마 기와 마퀴 + 청사초롱 두 개, 사이드는 얇은 단청 기둥(정사각 1024, 가로형 창). 한복 차림 상인·손님은 원작 없는 새 캐릭터.
심볼(11): `wild`(호랑이 탈) `bonus`(청사초롱, 릴 1·3·5에만, 스캐터 겸 트리거) `lantern_girl` `scholar` `granny` `norigae` `flower_shoes` `lucky_pouch` `hotteok` `tteokbokki` `dalgona`

**메커닉** — 트리거: `bonus` 3개(릴 1·3·5 각 1개) → 총 베팅 ×2 + 말판 보너스. 말판: 윷판 29칸(바깥 길 20 + 대각선 안쪽 길), 윷가락 4개(도 1·개 2·걸 3·윷 4·모 5, 윷·모는 한 번 더). 칸: 코인(바구니에 담김) / 배수(마지막에 바구니 전체에 곱함) / 앞으로 N칸 / 한 번 더 / 함정(등불 하나 꺼짐, 3번이면 끝) / 결승(큰 상). **재미 장치: 첫째·둘째 모퉁이나 한가운데(방)에 딱 멈추면 다음 던지기부터 지름길.** 시작 기회 5번, 던지기 하드캡 12번, 지급 = max(5, 바구니 × 배수), 구조상 최대 200배, 한 판 상한 `round.maxWinCap` 1,000배. 엣지: 말판 전체를 트리거 스핀 응답 하나에서 서버가 정한다(화면 탭은 연출) · 말판 안 리트리거 없음 · 단조 감소 척도 = 결승까지 남은 걸음(길은 전부 비순환, 이동은 앞으로만) + `maxThrows − 던진 수` · 스핀 간 상태(`RoundCarry`·`game_states`) 무변경. RNG: 릴 5회 → 윷 k회(던질 때마다 1회) → 잭팟 1회.

**UX** — 화면: 별도 말판 전체 화면(HUD: 기회·등불·배수·바구니·«지금 끝나면 N배», 던지기 전 도~모 도착 칸 미리보기 꼬리표, 윷 던지기 버튼·자동·빨리 감기). 진입 전환은 오방색 비단이 휘감겨 덮고, 복귀는 윷가락 착지로 비단이 갈라진다. 배경음은 굿거리 느낌 12/8 + 해금·장구·꽹과리(`hanbok` 프리셋).

```json
"scatter": { "symbol": "bonus", "pays": { "3": 2 } },
"round": { "maxWinCap": 1000 },
"boardBonus": { "trigger": 3, "throws": 5, "maxThrows": 12, "trapLimit": 3, "maxMultiplier": 4, "minPayout": 5, "maxWin": 200,
  "throwTable": [ { "steps": 1, "weight": 240 }, { "steps": 2, "weight": 380 }, { "steps": 3, "weight": 230 },
                  { "steps": 4, "weight": 120, "extraThrow": true }, { "steps": 5, "weight": 30, "extraThrow": true } ],
  "layout": "yut29", "nodes": { "…": "계획서 §3-5" }, "routes": { "…": "outer / a / b / center" },
  "forks": { "o5": "a", "o10": "b", "c": "center" } }
```
아트: 심볼 11 + frame + bg + 말판 배경 + thumb + 시트 3 = 18장. 말은 `lantern_girl` 심볼 그림을 말 받침에 얹어 쓰고, 결승 등불탑·윷판 점선·칸 아이콘·윷가락은 코드 드로잉. 전환 클립 2편.

---

### #11 `idol-stage-live` — Idol Stage Live / 아이돌 스테이지 라이브

> **출시판 메모 (2026-11-26, `status: live`)** — 아래 원안(양방향 ways·응원 미터·픽미)은 기획 단계에서 바뀌었다. 정본은 `docs/PLAN_idol-stage-live.md`(§0·검수 반영·구현 계약)와 `games/idol-stage-live/README.md`.
> - 5×4 · 1024 ways 왼→오 · `betDivisor 50` · 심볼 11종(빈칸 없음) · 한 스핀 상한 2,000×.
> - **무대 룰렛**: 무대 초대권 3장(4장+면 가운데 고리 시작) → 3겹 룰렛(12·10·8칸)을 돌리기 3번. «한 단계 위로»는 돌리기를 쓰지 않고 안쪽 고리로, 앙코르는 돌리기 +1(2번까지), 안쪽 «대상 ×120». 회전 최대 7번, 결과는 트리거 스핀 응답 하나에 다 실린다(`features[].stageRoulette`, 서버 상태 없음).
> - **응원봉 불빛**: 그 스핀 화면의 응원봉 N개 → 고리마다 고정 순서로 N칸(최대 6, 안쪽 5)에 불, 불 켜진 코인 칸 2배. RNG 0회·이월 없음.
> - 정식 감사(4천만, 시드 42·4샤드): RTP 94.562% ±0.162%p, 잭팟 포함 96.06%, ways 74.88 + 룰렛 19.61, 적중 31.2%, 진입 1/221, 룰렛 평균 43.4×(최대 384×), 게이트 15/15 — `docs/RTP_AUDIT_idol-stage-live.md`.
> - 통합 QA 2차(2026-11-26): 룰렛 중 스핀·자동 비활성, 룰렛 뒤 빅윈은 서두름, 6·9 칸 값 밑줄, 도움말 «특별한 심볼»·«당첨 방법·무대 룰렛» 탭(쉬운 말), 연출 예외 안전망.
> 응원봉 미터가 차오르면 배수가 오르고, 백스테이지 패스 세 장이면 카드 세 장을 직접 고른다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×4 / 1024 ways **양방향**(`bothWays`) · 변동성 중고 · 픽미 진입 `p ≈ 0.007` |
| RTP 94.5 구성 | 양방향 ways 68.0 + 응원 미터 14.0 + 픽미 12.5 |
| RTP 산출 | **monte-carlo**, 필요 스핀 수는 팩별 산출(`manifest.auditSpins`, §4 개정 2026-09-03) — 양방향 자체는 해석 가능하지만 미터가 스핀 간 상태를 만들어 정상분포가 필요하다 |
| 공수 | 12 / 10 / 6 / 13 h |

**컨셉·아트** — 스타일: 애니 아이돌(셀셰이딩 캐릭터 + 무대 조명 렌즈 플레어). `magi-stella`와 같은 셀셰이딩 패밀리이되 채도와 조명 대비를 더 세게 잡아 구분한다. 팔레트: 네온 핑크 `#ff5fa2`, 일렉 블루 `#4aa8ff`, 스포트 골드 `#ffd166`, 무대 암전 `#14101f`. 프레임: 스테이지 트러스 + 조명 리그, 하단은 관객석 실루엣.
심볼(11): `wild` `scatter` `bonus` `mira` `yuni` `sera` `lightstick` `mic` `heart_bomb` `ticket` `crown_a`

**메커닉** — 트리거: 픽미는 `bonus` 3+. 응원 미터는 승리 스핀마다 +1, `[10, 25, 50]` 도달 시 배수 `[2, 3, 5]`. 상태: `BASE → WAYS_EVAL(L→R + R→L 합산) → METER_TICK(win>0) →(bonus≥3) PICK_ENTER(숨긴 풀 N=12) → PICK(가중, reveal-and-continue) →(end 아이템 ∨ picks=6) PICK_END → EXIT`. 엣지: 5릴 전체 매칭은 양방향 중복 지급 금지, L→R 하나로만 계산 · 미터 리셋 정책을 반드시 명시(최고 단계 도달 후 소진), 무기한 누적은 RTP를 발산시킨다 · 픽 풀은 서버가 셔플해 보관하고 클라이언트는 **인덱스만** 전송, 풀 프리뷰 API 금지 · `maxPicks = 6` 하드 캡, 풀에 `end: true` 아이템이 최소 1개 있어야 종료가 보장된다. `RoundState`: `meter?: { points, tier, multiplier }`, `bonus?: { kind: 'pick-me'; poolId; picked; picksLeft; accumulated }`.

**UX** — 화면: 스핀바 위에 응원봉 게이지 상시 노출, 픽미는 무대 → 백스테이지 전환 후 2열 카드 그리드. 배너: 게이지 최대 시 `ENCORE!` + 강한 haptic, 카드 선택마다 반짝임 + 짧은 보이스, 종료 시 합산 배너. 배경: 픽미 진입 시 크로스페이드, 게이지 최대는 배경 교체 없이 조명색만 변경.

```json
"payModel": { "type": "ways", "ways": 1024, "adjacentFrom": 0, "bothWays": true },
"cascade": { "trailMeter": { "steps": [10, 25, 50], "values": [2, 3, 5], "resetOn": "tier-max" } },
"bonus": { "type": "pick-me", "trigger": { "symbol": "bonus", "minCount": 3 },
  "poolSize": 12, "maxPicks": 6, "revealPolicy": "server-only",
  "items": [ { "kind": "multiplier", "value": 5, "weight": 40, "end": false },
             { "kind": "freespins", "value": 8, "weight": 12, "end": false },
             { "kind": "collect", "value": 0, "weight": 18, "end": true } ] }
```
아트: 심볼 11 + frame + bg + bg-backstage + thumb + 픽 카드 앞/뒤 + 응원봉 게이지 = 19장.

---

### #12 `mecha-nova` — Mecha Nova / 메카 노바
> 노바 기체가 릴을 한 칸씩 가로지르는 동안 리스핀은 공짜다. 기다리기 싫으면 사면 된다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 5×4 / 243 ways · 변동성 고 · 워킹 진입 `P ≈ 0.11` |
| RTP 94.5 구성 | ways 72.0 + 워킹 와일드 리스핀 22.5 |
| RTP 산출 | **monte-carlo** 10M 진입, SE ≈ 0.06%p — 리스핀 상태가 이월된다 |
| 공수 | 10 / 8 / 6 / 12 h |

**컨셉·아트** — 스타일: 하드서피스 3D + 애니 메카 라인. 무광 장갑판, 발광 코어, 얇은 HUD 라인. 팔레트: 우주 네이비 `#0b1220`(허브 앵커 그대로), 이온 시안 `#37e6ff`, 경고 오렌지 `#ff8a3d`, 강철 `#8993a3`. 프레임: 격납고 해치 + 상단 HUD 스트립, 사이드에 유압 실린더.
심볼(11): `wild` `scatter` `pilot` `mech_red` `mech_blue` `core` `thruster` `missile` `shield` `wrench` `chip`

**메커닉** — 트리거: 릴 4에 `wild` 등장. 바이 피처는 총 베팅 80× 지불로 즉시 활성. 상태: `BASE →(wild@reel4) WALK_ENTER(walkers=[{reel:4}]) → RESPIN(워커 셀 고정, 나머지 리스핀) → WAYS_EVAL → WALK_STEP(reel--) →(신규 wild@reel4, walkers<3) WALK_ADD →(walkers 전부 reel<0) END`. 수학: 바이 피처 가격은 `E[피처 조건부 총승리] / 0.945`로 역산해 **바이 경로 RTP도 정확히 94.5%**로 맞춘다. 엣지: `maxWalkers = 3`, 포화 시 신규 워커 무시 · 이동은 단방향(`direction: -1`)이라 워커 1개당 최대 5리스핀으로 종료가 구조적으로 보장된다, 역방향·정지 옵션 금지 · 바이 피처도 `betLevels` 검사를 우회하지 못하며 `buyPrice × betLevel`이 정수 코인이어야 한다 · **바이 RTP > 기본 RTP면 게이트 실패**(바이만 반복하는 차익 금지). `RoundState`: `walkers?: { reel, rows }[]`, `respin?`(공용), `buyFeature?: { price, featureId }`.

**UX** — 화면: 와일드가 리스핀마다 한 칸 슬라이드(정지 후 0.4초), 스핀바 옆에 보너스 구매 버튼. 배너: 이동 시 발소리 + 경량 화면 흔들림 + haptic, `리스핀 N/M` 카운터, 구매 시 가격과 확률을 고지하는 확인 모달. 배경: 워킹 시퀀스 진입 시 격납고 → 전장으로 전환, 종료 시 복귀.

```json
"mutations": [ { "type": "walking-wild", "symbol": "wild", "startReel": 4,
                 "direction": -1, "maxWalkers": 3 } ],
"buyFeature": { "featureId": "walking-wild", "price": 80, "rtpMustNotExceedBase": true }
```
아트: 심볼 11 + frame + bg + bg-battle + thumb + 워킹 트레일 이펙트 + 구매 버튼 아이콘 = 18장.

---

### #16 `astral-clocktower` — Astral Clocktower / 별의 시계탑

> 탑의 층이 하나씩 올라가고, 빛 기둥이 다섯 칸을 통째로 삼킨다. 허브 유일의 **세로 격자**다.

설계 원본은 `docs/PORTRAIT_SLOT_DESIGN.md`. 여기에는 구현된 실측값만 적는다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | **4×5** / 625 ways (`betDivisor` **100**) · 변동성 고 · 적중률 실측 29.0% |
| RTP 94.5 구성 | ways 84.6 + 스캐터 0.6 + 프리스핀 8.9 (확장·승급은 ways 안에 녹아 있다) |
| RTP 산출 | **monte-carlo** (ways + 뮤테이션 결합) · 실측 sigma 4.557 → `n*` 약 19.9M · 정식 감사 94.249%(25M, seed 42) |
| 프레임 캔버스 | **1024×1536 세로** (ART_DIRECTION v5). 허브에서 유일 |
| 공수 (엔진/렌더/허브/아트/수학) | 0 / 0 / 0 / 15장 / 완료 |

**컨셉·아트** — 스타일: 스테인드글라스 + 황동 기계(허브 6번째 패밀리). 굵은 납선 외곽 + 평면 발색이라 64px 실루엣 판독에 구조적으로 유리하다. 팔레트: 심야 인디고 `#141c3a`, 스테인드 코발트 `#2a5fbf`, 황동 `#c9963f`, 스테인드 앰버 `#f2a03d`, 스테인드 루비 `#c8354e`, 문라이트 `#e8eef7`.
심볼(10): `wild` `scatter` `astrolabe` `owl` `moondial` `gear` `key` `pendulum` `starjar` `quill`

**메커닉** — 확장 와일드가 릴 1·2에서 5칸 기둥을 만든다(릴당 `q ≈ 0.15`, 스핀당 `≈ 0.28`). 5×3에서 확장 릴이 ways를 ×3으로 만드는 데 비해 4×5에서는 **×5**다. 층 승급은 `upgrade` 5개를 **상위 단부터** 선언한 사다리이고(하위부터 선언하면 한 스핀에 연쇄 승급한다) 스핀당 RNG를 정확히 5회 더 쓴다. 엔진 신규 프리미티브는 0개다.

**세로 격자가 강제하는 것** — 스테이지가 높이에 묶이므로 셀 = `0.153 × 스테이지 높이`다. WinStrip·컨트롤에 한 줄을 더 얹는 것이 곧 셀을 깎는 일이고, 갬블 패널이 흐름 안에서 열리면 라운드 중에 심볼이 10% 작아진다(`PORTRAIT_SLOT_DESIGN.md` 부록 A-2).

```json
"payModel": "ways",
"ways": { "base": 625, "bothWays": false, "betDivisor": 100 },
"mutations": [
  { "type": "expandWild", "symbol": "wild", "reels": [1, 2], "minCount": 1, "coverScatter": false },
  { "type": "upgrade", "from": "gear", "to": "moondial", "minCount": 3, "chance": 0.03 },
  { "type": "upgrade", "from": "key", "to": "gear", "minCount": 3, "chance": 0.07 },
  { "type": "upgrade", "from": "pendulum", "to": "key", "minCount": 3, "chance": 0.07 },
  { "type": "upgrade", "from": "starjar", "to": "pendulum", "minCount": 3, "chance": 0.07 },
  { "type": "upgrade", "from": "quill", "to": "starjar", "minCount": 3, "chance": 0.07 }
]
```
승급 사다리 전체: 깃펜 → 별가루 병 → 추 → 열쇠 → 톱니 → 달시계(각 7%·7%·7%·7%·3%).
아트: 심볼 10 + frame(v5 세로) + bg + bg-freespins + thumb + wild 승리 시트 = 15장.

### #17 `volcano-forge` — Volcano Forge / 화산 대장간

> 같은 그림 8개면 어디 있든 터진다. 새로 떨어진 칸에서 불씨가 솟아 판 위 화로로 날아가고, 화로 칸 넷이 차면 합계가 두 배. 모루 넷이면 화로가 꺼지지 않는 프리스핀.

> **출시판 메모 (2026-11-27, `status: live`)** — #7 `olympus-nectar`(6×5 위치 무관 + 배수 합산) 자리를 새 테마·새 장치로 대신한다. 정본은 `docs/PLAN_volcano-forge.md`(§16 구현 계약)와 `games/volcano-forge/README.md`.
> - 6×5 · 위치 무관 8개 이상(총 베팅액 기준 4구간 8–9/10–11/12–14/15+) · 낙하 연쇄 최대 12단계 · 와일드·사다리 없음 · 심볼 10종(빈칸 없음), 모루가 스캐터.
> - **화로 배율 줄**(판 밖 DOM): 연쇄 리필 칸마다 불씨 판정(기본 0.75%·프리스핀 5.2%, 값 ×2~×50) → 합계에 더하고 칸 하나 점등, 칸 4개가 차면 합계 ×2(상한 ×300). 연쇄 지급 × 합계로 정산, 모루 지급은 배율 없음.
> - **프리스핀**: 모루 4/5/6+ → 10회, 시작 화로 –/×5/×10. 화로는 라운드 내내 이어지고(`carry.forge`), 모루 3개면 +5회(최대 30). 한 스핀·한 라운드 상한 5,000×.
> - 정식 감사(2억2천만, 시드 42·4샤드): RTP 94.407% ±0.169%p, 잭팟 포함 95.907%, 적중 34.4%, 진입 1/204, 라운드 평균 72.9×(최대 4,997×), 게이트 18/18 — `docs/RTP_AUDIT_volcano-forge.md`.
> - 아트 17장 + 전환 클립 2편(쇳물 덮음·망치가 쇠판을 깸), 사운드 프리셋 `forge`.

---

### #18 `greenhouse-garden` — Growing Greenhouse / 자라는 온실 정원 (**live**, 2026-11-28)

> 4×4 화단에서 같은 꽃 5송이가 붙으면 터지고, 한 스핀에 터진 칸이 쌓이면 판이 한 겹씩 8×8까지 자란다. 새로 열린 화분의 씨앗은 판이 자랄 때마다 ×2에서 ×20까지 커진다.

정본: 기획서 `docs/PLAN_greenhouse-garden.md`(구현 계약 C-1~C-7), 팩 `games/greenhouse-garden/README.md`. 5×3 페이라인이 아닌 새 형태(자라는 정사각 판)다. 번호는 병합 때 정리한다.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | 물리 8×8, 활성 4×4 → 5×5 → 6×6 → 7×7 → 8×8 (ㄱ자 겹, 좌표 고정) / 직교 클러스터 5+ (총 베팅 기준) · 변동성 고 |
| 성장 | 한 스핀 누적 터진 칸 문턱 `[10, 19, 30, 42]`(프리스핀 `[13, 28, 45, 64]`). 유료 스핀은 매번 4×4로 시작, `nextState` 없음 |
| 씨앗 | 새 칸마다 1회 추첨, 성장 때 +1등급(×2·×3·×5·×10·×20), 씨앗 칸이 낀 클러스터 × 씨앗 합(상한 ×100) |
| 정원 프리스핀 | 물뿌리개 3/4/5+ → 10/11/12스핀, 시작 최소 5×5, 판·씨앗·막대 이월, 8×8 뒤 48칸마다 햇살, 리트리거 +4 최대 2회, 최저 보장 ×10 |
| RTP 94.5 구성 | 기본 클러스터 58.33 + 씨앗 5.29 + 물뿌리개 1.12 + 프리스핀 29.66 — 정식 감사 **94.426%** ±0.170 (5천만 스핀, 4샤드, 18/18) |
| 진입·피처 | 진입 1/177.6, 프리스핀 평균 59.3× (중앙값 ≈42.5×, 최대 관측 649×), 평균 11.77스핀 |
| 상한 | 라운드 지급 5,000×(`round.maxWinCap`), 감사 도달 0 |

**심볼(9, 빈칸 없음)**: `wild`(나비) `scatter`(물뿌리개, 터지지 않고 무리를 막음) `sunflower` `rose` `hydrangea` `marigold` `lavender` `daisy` `clover`.

**계약** — 결과는 `garden` 피처 하나(`start`·`steps[]`·`finalGrid`·`seeds`·`sun?`·`round?`)에 실리고 `rounds.features`로 저장된다. DB 마이그레이션 없음, 멱등 재전송·시드 공개·새로고침 복원(`carry.garden`)·체험판이 기존 경로 그대로. 기존 팩은 `resolveSpin` 맨 앞 분기 한 줄이라 골든 불변.

**UX** — 성장 막대(«다음 크기까지 N칸» / «햇살까지 N칸»), 카메라가 물러나며 덮인 화분이 바깥에서 안쪽으로 열림, 씨앗 배지(코드 드로잉 배율 판), 당첨은 칸 빛남 → 팝 → 위치 트윈 낙하(선 없음), 프리스핀 종료 팝업에 최대 정원·가장 큰 씨앗·최고 한 판·최저 보장 행. 8×8에서 390px 셀 약 45px, 430px 약 50px. 도움말 «정원» 탭 4장(정사각 칸 그림). 사운드 프리셋 `garden`, 전환 클립 2편(덩굴 / 장미).

아트: 심볼 9 + frame(정사각 창) + bg 2 + pot + seed 5 + 승리 시트 2 + thumb = 21장, 클립 2편($1.86).

### #19 `aurora-ice-palace` — Aurora Ice Palace / 오로라 얼음 궁전 (live, 2026-11-28)

> 가운데가 가장 긴 마름모 판에서 가운데 릴부터 양옆으로 이어지면 맞고, 프리스핀에서는 가장 큰 당첨 그림이 얼어붙어 판 위로 번진다.

설계 원본은 `docs/PLAN_aurora-ice-palace.md`(끝 «구현 계약» 절), 화면 결정은 `docs/PRESENT_aurora-ice-palace.md`, 출시 확인표는 `games/aurora-ice-palace/CHECKLIST.md`.

| 항목 | 값 |
|---|---|
| 그리드 / 페이 | **마름모 3·4·5·4·3**(19칸, `reelHeights`, 판 밖 칸은 `__void__`) / 가운데부터 720 ways(`ways.from: "center"`, 길당 베팅 = 총 베팅 ÷ 50) · 변동성 고 · 적중률 실측 35.38% |
| RTP 94.5 구성 | 기본 길 68.35(해석식 = MC 3SE 안) + 구슬 + 프리스핀 길 + 얼음 보너스 · 정식 감사 **94.613%**(30M, 샤드 4, 23게이트 통과) |
| RTP 산출 | **monte-carlo** + 기본 길 닫힌 식 대조(릴 독립이 유지된다) · σ 4.39 → `n*` 22.4M |
| 피처 | 진입 1/162.5 · 평균 39.5배(중앙값 32배대) · 얼림 대상 상 27% · 중 31% · 하 41% · 상한 2,500배 |
| 프레임 캔버스 | 1024×1536 세로 + 정사각 창(984×984). 마름모 받침·모서리 서리는 코드가 그린다 |
| 셀 | 390px 약 65 · 430px 약 75 |

**메커닉** — 얼려 두기 프리스핀(구슬 3/4/5 → 8/10/12회): 착지 판 지급 뒤 당첨금이 가장 큰 그림(동점이면 배당표 위쪽)과 와일드 «육각 얼음»이 얼고, 얼지 않은 칸만 칸마다 다시 뽑는다. 새로 언 칸이 없으면 끝(하드캡 17). 얼린 칸 수를 등급별 보너스표(6/9/12/15/18/19칸, 19칸 «궁전 완성»)에 대 지급한다. 한 판 15칸 이상이면 오로라가 한 단계 올라 **그 판 보너스부터** ×2 → ×3 → ×5. 리트리거 +4, 라운드 최대 20회.

**공용에 더한 것(전부 선택 필드 가드)** — 엔진 `shape`·`centerWays`·`frost`, 렌더러 `shapeLayout`·`stopOrder`(가운데 → 안쪽 → 바깥 정지)·`frostFx`·`diamondBacking`, 허브 얼림 띠·오로라 4단·결과 요약·도움말(판과 지급 / 얼려 두기), 사운드 `frost` 프리셋, 로비 카드 `reelHeights`(«3·4·5·4·3 · 720웨이»). 기존 10종 결과는 골든으로 불변.

아트: 심볼 11 + frame(세로) + bg + bg-freespins + thumb + 승리 시트 3 = 17장, 전환 클립 2편(서리가 덮음 / 얼음판이 마름모 금을 따라 깨짐, 합계 1.175 MiB).

**2차 통합 QA(2026-11-28)** — 와일드 이름 «얼음 결정» → «육각 얼음»(판의 눈꽃 그림과 겹침), 배당표 맨 위에 와일드·구슬 그림 행, 얼려 두기 탭에서 공용 와일드/스캐터 문단을 빼고 «얼리는 그림» 정의·보너스표 «N칸+» 기준을 넣었다. 마지막 프리스핀 오로라 ×1 표시 버그, 라운드 끝 띠를 «프리스핀 합계»로, 진입 판 길 순환 1회(구슬 착지 → 팝업 9.6초 → 3.7초), 바깥 릴 기대감 +400ms(절반)와 디버그 프리셋 «구슬 2개 기대감»(`frostTease`). 상세는 `games/aurora-ice-palace/CHECKLIST.md`.

### #20 `marble-arcade` — Marble Arcade / 구슬 오락실 (live, 2026-12-02)

> 릴이 없는 첫 게임. 핀 10줄 삼각 판에 구슬 3개가 떨어져 바닥 칸 11개 중 하나에 든다. 판마다 먼저 켜진 황금 핀에 닿을 때마다 그 구슬 값이 두 배.

설계 원본은 `docs/PLAN_marble-arcade.md`(§16 구현 계약, §17 연출 계약), 출시 확인표는 `games/marble-arcade/CHECKLIST.md`.

| 항목 | 값 |
|---|---|
| 판 / 지급 | 핀 10줄(55개) 삼각 판, 바닥 칸 11개 `16·2·1·0·0·0·0·0·1·2·16`(총 베팅 배수, 폭포는 가운데 다섯 칸 0.1) · 구슬 하나 = 칸 값 × 구슬 배수 × 총 베팅 · 변동성 고 · 적중률 29.35%(정확) · 베팅 미만 당첨 0% |
| RTP 94.5 구성 | 기본 64.753%(정확식: 닫힌 식 = 경로 전수) + 구슬 폭포 약 29.8%(MC) · 정식 감사 **94.4789%**(40M, 샤드 4, 20게이트 통과, 2026-12-02 재확인 같은 값) |
| RTP 산출 | **monte-carlo** + 기본 몫 정확식 대조 · σ 5.46 → `n*` 34.7M(`auditSpins` 40M) |
| 피처 | 스캐터(분홍 별 구슬, 구슬마다 4.47%) 2개 → 구슬 폭포 진입 1/172 · 평균 51.3배(중앙값 41배대) · 리트리거 +2판(최대 12판) · 상한 5,000배 · 피처 구매 55배(구매 환수율 94.42%) |
| 프레임 캔버스 | 1024×1536 세로, 창 x 0.2–100% y 12.4–86.9%(알파 실측). 핀·칸·받침·딱지·빛은 코드가 그린다 |
| 칸 | 390px 약 32px · 430px 약 35px |

**메커닉** — 판마다 황금 핀이 1·2·3·5개(45·38·13·4%) 먼저 켜지고, 구슬이 켜진 핀에 닿을 때마다 그 구슬만 ×2(기본 상한 ×8). 구슬 폭포는 구슬 5개씩 6판, 진입 판의 황금 핀을 이어받고 판마다 3개씩 더 켜져 끝까지 남는다(구슬 상한 ×16). 구슬 경로는 서버가 뽑은 10비트(왼·오른)이고 엔진 `pathPegs`·`pathBin` 한 곳에서 칸을 정한다 — 렌더러가 같은 함수로 키프레임을 만들어 1024개 경로 전부 «화면 칸 = 서버 칸»을 테스트로 고정했다(물리 엔진 없음).

**공용에 더한 것(전부 `math.pegBoard` 선택 필드 가드)** — 엔진 `pegPath`·`pegBoard`·`pegBoardSchema`, 공유 계약 `marbleDrop` 피처·`carry.marble`·요약 `marble`·디버그 프리셋 5종, API 멱등 응답에서 `gridBefore` 우선, 렌더러 진입점 분기 하나와 새 코어 `pixi/pegBoardCore.ts`(기대 연출 대응판: 스캐터 지연·마지막 두 줄 슬로모션), 허브 «떨어뜨리기» 버튼·진행 줄 «구슬 폭포 n/m»·본전 판 조용한 표시·결과 요약·도움말(판·지급 / 공정성 탭의 구슬별 길)·진입 팝업 «구슬 폭포! N판»·끝난 뒤 띠 «구슬 폭포 합계», 사운드 `arcade` 프리셋, 로비 카드 «구슬 폭포 · 황금 핀 ×2». 기존 13종 결과는 골든으로 불변.

아트(Codex): 구슬·스캐터 구슬·황금 구슬·발사구·메달 + frame(세로) + bg + bg-freespins + thumb + 타이틀 그림 «구슬 오락실» + 전환 정지 그림 2장(동전이 들어가며 금빛 폭포 / 셔터가 반쯤 내려온 오락실, 9:16 WebP). 영상 클립 없음.

---

### #21 `poker-tea-house` — Poker Tea House / 포커 카드 찻집 (live, 2026-12-02)

> 5×5에 카드 25장을 깔면 가로·세로·대각 12줄이 저마다 포커 족보가 되고, 스캐터(금테) 3장이면 딜마다 낮은 숫자가 빠져 덱이 얇아지는 프리 딜 6번.

설계 원본은 `docs/PLAN_poker-tea-house.md`(끝 §16 «구현 계약»·§17 «연출 구현 계약»), 출시 확인표는 `games/poker-tea-house/CHECKLIST.md`.

| 항목 | 값 |
|---|---|
| 판 / 페이 | **5×5 카드**, 표준 52장 + 조커 1장 덱을 딜마다 새로 섞어 비복원 25장(RNG 50회 = 셔플 25 + 금테 25) / 12줄(가로 5·세로 5·대각 2) 줄마다 가장 좋은 족보 × 총 베팅 · 변동성 고 · 적중률 51.2% |
| 배당(줄당) | 파이브카드 150 · 로열 80 · 스트레이트 플러시 30 · 포카드 8 · 풀하우스 2.5 · 플러시 2 · 스트레이트 1 · 트리플 0.5 · 투페어·원페어 상 없음 |
| RTP 94.5 구성 | 정확값 94.5197% = 기본 딜 64.9786 + 프리 딜 29.5411(단계 덱 전수 + 금테 이항 + 추가 딜 DP) · 정식 감사 **94.643%**(50M, 샤드 4, 16게이트 통과) |
| 피처 | 진입 1/174.7 · 평균 51.6배 · 피처 구매 55.2배(환수율 94.50%) · 상한 2,500배 |
| 셀 | 390px 약 70 · 430px 약 80 |

**메커닉** — 금테(스캐터)는 카드와 무관한 칸 속성(칸마다 1.469%). 유료 딜에서 3장 이상이면 프리 딜 6번. 딜 d의 덱은 숫자 2..(최저−1)을 뺀다 — 덱 49 → 45 → 41 → 37 → 33 → 29장, 딜 배수 ×1·×2·×3·×4·×6·×7. A는 «덱의 최저 숫자 바로 아래»로도 이어져 2~6이 빠지면 A-7-8-9-10도 스트레이트. 조커는 줄마다 따로 가장 좋은 카드(같은 카드를 한 번 더 대신하면 파이브카드). 프리 딜 안 금테 3장 → +2딜(가장 얇은 덱 ×7), 총 12딜. 화면 입력은 결과를 바꾸지 않고, 마지막 카드 천천히 열기·줄 예고는 공개된 카드만으로 정하는 표시 연출이다. 공정성 검증(도움말 «기타»)은 공개된 시드로 딜을 다시 깔아 **깔린 카드 25장·금테**와 총 당첨을 화면 결과와 비교한다(릴 정지 위치는 늘 0이라 쓰지 않음).

**공용에 더한 것(전부 선택 필드 가드)** — 엔진 `cards`·`pokerHand`(52장 표준 분포 전수 테스트)·`cardDeal`·`cardTease`, shared `cardDeal` 피처·`deal` 이월·`payKind 'hand'`, 렌더러 `theme.reveal` 딜(뒤집기) 공개 모드(`reveal`·`cardFace`·`refCountLru`·`dealFx`, 카드 앞면 코드 합성·캐시 32장, 카드 판 강조 딤은 알파 대신 색 곱하기), 허브 족보 띠·덱 띠·결과 요약·도움말 4탭, 사운드 `teahouse` 프리셋, theme-gen `check:clips` 정지 그림 분기, game-sdk `cardLines`·`reveal`·`cardFaces`·`titleLogo`·`shortName`·`featureIntro`. 기존 13종 결과는 골든으로 불변.

아트: 프레임·배경 2·인물 J 여우·Q 고양이·K 곰·조커 찻주전자·뒷면·타이틀 간판·전환 정지 그림 2·썸네일 = 12장(Codex). 전환은 영상이 아니라 정지 그림(진입 «카드 뒷면 부채», 복귀 «카드 묶음과 비 갠 창가»).

---

## 3. 통합 `RoundState`

10종 전부가 이 하나의 인터페이스를 공유한다. 모든 신규 필드는 선택적이고, 게임은 자기 것만 채운다.

```ts
export interface RoundState {
  freeSpinsLeft?: number
  multiplier?: number
  cascade?: { step: number; multiplier: number; totalCascades: number }
  persistMultiplier?: number
  orbSum?: number
  meter?: { points: number; tier: number; multiplier: number }
  stickyCells?: [number, number][]
  maxStickyCells?: number
  walkers?: { reel: number; rows: number[] }[]
  respin?: {
    respinsLeft: number; respinsMax: number; totalRespins: number
    lockedCells: { pos: [number, number]; value: number; jackpot?: 'mini'|'minor'|'major'|'grand' }[]
  }
  bonus?: { kind: 'pick-me'|'wheel'; poolId?: string; tier?: string
            picked?: number[]; picksLeft?: number; spinsUsed?: number; accumulated: number }
  gamble?: { pendingWin: number; steps: number; maxSteps: number }
  buyFeature?: { price: number; featureId: string }
}
```

## 4. 엔진 피처 백로그 (재사용 순)

재사용도가 높은 것부터 짓는다. 앞 항목을 건너뛰면 뒤 항목이 두 번 구현된다.

| 순 | 항목 | 해금하는 게임 | 선행 | 공수 |
|---|---|---|---|---|
| 1 | **RTP 감사 게이트에 `method: 'monte-carlo'` 수용** | 10종 중 7종 | 없음 | 8h |
| 2 | **P1 `mutations` 파이프라인**(무상태 3종: mystery·expand·upgrade) | #3 #4 (#10은 2026-11-26 개정으로 미사용) | 1 | 14h |
| 3 | **P2 `ways` 평가기**(243/1024 + `bothWays`) | #5 #8 #11 #12 | 없음 | 12h |
| 4 | **P1 확장: 확률형 배치**(randomWild-drop) | #5 | 2·3 | 6h |
| 5 | **`RoundState` 캐리 상태 일반화**(스핀 간 상태 저장·복원·서버 세션) | #8 #9 #11 #12 | 없음 | 10h |
| 6 | **P3 `cascade` 엔진**(제거·리필·재평가 + 배수 사다리) | #6 #7 | 5 | 18h |
| 7 | **P4 `cluster` 평가기**(flood-fill) + `pay-anywhere` 변형 | #6 #7 | 6 | 14h |
| 8 | **P3 확장: 배수 오브 / 트레일 미터** | #7 #11 | 6 | 8h |
| 9 | **P1 확장: 캐리형 와일드**(sticky·walking) | #8 #12 | 2·5 | 10h |
| 10 | **P5 `respin` 상태 기계** + 코인 값 + 잭팟 4단 | #9 #12 | 5·9 | 20h |
| 11 | **P6 `bonus` 프레임워크**(pick-me·wheel, 서버 권위 다단 인터랙션) | #11 (#10은 한 응답 말판 보너스로 대체, `PLAN_hanbok-night-market.md`) | 5 | 18h |
| 12 | **부가: 갬블 / 바이 피처**(엔진은 얇고 대부분 API 계층) | #4 #12 | 5·10 | 10h |
| 13 | **공통 안전장치**: `maxWinCap`, 종료 척도 검증, 발산 정적 검사 | 전 게임 | 6·10 | 8h |

프리미티브별 RTP 산출 방식:

| 프리미티브 | 방식 | 이유 |
|---|---|---|
| P1 mutations | `analytic`(mystery·expand·upgrade) / `monte-carlo`(drop·sticky·walking) | 앞 3종은 조건부화하면 릴 독립이 복원되어 기존 닫힌 식의 가중합이 된다. 뒤 3종은 배치 배타성과 스핀 간 이월이 독립성을 깬다 |
| P2 ways | `analytic` 단독 / 뮤테이션 결합 시 `monte-carlo` | 릴별 카운트의 곱은 인수분해된다. `bothWays`도 두 방향 기대값의 합 |
| P3 cascade | **`monte-carlo`, 필요 스핀 수는 팩마다 산출** | 연쇄 길이와 배수가 그리드 전체 상태에 의존한다. 고정 스핀 수를 적지 않는 이유는 분산이 팩마다 3배 넘게 차이 나기 때문이다 — 오브 꼬리 하나로 필요 표본이 69M에서 188M으로 뛴다. 파일럿 100만 스핀으로 σ를 재고 `n* = (1.96σ / 0.002)²`로 정한다. 팩의 `manifest.auditSpins`가 SSOT다 |
| P4 cluster / pay-anywhere | **`monte-carlo`, 위와 동일 규칙** | flood-fill 그룹 크기 분포가 강한 공간 상관을 갖는다. 6×5 클러스터의 예상 σ는 9.0으로 shiba-shrine(4.41)의 두 배이고, 같은 정밀도에 4배의 표본이 든다 |
| P5 respin | **`monte-carlo`** SE ≤ 0.07%p (5M 진입) | 흡수 마르코프 체인이나 코인값·잭팟 결합분포까지 닫는 실익이 없다 |
| P6 bonus | `analytic` | 가중 이산 분포. pick-me는 비복원 추출 + 흡수 확률, wheel은 티어 전이 행렬 |

> **[감사 도구 메모 — 2026-09-03]** 이 규칙은 **1차 관문(CI, 40만 스핀)** 기준으로 채택했다.
> `max(0.5%p, 3×SE)`는 표본이 부실할수록 허용 오차가 넓어지므로 그것만으로 "목표를 맞췄다"고
> 결론지을 수 없다. 최종 판정은 정식 감사(`run audit`, 2천5백만 스핀)가 내리며 기준은
> `|rtp−target| ≤ 0.5%p` **그리고** `95% CI 반폭 ≤ 0.2%p`, 못 미치면 `표본 부족` FAIL이다.
> 자세한 내용은 `tools/rtp-sim/README.md`.

**감사 게이트 확장 요구** — `tools/rtp-sim/src/games.test.ts`가 지금은 전수 조사와 해석 경로만 통과시킨다. `method: 'monte-carlo'`를 1급으로 받아야 하고, 수용 조건은 (1) `CI 게이트 |rtp − rtpTarget| ≤ max(0.5%p, 3×SE) / 정식 검수 리포트 |rtp − rtpTarget| ≤ 0.5%p **이고** ci95 반폭 ≤ 0.2%p (MC 2천5백만 스핀, 표본 부족이면 FAIL)`, (2) 고정 시드로 CI 재현 가능, (3) 리포트에 `spins`·`stderr`·`seed`·`ci95` 필수 기록이다. SE는 스핀당 지급액 표본표준편차 ÷ √n.

**종료·발산 방지 규칙 (엔진이 강제, 위반 시 `parseGameMath` 예외)**

1. **기대 반복 수렴** — 자기 재진입이 있는 모든 피처는 `E[반복] = 1/(1−r)`, `r < 1`이 정적으로 검증돼야 한다. 기존 리트리거의 `count × P(trigger) < 1`을 일반화한 것이다. 프리스핀은 `count × p`, 홀드&스핀은 `q_lock × emptyCells`, 텀블은 `P(연쇄 지속)`. 스티키·워커처럼 `r`이 변하는 피처는 `r`이 단조 비증가임을 보이거나 상한 `r_max < 1`을 명시해야 한다.
2. **모든 루프에 정수 하드 캡 + 지급 캡** — `maxCascades`·`respin.hardCap`·`maxWalkers`·`maxPicks`·`maxUpgrades`·`gamble.maxSteps`는 필수 필드다. 전 게임 공통 `maxWinCap`(총 베팅 5,000×)에 도달하면 진행 중 피처를 즉시 종료하고 캡 금액으로 지급한다. **캡은 RTP 계산에도 똑같이 적용해야 한다** — 캡 없이 튜닝하고 캡 있게 서비스하면 실 RTP가 목표보다 낮아진다.
3. **단조 감소 변이 척도** — 모든 루프는 반복마다 엄격히 감소하는 음이 아닌 정수 척도를 하나 지정한다. 리스핀 `respinsLeft`, 워킹 `Σ(walker.reel+1)`, 픽미 `picksLeft`, 텀블 `maxCascades − totalCascades`, 휠 `maxUpgrades − upgradesUsed`. 척도를 되돌리는 전이(리셋·리트리거·워커 추가)는 캡 미만일 때만 허용하고 그 횟수 자체가 별도 카운터로 상한된다. 0이 되면 무조건 종료로 전이한다.

> **정식 감사의 스핀 수는 고정값이 아니다(2026-09-03 개정, 근거 `docs/WAVE2_DESIGN.md` §3-6).** 기준은 언제나 `|rtp − target| ≤ 0.5%p` **그리고**
> `95% CI 반폭 ≤ 0.2%p`이고, 반폭은 `1.96σ/√n`이므로 **필요한 n은 팩의 분산이 정한다.**
> 감사 리포트는 파일럿에서 잰 σ와 그것으로 유도한 `n*`, 실제로 쓴 `n`을 함께 남기고 `n ≥ n*`를 만족해야
> 한다. 정밀도 기준을 완화해 통과시키는 길은 없다 — 반폭은 1/√n로만 줄어들므로 기준을 늘리는 순간
> "목표를 맞췄다"는 문장이 근거를 잃는다.
>
> 표본이 클 때는 시드를 K개로 쪼개 병렬로 돌리고 `mergeSimulations`로 합친다. 합산 결과는 한 번에
> 돌린 것과 `rtp`·`stdDev`까지 같고, 리포트에는 샤드별 시드를 전부 남긴다.

**Wave 1 엔진 재검수(2026-09-03, APPROVED)에서 넘긴 엔진 백로그**

- [x] (2026-11-10 완료 — `evaluateWays`는 비챔피언 후보에서 `Π 지급 릴 와일드 칸 수`를 빼고 해석식은 `Π E[와일드 칸 수]`, 전수 조사와 해석값 일치 테스트 통과. shiba-shrine 시바 4/5 44/151→46/155·판다 4/5 26/87→27/89로 재튜닝·재감사) 와일드 전용 줄 접기를 **창 단위**에서 **릴별 와일드 칸 수의 곱** 단위로 정밀화. 지금은 와일드+심볼이 섞인 창에서 순수 와일드 경로가 비챔피언 후보와 챔피언에 이중 계상된다(RTP는 그 규칙대로 측정돼 정확하나 배당표 정합성 문제). 해석식의 `headWildOnly`도 `Π E[와일드 칸 수]`로 함께 수정 → shiba-shrine 재튜닝 필요.
- [x] (2026-11-10 완료 — 스키마가 `wild: true` 2종 이상을 거부. 전 팩이 1종이고 와일드별 챔피언은 혼합 와일드 경로 정의가 새로 필요해 이득 없음) 와일드 심볼 복수 선언 시 챔피언 표가 "같은 대체 규칙" 전제라 all-wild 창 미지급 가능 → 스키마에서 와일드 1종만 허용하거나 와일드 id별 챔피언 계산.
- [x] (2026-11-10 완료 — `probeGain` 1회로 판정: 확장 없으면 탐침 0회, 확장 뒤 지급 0이면 확장 전 평가 생략, 스캐터는 확장 뒤 1회만 세고 덮인 칸 수로 역산. 무작위 그리드 12,000개에서 기존 2회 탐침과 결과 동일 테스트) `expandWild.onlyIfWin`이 스핀당 `probeWin` 2회 호출(라인/ways + 스캐터) → 한 번에 합산하도록 최적화. 현재 팩엔 `onlyIfWin: true`가 없어 실측 영향 없음.
- 정식 감사 25M MC의 ci95 반폭 여유가 5~14%라 분산이 커지는 재튜닝은 스핀 수 증액 필요. CI 게이트는 400k 느슨 규칙, 정식 감사만 엄격 규칙(두 단계) 유지.

## 5. 신규 공용 UI 컴포넌트

렌더러·허브가 한 번 만들고 10종이 나눠 쓴다. 게임별로 다시 짓지 않는다.

| 컴포넌트 | 쓰는 게임 | 설명 |
|---|---|---|
| `PersistentMeterBar` | #6 #7 #8 #9 #11 | 상·하단 슬림 바의 숫자·게이지 표시와 리셋 애니메이션 |
| `BonusOverlaySheet` | #4 #10 #11 #12 | 배경 딤 + 중앙 콘텐츠 슬롯, 상단에 잔액·베팅 미니바 고정 |
| `JackpotLadderStrip` | #9 (공용화 대비) | mini/minor/major/grand 4단 리본과 등급별 확대 |
| `SymbolMorphFX` | #3 #10 | 심볼 A→B 크로스페이드 + 스케일 펀치 공용 트윈 |
| `MascotSweepLayer` | #5 #12 | 릴 위 임시 오버레이 레이어, z-order 고정 + 자동 정리 |
| `BackgroundCrossfader` | #8 #9 #11 #12 | 진입·이탈 0.6~0.8초 전환, `reducedMotion`이면 즉시 컷 |
| `WildPositionTracker` | #8 #12 | 와일드 좌표 상태 유지 + 프레임 오버레이 렌더 |
| `ResultRevealPrimitive` | #4 #10 | 정지 후 결과 강조 공용 인터랙션(카드·휠) |
| `BuyFeatureConfirm` | #12 | 가격·확률 고지 표준 문구 슬롯 |

## 6. 웨이브 계획

병렬 팀 4개(엔진 / 렌더러 / 허브 / 아트)를 전제한다. 아트는 Codex 생성 이미지 1장당 2~3분이고, 재생성·키잉·QA를 감안하면 **게임 1종(14~20장)당 실질 2.5~3시간**이다.

| 웨이브 | 신규 엔진 프리미티브 (2개) | 게임 | 아트 장수 | 기간 |
|---|---|---|---|---|
| **1** | P1 `mutations`(무상태) · P2 `ways` | #3 #4 #5 | 44 | 3일 |
| **2** | P3 `cascade` · P4 `cluster` | #6 #7 #8 | 50 | 4일 |
| **3** | P5 `respin` · P6 `bonus` | #9 #10 #11 #12 | 75 | 5일 |

```
D1        엔진: 감사 게이트 MC 수용(항목 1) + P1 무상태 3종 ┐
          렌더러: SymbolMorphFX + MascotSweepLayer          ├ 병렬
          아트: #3 #4 심볼·프레임 생성                        ┘
D2        엔진: P2 ways 평가기 + randomWild-drop
          아트: #5 심볼·프레임 + 3종 배경/썸네일
D3        3종 math.json 튜닝 → 감사 통과 → 허브 로비 등록 → 웨이브 1 커밋
D4–D5     엔진: RoundState 캐리 일반화 → P3 cascade
          렌더러: PersistentMeterBar + 텀블 연출
          아트: #6 #7 #8
D6        엔진: P4 cluster + pay-anywhere, 배수 오브
D7        6×5 두 종 몬테카를로 20M 튜닝(가장 오래 걸리는 구간) → 웨이브 2 커밋
D8–D9     엔진: 캐리형 와일드 → P5 respin + 잭팟 4단
          허브: 잭팟 티어 원장·바이 피처 결제 경로
          아트: #9 #10 (잭팟 리본·휠 포함)
D10–D11   엔진: P6 bonus(pick-me·wheel) + 갬블/바이
          아트: #11 #12 (픽 카드·백스테이지·전장 배경)
D12       4종 감사 + 상태 복원 e2e(새로고침) → 웨이브 3 커밋
```

임계 경로는 **D7의 6×5 몬테카를로 튜닝**과 **D8~D9의 P5 respin**이다. 둘 다 반복 측정이 필요해 압축이 어렵다. 아트는 언제나 엔진보다 앞서 끝나므로 병목이 아니고, 대신 아트 팀은 웨이브 사이 여유 시간에 허브 공용 에셋(로비 배경·잭팟 배너)을 처리한다.

## 7. 리스크

| # | 리스크 | 영향 | 완화 |
|---|---|---|---|
| R1 | **텀블·클러스터 RTP 튜닝이 가장 어렵다.** 심볼 밀도를 1개 바꾸면 연쇄 길이 분포가 통째로 움직여 선형 직관이 통하지 않는다 | #6 #7 일정 지연 | 20M 스핀 튜닝 루프를 워커 병렬로 돌리고, 밀도 → 발생률 → RTP 3단 감도표를 먼저 만들어 이분 탐색한다 |
| R2 | **해석적 RTP가 불가능한 게임이 7종.** 감사 게이트가 전수·해석만 받으면 7종이 통과 자체를 못 한다 | 전 웨이브 차단 | 백로그 1번을 최우선. `method: 'monte-carlo'` + `CI: |rtp−target| ≤ max(0.5%p, 3×SE) / 정식 검수: |rtp−target| ≤ 0.5%p 이고 ci95 반폭 ≤ 0.2%p` + 고정 시드로 CI 재현 |
| R3 | **잭팟 이중 계상.** #9의 게임 내 4단 잭팟과 허브 프로그레시브 잭팟(1.5%)이 별개인데 섞이면 실효 RTP가 96%를 넘는다 | 경제 붕괴 | 게임 내 잭팟은 `math.json`의 94.5% 안에 포함되는 고정 배수, 허브 잭팟은 모델 밖. 원장 `reason`을 분리해 매시간 불변식 검사에 포함 |
| R4 | **바이 피처 차익.** 바이 경로 RTP가 기본보다 높으면 유저가 바이만 반복해 하우스 엣지가 사라진다 | #12 수익성 | 가격을 `E[피처 총승리]/0.945`로 역산하고, 게이트가 `바이 RTP ≤ 기본 RTP`를 검사 |
| R5 | **스핀 간 상태의 서버 복원.** 프리스핀·홀드&스핀·픽미 도중 앱이 죽으면 상태를 잃거나 중복 지급될 수 있다 | 원장 정합성 | `game_states`에 `RoundState` 전체를 저장하고 재개는 서버 재조회만 인정. 클라 로컬 복원 금지, 멱등키 필수 |
| R6 | **인터랙티브 보너스의 결과 선노출.** 픽미·휠 응답에 결과 풀이 실려 오면 클라이언트가 정답을 안다 | 공정성 신뢰 | 서버가 풀을 셔플해 보관, 클라는 인덱스만 전송, `revealPolicy: "server-only"`를 스키마로 강제하고 QA에서 네트워크 응답 점검 |
| R7 | **390px 화면 과밀.** 6×5 그리드 + 상시 미터 + 오브 스택이면 셀이 너무 작아진다 | #6 #7 체감 품질 | 릴 셀 최소 크기를 먼저 확보하고 미터는 8~10% 높이 리본으로 상한, 라벨은 숫자만 상시·문구는 롱프레스 툴팁 |
| R8 | **애니 셀셰이딩 2종의 스타일 이탈.** #8 #11이 허브의 3D 토이 렌더 브랜드에서 벗어난다 | 브랜드 일관성 | 셀셰이딩을 "서브컬처 라인"이라는 **공식 2번째 패밀리**로 선언하고 두 게임이 `stylePrefix`를 공유. 팔레트 앵커(네이비·브라스)는 프레임과 HUD에 유지 |
| R9 | **아트 프레임 일관성.** 게임 10종의 프레임 창 좌표가 어긋나면 심볼이 베젤에 가리거나 삐져나온다 | 전 게임 | `prompts.json`의 창 좌표를 SSOT로 고정(x 4–96%, y 14–86%)하고 `--reprocess`로 재후처리, 렌더러 담당과 게임별 교차 확인 |

## 8. 게임별 체크리스트 템플릿

새 게임 폴더를 만들 때 이 표를 `games/<id>/CHECKLIST.md`로 복사해 쓴다. 1~5번은 `_template/HOWTO.md`의 5단계고, 나머지가 신규 메커닉 때문에 추가된 항목이다.

```
[ ] 1. 템플릿 복사, 게임 id(kebab-case)가 폴더 / manifest.json / math.json 3곳 일치
[ ] 2. manifest의 reels·rows·lines·betLevels가 math.json과 일치 (게이트가 강제)
[ ] 3. 신규 심볼(mystery·coin·bonus 등) 페이테이블·매치배수가 스키마 통과
[ ] 4. rtp-sim으로 RTP가 rtpTarget(94.5%) ±0.5%p 이내, 적중률·최대배수 목표 충족
[ ] 5. pnpm --filter @tgslot/rtp-sim test 게이트 통과
[ ] 6. 몬테카를로 채택 시 리포트에 spins·seed·stderr·ci95 기록, CI: |rtp−target| ≤ max(0.5%p, 3×SE) / 정식 검수: |rtp−target| ≤ 0.5%p 이고 ci95 반폭 ≤ 0.2%p
[ ] 7. 루프 하드 캡 필드가 전부 존재하고 maxWinCap이 RTP 계산에도 적용됨
[ ] 8. 발산 검사 통과 (r < 1 정적 검증, 단조 감소 척도 지정)
[ ] 9. 신규 메커닉 상태가 SpinResult.nextState / RoundState에 빠짐없이 실림
[ ] 10. 새로고침·앱 재시작 후 진행 중 피처가 서버 재조회로 동일 복원 (클라 로컬 복원 금지)
[ ] 11. 스핀 재전송이 멱등, 중복 지급 없음 (원장 2건 확인)
[ ] 12. 서버 권위: 클라가 결과·보너스 당첨·잭팟 등급을 자체 계산/추정하지 않음 (코드 리뷰)
[ ] 13. 픽미·휠·갬블 응답에 결과 풀·정답 필드가 선노출되지 않음 (네트워크 응답 점검)
[ ] 14. reducedMotion에서 마스코트 스윕·배경 크로스페이드·워킹 이동이 즉시 컷으로 대체
[ ] 15. 신규 haptic이 지원·미지원 기기 양쪽에서 크래시 없이 동작
[ ] 16. 신규 배너·카운터·보너스 문구의 i18n 키가 en/ko 모두 등록, 폴백 확인
[ ] 17. 한국어 텍스트가 390px 배너·미터에서 줄바꿈·잘림 없음
[ ] 18. 아트 자산 전량 존재(심볼·frame·bg·모드 bg·thumb·스프라이트시트)하고 theme.json 경로 일치
[ ] 19. 심볼 id가 math.json과 1:1, 64px 축소 시 실루엣이 서로 구분됨
[ ] 20. theme.json fx가 SYMBOL_FX_PLAN의 default 폴백 규칙을 위반하지 않음
[ ] 21. BIG/MEGA/EPIC/MAX 배너가 신규 배당원(오브 합·잭팟·픽미 누적)에도 정확한 배율로 트리거
[ ] 22. 피처 종료 후 상시 UI(미터·카운터·사다리)가 정확히 리셋
[ ] 23. README.md에 페이테이블·실측 RTP·적중률·최대배수·신규 메커닉 요약 기록
[ ] 24. manifest status를 hidden → live로 전환하고 로비 정렬(sort) 지정
```

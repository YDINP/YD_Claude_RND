# marble-arcade (구슬 오락실) 구현 계획

작성일 2026-12-02 · 기획 담당(팀장) · 대상: `tg-slot-hub` 신작 3종 중 하나(브랜치 `slot/new-g`, **릴이 없는 첫 게임**)
출발점: `docs/research/NEXT3_CONCEPTS.md` §3(기획안 ① 구슬 오락실)·§7(공통 제약). 구성 모범: `docs/PLAN_aurora-ice-palace.md`.
같이 본 문서: `games/_template/HOWTO.md` §6, `docs/GAME_CATALOG.md` §4, `docs/research/FEATURE_BUY.md`, `docs/research/ANTICIPATION_BIGWIN.md`, `docs/TRANSITION_DESIGN.md`, `docs/ART_DIRECTION.md`, 다른 두 신작 기획서(`new-b/.../PLAN_poker-tea-house.md`, `new-c/.../PLAN_turning-toy-box.md`, 이름 대조만).
사용자 지시(2026-12-02) 반영: 전환은 **영상 금지, Codex 정지 그림 2장**(§10-1·10-2), 판 위쪽 **타이틀 그림 `titleLogo`**(§7-1·§10-3).

**한 줄.** 핀 10줄 삼각 판에 구슬 3개가 떨어져 바닥 칸 11개 중 하나에 들어간다. 판마다 **황금 핀**이 먼저 켜지고, 구슬이 황금 핀에 닿을 때마다 그 구슬 값이 두 배가 된다. 스캐터(분홍 별 구슬)가 한 판에 2개 나오면 **구슬 폭포**: 구슬 5개씩 6판, 켜진 황금 핀이 끝까지 남고 판마다 3개씩 더 켜져 판이 점점 금빛이 된다.

이 문서는 코드를 쓰지 않는다. 수치는 저장소 밖 계산기로 다시 낸 값이다. 기본 게임은 **닫힌 식이라 정확값**, 구슬 폭포는 MC다. 확정은 `rtp-sim` 감사가 한다.
- 계산기: `D:/park/tgslot-wt/_qa/new-a-plan/marble-estimate.mjs`(설정 `final`, 실행 명령 `final-cmd.txt`, 결과 `final-estimate.txt`), 황금 핀 표 민감도 `pin-table.mjs` → `pin-table.txt`.

---

## 0. 결정 요약

### 0-1. 구슬 폭포 위에 얹을 장치 후보 3개

판(핀 10줄, 바닥 11칸, 구슬 3개)과 «황금 핀 ×2»는 기획안 그대로다. 보너스의 «이 게임만의 진행»을 셋 비교했다.

**후보 1 — 켜진 황금 핀이 남는 구슬 폭포 (채택)**
- 경험: 보너스 동안 황금 핀이 꺼지지 않고 판마다 3개씩 «딸깍» 더 켜진다. 판이 진행도 그 자체다(1판 약 5개 → 6판 약 20개). 구슬 5개가 쏟아지며 금빛 핀 사이를 튄다.
- 왜 좋은가: 진행이 **눈에 보이는 판 상태**라 띠·숫자를 읽지 않아도 안다. 다음 판이 확실히 더 좋아진다(판별 평균 2.7배 → 13.8배)는 기대가 매 판 생긴다.
- 비용: 엔진 낮음(핀 집합을 carry로 이월). 렌더러는 기본 판과 같은 장면에 핀 상태만 다르다.

**후보 2 — 바닥 칸 값이 자라는 보너스**(구슬이 들어간 칸의 값이 올라감)
- 기각: «칸 값이 커진다»는 volcano-forge(배율 줄)·greenhouse-garden(씨앗 배율)과 같은 «배율이 자라는» 축이다. 바닥 칸은 32px라 자라는 숫자가 430px에서도 잘 안 읽힌다.

**후보 3 — 구슬이 칸에 쌓여 줄을 채우는 수집**(칸마다 구슬 N개 모이면 상금)
- 기각: 판 사이에 쌓이는 상태가 늘어 복원 계약이 커지고, «모으기»는 hanbok 말판·candy 주문 카드와 체감이 겹친다.

| 후보 | 재미·새로움 | 430px 판독성 | 엔진 비용(높을수록 쌈) | 수학 튜닝 용이 | 다른 신작과 안 겹침 | 합계 |
|---|---:|---:|---:|---:|---:|---:|
| 1 황금 핀이 남는 폭포 | 5 | 5 | 5 | 4 | 5 | **24** |
| 2 칸 값이 자람 | 3 | 2 | 4 | 4 | 2 | 15 |
| 3 칸에 쌓기 | 3 | 3 | 2 | 3 | 3 | 14 |

### 0-2. 기획안에서 바꾼 것 (이유와 함께)

기획안 수치는 파이썬 초안이었다. 계산기로 다시 내며 아래를 고쳤다.

| 항목 | 기획안 §3 | 이 계획 | 이유 |
|---|---|---|---|
| 기본 칸 값(구슬당, ×총 베팅) | 20 · 3 · 0.6 · 0×5 · 0.6 · 3 · 20 | **16 · 2 · 1 · 0×5 · 1 · 2 · 16** | 0.6칸 하나만 들어간 판이 «베팅 미만 당첨»(LDW)이었다. 가장 낮은 값 칸을 **1배(본전)**로 올려 **베팅 미만 당첨 비율 0%**. 적중률은 그대로 29.35%(어느 칸이 값을 주는지만 적중률을 정한다) |
| 황금 핀(기본) | 핀 55개 각각 확률 0.037 | **개수 표 → 자리 추첨**: 1개 45% · 2개 38% · 3개 13% · 5개 4% (평균 1.80) | ① 기획안 방식은 황금 핀이 **0개인 판이 12.6%**라 «저기 지나가라» 기대가 없는 판이 생긴다. 표 방식은 항상 1개 이상. ② **5개 판(4%)**이 «오늘 판 좋다»는 눈에 보이는 사건이 된다. ③ RNG 호출 55회 → 평균 2.8회. ④ 표 가중이 정밀한 기본 몫 손잡이가 된다(1개→2개로 1%p 옮기면 기본 RTP +0.10%p, 정확) |
| 스캐터 확률 | 구슬당 0.046 (진입 1/162.5) | **0.0447** (진입 **1/172.0**, 정확) | 폭포 평균이 오른 만큼 진입을 조금 낮춰 피처 몫을 맞췄다 |
| 구슬 폭포 | 10판 × 구슬 3개, 판마다 꺼진 핀이 3.5% 확률로 켜짐, 상한 ×32, 별 2개 +5판(최대 30) | **6판 × 구슬 5개**, 판마다 **정확히 3개** 켜짐, **진입 판의 황금 핀을 이어받음**, 상한 **×16**, 스캐터 2개 **+2판(최대 12)** | ① 「폭포」라는 이름에 맞게 한 판에 구슬이 많이 쏟아져야 한다. ② 라운드 길이: 10판 × 약 3초 + 전환이면 40초를 넘는다 → 6판으로 약 24초. ③ 확률로 켜지면 «이번 판엔 하나도 안 켜짐»이 생긴다 → 정해진 3개가 «딸깍딸깍딸깍» 리듬이 된다. ④ 상한 ×32는 구슬 하나 512배가 나와 분포 꼬리가 너무 길었다(p99 관리). ⑤ 이어받기: 진입 판에 켜져 있던 핀이 그대로 남아 «들어오는 순간»이 끊기지 않는다 |
| 폭포 가운데 칸 | 0.2 · 0.1 · 0.1 · 0.1 · 0.2 | **0.1 × 5칸** | 구슬 5개라 가운데 몫이 커졌다. 값이 한 가지라 도움말도 짧다 |
| 피처 구매 | 51배 | **약 55배**(계산값 54.9배, rtp-sim으로 확정) | 폭포 평균 51.2배 기준으로 다시 냄(§5-6) |
| 엔진 이름 | `pegDrop` | **`pegBoard`(판) · `marble*`(구슬·폭포)** | 팀 지시. 포커 팀 기획서가 우리 이름을 `pegDrop`으로 적어 두었으니 병합 때 이 문서 이름으로 맞춘다 |

### 0-3. 다른 게임과 겹치지 않는 점

| 게임 | 핵심 | 이 게임과 다른 점 |
|---|---|---|
| 기존 13종 전부 | 릴이 돌고 선다 | **릴이 없다.** «정지»가 아니라 «떨어지는 길»을 본다 |
| kraken-cove | 코인이 고정되고 리스핀 | 고정되는 것은 심볼이 아니라 **판의 핀**. 구슬은 매 판 새로 떨어진다 |
| aurora-ice-palace | 얼린 칸이 판 안에서 번짐 | 판 그림은 안 변하고 **핀 불빛**만 쌓인다 |
| volcano-forge · greenhouse-garden | 배율·판이 자람 | 배율은 구슬 하나의 «황금 핀 통과 횟수»라 **구슬마다 따로**고, 쌓이는 단위는 판 위의 핀이다 |
| hanbok-night-market | 말판 위 말 이동 | 경로는 고르거나 던지는 것이 아니라 **서버가 정한 10번의 왼쪽·오른쪽** |
| poker-tea-house(다른 신작) | 5×5 카드 덱, 12줄 족보 | 격자·카드 없음 |
| turning-toy-box(다른 신작) | 5×5 상자 회전·연쇄 | 격자·연쇄 없음 |
| 암호화폐 카지노 플링코(시장 일반형) | 위험도 선택, 바닥 배수 그라데이션 | 위험도·줄 수 선택 **없음**, 대신 황금 핀·스캐터·폭포라는 슬롯 문법. 그림은 «동네 오락실 캐비닛»(크롬 핀·유리 덮개·메달)이라 남색+분홍 배수 막대 화면과 다르다(§13 R1) |

공용 이름 충돌을 피하려고 이 팀 이름을 아래로 고정한다. 리드가 병합 때 대조한다.

| 구분 | 이 팀 이름 | 포커 팀 | 장난감 팀 |
|---|---|---|---|
| payModel · math 선택 필드 | `"pegBoard"` · `pegBoard` | `"cardLines"` · `cardDeal` | `'ways'` · `turnBox` |
| 엔진 새 파일 | `pegPath.ts` `pegBoard.ts` `pegBoardSchema.ts` | `cards.ts` 등 | `turnBox.ts` 등 |
| 피처 타입 · carry 키 · 요약 키 | `marbleDrop` · `carry.marble` · `freeSpinsSummary.marble` | `cardDeal` · `carry.deal` | — |
| 렌더러 | `src/pegBoard/*` + `pixi/pegBoardCore.ts`, 이벤트 `peg*`·`marble*` | `deal*` | `boxTurn` |
| 사운드 프리셋 | `arcade` | `teahouse` | `toybox` |
| i18n 네임스페이스 | `marble.*` | `teahouse.*` | `toyBox.*` |
| 디버그 프리셋 | `marbleFalls` `marbleGold5` `marbleTopPin` `marbleEdge` `marbleRetrigger` | `deal*` | `toy*` |

---

## 1. 컨셉과 «왜 재밌나»

### 1-1. 한 줄 컨셉

80~90년대 동네 오락실의 메달 핀볼 캐비닛. «떨어뜨리기»를 누르면 황금 핀이 먼저 켜지고, 구슬 세 개가 0.26초 간격으로 핀을 튕기며 내려온다. 바깥 칸에 들어가면 16배, 황금 핀을 지날 때마다 그 구슬만 두 배.

### 1-2. 순간마다 플레이어가 기대하는 것

| 순간 | 화면 | 손에 땀을 쥐는 이유 |
|---|---|---|
| 누른 직후(0.2~0.5초) | 황금 핀이 «딸깍» 켜진다. 보통 1~2개, 가끔 **5개가 한꺼번에**(4%), 아주 가끔 **맨 위 핀**(3.3%) | 켜진 핀 자리를 보고 «저쪽으로 가라»가 생긴다. 맨 위 핀은 모든 구슬이 지나는 자리라 «이번 판 전부 ×2 확정» 안내가 뜬다(진짜 사실) |
| 발사 | 구슬이 발사구에서 나온다. 분홍 별 구슬이면 스캐터 | 한 판에 스캐터 2개 = 폭포. 첫 스캐터가 나오면 발사구가 분홍으로 깜박이고 **다음 발사가 0.8초 늦어진다**(§7-5, 폭포 안에서는 판당 한 번 0.5초) |
| 낙하 중 | 줄마다 핀에 «틱» 튄다. 줄이 내려갈수록 음이 높아진다 | 구슬이 황금 핀 바로 옆을 스치면 «아깝다», 닿으면 ×2 딱지가 붙고 소리가 한 단계 높아진다. ×4·×8로 커지는 딱지 |
| 마지막 두 줄 | 바깥 칸(2배·16배)으로 갈 수 있는 자리면 **슬로모션 0.6배** | 실제로 갈 수 있는 위치일 때만 느려진다(구슬당 7.0%). 결과가 가운데여도 «갈 수 있었다»는 사실이다 |
| 착지 | 칸 네온이 등급별로 반응(0칸은 낮은 «툭», 1·2칸은 동전 종, 16칸은 메달 쏟아짐) | 세 구슬 합계가 이번 판. 적중 판(29.3%)의 **절반(판의 14.7%)은 정확히 1배 = 본전**이라 당첨처럼 꾸미지 않고 조용히 보인다(§7-2). 진짜 이익인 2~10배가 판의 14.0%, 10배 이상이 0.6% |
| 구슬 폭포 | 판이 금빛으로 바뀌고 구슬 5개가 쏟아진다. 판마다 핀 3개가 더 켜진다 | **판이 눈에 보이게 좋아진다.** 남은 판 수보다 «켜진 핀 수»가 진행도. 구슬이 ×16(완전 금색)이 되는 비율이 핀 8개일 때 3% → 14개 22% → 20개 53%로 늘어 «금빛 구슬이 점점 많아진다»가 보이고, 정점은 ×16 구슬이 16칸에 드는 순간(256배) |

### 1-3. 점검 지적 사항을 처음부터 피하는 설계

| 점검 지적(`POLISH_AUDIT`·`IMMERSION_HOOK_AUDIT`) | 이 게임의 대응 |
|---|---|
| 베팅 미만 당첨(LDW)이 당첨처럼 울린다 | 기본 게임 **LDW 0%**(가장 낮은 값 칸 = 1배). 그리고 **본전 판(합계가 정확히 베팅 1배)도 축하하지 않는다**(§7-2 — 적중의 절반이 본전이라 이것까지 당첨음을 내면 LDW와 같은 착시). 폭포 판은 베팅을 안 냈으므로 공용 규칙대로(`winBandFor(paid:false)`) |
| 꽝 판이 길다 | 꽝 판 normal 약 1.8초(황금 핀 1개 기준, §7-3) |
| 규칙이 화면에 길게 붙는다 | 규칙은 도움말 페이지(§11). 화면에는 **규칙 문구를 두지 않는다**. 판 위에 보이는 것은 사실(켜진 황금 핀 수 칩, 폭포 판 수)뿐 |
| 꾸며낸 니어미스 | 감속·슬로모션은 **실제 위치·실제 스캐터 수**로만(§7-5) |
| 사선 광택·당첨 선 | 판에 선을 긋지 않는다. 당첨 경로는 구슬이 지나간 핀이 잠깐 빛나는 **이펙트**로만 보인다 |

---

## 2. 판·지급 방식·구슬표·배당

### 2-1. 판

- 핀 10줄. 줄 r(0..9)에 핀 r+1개, 모두 55개. 핀 번호 `pegIndex(r, j) = r(r+1)/2 + j`(위에서 아래, 왼쪽에서 오른쪽).
- 바닥 칸 11개(k = 0..10).
- 구슬은 줄마다 **딱 한 핀에 닿는다.** 줄 r에서 위치 j의 핀 `(r, j)`에 닿고, 경로 비트 `b_r`이 1이면 오른쪽(j+1), 0이면 왼쪽(j)으로 다음 줄에 간다. 시작 j = 0.
- 최종 칸 `k = popcount(path)`. 칸 k 확률 = C(10,k)/1024(정확).
- 경로 하나 = 10비트 정수 `path ∈ [0, 1024)`, 비트 r(아래 비트부터)이 줄 r의 방향.

### 2-2. 지급 규칙

- 구슬 하나의 지급 = `칸 값(k) × 구슬 배수 × 총 베팅`.
- 구슬 배수: 1에서 시작해 **켜진 황금 핀에 닿을 때마다 ×2**, 상한 기본 **×8** · 폭포 **×16**.
- 한 판 지급 = 구슬 지급의 합. 배당 단위는 총 베팅(`getBetUnit` = totalBet, cluster·anywhere와 같은 쪽).
- 황금 핀은 그 판의 모든 구슬이 공유한다. 구슬이 닿는 핀 수 H는 경로와 켜진 핀 자리로 정해진다(H는 «10개 중 켜진 것»의 초기하분포, 경로와 무관한 분포).

### 2-3. 구슬표 (심볼 2종 + 판 그림, 빈칸 없음)

릴이 없으므로 «심볼」은 구슬 두 종류뿐이다. 판의 모든 칸(핀·바닥 칸)은 항상 그려지고 «비어 보이는 칸»은 없다.

| id | 표시 이름 ko / en | 역할 | 확률 |
|---|---|---|---|
| `marble` | 구슬 / Marble | 일반 구슬 | 구슬당 95.53% |
| `star` | **스캐터** / **Scatter** | 분홍 별 구슬. 지급은 일반 구슬과 같고, 한 판에 2개 이상이면 구슬 폭포 | 구슬당 **4.47%** (`nextInt(10000) < 447`) |

- 폭포의 구슬은 렌더러가 금빛 껍질(`props.marbleGold`)로 그린다. 별도 심볼이 아니다(스캐터는 폭포에서도 분홍 별).
- 가운데 다섯 칸(k = 3..7)은 기본 게임에서 0이다. 칸에는 작은 «0»이 흐리게 적힌다(빈칸이 아니라 값 0인 칸). **이유:** 모든 칸에 값을 주면 적중률이 100%가 되어 감사 게이트(적중률 10~60%)를 못 넘고, 매 판이 베팅 미만 당첨이 된다. 사용자 «빈칸 심볼 금지»는 릴에 의미 없는 그림을 섞지 말라는 규칙이고, 이 판에는 섞을 심볼이 없다. 폭포에서는 가운데도 0.1배를 준다.

### 2-4. 배당표 (구슬당, 총 베팅 배수)

| 칸 k | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 확률 | 0.10% | 0.98% | 4.39% | 11.72% | 20.51% | 24.61% | 20.51% | 11.72% | 4.39% | 0.98% | 0.10% |
| **기본** | **16** | **2** | **1** | 0 | 0 | 0 | 0 | 0 | **1** | **2** | **16** |
| **폭포** | 16 | 2 | 1 | 0.1 | 0.1 | 0.1 | 0.1 | 0.1 | 1 | 2 | 16 |

- 구슬 하나 기대값(배수 전, 기본) = (2·16·1 + 2·2·10 + 2·1·45)/1024 = 162/1024 = **0.158203**(정확).
- 값 칸에 들어갈 확률 = 112/1024 = 10.94%. 한 판에 하나라도 값 칸 = 1 − (1 − 112/1024)³ = **29.35%**(적중률, 정확).

**황금 핀 개수 표(기본 게임)**

| 켜지는 개수 L | 1 | 2 | 3 | 5 |
|---|---|---|---|---|
| 확률 | 45% | 38% | 13% | 4% |
| 구슬 하나 E[min(2^H, 8)] (정확) | 1.1818 | 1.3939 | 1.6409 | 2.2375 |
| 구슬 하나가 황금 핀 ≥ 1개 지날 확률 | 18.2% | 33.3% | 45.9% | 64.9% |

- 평균 E[배수] = **1.3643**(정확). H 분포(구슬 하나): 0개 70.59% · 1개 26.32% · 2개 2.89% · 3개 0.20%.
- 판에서 황금 핀을 지난 구슬이 하나라도 있는 판 = 54.9%(MC). 맨 위 핀(`pegIndex 0`)이 켜지는 판 = 3.26%.

**기본 게임 환수율(정확)** = 3 × 0.158203 × 1.3643 = **64.753%**
**기본 최대** = 3 × 16 × 8 = 384배(이론). MC 200만 판 관측 최대 130배.

---

## 3. 피처 규칙 전문 — 구슬 폭포

### 3-1. 진입

- 유료 판(구슬 3개)에서 스캐터가 **2개 이상** → 그 판 정산 뒤 구슬 폭포 6판. 확률 = 3s²(1−s) + s³ = **1/172.0**(정확, s = 0.0447).
- 진입은 기존 `{ type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false }` 피처를 그대로 쓴다(세션·자동 스핀 정지·피처 구매·요약 배관 재사용).
- **진입 판의 황금 핀을 이어받는다.** `nextState.carry.marble.lit` = 진입 판의 켜진 핀 목록.

### 3-2. 폭포 한 판의 진행

1. 판 시작: 아직 꺼진 핀 중 **3개**가 새로 켜진다(비복원 추첨, §4-1). 이미 켜진 핀은 그대로 남는다.
2. 구슬 **5개**가 차례로 떨어진다(스캐터 판정 포함). 칸 값은 «폭포» 줄, 구슬 배수 상한 ×16.
3. 판 지급 = 다섯 구슬 지급 합. 이번 판 켜진 핀 목록이 다음 판으로 넘어간다.

### 3-3. 리트리거·종료·상한

- 폭포 한 판에서 스캐터 2개 이상 → **+2판**, 라운드 총 판 수 상한 **12**(상한을 넘는 몫은 버린다). 판당 확률 1.83%(정확), 라운드당 평균 0.114회(MC).
- 리트리거는 기존 피처 `{ type: 'freeSpins', spins: 부여분, multiplier: 1, retrigger: true }`를 싣는다(허브 «+N» 연출·카운터 배관 재사용). 12판 상한에 잘려 부여분이 0이면 피처를 싣지 않고 1회성 안내도 띄우지 않는다(«+2판»이라 해 놓고 안 늘어나는 화면 방지).
- 남은 판이 0이면 끝. 켜진 핀은 라운드와 함께 사라진다(기본 게임은 매 판 새로 켠다).
- 켜진 핀 최대 = 진입 5 + 3 × 12 = 41 < 55 → «켤 핀이 없음» 경우가 없다(스키마 refine로 고정).
- 라운드 지급 상한 **5,000배**(`round.maxWinCap`, carry.marble.paid 누적으로 판마다 깎음). 이론 판 최대 5 × 16 × 16 = 1,280배, MC 40만 라운드 관측 최대 872배, 상한 도달 0회.

### 3-4. 수치 (MC 40만 라운드, 계산기 `final`)

| 지표 | 값 |
|---|---|
| 평균 / 중앙값 | **51.24배** / 41.4배 |
| 하위 10% / 상위 10% / 상위 1% | 21.3배 / 84.2배 / 286.4배 |
| 10배 미만 라운드 / 100배 이상 | 0.1% / 6.04% |
| 평균 판 수 | 6.23 |
| 라운드 끝 켜진 핀 | 평균 20.5개 |
| 판별 평균 지급(1→10판) | 2.74 · 4.31 · 6.38 · 8.80 · 11.39 · 13.80 · 15.60 · 17.41 · 18.10 · 19.66배 |
| 피처 몫 | 51.24 / 172.0 = **29.80%** |

판별 평균이 다섯 배로 오른다 → «다음 판이 더 좋다»가 숫자로도 맞다.

### 3-5. 재미 장치가 결과를 바꾸지 않는다는 점

- 황금 핀 자리·스캐터·경로는 전부 서버가 판 시작 전에 정한다. 화면은 받은 경로를 그린다. 누르는 시점·횟수·STOP은 결과를 바꾸지 않는다.
- 슬로모션·발사 지연은 «지금까지 나온 사실»(구슬 위치, 이미 나온 스캐터 수)에만 반응하고, 아직 안 그린 결과를 미리 흘리지 않는다(§7-5).
- 고르는 요소(위험도·줄 수·발사 위치)가 없다.

---

## 4. RNG 소비 순서 · 상태 · 응답 계약 · API

### 4-1. RNG 소비 계약

`createSeededRng(serverSeed:clientSeed:nonce)` 하나로 아래 순서대로만 뽑는다.

```
[유료 판]  황금 핀 개수    u = nextInt(100) → 0–44:1, 45–82:2, 83–95:3, 96–99:5   (표 = math.pegBoard.goldenPins.counts)
           황금 핀 자리    i = 0..L−1: idx = nextInt(55 − i) → «아직 꺼진 핀을 번호 오름차순으로 늘어놓은 목록»의 idx번째를 켠다
           구슬 m = 0..2  스캐터 = nextInt(10000) < 447 → 경로 = nextInt(1024)
           → 평가·배수·상한·진입 0회 → [API] 잭팟 판정 1회(기존 그대로)
[폭포 판]  새 핀          i = 0..2: idx = nextInt(꺼진 핀 수) → 같은 방식으로 켠다
           구슬 m = 0..4  스캐터 = nextInt(10000) < 447 → 경로 = nextInt(1024)
           → 평가·배수·상한·리트리거 0회 → [API] 잭팟 판정 1회
```

- 호출 수: 유료 판 = 1 + L + 6(평균 8.8, 최대 12), 폭포 판 = 3 + 10 = 13. 테스트가 고정한다.
- `seedInput + stateBefore + totalBet`이면 판 전체가 재생된다(폭포의 켜진 핀은 `stateBefore.carry.marble.lit`).
- 경로 비트 → 칸·닿은 핀 계산은 `pegPath.ts`의 순수 함수 하나뿐이다. 렌더러도 **같은 함수**를 import해 키프레임을 만든다(§6-2). «비트 → 최종 칸» 진실이 한 곳에만 있다.

### 4-2. 엔진 타입 (추가만)

```ts
// types.ts — 추가
export interface MarbleRun {
  star: boolean
  /** 10비트 경로. 비트 r = 줄 r 방향(1 = 오른쪽). */
  path: number
  /** 최종 칸 = popcount(path). */
  bin: number
  /** 닿은 황금 핀의 줄 번호(오름차순). 길이 = 배수 단계 수(상한 전). */
  goldRows: number[]
  /** 상한 적용 뒤 배수. */
  multiplier: number
  /** 이 구슬 지급 코인. */
  win: number
}
export interface MarbleDropOutcome {
  /** 판 시작 때 이미 켜져 있던 핀(폭포 이월분). 유료 판은 []. */
  litBefore: number[]
  /** 이번 판에 새로 켠 핀(추첨 순서 그대로). */
  litNew: number[]
  marbles: MarbleRun[]
  stars: number
  win: number                 // 상한 반영 뒤 이 판 지급
  falls: boolean              // 폭포 판인가
}
export interface MarbleCarry { lit: number[]; paid: number; bestMarble: number }
export interface RoundCarry { …; marble?: MarbleCarry }          // 한 줄 추가
type FeatureTrigger = … | ({ type: 'marbleDrop' } & MarbleDropOutcome)   // 끝에 한 줄
```

- 매 판(유료·폭포)이 `marbleDrop` 피처를 하나 싣는다. kraken이 `coinRespin`에 리스핀 기록을 싣는 방식과 같아 **DB 마이그레이션이 필요 없다**(`rounds.features` jsonb).
- `SpinResult` 매핑: `stops` = 구슬별 경로(길이 3 또는 5), `grid = gridBefore` = 1행 `[marble|star, …]`(길이 = 이번 판 구슬 수), `wins` = 값을 받은 구슬마다 WinLine 하나(`line` = 구슬 번호, `symbol` = 구슬 id, `count` = 1, `positions = [[m, 0]]`), `lineWin` = 합, `scatterWin = 0`, `mutations = []`.
- 진입: `nextState = { freeSpinsLeft: 6, freeSpinsTotal: 6, multiplier: 1, carry: { marble: { lit, paid: 0, bestMarble: 0 } } }`.
- 기존 13팩은 `marble` 키가 생기지 않는다(골든 비트 동일).

### 4-3. 공유 계약·응답 (`packages/shared`)

| 항목 | 변경 |
|---|---|
| 새 스키마 | `MarbleRunSchema`, `MarbleDropFeatureSchema`(피처 유니온 끝에), `MarbleCarrySchema` |
| `RoundCarrySchema` | `marble?` 추가 |
| `SpinResponse` | **필드 추가 없음.** 지급은 `totalWin`, 판 기록은 `features[marbleDrop]` |
| `freeSpinsSummary` | `marble?: { litCount, bestMarble, drops }` 선택 필드 |
| `SpinDebugPreset` | `marbleFalls` `marbleGold5` `marbleTopPin` `marbleEdge` `marbleRetrigger` (끝에 추가) |
| 응답 크기 | 폭포 판 최악(켜진 핀 41개 + 구슬 5개) 약 1.2KB 추가. 상한 테스트 4KB |

### 4-4. API 경로와 복원

| 경로 | 동작 |
|---|---|
| `POST /games/:id/spin` | 엔진 결과 저장. 폭포 판은 기존 프리스핀처럼 `rounds.state_before`에 `stateBefore` 저장(memory·drizzle 두 저장소 모두 이미 저장한다) |
| 새로고침 | `GET /games/:id/state`가 `freeSpins.carry.marble.lit`을 돌려준다 → 허브가 `renderer.setPegBoardView({ lit, falls: true })`로 금빛 판을 그대로 복원. 구슬은 판 사이에 안 남으므로 복원할 것은 핀 목록·남은 판 수뿐 |
| 멱등 재전송 | 같은 키면 저장된 라운드로 응답을 다시 조립한다(`features`에 `marbleDrop`이 그대로 있음). 엔진 재실행 없음 |
| 시드 공개·검증 | `RoundSeedResponse.stateBefore` + `replaySpin(math, bet, rng, stateBefore)` → `totalWin`·`marbleDrop.marbles[].path`·`litNew` 일치 비교(candy H8 경로 재사용). 공정성 화면(라운드 상세)에 구슬별 경로를 «오왼오오왼…» 10글자로 보인다(허브 한 줄, §6-3) |
| 서버 권위 | 핀 자리·스캐터·경로·배수·상한·리트리거는 엔진만 계산. 허브·렌더러는 그리기만 |
| `toSharedFeature` | `marbleDrop` 명시 분기(미지 피처가 `scatterWin`으로 떨어지는 문제 재발 방지, candy O17) |
| 피처 구매 | 기존 `findFeatureBuySpin` 거절 표본 추출(`trigger: 'freeSpins'`), 평균 시도 172회(상한 20,000). `canTriggerFeatureBuy`의 `freeSpins` 분기에 `|| math.pegBoard !== undefined` 한 줄 |
| 디버그 | `debugSpin.ts`: `marbleFalls`(유료 판 진입) · `marbleGold5`(황금 핀 5개 판) · `marbleTopPin`(맨 위 핀 켜짐) · `marbleEdge`(구슬 하나가 16칸) · `marbleRetrigger`(폭포 중 스캐터 2개). `pegBoard` 없는 게임은 409 `DEBUG_NO_MATCH`. `marbleRetrigger`는 라운드 중에만, `marbleFalls`는 라운드 밖에서만 |
| 체험판 | `apps/hub/src/demo/server.ts`가 같은 엔진·memory 저장소를 탭 안에서 돌린다. 공용 스키마와 `toSharedFeature`만 맞으면 따로 할 일 없음. QA에서 `build:demo`로 한 번 확인 |

---

## 5. 수학 목표 · 튜닝 · 감사 게이트 · 예상 n* · 피처 구매

### 5-1. 목표

| 항목 | 목표 | 근거 |
|---|---|---|
| RTP | **94.5%**(±0.5pp, 피처 포함). 허브 잭팟 1.5%는 모델 밖 | 공통 브리핑 |
| 구성 | 기본 **64.75**(정확) + 구슬 폭포 **29.80**(MC) = **94.55** | §2-4, §3-4 |
| 적중률 | **29.35%**(정확) | 게이트 10~60% |
| 베팅 미만 당첨 비율(기본) | **0%** | §0-2 |
| 당첨 단계(판 비율, MC) | 1~2배 14.78% · 2~5배 13.31% · 5~10배 0.64% · 10~20배 0.454% · 20~50배 0.159% · 50~100배 0.017% · 100배+ 0.001% | 공용 큰 당첨 4단계가 판 0.63%에서 뜬다 |
| 피처 진입 | **1/172**(허용 1/150~1/200) | 게이트 1/120~1/250 |
| 피처 평균 | **약 51배**(허용 46~56) | 게이트 30~80배 |
| 라운드 분포 | 중앙값 약 41배, 10배 미만 ≤ 2%, 100배 이상 약 6% | §3-4 |
| 변동성 | 중고(σ ≈ 5.45, 기본만 2.14) | 계산기 |
| 최대 당첨 | 5,000배(라운드 상한). 도달률 리포트에 명시 | §3-3 |
| 베팅 단계 | `[10, 20, 30, 50, 100, 200, 500, 1000]`, 시작 잔액 10,000에서 기본 **30**(0.3%) | 0.1배 × 10 = 1코인 → 모든 지급 정수. 기본 베팅 규칙 0.2~0.5% |

### 5-2. 계산 재현 (이 문서 수치)

| 지표 | 정확 / MC |
|---|---|
| 기본 RTP | 64.753%(정확) · 64.753%(MC 200만) |
| 적중률 | 29.35%(정확) · 29.37%(MC) |
| 피처 진입 | 1/172.0(정확) |
| 구슬 폭포 | MC 40만 라운드, SE 0.065배 |
| 합계 | 94.554% |
| σ(판당) / n* | 5.45 / **약 34.5M**(`n* = ⌈(1.96 · σ · 1.1 / 0.002)²⌉`) |

### 5-3. 튜닝 손잡이 (순서 고정)

| 순 | 손잡이 | 목표 지표 | 메모 |
|---|---|---|---|
| 1 | 값 칸 위치(0·1·2·8·9·10번) | 적중률 29.35% | 고정. 바꾸면 모든 것이 다시 |
| 2 | 기본 칸 값 16·2·1 | 기본 몫의 모양(큰 당첨 비율) | 고정 권장. 16을 바꾸면 큰 당첨 빈도가 움직인다 |
| 3 | 스캐터 확률(1/10000 단위) | 진입 1/172 | 정확식으로 바로 계산 |
| 4 | 폭포 구슬 수(5)·구슬 상한(×16)·진입 핀 이월 | 라운드 분포(중앙값·p99·판별 상승) | 모양 손잡이, 고정 권장. 바꾸면 5부터 다시 |
| 5 | 폭포 판수(6 ↔ 5·7) · 판당 켜는 수(3 ↔ 2·4) | 피처 평균 46~56배 | 이산 손잡이. 가운데 칸 0.1 → 0.2는 평균 **+18.4배**(MC 20만: 51.2 → 69.7배)라 너무 거칠어 쓰지 않는다 |
| 6 | **기본 황금 핀 개수 표 가중** | 합계 94.5% | 마지막 미세 조정. 기본 몫이 정확식이라 MC 없이 맞춘다. 1개 → 2개로 1%p 옮기면 +0.10%p, 1개 → 3개는 +0.22%p(정확) |

6을 마지막에 두는 이유: 피처 몫은 MC라 흔들리고, 기본 몫은 정확하다. 흔들리는 쪽을 먼저 정하고 정확한 쪽으로 합계를 맞추면 반복이 1회로 끝난다. 표 가중은 정수 %라 0.1%p 단위로 맞는다(목표 ±0.5pp 안).

### 5-4. 감사 방법

- **기본 게임 정확식(필수 교차 검증).** `tools/rtp-sim/src/pegBoardExact.ts`(새): `E[기본] = n_marbles × Σ_k P(k)·V(k) × Σ_L w_L · Σ_h Hyp(h; 55, 10, L) · min(2^h, cap)`. 경로 1024개 × 개수 표 전수 조사로도 같은 값이 나와야 한다(테스트 두 방식 일치). MC 기본 몫과 3SE 안 일치를 테스트로 고정(candy O3 «감사 도구가 새 규칙을 잘못 잼» 사고 방지).
- **전체는 몬테카를로**(폭포는 핀 이월로 판 전체 상태에 의존). `--shards 4`.
- **n\*.** σ̂ = 5.45 → 약 34.5M → `manifest.auditSpins = 35,000,000`. 파일럿 5M에서 σ̂를 다시 재 갱신.
- **감사 시간(추정).** 판당 RNG 약 9회·평가 3구슬 × 10줄이라 판당 약 1.5~3µs(폭포 판 포함). 35M ≈ 단일 1~2분, 샤드 4면 1분 안.

### 5-5. 게이트

| 관문 | 기준 |
|---|---|
| CI(40만) | `\|rtp−target\| ≤ max(0.5pp, 3·SE)` + 재현성 + 정밀도 필드 |
| 정식 감사 | `\|rtp−target\| ≤ 0.5pp` **그리고** ci95 반폭 ≤ 0.2pp, `n ≥ n*` |
| 기존 | 레벨별 ±0.5pp · 적중률 10~60% · 최대 배수 ≥ 50x · 독립 MC 3SE · 분포 합 1 · 잭팟 포함 96.0 ± 0.5 |
| 정확식 교차 | 기본 몫 정확값 vs MC 3SE 안 · 정확식 두 방식(닫힌 식·전수) 일치 |
| 핀 판 통계 | 칸 분포가 이항(10, ½)과 χ² 일치 · 황금 핀 개수 분포 = 표 · 구슬 배수 분포 · 스캐터 비율 4.47% |
| 폭포 | 판 수 ≤ 12(위반 0건), 켜진 핀 ≤ 41(위반 0건), 리트리거율, 판별 평균 지급, 라운드 분포(중앙값·10배 미만·100배 이상), 구슬 ×16 비율 |
| 분해 | 기본 + 폭포 = 합계 |
| 상한 | 5,000배 도달률(판·라운드)과 상한 on/off 차 |
| 피처 구매 | `\|구매 환수율 − 94.5\| ≤ 1pp`, 반폭 ≤ 1pp, 구매 RTP ≤ 기본 RTP + 0.3pp(`featureBuy.test.ts` 기준값 등록) |
| 회귀 | 기존 13팩 골든(`__golden__`)과 2M 수치 동일 |

### 5-6. 피처 구매

- 대표 보너스 = 구슬 폭포(`trigger: 'freeSpins'`). 진입 판(유료 판 하나) 당첨은 스캐터와 독립이라 평균 0.6475배.
- 가격 ≈ (0.6475 + 51.24) / 0.945 = **54.9배** → 반올림 단위 규칙(10 → 5 → …)에서 **55배**(구매 환수율 ≈ 94.3%, 반올림 오차 0.15pp ≤ 0.3pp). 확정: `pnpm --filter @tgslot/rtp-sim feature-buy marble-arcade --entries 60000 --cont 10 --write`.
- 모든 베팅 단계에서 55 × bet은 정수.
- 구매 판은 거절 표본 추출이라 «구매하면 스캐터 2개가 나온 진짜 판」이 그대로 재생된다(발사·스캐터 연출 동일).

---

## 6. 엔진·공용 패키지 변경 목록

원칙: 새 기능은 **새 파일**, 공용 파일은 **선택 필드로 켜지는 분기 한두 줄**만. 다른 두 신작·공통 개선 팀이 같은 파일을 고치고 있으므로 유니온·스위치·사전은 **끝에 덧붙인다**. 기존 13팩은 `pegBoard` 키가 없으므로 모든 분기가 거짓이 되어 비트 단위로 같은 경로를 탄다(골든 테스트가 지킨다).

### 6-1. `packages/slot-engine`

| 파일 | 새/수정 | 내용 |
|---|---|---|
| `src/pegPath.ts` | **새** | 순수 함수: `pegIndex(r, j)`, `pegCount(rows)`, `pathBin(path, rows)`(= popcount), `pathPegs(path, rows)`(닿는 핀 번호 10개, 줄 순), `pathPositions(path, rows)`(줄마다 j). 엔진·렌더러·rtp-sim이 같이 쓴다 |
| `src/pegBoardSchema.ts` | **새** | `pegBoard` zod 스키마 + refine(아래) |
| `src/pegBoard.ts` | **새** | `lightPegs(rng, lit, count)`(비복원 추첨), `dropMarbles(rng, lit, n, values, cap, starChance, bet)`, `spinPegBoard(math, totalBet, rng, state)`(유료·폭포 정산, 진입·리트리거·상한·carry, `SpinResult` 매핑) |
| `src/schema.ts` | 수정(추가) | `payModel` enum 끝에 `'pegBoard'`, 선택 필드 `pegBoard?`. refine: `pegBoard` ⇔ `payModel 'pegBoard'` · `rows = 1`, `reels = 폭포 구슬 수(5)` · `strips`는 릴마다 `["marble"]` 한 칸(자리표시, 쓰지 않음) · `paytable = {}` · `paylines`·`ways`·`cluster`·`mutations`·`scatter`·`wild`·`cascade`·`reelHeights`·`gamble` 금지 · 심볼은 `marble`·`star`(스캐터) 둘 · 모든 칸 값 × 최소 베팅이 정수 · `totalBetUnit` 식에 `'pegBoard'` 한 단어 |
| `src/spin.ts` | 수정(분기 2곳) | `spinUnchecked` 맨 앞: `if (math.pegBoard !== undefined) return spinPegBoard(math, totalBet, rng, state)`(frost 분기 옆). `getBetUnit`: `'pegBoard'`를 총 베팅 쪽에 |
| `src/analytic.ts` | 수정(한 줄) | `isAnalytic`: `pegBoard`면 false(정확식은 rtp-sim 새 파일이 맡음) |
| `src/featureBuySchema.ts` | 수정(한 줄) | `canTriggerFeatureBuy` `freeSpins`에 `pegBoard` |
| `src/idle.ts`, `src/evaluate.ts` | 그대로 | `pegBoard`는 이 경로를 부르지 않는다(대기 화면은 렌더러가 따로 그림). 부르는 곳이 있으면 `payModel` 가드 한 줄 |
| `src/types.ts` | 수정(추가) | §4-2 타입 |
| `src/index.ts` | 수정(추가) | 새 export |
| 테스트 | **새** `pegPath.test.ts`, `pegBoard.test.ts`, `pegBoardSchema.test.ts` | 1024 경로 전부 `pathBin = popcount`·`pathPegs`가 줄마다 한 핀·인접 줄 j 차이 0 또는 1 · 개수 표 경계(u = 44→1, 45→2, 82→2, 83→3, 95→3, 96→5) · 자리 추첨 비복원·결정론 · 배수 상한 8/16 · 맨 위 핀 켜지면 모든 구슬 ≥ ×2 · 진입 판 핀 이월 · 리트리거 +2·총 12 상한 · 라운드 5,000배 `paid` 누적 상한 · RNG 호출 수(유료 1+L+6, 폭포 13) · `replaySpin` 일치 · 골든 13/13 |

`pegBoard` 모양(초안):

```ts
pegBoard: {
  rows: 10,
  marbles: 3,
  values: [16, 2, 1, 0, 0, 0, 0, 0, 1, 2, 16],
  goldenPins: { counts: { "1": 45, "2": 38, "3": 13, "5": 4 }, cap: 8 },   // 가중 합 100
  star: { symbol: "star", chancePer10000: 447, trigger: 2 },
  falls: {
    drops: 6, marbles: 5, lightPerDrop: 3, carryEntryPins: true, cap: 16,
    values: [16, 2, 1, 0.1, 0.1, 0.1, 0.1, 0.1, 1, 2, 16],
    retrigger: 2, maxDrops: 12
  }
}
```

refine(`pegBoard`): `values.length = falls.values.length = rows + 1` · 좌우 대칭 · 개수 표 가중 합 100, 키 ≤ 10 · `max(counts) + lightPerDrop × maxDrops ≤ pegCount(rows)` · `retrigger × P(스캐터 ≥ 2 | falls.marbles) < 1`(발산 방지 보수 검사) · `maxDrops ≤ MAX_FREE_SPINS_PER_ROUND` · `cap`이 2의 거듭제곱.

### 6-2. `packages/renderer` — «핀 판» 장면(릴 없는 판)

릴 렌더러(`pixi/pixiRenderer.ts`, 3,800줄)는 **건드리지 않는다.** 진입점에서 판 종류로 갈라 새 코어를 쓴다. 새 코어는 같은 `RendererCore` 인터페이스를 구현하고, 릴 전용 메서드는 즉시 끝나는 빈 동작이다.

| 파일 | 새/수정 | 내용 |
|---|---|---|
| `src/pegBoard/layout.ts` | **새**(순수) | `pegBoardLayout({ width, height, rows, window })` → 핀 좌표 55개, 바닥 칸 사각형 11개, 발사구 위치, 핀 지름·구슬 지름, **창 위쪽 두 모서리 칩 자리**(삼각 판이라 비는 곳, §7-1). 프레임을 스테이지에 맞추는 계산은 기존 순수 함수 `computeFrameLayout`·`frameWindowRect`(`src/layout.ts`)를 그대로 불러 창 사각형을 얻는다(새로 짜지 않음). 390·430에서 칸 폭 ≥ 32/35px, 핀 ≥ 7px, 구슬 ≥ 16px를 보장(작으면 위아래 여백부터 줄임) |
| `src/pegBoard/marblePath.ts` | **새**(순수) | `marbleKeyframes(path, layout, timing)` → `[{ t, x, y, peg, kind: 'enter'·'hit'·'land' }]`. 줄 사이는 포물선(튕겨 오른 뒤 떨어짐), 핀에서 짧은 반동. **엔진 `pathPositions`를 import**해 위치를 만든다. 마지막 x = 칸 `pathBin(path)` 가운데 |
| `src/pegBoard/dropPlan.ts` | **새**(순수) | `buildDropPlan(drop, speed, reducedMotion)` → 핀 점등 순서·구슬 발사 시각·슬로모션 구간·스캐터 지연·이벤트 시각표. `compressDropPlan(plan, atMs)`(STOP). `fallsIntroPlan(litNew)` |
| `src/pegBoard/anticipation.ts` | **새**(순수) | `slowFinish(path)`: 줄 7을 지난 위치 j가 ≤ 1 또는 ≥ 7이면 마지막 두 줄 0.6배속. `starDelay(marbles, index, trigger, falls)`: 앞 구슬 중 스캐터가 정확히 trigger−1개이고 남은 구슬이 있으면 다음 발사 지연(기본 +800ms 반복, 폭포 +500ms 판당 1회, 실제 사실만) |
| `src/pixi/pegBoardCore.ts` | **새** | `RendererCore` 구현. 판 받침·핀 55개(텍스처 2장: 크롬·황금, 코드로 구움)·바닥 칸 11개(네온 칸 코드 드로잉 + 값 글자)·발사구·구슬 풀(최대 5 + 잔상). `spinTo(stops, { pegDrop })`이 계획을 재생, `showWins`는 받은 칸·구슬 강조 + 구슬별 «N배» 칩을 그 칸 바로 위에 띄움(텍스트 풀, §7-1), 켜진 황금 핀 수 칩(창 왼쪽 위 모서리), 1회성 안내(«황금 핀 5개!»·«모든 구슬 ×2», 창 오른쪽 위 모서리 0.9초), `theme.titleLogo`가 있으면 마퀴에 스프라이트 하나(§10-3), `setMode({ freeSpins })`는 금빛 배경·폭포 모드, `getCellRect(m, 0)` = 구슬 m이 들어간 칸 사각형(없으면 발사구), `endRespin`·`playFrost`·`setGardenView`는 바로 끝 |
| `src/pixi/pegBoardFx.ts` | **새** | 핀 번쩍(풀), «×2/×4/×8/×16» 딱지(텍스트 스프라이트 풀, 구슬 따라감), 칸 네온 터짐 3단, 16칸 메달 쏟아짐(기존 `particles.ts` 재사용), 발사구 분홍 깜박임, 슬로모션 비네트(가장자리 어둡게, 사선 없음) |
| `src/createRenderer.ts` | 수정(분기 1곳) | `const module = options.math.pegBoard !== undefined ? await import('./pixi/pegBoardCore.js') : await import('./pixi/pixiRenderer.js')` 형태로 코어 생성 함수만 고른다. 나머지 손잡이 코드 그대로 |
| `src/types.ts` | 수정(추가) | `SoundPreset`에 `'arcade'` · `SpinToOptions.pegDrop?: PegDropInput` · `SlotRenderer.setPegBoardView?(view)`(선택 메서드, 복원용) · `SlotRenderer.getFrameRect?()`(선택, 타이틀 공용 배치용 §10-3) · 이벤트 `pegLight { peg, index, total, falls }`, `marbleLaunch { marble, star }`, `marbleHit { marble, row, gold, multiplier }`, `marbleSlow { marble, phase }`, `marbleLand { marble, bin, win, multiplier }`, `marbleTease { phase, durationMs? }`(스캐터 지연) |
| 재사용 | 그대로 | `celebration`(큰 당첨 4단계 캔버스 버스트), `winBands`, `pixi/transitionClip.ts`(정지 그림 전환은 공통 레인 B 옵션), `pixi/particles.ts`, `pool.ts`·`textureRegistry.ts`(참조계수 수명), `motion.ts`(reduced motion) |
| 테스트 | **새** `pegBoard/layout.test.ts`, `marblePath.test.ts`, `dropPlan.test.ts`, `anticipation.test.ts` | **1024 경로 전부 «비트 → 최종 칸» 일치**(키프레임 마지막 x = 칸 가운데, 닿은 핀 = `pathPegs`) · y 단조 증가 · 슬로모션 조건 표(구슬당 7.0%) · 스캐터 지연은 사실 조건에서만 · 터보·모션 축소 · STOP 압축 결과 동일 · 시간 예산(§7-3) · `purity.test.ts`에 새 순수 파일 등록 |

메모리: 텍스처는 핀 2·구슬 3·발사구·메달·배경 2·프레임 정도(약 10장). 구슬·딱지·번쩍은 풀에서 빌려 쓰고 판 끝에 반납, 트윈은 판 끝·STOP·destroy에서 전부 kill. `diagnostics()`가 풀 크기를 보고하고 QA에서 판 50회 뒤 풀 증가 0을 본다.

### 6-3. `apps/hub`

| 파일 | 새/수정 | 내용 |
|---|---|---|
| ~~`MarbleMeter.tsx`·`MarbleResultRow.tsx`~~ | **뺌**(검수) | DOM 띠·칩 줄은 스테이지 높이를 깎아 판을 작게 만든다(§7-1 예산). 사실 표시는 캔버스 안(핀 수 칩·칸 위 «N배» 칩)으로, 폭포 판 수는 기존 WinStrip 진행 줄로 옮겼다 |
| `components/game/marble/PegBoardHelp.tsx` +css | **새** | 도움말 판·지급 그림(§11), SVG 코드 드로잉 |
| `components/game/marble/MarbleSummary.tsx` | **새** | 폭포 결과 화면 본문(§7-6). `RoundPopup`에는 props 하나 |
| `lib/marbleDirector.ts` | **새**(순수) | 렌더러 이벤트 → 진행 줄·본전 판 판정·소리 큐 매핑, STOP 처리. 단위 테스트 |
| `GameScreen.tsx` | 수정(추가) | `isPegBoard = math?.payModel === 'pegBoard'`: 버튼 문구 «떨어뜨리기», 베팅 라벨 «구슬 3개 · 베팅 30», 도움말 탭, 이벤트 연결. **진행 줄**: `freeSpinsCounter`에 `isOrderRound` 옆 분기 하나로 `marble.fallsCounter` «구슬 폭포 3/6»(WinStrip 아래 기존 자리). **본전 판**: 유료 판에서 `totalWin === totalBet`이면 당첨 단계를 `'under'`처럼 조용히(숫자만, `playWinBand` 생략) — 공용 `winBandFor`는 그대로 두고 pegBoard 분기 한 줄. 기존 분기 아래 덧붙임 |
| `store/game.ts` | 수정(추가) | `buildSpinToOptions`에 `pegDrop`(`features`의 `marbleDrop`) 한 줄 · `marble: MarbleCarry \| null`을 **서버 값**으로만 갱신 · 복원 시 `setPegBoardView?.()` |
| `components/GameCard.tsx` | 수정(한 줄) | 로비 문구 «구슬 폭포 · 황금 핀 ×2» |
| 공정성 화면(라운드 상세) | 수정(한 줄) | `marbleDrop`이 있으면 구슬별 경로 «오왼…» 표시 |
| `lib/debugPreset.ts` | 수정(추가) | 프리셋 5종 노출 조건 |
| `lib/audioArcade.ts`, `lib/bgmArcade.ts`, `lib/arcadeSfx.ts` | **새** | §9. `audio.ts`는 import 한 줄 + `RECIPES.arcade` 한 줄 + 위임 export(kraken `deepsea`·aurora `frost` 방식) |
| `lib/bgmVoices.ts` | 수정(추가) | `ARCADE_KIT` |
| `i18n/ko.ts`, `i18n/en.ts` | 수정(끝에 추가) | `marble.*`(게임 이름·구슬 이름·진행 줄(`marble.fallsCounter`)·1회성 안내·도움말·결과 화면·버튼) |

### 6-4. `packages/shared`, `packages/game-sdk`, `apps/api`, `tools`

| 파일 | 내용 |
|---|---|
| `shared/src/schemas.ts` | §4-3 (유니온·enum 끝에 덧붙임) |
| `game-sdk/src/manifest.ts`, `validate.ts` | manifest `payModel`에 `'pegBoard'`, `features`에 `pegBoard`·`marbleFalls`. 공통 개선 팀 `shortName`·`featureIntro`가 이 브랜치에 없으면 같은 이름 선택 필드로 추가(병합 때 합침). `pegBoard` 팩은 스트립 길이·라인 검사 건너뜀. **`validate.ts:182`의 `mathLines` 식에서 `pegBoard`는 cluster·anywhere처럼 0** → manifest `lines: 0`(§14). `lines: 3`으로 두면 «paylines 개수와 다르다» 오류가 난다 |
| `game-sdk/src/theme.ts` | `SOUND_PRESETS`에 `'arcade'`. `titleLogo`는 공통 레인 B 필드 — 이 브랜치에 없으면 포커·장난감 팀과 **똑같이** `titleLogo: z.string().min(1).optional()` 한 줄 + `themeAssetRefs`에 한 줄(파일 존재 검사·배포 복사)만 추가(병합 때 B 것으로 합침). 핀 판 그림은 기존 `props`(`launcher`·`marbleGold`·`medal`) |
| `apps/api/src/games/engineSpin.ts` | `toSharedFeature` 분기 1개(`marbleDrop`) |
| `apps/api/src/games/debugSpin.ts` | 프리셋 5종 판정 |
| `apps/api/src/economy/freeSpins.ts` | 요약에 `marble?` |
| `tools/rtp-sim/src/pegBoardExact.ts` | **새** — §5-4 정확식(닫힌 식 + 전수) |
| `tools/rtp-sim/src/audit/pegBoardStats.ts` | **새** — 칸 분포·황금 핀 개수·구슬 배수·스캐터·폭포 판 수·켜진 핀·판별 지급·리트리거·상한 |
| `tools/rtp-sim/src/audit/compute.ts`, `report.ts`, `report.ts`(루트) | `payModel 'pegBoard'` 라벨(배당 기준 = 총 베팅)과 통계 절 연결 |
| `tools/rtp-sim/src/tune-cli.ts` | 손잡이 6개 표시(§5-3) |
| `tools/theme-gen` | **코드 변경 없음.** 세로 캔버스 1024×1536은 이미 지원. 프레임 창은 알파 실측으로 `frameLayout` |

### 6-5. 팀 레인 (한 팀: 기획·코어·연출·아트·사운드)

| 레인 | 소유 | 공수(h) |
|---|---|---:|
| 기획(팀장, 이 문서) | 계약 동결, 수치 표, 도움말 문구, 통합 QA, 이미지 눈 검수 | 8 |
| 코어 | slot-engine 새 파일 3 + 분기, shared, API, rtp-sim(정확식·통계·튜닝), `math.json`·`manifest.json`, 감사, 피처 구매 가격 | 26 |
| 연출 | renderer 새 파일 6 + 진입점 분기, 허브 컴포넌트 2(도움말·결과 화면) + 디렉터 + 연결, 디버그, i18n | 31 |
| 아트 | `prompts.json`, 생성 12장, 프레임 알파 실측, 전환 그림 2, 타이틀 그림, celebration | 12 |
| 사운드 | `arcade` 효과음·배경음, earshot 판정, `SOUND_CHECK.md` | 8 |

```
D0  기획: 계약 동결(§4-2 타입, §6-1 스키마 모양, 렌더러 이벤트·PegDropInput, SoundPreset 'arcade', math.json v0 hidden)
D1  코어: pegPath·스키마·pegBoard 엔진·골든      연출: layout·marblePath·dropPlan(픽스처)        아트: 스타일 락 → 구슬 2·프레임
D2  코어: API·디버그·정확식·통계                 연출: pegBoardCore·Fx·진입점 분기               아트: 배경 2·발사구·메달·금구슬  사운드: 레시피
D3  코어: 파일럿 → 튜닝 3~5                      연출: 진행 줄·본전 분기·도움말·결과 화면·STOP   아트: 타이틀·전환 2·썸네일      사운드: earshot
D4  코어: 튜닝 6 → 정식 감사(샤드 4)·피처 구매    기획: 통합 e2e(390·430) + 기능별 QA 1회
D5  여유 → QA_LOG → status live 판단(리드)
```

임계 경로: **pegPath → 엔진 → 렌더러 코어(진입점 분기) → 허브 연결 → 통합 QA.** 렌더러가 가장 길다(릴 없는 첫 장면). 수학은 정확식이 많아 짧다.

---

## 7. 화면 스토리보드 (390 / 430)

### 7-1. 레이아웃

**세로 예산(검수에서 다시 냄).** 허브 스테이지(캔버스)는 390×844에서 약 **390×583**, 430×932에서 약 **430×659**다(classic-777 세로 프레임 실측, `ART_DIRECTION.md` v4.1). 1024×1536 프레임이 폭을 다 쓰면 높이 585로 스테이지를 꽉 채운다. 그래서 **DOM 띠·칩 줄을 스테이지 밖에 따로 두면 그만큼 프레임이 줄고 창 폭이 352px 밑으로 떨어져 바닥 칸 32px를 못 지킨다.** 판 밖 DOM은 기존 WinStrip·컨트롤만 쓰고, 나머지 표시는 캔버스 안 빈자리(삼각 판이라 비는 창 위쪽 두 모서리, 칸 바로 위)에 둔다.

| 요소 | 위치 | 390×844 | 430×932 |
|---|---|---|---|
| 상단 바 | 기존(헤더 제목은 `shortName`) | 44 | 44 |
| 스테이지(캔버스) | 프레임 전체 | 약 390×583 | 약 430×659 |
| 타이틀 그림 `titleLogo` | 프레임 마퀴(y 0~12.6%)에 겹쳐 얹음. 판 크기를 줄이지 않는다 | 높이 ≤ 60, 폭 ≤ 300 | ≤ 66, 폭 ≤ 330 |
| 프레임 창(유리 덮개) | **v4.1 세로 규칙**: 선언 x 1~99%·y 13~86%, 실측 목표 폭 ≥ 91% | 약 357×438 | 약 394×495 |
| 핀 수 칩 | 창 왼쪽 위 모서리(삼각 판 바깥 빈자리), 캔버스 텍스트 | «✦ 2» 22px 높이 | 24 |
| 1회성 안내 | 창 오른쪽 위 모서리, 0.9초 | «황금 핀 5개!» · «모든 구슬 ×2» | |
| 발사구 | 창 맨 위 가운데 | 36 | 40 |
| 핀 10줄 | 칸 폭 = 핀 가로 간격 | 칸 32px, 줄 간격 약 33px, 핀 8px(황금 10px + 빛 고리 16px), 구슬 18px | 칸 35px, 줄 36px, 핀 9px(황금 11px), 구슬 20px |
| 바닥 칸 11개 | 창 아래 | 352×52, 값 글자 13px 굵게 + 외곽선 | 385×56, 14px |
| 구슬별 «N배» 칩 | 그 구슬이 든 칸 바로 위(캔버스, 같은 칸 두 개면 위로 쌓음). 배당 배수만 적고 코인은 WinStrip | 11px 굵게 | 12px |
| 창 안 세로 합 | 발사구 36 + 핀 9간격 297 + 여백 20 + 칸 52 + 칩 여유 ≈ **415 ≤ 438** | | ≈ 460 ≤ 495 |
| 당첨 금액(WinStrip) | 컨트롤 위(기존 자리). 폭포 중에는 아래 진행 줄 «구슬 폭포 3/6» | | |
| 컨트롤 | 기존(피처 구매 · 떨어뜨리기 · 자동 · 베팅 ±) | | |
| 설정 | 중앙 팝업(기존) | | |

- 360px 폭 기기는 창 약 330px → 칸 30px·값 글자 12px로 줄어든다(QA 대상 아님, 레이아웃 테스트에서 칸 ≥ 28px만 확인).

```
┌───────────── 390 ─────────────┐
│ ← 로비   구슬 오락실    ⚙ ?    │ 44
│   ╔═[ 구슬 오락실 타이틀 ]═╗    │ ← titleLogo가 마퀴에 겹침
│   ║✦2       ( ◎ )   황금 핀 5개!║ ← 모서리 칩·1회성 안내(삼각 판 바깥)
│   ║            ·            ║
│   ║           · ✦           ║ ✦ 황금 핀
│   ║          · · ·          ║
│   ║            …            ║ 10줄
│   ║  4배                    ║ ← 구슬별 칩(그 칸 바로 위)
│   ║ · · · · · · · ✦ · ·     ║
│   ║[16][2][1][0][0][0][0][0][1][2][16]║ 바닥 칸
│   ╚═════════════════════════╝ 받침
│        당첨 120                 │ WinStrip
│ [피처 구매] (떨어뜨리기) [자동]  │
│        −  베팅 30  +            │
└────────────────────────────────┘
```

### 7-2. 기본 판 흐름

1. 누름 → 서버 응답(판 전체) → 이전 판 핀 불빛이 꺼진다.
2. 황금 핀 점등(1개씩 «딸깍», 5개 판은 마지막에 판 전체가 한 번 반짝 + 1회성 안내 «황금 핀 5개!»). 맨 위 핀이면 «모든 구슬 ×2». 핀 수 칩이 갱신된다.
3. 구슬 3개 발사(간격 260ms). 줄마다 핀에 닿으며 «틱», 황금 핀이면 «팅» + ×2 딱지. **딱지는 작게 붙고, 0칸에 들어가면 소리 없이 사라진다**(딱지 붙은 구슬의 89%가 0칸에 든다 — 매번 크게 띄우면 «황금 핀은 헛것»으로 학습된다). 딱지가 크게 피는 것은 값 칸에 든 순간뿐.
4. 착지마다 그 칸 위에 «N배» 칩(0칸은 칩 없음). 마지막 착지 뒤 공용 당첨 단계 연출, 큰 당첨이면 공용 4단계 오버레이.
5. **본전 판**(세 구슬 합이 정확히 베팅 1배 — 판의 14.7%, 적중의 50%): 칩 «1배»와 WinStrip 숫자만, 착지 «띵» 한 번, 당첨 단계 소리·롤업 없음(`under`와 같은 조용한 표시). 2배 이상부터 공용 당첨 단계(small 이상)를 그대로 쓴다.
6. 당첨 경로 표시: 값을 받은 구슬이 지나간 핀 10개가 짧게 차례로 빛난다(선 없음).

### 7-3. 시간 예산

| 구간 | normal | quick(×0.55) | turbo | 모션 축소 |
|---|---|---|---|---|
| 황금 핀 점등 | 200 + 80×(L−1) ms (1개 200, 5개 520) | 110~290 | 120(한꺼번에) | 한꺼번에 0 |
| 발사 간격 | 260 | 145 | 40 | — |
| 구슬 낙하(발사구 120 + 10줄 × 80 + 착지 180) | 1,100 | 605 | 500 | 0(칸에 바로 나타남, 150 페이드, 구슬 간 60) |
| 꽝 판 합계(L = 1) | **약 1.8초** | 약 1.0초 | 약 0.7초 | 약 0.4초 |
| 슬로모션(조건 충족 구슬만) | +110 | +60 | 없음 | 없음 |
| 스캐터 지연(§7-5) | 기본 +800 / 폭포 +500(판당 1회) | +450 / +275 | +250 / +150 | 0 |
| 폭포 한 판(새 핀 3 × 110 + 구슬 5개 간격 200 + 낙하 1,100 + 결과 400) | 약 2.7초 | 약 1.5초 | 약 0.9초 | 약 0.6초 |

- 기본 판 꽝 리듬은 점검의 «꽝 1.4~1.9초» 안이다.
- **폭포 라운드 평균(normal)** ≈ 판 6.23 × 2.7s ≈ 17s + 진입 안내·전환 3s + 복귀 전환 1.8s + 결과 화면 2.5s ≈ **약 24초**(quick 약 15초). 30초를 넘기면 구슬 간격부터 줄인다.

### 7-4. 속도·STOP·오토

| 상황 | 동작 |
|---|---|
| 빠름(quick) | 모든 시간 ×0.55. 슬로모션·스캐터 지연도 비례로 줄어듦 |
| 터보 | 구슬이 거의 동시에 출발(40ms 간격), 핀 소리는 황금 핀·착지만, 슬로모션 없음, 스캐터 지연 250ms |
| 낙하 중 STOP | 남은 구슬이 **같은 경로**를 25ms/줄로 빠르게 지나 착지(약 300ms), 딱지는 최종 배수로. 경로를 건너뛰어 칸에 순간이동하지 않는다(«결과가 바뀌었다» 오해 방지). 핀 점등 중 STOP이면 점등을 즉시 끝냄 |
| 두 번째 탭 | 무시 |
| 오토스핀 | 기존 규칙 그대로(피처 진입·큰 당첨·잔액 조건에서 멈춤). 폭포는 오토 중에도 자동 진행 |
| 모션 축소 | 낙하·반동·슬로모션·딱지 비행 없음. 핀 점등은 한꺼번에, 구슬은 칸에 페이드로 나타나고 딱지는 최종 배수만 |
| 폭포 진입·종료 | 결과 화면은 탭 즉시 닫힘, 자동 2.5초 |

### 7-5. 기대 연출 대응판 (릴 감속의 대응)

릴이 없으므로 «마지막 릴 감속»의 자리를 두 가지가 맡는다. 둘 다 **이미 화면에 나온 사실**에만 반응한다(`ANTICIPATION_BIGWIN.md`의 «실제 결과로만» 원칙).

| 대응판 | 조건(사실) | 연출 | 빈도 |
|---|---|---|---|
| **스캐터 지연**(릴 감속 대응) | 이 판에서 지금까지 나온 스캐터 = trigger−1(기본 1개, 폭포 1개)이고 아직 발사 안 한 구슬이 있다 | 발사구가 분홍으로 깜박이며 긴장음(`marbleTease start`), 다음 발사가 늦어진다. 그 구슬이 스캐터면 `end hit`(분홍 폭발), 아니면 `end miss`(조용히 꺼짐). **기본 판**: +800ms, 남은 구슬마다 반복(최대 2회). **폭포 판**: +500ms, **판당 1회만**(바로 다음 구슬) | 기본 판의 약 8.7%(첫 구슬이 스캐터 4.47% + 첫 구슬은 아니고 둘째가 스캐터 4.27%, 정확). 폭포 판의 16.7%(검수 MC) — 반복을 허용하면 그런 판마다 평균 2.4회 × 0.8초 = 약 +2초가 붙어 폭포가 늘어지므로 1회로 묶었다 |
| **마지막 두 줄 슬로모션**(정지 직전 크롤 대응) | 줄 7을 지난 구슬 위치 j ≤ 1 또는 ≥ 7 → 2배·16배 칸에 실제로 닿을 수 있는 자리 | 마지막 두 줄 0.6배속 + 판 가장자리 살짝 어둡게 | 구슬당 7.0%(정확: 18/256) |

- 스캐터 지연은 남은 구슬이 스캐터인지 «미리 알고» 늘이지 않는다. 앞 구슬 결과만 보고 같은 길이로 늘인다. 그래서 miss가 대부분이고 그것이 정상이다.
- 기존 공용 `anticipation` 이벤트 이름을 재사용하지 않고 `marbleTease`로 둔다(릴 번호 의미가 없어서). 허브 긴장음 큐는 기존 기대 연출 소리를 그대로 부른다.

### 7-6. 피처 진입·진행·종료

**진입**

| 시점 | 화면 | 시간 |
|---|---|---|
| 스캐터 강조 | 칸에 든 스캐터 2개가 분홍으로 맥동, 1회성 안내 «스캐터 2개!» | 700ms |
| 첫 진입 안내 | 공통 개선 `featureIntro` 한 문장 카드(처음 한 번만) | 탭 또는 2.0s |
| 진입 전환 | 정지 그림(§10-1), 덮인 동안 배경 `bgFreeSpins`·금빛 판 모드로 교체 | 약 1.8s |
| 판 이월 | 진입 판의 황금 핀이 금빛으로 다시 한 번 «딸깍» | 300ms |
| 진행 표시 | WinStrip 진행 줄 «구슬 폭포 6/6», 핀 수 칩 «✦ 2» | — |

**진행(한 판)**

| 단계 | 화면 |
|---|---|
| 새 핀 3개 | 하나씩 «딸깍» + 핀 수 칩 +1씩. 켜진 핀은 계속 빛을 머금음(진행도) |
| 구슬 5개 | 금빛 구슬이 쏟아짐(스캐터는 분홍). 황금 핀 «팅», 딱지 ×2 → ×16. ×16이 되면 구슬이 완전 금색 + 작은 별빛 꼬리. 판 후반(켜진 핀 약 20개)에는 구슬의 53%가 ×16이 되므로 ×16 자체는 «희귀한 순간»이 아니라 **판이 금빛으로 익었다는 진행 보상**으로 연출한다(소리도 점점 화음이 두꺼워지는 쪽) — 진짜 정점은 ×16 구슬이 16칸에 드는 순간(256배) |
| 판 결과 | 칸 위 «N배» 칩, WinStrip «이번 판 +N · 합계 M». 폭포 판은 베팅을 안 냈으므로 공용 규칙대로 1배 미만도 `small`(`winBandFor(paid:false)`), 연출 시간은 프리스핀 `brief` |
| 리트리거 | 스캐터 2개 → 1회성 안내 «+2판», 진행 줄 «4/8» |

**종료**

| 시점 | 화면 | 시간 |
|---|---|---|
| 결과 화면 | 테마 카드(네온 테두리): 총 획득, **«베팅의 ×41.4»**, 가장 큰 구슬(배수·칸), 켜진 황금 핀 수, 판 수 | 자동 2.5s, 탭 즉시 |
| 복귀 전환 | 정지 그림(§10-2) | 약 1.8s |
| 기본 판 | 켜진 핀이 한꺼번에 꺼지고 진행 줄이 사라진다 | 300ms |

### 7-7. 큰 당첨

공용 셀레브레이션(`theme.json celebration`)을 쓴다. 등급은 **판 정산이 끝난 뒤 한 번만**(기본 판은 세 구슬 합, 폭포는 판 합 기준. 라운드 총액은 결과 화면이 맡는다). 스킨 초안:

```json
"celebration": {
  "palette": { "core": "#fff6c9", "edge": "#ff4fa3", "glow": "#36d6ff80" },
  "particles": { "shapes": ["badge", "coin", "spark", "confetti"], "symbols": ["star"], "colors": ["#ffd84a", "#ff4fa3", "#36d6ff", "#fff6c9"], "motion": "flip", "size": 1.0 },
  "rays": { "style": "none" }, "waves": { "style": "dashed" },
  "title": { "font": "slab", "weight": 850, "stroke": 3, "strokeColor": "#140f3acc", "tracking": 0.04 },
  "tiers": { "storm": { "edge": "#36d6ff", "glow": "#ff4fa380" }, "cataclysm": { "core": "#ffffff", "edge": "#ffd84a", "glow": "#ff4fa39e", "density": 1.4 } }
}
```

메달이 뒤집히며(`flip`) 쏟아지고, 빛줄기 없이 네온 점선 고리(`dashed`)로 다른 팩(`sunburst`·`beams`·`halo`)과 구별한다. 화면을 가로지르는 사선 광택은 없다.

---

## 8. 아트 목록

### 8-1. 컨셉

**80~90년대 동네 오락실의 메달 핀볼 캐비닛**, 장난감처럼 둥근 3D 렌더. 크롬 금속·두꺼운 유리 덮개·칠한 나무 판·네온관. 허브에 없는 «레트로 아케이드» 계열.

- 팔레트: 깊은 남보라 `#140f3a`, 네온 분홍 `#ff4fa3`, 네온 하늘 `#36d6ff`, 메달 노랑 `#ffd84a`, 크림 `#fff6c9`, 크롬 회색 `#b9c2d0`.
- 시장 플링코 화면과 갈리게: **배수 그라데이션 막대·평면 삼각형 UI 금지**. 핀은 실제 금속 못, 바닥 칸은 네온 컵, 배경은 오락실 실내.
- 크로마키 주의: 심볼(구슬)에 초록 계열 금지(키 색 허용 범위). 
- **사선 광택 금지.** 유리 덮개·크롬은 대각선 반사줄이 생기기 쉽다 → `stylePrefix`·`negative` 양쪽에 «no diagonal light streak», 컨택트 시트에서 확인.
- **글자 금지**(타이틀 그림 제외). 오락실 간판은 글자 없는 네온 모양(별·하트·번개)만.

`stylePrefix` 초안:
```
Chunky toy-like 3D mobile game render of a retro 1980s neighborhood arcade, polished chrome, thick clear glass, glossy painted wood and soft glowing neon tubes, rounded friendly shapes, bold simple silhouette that reads at 64px, soft top-left key light with neon pink (#ff4fa3) and neon sky blue (#36d6ff) rim light, deep indigo (#140f3a) color story with medal yellow (#ffd84a) and cream (#fff6c9) accents, no green tones on the object, no diagonal light streaks, no lens flare, no baked-in drop shadow, premium casual mobile game asset quality —
```
`negative` 초안:
```
photorealistic photography, diagonal light streak across the image, glare stripe, blurry, watermark, signature, text, letters, numbers, random glyphs, logos, casino chips, playing cards, slot reels, gradient multiplier bar, flat vector plinko triangle, busy cluttered background, baked-in drop shadow, cropped edges, duplicate objects, people, hands
```

### 8-2. 무엇을 코드로 그리나

| 항목 | 코드 | 이유 |
|---|---|---|
| 핀 55개(크롬·황금) | **코드** | 8~11px라 생성 그림의 디테일이 의미 없다. 방사 그라데이션 + 하이라이트 점, 황금 핀은 별 모양 갓 + 빛 고리(색약 대비: 색 + 모양 + 빛) |
| 바닥 칸 11개 + 값 글자 | **코드** | 32px 폭에 숫자가 정확해야 한다(생성 그림 숫자는 틀림). 네온 테두리 3등급 색 |
| ×N 딱지, 슬로모션 비네트, 경로 핀 빛, 잔상 | **코드** | 수명이 짧고 풀로 돈다 |
| 판 받침(창 안 칠한 나무 판) | 프레임 그림 창 뒤 `reelBackdrop` 또는 코드 | 프레임 창이 투명이라 받침이 필요. 우선 코드(남보라 판 + 은은한 결) |
| 구슬·발사구·메달·배경·프레임·타이틀·전환 | 생성 | 아래 표 |

### 8-3. 자산 표 (생성 12장, 전환 2장 포함)

| 키 | 크기(원본 → 사용) | 프롬프트 초안(`stylePrefix` 뒤) | 메모 |
|---|---|---|---|
| `symbols/marble` | 1024² → 256 | a single glossy glass marble with a swirl of sky-blue and cream inside, chrome-like reflection, centered, isolated | 크로마키 |
| `symbols/star` (스캐터) | 1024² → 256 | a single glossy pink glass marble with a glowing golden five-point star suspended inside, tiny sparkles, centered, isolated | 크로마키, 일반 구슬과 실루엣은 같고 색·별로 구별 |
| `props/marbleGold` | 1024² → 256 | a single shiny solid gold marble with a soft warm glow, centered, isolated | 폭포 구슬 |
| `props/launcher` | 1024×512 → 256×128 | a small brass and chrome ball launcher funnel with a neon pink ring light, front view, centered | 발사구 |
| `props/medal` | 1024² → 128 | a single round arcade medal token, gold with an embossed star, no letters, centered | 메달 쏟아짐·큰 당첨 입자 |
| `frame` | 1024×1536 | front view of a retro arcade pin-board cabinet, thin chrome trim, slim neon tube border in pink and sky blue, a low flat empty dark marquee strip at the top (no tall arch), a very large clear rectangular glass window that almost touches the left and right canvas edges (fully transparent window area, about x 1–99%, y 13–86%), a short coin slot pedestal at the bottom, side rails thinner than 1% each, no text | **ART_DIRECTION v4.1 세로 규칙**(아치 금지·받침 짧게·창이 좌우 끝까지). 창 투명 → 알파 실측으로 `frameLayout`, 실측 폭 ≥ 91%(357px@390)가 안 나오면 다시 생성. 마퀴는 비워 두고 타이틀 그림을 얹는다 |
| `bg` | 1024×1536 | inside a cozy retro neighborhood arcade at night, rows of blurred arcade cabinets with glowing neon shapes (stars, hearts, lightning) but no letters, deep indigo ambience, soft bokeh | 키잉 안 함 |
| `bgFreeSpins` | 1024×1536 | the same arcade bathed in warm golden neon light, golden marbles bouncing in the air, festive sparkle, deep indigo shadows | |
| `thumb` | 1024² → 기존 규격 | an arcade pin-board with golden pins and a pink star marble falling, neon frame, centered composition, no text | 로비 카드 |
| `titleLogo` | 1536×448(약 3.4:1), 투명 | §10-3 | 글자 그림 |
| `transitions/enter` | 1080×1920(9:16), webp | §10-1 | 정지 그림 |
| `transitions/exit` | 1080×1920(9:16), webp | §10-2 | 정지 그림 |

스프라이트 시트: **없음**(구슬 회전은 코드로 하이라이트 고정·본체 회전, 메달 뒤집기는 `scaleX` 트윈). 텍스처 수가 적어 메모리 부담이 작다.

### 8-4. 생성·검수 절차

- `pnpm --filter @tgslot/theme-gen gen games/marble-arcade --provider codex --only <자산>`을 1~2장씩. 생성마다 `contact` 시트를 Read로 열어 눈 검수(회수 오류로 다른 자산이 들어오는지, 사선 광택, 글자, 초록).
- 프레임: 창 자동 감지를 믿지 않고 알파 투명 영역을 실측해 `frameLayout` 기록. 창 비율(약 0.81 = 폭/높이)이 판(352 × 약 415, §7-1)과 맞는지, 390에서 창 폭 ≥ 352px(칸 32px × 11)인지 확인. 생성기는 선언보다 창을 작게 그리는 버릇이 있다(classic-777 첫 시도 87.5%) — 첫 결과가 91% 미만이면 «no tall arch, short pedestal»을 더 못 박고 다시 뽑는다.
- 중단된 gen 뒤 `theme.json`에 마지막 자산만 남았는지 확인·재작성.
- 한도 소진이면 로컬 SDXL로 대체하지 않고 멈추고 남은 목록 보고.

---

## 9. 효과음·배경음 프리셋 `arcade`

### 9-1. 효과음

| 큐 | 이벤트 | 설계 | 기존과 구별 포인트 |
|---|---|---|---|
| 핀 틱 | `marbleHit gold:false` | 짧은 펄스파 블립 25ms, 줄 0→9가 펜타토닉 C5·D5·E5·G5·A5·C6·D6·E6·G6·A6(523→1,760Hz)로 올라감, 로우패스 3.2kHz, -18dB | 줄에 따라 음이 오르는 «음계 낙하»는 허브에 없음 |
| 황금 핀 | `marbleHit gold:true` | 같은 음 블립 + 삼각파 2옥타브 위 종소리 350ms 감쇠, 배수가 오를수록 한 음 위 | |
| 발사 | `marbleLaunch` | 스프링 «퐁»: 사인 스윕 600→220Hz 90ms + 짧은 노이즈 | |
| 스캐터 발사 | `marbleLaunch star:true` | 위 + 반짝 아르페지오(C6 E6 G6 C7, 40ms 간격) | |
| 스캐터 지연 | `marbleTease start/end` | 펄스 라이저(기존 기대 연출 riser 구조, `square` 520→1,040Hz, 펄스 9Hz) · hit = 분홍 화음, miss = 필터 닫힘 | |
| 착지 0칸 | `marbleLand win 0` | 낮은 «툭» 사인 180Hz 60ms | 당첨처럼 안 들리게 |
| 착지 1·2칸 | `marbleLand` | 동전 «띵딩» 2음(E6→B6). 판 합이 본전(정확히 1배)이면 이 «띵» 한 번이 그 판의 유일한 당첨 소리(§7-2) | |
| 0칸 착지한 딱지 구슬 | `marbleLand win 0, multiplier>1` | 0칸 «툭»과 같음(딱지 전용 소리 없음) | 헛 기대를 소리로 키우지 않음 |
| 착지 16칸 | `marbleLand bin 0/10` | 메달 쏟아짐: 금속성 짧은 음 12개 무작위 피치 1.2초 + 노이즈 버스트 | |
| 새 핀(폭포) | `pegLight falls:true` | «딸깍 팅» 클릭 + 고음 종, 3개면 3음 상승 | |
| 폭포 리트리거 | | 상승 아르페지오 + 짧은 팡파르 | |

- 소리 밀도: 기본 판 핀 틱 최대 30개/판 → **전역 40ms 간격 제한**, 동시 구슬 3개 넘으면(폭포) 선두 구슬만 핀 틱, 나머지는 황금 핀·착지만. 터보는 황금 핀·착지만.
- 고음 상한: 기본음 1,760Hz 이하, 배음은 로우패스로 눌러 «귀 아픈 삑»을 피한다(earshot 판정 항목).

### 9-2. 배경음

- 기본: 8비트 칩튠풍 오락실 루프, **BPM 128**, C 메이저 펜타토닉. 리드 = 사각파(듀티 25%), 베이스 = 삼각파, 하이햇 = 노이즈 짧게. 4마디 × 4 반복 변주.
- 구슬 폭포: 같은 곡 **BPM 144**, 아르페지오 층 추가, 리드 한 옥타브 위. 진입 전환 동안 크로스페이드.
- `ARCADE_KIT`(bgmVoices) — 기존 키트 중 `clockwork`(톱니 틱)·`idol`(팝)·`candy`와 가장 가까울 수 있으니 earshot으로 구별을 확인한다.

### 9-3. 판정 기록

- `earshot`으로 효과음 11종·배경음 2곡을 렌더해 수치(스펙트럼 중심·어택·길이·라우드니스)를 남기고, 기존 프리셋 중 가장 가까운 3종(`clockwork`·`idol`·`candy`)과 비교해 «구별됨»을 `docs/SOUND_CHECK.md`에 기록. 핀 음계의 고음 거슬림(2kHz 이상 에너지) 별도 측정.
- 최종 귀 판정은 사용자 몫이라고 적는다.

---

## 10. 전환 그림 2장 · 타이틀 그림

전환은 **영상 금지 — Codex 정지 그림**(세로 화면 전체를 덮는 9:16, 글자 없음, webp). `theme.json transitions`의 기존 필드(`src`·`durationMs`·`opaqueMs`)로 건다. 살짝 움직임(확대·빛)은 공통 개선 레인 B의 공용 옵션을 쓴다(없으면 정지 그대로).

### 10-1. 진입 — 동전이 들어가고 판에 금빛 불이 켜진다

- 프롬프트: «close-up of a retro arcade pin-board cabinet at the moment a gold coin drops into the coin slot, the whole pin board lighting up in warm gold, dozens of golden marbles pouring from the top like a waterfall, neon pink and sky blue tubes glowing, deep indigo shadows, vertical 9:16 full-screen composition, no text, no letters».
- 중심에 밝은 금빛(덮는 그림이 판 전환과 이어지도록), 가장자리는 어둡게.
- `"freeSpinsEnter": { "src": "transitions/enter.webp", "opaqueMs": 300, "durationMs": 1800 }`(레인 B 옵션 확정 후 조정).

### 10-2. 복귀 — 셔터가 반쯤 내려온 오락실

- 프롬프트: «a retro arcade at closing time, the metal shutter half lowered, neon lights dimming to soft pink, a few golden marbles and medals scattered on the floor glinting, calm and satisfied mood, deep indigo, vertical 9:16 full-screen composition, no text, no letters».
- `"freeSpinsExit": { "src": "transitions/exit.webp", "opaqueMs": 0, "durationMs": 1800 }`.

### 10-3. 타이틀 그림 `titleLogo`

- 투명 배경 가로형 1536×448(약 3.4:1). 글자 = manifest 한국어 제목 **«구슬 오락실»** 그대로.
- 프롬프트: «a bold retro arcade neon sign logo reading exactly "구슬 오락실" in chunky rounded Korean letters, pink neon tube outline with sky blue inner glow, small golden marbles as decorations at both ends, transparent background, centered, horizontal banner».
- 컨택트 시트에서 **글자 단위로 철자 확인**: 구·슬·(띄어쓰기)·오·락·실. 받침 «ㄹ»(슬·락·실), «ㄱ»(락) 누락·변형이 흔한 실패.
- **세 번 시도해도 틀리면**: 글자 없는 장식 배너(네온 테두리 + 구슬 장식)만 생성하고, 글자는 코드(웹폰트 굵은 둥근 고딕 + 분홍→노랑 그라데이션 + 남보라 외곽선 4px + 하늘색 바깥 빛)로 합성해 같은 파일(`theme/titleLogo.webp`)로 굽는다. 합성 스크립트는 저장소 밖 `_qa`에 두고 결과만 넣는다.
- 배치: 프레임 마퀴(y 0~12.6%, 390에서 약 73px)에 겹쳐 얹는다. 판(핀·칸) 크기는 줄이지 않는다. en 로캘은 당분간 같은 그림.
- 배치 코드: 공용 배치는 공통 레인 B 몫이지만, 핀 판은 프레임·마퀴를 **새 코어가 직접 그리는** 장면이라 이 브랜치에서는 `pegBoardCore`가 `theme.titleLogo` 텍스처를 마퀴 사각형에 스프라이트 하나로 얹는다(텍스처 등록·해제는 `textureRegistry`). 별도 임시 DOM 파일(`TitleLogo.tsx` 등)은 만들지 않는다 — 포커 팀이 같은 이름의 임시 파일을 두고 있어 병합 충돌이 난다. 병합 때 B의 공용 배치가 모든 게임에 DOM으로 얹는 방식이면 리드가 `pegBoardCore`의 스프라이트를 끄고(분기 한 줄) B 것만 남긴다. 이때 B 코드가 필요로 하는 마퀴 사각형은 `getCellRect`처럼 코어가 알려 주는 값이어야 하므로, 새 코어에 `getFrameRect()`(프레임·마퀴·창 사각형, 순수 layout 값)를 두어 B가 쓸 수 있게 한다.

---

## 11. 도움말 페이지

`PegBoardHelp`(SVG 코드 드로잉, 문체 해요체). 순서:

1. **판** — 작은 삼각 판 그림(핀 10줄, 바닥 칸 값 16·2·1·0…0·1·2·16). «구슬 3개가 핀을 튕기며 떨어져 바닥 칸 값을 받아요. 값은 베팅의 배수예요.»
2. **황금 핀** — 별 갓 핀 그림 + 구슬 딱지 ×2→×4→×8. «판마다 황금 핀이 1·2·3·5개 켜져요. 구슬이 황금 핀에 닿을 때마다 그 구슬 값이 두 배가 돼요(최대 ×8). 맨 위 핀이 켜지면 모든 구슬이 지나가요.»
3. **스캐터** — 분홍 별 구슬 그림. «한 판에 스캐터가 2개 나오면 구슬 폭포가 시작돼요.»
4. **구슬 폭포** — 금빛 판 그림 + 폭포 칸 값 줄. «구슬 5개씩 6판. 들어올 때 켜져 있던 황금 핀이 그대로 남고, 판마다 3개씩 더 켜져요. 켜진 핀은 끝날 때까지 꺼지지 않아요. 가운데 칸도 0.1배를 줘요. 구슬 값은 최대 ×16. 폭포 중 스캐터 2개면 2판 더(최대 12판).»
5. **지급 예시** — «구슬 하나가 16칸에 들어가며 황금 핀 2개를 지났다면 16 × 4 = 64배.»
6. **공정성** — «결과는 출발 전에 서버가 정해요. 구슬이 튀는 모습은 서버가 정한 길(왼쪽·오른쪽 10번)을 그대로 보여 줄 뿐이고, 누르는 때나 멈춤 버튼은 결과를 바꾸지 않아요. 라운드 기록에서 구슬마다 길을 확인할 수 있어요.»
7. **그 밖** — 피처 구매(베팅의 55배로 구슬 폭포 바로 시작), 최대 당첨 5,000배, 환수율 94.5%(허브 잭팟 별도).

i18n 키: `marble.help.board`, `marble.help.golden`, `marble.help.scatter`, `marble.help.falls`, `marble.help.example`, `marble.help.fair`, `marble.help.etc` (ko·en 같이).

---

## 12. 기능별 QA 확인표 (기능마다 한 번)

디버그 프리셋으로 상황을 만든 뒤 390×844·430×932(deviceScaleFactor 2) 헤드리스로 찍어 눈으로 본다. 시간 경과 QA는 하지 않는다.

**판·레이아웃**
- [ ] 핀 10줄 55개, 바닥 칸 11개, 값 글자가 390에서 읽힘(13px 이상), 칸 폭 ≥ 32/35px, 프레임 창 실측 폭 ≥ 352/385px
- [ ] 타이틀 그림이 마퀴에 얹히고 판 크기를 줄이지 않음, 철자 «구슬 오락실» 정확
- [ ] 판 밖 DOM은 WinStrip·컨트롤뿐, 핀 수 칩·1회성 안내가 창 위 모서리(삼각 판 바깥)에서 핀을 가리지 않음, 폭포 진입·종료 때 스테이지 리사이즈 0
- [ ] 화면에 규칙 문구가 없음(사실 표시만)

**경로·지급** (`win`, `marbleEdge`)
- [ ] 구슬 착지 칸 = 서버 `bin`, 닿은 핀 = `pathPegs(path)`(디버그 패널에 경로 표시해 대조)
- [ ] 금액 = 칸 값 × 배수 × 베팅, 칸 위 «N배» 칩 합 × 베팅 = WinStrip 금액
- [ ] 본전 판(합 1배)은 숫자·«띵» 한 번뿐, 당첨 단계 소리·롤업 없음 / 2배 판부터 공용 당첨 단계
- [ ] 딱지 붙은 구슬이 0칸에 들면 딱지가 조용히 사라짐
- [ ] 당첨 경로가 선이 아니라 핀 빛으로 보임

**황금 핀** (`marbleGold5`, `marbleTopPin`)
- [ ] 점등이 구슬 출발 전에 끝남, 5개 판 반짝 + 1회성 안내, 맨 위 핀 «모든 구슬 ×2», 핀 수 칩 = 서버 켜진 핀 수
- [ ] 딱지 ×2→×4→×8, 기본 상한 ×8에서 멈춤

**기대 연출**
- [ ] 첫 스캐터 뒤 발사 지연 + 긴장음, hit/miss 마무리가 실제 결과와 맞음, 폭포 판에서는 판당 1회·0.5초
- [ ] 슬로모션은 줄 7 뒤 위치 조건에서만(조건 아닌 구슬은 정속)

**피처 진입** (`marbleFalls`)
- [ ] 스캐터 강조 → 첫 진입 안내(처음만) → 진입 전환 그림 → 금빛 판 → 진행 줄 «구슬 폭포 6/6»
- [ ] 진입 판 황금 핀이 이월됨

**폭포 진행·종료** (`marbleRetrigger`)
- [ ] 판마다 새 핀 3개, 켜진 핀 유지, 핀 수 칩 = 서버 `lit.length`
- [ ] 구슬 5개, 상한 ×16, 가운데 칸 0.1배(폭포 판 당첨 단계는 공용 `paid:false` 규칙)
- [ ] 리트리거 +2판, 총 12 상한
- [ ] 결과 화면 값 = 서버 요약, 복귀 전환 그림 → 핀 꺼짐

**새로고침·멱등·공정성·체험판**
- [ ] 폭포 3판째에서 새로고침 → 남은 판·켜진 핀 그대로 복원
- [ ] 같은 멱등 키 재전송 → 같은 응답
- [ ] 라운드 상세에 구슬별 경로 «오왼…», 시드 공개 후 `replaySpin` 일치
- [ ] `build:demo` 미리보기(5360)에서 기본 판 10회·피처 구매 1회 정상

**속도·STOP·오토·모션 축소**
- [ ] quick·turbo 시간 예산(§7-3) 안, 터보 핀 소리 제한
- [ ] 낙하 중 STOP → 같은 경로로 빠르게 착지, 결과 동일
- [ ] 오토 10회, 피처 진입에서 멈춤
- [ ] reduced motion에서 낙하 없음·결과 동일

**큰 당첨·피처 구매·사운드·메모리**
- [ ] 큰 당첨 4단계 오버레이(디버그 `bigWin`), 스킨 색·메달 `flip`, 사선 광택 없음
- [ ] 피처 구매 시트 가격 55배, 차감 1회, 구매 판에서 스캐터 2개 연출
- [ ] `arcade` 효과음·배경음 재생, 폭포 BGM 전환
- [ ] 판 50회 뒤 `diagnostics()` 풀 증가 0, 텍스처 수 일정

**게이트**
- [ ] `pnpm -r typecheck` · `pnpm -r --no-bail test` · `pnpm pack:check` · 골든 13/13
- [ ] `pnpm --filter @tgslot/rtp-sim run audit marble-arcade --shards 4` PASS → `docs/RTP_AUDIT_marble-arcade.md`

---

## 13. 위험과 대안

| # | 위험 | 대응 / 대안 |
|---|---|---|
| R1 | 플링코는 암호화폐 카지노 대표 게임이라 «도박 게임» 인상, 시장 화면과 «비슷해 보임» | 위험도·줄 수 선택 없음, 슬롯 문법(황금 핀·스캐터·폭포)을 앞에. 문구는 «떨어뜨리기·구슬·칸»만. 그림은 오락실 캐비닛(크롬 못·네온 컵·메달), 배수 그라데이션 막대·평면 삼각형 UI 금지(§8-1) |
| R2 | 구슬이 물리처럼 보여 «조작 가능» 오해 | 도움말 공정성 문장(§11), 라운드 상세에 경로 표시, STOP도 같은 경로로 빠르게 지나감(순간이동 없음) |
| R3 | 경로 연출이 비트와 어긋남 | 물리 엔진 금지. 렌더러가 엔진 `pegPath.ts`를 import, 1024 경로 전수 «비트 → 최종 칸» 테스트 |
| R4 | 엔진·허브·API 곳곳의 «릴×행·stops 길이 = reels» 가정 | `reels = 5`, `rows = 1`로 두고 grid 폭은 이번 판 구슬 수(3·5). 코어가 `grep`으로 `stops.length`·`grid[0].length` 검사 지점을 찾아 `payModel === 'pegBoard'` 가드 한 줄씩. 대안: 유료 판도 grid를 5칸으로 맞추고 쓰지 않는 칸에 `marble`을 채움(빈칸 아님, 지급 없음) — 화면엔 안 보이므로 규칙 위반 아님. 코어가 가드 수가 5곳을 넘으면 대안으로 |
| R5 | 렌더러 `RendererCore`가 릴 전제 메서드를 많이 가짐 | 새 코어는 릴 메서드를 빈 동작으로. 허브가 부르는 것만 실제 구현(spinTo·showWins·setMode·getCellRect·resize·destroy·diagnostics). 진입점 분기는 한 줄 |
| R6 | 핀 틱 소리가 많아 귀가 피곤함 | 40ms 간격 제한, 폭포는 선두 구슬만, 고음 상한, earshot 측정(§9) |
| R7 | 가운데 0칸이 «빈칸» 불만으로 읽힘 | 값 0을 흐린 숫자로 정직하게 표시, 0칸 착지는 낮은 «툭». 폭포에서는 0.1배. 사용자가 싫다고 하면 대안: 기본 가운데 칸을 0.1배로 바꾸고 바깥 값을 낮춤(적중률 100%가 되어 게이트 10~60%를 바꿔야 하므로 리드 결정 필요) |
| R8 | 핀 8px가 작은 화면에서 안 보임, 황금 핀 색약 구별 | 핀 최소 7px 보장(레이아웃 테스트), 황금 핀은 색 + 별 갓 + 빛 고리 |
| R9 | 폭포 라운드가 길어짐 | 6판·구슬 간격 200ms, 평균 24초. 30초 넘으면 간격부터 줄임. quick 15초 |
| R10 | 타이틀 철자 실패 | 3회 실패 시 장식 배너 + 코드 글자 합성(§10-3) |
| R11 | `payModel` enum·`SoundPreset`·피처 유니온·i18n 병합 충돌(포커 팀도 enum 추가) | 전부 끝에 덧붙이는 한 단어·한 줄, 이름표(§0-3)로 리드 대조. 포커 팀 문서의 `pegDrop` 표기는 `pegBoard`로 맞춘다 |
| R12 | Codex 한도 소진 | 생성 12장으로 적음. 핀·칸·딱지는 코드라 그림 없이도 판이 돈다. 소진 시 멈추고 남은 목록 보고 |
| R13 | 피처 몫 MC 오차로 합계가 흔들림 | 마지막 손잡이가 정확식(황금 핀 개수 표)이라 감사 1회 뒤 0.1pp 단위로 바로 맞춤 |
| R14 | **«닿지 않는 황금 핀»** — 핀 55개 중 14개는 구슬이 닿을 확률 5% 미만(6개는 1% 미만: 줄 7~9 양 끝). 황금 핀 1개 판(45%)의 약 25%, 즉 **판의 약 11%가 «켜진 핀이 사실상 구석 장식»**이라 §0-2가 없애려던 «기대 없는 판»이 모양만 바꿔 남는다 | 1차는 그대로 간다: 구석 황금 핀은 «저기 가면 16칸 ×2»라는 꿈 자리이기도 하고, 5개 판·맨 위 핀이 보완한다. 첫 화면 QA에서 «구석 핀만 켜진 판»이 맥 빠지면 대안 손잡이: **자리 추첨 후보에서 도달 확률 1% 미만 6개를 뺀다**(후보 49개). 이때 H는 경로마다 `Hyp(49, |path ∩ 후보|, L)`라 경로 1024개 전수로 정확값이 그대로 나오고(닫힌 식 하나는 깨지므로 정확식은 전수 쪽만), 바깥 칸 경로의 배수가 조금 줄어 기본 몫이 내려가므로 개수 표 가중으로 다시 맞춘다. 결정은 리드 |

---

## 14. manifest `shortName` · `featureIntro`

```json
"name": { "ko": "구슬 오락실", "en": "Marble Arcade" },
"shortName": { "ko": "구슬 오락실", "en": "Marble Arcade" },
"featureIntro": {
  "ko": "스캐터 2개가 한 판에 나오면 구슬 폭포! 구슬 5개씩 6판, 켜진 황금 핀은 끝날 때까지 남아요.",
  "en": "Two Scatters in one drop start Marble Falls: 6 drops of 5 marbles, and lit golden pins stay on until the end."
}
```

manifest 나머지 초안: `id: "marble-arcade"`, `status: "hidden"`(감사 통과 뒤 리드가 live), `reels: 5`, `rows: 1`, `lines: 0`(cluster·anywhere와 같은 «라인 없음» 값 — `validate.ts`가 math 쪽 값과 같아야 한다고 검사한다. 로비 «구슬 3개» 문구는 `GameCard` i18n이 맡는다), `payModel: "pegBoard"`, `betLevels: [10, 20, 30, 50, 100, 200, 500, 1000]`, `rtpTarget: 0.945`, `rtpTotalTarget: 0.96`, `jackpotContribution: 0.015`, `auditSpins: 35000000`, `volatility: "high"`, `features: ["pegBoard", "marbleFalls", "scatter", "featureBuy"]`(game-sdk가 받는 목록에 없는 값은 끝에 추가), `sort: 15`.

---

## 15. 검수 반영 (2026-12-02, 기획서 비평)

판정: **고쳐서 진행(revised).** 핵심 구조(핀 10줄·구슬 3개·황금 핀 ×2·스캐터 2개 → 구슬 폭포, 정확식 기본 몫 + MC 폭포, 경로 비트 순수 함수 공유, 기존 13팩 무접촉 분기)는 그대로 둔다. «스핀 말고 새로운 것»에 대한 답(릴이 없는 판, 진행이 판 위 핀 상태로 보임)도 충분하고, 포커(5×5 카드)·장난감(5×5 회전) 신작과 겹치지 않으며, 상용 플링코와는 위험도·줄 수 선택이 없고 슬롯 문법·오락실 캐비닛 그림으로 갈린다. 수치는 검수 계산기(`D:/park/tgslot-wt/_qa/new-a-critic/check.mjs`, MC 200만 판)로 적중 29.33%를 재확인했다. 고친 것은 아래 8가지다.

| # | 무엇을 | 왜 |
|---|---|---|
| 1 | **세로 예산을 다시 내고 DOM 띠(`MarbleMeter`)·칩 줄(`MarbleResultRow`)을 뺐다.** 핀 수는 창 왼쪽 위 모서리 캔버스 칩, 1회성 안내는 오른쪽 위 모서리, 구슬별 결과는 칸 바로 위 «N배» 칩, 폭포 판 수는 기존 WinStrip 진행 줄(`isOrderRound` 옆 분기 하나)로(§7-1, §6-2, §6-3) | 스테이지는 390×844에서 약 390×583뿐이다(classic-777 실측). 1024×1536 프레임이 이미 그 높이를 다 쓴다. 띠 32px + 칩 28px를 판 밖에 두면 프레임이 줄어 창 폭이 352px 밑으로 내려가고, 계획의 «칸 32px»가 깨진다. 띠를 창 안에 넣는 방법도 창 높이(438px)에 안 들어갔다(발사구~칸 415px + 띠 32px). 삼각 판이라 비는 창 위쪽 모서리를 쓰면 높이를 쓰지 않는다. 덤으로 허브 새 컴포넌트가 2개 줄었다(연출 공수 34 → 31h) |
| 2 | **기본 판 띠의 규칙 문구 «스캐터 2개면 구슬 폭포»를 화면에서 뺐다**(§1-3) | 사용자 취향 «규칙은 도움말 페이지로». 화면에는 사실(켜진 핀 수·판 수)만 둔다 |
| 3 | **본전 판(합이 정확히 베팅 1배)은 축하하지 않는다**: 숫자 + 착지 «띵» 한 번, 당첨 단계 소리·롤업 없음. GameScreen pegBoard 분기 한 줄, 공용 `winBandFor`는 그대로(§7-2, §6-3, §9-1) | 칸 값이 16·2·1이라 «1~2배» 단계는 전부 정확히 1배다. 검수 MC로 **적중의 50.2%(판의 14.7%)가 본전**이다. 공용 규칙은 1배를 `small`(작은 당첨음)로 울리므로 그대로 두면 판 일곱 번에 한 번 «돈을 땄다»처럼 들린다. LDW 0%를 지키려고 0.6칸을 1칸으로 올린 기획 의도와 같은 이유다 |
| 4 | **황금 핀 딱지는 작게 붙고, 0칸에 들면 소리 없이 사라진다**(§7-2, §9-1) | 딱지가 붙는 구슬은 29.4%인데 그중 **89.1%가 0칸**에 든다. 매번 크게 띄우고 소리를 올리면 «황금 핀은 헛것»으로 학습된다. 크게 피는 것은 값 칸에 든 순간뿐 |
| 5 | **폭포 판의 스캐터 지연은 판당 1회 +500ms**(기본 판은 +800ms 반복 유지)(§7-3, §7-5, §6-2) | 폭포는 구슬이 5개다. 검수 MC로 폭포 판의 16.7%에서 지연이 걸렸고, 그런 판마다 평균 2.44회였다. 반복을 허용하면 약 +2초가 붙는다. «폭포가 늘어진다»를 막고 24초 예산을 지킨다 |
| 6 | **폭포 판 당첨 단계 서술을 공용 동작에 맞췄다**(§1-3, §7-6) | 계획은 «폭포 1배 미만은 숫자만(A3)»이라고 했다. 하지만 공용 `winBandFor`는 프리스핀 판(`paid:false`)의 1배 미만을 `small`로 올린다(손실 위장 문제는 유료 판에만 있다). 문서와 코드가 어긋나면 QA가 틀린 기대로 실패를 낸다. 또 판 후반에는 구슬의 53%가 ×16이 되므로(켜진 핀 20개) ×16을 «희귀한 정점»이 아니라 «금빛으로 익는 진행 보상»으로 다시 썼다. 정점은 ×16 구슬이 16칸에 드는 순간(256배)이다 |
| 7 | **manifest `lines: 3` → `lines: 0`**, `validate.ts` `mathLines`에서 `pegBoard` = 0(§6-4, §14) | `validate.ts:182~185`가 manifest `lines`와 math 쪽 값(cluster·anywhere는 0, 나머지는 paylines 개수)을 같게 강제한다. `lines: 3`이면 pack:check가 실패한다 |
| 8 | **프레임 프롬프트를 ART_DIRECTION v4.1 세로 규칙으로 고쳤다**(선언 창 x 1~99%·y 13~86%, 아치 금지, 받침 짧게, 실측 폭 ≥ 91%). **타이틀은 이 브랜치에서 `pegBoardCore`가 마퀴에 스프라이트로 얹는다.** 임시 DOM 파일은 만들지 않고, 공용 배치용 `getFrameRect()`를 둔다. `titleLogo` 스키마 줄은 포커·장난감 팀과 같게 한다(§8-3, §8-4, §10-3, §6-4) | 계획의 창 «x 5~95%»는 390에서 351px라 칸 32px × 11 = 352px가 안 들어간다. 생성기는 선언보다 창을 작게 그린다(classic-777 첫 시도 87.5%). 포커 팀이 임시 `TitleLogo.tsx`를 두고 있어 같은 파일을 또 만들면 병합 때 충돌한다 |

덧붙인 것: 리트리거 피처 모양(`retrigger: true`, 12판 상한에 잘려 0이면 안내 생략, §3-3). **R14 «닿지 않는 황금 핀»**도 새로 적었다. 핀 14개는 도달 확률이 5% 미만이라, 황금 핀 1개 판의 약 25%(판의 약 11%)에서 켜진 핀이 구석 장식이 된다. 1차는 그대로 가고, QA 뒤 대안 손잡이(도달 1% 미만 6개를 후보에서 빼고 전수 정확식으로 다시 맞춤)를 리드가 결정한다.

손대지 않은 것과 이유:
- 수학 수치(칸 값·개수 표·스캐터 447/10000·폭포 6판×5구슬·상한·피처 구매 55배): 검수 MC가 적중률과 분포 모양을 다시 맞혔다. 확정은 어차피 rtp-sim 감사가 한다.
- 가운데 0칸: «빈칸 심볼 금지»는 릴에 의미 없는 그림을 섞지 말라는 규칙이고, 이 판에는 섞을 심볼이 없다. 값 0을 흐린 숫자로 정직하게 적는 쪽이 맞다(R7 유지).
- 범위: 레인 공수가 약 85h(기획 8 + 코어 26 + 연출 31 + 아트 12 + 사운드 8)다. D0~D5로 한 팀이 끝낼 수 있다. 임계 경로는 렌더러 새 코어다. 줄일 곳이 필요하면 공정성 화면 경로 표시(«오왼…»)와 디버그 프리셋 `marbleTopPin`을 맨 먼저 뺀다.
- 서버 권위·복원·멱등·시드 공개·체험판: 기존 프리스핀 배관(`state_before`, `carry`, `features` jsonb)만으로 닫힌다. 기존 13팩은 `pegBoard` 키가 없어 모든 분기가 거짓이다(골든 13/13 게이트 유지).

---

## 16. 구현 계약 (코어 담당, 2026-12-02)

엔진·수학·공용 계약·API·체험판·rtp-sim을 이 절 내용대로 구현했다. 연출(렌더러·허브 UI)·아트·사운드 담당은 아래 이름을 그대로 쓴다.

### 16-1. 수학 결과 (정식 감사 `docs/RTP_AUDIT_marble-arcade.md`, 4천만 판·4샤드, 20/20 통과)

| 지표 | 값 |
|---|---|
| RTP | **94.4789%** ±0.169%p(95% CI), 잭팟 포함 95.98% |
| 기본 게임 | **64.7528%**(정확식: 닫힌 식 = 경로 1024개 전수, 차 < 1e-12), 감사 MC 64.83%(3SE 안) |
| 구슬 폭포 몫 | 약 29.8%(폭포 전용 MC 400만 라운드 평균 **51.234 ±0.021배** × 정확 진입 1/171.95) |
| 적중률 / 베팅 미만 당첨 / 본전 판 | 29.354%(정확) / 0% / 14.76% |
| 피처 진입 | 1/172.0(정확), 표본 1/172.1 |
| 폭포 평균·중앙값·상위 10%·1% | 51.33배 · 41배대 · 84배대 · 287배대, 10배 미만 0.12%, 100배 이상 6.08% |
| 폭포 판 수 | 평균 6.23, 최장 12(위반 0), 리트리거 라운드당 0.114 |
| 켜진 핀 | 라운드 끝 평균 20.5, 최대 41(구조 상한 41, 위반 0) |
| 판별 평균(1→6판) | 2.75 · 4.27 · 6.39 · 8.80 · 11.38 · 13.84배 |
| σ(판당) / n* | 5.464 / 34.7M → `manifest.auditSpins` **40,000,000**(기획 35M은 n* 아래라 올림) |
| 최대 관측 | 유료 판 703배, 폭포 라운드 894배. 5,000배 상한 도달 0 |
| 피처 구매 | **55배**, 구매 환수율 94.42% ±0.21%p(진입 6만·이어 돌리기 10), 평균 탐색 170회·0.8ms. `tools/rtp-sim/feature-buy.json` 기준값 등록 |

**튜닝:** 기획 수치(칸 값 16·2·1, 개수 표 45/38/13/4, 스캐터 447/10000, 폭포 6판×5구슬·판당 3개·×16·+2판·12판) 그대로 확정. 정확 기본 + 폭포 MC 합이 94.549%라 손잡이 6(개수 표 1%p 이동 = ±0.10%p)을 움직이면 오히려 목표에서 멀어져(약 94.45%) 쓰지 않았다.

**감사 메모:** 황금 핀 개수 분포를 χ²(α 0.001)로 재면 4천만 판 감사 시드에서 19.95(임계 16.27)로 걸렸다. 개수마다 차는 0.03%p(RTP 영향 ±0.003%p). 엔진 추첨은 스크립트 테스트(u 경계 0/44/45/82/83/95/96/99)로 고정돼 있고 다른 시드 1천만 판들은 χ² 0.2~1.7이라 감사 시드의 긴 수열 특성으로 보고, 게이트를 «개수마다 |차| ≤ max(0.1%p, 4SE), χ²는 참고»로 정했다(실서버는 판마다 새 시드라 긴 수열이 아니다).

### 16-2. math.json 모양 (`payModel: "pegBoard"`)

```json
"reels": 5, "rows": 1,
"symbols": [{ "id": "marble" }, { "id": "star", "name": { "en": "Scatter", "ko": "스캐터" }, "scatter": true }],
"strips": [["marble"], ["marble"], ["marble"], ["marble"], ["marble"]],  "paytable": {},  "round": { "maxWinCap": 5000 },
"pegBoard": { "rows": 10, "marbles": 3, "values": [16,2,1,0,0,0,0,0,1,2,16],
  "goldenPins": { "counts": { "1": 45, "2": 38, "3": 13, "5": 4 }, "cap": 8 },
  "star": { "symbol": "star", "chancePer10000": 447, "trigger": 2 },
  "falls": { "drops": 6, "marbles": 5, "lightPerDrop": 3, "carryEntryPins": true, "cap": 16,
             "values": [16,2,1,0.1,0.1,0.1,0.1,0.1,1,2,16], "retrigger": 2, "maxDrops": 12 } },
"featureBuy": { "price": 55, "trigger": "freeSpins" }
```

스키마 refine(`checkPegBoard`): `pegBoard` ⇔ `payModel 'pegBoard'`, `rows = 1`, `reels = falls.marbles`, 스트립은 일반 구슬만, `paytable = {}`, `paylines`·`ways`·`cluster`·`cascade`·`scatter`·`wild`·`gamble`·`groups`·`mutations`·`reelHeights`·다른 보너스 설정 금지, 심볼 = 일반 1 + 스캐터 1(`star.symbol`), 칸 값 길이 rows+1·좌우 대칭·값 × 베팅 정수, cap 2의 거듭제곱, `max(개수) + lightPerDrop × maxDrops ≤ 핀 수`, `retrigger × P(스캐터 ≥ trigger | 폭포 구슬 수) < 1`, `round` 필수.

### 16-3. 엔진 API (`@tgslot/slot-engine`)

| 이름 | 파일 | 용도 |
|---|---|---|
| `pegCount(rows)` `pathCount(rows)` `pegIndex(r, j)` `pegRowOf(peg)` | `pegPath.ts` | 핀 번호 = `r(r+1)/2 + j` |
| `pathBin` `pathPositions` `pathPegs` `pathDirections` (`(path, rows)`) | `pegPath.ts` | **«경로 비트 → 칸·닿은 핀»의 유일한 진실.** 렌더러 키프레임·공정성 «오왼…»은 이것만 쓴다(1024 경로 전수 테스트) |
| `evaluateMarblePath(path, rows, litSet, cap)` | `pegBoard.ts` | 순수: `{ bin, goldRows, multiplier }` |
| `verifyMarbleDrop(math, outcome)` | `pegBoard.ts` | 저장된 판 기록의 칸·배수가 다시 계산과 같은지(허브 공정성·테스트용) |
| `spinPegBoard` `drawGoldenCount` `lightPegs` `dropMarbles` `initialMarbleCarry` | `pegBoard.ts` | 엔진 내부(`spin`이 `math.pegBoard`면 자동 분기) |
| `PegBoardSchema` `checkPegBoard` `marbleTriggerChance` `maxGoldenCount` `MARBLE_STAR_SCALE` | `pegBoardSchema.ts` | 스키마·정확 진입 확률 |

**RNG 계약(테스트 고정):** 유료 판 = 개수 `nextInt(가중치 합 100)` 1회 → 자리 L회(`nextInt(꺼진 핀 수)`, 꺼진 핀 오름차순 목록의 idx번째) → 구슬마다 스캐터 `nextInt(10000) < 447` → 경로 `nextInt(1024)`. 호출 수 1 + L + 6. 폭포 판 = 새 핀 3회 → 구슬 5 × 2 = 13회. 잭팟 판정은 API가 그 뒤 1회.

### 16-4. 응답 계약 (`SpinResponse` 필드 추가 없음)

| 필드 | 핀 판에서의 뜻 |
|---|---|
| `stops` | 구슬별 경로(길이 3 = 유료 판, 5 = 폭포 판) |
| `grid` = `gridBefore` | 1행 구슬 줄 `[["marble" 또는 "star", …]]`(길이 = 이번 판 구슬 수) |
| `wins[]` | 값을 받은 구슬마다 1개: `line` = 구슬 번호, `symbol` = 구슬 id, `count` 1, `multiplier` = 칸 값 × 구슬 배수(총 베팅 배수), `win` 코인, `positions` `[[m, 0]]`. paylines가 없으니 판에 선을 그리지 말 것 |
| `totalWin` | = `marbleDrop.win` = 구슬 `win` 합 (`scatterWin` 0) |
| `features[]` | 매 판 첫 항목 `marbleDrop` + 진입·리트리거면 `freeSpins` + (드묾) `freeSpinsCapped`·`winCapped` |
| `freeSpins.carry.marble` | `{ lit: number[](오름차순), paid, bestMarble }` |
| `freeSpinsSummary.marble` | `{ litCount, bestMarble(코인), drops }` (라운드 마지막 판에만) |
| `GameSummary.pegBoard` | 로비 요약에 `true`(manifest `payModel: "pegBoard"`면) |

`marbleDrop` 피처:

```ts
{ type: 'marbleDrop',
  litBefore: number[],   // 판 시작 때 이미 켜진 핀(폭포 이월, 오름차순). 유료 판 []
  litNew: number[],      // 이번 판 새로 켠 핀(추첨 순서 = 점등 연출 순서)
  marbles: { star: boolean, path: number, bin: number, goldRows: number[], multiplier: number, win: number }[],
  stars: number, win: number, falls: boolean }
```

- 진입: 유료 판 `stars ≥ 2` → `{ type:'freeSpins', spins: 6, multiplier: 1, retrigger: false }`, `nextState.carry.marble = { lit: 진입 판 litNew(오름차순), paid: 0, bestMarble: 0 }`.
- 리트리거: 폭포 판 `stars ≥ 2` → `{ type:'freeSpins', spins: 2(상한까지 남은 수), retrigger: true }`. 12판 상한에 잘려 0판이면 `freeSpins`를 싣지 않고 `freeSpinsCapped { requested: 2, granted: 0, cap: 12 }`만 남는다(«+2판» 안내 띄우지 말 것).
- 상한: 유료 판은 판 단위, 폭포는 진입 판을 뺀 폭포 누적 `carry.marble.paid`. 넘치면 앞 구슬부터 채워 `winCapped`, 라운드 종료.
- 렌더러 이벤트(`pegLight`·`marbleLaunch`·`marbleHit`·`marbleSlow`·`marbleLand`·`marbleTease`)·`PegDropInput`·`setPegBoardView`는 연출 담당 몫(§6-2). 입력은 위 `marbleDrop`을 그대로 넘기면 된다(`marbles[].path` + `pathPositions`로 키프레임, `goldRows`로 ×2 딱지 시점).

### 16-5. 상태 복원·멱등·공정성·체험판

| 경로 | 동작(확인함) |
|---|---|
| 새로고침 | `GET /games/:id/state` → `freeSpins.left/total` + `carry.marble.lit`으로 금빛 판·켜진 핀 복원. 구슬은 판 사이에 안 남는다 |
| 멱등 재전송 | 같은 키 → 저장 라운드로 응답 재조립(바이트 동일, 엔진 재실행 없음). 라우트는 저장된 `gridBefore`가 있으면 `buildGrid`를 부르지 않게 고쳤다(핀 판 stops는 경로라 릴로 못 되살림) |
| 시드 공개 | `RoundSeedResponse.stateBefore.carry.marble` + `spin(math, bet, createSeededRng(seedInput), stateBefore)` → `stops`·`totalWin`·`litNew` 일치(테스트). 허브 기존 검증(`stops`·금액 비교)이 그대로 동작 |
| 체험판 | `build:demo` + preview(5360)에서 스핀 10회·피처 구매(1,650 = 30×55 차감)·폭포 진입 확인. 공용 스키마·`toSharedFeature`만으로 동작 |
| 개발 스택 | API 8910 + 허브 5310(`?debug=1`)에서 디버그 패널 프리셋 노출·강제 진입, 폭포 끝 요약까지 확인. 허브 화면은 렌더러·테마가 아직 없어 «그래픽을 불러올 수 없어요» 상태(스핀·피처 흐름은 정상, 기본 베팅 30·피처 구매 ×55 표시) |

hidden 팩은 공개 라우트에서 404라, 코어 QA는 저장소 밖 `GAMES_DIR=D:/park/tgslot-wt/_qa/new-a-core/games`(live 사본 + classic-777)로 API를 띄웠고, 체험판은 빌드하는 동안만 manifest를 live로 바꿨다가 hidden으로 되돌렸다. 연출 담당도 같은 방법을 쓰면 된다.

### 16-6. 디버그 프리셋 (`SpinDebugPreset` 끝에 추가, `pegBoard` 없는 게임은 409 `DEBUG_NO_MATCH`)

| 이름 | 조건 | 쓸 수 있는 때 | 허브 라벨 키 |
|---|---|---|---|
| `marbleFalls` | 유료 판에서 구슬 폭포 진입 | 라운드 밖(안이면 409) | `marbleDebugFalls` «구슬 폭포 진입» |
| `marbleGold5` | 황금 핀 최대 개수(5개) 유료 판 | 라운드 밖 | `marbleDebugGold5` |
| `marbleTopPin` | 이 판에 맨 위 핀(0번)이 켜짐 → 모든 구슬 ×2 이상 | 둘 다 | `marbleDebugTopPin` |
| `marbleEdge` | 구슬 하나가 바깥 칸(0·10, 16배) | 둘 다 | `marbleDebugEdge` |
| `marbleRetrigger` | 폭포 중 스캐터 2개로 +2판 | 라운드 중(밖이면 409) | `marbleDebugRetrigger` |
| (공용) `bigWin` | 총 베팅 10배 이상 = 큰 결과 강제 | 둘 다 | 기존 |

`win`·`lose`·`winUnder`~`winGreat`는 `marbleDrop`을 «평범한 판»으로 보므로 그대로 쓸 수 있다. 허브 `lib/debugPreset.ts`의 `MARBLE_PAID_PRESETS`·`MARBLE_ROUND_PRESETS`로 노출한다.

### 16-7. 고친 공용 파일(추가 위주, 병합 대조용)

- slot-engine: `schema.ts`(payModel enum `'pegBoard'`·`pegBoard?`·분기·`checkPegBoard`), `spin.ts`(`spinUnchecked` 첫 분기·`getBetUnit`), `analytic.ts`(`isAnalytic` false), `featureBuySchema.ts`(freeSpins에 pegBoard), `types.ts`(`MarbleRun`·`MarbleDropOutcome`·`MarbleDropTrigger`·`MarbleCarry`, `RoundCarry.marble`, 피처 유니온 끝), `index.ts`(끝에 export). 새 파일 `pegPath.ts`·`pegBoardSchema.ts`·`pegBoard.ts` + 테스트 3개.
- shared `schemas.ts`: `MarbleRunSchema`·`MarbleDropFeatureSchema`·`MarbleCarrySchema`, `RoundCarrySchema.marble`, 피처 유니온 끝, `freeSpinsSummary.marble`, 프리셋 5종, `GameSummarySchema.pegBoard`.
- game-sdk: manifest `payModel` enum `'pegBoard'`·`shortName`·`featureIntro`(공통 개선 레인과 같은 이름, `{en, ko?}`)·`toGameSummary`의 `pegBoard`, `validate.ts` `mathLines`에 pegBoard = 0. `theme.ts`(`SOUND_PRESETS 'arcade'`·`titleLogo`)는 건드리지 않았다 — 사운드·아트 담당 몫.
- api: `engineSpin.ts`(`toSharedFeature` marbleDrop), `economy/freeSpins.ts`(carry·요약), `repos/types.ts`, `games/debugSpin.ts`(프리셋·라운드 안/밖 조기 실패), `routes/games.ts`(409·`buildGrid` 지연). 새 테스트 `routes/marbleArcade.test.ts`.
- hub(타입 연결만): `DebugPanel.tsx` 라벨, `lib/debugPreset.ts` 노출, `lib/featureBuy.ts`(구매 시트 «스캐터 2개» 숫자), `i18n/ko.ts`·`en.ts` 끝에 `marbleDebug*` 5개.
- rtp-sim: 새 `pegBoardExact.ts`(닫힌 식 + 경로 전수), `audit/pegBoardStats.ts`(통계·게이트 12개·리포트 5-3절), `sampleDistribution`·`compute`·`report`·`types`·`index` 연결, `tune-cli.ts`(`--peg '{json}'` 손잡이·요약), `feature-buy-cli.ts`(대표 보너스 추정), `cascade.test.ts`(핀 판은 옛 릴 조립 비교 생략). 새 테스트 `audit/pegBoard.test.ts`.

### 16-8. 남은 것(다른 담당)

- `games/marble-arcade/thumb.webp`가 없어 `pack:check` 오류 1(아트). 테마·프롬프트 없음 경고 2.
- 허브 화면: 렌더러 핀 판 코어·진행 줄·본전 판 조용히·도움말·결과 화면(`freeSpinsSummary.marble`) — 연출. `GameCard`의 «5×1» 표기는 `GameSummary.pegBoard`로 갈라 쓰면 된다.

---

## 17. 연출 구현 계약 (연출·화면 담당, 2026-12-02)

렌더러 «핀 판» 장면·허브 화면을 이 절대로 구현했다. 아트·사운드 담당은 아래 이름을 그대로 쓴다.

### 17-1. 렌더러 (`packages/renderer`)

| 파일 | 내용 |
|---|---|
| `src/pegBoard/layout.ts`(순수) | `pegBoardLayout({ window, rows })` 핀 55개·칸 11개·발사구·모서리 칩 자리. 칸 폭 = 핀 가로 간격(390 창에서 약 33px, 430에서 약 37px). 세로가 모자라면 줄 간격 → 칸 폭 순으로 줄이고 **창 폭을 넘지 않는다**. `titleLogoRect`(마퀴 가운데, 창 위로 8px까지만 겹침) |
| `src/pegBoard/marblePath.ts`(순수) | `marbleKeyframes(path, layout, timing)`은 엔진 `pathPegs`·`pathBin`만으로 잇는다(물리 엔진 없음). 1024 경로 전수 «마지막 x = 서버 칸 가운데, 닿은 핀 = pathPegs» 테스트 |
| `src/pegBoard/anticipation.ts`(순수) | `slowFinish`(줄 8 위치에서 2배 이상 칸에 닿을 수 있을 때만, 18/256), `starTeaseDelays`(기본 판 반복 / 폭포 판 1회) |
| `src/pegBoard/dropPlan.ts`(순수) | `buildDropPlan` 시각표(점등 → 발사 → 닿음 → 착지 → 정착, 이벤트 시각순), `dropTimingProfile`(normal·quick ×0.55·turbo·모션 축소), `dropSkipRate`/`compressDropPlan`(STOP: 같은 계획을 320ms 안에 빨리 재생) |
| `src/pixi/pegBoardCore.ts` | `RendererCore` 구현. 릴 전용 메서드는 빈 동작. `showWins`는 공용 `buildPresentation`의 A단계·피처 단계만(구슬별 B단계 없음, 순환 없음), 본전 판은 경로 빛 없이 조용히. 전환은 공용 커튼·클립 계산(`transition.ts`·`transitionClip.ts`) 그대로 → 정지 그림 webp도 같은 길 |
| `src/pixi/pegBoardFx.ts` | 코드로 굽는 핀(크롬·별 갓 황금)·빛·비네트·대체 구슬/메달, `MedalBurst`(풀 + 뒤집기 트윈) |
| `createRenderer.ts` | `math.pegBoard`면 `pegBoardCore`를 동적 import(분기 한 곳). 파사드에 `setPegBoardView`·`getFrameRect` |
| `types.ts` | `SpinToOptions.pegDrop`(= `marbleDrop` 피처에서 `type` 뺀 것), `RendererOptions.pegLabels`, `Theme.titleLogo`, `PegFrameRects`, 이벤트 6종(아래) |
| `diagnostics.ts` | `pegBoard?: { marblesLive, marblesCreated, textsLive, textsCreated, medalsLive, liveTweens, lit }` — 디버그 패널에 한 줄 |

**이벤트**(사운드 담당 입력): `pegLight { peg, index, total, falls }` · `marbleLaunch { marble, star, total }` · `marbleHit { marble, row, gold, multiplier, lead }`(`lead` = 앞 구슬이 다 착지함) · `marbleSlow { marble, phase }` · `marbleLand { marble, bin, value, win, multiplier, star, index, total }` · `marbleTease { phase, durationMs?, outcome? }`. 기존 `spinEnd`·`winCycle`·`winTotal`·`featureTriggered`·`modeTransition`도 릴 게임과 같은 시점에 나간다.

**테마 키**(아트 담당): `symbols.marble`·`symbols.star`, `props.marbleGold`·`props.launcher`·`props.medal`, `background`·`backgroundFreeSpins`, `frame` + `frameLayout.window`(알파 실측), `titleLogo`(game-sdk 스키마에 선택 필드 추가, `themeAssetRefs` 포함), `transitions.freeSpinsEnter/Exit`, `celebration`. 없는 그림은 전부 코드 대체 그림으로 동작한다. `reelBackdrop.alpha: 0`이면 판 받침을 그리지 않는다.

### 17-2. 허브 (`apps/hub`)

| 파일 | 내용 |
|---|---|
| `store/game.ts` | `buildSpinToOptions`: `marbleDrop`이면 `{ pegDrop }`만 넘김. 재동기화·복원에서 `setPegBoardView({ lit: carry.marble.lit })` |
| `GameScreen.tsx`(추가 위주) | 버튼 «떨어뜨리기»/«구슬 폭포 (n)», 베팅 라벨 «구슬 3개 · 베팅», 진행 줄 «구슬 폭포 n/m», 폭포 누적 라벨, 본전 판(유료 판 합 = 베팅 1배)은 롤업·당첨 소리 없이 숫자만, 핀 판은 «합계 N» 줄 생략, 도움말 탭 «판·지급»+«공정성»(구슬별 길 «오왼…»), 복원 effect, `pegLabels` 번역 |
| `components/game/marble/PegBoardHelp.tsx`·`.css` | 도움말(판·황금 핀·스캐터·구슬 폭포·지급 예시·공정성·그 밖, SVG 판 그림), `MarblePathList` |
| `components/game/marble/MarbleSummary.tsx` | 폭포 결과(켜진 황금 핀·가장 큰 구슬·판 수). `RoundPopupView`에 `marble` prop 하나 |
| `lib/marbleDirector.ts`(순수) | `isMarbleEvent`, `isBreakEvenDrop`, `createMarbleCueGate`(핀 틱 40ms 간격·선두 구슬만·터보는 황금 핀·착지만, 0칸은 «툭») |
| `lib/arcadeSfx.ts` | 신호 → 소리. **지금은 공용 합성 소리로 자리만 잡았다** — 사운드 담당이 `audioArcade.ts` 레시피로 `playMarbleCue` 본문만 바꿔 끼운다 |
| `GameCard.tsx` | 로비 문구 «구슬 폭포 · 황금 핀 ×2»(`GameSummary.pegBoard`) |
| i18n | `marble*` 키 ko/en 끝에 추가 |

`SoundPreset 'arcade'`는 렌더러 타입에 넣으면 허브 `Record<AudioPreset, …>` 세 곳이 레시피를 요구하므로 사운드 담당이 레시피와 함께 넣는다(game-sdk `SOUND_PRESETS`와 같이).

### 17-3. 기능별 QA 1회 (개발 스택 8910/5310, 헤드리스 크롬 390×844·430×932 dpr2, 스크린샷 `D:/park/tgslot-wt/_qa/new-a-present/marble/`)

테마가 아직 없어 `theme.json`은 QA 스크립트가 요청을 가로채 자리표시 테마(구슬 2종 경로만)로 응답했다. 프레임·타이틀 배치는 자리표시 그림(창 x 1~99%·y 13~86%)으로 확인했다.

| 기능 | 결과 |
|---|---|
| 판 배치 390/430 | 핀 55·칸 11, 값 글자 판독, 칸 약 33/37px, 프레임 창 안에 들어감(430 창 폭 넘침 버그 수정 + 회귀 테스트) |
| 기본 판·착지 칸 = 서버 bin | 통과(응답 bins와 화면 일치), 같은 칸 두 구슬은 위로 쌓임 |
| 본전 판 | «1배» 칩 + 숫자만, 롤업·당첨 단계 소리 없음 |
| 황금 핀 5개·맨 위 핀 | 점등이 발사 전에 끝남, «황금 핀 5개!» 안내, 핀 수 칩 = 서버 값 |
| 16배 칸 | 메달 쏟아짐 + «16배» 칩, 큰 당첨 공용 오버레이 |
| STOP | 같은 경로를 빠르게 지나 착지(순간이동 없음) |
| 구슬 폭포 진입·진행·리트리거·종료 | 스캐터 칸 분홍 맥동 → 커튼 → 금빛 판·0.1 칸·금빛 구슬, 핀 누적(1 → 25), «+2판» 8판, 결과 화면(서버 요약), 복귀 시 핀 꺼짐 |
| 새로고침 복원(폭포 4/6) | 켜진 핀 9개·금빛 판·진행 줄 그대로 |
| 피처 구매 | 시트 55배, 구매 판에 스캐터 2개 연출 → 폭포 |
| 속도 | 꽝 판 normal 약 1.9초, quick 약 1.2초, turbo 약 0.8~1.0초(응답 대기 포함) |
| 모션 축소 | 낙하 없이 칸에 페이드로 나타남, 결과 동일 |
| 메모리 | 12판 + 폭포 한 라운드 뒤 `marbles 0/5 · texts 0/7 · medals 0 · tweens 0 · lit 0`(만든 수가 늘지 않음, 라운드 끝 0으로 복귀) |
| 게이트 | `pnpm -r typecheck` 통과, `pnpm -r --no-bail test` 통과(theme-gen codex 스냅숏 1건은 재실행 통과), `pack:check` 오류 1 = `thumb.webp` 없음(아트) |

남은 것(다른 담당): 실제 그림·`theme.json`(아트) 들어오면 한 번 더 눈 검수 · `arcade` 효과음·배경음과 earshot 기록(사운드) · 체험판 `build:demo` 통합 확인(기획 통합 QA).

# 공통 개선 구현 명세 (2026-12-02)

근거: `docs/research/POLISH_AUDIT.md`(기존 13종 검수, 공통 Top 10). 사용자 승인: «공통 개선 진행».
작업 폴더: `D:/park/tgslot-wt/review/tg-slot-hub`(브랜치 `slot/review`, 출발 `cb9ecf99`). 커밋은 리드가 마지막에 한다.

이 문서는 **명세**다. 항목마다 지금 동작(파일:줄) → 바꿀 동작 → 수치 → 화면(390/430) → 바꿀 파일 → 서버/클라 경계 → 테스트 → QA 확인표 순서로 적었다.
레인 배정은 §9, 레인별 지시문은 §10, 결정 대기는 §11이다.

---

## 0. 공통 규칙 (네 레인 모두)

- 네 레인이 **같은 폴더에서 동시에** 돈다. 신작 3팀이 다른 폴더에서 `GameScreen.tsx`·i18n·스키마·`audio.ts`·렌더러 진입점을 고치고 있다. 그래서 공용 파일은 **추가 위주**로 고친다.
  - 기존 줄을 옮기거나 정렬·이름 바꾸기를 하지 않는다. 새 키·새 필드·새 함수는 블록 끝에 붙인다.
  - i18n 새 키는 `ko.ts`·`en.ts` 맨 끝에 `// ── 공통 개선(polish) ──` 주석 아래 모은다.
  - 스키마 새 필드는 객체 정의의 맨 끝에 붙인다(`ThemeFileSchema`, `TransitionClipSchema`, `FrameLayoutSchema`, `GameManifestSchema`, `GameSummarySchema`).
- **공유 JSON(`theme.json`·`manifest.json`)은 통째로 다시 쓰지 않는다.** Edit 도구로 자기 키 주변만 바꾼다. 고치기 직전에 다시 읽는다. 다른 레인 키를 지우지 않았는지 `git diff -- <파일>`로 확인한다.
  - `theme-gen gen`은 `theme.json`을 병합해 다시 쓴다(`tools/theme-gen/src/themeWriter.ts:66` «모르는 키 보존»). laneC는 gen을 돌릴 때마다 `git diff`로 남의 키(`sound`·`stageProp`·`titleLogoLayout` 등)가 그대로인지 확인한다. 빠졌으면 다시 넣는다(checkout 금지).
- git: commit·push·merge·rebase·reset·stash·checkout 금지. `git add`도 하지 않는다. 새 파일 목록은 레인 결과 문서에 적는다(리드가 add). `pnpm pack:check`의 «git에 추적되지 않음» 오류는 **자기 레인이 새로 만든 파일**에 대해서만 허용된다. 그 밖의 오류는 고친다.
- 서버 권위: 이 명세의 모든 항목은 **클라이언트 표시**만 바꾼다. 결과·잔액·지급표·RTP는 바꾸지 않는다. `math.json`·골든·감사 문서는 손대지 않는다.
- 사용자 취향 고정값: 사선 광택 금지, 당첨 선 그리기 금지, 릴은 크게, 규칙은 도움말, 빈칸 심볼 금지, 당첨 금액은 컨트롤 위, 설정은 중앙 팝업, 연쇄는 히트→딜레이→팝, 한국어 기본(영어 사전 함께, 해요체), 쉬운 말, 트리거 심볼은 «스캐터», 실존 상용 게임 모방 금지, 메모리 최적화 병행, QA는 기능별 1회.
- 코드 스타일: 흐름은 상태 기계·**순수 계획 함수**로 나누고 계획 함수는 단위 테스트한다. 텍스처·스프라이트는 풀·참조계수로 수명 관리. 과설계·요청 밖 리팩터링 금지.
- 브라우저 확인은 필수다(§10 각 레인의 포트·폴더). Playwright MCP 도구는 쓰지 않는다. 헤드리스 크롬은 `import { chromium } from 'file:///C:/Users/parkk/AppData/Roaming/npm/node_modules/@playwright/mcp/node_modules/playwright-core/index.mjs'`, `chromium.launch({ headless: true, channel: 'chrome' })`. 뷰포트 390×844·430×932, deviceScaleFactor 2. PNG는 Read로 직접 본다. 끝나면 `browser.close()`, 띄운 서버는 `taskkill /PID <pid> /T /F`. 이미지 이름으로 종료 금지.
- 메모리: 레인마다 dev 스택·브라우저는 **한 벌만**, 쓰고 나면 바로 끈다. MC 감사 `--shards 4` 이하(이번 범위에는 감사가 필요 없다).

### 0.1 이미 끝나서 뺀 것

| 항목 | 이유 |
|---|---|
| 한복 말판 뒤 당첨 패널(P0) | 끝남. `GameScreen.tsx:1699-1702` `boardStripSettled` → «말판 합계», `:2445` band 제외 |
| 직접 주소 새로고침 기본 베팅 | 끝남(이전 작업) |
| 큰 당첨 롤업 소리·자동 닫힘 | 끝남 |
| 피처·큰 당첨 중 미션 토스트 보류 | 끝남. `GameScreen.tsx:2365-2369` `held={winCelebration !== null \|\| roundPopup !== null}` |
| 레벨업 카드 «보류» 부분(T6 앞쪽) | 이미 됨. `GameScreen.tsx:2389` `blocked={roundBusy \|\| roundPopup !== null \|\| showGambleActions \|\| freeSpins !== null}`이고 `roundBusy`(`:698`)에 `winCelebration`이 들어 있다. T6은 **위치·크기만** 남았다 |
| aurora 종료 뒤 패널 합계(T1 일부) | aurora만 이미 됨. `GameScreen.tsx:1311-1319` `frostExitTotal`이 `freeSpinsExit` 팝업 때 롤업을 라운드 합계로 맞춘다. T1은 이것을 **모든 피처 종류로 일반화**한다 |
| 트리거 심볼 «스캐터» | 끝남 |
| 로비 카드 사양 문구 | 기존 제안 A5. 이번 범위 아님 |

---

## 1. laneA — 화면·흐름

### T1. 피처 종료 뒤 당첨 패널을 라운드 결과와 맞춘다

**지금 동작**
- 당첨 패널(`WinStrip`)의 금액은 `GameScreen.tsx:1681-1687` `winStripAmount`. 라운드가 끝나면 `freeSpins`가 null이 되어 `winRollupValue`(마지막 판 롤업 값, 대개 0)가 남는다. 그래서 candy(주문)·shiba·fruit·royal·sheriff·astral·volcano·garden 종료 뒤 패널이 «0» 또는 마지막 판 값이다(`polish-shots/candy-exit.jpg`).
- 라벨은 `:1700-1729` 우선순위 사슬. aurora만 `frostRoundTotal`(`:751`, `:1311-1319`)로 «프리스핀 합계»(`auroraRoundTotalLabel`, `ko.ts:699`)와 합계를 보인다.
- 아래 줄: 라운드가 끝나면 `lineLabelSource`가 마지막 판 문구이거나 null이다. 카운터 줄은 `:1739-1741`이 커튼이 걷힐 때까지 «프리스핀 0/8»로 남긴다.
- band(«좋은 당첨 ×2.0» 같은 단계 라벨)는 `:2445`에서 말판·룰렛·리스핀 때만 지운다.
- 코인 리스핀: 정산 중 «모은 코인»(`coinRespinCollected`), 동굴에서 나오면 «당첨»으로 돌아간다(`:1693-1694`, `:1706-1709`).

**바꿀 동작**
- 새 상태 하나: `roundTotal: { kind: RoundTotalKind; amount: number; spins?: number; betMultiple?: number } | null`. `frostRoundTotal`을 대체한다(aurora 경로도 이 상태로 옮긴다).
  - `RoundTotalKind = 'freeSpins' | 'order' | 'forge' | 'garden' | 'frost' | 'coinRespin'`. 말판(«말판 합계»)·룰렛(«무대 룰렛 합계»)은 이미 맞으니 그대로 둔다.
- 켜지는 때: `roundPopup?.kind === 'freeSpinsExit'`가 되는 순간(지금 `frostExitTotal`과 같은 자리). 금액 = `roundPopup.totalWin`(서버 값). 코인 리스핀은 `respinPhase === 'done'`이고 동굴을 나온 순간(정산 합계 = 서버 `coinRespin` 지급 합).
- 꺼지는 때: 다음 스핀 시작(`:1321-1330`의 초기화 effect, 지금 `setFrostRoundTotal(null)` 자리).
- 켜져 있는 동안 세 줄이 같은 총액을 말한다.
  - 라벨: 새 키 `roundTotalLabel` = «라운드 합계» / en «Round total». 코인 리스핀은 기존 `coinRespinTotalLabel`(«코인 리스핀 합계»)을 쓴다.
  - 금액: `roundTotal.amount`. 롤업 없이 바로 그 값(종료 팝업이 이미 굴렸다).
  - band: `undefined`(단계 라벨을 띄우지 않는다. 세션 총액으로 등급을 매기지 않는다는 `RoundPopup.tsx:94-104` 원칙과 같다).
  - 아래 줄: `roundTotalLine` = «{feature} {n}회 · 베팅의 {x}배» / en «{feature} ×{n} · {x}× bet». `{feature}`는 기존 이름(프리스핀·주문 라운드·얼려 두기·정원 프리스핀·코인 리스핀). 판 수를 모르면(`freeSpinsPlayed` 없음) «{feature} 끝 · 베팅의 {x}배». 베팅 대비 배수는 `floorMultipleLabel(amount / totalBet)`(소수 첫째 자리 내림, `winTiers.ts`). 베팅 미만이면 «· 베팅의 {x}배»를 빼고 «{feature} {n}회»만.
  - 카운터 줄(«프리스핀 0/8»)은 `roundTotal`이 켜지면 숨긴다(같은 정보가 아래 줄에 있다).
- 라벨 우선순위: `roundTotal` 분기를 `:1700` 사슬의 `boardStripSettled` 바로 다음에 넣는다(`frostRoundTotal` 분기 자리 대체).
- 순수 함수로 뺀다: `apps/hub/src/game/roundTotal.ts` — `roundTotalOf(popup, context) → RoundTotal | null`, `roundTotalLineOf(total, t, totalBet) → string`. GameScreen은 부르기만 한다.

**수치**: 롤업 없음(0ms). 라벨 글꼴·위치는 지금 WinStrip 그대로.

**화면**
- 390×844, candy 주문 라운드 종료: 팝업 «획득 632» → 탭으로 닫기 → 복귀 커튼 → 패널 «라운드 합계 / 632 / 주문 라운드 10회 · 베팅의 15.8배». 다음 스핀을 누르면 패널이 비워진다.
- 430×932, kraken 리스핀 끝: 동굴을 나오면 «코인 리스핀 합계 / 4,400 / 코인 리스핀 · 베팅의 44배».
- aurora: 지금 «프리스핀 합계 / 프리스핀 0/8 / 4,055» → «라운드 합계 / 4,055 / 얼려 두기 8회 · 베팅의 81.1배».

**바꿀 파일**: `apps/hub/src/components/game/GameScreen.tsx`(상태·라벨 분기·band 조건), `apps/hub/src/game/roundTotal.ts`(신규), `apps/hub/src/i18n/ko.ts`·`en.ts`(키 2개).

**서버/클라 경계**: 금액은 서버의 `freeSpinsSummary`/종료 팝업 `totalWin`, 코인 리스핀 지급 합. 클라는 고르고 보여 주기만.

**테스트**
- `roundTotal.test.ts`: 7종(freeSpins·order·forge·garden·frost·coinRespin·null)별 라벨 키·아래 줄 문구, 베팅 미만이면 배수 생략, `freeSpinsPlayed` 없을 때 문구.
- `GameScreen.winBands.test.tsx`에 1건 추가: `freeSpinsExit` 팝업이 뜨면 band가 사라지고 금액 = `totalWin`, 다음 `phase='spinning'`에서 지워진다.
- 기존 aurora 테스트(`FrostUi.test.tsx`)의 «프리스핀 합계» 기대값을 «라운드 합계»로 갱신.

### T1b. (덧붙임) 상단 잔액은 종료 팝업을 닫을 때 최종 값으로

**지금 동작**: 판마다 릴이 서면 `reveal()`이 지갑을 서버 값으로 바꾼다(`apps/hub/src/store/game.ts:1207-1210`). 프리스핀 마지막 판도 같아서 종료 팝업이 굴러가기 전에 상단 잔액이 이미 최종 값이다(`astral-exit.jpg` 13,288, `aurora-exit-particle.jpg` 17,253). 말판은 이미 덜어 두기(`withHeldCoins` `:174`, `releaseBoardHold` `:1259-1266`)가 있다.

**바꿀 동작**
- 말판의 덜어 두기를 «라운드 덜어 두기»로 넓힌다. 프리스핀류(프리스핀·주문·화로·정원·얼림) 라운드 안의 판(`result.isFreeSpin === true`)은 `reveal()`에서 그 판의 `totalWin`을 덜어 둔 몫(`roundHeld`)에 더한다. 지갑 표시 = 서버 값 − `roundHeld`.
- 풀어 주는 때: 종료 팝업이 닫힐 때(`dismissRoundPopup` → roundFlow `popupDismissed`, 팝업 `kind === 'freeSpinsExit'`). 그 순간 지갑을 서버 값으로 되돌린다. 상단 `Odometer`가 그 차이를 굴린다(지금 컴포넌트 그대로).
- 코인 리스핀·룰렛도 같은 원칙: 트리거 판 응답 하나에 결과가 다 있으므로, 보너스 지급분을 덜어 두었다가 코인 리스핀은 동굴을 나올 때, 룰렛은 요약 카드를 닫을 때(`finishRoulette`) 푼다. 말판은 지금 동작 그대로.
- 안전망: 게임 화면을 나가면(`reset`) 즉시 풀어 서버 값으로 맞춘다. `/me` 새로고침으로 지갑이 서버 값이 되면 덜어 둔 몫을 0으로 한다(지금 `releaseBoardHold`의 `current.coins >= result.wallet.coins` 가드와 같은 방식).
- 순수 함수: `heldWalletCoins(serverCoins, held) → number`(지금 `withHeldCoins` 재사용), `roundHoldAfter(prevHeld, result) → number`. 테스트한다.

**수치**: 풀릴 때 Odometer 굴림 시간은 지금 Odometer 기본값 그대로.

**화면(390)**: aurora 8회 동안 상단 잔액은 트리거 판 뒤 값에 머문다 → 종료 팝업 «획득 4,055»가 굴러간다 → 탭으로 닫는 순간 상단 잔액이 +4,055 굴러 오른다.

**바꿀 파일**: `apps/hub/src/store/game.ts`(`reveal()`·hold·release. **`buildSpinToOptions` 함수(:363-406)는 laneB 몫이라 건드리지 않는다**), `GameScreen.tsx`(팝업 닫기에서 release 호출이 store 안에 없으면 한 줄).

**서버/클라 경계**: 서버 지갑은 그대로다. 표시만 늦춘다. 오토스핀 손실 한도·피처 구매 잔액 검사는 **서버 값**(`result.wallet.coins`)으로 계산해야 한다 — 표시용 값을 거기에 쓰지 않는지 확인한다(`GameScreen.tsx:1864`, `:2586`, `:2726`는 `wallet?.coins`를 읽는다. 라운드 중에는 피처 구매·베팅 변경이 잠겨 있어 영향이 없지만, 테스트로 고정한다).

**테스트**: store 테스트 `gameRoundHold.test.ts`(신규) — 프리스핀 3판(각 100·0·250) 뒤 표시 = 서버 − 350, 팝업 닫기 뒤 = 서버. 화면 이탈 시 즉시 서버 값. 코인 리스핀·룰렛 각 1건.

### T2. 첫 피처 진입 때 규칙 한 줄

**지금 동작**: 진입 팝업은 «프리스핀! 10회 ×2»뿐이다(`RoundPopup.tsx:203-238`, 제목·카운트·배수 배지·힌트). kraken·hanbok·idol은 진입 팝업이 없다(말판은 `board/BoardBonus.tsx:283` «말판 보너스 · 기회 5번» 배너, 룰렛은 `StageRoulette`의 `pre` 단계, 코인 리스핀은 동굴 전환).

**바꿀 동작**
- 데이터: manifest 선택 필드 `featureIntro: { ko: string; en: string }`(§8 표). `GameManifestSchema`(`packages/game-sdk/src/manifest.ts:9-38`) 끝에 `featureIntro: z.object({ ko: z.string().min(1).max(60), en: z.string().min(1).max(90) }).optional()`. `toGameSummary`(`:51-72`)가 그대로 싣고, `GameSummarySchema`(`packages/shared/src/schemas.ts:72-90`) 끝에 같은 필드를 선택으로 더한다(API·체험판 서버가 같은 함수를 쓰므로 둘 다 자동으로 실린다).
- 표시 자리
  - 프리스핀류(fruit·royal·sheriff·shiba·astral·candy·volcano·garden·aurora): **진입 팝업 안**, 카운트·배수 배지가 다 나온 뒤(`roll.phase === 'settled'`) 배지 아래·힌트 위에 한 줄. 200ms 페이드 인(모션 축소면 즉시).
  - kraken(코인 리스핀): 리스핀이 시작되는 순간(`respinPhase`가 처음 `'cave'`가 될 때) 무대 위쪽에 배너 3.5초. 탭하면 닫힌다.
  - hanbok(말판): `BoardBonus`의 진입 배너(`:283`) 아래 둘째 줄로 같은 3.5초 동안. `BoardBonus`에 `introLine?: string` prop을 더한다.
  - idol(룰렛): `StageRoulette`의 `pre` 단계 동안 바퀴 위에 한 줄(배너와 같은 모양). `StageRoulette`에 `introLine?: string` prop.
  - classic: 피처가 없어 표시할 자리가 없다. 데이터만 채운다(§11 결정 대기).
- 1회 규칙: **사용자·게임별 1회**. 저장 위치는 `localStorage` 키 `tgslot.featureIntro.v1` = `{ "<userId>": ["<gameId>", ...] }`(설정 `tgslot.settings`, 베팅 `tgslot.bet.<id>`와 같은 방식). 표시가 실제로 화면에 나온 순간 기록한다(팝업이 뜨자마자 새로고침해도 한 번은 본 것으로 친다). 읽기·쓰기 모두 try/catch, 실패하면 «매번 보이지 않음»이 아니라 «이번 세션만 1회»로 메모리에 기억한다. 기기를 바꾸면 한 번 더 보일 수 있다(서버 저장은 이번 범위 밖, §11).
- 순수 함수: `apps/hub/src/lib/featureIntro.ts` — `shouldShowFeatureIntro(seen, userId, gameId)`, `markFeatureIntroSeen(seen, userId, gameId)`, `featureIntroText(summary, locale)`. 로캘은 지금 `locale`, en 값이 없으면 ko(반대도).

**수치**
- 글자: 15px, 굵기 700, 색 `--hub-gold-light`, 줄높이 1.35, 최대 2줄, 최대 폭 280px(팝업 카드 안). 배너는 폭 `min(340px, 100% − 32px)`, 위 여백 8px, 배경 `rgba(24,18,40,0.92)`, 테두리 1px `--hub-gold-light`, 모서리 12px, 안쪽 여백 10px 14px.
- 배너 3.5초(`FEATURE_INTRO_BANNER_MS = 3500`), 페이드 아웃 200ms. 팝업 안 문장은 팝업과 함께 닫힌다(팝업 자동 닫힘 10초 규칙 그대로).
- 문장 길이: ko 40자 이하 권장(60자 상한), en 90자 상한.

**화면**
- 390, aurora 첫 진입: 스캐터 떨어짐 → «프리스핀! 8회» 카운트 → 아래에 «가장 큰 당첨 그림이 얼어서 남고, 언 칸 수가 배율이 돼요.» 두 줄 → «탭하면 닫혀요». 두 번째 진입부터는 문장이 없다. 새로고침 뒤에도 없다.
- 430, kraken 첫 리스핀: 동굴로 들어가자마자 무대 위쪽 배너 «새 코인이 하나라도 붙으면 리스핀이 다시 3번으로 채워져요.» 3.5초.

**바꿀 파일**: `packages/game-sdk/src/manifest.ts`, `packages/shared/src/schemas.ts`, `games/*/manifest.json`(이 필드만), `apps/hub/src/lib/featureIntro.ts`(신규), `RoundPopup.tsx`·`RoundPopup.css`, `board/BoardBonus.tsx`, `StageRoulette.tsx`, `GameScreen.tsx`(prop 전달·배너), `i18n` 없음(문장은 manifest 데이터).

**서버/클라 경계**: 문장은 정적 데이터. «봤음» 기록은 클라 localStorage만.

**테스트**: `featureIntro.test.ts`(1회 규칙·사용자별 분리·저장 실패 시 세션 1회·로캘 폴백). `RoundPopup.test.tsx` 1건(intro prop이 있으면 settled 뒤에만 보임). `manifest.test.ts` 1건(필드 없음 허용·길이 상한). `pack:check` 통과.

### T6. 레벨업 카드 위치·크기 (보류는 이미 됨)

**지금 동작**: 카드는 무대 위 `top: 72px`, 폭 300px(`LevelUpCard.css:14-27`), 높이 약 100px라 5×3 아닌 판(astral·aurora·classic, 창 위쪽이 무대 73~105px)에서 릴 윗줄을 3초 가린다(`sheriff-levelup.jpg`).

**바꿀 동작**
- 카드를 한 줄짜리 낮은 카드로 줄인다: 왼쪽 «레벨 업! 11 → 12», 오른쪽 «+5,000». 높이 56px 고정(위아래 여백 8px, 글자 16px/18px). 지금 들어 있는 «다음 보상·다음 해금» 줄은 카드에서 빼고 툴팁 없이 생략한다(레벨 화면에 이미 있다).
- 자리는 순수 함수 `levelUpPlacement({ windowTop, cardHeight: 56, gap: 8 })`로 정한다(`apps/hub/src/components/game/levelUpPlacement.ts` 신규).
  - `windowTop`(무대 기준 릴 창 윗변 = `slotRendererRef.current.getCellRect(0,0).y` − 렌더러 셀 간격의 절반, 화로 줄이 `railTop`을 재는 방식 그대로) − 8 ≥ 56 + 8 이면 **무대 모드**: `top = windowTop − 8 − 56`(릴 창 바로 위, 마퀴·타이틀 그림 위에 얹힘).
  - 아니면 **상단바 모드**: 화면 위 고정(`position: fixed; top: calc(4px + env(safe-area-inset-top))`), 상단바(52px)를 덮는다. 릴은 절대 가리지 않는다.
- 오토스핀 중 토스트 모드(1.6초)는 그대로.

**수치**: 카드 높이 56px, 폭 `min(320px, 100vw − 16px)`, 표시 3초(`LEVEL_UP_CARD_MS` 그대로), 팝 0.28s 그대로.

**화면**: 390 royal(창 윗변 209px) → 카드 y 145~201(마퀴 위). 390 aurora(창 윗변 92px − HUD) → 상단바 모드, 화면 맨 위 4~60px. 430 classic → T3 뒤 창 윗변이 내려오면 무대 모드.

**바꿀 파일**: `LevelUpCard.tsx`·`LevelUpCard.css`, `levelUpPlacement.ts`(신규), `GameScreen.tsx`(`windowTop` 전달 한 prop).

**서버/클라 경계**: 없음(표시만).

**테스트**: `levelUpPlacement.test.ts`(경계값 63/64/72, 상단바 모드), `LevelUpCard.test.tsx` 갱신(한 줄 레이아웃).

### T7. 종료 팝업 파티클이 글자를 덮지 않게

**지금 동작**: 카드를 파티클 위로 올리는 클래스는 얼림 결과에만 붙는다(`RoundPopup.tsx:155-156` `!entry && frost !== undefined ? 'hub-round-popup--over-fx'`, `RoundPopup.css:228-231` `z-index: 2`). 샤워는 `position: fixed; z-index: 1`(`WinCelebration.css:175-180`). 그런데 aurora 종료 팝업에서도 눈송이·별이 «4,055»와 «프리스핀 8회» 위에 그려진다(`aurora-exit-particle.jpg`) — 클래스가 있어도 덮는다. 즉 덮는 층이 샤워(z 1)가 아니거나, 쌓임 맥락이 갈라져 있다.

**바꿀 동작**
1. 원인부터 잡는다: 헤드리스 크롬에서 aurora·shiba 종료 팝업이 뜬 상태로 `document.elementsFromPoint(x, y)`를 금액 글자 중심에서 찍어 위에 오는 요소를 기록한다. 후보: (a) `WinCelebration` 안쪽의 스킨 장식(카드의 자식이라 카드 z-index와 상관없이 글자 위에 그려짐), (b) `.hub-modal`의 애니메이션 transform이 만든 쌓임 맥락에서 `position: fixed` 샤워가 카드와 다른 맥락에 묶임, (c) 렌더러 캔버스 파티클(이 경우 모달 아래라 해당 없음).
2. 고치는 규칙: **종료 팝업 전부**에서 «글자 상자(제목·금액·요약·힌트)» 위로는 어떤 파티클도 지나가지 않는다.
   - `hub-round-popup--over-fx`를 `!entry`일 때 항상 붙인다(얼림 조건 제거).
   - 원인이 (a)면 카드 안 장식에 `z-index: 0`, 글자 래퍼에 `position: relative; z-index: 1`.
   - 원인이 (b)면 샤워 레이어를 카드의 형제 중 **카드보다 앞 순서**에 두고 둘 다 같은 부모 안에서 `z-index`로 정렬(`isolation: isolate`를 부모에).
   - 무대 룰렛 요약 카드(`StageRoulette`), 말판 요약(`BoardBonus`), 코인 리스핀 정산 뒤 빅윈 오버레이도 같은 방법으로 확인한다(QA 1회씩).

**수치**: 금액 글자 상자 안 파티클 픽셀 0(스크린샷 3장, 0.3초 간격).

**바꿀 파일**: `RoundPopup.tsx`·`RoundPopup.css`, 필요하면 `WinCelebration.css`(쌓임 순서만), `StageRoulette.css`·`board/*.css`(확인 결과에 따라).

**테스트**: `RoundPopup.test.tsx` 1건(종료 팝업이면 over-fx 클래스). 시각 확인은 QA표.

### T9. 헤더 제목 한 줄 (`shortName` + 글자 크기 단계)

**지금 동작**: 제목은 `manifest.name`(`GameScreen.tsx:1658`). CSS는 두 줄까지 허용(`GameScreen.css:61-75` `-webkit-line-clamp: 2`). 390에서 제목 칸은 약 85px(상단바 390 − 여백 20 − 아이콘 3×32 − 잭팟 알약 약 80 − 지갑 알약 약 85 − 간격 24). 그래서 «로열 / 다이아몬드 777», «오로라 얼음 / 궁전», «아이돌 / 스테이지…»가 된다.

**바꿀 동작**
- manifest 선택 필드 `shortName: { ko: string; en: string }`(§8 표), `GameSummarySchema`에도 선택으로. 
- 순수 함수 `pickHeaderTitle({ full, short, availablePx, measure })` → `{ text, fontPx, ellipsis }`(`apps/hub/src/lib/headerTitle.ts` 신규).
  1. 전체 이름을 16 → 15 → 14px로 재서 한 줄에 들어가면 그것.
  2. 아니면 `shortName`을 16 → 15 → 14 → 13 → 12px.
  3. 그래도 안 되면 `shortName` 12px + 말줄임(지갑이 7자리 이상일 때의 마지막 안전망).
- `measure(text, px)`는 캔버스 `measureText`(글꼴은 제목 CSS와 같은 `font-weight 700` + `--hub-font-family`), 결과를 `text|px` 키로 캐시. `availablePx`는 제목 요소에 `ResizeObserver`.
- CSS: `-webkit-line-clamp` 제거, `white-space: nowrap`, `font-size`는 인라인 스타일로.

**수치**: 단계 16/15/14/13/12px. 줄 1개. 목표: 390·430 모두 13종 «말줄임 0»(지갑 6자리 이하 기준).

**화면**: 390 royal «로열 777»(15px 안팎), idol «아이돌 무대», aurora «얼음 궁전». 430에서는 전체 이름이 들어가는 게임은 전체 이름(classic «클래식 777», 시바 «시바 신사»).

**바꿀 파일**: `manifest.ts`, `schemas.ts`, `games/*/manifest.json`(이 필드만), `headerTitle.ts`(신규), `GameScreen.tsx`(제목 자리), `GameScreen.css`(제목 규칙).

**테스트**: `headerTitle.test.ts`(가짜 measure로 단계 선택·shortName 전환·말줄임). `manifest.test.ts`(필드 길이 상한: ko 8자, en 14자).

### T10. 헤더 아이콘 터치 44px · 도움말 문체 · 웨이 표현 · 중복 문장

**지금 동작**
- 뒤로·도움말·설정 버튼 32×32px(`GameScreen.css:33-44`).
- 합니다체 3줄: `ko.ts:82` `wildSubstitutesAll`, `:83` `wildClusterNote`, `:214` `wildSubstitutesSome`.
- 웨이즈 게임(shiba·astral·idol·aurora)에서도 `freeSpinsMultiplierRule`(`ko.ts:290`) «×2 배수는 라인 당첨과 스캐터 당첨 모두에 붙어요»가 나온다(`GameScreen.tsx:3168`).
- 같은 뜻 두 번: 웨이즈 탭에 `ruleWaysAdjacent`(`FeatureRules.tsx:41` → `ko.ts:294`)와 `waysExplainer`(`GameScreen.tsx:3056` → `ko.ts:223`)가 함께 나온다.

**바꿀 동작**
- 터치 영역: 보이는 원은 32px 그대로, 버튼에 `position: relative` + `::before { content: ''; position: absolute; inset: -6px; }`로 **44×44px**. 도움말·설정 사이만 `margin-left: 4px`를 더해 두 터치 영역이 겹치지 않게 한다(간격 4 + 4 = 8px = 6 + 6 − 4, 겹침 4px 이하). 뒤로 버튼도 같은 방식. 상단바 높이 52px 그대로라 세로 44px가 들어간다. 레이아웃 폭은 늘지 않는다(제목 칸 보존).
- 문체: `wildSubstitutesAll` «와일드는 모든 그림을 대신해요», `wildSubstitutesSome` «와일드는 {symbols} 대신 맞아요», `wildClusterNote` «와일드는 맞닿은 어느 묶음에든 들어가고, 여러 묶음에 함께 들어갈 수 있어요. 와일드만으로 이어진 묶음은 당첨되지 않아요.» en은 그대로 둔다(이미 평서).
- 웨이: 새 키 `freeSpinsMultiplierRuleWays` «×{multiplier} 배수는 웨이 당첨과 스캐터 당첨 모두에 붙어요»를 만들고 `math.payModel === 'ways'`면 그것을 쓴다.
- 중복: 웨이즈 게임은 `payRules`에서 `ruleWaysAdjacent`를 빼고 `waysExplainer`만 남긴다. `waysExplainer`를 «{base}가지 웨이 — 1번 릴부터 이웃한 릴에 같은 그림이 이어지면 당첨이에요. 릴 안 위치는 상관없어요.»로 바꾼다(두 문장의 뜻을 하나로). `bothWays` 게임(`FeatureRules.tsx:41` 조건 밖)은 지금 그대로.

**수치**: 터치 44×44px, 보이는 원 32px.

**바꿀 파일**: `GameScreen.css`, `ko.ts`·`en.ts`, `GameScreen.tsx:3168` 근처(키 선택), `FeatureRules.tsx`(웨이즈 분기).

**테스트**: `FeatureRules.test.ts` 갱신(웨이즈 게임 payRules에 ruleWaysAdjacent 없음). `i18n.test.ts`(ko 값에 «니다» 없음 — 정규식 검사 1건 추가).

### 게임별 화면 항목 (laneA)

| 항목 | 지금 | 바꿀 것 | 파일 |
|---|---|---|---|
| garden 프리스핀 막대·문구 | `GardenMeter.tsx:30-36` 문구 `toNext`, 막대 `fill`(`store/garden.ts:86-107`). 검수에서 막대 절반·문구 «10칸»으로 어긋나 보였다(`garden-free.jpg`) | 개발 스택 `freeSpins` 프리셋으로 재현하고 `view{size,popped,thresholds,round}`를 기록. 불변식 `fill === 1 − toNext / span`(같은 start·target에서 계산)을 테스트로 고정. 라운드가 `minStartSize`(5)로 시작해 `popped < start`인 경우와 CSS 폭 전환(`transition`)이 문구보다 늦는 경우를 둘 다 확인하고, 원인 쪽을 고친다(막대 폭 전환은 200ms 이하, 문구와 같은 프레임에 갱신) | `GardenMeter.tsx`·`.css`, `store/garden.ts`, `garden.test.ts` |
| idol 도움말 목록 여백 | 무대 룰렛 탭 «기본 규칙» 글머리가 왼쪽에서 잘리고 «특별한 심볼» 제목에 붙는다(`idol-help-roulette.jpg`) | 목록 `padding-left: 1.2em`, 목록 아래 `margin-bottom: 12px` | `RouletteHelp.tsx`의 CSS(또는 `StageRoulette.css`의 도움말 규칙) |
| sheriff 두 배 도전 안내 | 패널 문구 `gamblePendingWinLabel`(`ko.ts:230`) «받거나 두 배 도전을 할 수 있어요». 스핀을 누르면 서버가 대기 금액을 자동으로 받는다(`store/game.ts:997-1010`, 확인함) | 아래 줄에 «그냥 스핀하면 자동으로 받아요» / en «Spin again to collect automatically» 한 줄(새 키 `gambleAutoCollectHint`). 받기·두 배 버튼 줄은 그대로 | `ko.ts`·`en.ts`, `WinStrip.tsx`(또는 GameScreen의 gambleActions 문구 자리) |

---

## 2. laneB — 렌더러·리듬·성능

### T5. 연쇄 게임 베팅 미만 판 리듬 · 화산 프리스핀 · 얼려 두기 한 회

**지금 동작**
- 연쇄 한 단계 = 강조(히트 뒤 딜레이) → 팝 → 낙하. 보통 속도 `CASCADE_PHASE_MS.normal = { highlightMs: 900, popMs: 300, dropMs: 420 }`(`packages/renderer/src/constants.ts:511-516`), 3단계부터 ×0.85(`:518-522`), `cascadeStepDurations`(`cascade.ts:85-96`). 판의 금액 크기와 상관없이 같다. candy 베팅 미만 판 4.2~4.5초(5판 중 4판), volcano 4.6초.
- 프리스핀에서도 같은 표(`buildSpinToOptions`가 `fast: true`만 넘기고 연쇄 표는 안 바뀐다, `store/game.ts:388`).
- 얼려 두기(aurora): `FROST_TIMING.normal = { introGlowMs 120, introHoldMs 160, introFreezeMs 240, stepMs 640, endMs 900, endQuietMs 300, auroraMs 700, palaceMs 900, meltMs 350 }`(`frost.ts:56-60`), 4단계까지 줄이지 않음(`FROST_STEP_FULL_UNTIL = 4`, `:67`). 한 회 약 9초(8회 73초).

**바꿀 동작**
- `SpinToOptions`(`types.ts:386-435`) 끝에 `cascadePace?: number`(0.4~1, 기본 1)를 더한다. `CascadePlanOptions`(`cascade.ts:153-157`)에도 `pace?: number`. `cascadeStepDurations`에 `pace`를 받아 **강조(딜레이)와 낙하만** 줄인다. 팝은 그대로(«히트 한 번 → 딜레이 → 팝» 순서와 팝의 손맛 보존).
  - 강조 = `round(base.highlightMs × scale × pace)`, 낙하 = `round(base.dropMs × scale × (0.5 + 0.5 × pace))`, 팝 = 그대로.
- 정원(`garden.ts`의 단계 계획)도 같은 `pace`를 받는다(강조·낙하만).
- 허브(`buildSpinToOptions`, `store/game.ts:363-406`)가 `pace`를 고른다(순수 함수 `cascadePaceFor(result)`를 같은 파일에 두고 테스트):
  - 베팅 미만(`0 < totalWin < totalBet`, 유료 판) → **0.5**(딜레이 절반).
  - 프리스핀 판(`isFreeSpin`)이고 연쇄 팩 → **0.7**(보통과 터보의 중간쯤: 강조 900→630).
  - 둘 다면 작은 값(0.5). 그 밖에는 키를 넣지 않는다(기존 호출 «옵션 없음» 유지).
  - 빠름·터보에서는 행 자체가 이미 짧으므로 같은 배율을 곱하되 강조 하한 120ms.
- 얼려 두기 한 회 목표 **5~6초**(보통 속도, 8회 평균). 먼저 한 회를 쪼개 잰다(릴 정지·당첨 표시·얼림 인트로·단계·끝 연출·허브 칸 수 표시, `performance.mark`로). 그다음 아래 값으로 줄이고 다시 잰다:
  - `normal.stepMs 640 → 420`, `FROST_STEP_FULL_UNTIL 4 → 2`, `endMs 900 → 600`, `auroraMs 700 → 500`, `meltMs 350 → 250`.
  - **겹치기**: 단계 n+1의 회전 시작을 단계 n의 얼림 애니메이션 60% 지점으로 당긴다(지금은 끝난 뒤). 계획 함수 `buildFrostPlan`(`frost.ts:165-249`)에 `overlap: 0.4`를 넣고 `totalMs`를 그에 맞게 계산. 터보·빠름도 같은 겹침.
  - 그래도 6초를 넘으면 프리스핀 판의 당첨 표시(`showWins` hold)를 그 판 band 기준 hold의 0.6배로.

**수치(목표)**
| 대상 | 지금 | 목표 |
|---|---|---|
| candy 베팅 미만 판(연쇄 1~2단) | 4.2~4.5초 | 3.0초 이하 |
| volcano 베팅 미만 판 | 4.6초 | 3.2초 이하 |
| garden 베팅 미만 판 | 3.0초 | 2.4초 이하 |
| volcano 프리스핀 한 회 | 약 4.9초(15회 73초) | 3.6초 이하(15회 55초 이하) |
| aurora 얼려 두기 한 회 | 약 9초 | 5~6초 |
| 연쇄 12단 합(보통) | 13초 상한(테스트 고정) | 그대로(pace 1일 때) |

**화면**: 390 candy, 베팅 40, 당첨 24(베팅 미만) 연쇄 1단: 릴 정지 → 묶음 강조 0.45초 → 팝 0.3초 → 낙하 0.32초 → 끝. 보통 당첨(베팅 이상)은 지금 그대로 0.9초 강조.

**바꿀 파일**: `packages/renderer/src/types.ts`(SpinToOptions 끝), `cascade.ts`, `garden.ts`(단계 길이만), `frost.ts`, `constants.ts`(FROST 값), `pixi/pixiRenderer.ts`(`planCascades` `:1996-2012`에서 pace 전달, 얼림 겹침 재생), `apps/hub/src/store/game.ts`의 `buildSpinToOptions`만.

**서버/클라 경계**: 결과·단계 목록은 서버 그대로. 길이만 클라.

**테스트**: `cascade.test.ts`(pace 0.5에서 강조 절반·팝 동일·12단 합 상한 유지), `garden.test.ts`(pace), `frost.test.ts`(겹침 시 totalMs, 단계 순서 불변, STOP 압축 그대로), `game.test.ts`의 `buildSpinToOptions`(베팅 미만 → 0.5, 프리스핀 → 0.7, 아무것도 없으면 undefined 유지).

### T8. 대기 화면 생동감 (무대 소품 루프)

**지금 동작**: 대기 중 움직임은 배경 반짝임 6~10개뿐(`pixi/ambient.ts`, `pixiRenderer.ts:3591-3620`, `SPARKLE_*` `constants.ts:177-192`). 1.5초 간격 두 프레임 차이 0.36%(sheriff)~1.35%.

**바꿀 동작**
- `theme.json` 새 선택 키 `stageProp`(스키마는 `ThemeFileSchema` 끝, 렌더러 `Theme`에도 전달):
  ```json
  "stageProp": { "preset": "fall", "shape": "petal", "area": "full", "colors": ["#ffc4d6", "#ffffff"], "count": 16, "speed": 1 }
  ```
  - `preset`: `bulbs`(줄지어 놓인 전구가 차례로 켜짐) · `fall`(위에서 떨어짐: 꽃잎·눈·색종이·잎) · `rise`(아래에서 떠오름: 거품·불티·등불빛·반딧불) · `drift`(옆으로 굴러감: 회전초+먼지) · `twinkle`(제자리 반짝임+세로 빛기둥 천천히 숨쉬기) · `sweep`(위에서 내려오는 조명 원뿔이 좌우로 천천히 흔들림, **세로 원뿔이며 화면을 가로지르는 사선 광택이 아님**).
  - `shape`: `petal`·`flake`·`dot`·`bubble`·`ember`·`bulb`·`tumbleweed`·`cone`. 전부 캔버스로 그린다(Codex 그림 없음).
  - `area`: `full`(캔버스 전체) · `aboveFrame` · `belowFrame` · `frameTop`(마퀴 윗선을 따라, `bulbs` 전용) · `line`(`points`: 프레임 분수 좌표 `[x1,y1,x2,y2]`로 직접 지정).
  - `count` 4~24, `speed` 0.5~2, `colors` 1~3개.
- 층: 소품은 **배경 위·프레임 아래** 새 컨테이너(`stagePropLayer`)에 둔다. 그러면 프레임 그림과 릴 창 뒤 패널(`reelBackdrop`)이 자연히 가려 릴 위로는 아무것도 지나가지 않는다. `bulbs`·`frameTop`만 프레임 위에 두되 창 사각형(여유 4%) 안에는 놓지 않는다.
- 계획은 순수 함수(`packages/renderer/src/stageProps.ts` 신규): `planStageProps(spec, rects, random) → { sprites: PropSprite[], cycleMs }`, `stagePropFrame(plan, tMs) → 위치·알파·회전`. 재생은 `pixi/stageProps.ts`(신규)가 `app.ticker` 콜백 하나로 돌린다(입자마다 GSAP 트윈을 만들지 않는다, 매 프레임 할당 0).
- 수명: 레이아웃이 바뀌면 다시 계획(지금 `startAmbient`와 같은 자리), `destroy()`와 모드 전환에서 정리. 모션 축소면 만들지 않는다. 탭이 숨으면 ticker가 rAF를 따라 멈춘다.
- 진단(`diagnostics.ts`)에 `stageProp?: { sprites: number; textures: number }`를 더한다(R1 메모리 점검이 읽는다).

**수치**
- 메모리 상한: 게임당 캔버스 텍스처 1장, 한 변 64px 이하(`bulb`·`dot`은 32px). 스프라이트 24개 이하(처음에 만들고 재사용). 프레임당 할당 0.
- 생동감 목표: 대기 화면 1.5초 간격 두 프레임의 변화 픽셀 비율 **2.0% 이상, 8% 이하**(측정법은 감사와 같게: 390×844 DPR2 스크린샷, 채널 차 합 > 24인 픽셀 비율, 상단바·컨트롤 영역 제외).
- 알파 상한 0.85, 크기 6~18px(css), 떨어짐 속도 화면 높이를 6~10초에 지나감(`speed 1`).

**게임별 값(초안, laneB가 화면을 보고 확정)** — sheriff·shiba·volcano를 먼저, 그다음 나머지.
| 게임 | preset / shape | area | 색 | count |
|---|---|---|---|---|
| sheriff-sixgun | drift / tumbleweed + dot(먼지) | belowFrame | #b98a52, #e8c99a | 회전초 2 + 먼지 12 |
| shiba-shrine | fall / petal | full | #ffc4d6, #ffffff | 16 |
| volcano-forge | rise / ember | belowFrame | #ff7a2e, #ffd36b | 18 |
| classic-777 | bulbs / bulb | frameTop(T3 새 프레임 기준) | #ffe7a3 | 12 |
| fruit-fiesta | fall / dot(색종이) | aboveFrame | #ff6b6b, #ffd34d, #6bd66b | 14 |
| royal-diamond-777 | twinkle / dot + 세로 빛기둥 2 | aboveFrame | #8fe3f2, #ffffff | 10 |
| astral-clocktower | twinkle / dot(별) | full | #f4d98a, #ffffff | 14 |
| candy-cluster-pop | rise / bubble(사탕 거품) | full | #ffb3d9, #b3e6ff | 12 |
| kraken-cove | rise / bubble | full | #bff4ff | 14 |
| hanbok-night-market | rise / dot(등불빛, 천천히) | aboveFrame | #ffb347, #ffd88a | 10 |
| idol-stage-live | sweep / cone 2개 | aboveFrame | #ff7ad9, #7ad7ff | 2 |
| greenhouse-garden | rise / dot(반딧불, 좌우로 흔들림) | full | #f6ff9e | 12 |
| aurora-ice-palace | fall / flake | full | #ffffff, #d8f3ff | 16 |

**화면**: 390 sheriff 대기: 받침 아래 흙길을 회전초 하나가 9초에 걸쳐 굴러가고 먼지가 뒤에 흩어진다. 판 위로는 아무것도 지나가지 않는다.

**바꿀 파일**: `packages/game-sdk/src/theme.ts`(StagePropSchema·ThemeFileSchema 끝), `packages/renderer/src/theme.ts`(parseTheme 전달), `types.ts`(Theme 타입), `stageProps.ts`(신규)·`pixi/stageProps.ts`(신규)·`pixi/pixiRenderer.ts`(층·수명)·`diagnostics.ts`, `games/*/theme/theme.json`의 `stageProp` 키만.

**테스트**: `stageProps.test.ts`(개수 상한·창 금지 구역·결정론 난수·cycle 반복), `theme.test.ts`(스키마 범위), `diagnostics` 1건(소품 스프라이트 수), memory-smoke(R1)에서 게임 전환 뒤 소품 텍스처 0으로 돌아오는지.

### T11(배치 코드). 릴 프레임 위 게임 타이틀 그림

**지금 동작**: 제목 그림 자리가 없다. 6종(classic·fruit·royal·sheriff·shiba·astral) 프레임에는 영어 제목이 그림에 박혀 있다(`_qa/review-spec/frames.jpg`). 나머지 7종은 글자 없음.

**바꿀 동작**
- `theme.json` 선택 키: `titleLogo`(투명 배경 가로형 그림 경로, 약 3:1~4:1)와 선택 `titleLogoLayout: { cy?: number; w?: number; bottomGap?: number }`.
  - `cy`: 그림 중심의 세로 위치(프레임 이미지 높이에 대한 분수). 없으면 자동.
  - `w`: 그림 폭(릴 창 폭에 대한 분수, 0.4~1.1). 없으면 0.9.
  - `bottomGap`: 릴 창 윗변 위로 비워 둘 높이(프레임 높이 분수, 기본 0.02). volcano는 화로 줄 자리 때문에 0.13.
- `themeAssetRefs`(`packages/game-sdk/src/theme.ts:428-447`)에 `push('titleLogo', theme.titleLogo)`를 더한다(팩 검사·프리로드 대상).
- 배치는 순수 함수 `planTitleLogo({ frameRect, windowRect, canvas, logoAspect, layout })` → `{ x, y, width, height } | null`(`packages/renderer/src/titleLogo.ts` 신규):
  1. 허용 띠 = 캔버스 y 4px부터 `windowRect.y − bottomGap × frameRect.height`까지.
  2. 폭 = `min(windowRect.width × w, 360)`, 높이 = 폭 ÷ 비율. 띠보다 높으면 띠 높이로 줄이고 폭도 비율대로 줄인다. 높이 상한 120px.
  3. 높이가 32px 미만이면 null(그리지 않음, 진단에 기록).
  4. 중심 y: `cy`가 있으면 `frameRect.y + cy × frameRect.height`, 없으면 **프레임 윗부분(프레임 윗변~창 윗변)의 가운데**. 그다음 띠 안으로 끼워 맞춘다. 중심 x = 창 가운데.
- 렌더러: 프레임 스프라이트 바로 위 층에 `Sprite` 하나. 레이아웃이 바뀔 때 다시 놓는다. 정원 카메라(판 확대)에는 따라가지 않는다(프레임 층과 같은 고정 층). 큰 당첨 오버레이·팝업은 DOM이라 그 위에 덮인다. 텍스처는 R1의 참조계수 캐시로 받고 놓는다.
- **판(심볼) 크기를 줄이지 않는다**: `computeWindowFitLayout`은 손대지 않는다. 그림은 이미 정해진 프레임 배치 위에 얹을 뿐이다.
- en 로캘도 같은 그림(로캘별 키는 만들지 않는다).

**수치(지금 프레임 기준 추정, 390 / 430)**
| 게임 | 창 윗변(무대 px) | 그림 크기(3.5:1 가정) |
|---|---|---|
| classic(지금) | 73 / 93 | 227×65 / 299×85 (T3 새 프레임 뒤 약 312×89) |
| fruit | 187 / 220 | 320×91 / 353×101 |
| royal | 209 / 245 | 312×89 / 344×98 |
| sheriff | 202 / 237 | 326×93 / 359×103 |
| shiba | 197 / 231 | 309×88 / 340×97 |
| astral | 105 / 128 | 307×88 / 342×98 (영어 제목판을 완전히 덮도록 `cy`·`w` 지정) |
| candy | 120 / 148(HUD 뺀 무대) | 322×92 / 356×102 |
| kraken | 179 / 214 | 315×90 / 348×99 |
| hanbok | 186 / 219 | 320×92 / 353×101 |
| idol | 134 / 162 | 335×96 / 360×103 |
| volcano | 143 / 172(화로 줄 약 44px 위) | `bottomGap 0.13` → 약 300×86 |
| garden | 73 / 99(HUD 뺀 무대) | 227×65 / 317×91 |
| aurora | 92 / 108(HUD 뺀 무대) | 295×84 / 347×99 |

**화면**: 390 royal: 판 위 마퀴 자리(무대 y 약 107~197)에 «로열 다이아몬드 777» 금속 배너. 판 크기는 그대로.

**바꿀 파일**: `packages/game-sdk/src/theme.ts`(필드 2개·assetRefs), `packages/renderer/src/theme.ts`(URL 풀기), `types.ts`(Theme), `titleLogo.ts`(신규), `pixi/pixiRenderer.ts`(스프라이트·레이아웃). **그림과 theme.json의 `titleLogo`·`titleLogoLayout` 값은 laneC**가 넣는다.

**검증 방법(그림이 오기 전)**: Playwright `page.route('**/games/<id>/theme/theme.json', ...)`로 응답 JSON에 `titleLogo`를 끼워 넣어(예: 기존 심볼 webp) 배치만 본다. 파일은 바꾸지 않는다.

**테스트**: `titleLogo.test.ts`(띠 안 끼워 맞추기·32px 미만 null·`cy`·`bottomGap`·창 윗변 침범 0), `theme.test.ts`(스키마), game-sdk `theme.test.ts`(assetRefs에 titleLogo).

### T12. 새 전환은 정지 그림으로 (공용 옵션)

**지금 동작**: 전환 클립은 애니메이션 WebP를 DOM `<img>`로 캔버스 위에 얹어 재생한다(`pixi/transitionClip.ts:66-92`). 모션 축소면 클립을 접는다(`transitionClip.ts:65-74` `reducedMotion`). 클립 알파는 처음부터 1이고 끝에서만 사라진다(`transition.ts` `clipAlphaAt`).

**바꿀 동작**
- `TransitionClipSchema`(`packages/game-sdk/src/theme.ts:190-213`) 끝에 `still: z.boolean().optional()`. `true`면 `src`는 **정지 그림 1장**(9:16 webp, 글자 없음)이다. 기존 영상 클립(키 없음/false) 동작은 바꾸지 않는다.
- 정지 그림의 기본값(렌더러 상수):
  - `STILL_DEFAULT_MS = 1800`(`durationMs`가 없을 때 전체 길이), `STILL_FADE_IN_MS = 280`(`opaqueMs`가 없을 때 덮는 시각 — 그림이 0→1로 나타나는 동안 커튼이 아래에서 받친다).
  - 움직임: 크기 1.00 → **1.06**, 전체 길이에 걸쳐 `sine.out`. 가장자리 빛: 그림 위 겹 `div`에 `box-shadow: inset 0 0 <짧은 변의 8%> <짧은 변의 2%> rgba(255,255,255,a)`, a는 0 → 0.35(600ms) → 0(끝). 색은 흰색 고정(테마 강조색은 쓰지 않는다).
  - 끝: 기존 `CLIP_FADE_MS` 페이드 그대로.
- 순수 함수: `stillMotionAt(tMs, durationMs, reducedMotion) → { scale, glowAlpha }`, `stillAlphaAt(plan, tMs)`(처음 `STILL_FADE_IN_MS` 동안 0→1, 그 뒤는 `clipAlphaAt`과 같음). `pixi/transitionClip.ts`는 이 두 값을 매 프레임 `style.transform`·겹 `div` 투명도로 옮긴다(Web Animations API 대신 기존 전환 ticker에 붙여 커튼과 같은 시계를 쓴다).
- 모션 축소: 정지 그림은 **접지 않는다**. 크기 1.0 고정, 빛 없음, 나타남·사라짐만(축소 전환 길이). `transitionClipSkipReason`이 `still`이면 `reducedMotion`을 이유로 접지 않게 바꾼다.
- 미리 받기(Blob 프리워밍)는 기존 그대로.
- 신작 3종이 병합 뒤 이 옵션을 쓴다. 예:
  ```json
  "transitions": { "freeSpinsEnter": { "src": "transitions/enter.webp", "still": true }, "freeSpinsExit": { "src": "transitions/exit.webp", "still": true } }
  ```

**수치**: 1.8초, 1.00→1.06, 빛 최대 0.35, 나타남 280ms.

**바꿀 파일**: `packages/game-sdk/src/theme.ts`, `packages/renderer/src/transitionClip.ts`·`transition.ts`(still 알파), `pixi/transitionClip.ts`, `constants.ts`, `docs/TRANSITION_DESIGN.md`(«정지 그림 전환» 절 추가).

**검증**: `page.route`로 한 게임의 theme.json에 `still: true` 전환(예: 그 게임 `bg.webp`)을 끼워 개발 스택에서 피처를 강제한다. 파일은 바꾸지 않는다.

**테스트**: `transitionClip.test.ts`(still이면 기본 opaque·duration, 모션 축소에서도 재생), `transition.test.ts`(`stillAlphaAt` 0→1 구간·끝 페이드), `stillMotion` 테스트(0ms 1.0, 끝 1.06, 축소 1.0·빛 0), game-sdk `theme.test.ts`(still 필드).

### T3 지원(렌더러). 세로 프레임용 `verticalBleed`

**이유**: T3의 새 5×3 프레임(1080×1350)은 390×844에서 무대 높이에 들어가지만, 짧은 화면(예: 360×640, 무대 약 322px)에서는 `computeWindowFitLayout`이 프레임 전체 높이를 상한으로 잡아(`layout.ts:345`) 셀이 지금 정사각 프레임보다 작아진다(계산: 정사각 56px → 세로 46.7px).

**바꿀 동작**: `FrameLayoutSchema`(`theme.ts:66-70`) 끝에 `verticalBleed: z.number().min(0).max(0.4).optional()`. 높이 상한을 `containerHeight / (frameHeight × (1 − verticalBleed))`로 바꾼다. 넘치는 만큼 마퀴·받침이 캔버스 밖으로 나간다(창은 가운데 유지). 타이틀 그림은 `planTitleLogo`가 캔버스 안으로 끼워 맞춘다. 기본 0(기존 팩 불변).

**수치**: 새 5×3 프레임은 0.3 권장. 360×640에서 셀 56 → 65px.

**바꿀 파일**: `theme.ts`(game-sdk), `layout.ts`, `types.ts`(FrameLayout), `pixi/pixiRenderer.ts`(전달). **값은 laneC가 `frameLayout`에 넣는다.**

**테스트**: `layout.test.ts`(bleed 0이면 지금 값과 같음, 0.3이면 짧은 무대에서 창이 커지고 창이 캔버스 안).

### 게임별 렌더러 항목 (laneB)

| 항목 | 지금 | 바꿀 것 | 파일 |
|---|---|---|---|
| idol 룰렛 칸 글자 항상 위로 | 칸 글자는 칸 각도만큼 돌아(`RouletteWheel.tsx:93-97` `rotate(midDeg)`) 고리와 함께 돈다(`:243`, `:253`). 아래쪽 칸은 거꾸로 선다(`idol-roulette.jpg`) | 글자 묶음 변환을 `rotate(midDeg) translate(위치) rotate(−(midDeg + 고리 각도))`로 바꿔 **항상 수평**. 고리 각도가 바뀌는 프레임(회전 중)에만 그 고리의 글자 각도를 갱신(고리당 8~12개 `setAttribute`). 포인터에 걸린 칸 글자는 1.2배. 도움말 판 그림(`:387-401`)은 고리가 돌지 않으니 처음 한 번만 | `RouletteWheel.tsx`·`StageRoulette.css`의 라벨 규칙(룰렛 overlay 흐름 `StageRoulette.tsx`는 laneA) |

### R1. 탭 크래시 — 13종 순회 × 큰 당첨 반복

**지금 동작(코드 근거)**
- 심볼·배경·프레임·프리스핀 배경은 `Assets.load`로 받는다(`pixi/textures.ts:167-198`). 렌더러 `destroy()`는 «Assets.load로 받은 것은 전역 캐시 소유라 손대지 않는다»(`pixiRenderer.ts:3692`). 정원 프리스핀 배경만 `Assets.unload`한다(`:1736`, `:1758`).
- 게임 하나가 해제 뒤에도 남기는 해독 이미지 추정(프레임·배경·심볼·소품, 시트 제외): 20~31MB, 13종 합 약 366MB. WebGL 맥락은 `app.destroy` → `loseContext()`로 풀리지만(`GlContextSystem.destroy`), 캐시에 남은 텍스처 원본(ImageBitmap 등)은 JS 힙 밖이라 «JS 힙 +8MB»와 맞아떨어진다. **가설 H1(가장 유력)**: 게임을 옮길수록 Assets 캐시가 쌓여 렌더러 프로세스 메모리가 한계를 넘는다.
- 다른 가설: H2 큰 당첨 오버레이(DOM 동전 수십 개 × CSS 애니메이션)가 매번 합성 층을 새로 만든다. H3 전환 클립 Blob·디코더가 게임 전환에 남는다(`disposeTransitionClips`가 있으나 확인 필요). H4 허브 쪽 GSAP·오디오 노드·`requestAnimationFrame` 누수.

**바꿀 동작**
1. 재현 스크립트 `apps/hub/scripts/memory-smoke.mjs`(신규, 저장소에 둔다):
   - 개발 스택(디버그 스핀 허용)에 붙어 **한 페이지에서** 13종을 차례로 연다(로비로 돌아가지 않고 해시 이동 → `location.reload()` 없이 SPA 라우팅). 게임마다 `bigWin` 프리셋 2회 → 한 바퀴 26회, 기본 2바퀴(=큰 당첨 52회, «20회 이상» 충족). `--loops N`·`--games a,b`.
   - 게임마다 기록: `performance.memory.usedJSHeapSize`, CDP `Memory.getDOMCounters`(문서·노드·리스너), CDP `Performance.getMetrics`(JSHeapUsed, Nodes, LayoutCount), 렌더러 진단(개발 빌드 + `?debug=1`일 때만 `window.__tgslotDiag()` 노출 — `GameScreen.tsx`에 2줄), 가능하면 크롬 프로세스별 메모리(브라우저 PID의 자식 프로세스 작업 집합 합, GPU 프로세스 따로; PowerShell `Get-CimInstance Win32_Process`로 PID만 읽는다, 종료는 하지 않는다).
   - 결과를 `D:/park/tgslot-wt/_qa/polish-laneB/memory-<시각>.json`과 표로 출력. 탭이 죽으면(`page.on('crash')`) 몇 번째 게임·몇 번째 큰 당첨인지 기록.
   - playwright-core 경로는 환경 변수 `PW_CORE`(필수 — 통합 QA 2차에서 저장소에 개인 경로 기본값을 두지 않게 바꿨다). 저장소에 의존성을 더하지 않는다.
     **(2026-12-03 R1 2차로 바뀜)** 이제 Playwright 없이 크롬을 직접 띄우는 작은 CDP 클라이언트다. `PW_CORE`는 필요 없고 크롬 경로는 `--chrome` 또는 `CHROME_PATH`(없으면 OS 기본 경로), Node 22 이상. `polish-results/laneB.md` §5.
2. 고치기(H1 확인되면): `packages/renderer/src/themeAssetCache.ts`(신규, 순수 참조계수 + LRU, 단위 테스트) — `retain(url, bytes)`/`release(url)`, 놀고 있는 항목의 바이트 합이 상한(기본 **96MB**, 대략 직전 3게임)을 넘으면 오래된 것부터 `Assets.unload(url)`. `loadSymbolTextures`·`loadImageTexture`·`loadFrameTexture`·`loadBackgroundTexture`·타이틀 그림이 이 캐시를 거치고, `destroy()`가 쥔 URL을 전부 `release`한다. 진단에 `textures.assets: { urls, liveBytes, idleBytes, evicted }`를 더한다.
3. H2·H3·H4는 스크립트 수치로 확인하고, 늘어나는 것만 고친다(예: 오버레이 동전 노드를 풀로 재사용, 클립 Blob URL `revokeObjectURL`, 허브 `gsap.killTweensOf`).

**수치(합격선)**
- 13종 2바퀴 + 큰 당첨 52회에서 탭 크래시 0.
- 2바퀴째 끝 값 − 1바퀴째 끝 값: JS 힙 ≤ +4MB, DOM 노드 ≤ +200, 리스너 ≤ +50, 렌더러 진단 `owned` 텍스처 같은 게임 재진입 때 같은 값, Assets 캐시 idle 바이트 ≤ 96MB.
- 가능하면 렌더러+GPU 프로세스 메모리: 2바퀴째 증가 ≤ +60MB.
- 전후 표(고치기 전/뒤)를 `docs/research/polish-results/laneB.md`에 남긴다.

**바꿀 파일**: `apps/hub/scripts/memory-smoke.mjs`(신규), `packages/renderer/src/themeAssetCache.ts`(신규)·`pixi/textures.ts`·`pixi/pixiRenderer.ts`(destroy)·`diagnostics.ts`, `GameScreen.tsx`(개발 전용 진단 노출 2줄 — 이 파일은 laneA 소유라 **지정된 2줄만** 추가).

**테스트**: `themeAssetCache.test.ts`(참조계수·LRU 축출 순서·재진입 재사용·상한). memory-smoke는 수동 실행 검증 세트(README 주석에 실행법).

### R2. 큰 당첨 오버레이 첫 열림 끊김 176ms → 50ms 이하

**지금 동작**: 첫 큰 당첨 때 오버레이(`WinCelebrationOverlay.tsx`, DOM)가 처음 마운트되며 스타일 계산·이미지 해독(스킨 입자 그림 `WinCelebration.tsx:153` `backgroundImage`)·글꼴·합성 층 생성이 한 프레임에 몰린다(검수 실측 176ms).

**바꿀 동작**
- 먼저 쪼개 잰다: `PerformanceObserver('longtask')` + 성능 추적(chrome-devtools-cli, 헤드리스 자체 프로필)으로 첫 열림 프레임을 «React 렌더 / 스타일·레이아웃 / 이미지 해독 / 합성»으로 나눈다.
- 사전 준비 훅 `apps/hub/src/hooks/useCelebrationPrewarm.ts`(신규): 게임 화면이 `idle`이 되고 1.5초 뒤 한 번(`requestIdleCallback`, 없으면 `setTimeout`)
  - 스킨 입자 그림을 `new Image()` + `decode()`로 해독,
  - 큰 당첨 제목 글꼴 `document.fonts.load('<weight> <size> <family>')`,
  - 화면 밖(`position: fixed; left: -9999px; visibility: hidden; contain: strict`)에 오버레이 껍데기(코인 6개·광선·제목)를 2프레임 마운트했다가 내린다(스타일·층 워밍).
  - 게임이 바뀌면 다시(스킨이 다르다). 이미 했으면 안 한다.
- 렌더러 쪽에서 큰 당첨과 함께 처음 만드는 텍스처(입자·코인)가 있으면 렌더러 준비 단계에서 미리 만든다(진단 `created`로 확인).
- `GameScreen.tsx`에는 훅 호출 1줄 + import 1줄만(laneA 소유 파일).

**수치**: 첫 큰 당첨 오버레이가 열리는 순간부터 500ms 안의 가장 긴 프레임 ≤ 50ms(헤드리스 390, DPR 2, 3회 중앙값). 사전 준비 자체도 프레임 하나를 50ms 넘게 막지 않는다.

**바꿀 파일**: `useCelebrationPrewarm.ts`(신규), `GameScreen.tsx`(2줄), 필요하면 `WinCelebration.tsx`(입자 그림 목록을 밖으로 내보내는 함수 1개).

**테스트**: 훅 단위 테스트(한 번만 실행·게임 바뀌면 다시·언마운트 정리).

### R3. garden 기대 연출을 실제 피처 결과로 확인

개발 스택 `?debug=1`에서 garden `freeSpins` 프리셋(디버그 패널, `debugPreset.ts`의 GARDEN 프리셋)으로 스캐터가 실제로 떨어지는 판을 만들어 릴 감속·기대 연출(`reelCrawl.ts`·`anticipationFx`, 정원은 8×8 착지 창)이 스캐터 칸에서 켜지는지 3회 본다. 문제가 있으면(빗나간 칸에 켜짐·감속 없음·어둠이 스캐터를 가림) 고치고 `anticipation.test.ts`에 그 경우를 더한다. 결과는 스크린샷 2장과 함께 레인 결과 문서에.

---

## 3. laneC — 그림

순서: **T11 타이틀 그림 13장 → T3 세로 프레임 7장 → 게임별 심볼·시트**. Codex 한도는 신작 3팀과 공유한다. 이 레인 상한 약 35장(재시도 포함). 한도 경고가 보이면 즉시 멈추고 남은 목록을 보고한다(로컬 SDXL로 대체 금지).

### T11(그림). 타이틀 그림 13장

- 형식: 투명 배경 가로형 webp, 폭 1080px, 비율 3:1~4:1(높이 270~360px). 파일 `games/<id>/theme/title.webp`. 원본은 `art/raw/`(gitignore 대상).
- 글자: manifest 한국어 제목 **그대로**(§8 표 «타이틀 그림 글자»). 띄어쓰기·숫자까지 같게.
- 모양: 그 게임 프레임과 같은 재질의 **배너·명판 위에 글자**(배너가 글자 뒤를 받친다 — 영어 제목이 박힌 프레임에서는 이 배너가 영어 글자를 완전히 덮어야 한다). 사선 광택·렌즈 플레어·그림자 굽기 금지. 실존 상용 게임 로고 모방 금지.
- 철자 확인: `pnpm --filter @tgslot/theme-gen contact games/<id>` 컨택트 시트를 Read로 열어 **글자 단위로** 확인한다(받침·쌍자음·숫자). 틀리면 재시도. **세 번 틀리면** 장식 배너만 그림으로 만들고(글자 없는 명판), 글자는 코드로 합성해 같은 `title.webp`로 굽는다.
  - 코드 합성: sharp + SVG 텍스트(굵은 고딕, 시스템 «Malgun Gothic Bold» 또는 저장소 밖에 받아 둔 웹폰트 파일), 세로 그라데이션 2~3색, 외곽선 4~6px(프레임 어두운 색), 바깥 그림자 없음. 스크립트는 `tools/theme-gen/src/titleComposeCli.ts`(신규, `pnpm --filter @tgslot/theme-gen title-compose <id>` 스크립트 추가). 결과도 컨택트 시트로 확인.
- 생성 경로: `packages/game-sdk/src/prompts.ts:11` `ASSET_KINDS`에 `'logo'`를 더하고(끝에 추가), theme-gen이 `kind: 'logo'`를 투명 처리(심볼과 같은 크로마키) + `theme.titleLogo`에 기록하게 한다(`tools/theme-gen/src/pipeline.ts`·`themeWriter.ts`). `art/prompts.json`에 `{ "id": "title", "kind": "logo", ... }` 항목.
- 배치 값: `theme.json`에 `"titleLogo": "title.webp"`. 영어 제목이 박힌 프레임(astral, 그리고 T3에서 다시 그리지 못한 프레임)은 `titleLogoLayout.cy`·`w`를 재서 넣는다 — 기준: 390·430 스크린샷에서 영어 글자 픽셀이 하나도 안 보일 것. volcano는 `"titleLogoLayout": { "bottomGap": 0.13 }`.
- 확인은 laneB의 배치 코드가 들어온 뒤 개발 스택에서 390·430으로 13종 1회씩.

### T3. 5×3 정사각 프레임을 세로형으로 (+ classic 창)

**지금 동작(계산, `computeWindowFitLayout` 그대로)**
| 게임 | 프레임 | 창(390) | 셀 390 / 430 | 제한 |
|---|---|---|---|---|
| royal | 1080² 창 .895×.473 | 346×183 | 59 / 65 | 창 높이(가로로 너무 넓음) |
| shiba | 1080² .883×.504 | 343×196 | 63 / 69 | 창 높이 |
| kraken | 1080² .899×.525 | 350×205 | 66 / 72 | 폭 |
| fruit | 1080² .913×.540 | 356×210 | 67 / 74 | 폭 |
| hanbok | 1080² .916×.557 | 356×216 | 68 / 75 | 폭 |
| sheriff | 1080² .928×.545 | 362×213 | 68 / 75 | 폭 |
| classic(3×3) | 1080×1620 .916×.751 | 354×436 | 114 / 126 | 창이 셀보다 80px 높음 → 위아래 빈 띠 |

**«심볼 90px 이상»은 390 폭 5릴에서 기하적으로 불가능하다**: 셀 90 × 5 + 간격(0.06 × 4 × 90) = 472px > 390px. 프레임을 화면 밖으로 내보내지 않는 한(ART_DIRECTION v4 «좌우 잘림 금지») 5×3 셀의 상한은 창이 폭을 거의 다 쓸 때의 **약 70.6px(390) / 77.9px(430)**이다. 그래서 목표를 다음으로 바꾼다(§11에 기록).

**바꿀 동작(규격 v5, `docs/ART_DIRECTION.md`에 «v5 업데이트» 절로 추가)**
- 5×3 프레임: 캔버스 **1080×1350**(생성 1024×1280), 창 선언 x 2.5–97.5%, y 25–70%(창 비율 ≈ 1.68 = 5×3 그리드 + 간격). 좌우 레일 각 2.5% 이하, 창 윗부분(y 0–25%)은 **글자 없는 명판·마퀴**(타이틀 그림이 얹힐 자리, 높은 아치 금지), 받침 y 70–100%는 낮게. 프롬프트에 «no text, no letters, blank plaque» 고정.
- 측정: 알파 투명 영역으로 창을 실측해 `frameLayout.window`를 쓴다(자동 감지는 창 안 흰 칠에 속는다). 목표 실측: w ≥ 0.94, |창 비율 − 1.68| ≤ 0.04.
- `frameLayout.verticalBleed: 0.3`(laneB 필드).
- classic: 같은 1080×1350 캔버스, 창 x 4.4–95.6%, y 15–88%(창 비율 1.0 = 3×3), 마퀴 y 0–15%(글자 없는 전구 간판), 받침 짧게. 지금 창이 셀보다 80px 높아 생기던 빈 띠와 마스크 어긋남이 같이 없어진다.
- 순서: royal → shiba → kraken → classic → fruit → hanbok → sheriff.

**수치(목표, 390 / 430)**: 5×3 셀 70.6 / 77.9px(지금 59~68 / 65~75). 판(프레임)이 무대 높이의 80% 이상(지금 5×3은 약 67%). 심볼 그림 채움률(셀 대비 불투명 경계 상자) 85% 이상이 아니면 결과 문서에 적어 둔다(심볼 재생성은 이번 범위 밖, §11). classic 셀 114 / 126 유지 + 위아래 빈 띠 0.

**화면**: 390 royal: 위 명판(타이틀 그림) 약 122px → 창 370×221(셀 70.6) → 낮은 받침. 판이 무대 487/580px를 쓴다.

### 게임별 심볼·시트 (한도 안에서, 이 순서)

| # | 항목 | 장수 | 기준 |
|---|---|---|---|
| 1 | royal BAR 1·2·3 색 띠 | 3 | bar1 파랑 #3f7bff, bar2 빨강 #e0485c, bar3 금 #f4c44d 띠를 은색 BAR 위에. 64px에서 셋이 색으로 바로 구별 |
| 2 | volcano 상위 심볼(검·망치) + 모루 당첨 시트 | 3 | `kind: 'sheet'`, 기존 시트 규격(다른 게임 `sheets/*-win.json`과 같은 칸 수·크기). `theme.json` `sheets`에 연결 |
| 3 | aurora 낮은 심볼 4종 구별 + 와일드 | 4~5 | 낮은 4종(구슬·깃털·눈송이·고드름)이 색상환 90° 이상씩 떨어지게, 와일드(육각 얼음)는 청록 보석과 모양·색 모두 다르게(금빛 테 등) |
| 4 | kraken 낮은 심볼 채도 | 4 | 조개 2종·불가사리·게 채도 +1단계, 조개 2종은 색 확실히 다르게 |
| 5 | shiba 동물 5종 등급 원판 | 5 | 배당 순서대로 원판 색(예: 금·보라·파랑·초록·회색) 또는 테두리. 한도가 모자라면 남긴다 |
| 6 | sheriff 낮은 심볼 색 | 5 | 선인장 초록·위스키 호박색·부츠/편자 명도 차 |

- 그림을 바꾼 심볼은 정지 그림과 당첨 시트가 서로 같은 그림인지 컨택트 시트로 확인한다(classic R-01 같은 어긋남 금지).
- 회수 오류(다른 자산 그림이 들어옴)를 매번 컨택트 시트로 눈 검수한다. 중단된 gen 뒤에는 `theme.json`에 마지막 자산만 남았는지 확인하고 고친다.

**laneC 바꿀 파일**: `games/*/theme/`의 그림 파일, `games/*/art/prompts.json`, `games/*/theme/theme.json`의 그림 키(`titleLogo`·`titleLogoLayout`·`frame`·`frameLayout`·`symbols.*`·`sheets.*`·`thumb`), `packages/game-sdk/src/prompts.ts`(ASSET_KINDS 끝에 `'logo'`), `tools/theme-gen/src/*`(logo 종류·title-compose), `docs/ART_DIRECTION.md`(v5 절).

---

## 4. laneD — 소리 (T4)

**지금 동작**
- royal 전용 레시피 `ROYAL_RECIPE`(`audio.ts:1435`)와 곡은 있지만 꺼져 있다: `SOUND_PRESETS`(`packages/game-sdk/src/theme.ts:36`)·`SoundPreset`(`packages/renderer/src/types.ts:15`)에 `'royal'`이 없고 royal `theme.json:253`은 `"bell"`. 허브는 `AudioPreset = SoundPreset | 'royal'`(`bgm.ts:19`)로 이미 받을 수 있다.
- 스핀 루프 적분 LUFS(검수 표): western −30.7, hanbok −29.5, garden −31.5, 나머지 10종 −37.7~−44.0. 루프 음량 `WESTERN_RECIPE.loop.vol 0.2`(`audio.ts:1144`), `HANBOK_RECIPE.loop.vol 0.12`(`audio.ts:1069`), garden `loop.vol 0.1`(`audioGarden.ts:142`) — 음량값뿐 아니라 틱 수·음색 비율(`tonal`)도 크기에 영향.
- volcano 피처 발동 −28.4 LUFS(다른 세트 −19.7~−24.0). `audioForge.ts:161-169` `feature()`.
- aurora 작은 당첨 −18.8 > 큰 당첨 −23.1(`audioFrost.ts:190-204`). 적분 LUFS는 스템 길이에 휘둘린다(큰 당첨이 길다).

**바꿀 동작·수치**
| 항목 | 바꿀 것 | 목표(같은 하네스로 측정) |
|---|---|---|
| royal 켜기 | `SOUND_PRESETS` 끝에 `'royal'`, `SoundPreset` 끝에 `'royal'`, royal `theme.json` `sound.preset` → `"royal"`. bgm `AudioPreset` 유니언은 그대로 둬도 된다(같아진다) | royal↔bell 코사인: 기대감·롤업이 0.90 미만(작은 당첨 0.906은 참고). 프리셋 전환 시 총성 해제 등 기존 동작 불변 |
| 스핀 루프 음량 | western −8dB, hanbok −8dB, garden −7dB. 1차는 `loop.vol` 배율(×0.40 / ×0.40 / ×0.45), 부족하면 `spinStart`의 첫 노이즈도 같은 배율 | 세 프리셋 스핀 루프 적분 LUFS −38 ± 1.5(나머지 10종 범위 안) |
| volcano 피처 발동 | `feature()` 안 `bellows`·`flame`·`brass`·`clang` 음량 인자 ×2(+6dB). 피크가 −1 dBFS를 넘으면 `clang`만 ×1.6 | 적분 −22.4 ± 1 LUFS, 샘플 피크 ≤ −1 dBFS |
| aurora 작은/큰 당첨 역전 | 작은 당첨 −4dB(`crack`·`ping`·`glitter` 음량 ×0.63), 큰 당첨 +2dB(`swell` 0.09→0.11, `crack` 음량 ×1.25) | **최대 순간 LUFS(400ms 창)**로 비교: 큰 당첨 ≥ 작은 당첨 + 2 LU(적분 LUFS는 참고) |
| (참고, 측정만) garden·deepsea·forge 작은/큰 | 같은 순간 LUFS로 재 보고 역전이면 결과에 적는다. 고치지는 않는다(범위 밖) | — |

- 측정: `apps/hub/src/lib/audio.ts`를 OfflineAudioContext로 렌더하는 기존 하네스(`D:/park/tgslot-wt/_qa/review-shared-sound`)를 `D:/park/tgslot-wt/_qa/polish-laneD`로 복사해 경로만 바꿔 쓴다. earshot CLI로 코사인·LUFS를 남긴다. `docs/SOUND_CHECK.md`에 «2026-12-02 공통 개선» 절을 더하고 «수치는 참고값, 최종 귀 판정은 사용자 몫»이라고 적는다.
- 브라우저 1회: royal 진입 → 스핀 → 피처 강제로 소리가 바뀌었는지(콘솔 오류 0, `getSoundPreset() === 'royal'`).

**바꿀 파일**: `apps/hub/src/lib/audio.ts`, `audioGarden.ts`, `audioForge.ts`, `audioFrost.ts`, (필요하면) `bgm.ts`·`bgmVoices.ts`, `packages/game-sdk/src/theme.ts`의 `SOUND_PRESETS` 한 줄, `packages/renderer/src/types.ts`의 `SoundPreset` 한 줄, `games/royal-diamond-777/theme/theme.json`의 `sound` 키만, `docs/SOUND_CHECK.md`.

**테스트**: `audio.test.ts`(royal 프리셋 선택·`setSoundPreset('royal')`), `audioGarden.test.ts` 기대값 갱신, game-sdk `theme.test.ts`의 프리셋 목록(`packages/game-sdk/src/theme.test.ts`에 프리셋 배열이 있다), 렌더러 타입체크.

---

## 5. 화면 스토리보드 요약 (390×844 / 430×932)

| 장면 | 390 | 430 |
|---|---|---|
| royal 대기 | 상단바 한 줄 «로열 777»(또는 전체 이름이 들어가면 전체) · 판 위 «로열 다이아몬드 777» 배너(약 312×89) · 세로 프레임 창 370×221, 셀 70.6 · 마퀴 위 반짝임·세로 빛기둥 숨쉬기 · 당첨 패널 · 컨트롤 | 같은 구성, 셀 77.9, 배너 약 344×98 |
| aurora 첫 진입 | 진입 팝업 «프리스핀! 8회» → 규칙 한 줄 → 탭 | 같음 |
| aurora 라운드 | 얼려 두기 한 회 5~6초, 눈송이가 배경에 내림(판 위는 안 지나감) | 같음 |
| aurora 종료 | 종료 팝업 글자 위로 파티클 0 → 닫기 → 상단 잔액이 그때 오름 → 패널 «라운드 합계 / 4,055 / 얼려 두기 8회 · 베팅의 81.1배» | 같음 |
| candy 베팅 미만 연쇄 | 강조 0.45초 → 팝 → 낙하, 판 전체 3.0초 이하 | 같음 |
| sheriff 대기 | 받침 아래 회전초가 굴러감, 변화 비율 2% 이상 | 같음 |
| 레벨업 | royal: 마퀴 위 56px 카드 / aurora: 상단바 덮는 카드. 릴은 안 가림 | 같은 규칙 |
| kraken 첫 리스핀 | 무대 위쪽 규칙 배너 3.5초 → 리스핀 → 동굴 나오면 «코인 리스핀 합계» | 같음 |
| idol 룰렛 | 칸 글자가 회전 중에도 수평, 포인터 칸 1.2배 | 같음 |

---

## 6. 서버/클라 경계 요약

| 항목 | 서버 | 클라 |
|---|---|---|
| T1 라운드 합계 | `freeSpinsSummary`·종료 `totalWin`·리스핀 지급 합(그대로) | 라벨·아래 줄 선택 |
| T1b 잔액 | 지갑 값 그대로(이미 지급됨) | 표시만 늦춤, 화면 이탈·`/me` 때 즉시 서버 값 |
| T2 규칙 한 줄 | manifest 정적 데이터 전달(`/games` 응답에 선택 필드) | 1회 기록(localStorage) |
| T5 리듬 | 결과·단계 그대로 | 재생 길이 |
| T9 제목 | manifest `shortName` 전달 | 글자 크기 고르기 |
| 나머지(T3·T4·T6·T7·T8·T10·T11·T12·R1·R2·R3) | 없음 | 표시·소리·성능 |

`GameSummarySchema` 변경은 API·체험판 서버·허브가 같은 `@tgslot/shared`를 쓰므로 한 번에 맞는다. 선택 필드라 구버전 응답과도 호환된다.

---

## 7. 기능별 QA 확인표 (기능마다 1회, 시간 경과 QA 금지)

각 레인이 자기 줄을 채워 `docs/research/polish-results/lane<X>.md`에 옮긴다(결과·스크린샷 경로). 뷰포트 표기가 없으면 390 한 번, «390·430»이면 둘 다 한 번씩.

| # | 기능 | 확인 방법 | 합격 | 레인 |
|---|---|---|---|---|
| A1 | T1 프리스핀 종료 패널 | 개발 스택 shiba `freeSpins` → 종료 팝업 닫기 | 라벨 «라운드 합계», 금액 = 팝업 금액, 아래 줄 «프리스핀 n회 · 베팅의 x배», band 없음 | A |
| A2 | T1 주문 라운드 | candy `orderRound` | 위와 같은 형식(«주문 라운드 n회») | A |
| A3 | T1 얼림·화로·정원 | aurora `frostRound`, volcano `freeSpins`, garden `freeSpins` 각 1회 | 각자 이름으로 같은 형식 | A |
| A4 | T1 코인 리스핀 | kraken `coinRespin` | 동굴 나온 뒤 «코인 리스핀 합계» | A |
| A5 | T1 다음 스핀에서 지움 | A1 뒤 스핀 | 패널 비워짐 | A |
| A6 | T1b 잔액 | aurora 라운드 내내 상단 잔액 관찰 | 팝업 닫기 전까지 그대로, 닫으면 오름, 최종 = 서버 | A |
| A7 | T1b 화면 이탈 | 라운드 종료 팝업에서 뒤로 | 로비 잔액 = 서버 값 | A |
| A8 | T2 프리스핀 첫 진입 | aurora 첫 `frostRound`(localStorage 비운 상태) · 390·430 | 문장이 settled 뒤에 보임 | A |
| A9 | T2 1회 | A8 직후 다시 진입 + 새로고침 뒤 진입 | 문장 없음 | A |
| A10 | T2 코인 리스핀·말판·룰렛 | kraken·hanbok·idol 각 첫 진입 | 배너/둘째 줄/바퀴 위 한 줄 3.5초 | A |
| A11 | T6 레벨업 위치 | 레벨업 판을 만들고(낮은 레벨 계정) royal·aurora 각 1회 · 390·430 | royal 마퀴 위, aurora 상단바 모드, 릴 윗줄 가림 0 | A |
| A12 | T7 종료 팝업 파티클 | aurora·shiba 종료 팝업, 룰렛·말판 요약 각 1회 | 금액 글자 상자 안 파티클 픽셀 0(3장) | A |
| A13 | T9 제목 | 13종 진입 · 390·430 | 한 줄, 말줄임 0, 두 줄 0 | A |
| A14 | T10 터치 44 | 상단바 버튼 3개 `getBoundingClientRect` + `::before` 실측 | 44×44 이상, 서로 겹침 ≤ 4px | A |
| A15 | T10 도움말 문체·웨이 | classic·candy·shiba·astral 도움말 | «니다» 0, 웨이즈 게임 «웨이 당첨», 같은 뜻 문장 1번 | A |
| A16 | garden 막대·문구 | garden `freeSpins` 판 3개 | 막대 비율과 «n칸»이 맞음 | A |
| A17 | idol 도움말 여백 | idol 도움말 룰렛 탭 | 글머리 잘림 0 | A |
| A18 | sheriff 안내 | sheriff `gamble` | «그냥 스핀하면 자동으로 받아요» 한 줄, 스핀 시 자동 받기 | A |
| B1 | T5 candy 베팅 미만 | `winUnder` 프리셋 3회 | 판 시간 ≤ 3.0초, 강조 → 팝 순서 유지 | B |
| B2 | T5 volcano | `winUnder` 3회 + 프리스핀 1회 | ≤ 3.2초 / 한 회 ≤ 3.6초 | B |
| B3 | T5 garden 베팅 미만 | `winUnder` 3회 | ≤ 2.4초 | B |
| B4 | T5 aurora | `frostRound` 1회(8회 평균) | 한 회 5~6초 | B |
| B5 | T8 소품 | 13종 대기 화면 2프레임(1.5초 간격) | 변화 2~8%, 판 위 소품 0 | B |
| B6 | T8 메모리 | memory-smoke 1바퀴 | 게임 전환 뒤 소품 텍스처·스프라이트 0 | B |
| B7 | T11 배치 | `page.route` 주입으로 royal·volcano·aurora · 390·430 | 창 윗변 침범 0, 화로 줄과 겹침 0, 셀 크기 불변 | B |
| B8 | T12 정지 전환 | `page.route` 주입, 진입·종료 각 1회 + 모션 축소 1회 | 1.8초, 확대 1.06, 축소면 움직임 없이 보임, 교체 순간 안 비침 | B |
| B9 | verticalBleed | 360×640 뷰포트 1회(새 프레임 들어온 뒤) | 셀 ≥ 지금 값 | B |
| B10 | idol 룰렛 글자 | idol `roulette` | 회전 중·정지 뒤 글자 수평 | B |
| B11 | R1 크래시 | memory-smoke 13종 × 2바퀴(큰 당첨 52회), 고치기 전·뒤 | 크래시 0, §2 R1 합격선 | B |
| B12 | R2 첫 열림 | 새 페이지에서 첫 `bigWin` 3회(각각 새 페이지) | 최장 프레임 중앙값 ≤ 50ms | B |
| B13 | R3 garden 기대 | garden `freeSpins` 3회 | 스캐터 칸에서만 감속·기대 연출 | B |
| C1 | T11 철자 | 13장 컨택트 시트 | 글자 단위로 manifest 제목과 같음 | C |
| C2 | T11 화면 | 13종 개발 스택 · 390·430 | 영어 박힌 글자 안 보임, 판 크기 불변 | C |
| C3 | T3 셀 크기 | 새 프레임 7종 · 390·430, 셀 실측(`getCellRect`) | 5×3 ≥ 70 / ≥ 77px, classic 빈 띠 0 | C |
| C4 | T3 프레임 창 | 알파 실측 vs `frameLayout` | 오차 ≤ 0.5% | C |
| C5 | 심볼·시트 | 바꾼 것마다 컨택트 시트 + 게임 화면 1회 | 정지·시트 그림 일치, 64px 구별 | C |
| C6 | pack:check | `pnpm pack:check` | 새 파일의 «추적 안 됨» 외 오류 0 | C |
| D1 | royal 소리 | royal 진입·스핀·피처 | 프리셋 royal, 콘솔 오류 0 | D |
| D2 | 루프 음량 | 하네스 측정 | western·hanbok·garden −38 ± 1.5 | D |
| D3 | volcano 피처 | 하네스 | −22.4 ± 1, 피크 ≤ −1 dBFS | D |
| D4 | aurora 당첨 | 하네스(순간 LUFS) | 큰 ≥ 작은 + 2 LU | D |

---

## 8. 13종 `featureIntro`·`shortName`·타이틀 글자 초안

쉬운 말, 해요체, 트리거 심볼은 «스캐터»(값 실은 코인은 «코인»). laneA가 manifest에 그대로 넣고, 규칙과 다르면 도움말 문구(`ko.ts`)를 기준으로 고친다.

| 게임 | shortName ko / en | featureIntro ko | featureIntro en | 타이틀 그림 글자 |
|---|---|---|---|---|
| classic-777 | 클래식 777 / Classic 777 | 보너스 없이 바로 맞추는 클래식이에요. 와일드는 모든 그림을 대신해요. (표시 자리 없음) | A straight classic with no bonus round. Wild stands in for every symbol. | 클래식 777 |
| fruit-fiesta | 피에스타 / Fiesta | 프리스핀 동안 모든 당첨이 2배예요. 스캐터 3개면 10회가 더해져요. | Every win pays double during free spins. 3 scatters add 10 more spins. | 프루트 피에스타 |
| royal-diamond-777 | 로열 777 / Royal 777 | 프리스핀 동안 당첨이 2배예요. 물음표는 한꺼번에 같은 그림으로 바뀌어요. | Wins pay double in free spins. All ? tiles turn into the same symbol at once. | 로열 다이아몬드 777 |
| sheriff-sixgun | 보안관 / Sheriff | 2·3·4번 릴에 와일드가 나오면 릴 전체가 와일드가 되고, 당첨은 2배예요. | A wild on reel 2, 3 or 4 fills the whole reel, and wins pay double. | 보안관의 6연발 |
| shiba-shrine | 시바 신사 / Shiba | 2·3·4번 릴에 와일드가 떨어질 수 있고, 당첨은 2배예요. | Wilds can drop onto reels 2–4, and wins pay double. | 시바 신사 |
| astral-clocktower | 별의 시계탑 / Clocktower | 2·3번 릴의 와일드가 릴 전체로 퍼지고, 당첨은 2배예요. | Wilds on reels 2 and 3 spread over the whole reel, and wins pay double. | 별의 시계탑 |
| candy-cluster-pop | 캔디 팝 / Candy Pop | 주문 카드를 채우면 상품을 받고 스핀이 2번 늘어요. | Fill an order card to win its prize and 2 extra spins. | 캔디 클러스터 팝 |
| kraken-cove | 크라켄 동굴 / Kraken Cave | 새 코인이 하나라도 붙으면 리스핀이 다시 3번으로 채워져요. | Each new coin refills the respins back to 3. | 크라켄 보물 동굴 |
| hanbok-night-market | 한복 야시장 / Night Market | 윷을 던져 말을 옮겨요. 바구니에 모인 코인은 마지막에 배수만큼 곱해져요. | Throw the yut sticks to move. Your basket is multiplied at the end. | 한복 야시장 |
| idol-stage-live | 아이돌 무대 / Idol Stage | 룰렛이 선 칸의 상을 받아요. «위로» 칸이면 안쪽 고리로 올라가요. | Win the prize where the wheel stops. "Step up" moves you to the inner ring. | 아이돌 스테이지 라이브 |
| volcano-forge | 화산 대장간 / Volcano Forge | 프리스핀 동안은 화로 합계가 ×1로 돌아가지 않고 계속 쌓여요. | In free spins the forge total never resets to ×1 — it keeps building. | 화산 대장간 |
| greenhouse-garden | 온실 정원 / Greenhouse | 프리스핀 동안 커진 판과 씨앗이 다음 스핀까지 그대로 남아요. | In free spins the grown board and seeds stay for the next spin. | 자라는 온실 정원 |
| aurora-ice-palace | 얼음 궁전 / Ice Palace | 가장 큰 당첨 그림이 얼어서 남고, 언 칸 수가 배율이 돼요. | The biggest winning symbol freezes, and frozen cells set the multiplier. | 오로라 얼음 궁전 |

- shortName 상한: ko 8자(띄어쓰기 포함), en 14자. 제목 칸(390에서 약 65~85px)에 14px로 들어가는 길이다.
- sheriff·shiba·astral의 와일드 변형은 기본 게임에도 있다(`math.json` mutations에 모드 구분 없음). 문장은 «프리스핀 동안»을 붙이지 않고 사실대로 썼다.

---

## 9. 레인 나누기와 파일 소유

| 파일·키 | 소유 | 다른 레인이 할 수 있는 것 |
|---|---|---|
| `apps/hub/src/components/game/GameScreen.tsx` | A | B: 진단 노출 2줄 + 사전 준비 훅 2줄만 |
| `GameScreen.css`, `RoundPopup.*`, `LevelUpCard.*`, `WinStrip.*`, `GardenMeter.*`, `board/*`, `StageRoulette.tsx`, `FeatureRules.tsx`, `RouletteHelp.tsx` | A | — |
| `apps/hub/src/i18n/ko.ts`·`en.ts` | A | — |
| `apps/hub/src/store/game.ts` | A(`reveal`·hold·release) | B: `buildSpinToOptions`(:363-406) 함수 안과 그 옆 새 함수 `cascadePaceFor`만 |
| `apps/hub/src/store/garden.ts` | A | — |
| `apps/hub/src/lib/featureIntro.ts`·`headerTitle.ts`, `game/roundTotal.ts`, `components/game/levelUpPlacement.ts` | A(신규) | — |
| `packages/game-sdk/src/manifest.ts`, `packages/shared/src/schemas.ts` | A | — |
| `games/*/manifest.json` | A(`shortName`·`featureIntro`만) | 아무도 다른 키를 건드리지 않는다 |
| `apps/hub/src/components/game/RouletteWheel.tsx` | B | — |
| `apps/hub/src/hooks/useCelebrationPrewarm.ts`, `apps/hub/scripts/memory-smoke.mjs` | B(신규) | — |
| `packages/renderer/src/**`(아래 한 줄 예외) | B | D: `types.ts`의 `SoundPreset` 한 줄 |
| `packages/game-sdk/src/theme.ts` | B(titleLogo·titleLogoLayout·stageProp·still·verticalBleed·assetRefs) | D: `SOUND_PRESETS` 한 줄(:36) |
| `docs/TRANSITION_DESIGN.md` | B | — |
| `games/*/theme/theme.json` | 키별 | A: 없음 · B: `stageProp` · C: `titleLogo`·`titleLogoLayout`·`frame`·`frameLayout`·`symbols`·`sheets` · D: `sound` |
| `games/*/theme/*.webp`·`sheets/*`, `games/*/art/**`, `games/*/thumb.webp` | C | — |
| `packages/game-sdk/src/prompts.ts`, `tools/theme-gen/**`, `docs/ART_DIRECTION.md` | C | — |
| `apps/hub/src/lib/audio*.ts`·`bgm*.ts`, `docs/SOUND_CHECK.md` | D | — |
| `docs/research/polish-results/laneX.md` | 각 레인 자기 파일만 | — |
| `math.json`, 골든, `docs/RTP_AUDIT_*`, `apps/api/**`, `apps/hub/src/demo/**` | 아무도 | (`GameSummarySchema` 변경은 shared에서만, API 코드 수정 없음. API 테스트가 정확 일치로 깨지면 laneA가 테스트 기대값만 갱신) |

의존 순서: laneB의 **T11 배치 코드와 `verticalBleed`를 맨 먼저**(laneC가 화면에서 확인해야 한다). laneA의 manifest 스키마는 laneA 안에서 먼저. laneD는 독립.

---

## 10. 레인별 포트·폴더

| 레인 | API 포트 | 허브 포트 | 체험판 미리보기 | QA 폴더(저장소 밖) |
|---|---|---|---|---|
| A | 9011 | 5411 | 5461 | `D:/park/tgslot-wt/_qa/polish-laneA` |
| B | 9012 | 5412 | 5462 | `D:/park/tgslot-wt/_qa/polish-laneB` |
| C | 9013 | 5413 | 5463 | `D:/park/tgslot-wt/_qa/polish-laneC` |
| D | 9014 | 5414 | 5464 | `D:/park/tgslot-wt/_qa/polish-laneD` |

개발 스택: `cd apps/api` 후 `TELEGRAM_BOT_TOKEN=dev JWT_SECRET=dev-secret-dev-secret-dev-secret-123 API_ALLOW_DEV_AUTH=true API_ALLOW_DEBUG_SPIN=true API_PORT=<API 포트> pnpm dev`, `cd apps/hub` 후 `VITE_API_URL=http://localhost:<API 포트> VITE_DEV_MOCK_TMA=true pnpm exec vite --port <허브 포트> --strictPort`. 주소 `http://localhost:<허브 포트>/#/play/<id>?debug=1`. `math.json`은 바꾸지 않으니 API 재시작은 manifest를 바꿨을 때만(laneA). 체험판: `pnpm --filter @tgslot/hub build:demo` 뒤 `npx vite preview --mode demo --port <미리보기> --strictPort`, 연령 모달은 `.hub-modal-backdrop` 안 마지막 버튼. 빌드는 레인끼리 같은 `dist`를 쓰므로 **체험판 빌드는 laneA가 마지막에 한 번만** 한다.

---

## 11. 결정 대기 → 결정과 결과 (2026-12-03, 사용자 «알아서» → 리드 결정)

| 항목 | 내용 | 결정 | 결과 |
|---|---|---|---|
| astral 깃펜 4개 배당 | `quill {3:3, 4:3}` | 4개가 3개보다 확실히 크게, RTP 94.5 ±0.5, 적중률·피처 빈도 유지 | **깃펜 4개 ×3 → ×4**(+0.97%p), RTP 보정으로 **성반 4개 ×53 → ×50**(−0.77%p). 스트립·뮤테이션·스캐터 그대로라 적중률 29.09%·진입 1/204 불변. 정식 감사 25M(시드 42 4샤드) **94.375%**(CI ±0.175%p, σ 4.45, n* 23.0M) 7/7 통과. 골든 해시 astral만 갱신(다른 7팩 비트 동일 확인). 피처 구매 21.2 → **21.3**(구매 환수율 94.56%). manifest 0.1.0 → **0.2.0**. 기록: `docs/RTP_AUDIT_astral-clocktower.md`, `docs/GOLDEN_BASELINE.md` §3, 게임 README |
| volcano «화로 가득» 빈도 36% → 60% | 수학 변경 | 기획 목표(약 60%) 쪽으로, 프리스핀 0원 라운드 방지 | **칸 4 → 3, 합계 상한 300 → 30, 불씨 값표 ×15·×25·×50 제거(기대값 2.58 → 2.32), `chanceFree` 520 → 650, `chanceBase` 75 → 79.** 가득 1회+ 라운드 **36.4% → 62.2%**, 라운드당 불씨 3.13 → 3.93. 0원 방지는 엔진 선택 필드 **`forgeRail.noWinSpins: 3`(빈손 연장)**: 프리스핀이 한 판도 지급 없이 끝나려 하면 +3회, 지급이 나올 때까지 반복(30회 상한 안). RNG·carry·응답 계약 불변, 허브는 기존 «프리스핀 +N» 배너로 보인다, 도움말 한 줄(`forgeHelpFreeNoWin`) 추가. 0원 라운드 1.1% → **0%**(9.8만 라운드 표본), 연장 발생 1.14% 라운드. 정식 감사 2.2억 스핀 **94.405%**(CI ±0.116%p) **18/18**. 프리스핀 평균 72.9× → **74.5×**(σ 165× → 96×), 관측 최대 4,997× → 1,348×(상한 5,000×는 규칙으로 유지), σ 12.81 → 8.79(n* 1.91억 → 0.90억). 골든 목록에 volcano 신규 등록. 피처 구매 81.5 → **83**(구매 환수율 94.68%). manifest 0.0.0 → **0.1.0**. 후보 비교·근거: `docs/PLAN_volcano-forge.md` §16 C-8 |
| 피처 구매 가격 형식·구매 제한 | 범위 밖 | 소수 배수 유지, 구매 제한 없음(확인 창 유지) | 형식 그대로. 수학이 바뀐 두 게임만 다시 쟀다(위 두 줄). `tools/rtp-sim/feature-buy.json` 갱신, featureBuy 게이트 테스트 통과 |
| 결제 | 범위 밖 | 범위 밖 | — |
| T3 «심볼 90px» 목표 | 390 폭 5릴에서 불가(§3 계산) | 기하적으로 불가 → 셀 70.6 / 77.9px 상한 유지, 좌우 잘림 안 함 | 변경 없음(현행 유지) |
| classic `featureIntro` 표시 자리 | 피처가 없어 데이터만 채웠다 | 데이터만 둔다 | 변경 없음 |
| 규칙 한 줄 «봤음» 서버 저장 | 지금은 기기별(localStorage) | 기기별 유지 | 변경 없음 |
| astral 프레임 영어 제목 | 타이틀 그림으로 덮는다 | 글자 없는 프레임으로 다시 그린다 | 그림 레인이 재생성(1장)·frameLayout 실측 갱신. `polish-results/laneC.md` «2차 이어서» |
| 심볼 재생성 한도 초과분 | laneC 표 #5·#6(shiba·sheriff)은 한도가 남을 때만 | (그대로) | `polish-results/laneC.md` |
| garden·deepsea·forge 작은/큰 당첨 음량 | laneD가 측정만 하고 결과를 적는다 | (그대로) | `polish-results/laneD.md` |
| 소리 최종 귀 판정 | 사용자 몫(earshot 수치는 참고) | (그대로) | 사용자 몫 |

### 11-1. 수학 변경과 공정성 검증(시드 공개 재계산)

코드 확인 결과 **라운드에 수학 버전·해시를 저장하는 구조가 없다.** `rounds` 테이블(`apps/api/src/db/schema.ts`)은 시드·정지 위치·`stateBefore`·지급만 두고,
`GET /rounds/:id/seed`(`apps/api/src/routes/rounds.ts`)도 버전을 내지 않는다. manifest `version`은 스키마 검사 말고 어디서도 읽지 않는다.
허브 검증(`GameScreen.tsx` `handleRevealSeed`)은 **이 세션의 마지막 결과(`lastResult`) 하나만**, 게임에 들어올 때 받은 math(`GET /games/:id/math`, 캐시 300초)로 다시 돌린다.
과거 라운드를 고르는 검증 화면은 없다.

| 경우 | 영향 |
|---|---|
| 배포 전에 게임을 열어 둔 탭(또는 캐시 300초 안)에서 배포 뒤 스핀을 검증 | 시드 해시·정지 위치는 맞고(두 게임 모두 스트립과 릴 정지 RNG 순서 불변) **금액만 «불일치»**로 보일 수 있다. astral은 깃펜 4·성반 4 당첨이 있는 판만, volcano는 불씨 확률·값표가 바뀌어 불씨가 나는 판 대부분 |
| 배포를 걸친 volcano 프리스핀 라운드 | 옛 carry(칸 0~3, 합계 ≤ 300)가 새 규칙으로 이어진다. 칸 3이면 다음 불씨에 바로 가득, 합계 30 초과는 이어지는 첫 스핀에서 불씨와 관계없이 30으로 눌러 읽는다(forge.ts `Math.min(carry.heat, heatCap)`). 서버 결과는 일관되지만(새 math로 계산·저장) 플레이어가 보기엔 규칙이 중간에 바뀐다 |
| 옛 라운드를 외부 도구로 지금 math로 재계산 | 배포 전 라운드는 금액이 틀리게 나온다(정지 위치는 맞음) |
| 체험판 | 서버 저장 기록이 없고 탭 안 API가 같은 번들 math를 쓰므로 영향 없음 |

대안(이번에는 하지 않음, API·shared·허브 레인 몫): ① `rounds`에 `math_hash`(rtp-sim `mathHash`와 같은 방식, featureBuy·이름 제외) 또는 manifest `version` 열 추가 → seed 응답에 싣고,
허브는 자기 math 해시와 다르면 «다른 수학 버전의 라운드라 금액 재계산을 건너뜀»으로 표시. ② 배포 때 옛 math를 `games/<id>/math@<version>.json`으로 남겨 버전별 재계산.
③ 당장 운영으로는 volcano 프리스핀 세션이 없는 시점에 배포하고, 허브 math 캐시(300초)가 지난 뒤 검증 안내. 이번 변경은 ①이 들어가기 전까지 위 표의 한계를 가진다.

---

## 12. 구현 결과 (통합·QA 1차, 2026-12-02)

레인별 자세한 결과는 `docs/research/polish-results/laneA~D.md`에 있다. 이 절에는 통합 QA에서 다시 확인한 것, 고친 것, 못 한 것만 적는다.
QA 환경: 개발 스택(API 9015·허브 5415, 디버그 프리셋)과 체험판 미리보기(5465), 헤드리스 크롬 390×844·430×932, DPR 2. 스크립트·원본 스크린샷은 저장소 밖 `D:/park/tgslot-wt/_qa/review-qa1/polish/`에 두고, 고친 뒤 화면 몇 장은 `docs/research/polish-shots/after/`에 남겼다.

### 12.1 게이트

| 게이트 | 결과 |
|---|---|
| `pnpm -r typecheck` | 통과 |
| `pnpm -r --no-bail test` | 전부 통과. shared 18 · bot 15 · slot-engine 556 · game-sdk 158 · renderer 1118 · api 381 · theme-gen 242 · rtp-sim 396(+7 skip) · sim 32 · hub 1219. 처음 돌렸을 때 api `featureBuy.test.ts` 1건이 실패했다. 한 지갑으로 세 보너스를 연달아 사면 앞 판 당첨(무작위)에 따라 402가 나는 기존 테스트 결함이라, 사례마다 새 지갑을 쓰게 고쳤다(3회 연속 통과). 마지막 전체 실행에서는 api `stageRoulette.test.ts`의 «프리셋을 20,000회 안에 찾는다» 1건이 409로 한 번 흔들렸다. 단독 4회와 api 전체 재실행(381)은 모두 통과했다. API 코드는 바꾸지 않았고, 무작위 탐색이라 생기는 기존 흔들림으로 본다. |
| `pnpm pack:check` | 지금 작업 트리에서는 오류 19건이 나는데, 전부 새 그림(`title.webp` 13장, volcano 당첨 시트 6개)이 «git에 추적되지 않음»이라서다. 임시 인덱스(`GIT_INDEX_FILE` 사본에 새 파일을 add)로 돌리면 **13팩 오류 0 · 경고 0**이다. 리드가 add하면 사라진다. |
| `pnpm --filter @tgslot/hub build:demo` | 성공. 미리보기 430에서 로비 → royal·idol·aurora 진입 후 각 3스핀, 잔액 차감, 콘솔 오류 0(`after/` 장면 외 원본 `shots/demo-*.png`). |
| 골든·`math.json`·감사 | 손대지 않음 |

### 12.2 13종 로비 → 진입 → 스핀 (390·430)

13종 × 2뷰포트 모두 진입 후 1스핀이 정상이었고 콘솔·네트워크 오류는 0이었다(`sweep-390.json`·`sweep-430.json`). 결과는 다음과 같다.
- 헤더 제목: 모두 한 줄이고 말줄임은 0이다. 390에서는 shortName이 15~16px, 430에서는 전체 이름이 14~16px이다.
- 타이틀 그림: 13종 모두 `shown`이고, 판 위쪽에 놓여 판(셀) 크기를 줄이지 않는다.
- 소품: 13종 모두 텍스처 1장, 스프라이트 6~24개다.

고치기 전 장면(`polish-shots/royal-free-small.jpg`·`volcano-enter.jpg` 등)과 비교했다.
- 헤더 두 줄 꺾임(«로열 / 다이아몬드 777»)이 사라졌다.
- royal 프레임에 박혀 있던 영어 제목 대신 한국어 타이틀 그림이 들어갔다.
- 5×3 프레임 6종이 세로형이 되어 심볼이 커졌다(셀 수치는 laneC 표: royal 70.3/77.5px 등).

모아 본 장면: `after/sheet-idle-390-a.jpg`·`sheet-idle-390-b.jpg`.

### 12.3 확인표 재실행 (통합 QA가 직접 1회)

| # | 결과 | 근거 |
|---|---|---|
| A1·A5 shiba 프리스핀(430) | 통과. 패널 «라운드 합계 / 164 / 프리스핀 8회 · 베팅의 3.2배», 다음 스핀에서 비워짐 | `after/shiba-round-total-430.jpg` |
| A3·A6·A8 aurora 얼려 두기(390·430) | 통과. 진입 팝업 규칙 한 줄 «가장 큰 당첨 그림이 얼어서 남고, 언 칸 수가 배율이 돼요.»가 settled 뒤에 보였다. 라운드 내내 상단 잔액 10,031로 고정 → 팝업을 닫으면 10,783(+752 = 라운드 합계). 430: 244,238 → 247,274(+3,036) | `after/aurora-entry-intro-390.jpg`·`aurora-round-total-390.jpg` |
| A4·A6 kraken 코인 리스핀(430) | 통과. 리스핀 동안 잔액 214,312 고정 → 동굴을 나온 뒤 «코인 리스핀 합계 / 11,600 / 코인 리스핀 · 베팅의 58.0배», 잔액 = 서버 값 | `r2-kraken.log` |
| A10 kraken·hanbok·idol 첫 진입 배너 | 통과(세 문장 모두 표시) | `r-*.log` |
| A12 종료 팝업 파티클 | **처음엔 실패 → 고침**(12.4 ①). 룰렛 요약 카드는 파티클 0 | `after/aurora-exit-particles-behind-430.jpg`·`shiba-exit-particles-behind-390.jpg`·`idol-roulette-summary-390.jpg` |
| A13 헤더 제목 | 통과(12.2) | `sweep-*.json` |
| B7·C2 타이틀 그림 | 통과. 다만 idol 룰렛 화면에서 정보 줄과 겹쳤다 → **고침**(12.4 ②) | `after/idol-roulette-no-title-overlap-390.jpg` |
| B11 R1 memory-smoke | 12.5 | `memory/memory-2026-12-02T07-17-25.json` |
| B12 R2 | 미달(12.6) | `r2/` |

나머지 줄(A2·A7·A9·A11·A14~A18, B1~B6·B8~B10·B13, C1·C3~C6, D1~D4)은 각 레인 결과의 기능별 1회 확인을 그대로 받았다. 통합 화면에서 어긋난 것은 보지 못했다.

### 12.4 통합 QA가 고친 것

1. **T7 종료 팝업 파티클이 여전히 글자를 덮음.** aurora(390·430)와 shiba 종료 팝업에서 눈송이·조각이 «프리스핀 8회»·«베팅의 15배» 위로 지나갔다(고치기 전 `polish-shots/aurora-exit-particle.jpg`와 같은 증상). laneA의 `elementsFromPoint` 검사는 파티클이 `pointer-events: none`이라 잡히지 않았다. 카드 z-index를 2·9로 올리거나 `isolation`, `will-change`를 줘도 크롬에서는 고정 샤워가 글자 위에 그려졌다(CSS 주입 실험 4+4안). 그래서 종료 팝업의 샤워를 **카드 뒤 층(z −1)**으로 내렸다. 파티클은 카드 밖에서만 보이고 카드 안 글자 위로는 0이다. `WinCelebrationFx`에 `showerBehind`를 추가하고 RoundPopup 종료에서 켰다(`WinCelebration.tsx`·`.css`, `RoundPopup.tsx`, 테스트 1줄).
2. **idol 룰렛 화면에서 타이틀 그림이 정보 줄과 겹침.** «응원봉 ×N · 분홍 칸 2배» 칩이 타이틀 글자 위에 겹쳤다(laneB 보고). 렌더러에 선택 메서드 `setTitleLogoHidden(hidden)`을 추가했다(`types.ts`·`internal.ts`·`createRenderer.ts` 파사드, 준비 전 호출은 기억했다가 적용). GameScreen은 무대 룰렛이 열려 있는 동안 타이틀 그림을 숨긴다. 룰렛이 끝나면 다시 보인다(`titleLogo.shown` false → true 확인).
3. **배수 표기 통일(ko).** 종료 팝업·말판·룰렛 요약은 «베팅의 ×1.6», 새 라운드 합계 패널은 «베팅의 1.6배»로 한 화면에서 두 표기가 섞였다. `winBandMultiple`·`forgeExitBetMultiple`·`gardenRoundMultiple`을 «베팅의 {x}배»로 맞췄다(en 그대로).
4. **memory-smoke 스크립트 보강.** (a) 기본 출력 폴더를 저장소 밖 개인 경로에서 OS 임시 폴더(`tgslot-memory-smoke`)로 바꿨다. (b) 이어지는 말판·룰렛 화면이 커튼 뒤에 붙는 사이 «한가함»으로 오판해 디버그 버튼이 막히던 것을 고쳤다. 지금은 보너스 화면이 없고 한가한 상태가 1초 이어져야 끝난 것으로 본다. 앞의 두 번 실행은 hanbok에서 멈췄고, 세 번째에 끝까지 돌았다.
5. **api 테스트 결함.** 12.1 참고.

### 12.5 R1 메모리 (memory-smoke, 13종 × 2바퀴, 게임마다 큰 당첨 2회 시도)

| 시점 | JS 힙 MB | 노드 | 리스너 | 렌더러 MB | GPU MB | 놀고 있는 그림 MB |
|---|---|---|---|---|---|---|
| start | 14.19 | 231 | 219 | 264.7 | 236.0 | 0 |
| L1 end | 23.02 | 313 | 242 | 519.8 | 239.9 | 93.4 |
| L2 end | 24.84 | 313 | 242 | 583.3 | 396.7 | 93.4 |

- 실제 큰 당첨 46회, 탭 크래시 0이었다. 2바퀴째 증가는 JS 힙 +1.82MB, 노드 +0, 리스너 +0으로 합격선(≤4MB·≤200·≤50) 안이다.
- 놀고 있는 그림은 상한 96MB 아래였다.
- 같은 게임에 다시 들어갔을 때 소유 텍스처 수가 같거나 줄었다(classic 14→14, royal 16→16, kraken 27→22 — 1바퀴째 kraken은 큰 당첨 판이 연 동굴 소품이 더 살아 있었다).
- 렌더러 프로세스 1바퀴 끝 519.8MB는 laneB의 고치기 전 752MB, 고친 뒤 525MB와 일치한다.
- «가능하면» 줄(렌더러+GPU 2바퀴째 ≤ +60MB)은 이번에도 미달이다(렌더러 +63.5MB). GPU 프로세스는 게임마다 225~503MB를 오르내려 끝 시점 값의 차이(+156.8MB)는 신뢰하기 어렵다. 다음 작업의 가설은 laneB와 같다(전환 클립 Blob, 시트 아틀라스 캐시).
- 프리셋 무장 실패 5건은 직전 판이 «당첨 보여 주는 중»이라 버튼이 잠긴 경우다. 스크립트가 기록하고 넘어간다.

### 12.6 R2 큰 당첨 첫 열림 (royal, 새 브라우저마다 첫 빅윈)

- 지금(사전 준비 켬): 가장 긴 프레임 140·146·146ms(중앙 146)로, 목표 50ms에 못 미친다.
- 이분 실험(CSS 주입):
  - 오버레이를 통째로 숨기면 12ms, 오버레이 뿌리만 남기면 15ms다.
  - 광선만 숨기면 146ms, 배경 연출 전체(광선·충격파·샤워)만 숨기면 146~152ms, 카드만 숨기면 140~145ms다.
  - 그래서 laneB가 지목한 광선 층 하나가 원인이 아니다. 배경 연출과 카드가 처음 칠해질 때 각각 비슷한 값이 든다.
- 사전 준비를 끄면(`[data-prewarm]` 숨김) 첫 열림은 176ms가 되지만, 대기 화면의 사전 준비 순간 끊김은 6~16ms로 줄어든다. 켜 두면 첫 열림 146ms에 더해 **대기 화면이 사전 준비 순간 79~181ms 끊긴다**. 명세의 «사전 준비가 50ms 넘게 막지 않는다»를 어기는 셈이다.
- 헤드리스 크롬은 GPU 없이 소프트웨어(SwiftShader)로 래스터한다. 그래서 이 수치는 실기기 값과 다를 수 있다. **결정 대기**: 실기기(텔레그램 웹뷰)에서 첫 열림과 대기 끊김을 재고, 사전 준비를 유지할지·끌지·카드와 배경 연출을 가볍게 할지 정한다. 이번에는 사전 준비를 laneB 구현 그대로 두었다.

### 12.7 못 한 것·결정 대기 (추가분)

| 항목 | 이유 |
|---|---|
| R2 50ms | 12.6. 실기기 측정이 먼저다 |
| R1 «가능하면» 줄 | 12.5. 다음 작업 |
| T8 대기 화면 변화 2% 이상 | 4/13종(laneB). 소품이 프레임 아래 층이라 프레임이 화면 대부분을 덮는 게임은 보이는 자리가 적다. «프레임 위 층 허용» 여부가 결정 대기다 |
| T3 shiba·kraken 셀 | 66.7/73.6, 68.5/75.5px로 목표 70/77에 못 미친다(laneC). 재생성 한도 때문에 다음 작업 |
| laneC 심볼 남은 목록 | aurora 낮은 심볼 4종+와일드, kraken 낮은 심볼 채도, shiba 등급 원판, sheriff 낮은 심볼(Codex 한도) |
| T5 volcano 연쇄 2단 판 | 3.97초로 목표 3.2초 초과(laneB) |
| 표기 | aurora 종료 팝업은 «프리스핀 12회», 패널은 «얼려 두기 12회». 뜻은 같고 고치지 않았다 |
| 사운드 귀 판정 | 사용자 몫(laneD 수치는 참고) |
| 남은 프로세스 | 다른 레인이 띄운 API 감시 프로세스(`tsx watch src/index.ts`, PID 18088·22080/25260·63424·65328·24992)가 남아 있다. 통합 QA가 띄운 것(API·허브·미리보기)은 PID로 모두 껐다. 남은 것은 소유가 확인되지 않아 건드리지 않았다 |

## 13. 구현 결과 (통합·QA 2차, 2026-12-02)

1차 결과 뒤 들어온 리뷰(필수 4건 + 권고)를 반영했다. QA 환경은 1차와 같다(개발 스택 API 9015·허브 5415 + 디버그 프리셋, 체험판 미리보기 5465, 헤드리스 크롬 390×844·430×932, DPR 2). 스크립트·원본 스크린샷은 저장소 밖 `D:/park/tgslot-wt/_qa/review-qa2/polish2/`, 고친 뒤 장면은 `polish-shots/after/qa2-*.jpg`.

### 13.1 리뷰 필수 4건

| # | 문제 | 고친 것 | 확인 |
|---|---|---|---|
| ① | volcano 종료 팝업 «베팅의 3배»(250/100을 반올림) ↔ 패널 «베팅의 2.5배». garden 팝업은 0.1 반올림이라 내림 패널과 어긋날 수 있음 | `roundFlow.ts` `withForgePopup`·`withGardenPopup`이 배수를 «종료 팝업 총액 ÷ 베팅» 그대로 싣고, `RoundPopup.tsx`가 패널과 같은 `floorMultipleLabel`(0.1 내림)로 그린다. 테스트 `roundTotal.test.ts`(250/100 → 팝업·패널 모두 «베팅의 2.5배») | volcano 430: 팝업 «390 · 베팅의 19.5배» = 패널 «라운드 합계 390 / 프리스핀 10회 · 베팅의 19.5배»(`after/qa2-volcano-exit-multiple-match-430.jpg`). garden 390: 팝업·패널 모두 «2,626 · 베팅의 65.6배»(`after/qa2-garden-exit-multiple-match-390.jpg`) |
| ② | 병합 계약: 신작 팀은 `shortName`·`featureIntro`를 `{ en 필수, ko 선택, 상한 없음 }`으로 넣었고, 신작 영어 문장 2개가 이쪽 상한(90자)을 넘음 | 이쪽 shape(`{ ko, en }` 둘 다 필수)는 그대로 두고 `featureIntro.en` 상한만 **90 → 130자**로 올렸다(배너는 폭 340px에서 여러 줄로 감싼다). 신작 3팀 manifest를 읽어 보니 모두 ko를 채웠고(ko 54~55자 ≤ 60), en은 marble 109·poker 122·turning 83자, shortName은 ko 5~6자·en ≤ 13자라 **이 브랜치 스키마 정의를 고르면 세 manifest가 고치지 않고 통과**한다. `manifest.ts`·`manifest.test.ts`(131자 거부) | game-sdk 테스트 |
| ③ | `RendererCore.setTitleLogoHidden`이 필수라 new-a `PegBoardCore`가 병합 즉시 타입 검사에서 깨짐 | `internal.ts`에서 선택 메서드(`setTitleLogoHidden?`)로 바꾸고 `createRenderer.ts`는 `core.setTitleLogoHidden?.()`로 부른다(다른 신작 코어의 선택 메서드 관례와 같다) | `pnpm -r typecheck` |
| ④ | R2 사전 준비가 대기 화면을 79~181ms 끊음(얻는 것은 30ms) | **기본 꺼 둠.** `useCelebrationPrewarm`에 `enabled`(기본 `CELEBRATION_PREWARM_ENABLED` = 빌드 변수 `VITE_CELEBRATION_PREWARM === 'true'`)를 두고 꺼져 있으면 예약도 하지 않는다. 실기기 측정 때 이 변수로 켜서 잰다. 테스트 1건(기본 꺼짐) | 개발 스택·체험판 대기 화면에서 사전 준비 껍데기(`[data-prewarm]`) 0회 |

### 13.2 권고 중 고친 것

| 항목 | 고친 것 | 확인 |
|---|---|---|
| 레벨업 카드가 타이틀 그림을 덮어 제목 글자가 삐져나옴 | `LevelUpCard`가 무대 위 카드가 떠 있는지 `onStageCardChange`로 알리고, GameScreen이 그동안 `setTitleLogoHidden(true)`(룰렛 숨김과 OR). 상단바 모드 카드는 숨기지 않는다. 테스트 1건 | candy 390 실제 레벨업(Lv.2→3)에서 카드가 뜬 동안 `titleLogo.shown=false`(`after/qa2-levelup-title-hidden-390.jpg`) |
| hanbok 말판 규칙 한 줄·«기회 5번» 배너가 진입 커튼에 가림 | 말판 시작(`started`)을 커튼이 걷히기 시작할 때 → **다 걷힌 뒤**로 옮겼다(`useBoardBonus.tsx`, 배경음 전환은 그대로 걷힐 때). 테스트 2건 조정 | 배너와 규칙 한 줄이 커튼 없이 함께 보임(`after/qa2-hanbok-intro-after-curtain-390.jpg`, 3.5초 전부 노출) |
| 헤더 제목이 잔액 자릿수에 따라 바뀜(candy 9,268 «캔디 클러스터 팝» ↔ 10,054 «캔디 팝») | `useHeaderTitle`: 오른쪽 숫자 여유 20px를 빼고 고르고, 게임 진입·화면 폭 변화·웹폰트 로드 때만 새로 고른다. 그 사이 제목 칸이 줄면 «줄이는 쪽»으로만 바꾼다(`headerTitleRank`). 웹폰트가 늦게 오면 폭 캐시를 비우고 다시 잰다. jsdom에서는 캔버스를 부르지 않아 hub 테스트 로그의 `getContext` 잡음 18줄이 사라졌다. 테스트 1건 | candy·garden·royal 390에서 8스핀 동안 제목 그대로(잔액 23,850 → 24,460). 13종 × 390·430 모두 한 줄·잘림 0(`sweep.json`) |
| 피처 이름이 한 흐름에서 섞임 | ko: 주문 라운드 패널 «주문 라운드 N회» → **«라운드 스핀 N회»**(진입 팝업·버튼과 같은 말), 팝업 «라운드 총합» → **«라운드 합계»**(패널 라벨과 같은 말), aurora 패널 «얼려 두기 N회» → **«프리스핀 N회»**(종료 팝업과 같은 말). en도 같게(`Round spins`·`Free spins`) | candy 390: 팝업 «라운드 스핀 10회 · 라운드 합계 234» = 패널 «라운드 합계 234 / 라운드 스핀 10회 · 베팅의 5.8배»(`after/qa2-candy-exit-names-390.jpg`). aurora 390: 패널 «라운드 합계 1,359 / 프리스핀 8회 · 베팅의 27.1배» |
| hanbok 패널 «말판 합계 1,450»에 트리거 판 라인 100이 들어 있음 | 라벨을 **«이번 판 합계»**(en `Spin total`)로 바꿨다. 금액은 라인 + 초롱 + 말판 그대로, 아래 줄 «말판 +N»은 말판 몫 | «이번 판 합계 6,250 / 말판 +6,150»(`after/qa2-hanbok-spin-total-390.jpg`) |
| 도움말·설정 터치 영역 42px | 테두리 있는 아이콘은 `::before` inset −7px(절대 위치 기준이 패딩 박스라서). 설정 버튼 왼쪽 여백 4 → 6px로 두 터치 영역 겹침을 줄였다 | 실측(elementFromPoint 0.5px 간격): 뒤로 44.5×44.5, 도움말 44.5 높이·폭 42(오른쪽 2px만 설정과 겹침), 설정 44.5×44.5 |
| 지난 게임 미션 토스트가 다음 게임 진입 화면 타이틀 위에 뜸 | `MissionToast`가 언마운트(게임 화면을 떠날 때) 남은 알림 큐를 비운다. 받지 않은 미션은 미션 탭에 남는다. 테스트 1건 | 단위 테스트 |
| idol 도움말 «와일드는 2·3·4·5번 릴에만»과 «릴 2~5에만» 중복 | 무대 룰렛 게임은 규칙 카드의 와일드 릴 줄을 빼고 룰렛 도움말 카드 한 곳에서만 말한다(`FeatureRules.tsx`). 테스트 1건 | 도움말 4탭 «합니다» 0·중복 0(`help.json`) |
| 개발 전용 진단 `window.__tgslotDiag` 정리 함수 없음 | 여러 줄 effect로 풀고, 언마운트·렌더러 교체 때 `delete window.__tgslotDiag` | memory-smoke가 그대로 읽음 |
| memory-smoke 개인 경로 기본값·프로세스 증가 경고 | `PW_CORE`를 필수 환경 변수로(없으면 사용법 출력 후 종료 코드 2). 2바퀴째 렌더러 +60MB·브라우저 +30MB를 넘으면 `WARN` 줄 | 13.4 |
| `game.ts` 프리스핀 도중 `/me` 갱신 뒤 잔액이 한 번 내려감 | 순수 함수 `roundHoldBase`: 표시 잔액이 이미 서버 값이면 덜어 둔 몫을 0부터 다시 센다. 테스트 2건(순수·스토어) | 단위 테스트 |
| 테스트 빈틈 ①·② | `GameScreen.roundTotal.test.tsx`(종료 팝업이 뜨면 라벨·금액·아래 줄이 같은 총액, 다음 스핀에서 지워짐), `gameRoundHold.test.ts`(도중 갱신) | hub 테스트 |
| 연쇄 2단 이상 베팅 미만 판이 3.6~4.9초 | `cascadePaceFor`: 베팅 미만이면서 연쇄 2단 이상이면 0.5 → 렌더러 하한 0.4. 테스트 1건 | 단위 테스트(실측 초 수는 다음 확인) |
| sheriff 회전초가 속 빈 주황 고리 | 코드 드로잉을 «흩어진 곡선 가지 30개 + 옅은 속 채움» 덤불 공으로(`pixi/stageProps.ts`, 결정론) | `after/qa2-sheriff-tumbleweed-crop.jpg` |
| classic 전구 점멸이 타이틀 그림에 가림 | classic `stageProp`을 `frameTop` → `line`(프레임 아래 받침 띠, `[0.08, 0.93, 0.92, 0.93]`)으로 옮겼다(theme.json 소품 키만) | 받침 띠에 전구 12개가 보임(`after/qa2-classic-bulbs-bottom-390.jpg`) |
| `prompts.ts` `1024x1280` 경고 | 주석에 «openai는 거부, codex/comfy 전용»을 이 크기에도 적었다 | — |

### 13.3 게이트·확인표

| 게이트 | 결과 |
|---|---|
| `pnpm -r typecheck` | 통과 |
| `pnpm -r --no-bail test` | 전부 통과(마지막 실행): shared 18 · bot 15 · slot-engine 556 · game-sdk 158 · theme-gen 242 · renderer 1118 · api 381 · rtp-sim 396(+7 skip) · sim 32 · hub 1229. 앞선 전체 실행 세 번에서는 부하 때 5초 시간 초과가 흔들렸다(renderer `anticipationFx` 첫 테스트가 pixi 첫 import를 떠안음, theme-gen codex, api app, hub RoundPopup 규칙 한 줄 알림). 모두 단독 실행은 통과했고, 앞의 둘 중 renderer는 `beforeAll`로 pixi를 미리 불러 두게, hub는 알림을 `waitFor`로 기다리게 고쳤다(테스트만) |
| `pnpm pack:check` | 작업 트리 그대로는 1차와 같은 오류 19건(새 그림 19개가 git 미추적). 임시 인덱스 사본에 `games/` 새 파일을 add하고 돌리면 **13팩 오류 0 · 경고 0**. 실제 인덱스 staged 0 |
| `pnpm --filter @tgslot/hub build:demo` | 성공. 미리보기 390에서 classic·candy·hanbok 각 3스핀, 잔액 10,000 → 9,873, 콘솔 오류 0, 사전 준비 껍데기 0 |
| 13종 로비 → 진입 → 1스핀(390·430) | 26회 모두 스핀·오류 0, 헤더 한 줄(scrollWidth = clientWidth), 타이틀 그림 13종 `shown` |
| 확인표 재실행 | A1·A5(volcano·garden·candy·aurora 라운드 합계), A6(잔액: 라운드 동안 고정 → 팝업 닫으면 서버 값, 4종), A10(hanbok 배너·규칙 한 줄), A13(제목), T10 터치·문체, B7(레벨업 중 타이틀 숨김), B11(memory-smoke) |

### 13.4 R1 memory-smoke (13종 × 2바퀴, 큰 당첨 47회)

| 시점 | JS 힙 MB | 노드 | 리스너 | 렌더러 MB | GPU MB | 브라우저 MB |
|---|---|---|---|---|---|---|
| start | 14.1 | 216 | 220 | 250.3 | 241.6 | 41.2 |
| L1 end | 23.86 | 317 | 243 | 526.4 | 267.5 | 84.6 |
| L2 end | 25.45 | 326 | 251 | 593.3 | 437.2 | 122.2 |

- 탭 크래시 0. 2바퀴째 증가: JS 힙 +1.59MB, 노드 +9, 리스너 +8로 합격선 안이다(1차 +1.82MB·0·0과 같은 수준).
- 새 경고 줄이 동작했다: `WARN renderer process +66.9MB`, `WARN browser process +37.6MB`. 1차(+63.5·+37.4MB)와 같은 힙 밖 증가이고, 원인은 아직 좁히지 못했다(13.5).
- 원본: `_qa/review-qa2/polish2/memory/memory-2026-12-02T09-09-40.json`.

### 13.5 못 한 것·결정 대기

| 항목 | 상태 |
|---|---|
| R2 첫 열림 50ms | 사전 준비를 꺼서 지금 첫 열림은 1차 측정대로 약 176ms(헤드리스 소프트웨어 래스터). 실기기(텔레그램 웹뷰)에서 `VITE_CELEBRATION_PREWARM=true` 빌드와 비교해 켤지, 카드·배경 연출을 가볍게 할지 정한다 |
| R1 힙 밖 증가 | 2바퀴째 렌더러 +66.9MB·브라우저 +37.6MB. JS 힙·노드·리스너·GL 텍스처 수는 평평하다. 가설은 전환 클립 Blob과 해독본, 시트 아틀라스 캐시, Blink 이미지 캐시. 다음 작업에서 `--games <하나>`로 한 게임만 반복해 좁힌다 |
| T8 대기 화면 변화 2% | 회전초 모양·classic 전구 자리만 손봤다. «소품을 프레임 위 층에도 둘지»는 결정 대기 |
| T3·받침 | shiba·kraken 셀 목표 미달, 5×3 새 프레임 받침의 빈 띠(fruit·sheriff·hanbok·shiba 100~125px)는 그림 재생성 몫(Codex 한도) |
| laneC 남은 심볼 | aurora 낮은 심볼 4종·와일드, kraken 낮은 심볼 채도, shiba 등급 원판, sheriff 낮은 심볼 |
| T5 volcano 2단 판 | 0.4 빠르기를 넣었지만 자연 플레이 실측 초 수는 다시 재지 않았다 |
| idol 룰렛 안쪽 고리 글자 | 빽빽함 그대로(손대지 않음) |
| volcano 0원 프리스핀 | 프리스핀 10회가 0원으로 끝난 판(팝업 «아쉽게도…»는 정상). 최저 보장은 수학 변경이라 범위 밖 — «화로 가득» 빈도 건과 함께 결정 대기 |
| 사운드 | 최종 귀 판정은 사용자 몫 |

### 13.6 병합 안내 (리드)

1. **순서**: 이 브랜치(slot/review)를 먼저 병합하고 신작 3팀이 그 위로 맞춘다.
2. **manifest `shortName`·`featureIntro`**: 이 브랜치 정의(`{ ko, en }` 필수, en 상한 130)를 고른다. 신작 manifest 셋은 그대로 통과한다(13.1 ②).
3. **텍스트 충돌이 확실한 곳**: game-sdk `theme.ts` `SOUND_PRESETS`와 renderer `types.ts` `SoundPreset` 한 줄(new-b `teahouse` + 이쪽 `royal` 둘 다 남긴다), `ThemeFileSchema`·`Theme`·`themeAssetRefs`의 `titleLogo`(new-a·new-b도 넣었다 → 키와 `push('titleLogo')`는 하나만), `types.ts` `SpinToOptions` 끝(new-c `turnBox`), `diagnostics.ts` 필드, `createRenderer.ts` pending 필드, `pixiRenderer.ts`(new-b·new-c).
4. **new-a `PegBoardCore`**: `setTitleLogoHidden`은 이제 선택이라 없어도 타입 검사를 통과한다. 다만 테마 그림을 `AssetLease` 없이 `loadImageTexture`로 받아(R1 수명 장부 밖) 게임을 나가도 그림이 내려가지 않는다 → 병합 뒤 lease를 넘기게 고친다(`pegBoardCore.ts:1446-1453`).
5. **커밋 메시지에 밝힐 것**: `apps/api/src/routes/featureBuy.test.ts` 수정은 명세 §9 «apps/api는 아무도 안 건드림»의 예외다(테스트만, 사례마다 새 지갑).
6. **git add 대상 새 파일**: `games/*/theme/title.webp` 13개, `games/volcano-forge/theme/sheets/*`, `apps/hub/scripts/memory-smoke.mjs`, 레인 신규 소스·테스트(`git status`의 `??` 전부, 2차 추가분 `apps/hub/src/components/game/GameScreen.roundTotal.test.tsx`), `docs/research/POLISH_SPEC.md`, `docs/research/polish-results/`, `docs/research/polish-shots/after/`.

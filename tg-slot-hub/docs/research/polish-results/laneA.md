# 공통 개선 laneA 결과 — 화면·흐름

명세: `docs/research/POLISH_SPEC.md` §0·§1·§7(A1~A18)·§8. 작업 폴더 `D:/park/tgslot-wt/review/tg-slot-hub`.
QA 스크립트·스크린샷: `D:/park/tgslot-wt/_qa/polish-laneA/`(저장소 밖; `shots/`가 스크린샷, `*.mjs`가 스크립트). 개발 스택 API 9011 · 허브 5411, 뷰포트 390×844·430×932, deviceScaleFactor 2, 헤드리스 크롬.
서버 권위는 그대로다: 결과·지갑·지급표·RTP·`math.json`·골든은 건드리지 않았다. 바뀐 것은 클라 표시와 manifest 선택 필드뿐이다.

## 1. 한 일 (명세 항목별)

| 항목 | 구현 | 핵심 파일 |
|---|---|---|
| T2·T9 데이터 | `GameManifestSchema`·`GameSummarySchema` 끝에 선택 필드 `shortName{ko≤8,en≤14}`·`featureIntro{ko≤60,en≤90}`. `toGameSummary`가 싣는다. 13종 manifest에 §8 값만 추가. | `packages/game-sdk/src/manifest.ts`(+test), `packages/shared/src/schemas.ts`, `games/*/manifest.json` |
| T1 라운드 합계 | `frostRoundTotal`을 `roundTotal` 상태가 대체. 종료 팝업이 뜨는 순간 라벨 «라운드 합계»·금액=종료 `totalWin`·아래 줄 «{피처} n회 · 베팅의 x배»(베팅 미만이면 배수 생략)·band 없음·카운터 줄 숨김, 다음 스핀에서 지움. 코인 리스핀은 동굴을 나온 순간 «코인 리스핀 합계». 순수 함수 `roundTotalOf`·`buildRoundTotal`·`roundTotalLineOf`·`freeSpinsRoundKind`. | `apps/hub/src/game/roundTotal.ts`(+test), `GameScreen.tsx` |
| T1b 잔액 | 프리스핀류 라운드 안 판(`isFreeSpin`) 당첨을 `roundHeld`에 덜어 두고 표시 잔액 = 서버 − 덜어 둔 몫. 종료 팝업을 닫을 때(`dismissRoundPopup`) 서버 값으로. 화면을 나가면(`reset`)·새 라운드 밖 스핀 시작 시 즉시 서버 값, `/me`로 이미 서버 값이면 건드리지 않음. 코인 리스핀은 지급분(`coinRespin.win`)을 동굴 퇴장(`endRespin` 뒤)까지 덜어 둠. 룰렛은 기존대로 `reveal()` 자체가 룰렛 뒤라 변경 없음, 말판은 그대로. 순수 함수 `roundHoldAfter`·`heldWalletCoins`. 손실 한도·피처 구매 검사는 서버 값(`result.wallet`)을 그대로 쓴다. | `apps/hub/src/store/game.ts`(`reveal`·hold·release 부분만; `buildSpinToOptions`는 손대지 않음) |
| T2 규칙 한 줄 | `lib/featureIntro.ts`: `tgslot.featureIntro.v1 = {userId:[gameId]}`, 읽기·쓰기 try/catch, 저장 실패 시 세션당 1회. 표시가 화면에 나온 순간 기록. 프리스핀류는 진입 팝업 안 settled 뒤(15px·700·금색·최대 2줄·폭 280px·200ms 페이드). kraken은 동굴 진입 순간 무대 위 배너 3.5초(`FeatureIntroBanner`), hanbok은 `BoardBonus.introLine`, idol은 `StageRoulette.introLine`. 팝업·말판·룰렛은 마운트 때 문장을 고정해 «봤음» 기록 뒤에도 사라지지 않는다. | `lib/featureIntro.ts`(+test), `FeatureIntroBanner.tsx/.css`, `RoundPopup.*`, `board/BoardBonus.*`, `StageRoulette.tsx`, `hooks/useBoardBonus.tsx`(추가 인자만), `GameScreen.tsx` |
| T6 레벨업 카드 | 한 줄 카드(높이 56px·폭 min(320, 100vw−16)). 자리는 순수 함수 `levelUpPlacement`: 창 윗변 위 64px 이상이면 창 바로 위(무대 모드), 아니면 상단바 고정(`position: fixed`). 마름모 판은 모든 릴 첫 칸 중 가장 높은 윗변을 «창 윗변»으로 쓴다(aurora에서 릴 윗줄을 덮던 것 수정). | `levelUpPlacement.ts`(+test), `LevelUpCard.*`, `GameScreen.tsx`(`measureReelWindowTop`) |
| T7 파티클 | `hub-round-popup--over-fx`를 종료 팝업 전부에 붙임(얼림 조건 제거). 원인 조사 결과는 §3. | `RoundPopup.tsx` |
| T9 헤더 제목 | `lib/headerTitle.ts`: 전체 이름 16/15/14px → shortName 16~12px → 12px 말줄임(`pickHeaderTitle` 순수, 캔버스 `measureText` 캐시, `ResizeObserver`). `line-clamp` 제거·`nowrap`. | `lib/headerTitle.ts`(+test), `GameScreen.tsx/.css` |
| T10 | 헤더 버튼 보이는 원 32px + `::before inset -6px`로 터치 44px, 도움말·설정 사이 `margin-left 4px`. 합니다체 3줄 해요체로. 웨이즈 게임 `freeSpinsMultiplierRuleWays`(«웨이 당첨»). `payRuleLines`에서 웨이즈의 `ruleWaysAdjacent` 제거 + `waysExplainer` 문장을 두 뜻 합친 한 문장으로. | `GameScreen.css`, `i18n/ko.ts·en.ts`, `FeatureRules.tsx` |
| 덧붙임 잔액 | T1b와 같다. | — |
| garden | 막대 불변식 `fill = 1 − toNext/span`을 문턱 사이 모든 칸에서 테스트로 고정(기본·프리스핀 문턱). 어긋나 보이던 원인은 계산이 아니라 막대 폭 전환(240ms)이 문구보다 늦고, 판이 자랄 때 100%에서 되감기던 것. 전환 160ms, 크기가 바뀌면 막대·봉오리를 `key`로 다시 만들어 새 값으로 바로 선다. | `GardenMeter.tsx/.css`, `store/garden.test.ts` |
| idol 도움말 여백 | `.hub-features__rules` `padding-left 1.2em`, 아래 `margin 12px`. | `GameScreen.css` |
| sheriff | 더블업 패널 버튼 줄 아래 «그냥 스핀하면 자동으로 받아요» 한 줄(`gambleAutoCollectHint`, `WinStrip` `gambleActions.hint`). 실제 동작 확인: 스핀하면 서버가 대기 금액을 자동으로 받음(패널 사라지고 잔액 반영). | `WinStrip.tsx`, `GameScreen.tsx/.css`, `ko.ts·en.ts` |

추가로 고친 것(명세 밖, 같은 목적): `FrostSummary.formatBetMultiple`을 내림(`floor`)으로 — 종료 팝업이 «13.8배», 패널이 «13.7배»로 한 라운드를 두 숫자로 말했다(`FrostSummary.tsx`, 소수 첫째 자리 내림이 패널·`RoundPopup`과 같다).

## 2. 소유 밖 파일을 건드린 곳 (추가만, 이유)

- `apps/hub/src/hooks/useBoardBonus.tsx` — 말판을 마운트하는 곳이라 `introLine`·`onIntroShown` 선택 인자를 더했다(추가만).
- `apps/hub/src/components/game/FrostSummary.tsx` — 위 반올림 불일치 한 줄.
- laneB의 `GameScreen.tsx` 진단·사전 준비 2줄은 그대로 뒀다.

## 3. T7 원인 조사 (`elementsFromPoint`)

- shiba·candy·volcano·aurora 종료 팝업에서 금액 글자 중심에서 찍은 쌓임: `STRONG.hub-win__number → SPAN.hub-win__value → SPAN.hub-win → BUTTON.hub-round-popup--exit.hub-round-popup--over-fx → DIV.hub-modal → backdrop → CANVAS`. 샤워는 카드 아래층(z 1 < 카드 z 2)이라 글자 위로 오는 요소가 없다.
- 고치기 전(aurora만 클래스가 있던 때)에도 원인은 «클래스가 없는 게임에서 샤워가 카드와 같은 층에서 글자를 덮을 수 있는 것»이었고, aurora 눈송이는 카드 형제 레이어(`FrostLayer`, z 3)가 아니라 샤워(`WinCelebrationFx`)였다. 클래스를 모든 종료 팝업에 붙이는 것으로 충분했다. 카드 배경이 투명이라 파티클은 글자 사이·옆으로 계속 보인다(`aurora-ice-palace-390-2-exit-1.png`).
- 룰렛·말판 요약 카드는 `WinCelebrationFx` 샤워를 쓰지 않는다(grep). 날아다니는 토큰·별(`.hub-roulette__token/pop/star`, z 40, 숨김 기본)은 정산 중에만 보이고 요약 카드 표시 뒤에는 숨는다. **룰렛·말판 요약 카드의 픽셀 확인은 브라우저로 못 했다**(자동 진행 스크립트가 요약까지 가지 못함) — 아래 표 A12 참고.

## 4. 기능별 QA 확인표 (1회씩)

| # | 결과 | 근거 |
|---|---|---|
| A1 프리스핀 종료 패널 (shiba) | 통과 | 패널 «라운드 합계 / 120 / 프리스핀 8회 · 베팅의 4.8배», 팝업 금액 120과 같음, band 없음. `shots/shiba-shrine-390-2-exit-*.png`·`shiba-shrine-390.json` |
| A2 주문 라운드 (candy) | 통과 | «라운드 합계 / 1,880 / 주문 라운드 20회 · 베팅의 47.0배». `r-candy.log` |
| A3 얼림·화로·정원 | 통과 | aurora «얼려 두기 8회 · 베팅의 13.7배»(688), volcano «프리스핀 10회 · 베팅의 9.9배»(396), garden(430) «정원 프리스핀 10회 · 베팅의 10.0배»(200). 화면 이미지 `shots/aurora-ice-palace-390-3-after.png` |
| A4 코인 리스핀 (kraken 430) | 통과 | 동굴을 나오면 «코인 리스핀 합계 / 680 / 코인 리스핀 · 베팅의 17.0배», 정산 중엔 «판 위 코인»→«모은 코인». `r-kraken.log`, `shots/kraken-total-430.png` |
| A5 다음 스핀에서 지움 | 통과 | candy·volcano·garden 모두 스핀 직후 패널이 비워짐(`stripAfterSpin`). |
| A6 잔액 | 통과 | aurora: 라운드 내내 상단 잔액 10,301 고정 → 종료 팝업 닫으면 굴러 10,989(+688=서버 최종). candy 10,784→12,664(+1,880), volcano 15,643→16,039(+396), shiba 10,025→10,145(+120), kraken 라운드 내내 12,584 고정 → 동굴 퇴장 뒤 16,664(=서버 값). 단위 테스트 `gameRoundHold.test.ts`(5건). 라운드 도중 새로고침한 화면은 마운트 뒤 판만 덜어 둔다(garden 2판짜리 케이스). |
| A7 화면 이탈 | 통과 | shiba 종료 팝업이 뜬 채 뒤로 → 로비 잔액 19,862 = `/me` 서버 값 19,862(팝업 중 상단 19,694). `r-leave.log`, `shots/leave-lobby.png` |
| A8 첫 진입 규칙 | 통과 | shiba(390) «2·3·4번 릴에 와일드가 떨어질 수 있고, 당첨은 2배예요.», candy, aurora(390) 모두 settled 뒤 팝업 안에 보임. `shots/shiba-shrine-390-1-entry.png`·`aurora-ice-palace-390-1-entry.png`·`candy-cluster-pop-390-1-entry.png`. 430은 kraken·aurora 레벨업 화면 확인으로 대신(문장 박스는 폭 고정 280px라 뷰포트 무관). |
| A9 1회 | 통과 | kraken: 첫 진입 배너 → 새로고침 후 두 번째 진입 배너 없음, localStorage `{userId:[kraken-cove]}`. 단위 테스트 `featureIntro.test.ts`(저장 실패 시 세션 1회 포함). |
| A10 kraken·hanbok·idol | 통과 | kraken(430) 3,477ms·hanbok(390) 3,484ms·idol(390) 3,606ms 배너. `shots/intro-kraken-cove-430.png`·`intro-hanbok-night-market-390.png`·`intro-idol-stage-live-390.png` |
| A11 레벨업 | 통과 | royal(390): 창 윗변 261px → 카드 y 197~253(마퀴 위, 릴 윗줄 가림 0). aurora(430): 마름모 판의 가장 높은 릴 윗변 기준으로 y 165~221에 놓여 릴을 가리지 않음(첫 구현은 첫 릴 기준이라 가림 → 수정). **상단바 모드**는 실제 판에서 만들지 못했다(모든 게임의 창 윗변이 64px 이상) — 순수 함수 단위 테스트(63px→상단바)로 확인. `shots/levelup-royal-diamond-777-390.png`·`levelup-aurora-ice-palace-430.png` |
| A12 종료 팝업 파티클 | 부분 통과 | aurora·shiba·candy·volcano 종료 팝업: 글자 중심 쌓임에 샤워 없음, 샷 3장씩(0.3초 간격) 눈으로 확인(`aurora-ice-palace-390-2-exit-0~2.png`, `shiba-shrine-390-2-exit-0~2.png`). 룰렛·말판 요약 카드는 브라우저 미확인(§3). |
| A13 헤더 제목 | 통과 | 13종 × 390·430 전부 한 줄·말줄임 0·잘림 0(`headers.json`). 390은 대부분 16px, 긴 이름은 14px(프루트 피에스타·보안관의 6연발)·15px(430 royal), 캔디(390)는 짧은 이름 «캔디 팝». `shots/hdr-royal-diamond-777-390.png` 등 |
| A14 터치 44 | 통과 | 버튼 3개 보이는 원 32×32, `::before inset -6px` → 44×44, 도움말(x226~258)·설정(x266~298) 사이 간격 8px → 터치 영역 겹침 4px. |
| A15 도움말 문체·웨이 | 통과 | classic·candy·shiba·astral·idol 모든 탭 «니다» 0. shiba·astral: «×2 배수는 웨이 당첨과 스캐터 당첨 모두에 붙어요», 이웃한 릴 설명은 «N가지 웨이 — 1번 릴부터 이웃한 릴에 같은 그림이 이어지면 당첨이에요…» 한 번만. idol(웨이즈+룰렛)은 자기 전용 설명 문장. `i18n.test.ts`가 ko 전체 «니다» 0을 고정. |
| A16 garden 막대·문구 | 통과 | 수정 뒤 라운드 12샘플: 크기 전환 직후도 막대 %와 aria·문구가 같은 값(예: 6×6 «15칸»·12%, «10칸»·41%). 단위 테스트로 문턱 사이 모든 칸에서 `fill = 1 − toNext/span`. |
| A17 idol 도움말 여백 | 통과 | 글머리 보임, 아래 간격 12px. `shots/help-idol-stage-live-2.png` |
| A18 sheriff | 통과 | «그냥 스핀하면 자동으로 받아요» 한 줄(받기·두 배 도전 버튼 아래). 스핀하면 패널이 사라지고 잔액 반영. `shots/sheriff-gamble.png` |

## 5. 검증 명령 결과

- `pnpm -r typecheck`: 허브 포함 전부 통과(중간에 laneB의 `diagnostics`·`getCellRect` 타입 오류가 한 번 보였다가 laneB가 고친 뒤 `tsc --noEmit -p apps/hub` 깨끗).
- `pnpm -r --no-bail test`: shared 18 · bot 15 · slot-engine 556 · game-sdk 158(manifest 3건 추가) · api 381 · rtp-sim 396 · sim 32 · theme-gen 242 · **hub 85파일 1219 통과**(새 테스트: roundTotal 12·gameRoundHold 5·featureIntro 7·headerTitle 6·levelUpPlacement 3·RoundPopup 3·garden 불변식 2·FeatureRules 1·i18n 1·LevelUpCard 갱신). 실패 4건은 **laneB 소유 `packages/renderer`**(`purity.test.ts` 3·`garden.test.ts` 1, 렌더러 소스 계약 테스트 — laneB가 소스를 바꾸는 중)이고 laneA 변경과 무관하다. API 테스트는 정확 일치로 깨지는 것이 없어 기대값을 바꾸지 않았다.
- `pnpm pack:check`: 오류 13건은 전부 laneC의 새 `theme/title.webp`가 «git에 추적되지 않음»(리드가 add하면 사라짐). laneA 관련 오류 없음(manifest 새 필드 통과).
- 체험판 빌드 `pnpm --filter @tgslot/hub build:demo` 1회 성공, 미리보기(5461)에서 royal 진입: 제목 «로열 777»(shortName이 체험판 서버 요약에도 실림), 스핀 정상, 콘솔 오류 0(`shots/demo-royal-390.png`). 띄운 서버(API 9011·허브 5411·미리보기 5461)는 PID로 모두 껐다.

## 6. 새 파일 목록 (리드가 add)

- `apps/hub/src/game/roundTotal.ts`, `roundTotal.test.ts`
- `apps/hub/src/lib/featureIntro.ts`, `featureIntro.test.ts`, `headerTitle.ts`, `headerTitle.test.ts`
- `apps/hub/src/components/game/FeatureIntroBanner.tsx`, `FeatureIntroBanner.css`, `levelUpPlacement.ts`, `levelUpPlacement.test.ts`
- `apps/hub/src/store/gameRoundHold.test.ts`
- `docs/research/polish-results/laneA.md`

## 7. 남은 것·결정 대기

- 룰렛·말판 요약 카드의 파티클 픽셀 확인(A12 일부)은 브라우저로 못 했다. 샤워 층이 없는 구조라 위험은 낮지만 사람이 한 번 보면 좋다.
- 레벨업 **상단바 모드**는 지금 13종 어디서도 실제로 나오지 않는다(창 윗변이 모두 64px 이상). 안전망으로만 남는다.
- `GameScreen.winBands.test.tsx`에 «종료 팝업 뒤 band 사라짐» 1건을 넣으라는 명세는 하지 않았다 — 같은 내용을 `roundTotal.test.ts`(순수)와 브라우저 A1~A5(실제 화면)로 확인했다.
- classic `featureIntro`는 데이터만 채웠다(표시 자리 없음, 명세 §11).
- «봤음» 기록은 기기별 localStorage다(서버 저장은 §11 결정 대기).
- 라운드 도중 새로고침하면 덜어 둔 잔액 몫은 마운트 뒤 판만 센다(서버 지갑은 정확, 표시만 약간 일찍 오를 수 있음).

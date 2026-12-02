# 공통 개선 laneB 결과 — 렌더러·리듬·성능

명세: `docs/research/POLISH_SPEC.md` §2·§7(B1~B13). 작업 폴더 `D:/park/tgslot-wt/review/tg-slot-hub`, QA 스크립트·스크린샷은 저장소 밖 `D:/park/tgslot-wt/_qa/polish-laneB/`(`shots/`).
측정은 다른 레인의 편집이 페이지를 다시 불러오지 않도록 **HMR·감시를 끈 개발 서버**(`_qa/polish-laneB/vite.qa.config.ts`, 허브 5462 + API 9012)에서 했다.

## 0. 다른 레인이 먼저 볼 것

- **T11 배치 코드 끝(laneC 사용 중)**: `theme.json`의 `titleLogo`·`titleLogoLayout { cy?, w?, bottomGap? }`. 프레임 바로 위 층, 판(셀) 크기 불변(royal·volcano·aurora 390/430에서 주입 전후 `getCellRect(0,0)` 동일).
  - **volcano `bottomGap`은 0.13으로 모자란다 → 0.21 권장.** 화로 줄(DOM `ForgeRail`)이 창 윗변에서 약 80px 위까지 올라와 그림 아래 6~8px를 가린다(390·430 실측, `shots/t11-volcano-forge-430-logo.png`). 지금 volcano `titleLogoLayout`은 비어 있다.
  - **idol 타이틀 그림 위에 DOM «응원봉 ×N · 분홍 칸 2배» 띠가 겹친다**(룰렛 화면, `shots/b10-roulette-spin2.png`). idol `titleLogoLayout`(cy·bottomGap) 조정 또는 띠 위치(laneA) 확인 필요.
- **T3 `verticalBleed` 끝**: `frameLayout.verticalBleed`(0~0.4). 0/없음이면 배치가 지금과 정확히 같다(테스트 고정). laneC가 새 세로 프레임 7종에 0.3을 넣었다.
- **R2 사전 준비 껍데기**: 큰 당첨 오버레이와 같은 뿌리 클래스 `.hub-win-overlay`를 쓰고 `data-prewarm="celebration"`이 붙은 요소가 한가할 때 2프레임 붙었다 떨어진다(불투명도 0.01). 오버레이를 찾는 QA·테스트 코드는 `.hub-win-overlay:not([data-prewarm])`로 찾아야 한다.
- 공유 파일 손댄 곳(추가만): `GameScreen.tsx` 4줄(진단 노출 주석+1줄, 훅 import 1줄, 훅 호출 1줄), `packages/game-sdk/src/index.ts` 내보내기 10줄(블록 끝), `store/game.ts`의 `SpinToOptionsLike` 끝 필드 1개(`cascadePace` — `buildSpinToOptions`가 넣는 값의 타입이라 필요), `theme.json` 13종 `stageProp` 키.

## 1. 바꾼 것

| 항목 | 내용 | 파일 |
|---|---|---|
| T11 배치 | `ThemeFileSchema` 끝 `titleLogo`·`titleLogoLayout`, `themeAssetRefs`에 `titleLogo`(팩 검사·프리로드). 순수 `planTitleLogo`(띠 y 4px~창 윗변−bottomGap, 폭 min(창×w, 360), 높이 상한 120, 32px 미만 null, `cy` 없으면 프레임 윗변~창 윗변 가운데). 프레임 위 `Sprite` 1장, 레이아웃마다 다시 놓음. 진단 `titleLogo { shown, width, height }` | `game-sdk/src/theme.ts`, `renderer/src/titleLogo.ts`(신규), `theme.ts`, `types.ts`, `pixi/pixiRenderer.ts`, `diagnostics.ts` |
| T3 지원 | `FrameLayoutSchema` 끝 `verticalBleed`. 높이 상한 = H/(fh×(1−bleed)), 창은 언제나 캔버스 안(창 높이 상한을 함께 둠 — bleed 0이면 늘 느슨해 값이 그대로) | `layout.ts`, `theme.ts`(양쪽), `pixiRenderer.ts` |
| R1 | 테마 그림 전역 수명 장부 `ThemeAssetCache`(참조계수 + 놀고 있는 바이트 LRU, 상한 96MB, 넘치면 `Assets.unload`). 렌더러마다 `AssetLease`로 심볼·배경·프레임·프리스핀 배경·제목 그림·코인/정원 소품을 받기 **전에** 잡고 `destroy()`에서 놓는다. 축출 중인 URL은 다시 받기 전에 unload 끝을 기다린다(죽은 텍스처 방지). 진단 `textures.assets { urls, liveBytes, idleBytes, evicted, budget }` | `renderer/src/themeAssetCache.ts`(신규), `pixi/textures.ts`, `pixiRenderer.ts`, `diagnostics.ts` |
| R1 스크립트 | `apps/hub/scripts/memory-smoke.mjs`(신규): 한 페이지 SPA 이동으로 13종 × 2바퀴, 게임마다 빅윈 2회(=52회 시도), 힙·DOM 카운터·Performance.getMetrics·렌더러 진단·WebGL 텍스처/맥락 수·크롬 프로세스별 전용 메모리(SystemInfo PID + PowerShell 읽기 전용), 탭 크래시 위치 기록, JSON + 표 출력. 프리스핀이 열리면 끝까지 돌림. playwright 경로 `PW_CORE` | 신규 |
| 진단 노출 | 개발 빌드 + `?debug=1`에서만 `window.__tgslotDiag()`(진단 + `cell00`) | `GameScreen.tsx` 2줄 |
| R2 | `useCelebrationPrewarm`: 게임 화면이 한가해지고 1.5초 뒤(requestIdleCallback) 게임마다 1회 — 입자 그림 `decode()`, 제목 글꼴 `document.fonts.load`, 화면 맨 위 140px 띠에 오버레이와 같은 클래스·스킨 변수의 껍데기(광선·고리·입자 모양마다 1개·제목·금액)를 불투명도 0.01로 2프레임 칠함. 모션 축소면 안 함 | `apps/hub/src/hooks/useCelebrationPrewarm.ts`(신규), `GameScreen.tsx` 2줄 |
| T5 연쇄 | `SpinToOptions.cascadePace`, `CascadePlanOptions.pace`, 정원 `pace`. 강조 = 원래×pace(하한 min(원래,120ms)), 낙하 = 원래×(0.5+0.5×pace), 팝 그대로. 허브 `cascadePaceFor`: 베팅 미만 0.5, 연쇄 프리스핀 0.7, 둘 다면 0.5, 그 밖은 키 없음 | `cascade.ts`, `garden.ts`, `types.ts`, `pixiRenderer.ts`, `store/game.ts`(`buildSpinToOptions` 안 + `cascadePaceFor`) |
| T5 얼림 | normal step 640→420, FULL_UNTIL 4→2, end 900→600, aurora 700→500, melt 350→250(빠름·터보도 같은 비율로 줄여 순서 유지). 단계 겹치기 0.4: 계획 `frostStepPhases`가 회전·«쩡»(칸 간격 포함)·숨 고르기·`advanceMs`를 정하고, 재생은 마지막이 아닌 단계에서 «쩡» 60% 지점에 다음 회전 시작. `totalMs` = 소개 + Σadvance + max(끝, 오로라) + 궁전 + 녹음 | `frost.ts`, `pixiRenderer.ts` |
| T8 | `StagePropSchema`(preset bulbs/fall/rise/drift/twinkle/sweep, shape 9종, area full/aboveFrame/belowFrame/frameTop/line, colors 1~3, count 4~24, speed, 보조 모양 `accent { shape, count }`). 순수 `planStageProps`·`stagePropFrame`(출력 객체 재사용, 창+4% 안 알파 0), `pixi/stageProps.ts`: 64×32 캔버스 아틀라스 1장 + 스프라이트 ≤24, ticker 콜백 하나, 배경 위·프레임 아래(전구만 프레임 위), 모션 축소면 없음, 진단 `stageProp { sprites, textures }`. 13종 값 | `stageProps.ts`(신규), `pixi/stageProps.ts`(신규), `theme.ts`(양쪽), `pixiRenderer.ts`, `games/*/theme/theme.json`의 `stageProp`만 |
| T12 | `TransitionClipSchema` 끝 `still`. 기본 1800ms·나타남 280ms·확대 1.00→1.06(sine.out)·가장자리 흰 빛 0→0.35(600ms)→0. 순수 `stillMotionAt`·`stillAlphaAt`, `planTransitionClip`이 기본값을 채움, 모션 축소에서도 접지 않음(움직임만 없음), 축소에서도 정지 그림은 미리 받음. 영상 클립 동작 불변 | `transitionClip.ts`, `transition.ts`, `constants.ts`, `pixi/transitionClip.ts`(`setMotion`·빛 겹), `pixiRenderer.ts`, `docs/TRANSITION_DESIGN.md` §9 |
| idol 룰렛 | 칸 글자 변환 = `rotate(−고리 각, 칸 중앙)` → 회전 중에도 수평. 회전 중엔 그 고리 글자만 갱신(고리당 8~12개), 다시 그린 뒤 한 번 재적용. 포인터 아래 칸(지금 돌리는 고리) 1.2배. 도움말 판은 0도 고정 | `RouletteWheel.tsx` |

새 파일(리드가 `git add`): `packages/renderer/src/{titleLogo,themeAssetCache,stageProps}.ts` + 각 `.test.ts`, `packages/renderer/src/stillTransition.test.ts`, `packages/renderer/src/pixi/stageProps.ts`, `apps/hub/src/hooks/useCelebrationPrewarm.ts`(+`.test.tsx`), `apps/hub/src/store/cascadePace.test.ts`, `apps/hub/src/components/game/RouletteWheel.labels.test.ts`, `apps/hub/scripts/memory-smoke.mjs`, 이 문서.

## 2. 메모리 전후 (R1, B11)

13종 × 2바퀴, 한 페이지 SPA 이동, 게임마다 빅윈 2회, 390×844 DPR2, 헤드리스 크롬. 값은 GC 뒤. 프로세스 메모리는 전용 바이트(PrivateMemorySize).

| 시점 | 고치기 전: JS 힙 MB / 노드 / 리스너 / 렌더러 MB / GPU MB | 고친 뒤: JS 힙 MB / 노드 / 리스너 / 렌더러 MB / GPU MB / 놀고 있는 그림 MB·축출 |
|---|---|---|
| start | 13.74 / 211 / 218 / 233 / 229.2 | 13.96 / 228 / 219 / 252.5 / 241.7 / 0.0·0 |
| L1 sheriff-sixgun | 18.27 / 285 / 237 / 402.3 / 242.4 | 19.4 / 294 / 255 / 425.9 / 354.6 / 80.4·0 |
| L1 kraken-cove | 20.82 / 358 / 259 / 558.7 / 404.1 | 20.63 / 358 / 245 / 454.6 / 256.8 / 90.7·51 |
| L1 end | 22.46 / 310 / 241 / 752.1 / 253.2 | 22.62 / 312 / 242 / 525.2 / 259.3 / 93.4·125 |
| L2 kraken-cove | 23.61 / 483 / 246 / 793.9 / 512 | 22.95 / 362 / 246 / 560 / 276.7 / 90.7·241 |
| L2 end | 24.15 / 310 / 241 / 823.4 / 267.9 | 24.05 / 320 / 248 / 608 / 281.7 / 93.4·315 |
- 고치기 전: 큰 당첨 47회, 크래시 0, 2바퀴째 증가 {"heapMB": 1.69, "nodes": 0, "listeners": 0, "processMB": {"browser": 21.9, "renderer": 71.3, "GPU": 14.7, "network.mojom.NetworkService": 0.7, "storage.mojom.StorageService": 0, "audio.mojom.AudioService": 0}}
- 고치기 뒤: 큰 당첨 44회, 크래시 0, 2바퀴째 증가 {"heapMB": 1.43, "nodes": 8, "listeners": 6, "processMB": {"browser": 36.9, "renderer": 82.8, "GPU": 22.4, "network.mojom.NetworkService": 0.7, "storage.mojom.StorageService": -0.1, "audio.mojom.AudioService": 0}}

읽는 법과 판정:
- **H1(가장 유력)이 맞았다.** 고치기 전에는 게임을 옮길 때마다 렌더러 프로세스가 약 40MB씩 늘어 1바퀴 끝 752MB(시작 233MB)였다 — `Assets` 캐시가 해독된 테마 그림을 하나도 놓지 않았다. 고친 뒤 1바퀴 끝 525MB(−227MB), 2바퀴 끝 608MB(−215MB). 놀고 있는 그림은 상한 96MB 아래(93.4MB)에 머물고 315장을 내렸다.
- 합격선: 크래시 0 ✅(두 번 다 0 — 이번 측정 환경에서는 고치기 전에도 죽지 않았다), 2바퀴째 증가 JS 힙 +1.43MB ✅(≤4), DOM 노드 +8 ✅(≤200), 리스너 +6 ✅(≤50), 같은 게임 재진입 때 소유 텍스처 수 같음 ✅, 놀고 있는 그림 ≤96MB ✅.
- **«가능하면» 줄(렌더러+GPU 2바퀴째 증가 ≤ +60MB)은 못 넘었다**: +82.8 + 22.4MB. 고치기 전 2바퀴째(+71.3 + 14.7MB)는 모든 그림이 이미 캐시에 있어 다시 해독하지 않았고, 고친 뒤에는 내린 그림을 다시 받아 해독하므로 할당기 고점이 오른다. 2바퀴째 게임당 증가는 약 6MB로 1바퀴(고치기 전 40MB)보다 작고 둔화 중이다. 나머지 가설(H3 전환 클립 Blob — 브라우저 프로세스 +36.9MB가 여기에 들어맞는다, 시트 아틀라스 캐시 6장 고정)은 다음 작업으로 남긴다.
- H2(큰 당첨 오버레이 DOM)는 노드·리스너가 그대로라 아니다. H4(GSAP·rAF 누수)도 JS 힙 +1.4MB라 아니다.
- 빅윈 시도 52회 중 실제 오버레이 44회(고치기 전 47회). 일부 판은 앞 판의 «당첨 보여 주는 중»에 프리셋 버튼이 잠겨 무장이 빠졌다(스크립트가 기록하고 넘어감). 「20회 이상」은 충족.
- 원본: `_qa/polish-laneB/memory-2026-12-02T05-12-20.json`(전), `memory-2026-12-02T06-24-50.json`(뒤).


## 3. QA 확인표 B1~B13

| # | 기능 | 결과 | 합격 | 근거(저장소 밖 `_qa/polish-laneB/`) |
|---|---|---|---|---|
| B1 | T5 candy 베팅 미만 | `winUnder` 3회(연쇄 1단): 2.91·2.90·2.89초 (전 4.2~4.5초). 강조 450ms → 팝 300ms → 낙하 315ms 순서 유지 | ✅ ≤3.0 | `t5.mjs` |
| B2 | T5 volcano | `winUnder` 3회: 2.92·2.92초(1연쇄), 3.97초(2연쇄 판). 프리스핀 15회 회당 평균 3.08초(진입 회 제외, 화로 가득·재발동 회 포함 — 전 약 4.9초) | ✅ 1연쇄 ≤3.2 / 회당 ≤3.6 (2연쇄 판은 3.97) | `t5.mjs` |
| B3 | T5 garden 베팅 미만 | 2.07·2.04·2.05초 (전 3.0초) | ✅ ≤2.4 | `t5.mjs` |
| B4 | T5 aurora 얼려 두기 | 8회 합 42.8초 = 회당 5.35초(진입 회 포함, 전 8회 73초 ≈ 9.1초). 얼림 회 3.7~8.2초, 얼림 없는 회 1.3초 | ✅ 5~6초 | `t5.mjs` |
| B5 | T8 소품 | 13종 대기 1.5초 두 장 변화(캔버스 영역): classic 1.61 · fruit 2.31 · royal 2.56 · sheriff 1.57 · shiba 1.65 · astral 1.73 · candy 1.73 · kraken 1.88 · hanbok 1.31 · idol 3.16 · volcano 2.12 · garden 0.81 · aurora 0.40(앞 측정 2.03)%. 판 위 소품 0(창+4% 안 알파 0, 단위 테스트 고정). 사선 광택 없음(원뿔은 세로) | ⚠️ 2% 이상 4/13 (전 0.36~1.35%) | `t8.mjs`·`t8diff.py`, `shots/t8-sheet1.png` |
| B6 | T8 메모리 | memory-smoke에서 게임마다 `stageProp` = 그 게임 값(텍스처 1·스프라이트 ≤24), 전환 뒤 이전 게임 소품은 렌더러 장부와 함께 파괴(소유 텍스처 수가 같은 게임 재진입 때 같은 값: classic 14→14, royal 16→16, shiba 11→11) | ✅ | `memory-*.json` |
| B7 | T11 배치 | `page.route` 주입(royal·volcano·aurora, 390·430): 창 윗변 침범 0, 셀 크기 주입 전후 동일. volcano는 화로 줄과 6~8px 겹침 → `bottomGap` 0.21 권장(§0) | ✅ (volcano 값은 laneC) | `t11.mjs`, `shots/t11-*` |
| B8 | T12 정지 전환 | 진입 1791ms·종료 1792ms 보임, 첫 알파 0.01, 완전히 덮임 270~274ms, 확대 최대 1.06, 빛 최대 0.35. 모션 축소: 382ms, 확대 1.00·빛 0(접지 않음) | ✅ | `t12.mjs` |
| B9 | verticalBleed | 360×640, 새 프레임(bleed 0.3) vs bleed 지움: royal 54.2→64.9px, sheriff 54.5→65.3px, classic 88.7→105.8px. classic은 bleed 때 위 띠가 32px 아래라 제목 그림을 숨김(규칙대로) | ✅ 셀 ≥ 지금 | `b9.mjs`, `shots/b9-*-360.png` |
| B10 | idol 룰렛 글자 | 회전 중·정지 뒤 모든 고리에서 «고리 각 + 글자 각 = 0»(14번 표본), 포인터 칸 1.2배 1개 | ✅ | `b10.mjs`, `shots/b10-roulette-spin2.png` |
| B11 | R1 크래시 | §2 표 | ✅ 크래시 0·힙/노드/리스너 합격, ⚠️ 프로세스 «가능하면» 줄 미달 | `apps/hub/scripts/memory-smoke.mjs` |
| B12 | R2 첫 열림 | royal, 새 브라우저마다 첫 빅윈 4회: 고치기 전 282·286·315·375ms(중앙 315) → 뒤 166~185ms(중앙 177). 같은 페이지 두 번째부터 24~30ms. 사전 준비 자체 프레임은 전체 크기 방식에서 134~164ms라 버렸고, 남긴 작은 띠 방식(390×140px, 불투명도 0.01)의 프레임 영향은 따로 재지 않았다(다음 작업) | ❌ 50ms 미달(§4) | `r2.mjs`, `r2trace.mjs` |
| B13 | R3 garden 기대 | `freeSpins` 3회: 착지 4×4 창 안 스캐터는 1·1·0개라 감속·기둥 빛이 켜지지 않는 것이 맞고 실제로 켜지지 않음(빗나간 칸 켜짐 0, 어둠이 스캐터를 가림 0). 세 번째 스캐터는 판이 자란 뒤 생기고 끝에 스캐터 3칸 고리로 표시 | ✅ 고칠 것 없음 | `r3.mjs`, `shots/r3-sheet1.png`·`r3-sheet2.png` |

## 4. 결정 대기·남은 것

- **R2 50ms 미달.** 첫 큰 당첨 오버레이 프레임 315ms(중앙값) → 177ms. 남은 시간은 GPU 프로세스의 래스터(`RasterDecoderImpl::DoEndRasterCHROMIUM` 115~140ms)로, 화면보다 큰 광선 층(`.hub-win-fx__rays`, `inset: -25vmax`, 반복 원뿔 그라데이션 + 원형 마스크)을 처음 칠하는 값이다. 같은 페이지 두 번째부터는 24~30ms. 화면 크기 그대로 미리 칠하면 그 순간 대기 화면이 134~164ms 끊겨(«사전 준비도 50ms 넘게 막지 않는다» 위반) 작은 띠 방식을 남겼다. 더 줄이려면 (a) 광선 층 크기 줄이기(`WinCelebration.css`, 회전 여유를 마스크 안으로) 또는 (b) 광선을 Pixi 캔버스로 옮기기 — 화면이 바뀌는 일이라 사용자·laneA 결정.
- **T8 생동감 2% 미달 게임.** 소품은 명세대로 프레임 아래 층이라, 프레임 그림이 화면 대부분을 덮는 게임(candy·garden·aurora·classic 등)은 보이는 자리가 적다. 1.5초 두 장 비교는 한 번 찍을 때마다 흔들린다(aurora 2.03% → 다음 측정 0.40%). 값을 더 키우려면 영역(aboveFrame/belowFrame)·크기·개수를 게임별로 더 조정하거나 «판 위가 아닌 프레임 위» 층을 허용해야 한다.
- volcano `bottomGap` 0.21, idol 타이틀과 «응원봉» 띠 겹침 — laneC/laneA.

/**
 * 게임 화면 — 상단바(뒤로/게임명/지갑) + 릴 캔버스 + 등급 배너(단어만) + WinStrip(실제 금액) +
 * 베팅 셀렉터(+베팅 목록 시트) + 스핀 버튼 + 도움말 시트(배당표/페이라인/피처/공정성 탭) +
 * 코인 소진 시트.
 * 스핀 결과와 잔액은 항상 서버 값(store/game.ts의 spin())을 그대로 반영한다.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  createSlotRenderer,
  resolveCelebrationSkin,
  loadTheme,
  type SlotRenderer,
  type Theme,
  type RendererEvent,
} from '@tgslot/renderer'
import { createSeededRng, getWildIds, pickIdleStops, spin as replaySpin, type GameMath } from '@tgslot/slot-engine'
import type { GambleSide, Locale } from '@tgslot/shared'
import {
  useGameStore,
  toRendererFreeSpinsMode,
  hasCascadeSteps,
  hasGardenSteps,
  winsForDisplay,
  freeSpinMultiplierOf,
  AUTO_SPIN_COUNTS,
  isFrostPlaying,
} from '../../store/game'
import {
  AUTO_SPIN_LOSS_LIMITS,
  lossLimitAmount,
  readAutoSpinPrefs,
  writeAutoSpinPrefs,
  type AutoSpinPrefs,
} from '../../lib/autoSpinRules'
import { useSessionStore } from '../../store/session'
import { useGamesStore } from '../../store/games'
import { useHubStore } from '../../store/hub'
import { navigateToLobby } from '../../router'
import { showBackButton, hideBackButton, haptic } from '../../sdk/tma'
import { getRoundSeed } from '../../sdk/api'
import { Odometer } from '../Odometer'
import { t as translate, useT, useEffectiveLocale } from '../../i18n'
import { FeatureRules, featureRuleSections, payRuleLines } from './FeatureRules'
import { SettingsModal } from '../SettingsModal'
import { useSettingsStore, type SpinSpeed } from '../../store/settings'
import { groupLabel, groupMembers, symbolLabel, winLineLabel } from '../../game/labels'
import { useDialog } from '../../hooks/useDialog'
import { useBoardBonus } from '../../hooks/useBoardBonus'
import { useHeaderTitle } from '../../lib/headerTitle'
import { featureIntroText, hasSeenFeatureIntro, recordFeatureIntroSeen } from '../../lib/featureIntro'
import { FeatureIntroBanner } from './FeatureIntroBanner'
import { detectDebugFlag, writeStoredDebugFlag } from '../../lib/debugFlag'
import { presetsFor } from '../../lib/debugPreset'
import { completedOrders, ladderIndexOf, orderCardText, type CompletedOrder } from '../../game/orders'
import { evaluateTapGesture } from '../../lib/tapGesture'
import {
  bgmModeTransition,
  playCascadeDrop,
  playCascadePop,
  playFeature,
  playForgeRetrigger,
  playArcadeFallsFanfare,
  playTeahouseRetrigger,
  playLadderUp,
  playOrderComplete,
  playOrderDeal,
  playOrderTick,
  playGambleLose,
  playGambleToss,
  playGambleWin,
  playMutation,
  playReelStop,
  playRollupEnd,
  playRollupTick,
  playSpinStart,
  playUiSound,
  playWin,
  playWinBand,
  setBgmMode,
  setSfxOverrides,
  setSoundPreset,
  playAnticipationHit,
  playAnticipationTick,
  startAnticipation,
  startBgm,
  stopAnticipation,
  stopBgm,
  stopSpinLoop,
} from '../../lib/audio'
import { Modal } from '../Modal'
import { activePopup, isRoundFlowBusy } from '../../game/roundFlow'
import {
  buildRoundTotal,
  freeSpinsRoundKind,
  roundTotalLabelKey,
  roundTotalLineOf,
  roundTotalOf,
  type RoundTotal,
} from '../../game/roundTotal'
import { RoundPopupView } from './RoundPopup'
import { WinCelebrationOverlay } from './WinCelebrationOverlay'
import { floorMultipleLabel, type CelebrationTier, type WinBand } from './winTiers'
import { WinStrip, type WinStripLineLabel } from './WinStrip'
import { GambleModal } from './GambleModal'
import { MissionToast } from './MissionToast'
import { AutoSpinStopToast } from './AutoSpinStopToast'
import { LevelUpCard } from './LevelUpCard'
import { pickProgressLine, formatProgressLine } from '../../lib/progressLine'
import { DebugPanel } from './DebugPanel'
import { LadderMeter } from './LadderMeter'
import { OrderBoard, type OrderBoardHandle } from './OrderBoard'
import { ClusterHelp, OrderRoundHelp } from './ClusterHelp'
import { ForgeRail } from './ForgeRail'
import { ForgeHelp } from './ForgeHelp'
import { useForgeRail } from '../../hooks/useForgeRail'
import { useCelebrationPrewarm } from '../../hooks/useCelebrationPrewarm'
import { dominantRemoved } from '../../game/forge'
import { CoinRespinLayer } from './CoinRespinLayer'
import { CoinRespinHelp } from './CoinRespinHelp'
import { FrostLayer } from './FrostLayer'
import type { FrostSummaryData } from './FrostSummary'
import { DiamondBoardHelp, FrostFeatureHelp, FrostPaytableSpecials } from './DiamondHelp'
import { useFrostStore } from '../../store/frost'
import { useCoinRespinStore } from '../../store/coinRespin'
import { formatCoinAmount } from '../../lib/coinFormat'
import {
  playCelebrationPromote,
  playRespinCelebration,
  playRespinEventSound,
  resetRespinSfx,
  respinCelebrationSounded,
  stopRespinCelebration,
} from '../../lib/respinSfx'
import { playFrostEventSound, resetFrostSfx } from '../../lib/frostSfx'
import { playToyBoxEventSound, playToyBoxReelStop } from '../../lib/toyBoxSfx'
import { readRespinReplay, respinFeaturesMatch } from '../../lib/respinReplay'
import { BoardHelp } from './board/BoardHelp'
import { StageRoulette, type StageRouletteHandle } from './StageRoulette'
import { RouletteHelp } from './RouletteHelp'
import { GardenHud } from './GardenMeter'
import { GardenHelp } from './GardenHelp'
import {
  gardenBaseView,
  gardenBoundsOfStage,
  gardenViewFromCarry,
  gardenViewFromResult,
  isGardenEvent,
  useGardenStore,
} from '../../store/garden'
import { playGardenEventSound } from '../../lib/gardenSfx'
import { playRouletteCue } from '../../lib/rouletteCues'
import { FeatureBuy, FEATURE_BUY_WHAT_KEY } from './FeatureBuy'
import { TeaHouseLayer } from './TeaHouseLayer'
import { PokerHelp, PokerHelpTabs, type PokerHelpPage } from './PokerHelp'
import { LineGlyph } from './LineGlyph'
import type { DealSummaryData } from './DealSummary'
import { cardLabel, cardLineLabel, fitLineFontPx, handLabel } from './teahouseText'
import { cardDealMatches, cardDealOf, dealMultiplierAt, formatPay, freeDealNumber } from '../../lib/dealDirector'
import { playTeahouseCue } from '../../lib/teahouseCues'
import { isDealEvent, useTeaHouseStore } from '../../store/teahouse'
import { featureBuyBlockReason, featureBuyCost, featureBuyTriggerCount } from '../../lib/featureBuy'
import { MarblePathList, PegBoardHelp } from './marble/PegBoardHelp'
import { isBreakEvenDrop, isMarbleEvent } from '../../lib/marbleDirector'
import { playMarbleEventSound, resetArcadeSfx } from '../../lib/arcadeSfx'
import { ToyTurnBand } from './ToyTurnBand'
import { ToyBoxBoardHelp, ToyBoxFairNote, ToyBoxFreeHelp, ToyBoxTurnHelp } from './ToyBoxHelp'
import type { ToyBoxSummaryData } from './ToyBoxSummary'
import { useToyBand } from '../../hooks/useToyBand'
import { bestStepWin, freeOnlyAvoid } from '../../lib/toyTurns'
import './GameScreen.css'

/** 하단 컨트롤의 스핀 속도 세그먼트가 보여주는 순서(느린 → 빠른). */
const SPIN_SPEEDS: readonly SpinSpeed[] = ['normal', 'quick', 'turbo']

const AUTO_SPIN_SHEET_TITLE_ID = 'hub-autospin-title'

/**
 * 더블업 결과가 나온 뒤 모달을 열어 두는 시간.
 * 코인 착지(1.4s) + 금액 롤업(0.6s) + 버튼 팝인이 이 안에서 끝나야 한다 — 줄이면 연출 도중에 닫힌다.
 */
const GAMBLE_RESULT_HOLD_MS = 3000

/**
 * 스페이스바를 이만큼(ms) 누르고 있으면 그동안만 터보로 돈다(사용자 요청 — PC 전용 편의).
 *
 * 400ms인 이유: 스핀 한 번을 누르는 보통의 타건은 100ms 안팎이라 그 두 배를 넘겨야 "누르고
 * 있다"로 읽을 수 있고, 반대로 더 길게 잡으면 **지금 이 판**을 빨리 돌리려고 누른 사용자가
 * 이미 평소 속도로 도는 릴을 보게 된다(누른 판부터 터보여야 뜻이 통한다). 오토리핏 keydown이
 * 처음 오는 시각(OS 기본 250~500ms)과도 대체로 겹쳐 체감이 자연스럽다.
 */
export const SPACE_TURBO_HOLD_MS = 400

function isSpaceKey(event: KeyboardEvent): boolean {
  return event.code === 'Space' || event.key === ' '
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable
}

/**
 * 포커스가 버튼/링크(도움말·뒤로가기·베팅 −/+/표시 등)에 가 있으면 스페이스는 그 요소의
 * 기본 동작(클릭)이어야 한다 — 우리가 가로채 스핀/스킵을 대신 발동시키면 안 된다.
 */
function isActivatableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.closest('button, a, [role="button"], [role="tab"]') !== null
}

function spinSpeedLabelKey(speed: SpinSpeed): 'spinSpeedNormal' | 'spinSpeedQuick' | 'spinSpeedTurbo' {
  if (speed === 'turbo') return 'spinSpeedTurbo'
  if (speed === 'quick') return 'spinSpeedQuick'
  return 'spinSpeedNormal'
}

interface GameScreenProps {
  gameId: string
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

type VerifyState = 'idle' | 'checking' | 'done' | 'error'

interface VerifyResult {
  hashMatch: boolean
  stopsMatch: boolean
  /** 재생한 총 당첨이 화면에서 본 값과 같은가. 프리스핀 라운드인데 시작 상태를 못 받았으면 null(비교 불가). */
  winMatch: boolean | null
  /** 코인 리스핀 라운드: 재생한 종료 판·리스핀 수·지급이 화면에서 본 것과 같은가. 리스핀이 없는 판은 null. */
  respinMatch: boolean | null
}

function stopsEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i])
}

/**
 * WinStrip 라인 문구의 원천 데이터 — 렌더러의 `winLine`/`winCycle` 이벤트를 그대로 옮겨 담는다.
 * 문구 자체(번역/포맷)는 렌더 시점에 최신 `t`/`locale`/`math`로 계산한다(핸들러 안에서 미리
 * 문자열로 굳히지 않는다) — 렌더러의 onEvent 콜백은 생성 시점에 한 번만 캡처되므로, 문구를
 * 그 안에서 만들면 로케일을 바꿔도 계속 옛 언어로 남는다(WinBanner의 tier와 같은 이유).
 */
type LineLabelSource =
  | {
      kind: 'line'
      symbol: string
      group?: string
      ways?: number
      count: number
      win: number
      /** 이긴 칸의 [reel, row] 좌표. 그룹 승리에서 «실제로 이긴 심볼»을 짚는 데 쓴다. */
      positions?: readonly (readonly [number, number])[]
      /** 클러스터면 'cluster'. 좌표가 중간 판의 것이라 최종 그리드를 짚지 않는다. */
      payKind?: 'line' | 'ways' | 'cluster' | 'anywhere'
      /** 연쇄 단계(0부터)와 그 단계의 사다리 배수. */
      cascade?: number
      ladder?: number
      /** 자라는 정원: 이 꽃 무리에 곱해진 씨앗 배율. */
      seed?: number
      key: number
    }
  /** 정원이 한 겹 자랐다(«정원 5×5»). */
  | { kind: 'gardenGrow'; size: number; key: number }
  /** 프리스핀 햇살. */
  | { kind: 'gardenSun'; key: number }
  | { kind: 'cycle'; totalWin: number; key: number }
  | {
      kind: 'chain'
      n: number
      multiplier: number
      stepWin: number
      /** 화로 배율 줄 팩: 이 단계에서 가장 많이 터진 그림과 개수(WinStrip에 «검 ×9»로 그린다). */
      symbol?: string
      count?: number
      key: number
    }
  /** 화로 배율 줄 정산: `연쇄 합 × 합계 = 지급`. */
  | { kind: 'forgeSettle'; base: number; multiplier: number; boosted: number; key: number }
  | { kind: 'order'; order: CompletedOrder; key: number }
  /** 무대 룰렛이 끝난 뒤 «무대 룰렛 +N» 한 줄. */
  | { kind: 'roulette'; total: number; key: number }
  /** 말판 보너스가 끝나 정산된 뒤 «말판 +N» 한 줄. 이때 WinStrip은 단계 라벨 대신 «이번 판 합계»(라인 + 초롱 + 말판)다. */
  | { kind: 'board'; total: number; key: number }
  /** 얼림이 끝나 얼음 보너스가 정산된 뒤 «얼음 보너스 +N» 한 줄. */
  | { kind: 'frost'; bonus: number; key: number }
  /** 카드 판 당첨 줄 하나(«세로 3줄 · 풀하우스 · 500»). `hand`는 족보, `cardLine`은 줄 번호 0..11. */
  | { kind: 'hand'; hand: string; cardLine: number; win: number; key: number }
  /** 장난감 상자 연쇄 단계 한 줄: «[로봇] ×4 · 6길 · ×3 · 120». */
  | { kind: 'toy'; symbol: string; count: number; ways: number; win: number; multiplier: number; key: number }
  /** 장난감 상자 한 바퀴: «태엽 열쇠 ×2». */
  | { kind: 'toyKeys'; n: number; key: number }

/**
 * 이긴 칸에 **실제로 놓여 있던** 심볼 id들 — 좌표를 이번 판 그리드에 짚어 읽는다.
 * 짚을 수 없으면 null(호출부가 지급 심볼 반복 또는 텍스트로 물러난다).
 *
 * 좌표는 `[reel, row]`이고 그리드는 `grid[row][reel]`이다 — 뒤집으면 조용히 엉뚱한 칸을 읽는다
 * (렌더러 `mutations.ts`가 지키는 것과 같은 규약이다).
 *
 * 그리드는 서버가 준 **평가 격자**(`SpinResponse.grid`)다. 뮤테이션이 이미 적용된 값이라
 * (API가 `applyMutationsToGrid`로 만들어 보낸다) 미스터리는 공개된 심볼로, 랜덤 와일드는
 * 와일드로 읽힌다 — 릴에 보이는 것과 같다.
 *
 * 좌표 수가 `count`와 다르면 짚지 않는다. ways 지급이나 확장 와일드처럼 한 지급이 count보다
 * 많은 칸에 걸쳐 있을 수 있고, 그때 좌표를 그대로 그리면 "맞은 개수"가 틀리게 보인다.
 */
function winCellSymbols(
  source: Extract<LineLabelSource, { kind: 'line' }>,
  grid: readonly (readonly string[])[] | undefined,
): string[] | null {
  if (grid === undefined || source.positions === undefined) return null
  if (source.payKind === 'cluster' || source.payKind === 'anywhere') return null
  if (source.positions.length !== source.count) return null

  const symbols: string[] = []
  for (const [reel, row] of source.positions) {
    const symbol = grid[row]?.[reel]
    if (symbol === undefined) return null
    symbols.push(symbol)
  }
  return symbols
}

/**
 * 아이콘으로 그릴 심볼들. **좌표를 짚는 것이 기본**이고, 지급 심볼을 되풀이하는 것이 폴백이다.
 *
 * 이 순서가 뒤집혀 있던 것이 두 결함의 뿌리였다:
 *  - 와일드가 대체한 칸이 대체당한 심볼로 그려졌다(릴에는 와일드가 보이는데 요약은 «벨 3개»).
 *  - 그룹 지급(anybar)은 대표할 그림이 아예 없어 이름 텍스트로 물러났다.
 * 칸에 실제로 놓인 것을 읽으면 둘 다 저절로 풀린다 — 와일드는 와일드로, 섞인 BAR는 그 BAR들로.
 *
 * 짚지 못했을 때: 지급 심볼이 곧 그 칸들이라고 볼 수 있는 **일반 승리**만 그 심볼을 count번
 * 되풀이한다. 그룹 지급은 그렇게 볼 수 없으므로(그룹 id에는 그림이 없다) null로 물러나
 * 호출부가 이름 문구를 쓰게 한다.
 */
function winIconSymbols(
  source: Extract<LineLabelSource, { kind: 'line' }>,
  grid: readonly (readonly string[])[] | undefined,
): string[] | null {
  const cells = winCellSymbols(source, grid)
  if (cells !== null) return cells
  if (source.group !== undefined) return null
  return Array.from({ length: source.count }, () => source.symbol)
}

/** 주문 완료 줄의 카드 아이콘. popSymbol 카드만 심볼 그림이 있고, 나머지는 문구만 쓴다. */
function buildOrderIcons(
  theme: Theme | null,
  order: CompletedOrder,
  cardText: string,
): WinStripLineLabel['icons'] | undefined {
  const src = order.symbol === undefined ? undefined : theme?.symbols[order.symbol]
  if (!src) return undefined
  return {
    srcs: [src],
    ariaLabel: cardText,
    suffix: `${cardText} · +${order.prize.toLocaleString('en-US')}`,
  }
}

/** 화로 배율 줄 팩의 연쇄 단계 줄: «연쇄 2 · [검 아이콘] ×9 · 160». 그림이 없으면 문구로 물러난다. */
function buildChainIcons(
  math: GameMath,
  theme: Theme | null,
  locale: Locale,
  source: Extract<LineLabelSource, { kind: 'chain' }>,
  chainText: string,
): WinStripLineLabel['icons'] | undefined {
  const src = source.symbol === undefined ? undefined : theme?.symbols[source.symbol]
  if (!src || source.symbol === undefined) return undefined
  const name = symbolLabel(math, source.symbol, locale)
  return {
    srcs: [src],
    ariaLabel: `${chainText} · ${name} ×${source.count ?? 0}`,
    suffix: `×${source.count ?? 0} · ${source.stepWin.toLocaleString('en-US')}`,
  }
}

/**
 * 라인/ways 승리에서 심볼 이름 대신 이미지를 보여주기 위한 아이콘 목록을 만든다(사용자 요청).
 * 배당표 시트가 이미 쓰는 것과 같은 해석 경로(`theme.symbols[id]`)를 그대로 재사용한다 —
 * 별도 URL 조립을 하지 않는다.
 *
 * 그릴 심볼을 정하지 못했거나(위 `winIconSymbols`), 테마가 아직 없거나, 그 중 하나라도 이미지를
 * 찾지 못하면(팩마다 와일드 그림이 없을 수 있다) undefined를 돌려준다 — 호출부가 `text`(이름
 * 문구)로 폴백한다. 빈 줄이 뜨거나 깨진 이미지가 보이면 안 된다.
 */
/** 당첨 줄의 «길 수» 표기. 무대 룰렛 팩은 «8 ways» 대신 쉬운 말(«길 8가지»)을 쓴다. */
function waysText(math: GameMath, locale: Locale, ways: number): string {
  return math.stageRoulette !== undefined && locale === 'ko' ? `길 ${ways}가지` : translate(locale, 'waysCount', { n: ways })
}

function buildWinLineIcons(
  math: GameMath,
  theme: Theme | null,
  locale: Locale,
  source: Extract<LineLabelSource, { kind: 'line' }>,
  grid: readonly (readonly string[])[] | undefined,
): WinStripLineLabel['icons'] | undefined {
  if (source.payKind === 'cluster') {
    const src = theme?.symbols[source.symbol]
    if (!src) return undefined
    const name = symbolLabel(math, source.symbol, locale)
    return {
      srcs: [src],
      ariaLabel: `${name} ×${source.count}`,
      suffix: [
        `×${source.count}`,
        ...(source.ladder !== undefined ? [`×${source.ladder}`] : []),
        ...(source.seed !== undefined ? [translate(locale, 'gardenWinSeed', { n: source.seed })] : []),
        source.win.toLocaleString('en-US'),
      ].join(' · '),
    }
  }
  const symbols = winIconSymbols(source, grid)
  if (symbols === null) return undefined
  const srcs: string[] = []
  for (const id of symbols) {
    const src = theme?.symbols[id]
    if (!src) return undefined
    srcs.push(src)
  }
  return {
    srcs,
    // 읽어 주는 말은 **지급 근거** 그대로다 — 그림이 벨·와일드·벨이어도 이 판이 지급된 이유는
    // "벨 3개"이고, 섞인 BAR 라인은 "아무 BAR ×3"이다. 칸을 그대로 읽어 "와일드 ×3"이라 하면
    // 배당표에 없는 말이 된다.
    ariaLabel: `${
      source.group === undefined
        ? symbolLabel(math, source.symbol, locale)
        : groupLabel(math, source.group, locale)
    } ×${source.count}`,
    suffix: [...(source.ways ? [waysText(math, locale, source.ways)] : []), source.win.toLocaleString('en-US')].join(' · '),
  }
}

type HelpPage = 'paytable' | 'paylines' | 'features' | 'respin' | 'fairness'

const HELP_PAGE_KEY_PREFIX = 'tgslot.helpPage.'

/** 화로 줄 아래 가장자리와 판 첫 칸 사이 간격(px). 프레임 윗 장식 몫을 포함한다. */
const FORGE_RAIL_GAP_PX = 22

function readStoredHelpPage(gameId: string): HelpPage | null {
  try {
    const raw = localStorage.getItem(`${HELP_PAGE_KEY_PREFIX}${gameId}`)
    return raw === 'paytable' || raw === 'paylines' || raw === 'features' || raw === 'respin' || raw === 'fairness'
      ? raw
      : null
  } catch {
    return null
  }
}

function writeStoredHelpPage(gameId: string, page: HelpPage): void {
  try {
    localStorage.setItem(`${HELP_PAGE_KEY_PREFIX}${gameId}`, page)
  } catch {
    /* localStorage 접근 불가 — 기억 없이 계속 진행 */
  }
}

export function GameScreen({ gameId }: GameScreenProps): ReactNode {
  const t = useT()
  const token = useSessionStore((s) => s.token)
  const wallet = useSessionStore((s) => s.wallet)
  const locale = useEffectiveLocale()
  // 코인 얼굴 글자는 렌더러가 생성 시점에 받은 함수로 찍는다 — 언어가 바뀌어도 최신 값을 읽도록 ref로 건넨다.
  const localeRef = useRef(locale)
  localeRef.current = locale
  const gameSummary = useGamesStore((s) => s.games.find((g) => g.id === gameId))

  // 첫 피처 진입 규칙 한 줄(T2): 사용자·게임별 1회. «봤음»은 화면에 나온 순간 기록하고, 같은 화면 세션에서는 다시 띄우지 않는다.
  const introUserId = useSessionStore((s) => s.user?.id)
  const introText = featureIntroText(gameSummary, locale)
  const introSeenRef = useRef<boolean | null>(null)
  if (introSeenRef.current === null && introUserId !== undefined) introSeenRef.current = hasSeenFeatureIntro(introUserId, gameId)
  const introLine = introText !== undefined && introSeenRef.current === false ? introText : undefined
  const handleIntroShown = (): void => {
    introSeenRef.current = true
    if (introUserId !== undefined) recordFeatureIntroSeen(introUserId, gameId)
  }
  const [respinIntro, setRespinIntro] = useState<string | null>(null)

  const jackpotPool = useHubStore((s) => s.jackpot?.pool ?? 0)
  const hubLevelInfo = useHubStore((s) => s.levelInfo)
  const bonusStatus = useHubStore((s) => s.bonusStatus)
  const claimingBonus = useHubStore((s) => s.claimingBonus)
  const claimRescue = useHubStore((s) => s.claimRescue)
  const hubMissions = useHubStore((s) => s.missions)

  const math = useGameStore((s) => s.math)
  const phase = useGameStore((s) => s.phase)
  const betIndex = useGameStore((s) => s.betIndex)
  const lastResult = useGameStore((s) => s.lastResult)
  const error = useGameStore((s) => s.error)
  const errorCode = useGameStore((s) => s.errorCode)
  const freeSpins = useGameStore((s) => s.freeSpins)
  const gambleSession = useGameStore((s) => s.gambleSession)
  const autoSpin = useGameStore((s) => s.autoSpin)
  const autoSpinNotice = useGameStore((s) => s.autoSpinNotice)
  const dismissAutoSpinNotice = useGameStore((s) => s.dismissAutoSpinNotice)
  // 프리스핀 진입/종료 세리머니 — 팝업이 떠 있는지, 커튼이 도는지가 이 한 값에 다 들어 있다
  // (예전의 modeTransitioning/freeSpinsIntro/freeSpinsComplete 불리언 셋을 대신한다).
  const roundFlow = useGameStore((s) => s.roundFlow)
  const dismissRoundPopupAction = useGameStore((s) => s.dismissRoundPopup)
  // 일반 스핀(또는 진행 중인 프리스핀)의 빅윈(≥10×) 오버레이 — 세리머니 팝업과 절대 동시에
  // 뜨지 않는다(store가 보장한다: ceremonyFor가 팝업을 만드는 판에서는 애초에 세팅되지 않는다).
  const winCelebration = useGameStore((s) => s.winCelebration)
  const dismissWinCelebrationAction = useGameStore((s) => s.dismissWinCelebration)
  const rendererInstance = useGameStore((s) => s.renderer)
  const load = useGameStore((s) => s.load)
  const setBet = useGameStore((s) => s.setBet)
  const setRenderer = useGameStore((s) => s.setRenderer)
  const spinAction = useGameStore((s) => s.spin)
  const buyFeatureAction = useGameStore((s) => s.buyFeature)
  const startAutoSpinAction = useGameStore((s) => s.startAutoSpin)
  const stopAutoSpinAction = useGameStore((s) => s.stopAutoSpin)
  const gambleAction = useGameStore((s) => s.gamble)
  const collectGambleAction = useGameStore((s) => s.collectGamble)
  const syncGambleExpiryAction = useGameStore((s) => s.syncGambleExpiry)
  const dismissError = useGameStore((s) => s.dismissError)
  // 디버그 패널(개발자 전용, debugEnabled일 때만 마운트) — 프리셋 무장/타이밍/마지막 응답 debug.
  const debugPreset = useGameStore((s) => s.debugPreset)
  const debugMessage = useGameStore((s) => s.debugMessage)
  const lastSpinTiming = useGameStore((s) => s.lastSpinTiming)
  const lastSpinDebug = useGameStore((s) => s.lastSpinDebug)
  const setDebugPresetAction = useGameStore((s) => s.setDebugPreset)
  const dismissDebugMessageAction = useGameStore((s) => s.dismissDebugMessage)
  const orderRound = useGameStore((s) => s.orderRound)
  // 코인 리스핀 표시용 진행(WinStrip 라벨만 읽는다). HUD·보물 띠는 CoinRespinLayer가 따로 구독한다.
  const respinPhase = useCoinRespinStore((s) => s.view.phase)
  const respinActive = useCoinRespinStore((s) => s.view.active)
  const respinBoardTotal = useCoinRespinStore((s) => s.view.coinTotal)
  // 무대 룰렛 연출 세션(서버 응답에서만 채워진다). 있는 동안 입력이 잠긴다.
  const roulette = useGameStore((s) => s.roulette)
  const finishRouletteAction = useGameStore((s) => s.finishRoulette)
  const resumeRouletteAction = useGameStore((s) => s.resumeRoulette)
  const reducedMotion = useSettingsStore((s) => s.reducedMotion)
  const spinSpeed = useSettingsStore((s) => s.spinSpeed)
  const setSpinSpeedAction = useSettingsStore((s) => s.setSpinSpeed)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const [betSheetOpen, setBetSheetOpen] = useState(false)
  const [autoSpinSheetOpen, setAutoSpinSheetOpen] = useState(false)
  /** 오토스핀 시트에서 고른 값 — 마지막 선택을 기억한다(localStorage tgslot.autospin.v1). */
  const [autoPrefs, setAutoPrefs] = useState<AutoSpinPrefs>(() => readAutoSpinPrefs())
  const [helpSheetOpen, setHelpSheetOpen] = useState(false)
  // 게임 도중에도 음량·배경음·언어를 바꿀 수 있게 로비와 같은 설정 팝업(중앙)을 연다.
  const [settingsOpen, setSettingsOpen] = useState(false)
  const sessionUser = useSessionStore((s) => s.user)
  const [helpPage, setHelpPage] = useState<HelpPage>(() => readStoredHelpPage(gameId) ?? 'paytable')
  // 디버그 패널 노출 여부 — URL(쿼리/해시쿼리)/localStorage로 마운트 시 한 번 판정하고, 그 뒤로는
  // 게임 제목 5탭 제스처(handleTitleTap)로도 켤 수 있다(껐다 다시 켜는 건 이 세션에서는 지원하지
  // 않는다 — 숨은 기능이라 끄는 UI를 따로 안 둔다).
  const [debugEnabled, setDebugEnabled] = useState(() => detectDebugFlag())
  const [debugPanelOpen, setDebugPanelOpen] = useState(false)
  /** 게임 제목 탭 타임스탬프 — evaluateTapGesture()가 순수하게 판정한다(탭 제스처 참고). */
  const titleTapsRef = useRef<number[]>([])
  /** WinStrip 라인 문구의 원천. 렌더러의 winLine/winCycle 이벤트가 채우고, 새 스핀/탭-스킵이 지운다. */
  const [lineLabelSource, setLineLabelSource] = useState<LineLabelSource | null>(null)
  /** 마지막 당첨의 배수 단계와 표기용 배수(내림). 새 스핀이 시작되면 지운다. */
  const [winBandInfo, setWinBandInfo] = useState<{ band: WinBand; x: string } | null>(null)
  const lineLabelKeyRef = useRef(0)
  const [verifyState, setVerifyState] = useState<VerifyState>('idle')
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null)
  const [rendererError, setRendererError] = useState(false)
  /** 배당표에 심볼 이미지를 보여주기 위해 로드된 테마를 들고 있는다. 렌더러 생성 성공 여부와 무관하다. */
  const [theme, setTheme] = useState<Theme | null>(null)

  // 더블업(Wave 1) — WinStrip의 "더블" 버튼이 이 모달을 연다. flipping은 서버 응답을 기다리는 동안,
  // side/outcome은 방금 판정 결과를 잠깐 보여주는 용도(둘 다 서버가 알려준 값 그대로).
  // outcome이 'collected'면(만료 등으로 판정 없이 회수됐거나, 이겼지만 상한에 닿아 즉시 회수된
  // 경우) side는 항상 null이고 코인은 뒤집히지 않은 채로 보여준다 — 추측하지 않는다.
  const [gambleModalOpen, setGambleModalOpen] = useState(false)
  const [gambleFlip, setGambleFlip] = useState<{
    flipping: boolean
    side: GambleSide | null
    outcome: 'win' | 'lose' | 'collected' | null
  }>({ flipping: false, side: null, outcome: null })
  const gambleResultTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** "받기" 요청이 날아가 있는 동안 WinStrip의 받기/더블 버튼을 잠깐 잠근다. */
  const [gambleCollecting, setGambleCollecting] = useState(false)
  /** 만료 카운트다운을 1초마다 다시 그리기 위한 틱 — 실제 만료 판정은 store의 expiresAt이 한다. */
  const [gambleNowTick, setGambleNowTick] = useState(() => Date.now())
  /**
   * 재시도 가능한 실패(store가 idempotencyKey를 그대로 들고 있는 경우) 뒤에는 원래 고른 면으로만
   * 다시 시도할 수 있게 잠근다 — 다른 면으로 재시도하면 서버가 같은 키의 저장된 결과(원래 픽
   * 기준 판정)를 그대로 돌려줄 수 있어, 사용자가 지금 고른 면과 다른 결과가 나올 수 있다.
   */
  const [gambleLockedPick, setGambleLockedPick] = useState<GambleSide | null>(null)

  // 하단 시트 3개(도움말/베팅 목록/코인 소진) 모두 포커스 트랩 + Esc로 닫기 + 배경 스크롤 잠금을
  // 공유한다(useDialog) — 각 시트가 실제로 열려 있을 때만(enabled) 동작한다.
  const helpSheetRef = useDialog<HTMLDivElement>(() => setHelpSheetOpen(false), helpSheetOpen)
  const helpScrollRef = useRef<HTMLDivElement | null>(null)
  // 탭을 바꾸면 새 탭의 첫 줄부터 보이게 스크롤을 맨 위로 되돌린다(이전 탭 위치가 남아 규칙이 가려졌다).
  useEffect(() => {
    if (helpScrollRef.current) helpScrollRef.current.scrollTop = 0
  }, [helpPage])
  const betSheetRef = useDialog<HTMLDivElement>(() => setBetSheetOpen(false), betSheetOpen)
  const outOfCoinsSheetRef = useDialog<HTMLDivElement>(dismissError, errorCode === 'INSUFFICIENT_FUNDS')

  // 당첨액 롤업 — 릴 위에 등급 단어 배너는 더 이상 띄우지 않는다(사용자 피드백으로 제거). 실제
  // 금액은 항상 WinStrip(컨트롤 위 고정줄)이 보여주고, winRollupValue는 렌더러의 winTotal 이벤트가
  // 주는 durationMs에 걸쳐 0→목표값으로 굴러간다. 다음 스핀이 시작되기 전까지 최종값이 그대로 남는다.
  const [winRollupValue, setWinRollupState] = useState(0)
  /** 롤업이 단조 증가하도록 지금 값을 ref로도 들고 있는다. 값은 이 함수로만 바꾼다. */
  const winValueRef = useRef(0)
  const setWinRollupValue = (value: number): void => {
    winValueRef.current = value
    setWinRollupState(value)
  }
  const winRafRef = useRef<number | null>(null)
  /** 연쇄 단계마다 `cumulativeWin`까지 올리는 250ms 틱. winTotal 롤업과 같은 값을 공유하되 절대 내려가지 않는다. */
  const chainRafRef = useRef<number | null>(null)
  const slotRendererRef = useRef<SlotRenderer | null>(null)
  const orderBoardRef = useRef<OrderBoardHandle | null>(null)
  const rouletteRef = useRef<StageRouletteHandle | null>(null)
  /** 직전 렌더의 룰렛 세션 — 끝나는 순간(non-null → null) 총 당첨으로 롤업하려고 들고 있는다. */
  const prevRouletteRef = useRef<typeof roulette>(null)
  const resumeTriedRef = useRef(false)
  /** 사용자가 STOP으로 압축 재생을 요청했는가. 이 스핀의 토큰을 생략한다. */
  const compressedRef = useRef(false)
  /** 주문 완료 줄이 떠 있는 동안(이 시각까지) 라인·사이클 문구가 덮지 못하게 한다. */
  const orderHoldUntilRef = useRef(0)
  const ladderRef = useRef(0)
  const [ladderIndex, setLadderIndex] = useState(0)
  /** SPIN 버튼으로 승리 연출을 건너뛸 때(handleSkipWinsAndAdvance) 롤업을 목표값으로 즉시 점프시키는 플래그. */
  const winSkipRef = useRef(false)
  /**
   * 지금 연출 중인 바퀴가 몇 번째인지(0부터) — 렌더러의 `winCycle` 이벤트가 `winTotal`보다
   * 먼저(같은 렌더 스텝 안에서 동기적으로) 오므로, `winTotal` 핸들러가 이 값을 그대로 읽어
   * "첫 바퀴인지"를 판정한다. 로컬 불리언 플래그 대신 렌더러가 실제로 보내는 사이클 번호를
   * 신뢰 원본으로 쓴다 — 그래야 순환이 스킵/재시작을 거쳐도 어긋나지 않는다.
   */
  const winCycleRef = useRef(0)
  /** 금액 롤업(winTotal)이 시작된 판의 roundId — 프리스핀 누적을 그 판 롤업 전에 미리 올리지 않으려고 쓴다. */
  const rolledRoundIdRef = useRef<string | null>(null)
  /** showingWin 중 SPIN을 눌러 skipWins()를 부른 뒤, phase가 idle로 돌아오면 곧장 다음 스핀을 건다. */
  const autoAdvanceAfterSkipRef = useRef(false)

  // 새 라운드가 되면(roundId가 바뀌면) 이전 라운드의 공정성 검증 결과를 들고 있으면 안 된다 —
  // 안 그러면 다음 스핀 뒤 공정성 탭을 다시 열었을 때 예전 라운드의 ✓/✗가 잠깐 그대로 보인다.
  useEffect(() => {
    setVerifyState('idle')
    setVerifyResult(null)
  }, [lastResult?.roundId])

  /** 스페이스바를 누르고 있는 동안(오토리핏) 반복 발동을 막는 플래그. keyup에서 풀린다. */
  const spaceHeldRef = useRef(false)
  /**
   * 스페이스바를 문턱(SPACE_TURBO_HOLD_MS)을 넘겨 누르고 있는 동안만 켜지는 **임시** 터보.
   * 저장된 선호(settings.spinSpeed)는 건드리지 않는다 — 손을 떼면 사용자가 고른 속도로 돌아온다.
   */
  const [spaceTurbo, setSpaceTurbo] = useState(false)

  // 스페이스 길게 누르기 = 터보(PC 전용 편의). 스핀/스킵을 맡은 아래 단축키 effect와 **따로**
  // 둔다 — 저쪽은 phase·시트 상태가 바뀔 때마다 다시 구독되지만, "지금 키를 누르고 있는가"는
  // 그 재구독을 타면 안 되는(구독이 끊기는 순간 눌림 상태를 잃는) 별개의 사실이기 때문이다.
  // 그래서 여기는 마운트에 한 번만 걸고, 눌림 여부도 이 클로저 안에서만 산다.
  useEffect(() => {
    let holdTimer: ReturnType<typeof setTimeout> | null = null
    let down = false

    /** 키를 놓았거나 잃었다(포커스 이탈·탭 전환) — 임시 터보를 반드시 되돌린다. */
    function release(): void {
      if (holdTimer !== null) {
        clearTimeout(holdTimer)
        holdTimer = null
      }
      down = false
      setSpaceTurbo(false)
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (!isSpaceKey(event)) return
      // 오토리핏 keydown은 "계속 누르고 있다"는 사실을 되풀이할 뿐이라 시계를 다시 걸지 않는다.
      if (event.repeat || down) return
      if (isEditableTarget(event.target)) return
      down = true
      holdTimer = setTimeout(() => {
        holdTimer = null
        setSpaceTurbo(true)
        haptic('light')
      }, SPACE_TURBO_HOLD_MS)
    }

    function handleKeyUp(event: KeyboardEvent): void {
      if (!isSpaceKey(event)) return
      release()
    }

    // 키를 누른 채 창을 벗어나면 keyup이 오지 않는다 — 그대로 두면 임시 터보가 눌러붙는다.
    function handleVisibility(): void {
      if (document.hidden) release()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', handleVisibility)
      if (holdTimer !== null) clearTimeout(holdTimer)
    }
  }, [])

  /** 이번 스핀이 실제로 쓸 속도 — 스페이스를 누르고 있는 동안만 터보가 선호를 덮는다. */
  const effectiveSpinSpeed: SpinSpeed = spaceTurbo ? 'turbo' : spinSpeed

  // 프리스핀 재발동은 이미 프리스핀 중이라(같은 모드) 커튼도 세리머니 팝업도 없다 — 그래서
  // 재발동만은 featureTriggered 자체가 신호가 되는 짧은 토스트로 남겨둔다. 최초 진입/종료는
  // 이제 store의 세리머니 팝업(roundFlow)이 전담한다.
  const [freeSpinsRetrigger, setFreeSpinsRetrigger] = useState<{ spins: number } | null>(null)
  const retriggerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /**
   * 세리머니(팝업 또는 커튼) 또는 빅윈 오버레이가 화면을 붙들고 있는 동안 — 스핀/스킵 입력을
   * 전부 무시하고 베팅 셀렉터도 잠근다. 팝업/오버레이 자신의 닫기 탭만 살아 있다.
   */
  // 말판 보너스가 재생·전환 중일 때도 같다 — 말판 화면(전체 덮개) 아래 스핀 버튼이 눌려선 안 된다.
  // `tickWinTo`는 함수 선언이라 아래에 있어도 쓸 수 있다.
  const board = useBoardBonus({
    gameId,
    theme,
    themeSettled: theme !== null || rendererError,
    ...(introLine === undefined ? {} : { introLine, onIntroShown: handleIntroShown }),
    onWinStrip: (value, ms, boardWin) => {
      if (boardWin !== undefined) {
        lineLabelKeyRef.current += 1
        setLineLabelSource({ kind: 'board', total: boardWin, key: lineLabelKeyRef.current })
      }
      tickWinTo(value, Math.max(1, ms))
    },
  })
  const roundBusy = isRoundFlowBusy(roundFlow) || winCelebration !== null || board.active || roulette !== null
  const roundPopup = activePopup(roundFlow)
  // 전환 클립이 화면을 덮고 있다. 스핀 도중(코인 리스핀 진입)이면 STOP을 걸어 둘 수 있고, 그 밖에는 스핀 버튼이 기다림으로 보인다.
  const curtainUp = roundFlow.kind === 'curtain'
  const curtainDuringSpin = curtainUp && phase === 'spinning'

  // WinStrip의 프리스핀 카운터가 참조하는 "표시용" freeSpins. store.freeSpins는 스핀 응답이
  // 오는 즉시 바뀌지만(베팅 잠금/FREE SPIN 버튼 표시 등에 필요), 커튼은 그보다 한참 뒤(릴 회전·
  // 승리 연출이 다 끝난 뒤)에야 뜬다 — 그래서 "진입/이탈"처럼 모드 자체가 바뀌는 경계는
  // store.freeSpins가 바뀐 순간이 아니라 그 전환의 커튼이 다 걷힌 순간(modeTransition end)에야
  // 반영한다. 남은 횟수만 바뀌는 같은 모드 안의 변화(재발동 포함 — 커튼이 안 뜬다)는 곧장
  // 반영한다(모드 경계가 아니므로 미룰 이유가 없다).
  const [displayedFreeSpins, setDisplayedFreeSpins] = useState(freeSpins)
  // 화로 줄은 판 바로 위에 붙인다 — 렌더러가 판을 스테이지 가운데에 놓으므로 첫 칸 좌표로 높이를 잰다.
  const [railTop, setRailTop] = useState<number | null>(null)
  // 화로 배율 줄(volcano-forge 전용, 그 밖의 게임에서는 아무것도 하지 않는다).
  const forge = useForgeRail({
    math,
    phase,
    freeSpins,
    displayedFreeSpins,
    slotRendererRef,
    containerRef,
    compressedRef,
    onSettleLabel: (settle) => {
      lineLabelKeyRef.current += 1
      setLineLabelSource({
        kind: 'forgeSettle',
        base: settle.base,
        multiplier: settle.multiplier,
        boosted: settle.boosted,
        key: lineLabelKeyRef.current,
      })
    },
  })
  const forgeAnvilNeed =
    displayedFreeSpins !== null && math?.forgeRail?.retrigger
      ? math.forgeRail.retrigger.trigger
      : (math?.scatter?.freeSpins?.trigger ?? 4)
  // 돌아가는 장난감 상자(turning-toy-box 전용, 그 밖의 게임에서는 아무것도 하지 않는다): 판 아래 배수 띠.
  const toyBand = useToyBand({
    math,
    phase,
    freeSpins: freeSpins ?? displayedFreeSpins,
    inFreeSpins: displayedFreeSpins !== null,
    lastResult,
    rendererReady: rendererInstance !== null,
    slotRendererRef,
    containerRef,
  })
  // 얼림 팩: 프리스핀 라운드가 화면에서 끝나면(종료 커튼이 걷힌 뒤) 오로라·칸 수 표시를 모두 지운다. 다음 라운드는 오로라 0단계부터다.
  // store.freeSpins로 지우면 마지막 판 응답이 오는 순간 오로라가 ×1로 떨어져 마지막 판 얼림 내내 틀린 단계가 보였다.
  useEffect(() => {
    if (displayedFreeSpins === null) useFrostStore.getState().resetRound()
  }, [displayedFreeSpins])
  // 게임을 나가면 미뤄 둔 얼림 효과음과 표시를 지운다 — 다른 게임이나 재진입에 지난 오로라 단계가 새지 않게.
  useEffect(
    () => () => {
      resetFrostSfx()
      useFrostStore.getState().resetRound()
    },
    [],
  )
  // 피처 라운드 결과 팝업이 뜨면 당첨 띠를 마지막 판이 아니라 라운드 합계로 바꾼다(다음 스핀 때 지운다).
  const [roundTotal, setRoundTotal] = useState<RoundTotal | null>(null)
  /** 마지막으로 살펴본 freeSpins의 "활성 여부(null이 아님)" — 이 값과 달라지는 순간이 모드 경계다. */
  const freeSpinsActiveRef = useRef(freeSpins !== null)
  /** 모드 경계를 넘은 새 값 — 커튼이 다 걷힐 때까지 여기 담아두고 표시는 아직 미룬다. */
  const pendingFreeSpinsRevealRef = useRef<{ value: typeof freeSpins; pending: boolean }>({
    value: null,
    pending: false,
  })

  useEffect(() => {
    const isActive = freeSpins !== null
    const crossedBoundary = freeSpinsActiveRef.current !== isActive
    freeSpinsActiveRef.current = isActive

    // 렌더러가 아예 없으면(그래픽 비활성/에러) 커튼도 modeTransition 이벤트도 영영 오지 않는다 —
    // 그런 경우까지 표시를 미루면 카운터가 영영 안 바뀐다. 곧장 반영해 폴백한다.
    if (crossedBoundary && rendererInstance) {
      pendingFreeSpinsRevealRef.current = { value: freeSpins, pending: true }
    } else {
      setDisplayedFreeSpins(freeSpins)
    }
  }, [freeSpins, rendererInstance])

  /** modeTransition('end')에서 부른다 — 경계를 넘어 보류돼 있던 값이 있으면 이제서야 반영한다. */
  function revealPendingFreeSpins(): void {
    if (!pendingFreeSpinsRevealRef.current.pending) return
    setDisplayedFreeSpins(pendingFreeSpinsRevealRef.current.value)
    pendingFreeSpinsRevealRef.current = { value: null, pending: false }
  }

  // 언마운트 시 프리스핀 재발동 토스트/더블업 결과 타이머 정리.
  useEffect(() => {
    return () => {
      if (retriggerTimeoutRef.current !== null) clearTimeout(retriggerTimeoutRef.current)
      if (gambleResultTimeoutRef.current !== null) clearTimeout(gambleResultTimeoutRef.current)
    }
  }, [])

  // 렌더러가 새로 생기면(마운트, 또는 renderer 에러 뒤 재생성) 그 시점의 서버 권위 상태로 시각
  // 모드를 맞춰 둔다 — 화면을 나갔다 돌아와 프리스핀을 재개한 경우에도 렌더러가 새로 생성되자마자
  // 반영된다. freeSpins를 의존성에 넣지 않는다 — 스핀마다 커튼을 거는 건 store.spin()의 몫이다
  // (릴 회전·승리 연출이 다 끝난 뒤에야 걸어야 인과가 맞는다). 여기서 매번 반응하면 스핀 응답이
  // 오자마자(릴이 돌기도 전에) 커튼이 뜨는 예전 버그가 되살아난다 — 그래서 store.getState()로
  // "지금 이 순간" 값만 한 번 읽고 구독하지 않는다.
  useEffect(() => {
    // 여기는 복원 경로다(실제 진입은 store의 runCurtain) — 전환 클립·커튼 없이 곧장 맞춘다.
    rendererInstance?.setMode?.({
      freeSpins: toRendererFreeSpinsMode(useGameStore.getState().freeSpins),
      immediate: true,
    })
    // 구슬 폭포 복원: 켜진 황금 핀은 서버 carry 값 그대로다(판 사이에 구슬은 남지 않는다).
    const marbleCarry = useGameStore.getState().freeSpins?.carry?.marble
    if (marbleCarry !== undefined) rendererInstance?.setPegBoardView?.({ lit: marbleCarry.lit })
  }, [rendererInstance])
  // 무대 룰렛 정보 줄이 캔버스 위쪽을 덮는 동안 판 위 제목 그림을 숨긴다(글자끼리 겹침 방지).
  // 무대 위 레벨업 카드가 떠 있는 동안(약 3초)도 숨긴다 — 카드 둘레로 제목 글자가 삐져나와 보인다.
  const rouletteOpen = roulette !== null
  const [levelUpStageCard, setLevelUpStageCard] = useState(false)
  useEffect(() => {
    rendererInstance?.setTitleLogoHidden?.(rouletteOpen || levelUpStageCard)
  }, [rendererInstance, rouletteOpen, levelUpStageCard])
  // (polish laneB) 개발 빌드 + ?debug=1에서만: memory-smoke(apps/hub/scripts)가 읽는 렌더러 진단 손잡이.
  useEffect(() => {
    const r = rendererInstance as unknown as {
      diagnostics?: () => object
      getCellRect?: (reel: number, row: number) => unknown
    } | null
    if (!import.meta.env.DEV || !debugEnabled || !r?.diagnostics) return
    const w = window as unknown as { __tgslotDiag?: () => unknown }
    w.__tgslotDiag = () => ({ ...r.diagnostics?.(), cell00: r.getCellRect?.(0, 0) })
    // 내려간 렌더러를 붙잡지 않도록 언마운트·렌더러 교체 때 손잡이를 뗀다.
    return () => {
      delete w.__tgslotDiag
    }
  }, [debugEnabled, rendererInstance])

  // 렌더러가 준비되거나(마운트) 속도가 바뀌면 그대로 반영한다 — 돌고 있는 스핀은 건드리지 않고
  // 다음 스핀부터 적용된다(렌더러 계약). 설정에서 고른 값이든 스페이스 길게 누르기의 임시
  // 터보든 렌더러에게는 똑같이 "지금의 속도" 하나로 간다.
  useEffect(() => {
    rendererInstance?.setSpinSpeed?.(effectiveSpinSpeed)
  }, [rendererInstance, effectiveSpinSpeed])

  // 게임 진입 시 math.json 로드, 이탈 시 store 초기화.
  useEffect(() => {
    void load(gameId)
    return () => {
      useGameStore.getState().reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId])

  // 텔레그램 네이티브 뒤로가기 버튼 — 로비로 복귀.
  useEffect(() => {
    showBackButton(navigateToLobby)
    return () => hideBackButton()
  }, [])

  // 도움말 시트에서 마지막으로 본 탭을 게임별로 기억해 둔다.
  useEffect(() => {
    writeStoredHelpPage(gameId, helpPage)
  }, [gameId, helpPage])

  // 규칙 카드(기본 규칙·뮤테이션·묶음 배당·더블업). 있으면 와일드/스캐터가 없어도 «특수 기능» 탭을 연다.
  const ruleSections = useMemo(
    () => (math ? featureRuleSections(math, locale, (key, vars) => translate(locale, key, vars)) : []),
    [math, locale],
  )
  // 코인 리스핀 팩은 피처 탭을 «코인 리스핀» 탭이 대신한다(와일드 설명은 배당표 쪽에 있다). 탭이 네 개를 넘지 않게 한다.
  // 장난감 상자는 이 자리를 «상자가 돌아요» 탭으로 쓴다(코인 리스핀 팩과 겹치지 않는다).
  const hasRespinPage = Boolean(math?.coinRespin || math?.turnBox)
  const hasFeaturesPage = Boolean((math?.wild || math?.scatter || ruleSections.length > 0 || math?.cardDeal) && !math?.coinRespin && !math?.pegBoard)
  // 가운데부터 지급하는 마름모 판은 «왼쪽부터 이웃한 릴» 규칙 문구가 틀리다 — 전용 도움말(DiamondBoardHelp)이 대신한다.
  const payRules = math && !math.frostRespin && !math.turnBox ? payRuleLines(math, t) : []
  // 저장돼 있던 탭이 피처인데 이 게임엔 와일드/스캐터가 없으면 배당표로 되돌린다 — 있지도 않은
  // 탭에 머물러 있을 수 없다. math가 아직 안 왔을 때는 판단을 미룬다(로딩 중 잠깐의 false를
  // "피처 없음"으로 오판해 막 로드된 진짜 값을 보기도 전에 탭을 되돌려버리면 안 된다).
  useEffect(() => {
    if (!math) return
    if (helpPage === 'features' && !hasFeaturesPage) setHelpPage('paytable')
    if (helpPage === 'respin' && !hasRespinPage) setHelpPage('paytable')
    // 핀 판 도움말은 «판·지급»과 «공정성» 두 장뿐이다.
    if (math.pegBoard && helpPage === 'paylines') setHelpPage('paytable')
  }, [math, helpPage, hasFeaturesPage, hasRespinPage])

  /** 프리스핀 재발동 — 짧은 토스트만 띄운다(같은 모드라 커튼이 없다 — 전체화면 인트로는 최초 진입 때만). */
  function showFreeSpinsRetrigger(spins: number): void {
    if (retriggerTimeoutRef.current !== null) clearTimeout(retriggerTimeoutRef.current)
    setFreeSpinsRetrigger({ spins })
    retriggerTimeoutRef.current = setTimeout(() => {
      retriggerTimeoutRef.current = null
      setFreeSpinsRetrigger(null)
    }, 1600)
  }

  // 렌더러 이벤트:
  // - modeTransition: 커튼이 도는 동안(start~end) 화면이 완전히 가려진다 — 그 사실은 store의
  //   세리머니 상태 기계(roundFlow)가 들고 있으므로 여기서는 그대로 넘기기만 한다. 커튼이 다
  //   걷히면(end) 보류해 둔 카운터 값을 반영한다 — 릴은 아직 가려 있는데 카운터만 먼저 갈아
  //   끼워지면 어색하기 때문이다. 진입/종료 안내 문구는 커튼 안이 아니라 팝업이 맡는다.
  // - winTotal이 승리 배너를 시작시키고 durationMs에 걸쳐 롤업한다. 등급(tier)은 렌더러가
  //   계산해 함께 보내주는 값을 우선 쓰고, 없으면 로컬로 폴백 계산한다.
  // - featureTriggered는 프리스핀 재발동 토스트에만 쓴다 — 최초 진입 안내는 store가 서버 응답
  //   (features/freeSpins)으로 직접 만드는 세리머니 팝업이 대신한다.
  // ref/setState만 사용하므로 렌더러 생성 시점에 캡처돼도 값이 오래돼(stale) 문제되지 않는다.
  function tickWinTo(target: number, ms: number): void {
    const from = winValueRef.current
    if (target <= from) return
    if (chainRafRef.current !== null) cancelAnimationFrame(chainRafRef.current)
    let startTs: number | null = null
    const step = (ts: number): void => {
      if (startTs === null) startTs = ts
      const progress = Math.min(1, (ts - startTs) / ms)
      setWinRollupValue(Math.max(winValueRef.current, Math.round(from + (target - from) * progress)))
      chainRafRef.current = progress < 1 ? requestAnimationFrame(step) : null
    }
    chainRafRef.current = requestAnimationFrame(step)
  }

  /** 자라는 정원 이벤트: 성장 막대·효과음·WinStrip 줄. 화면(카메라·덮개·씨앗)은 렌더러가 이미 그린다. */
  function handleGardenEvent(event: RendererEvent): void {
    useGardenStore.getState().apply(event)
    playGardenEventSound(event)
    if (event.type === 'gardenStep') {
      if (event.phase !== 'start' || event.stepWin <= 0) return
      tickWinTo(event.cumulativeWin, 250)
      const best = [...event.wins].sort((a, b) => b.win - a.win)[0]
      if (best === undefined) return
      lineLabelKeyRef.current += 1
      setLineLabelSource({
        kind: 'line',
        symbol: best.symbol,
        count: best.count,
        win: best.win,
        payKind: 'cluster',
        ...(best.seed !== undefined && best.seed > 1 ? { seed: best.seed } : {}),
        key: lineLabelKeyRef.current,
      })
      return
    }
    if (event.type === 'gardenGrow' && event.phase === 'start') {
      lineLabelKeyRef.current += 1
      setLineLabelSource({ kind: 'gardenGrow', size: event.size, key: lineLabelKeyRef.current })
      haptic('light')
      return
    }
    if (event.type === 'gardenSun' && event.phase === 'start') {
      lineLabelKeyRef.current += 1
      setLineLabelSource({ kind: 'gardenSun', key: lineLabelKeyRef.current })
      haptic('light')
    }
  }

  function handleRendererEvent(event: RendererEvent): void {
    forge.handleEvent(event)
    // 핀 판: 황금 핀·발사·닿음·착지·스캐터 지연은 소리만 낸다(화면은 렌더러가 그렸다).
    if (isMarbleEvent(event)) {
      playMarbleEventSound(event, useSettingsStore.getState().spinSpeed)
      return
    }
    // 카드 판: 모드 전환이 끝나면(판이 뒷면으로 돌아온 뒤) 지난 딜의 족보 띠 점등을 지운다.
    if (event.type === 'modeTransition' && event.phase === 'end') useTeaHouseStore.getState().reset()
    // 카드 판: 족보 띠·받침 안내 표시용 진행과 기대 소리. 결과는 이미 응답에 있다.
    if (isDealEvent(event)) {
      useTeaHouseStore.getState().apply(event)
      playTeahouseCue(event)
      return
    }
    if (isGardenEvent(event)) {
      handleGardenEvent(event)
      return
    }
    // 얼림: 마퀴 띠·오로라 표시용 진행. 보너스가 정산되는 순간 WinStrip 금액이 곱셈식과 함께 오른다.
    if (event.type === 'frostStart' || event.type === 'frostStep' || event.type === 'frostEnd') {
      useFrostStore.getState().apply(event)
      playFrostEventSound(event)
      if (event.type === 'frostEnd' && event.phase === 'start' && event.bonus > 0) {
        lineLabelKeyRef.current += 1
        setLineLabelSource({ kind: 'frost', bonus: event.bonus, key: lineLabelKeyRef.current })
        tickWinTo(winValueRef.current + event.bonus, event.quiet ? 250 : 600)
      }
      return
    }
    // 장난감 상자: 띠(배수·한 바퀴 칸·스캐터 칸)와 열쇠 줄. 회전 화면은 렌더러가 이미 그린다.
    if (event.type === 'boxTurn') {
      toyBand.handleEvent(event)
      const toyMath = useGameStore.getState().math
      playToyBoxEventSound(event, {
        lapEvery: toyMath?.cascade?.turn?.lap?.every,
        maxMultiplier: toyMath?.cascade?.multiplierLadder?.at(-1),
      })
      if (event.phase === 'keys' && event.cells !== undefined && event.cells.length > 0) {
        lineLabelKeyRef.current += 1
        setLineLabelSource({ kind: 'toyKeys', n: event.cells.length, key: lineLabelKeyRef.current })
      }
      return
    }
    // 코인 리스핀: 표시용 진행(HUD·보물 띠)과 효과음. 전환 이벤트는 아래 공용 처리도 그대로 탄다.
    useCoinRespinStore.getState().apply(event)
    playRespinEventSound(event)
    if (event.type === 'respinCollect') {
      // 정산: 코인이 하나씩 합계로 날아간다. WinStrip 금액은 줄지 않고 서버가 정한 누적까지만 오른다.
      setWinRollupValue(Math.max(winValueRef.current, event.running))
      return
    }
    if (event.type === 'respinEnd') {
      setWinRollupValue(Math.max(winValueRef.current, event.coinWin + event.topWin))
      return
    }
    if (event.type === 'respinTop' && event.phase === 'start') {
      // 최고 보물: 상자가 뜨는 순간 WinStrip 합계도 그만큼 뛴다(store가 이미 더해 둔 누적).
      setWinRollupValue(Math.max(winValueRef.current, useCoinRespinStore.getState().view.collected))
      return
    }
    if (
      event.type === 'respinPulse' ||
      event.type === 'respinStart' ||
      event.type === 'respinStep' ||
      event.type === 'columnWrap' ||
      event.type === 'respinTop'
    ) {
      return
    }
    if (event.type === 'reelStop') {
      playReelStop(event.reel)
      if (toyBand.enabled) {
        toyBand.handleEvent(event)
        const state = useGameStore.getState()
        playToyBoxReelStop(state.playing?.grid, state.math?.scatter?.symbol, event.reel)
      }
      return
    }
    if (event.type === 'anticipation') {
      if (event.phase === 'start') startAnticipation(event.durationMs)
      else {
        stopAnticipation(event.outcome === 'miss')
        if (event.outcome === 'hit') playAnticipationHit()
      }
      return
    }
    if (event.type === 'anticipationStep') {
      playAnticipationTick(event.step, event.steps)
      return
    }
    if (event.type === 'spinEnd') {
      toyBand.handleEvent(event)
      stopSpinLoop()
      stopAnticipation()
      return
    }
    if (event.type === 'mutation') {
      if (event.phase === 'start') playMutation(event.mutation.type)
      return
    }
    if (event.type === 'cascadeStep') {
      toyBand.handleEvent(event)
      if (event.phase === 'start') {
        playCascadePop(event.index)
        const ladderIndex = ladderIndexOf(
          useGameStore.getState().math?.cascade?.multiplierLadder,
          event.multiplier,
          event.index,
        )
        if (ladderIndex > ladderRef.current) {
          playLadderUp(ladderIndex)
          haptic('light')
        }
        ladderRef.current = ladderIndex
        setLadderIndex(ladderIndex)
        if (toyBand.enabled) {
          // 장난감 상자: 단계마다 가장 큰 길 하나를 «[그림] ×열 · N길 · ×배수 · 금액»으로(서버 단계 그대로).
          const best = bestStepWin(useGameStore.getState().playing?.cascades?.[event.index])
          if (best !== null) {
            lineLabelKeyRef.current += 1
            setLineLabelSource({ kind: 'toy', ...best, multiplier: event.multiplier, key: lineLabelKeyRef.current })
          }
        } else if (event.index >= 1) {
          lineLabelKeyRef.current += 1
          setLineLabelSource({
            kind: 'chain',
            n: event.index + 1,
            multiplier: event.multiplier,
            stepWin: event.stepWin,
            ...(forge.enabled ? dominantRemoved(event.removedSymbols) ?? {} : {}),
            key: lineLabelKeyRef.current,
          })
        } else if (forge.enabled && event.stepWin > 0) {
          lineLabelKeyRef.current += 1
          setLineLabelSource({
            kind: 'chain',
            n: 1,
            multiplier: event.multiplier,
            stepWin: event.stepWin,
            ...(dominantRemoved(event.removedSymbols) ?? {}),
            key: lineLabelKeyRef.current,
          })
        }
        tickWinTo(event.cumulativeWin, 250)
        return
      }
      playCascadeDrop()
      const board = orderBoardRef.current
      if (board !== null) {
        const slotRenderer = slotRendererRef.current
        const origin = containerRef.current?.getBoundingClientRect()
        board.cascadeStep({
          index: event.index,
          removed: event.removed,
          removedSymbols: event.removedSymbols,
          cellRects: event.removed.map(([reel, row]) => {
            try {
              return slotRenderer?.getCellRect(reel, row) ?? null
            } catch {
              return null
            }
          }),
          canvasOrigin: { x: origin?.left ?? 0, y: origin?.top ?? 0 },
          skipTokens: compressedRef.current || useSettingsStore.getState().reducedMotion,
        })
      }
      return
    }
    if (event.type === 'modeTransition') {
      useGameStore.getState().notifyCurtain(event.to, event.phase)
      bgmModeTransition(event.to, event.phase)
      if (event.phase === 'end') revealPendingFreeSpins()
      return
    }

    if (event.type === 'rouletteCheer') {
      // 응원봉 칸이 빛난다 — 칸마다 불빛 토큰이 프레임 위 칩으로 날아간다(칸 좌표는 렌더러가 안다).
      const slotRenderer = slotRendererRef.current
      const origin = containerRef.current?.getBoundingClientRect()
      const settings = useSettingsStore.getState()
      rouletteRef.current?.gatherCheer({
        rects: event.positions.map(([reel, row]) => {
          try {
            return slotRenderer?.getCellRect(reel, row) ?? null
          } catch {
            return null
          }
        }),
        origin: { x: origin?.left ?? 0, y: origin?.top ?? 0 },
        ms: settings.reducedMotion ? 0 : settings.spinSpeed === 'turbo' ? 220 : settings.spinSpeed === 'quick' ? 320 : 420,
      })
      return
    }

    if (event.type === 'featureTriggered') {
      // 무대 룰렛 진입: 초대권이 강조되는 순간의 진입음. 룰렛 화면은 store 세션(roulette)이 이어받는다.
      if (event.feature.type === 'stageRoulette') {
        playRouletteCue({ kind: 'entry' })
        return
      }
      // 재발동만 여기서 다룬다 — 최초 진입은 세리머니 팝업(store.roundFlow)의 몫이다.
      const feature = event.feature
      if (forge.enabled && feature.type === 'freeSpins' && feature.retrigger) playForgeRetrigger()
      else if (feature.type === 'freeSpins' && feature.retrigger && useGameStore.getState().math?.pegBoard !== undefined) playArcadeFallsFanfare()
      else if (math?.cardDeal && feature.type === 'freeSpins' && feature.retrigger) playTeahouseRetrigger()
      else playFeature()
      if (feature.type === 'freeSpins' && feature.retrigger) showFreeSpinsRetrigger(feature.spins)
      return
    }

    // 승리 연출 B단계(라인/사이클) — WinStrip 아래에 "어떤 심볼이 얼마를 땄는지" 한 줄을 채운다.
    // 렌더러는 첫 바퀴가 끝난 뒤(showWins가 resolve된 뒤)에도 다음 스핀 전까지 계속 순환하므로
    // 이 이벤트들은 phase가 'idle'로 돌아간 뒤에도 계속 들어올 수 있다 — 의도된 동작이다.
    if ((event.type === 'winLine' || event.type === 'winCycle') && Date.now() < orderHoldUntilRef.current) {
      if (event.type === 'winCycle') winCycleRef.current = event.cycle
      return
    }

    if (event.type === 'winLine' && event.payKind === 'hand') {
      lineLabelKeyRef.current += 1
      setLineLabelSource({ kind: 'hand', hand: event.symbol, cardLine: event.cardLine ?? -1, win: event.win, key: lineLabelKeyRef.current })
      return
    }

    if (event.type === 'winLine') {
      lineLabelKeyRef.current += 1
      setLineLabelSource({
        kind: 'line',
        symbol: event.symbol,
        group: event.group,
        ways: event.ways,
        count: event.count,
        win: event.win,
        // 그룹 승리에서 «실제로 이긴 심볼»을 그리드에 짚기 위한 좌표. 렌더러가 안 실어 주면
        // (좌표가 빈 지급) undefined 그대로 두고, 그때는 이름 문구로 폴백한다.
        positions: event.positions,
        payKind: event.payKind === 'hand' ? undefined : event.payKind,
        cascade: event.cascade,
        ladder: event.ladder,
        key: lineLabelKeyRef.current,
      })
      if (event.payKind === 'cluster') orderBoardRef.current?.clusterSize(event.count)
      return
    }

    if (event.type === 'winCycle') {
      // winTotal이 바로 뒤이어(같은 렌더 스텝 안에서 동기적으로) 오므로, 그 핸들러가 "첫 바퀴인지"
      // 판정할 수 있도록 사이클 번호를 먼저 적어 둔다.
      winCycleRef.current = event.cycle
      // 핀 판: 구슬별 결과는 칸 위 «N배» 칩이 이미 보인다 — WinStrip 금액과 같은 «합계 N» 줄을 겹쳐 쓰지 않는다.
      if (useGameStore.getState().math?.pegBoard !== undefined) return
      lineLabelKeyRef.current += 1
      // 카드 판: 상 난 줄이 하나뿐이면(베팅 미만 트리플 한 줄이 흔하다) «합계» 대신 그 줄 문구를 바로 보인다.
      const cardResult = useGameStore.getState().lastResult
      const onlyHand = cardResult?.wins.length === 1 ? cardResult.wins[0] : undefined
      if (useGameStore.getState().math?.cardDeal !== undefined && onlyHand?.payKind === 'hand') {
        setLineLabelSource({ kind: 'hand', hand: onlyHand.symbol, cardLine: onlyHand.cardLine ?? -1, win: onlyHand.win, key: lineLabelKeyRef.current })
        return
      }
      // 라인 승리 없이 스캐터·피처만 이긴 판(예: 초롱 3개 → 말판)은 라인 합계가 0이다 — «합계 0»을 띄우지 않는다.
      setLineLabelSource(
        event.totalWin > 0 ? { kind: 'cycle', totalWin: event.totalWin, key: lineLabelKeyRef.current } : null,
      )
      return
    }

    if (event.type !== 'winTotal') return
    rolledRoundIdRef.current = useGameStore.getState().lastResult?.roundId ?? null
    // 배수 단계 — 첫 바퀴가 정한 값을 그대로 쓴다(순환 바퀴도 같은 값을 다시 보낸다).
    const bandBet = useGameStore.getState().lastResult?.totalBet ?? 0
    setWinBandInfo(
      !event.band || event.band === 'none' || event.band === 'big'
        ? null
        : { band: event.band, x: bandBet > 0 ? floorMultipleLabel(event.totalWin / bandBet) : '' },
    )

    // 등급 단어 배너는 더 이상 없다 — 이 이벤트는 이제 WinStrip 금액 롤업만 다룬다.
    const target = event.totalWin
    const duration = event.durationMs > 0 ? event.durationMs : 1

    if (winRafRef.current !== null) cancelAnimationFrame(winRafRef.current)
    winRafRef.current = null
    if (chainRafRef.current !== null) cancelAnimationFrame(chainRafRef.current)
    chainRafRef.current = null
    // 연쇄 게임은 연쇄 재생 중에 이미 올려 둔 금액부터 굴린다. 어느 경우에도 지금 값 아래로 내려가지 않는다.
    const rollFrom =
      event.fromAmount === undefined ? 0 : Math.min(target, Math.max(event.fromAmount, winValueRef.current))

    // 이 스핀 결과의 승리 연출은 계속 순환(A→B→A→...)하며 매 바퀴 winTotal을 다시 내보낸다.
    // 0→목표값 롤업 애니메이션은 그 결과를 "처음 보여주는" 첫 바퀴(cycle 0)에서만 튼다 —
    // 그 뒤로 도는 바퀴(cycle > 0)는 이미 확정된 금액이므로 다시 세는 척하지 않고 최종값을
    // 그대로 유지한다(재설정 후 재애니메이션하면 사용자가 본 것처럼 매번 0부터 다시 세는
    // 버그가 된다).
    if (winCycleRef.current > 0) {
      winSkipRef.current = false
      setWinRollupValue(target)
      return
    }

    // 핀 판 본전 판(유료 판 합이 정확히 베팅 1배): 칩과 숫자만 — 당첨 단계 소리·롤업 없이 곧장 보인다.
    const pegResult = useGameStore.getState().lastResult
    if (
      useGameStore.getState().math?.pegBoard !== undefined &&
      pegResult !== null &&
      isBreakEvenDrop(event.totalWin, pegResult.totalBet, !pegResult.isFreeSpin)
    ) {
      winSkipRef.current = false
      setWinBandInfo(null)
      setWinRollupValue(target)
      return
    }

    // 베팅 미만(돌려받음): 굴리지 않고 금액을 곧장 보인다. 소리·틱·마감음 모두 없다.
    if (event.band === 'under') {
      winSkipRef.current = false
      setWinRollupValue(target)
      return
    }

    winSkipRef.current = false
    setWinRollupValue(rollFrom)
    // 코인 리스핀 판은 정산 뒤 빅윈 오버레이에서 큰 당첨 소리를 이미 냈다 — 복귀 뒤 라인 당첨 롤업은 작은 당첨 소리만 낸다.
    const soundTier = respinCelebrationSounded() ? 'none' : event.tier
    // 화로 배율 줄 팩은 정산(망치)이 끝난 뒤에 롤업을 시작한다. 그 밖의 게임은 곧바로 시작한다.
    const beginRollup = (): void => {
      if (event.band === 'good' || event.band === 'great') playWinBand(event.band, duration)
      else playWin(soundTier, duration)

      // 첫 rAF 틱의 timestamp 자체를 기준점으로 삼는다 (Odometer.tsx와 동일한 패턴) —
      // 별도로 `performance.now()`를 부르면 환경에 따라 rAF의 timestamp와 기준이 어긋날 수 있다.
      let startTs: number | null = null
      const step = (ts: number): void => {
        if (winSkipRef.current) {
          setWinRollupValue(target)
          winRafRef.current = null
          playRollupEnd(soundTier)
          return
        }
        if (startTs === null) startTs = ts
        const progress = Math.min(1, (ts - startTs) / duration)
        setWinRollupValue(Math.max(rollFrom, Math.round(rollFrom + (target - rollFrom) * progress)))
        if (progress < 1) {
          playRollupTick(progress)
          winRafRef.current = requestAnimationFrame(step)
        } else {
          winRafRef.current = null
          playRollupEnd(soundTier)
        }
      }
      winRafRef.current = requestAnimationFrame(step)
    }
    if (!forge.settleThen(beginRollup)) beginRollup()
  }

  // 무대 룰렛 — WinStrip은 룰렛 동안 «룰렛 합계»만 보여 준다. 클립이 시작되면 기본 지급 롤업을 접고 0에서 다시 쌓는다.
  const rouletteStage = roulette?.stage ?? null
  useEffect(() => {
    if (rouletteStage !== 'curtain') return
    if (winRafRef.current !== null) cancelAnimationFrame(winRafRef.current)
    winRafRef.current = null
    if (chainRafRef.current !== null) cancelAnimationFrame(chainRafRef.current)
    chainRafRef.current = null
    setWinRollupValue(0)
    setLineLabelSource(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 단계가 curtain이 되는 순간만.
  }, [rouletteStage])

  // 룰렛이 끝나면(non-null → null) WinStrip을 이번 스핀 총 당첨까지 올리고 «무대 룰렛 +N» 줄을 남긴다.
  useEffect(() => {
    const previous = prevRouletteRef.current
    prevRouletteRef.current = roulette
    if (previous === null || roulette !== null) return
    lineLabelKeyRef.current += 1
    setLineLabelSource({ kind: 'roulette', total: previous.feature.total, key: lineLabelKeyRef.current })
    if (winRafRef.current !== null) cancelAnimationFrame(winRafRef.current)
    winRafRef.current = null
    tickWinTo(previous.totalWin, 800)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- roulette가 바뀔 때만.
  }, [roulette])

  /** 룰렛이 합계를 올릴 때(`rollMs`는 숫자가 오르는 시간). 룰렛 합계는 룰렛 동안 WinStrip 값 자체다. */
  function handleRouletteProgress(total: number, rollMs: number): void {
    if (total <= winValueRef.current && total !== 0) {
      // 롤업은 단조 증가다 — 이어 보기에서 처음 놓는 값만 그대로 둔다.
      if (winRafRef.current === null && chainRafRef.current === null) setWinRollupValue(total)
      return
    }
    tickWinTo(total, Math.max(1, rollMs))
  }

  // 새로고침·재진입 — 룰렛을 보던 중이었다면(10분 이내) 끝까지 본 회전 다음부터 이어 본다. 마운트당 한 번만 시도한다.
  useEffect(() => {
    if (resumeTriedRef.current || !rendererInstance || !math?.stageRoulette || phase !== 'idle') return
    resumeTriedRef.current = true
    void resumeRouletteAction()
  }, [rendererInstance, math, phase, resumeRouletteAction])

  /** 무대 기준 릴 창 윗변(px). 레벨업 카드가 릴 윗줄을 가리지 않을 자리를 고를 때 쓴다. 렌더러가 없으면 null. */
  const measureReelWindowTop = (): number | null => {
    try {
      // 마름모 판처럼 릴마다 윗변이 다르면 가장 높은 릴의 첫 칸이 «창 윗변»이다.
      let top: number | null = null
      for (let reel = 0; reel < (math?.reels ?? 1); reel += 1) {
        const cell = slotRendererRef.current?.getCellRect(reel, 0)
        if (cell && (top === null || cell.y < top)) top = cell.y
      }
      const canvas = containerRef.current?.querySelector('canvas')
      const stage = containerRef.current?.parentElement
      if (top === null || !canvas || !stage) return null
      return canvas.getBoundingClientRect().top - stage.getBoundingClientRect().top + top
    } catch {
      return null
    }
  }

  // 화로 줄 높이: 판의 첫 칸 위에 붙인다. 창 크기가 바뀌면 다시 잰다.
  useEffect(() => {
    const container = containerRef.current
    if (!forge.enabled || !rendererInstance || container === null) return
    const measure = (): void => {
      try {
        const cell = slotRendererRef.current?.getCellRect(0, 0)
        // 칸 좌표는 캔버스 안 좌표다. 캔버스가 스테이지 가운데에 놓이므로 스테이지 기준으로 옮긴다.
        const canvas = container.querySelector('canvas')
        const stage = container.parentElement
        if (cell && canvas && stage) {
          const offset = canvas.getBoundingClientRect().top - stage.getBoundingClientRect().top
          setRailTop(Math.max(8, Math.round(offset + cell.y - FORGE_RAIL_GAP_PX)))
        }
      } catch {
        /* 렌더러가 아직 준비되지 않았다 — 다음 리사이즈에 다시 잰다 */
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [forge.enabled, rendererInstance])

  // ---- 자라는 정원: 성장 막대와 판 크기·씨앗을 서버 상태에 맞춘다 ----
  const gardenView = useGardenStore((s) => s.view)
  /** 렌더러에 판 크기를 한 번이라도 맞췄는가. 첫 맞춤(새로고침 복원)은 트윈 없이, 이후 라운드 전환은 카메라가 자란다. */
  const gardenSyncedRef = useRef(false)
  // 새 스핀이 시작되면(라운드 밖이면) 막대를 4×4·0으로 되돌린다. 라운드 안에서는 서버 이월 값이 이미 맞다.
  useEffect(() => {
    if (!math?.growBoard || phase !== 'spinning' || freeSpins !== null) return
    const store = useGardenStore.getState()
    store.set(gardenBaseView(math, store.view))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 스핀이 시작되는 순간만.
  }, [phase])
  // 연출이 끝나 쉬고 있을 때: 라운드 중이면 이월 상태, 아니면 방금 끝난 스핀의 결과로 막대를 맞춘다.
  useEffect(() => {
    if (!math?.growBoard || phase === 'spinning' || phase === 'showingWin' || phase === 'loading') return
    const store = useGardenStore.getState()
    const carry = freeSpins?.carry?.garden
    const fromCarry = gardenViewFromCarry(math, freeSpins, store.view)
    if (carry !== undefined && fromCarry !== null) {
      store.set(fromCarry)
      slotRendererRef.current?.setGardenView?.(
        { bounds: gardenBoundsOfStage(carry.stage), seeds: carry.seeds },
        !gardenSyncedRef.current,
      )
      gardenSyncedRef.current = true
      return
    }
    gardenSyncedRef.current = true
    // 라운드가 막 끝났다: 종료 팝업·복귀 커튼이 도는 동안은 판(8×8)과 막대를 함께 두고, 커튼이 걷힌 뒤 4×4로 돌린다.
    if (roundBusy && lastResult?.isFreeSpin === true) return
    const fromResult = lastResult !== null && !lastResult.isFreeSpin ? gardenViewFromResult(math, lastResult, store.view) : null
    store.set(fromResult ?? gardenBaseView(math, store.view))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 서버 상태·단계가 바뀔 때만.
  }, [math, freeSpins, phase, lastResult, rendererInstance, roundBusy])
  // 게임을 나가면 막대 상태를 비운다(다른 게임이 이어받지 않게).
  useEffect(
    () => () => {
      useGardenStore.getState().reset()
    },
    [gameId],
  )

  // 피처 라운드 결과 팝업: 띠의 라벨·금액·아래 줄을 같은 라운드 합계로 맞춘다(마지막 판 값은 낡았다).
  const roundExitTotal = roundPopup?.kind === 'freeSpinsExit' ? roundPopup.totalWin : null
  useEffect(() => {
    if (roundExitTotal === null) return
    if (winRafRef.current !== null) cancelAnimationFrame(winRafRef.current)
    winRafRef.current = null
    setLineLabelSource(null)
    setWinRollupValue(roundExitTotal)
    setRoundTotal(
      roundTotalOf(roundPopup, {
        kind: freeSpinsRoundKind(math),
        ...(lastResult?.freeSpinsSummary ? { spins: lastResult.freeSpinsSummary.spins } : {}),
        ...(lastResult?.totalBet ? { totalBet: lastResult.totalBet } : {}),
      }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 팝업이 뜨는 순간(종료 금액) 한 번만.
  }, [roundExitTotal])
  // 코인 리스핀 첫 진입: 동굴에 들어가는 순간 규칙 한 줄 배너.
  const respinEntered = respinPhase === 'cave' && respinActive
  useEffect(() => {
    if (respinEntered && introLine !== undefined) setRespinIntro(introLine)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 동굴에 들어가는 순간 한 번만.
  }, [respinEntered])
  // 코인 리스핀: 동굴을 나오면 정산 합계를 라운드 합계로 남긴다.
  const respinExited = respinPhase === 'done' && !respinActive
  useEffect(() => {
    if (!respinExited) return
    const collected = useCoinRespinStore.getState().view.collected
    setRoundTotal(buildRoundTotal('coinRespin', collected, undefined, lastResult?.totalBet))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 동굴을 나가는 순간 한 번만.
  }, [respinExited])

  // 새 스핀이 시작되면 이전 당첨 롤업/WinStrip 라인 문구를 지운다.
  useEffect(() => {
    if (phase !== 'spinning') return
    playSpinStart()
    setRoundTotal(null)
    useFrostStore.getState().newSpin()
    useCoinRespinStore.getState().reset()
    resetRespinSfx()
    setWinRollupValue(0)
    setLineLabelSource(null)
    setWinBandInfo(null)
    compressedRef.current = false
    orderHoldUntilRef.current = 0
    ladderRef.current = 0
    setLadderIndex(0)
    if (chainRafRef.current !== null) {
      cancelAnimationFrame(chainRafRef.current)
      chainRafRef.current = null
    }
    winSkipRef.current = false
    winCycleRef.current = 0
    if (winRafRef.current !== null) {
      cancelAnimationFrame(winRafRef.current)
      winRafRef.current = null
    }
  }, [phase])

  // 언마운트 시 진행 중인 롤업 애니메이션을 정리한다.
  useEffect(() => {
    return () => {
      if (winRafRef.current !== null) cancelAnimationFrame(winRafRef.current)
      if (chainRafRef.current !== null) cancelAnimationFrame(chainRafRef.current)
    }
  }, [])

  /**
   * showingWin 중 phase가 idle로 돌아오면(승리 연출의 첫 바퀴가 끝나면) 곧장 다음 스핀을 건다 —
   * SPIN 버튼/스페이스로 "연출 스킵 + 즉시 다음 스핀"을 눌렀을 때만 세워지는 플래그다
   * (handleSkipWinsAndAdvance 참고). 프리스핀 자동진행 타이머는 store.spin()이 항상
   * cancelAutoSpin()으로 먼저 지우므로 여기서 따로 조율할 필요가 없다 — 사용자가 자동 진행을
   * 기다리지 않고 지금 바로 이어가고 싶다는 뜻이라 기존 "탭하면 즉시 진행" 관행과 같다.
   */
  useEffect(() => {
    if (phase !== 'idle' || !autoAdvanceAfterSkipRef.current) return
    autoAdvanceAfterSkipRef.current = false
    void spinAction()
  }, [phase, spinAction])

  /**
   * SPIN 버튼(또는 스페이스)을 승리 연출 중(phase 'showingWin')에 누르면 부른다 — 릴 회전 자체를
   * 건너뛰는 게 아니라(그건 requestSkip 몫) 승리 연출의 첫 바퀴만 즉시 접고(renderer.skipWins,
   * 순환 자체는 멈추지 않는다) 곧장 다음 스핀으로 넘어간다. 롤업 카운터가 돌고 있었으면 사용자가
   * 최종 금액을 잠깐이라도 보도록 목표값으로 점프시킨다.
   */
  const handleSkipWinsAndAdvance = (): void => {
    // 화로 정산(망치) 대기 중이면 롤업을 바로 시작하고 곧장 목표 금액으로 접는다.
    if (forge.flushSettle()) winSkipRef.current = true
    // 얼림 재생 중이면 남은 단계를 압축해 곧장 마친다. 두 번째 누름은 무시한다(다음 스핀으로 넘어가지 않는다).
    if (isFrostPlaying()) {
      rendererInstance?.skipFrost?.()
      return
    }
    if (winRafRef.current !== null) winSkipRef.current = true
    rendererInstance?.skipWins?.()
    autoAdvanceAfterSkipRef.current = true
  }

  /**
   * 스테이지(릴 캔버스) 탭 — phase === 'spinning'일 때만 반응한다("결과로 건너뛰기": 릴 회전을
   * 접고 곧장 정지 위치로 붙인다. 서버 결과가 아직 안 왔으면 store가 spinTo 시작 시점에 즉시
   * 건너뛴다). 승리 연출 중(showingWin)에는 탭이 아무 것도 하지 않는다 — 사용자 피드백에 따라
   * "연출을 끝내는" 탭 동작은 없앴다. 연출을 건너뛰고 싶으면 SPIN 버튼(또는 스페이스)을 쓴다.
   */
  function skipSpin(): void {
    compressedRef.current = true
    useGameStore.getState().requestSkip()
  }

  const handleStageTap = (): void => {
    // 세리머니(팝업/커튼)가 도는 동안은 탭을 무시한다 — 화면이 가려진 채로 스킵이 끼어들면
    // 커튼이 걷힌 뒤 릴이 결과와 어긋나 보인다. 팝업의 닫기 탭은 팝업 자신이 처리한다.
    if (roundBusy) return
    if (phase !== 'spinning') return
    skipSpin()
    haptic('light')
  }

  // math가 준비되면 테마를 읽고 렌더러를 만든다. 실패해도 서버 스핀 자체는 막지 않는다.
  useEffect(() => {
    if (!math || !containerRef.current) return
    // 로비를 거치지 않고 게임→게임으로 바로 전환하면(App.tsx의 key={gameId} 리마운트) 이 컴포넌트의
    // "첫 렌더"는 store가 아직 이전 게임의 math를 들고 있을 때 계산된다(위의 load(gameId) effect가
    // store를 리셋하는 건 커밋 이후다) — 그 결과 이 effect의 클로저는 "새 gameId + 이전 게임의
    // math" 조합으로 고정될 수 있다. 지금 store의 실제 값과 다르면(=곧 다시 실행될 낡은 조합이면)
    // 조용히 건너뛴다 — 그대로 진행하면 다른 게임의 심볼로 ThemeError가 난다.
    const live = useGameStore.getState()
    if (live.gameId !== gameId || live.math !== math) return
    let cancelled = false
    let renderer: SlotRenderer | null = null
    setRendererError(false)
    setTheme(null)

    async function setup(): Promise<void> {
      try {
        const loadedTheme = await loadTheme(`/games/${gameId}`, math ?? undefined)
        if (cancelled || !containerRef.current || !math) return
        // 배당표 시트는 렌더러 생성 성공 여부와 무관하게 심볼 이미지가 필요하므로 먼저 반영한다.
        setTheme(loadedTheme)
        setSfxOverrides(loadedTheme.sfx)
        setSoundPreset(loadedTheme.sound?.preset)
        setBgmMode(useGameStore.getState().freeSpins ? 'freeSpins' : 'base')
        startBgm()
        renderer = createSlotRenderer({
          container: containerRef.current,
          math,
          theme: loadedTheme,
          fit: 'window',
          // 정지 위치 0은 스트립 첫 칸(와일드인 팩이 많다)이라 «스핀 전부터 대박» 화면이 된다.
          // 와일드·스캐터·당첨이 없는 결정적 대기 위치로 연다. 표시 전용이라 결과·골든과 무관하다.
          initialStops: pickIdleStops(math, freeOnlyAvoid(math, useGameStore.getState().freeSpins != null)),
          // 마운트 시점 값만 읽는다(구독 아님) — 설정을 바꿔도 이 화면에 있는 동안은 재생성하지
          // 않고, 게임을 나갔다 다시 들어올 때 반영된다. 설정 시트 안내 문구에도 그렇게 적혀 있다.
          reducedMotion: useSettingsStore.getState().reducedMotion,
          formatCoin: (amount) => formatCoinAmount(amount, localeRef.current),
          onEvent: handleRendererEvent,
          // 핀 판(구슬 오락실)이 캔버스에 직접 그리는 짧은 문구. 다른 팩은 읽지 않는다.
          pegLabels: {
            gold5: t('marbleNoticeGold5'),
            topPin: t('marbleNoticeTopPin'),
            scatter2: t('marbleNoticeScatter2'),
            multiple: t('marbleMultiple'),
          },
          cascadeHoldMs: (index, skipped) => forge.cascadeHoldMs(index, skipped),
        })
        await renderer.ready
        if (cancelled) {
          renderer.destroy()
          return
        }
        slotRendererRef.current = renderer
        setRenderer(renderer)
      } catch (err) {
        // 연출 로딩 실패 — 릴 그래픽 없이도 서버 권위 스핀 버튼은 계속 동작해야 한다.
        // 다만 원인을 콘솔에 남기고 화면에도 비차단 안내를 띄워 다음에 이런 문제가 조용히 묻히지 않게 한다.
        console.error('[game] renderer setup failed', err)
        if (!cancelled) setRendererError(true)
      }
    }

    void setup()

    return () => {
      cancelled = true
      stopSpinLoop()
      stopBgm()
      renderer?.destroy()
      slotRendererRef.current = null
      setRenderer(null)
    }
  }, [math, gameId, setRenderer])

  useEffect(() => {
    if (lastResult && lastResult.wins.length > 0) haptic('success')
  }, [lastResult])

  // 코인 리스핀 이어 보기: 연출 도중 새로고침(또는 앱을 닫았다 다시 열기)했으면 지난 라운드를 표시 전용으로 다시 보여 준다.
  // 결과·잔액은 서버가 이미 확정했다 — 잔액은 건드리지 않는다. 렌더러 인스턴스마다 한 번만 확인한다.
  // 렌더러가 준비된 순간 다른 연출이 돌고 있으면(유휴가 아니면) 확인 표시를 하지 않고 유휴가 될 때 다시 본다 —
  // 먼저 표시해 버리면 store가 재생을 조용히 거절한 기록을 이 렌더러에서는 다시 시도하지 않는다.
  // 기록 키에 사용자 id가 붙으므로 세션 사용자가 채워진 뒤에 읽는다.
  const replayCheckedRef = useRef<unknown>(null)
  const replayNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sessionUserId = useSessionStore((s) => s.user?.id)
  const [replayNotice, setReplayNotice] = useState(false)
  useEffect(() => {
    if (!rendererInstance || !math?.coinRespin || replayCheckedRef.current === rendererInstance) return
    if (phase !== 'idle' || sessionUserId === undefined) return
    replayCheckedRef.current = rendererInstance
    const record = readRespinReplay(gameId)
    if (record === null) return
    setReplayNotice(true)
    if (replayNoticeTimerRef.current !== null) clearTimeout(replayNoticeTimerRef.current)
    replayNoticeTimerRef.current = setTimeout(() => {
      replayNoticeTimerRef.current = null
      setReplayNotice(false)
    }, 2800)
    void useGameStore.getState().replayRespin(record.response)
  }, [rendererInstance, math, gameId, phase, sessionUserId])
  useEffect(
    () => () => {
      if (replayNoticeTimerRef.current !== null) clearTimeout(replayNoticeTimerRef.current)
    },
    [],
  )

  // 게임을 떠나거나 다른 게임으로 바뀌면 코인 리스핀 표시 상태와 미뤄 둔 소리를 비운다 — 다음 게임의
  // WinStrip이 «판 위 코인 N» 같은 옛 값을 읽지 않게 한다.
  useEffect(
    () => () => {
      useCoinRespinStore.getState().reset()
      resetRespinSfx()
      resetArcadeSfx()
      useTeaHouseStore.getState().reset()
    },
    [gameId],
  )

  // 빅윈 오버레이: 롤업 박자에 맞춰 큰 당첨 소리·틱·승격 스팅·마감음을 낸다(뒤따르는 winTotal 롤업은 작은 당첨 소리만).
  function handleCelebrationRollPhase(
    rollPhase: 'rolling' | 'settled',
    info: { tier: CelebrationTier; rollupMs: number },
  ): void {
    if (info.tier === 'none') return
    playRespinCelebration(rollPhase, info.tier, info.rollupMs)
  }
  useEffect(() => {
    if (winCelebration === null) stopRespinCelebration()
  }, [winCelebration])

  // 주문 카드 완료 — 서버가 준 orderComplete 피처마다 WinStrip에 "주문 완료" 줄을 잠깐씩 차례로 띄운다.
  useEffect(() => {
    if (!lastResult || !math?.orderRound) return
    const done = completedOrders(math, lastResult.features)
    if (done.length === 0) return
    const timers: ReturnType<typeof setTimeout>[] = []
    orderHoldUntilRef.current = Date.now() + done.length * 1000 + 600
    done.forEach((order, i) => {
      timers.push(
        setTimeout(() => {
          lineLabelKeyRef.current += 1
          setLineLabelSource({ kind: 'order', order, key: lineLabelKeyRef.current })
        }, i * 1000),
      )
    })
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 새 응답이 올 때만 다시 돈다.
  }, [lastResult])

  // 디버그 프리셋 요청이 거절됐을 때(DEBUG_DISABLED/DEBUG_NO_MATCH)의 비차단 토스트 — 잠깐 보여주고
  // 스스로 사라진다(사용자가 직접 닫을 필요 없이 스핀을 계속 진행할 수 있어야 한다).
  useEffect(() => {
    if (!debugMessage) return
    const id = setTimeout(() => dismissDebugMessageAction(), 3000)
    return () => clearTimeout(id)
  }, [debugMessage, dismissDebugMessageAction])

  const betLevels = math?.betLevels ?? []
  // 프리스핀 중에는 진입 시 서버가 고정한 베팅액을 보여준다 — 셀렉터로 바꿀 수 없다.
  const currentBet = freeSpins ? freeSpins.totalBet : (betLevels[betIndex] ?? 0)
  // 프리스핀 진입 팝업이 떨어뜨릴 트리거 심볼. 스캐터가 없는 게임이거나 테마가 아직 안 왔으면
  // undefined이고, 팝업은 심볼 없이 그린다(널 오브젝트).
  // 핀 판은 스캐터가 «별 구슬»(math.pegBoard.star)이다 — 릴 스캐터 설정이 없다.
  const scatterSymbolId = math?.scatter?.symbol ?? math?.pegBoard?.star.symbol
  const scatterImageUrl = scatterSymbolId === undefined ? undefined : theme?.symbols[scatterSymbolId]
  // 빅윈 스킨 — 오버레이·프리스핀 종료 팝업이 같은 값을 입는다(렌더러 캔버스 버스트도 같은 함수로 푼다).
  const celebrationSkin = useMemo(
    () => resolveCelebrationSkin(theme?.celebration, theme === null ? {} : { symbols: theme.symbols }),
    [theme],
  )
  useCelebrationPrewarm({ key: theme === null ? null : gameId, idle: phase === 'idle', skin: celebrationSkin, reducedMotion })
  // ways 게임(payModel === 'ways')은 페이라인이 없다 — "라인당 베팅" 대신 "웨이당 베팅"을
  // 보여주고, 나누는 단위도 paylines.length가 아니라 ways.betDivisor(관례상 25)다.
  const isWays = math?.payModel === 'ways'
  // 클러스터 게임은 페이라인도 ways도 없다 — 배당은 총 베팅액의 배수라 "라인당 베팅"을 보여 주지 않는다.
  const isCluster = math?.payModel === 'cluster'
  // 위치 무관 지불(volcano-forge): 총 베팅 기준이라 «라인당 베팅» 표기를 쓰지 않는다.
  const isAnywhere = math?.payModel === 'anywhere'
  const isCascade = math?.cascade !== undefined
  const isOrderRound = math?.orderRound !== undefined
  // 핀 판(구슬 오락실): 릴이 없다. 버튼 «떨어뜨리기», 진행 줄 «구슬 폭포 n/m», 도움말은 판 그림.
  const isPegBoard = math?.pegBoard !== undefined
  const betPerLine = math
    ? isWays
      ? currentBet / (math.ways?.betDivisor ?? 25)
      : math.paylines.length > 0
        ? currentBet / math.paylines.length
        : 0
    : 0
  const isBusy = phase === 'spinning' || phase === 'showingWin' || roundBusy
  // 프리스핀이 끝난 직후에도 세리머니(종료 팝업 + 커튼)가 도는 동안은 셀렉터를 계속 잠가 둔다.
  // 오토스핀이 도는 동안도 잠근다(업계 관행) — 판 사이의 짧은 idle 틈에 베팅이 바뀌면 사용자가
  // 무장할 때 예상한 금액과 실제로 빠져나가는 금액이 어긋난다.
  const betLocked = freeSpins !== null || roundBusy || autoSpin !== null
  // 페이테이블에 1개짜리 배당이 하나라도 있으면(단일 심볼이 1번 릴에 있을 때만 인정) 각주를 보여준다.
  const hasSingleCountPay = math ? Object.values(math.paytable).some((rule) => 1 in rule) : false
  // 스캐터가 있는 팩의 «모든 심볼 대체» 와일드는 스캐터를 대체하지 않는다 — 그 사실까지 적는다.
  const wildAllKey = math?.scatter ? 'wildSubstitutesAllButScatter' : 'wildSubstitutesAll'

  // 베팅이 잠기는 동안(스핀 중/프리스핀 중) 베팅 목록 시트가 열려 있으면 안 된다.
  useEffect(() => {
    if (betLocked) setBetSheetOpen(false)
  }, [betLocked])

  // 더블업 제안은 서버가 expiresAt(만료 시각)이 지나면 알아서 회수한다 — GET /games/:id/state를
  // "읽기만 해도" 그 자리에서 회수되므로, syncGambleExpiry()가 POST 없이 그 상태 조회로 화면을
  // 맞춘다("결과 표시" 없이 조용히 사라진다 — 이미 서버가 회수했으므로 새로 뭘 판정하는 게
  // 아니라 세션/잔액을 동기화하는 것뿐이다).
  useEffect(() => {
    const expiresAt = gambleSession?.expiresAt
    if (!expiresAt) return
    const expiresAtMs = new Date(expiresAt).getTime()
    // setTimeout의 지연은 32비트 부호 있는 정수라 ~24.8일을 넘기면 오버플로해 거의 즉시 발동해
    // 버린다(만료 전인데 회수된 것처럼 보이는 버그) — 남은 시간이 그보다 길면 상한만큼만 자고
    // 다시 재보는 식으로 안전하게 스스로 재예약한다.
    const MAX_DELAY_MS = 2_000_000_000
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let cancelled = false
    const tick = (): void => {
      if (cancelled) return
      const remainingMs = expiresAtMs - Date.now()
      if (remainingMs <= 0) {
        void syncGambleExpiryAction()
        return
      }
      timeoutId = setTimeout(tick, Math.min(remainingMs, MAX_DELAY_MS))
    }
    tick()
    return () => {
      cancelled = true
      if (timeoutId !== null) clearTimeout(timeoutId)
    }
  }, [gambleSession?.roundId, gambleSession?.expiresAt, syncGambleExpiryAction])

  // 만료 시각에 한 번만 «지금»을 갱신해 «더블»을 숨긴다 — 카운트다운 표시를 없앴으니 1초 틱으로
  // 화면 전체를 다시 그릴 이유가 없다. 실제 만료 판정/서버 동기화는 위 effect가 expiresAt으로 한다.
  useEffect(() => {
    if (!gambleSession?.expiresAt) return
    setGambleNowTick(Date.now())
    const wait = new Date(gambleSession.expiresAt).getTime() - Date.now()
    if (wait <= 0) return
    const id = setTimeout(() => setGambleNowTick(Date.now()), Math.min(wait + 50, 2_147_000_000))
    return () => clearTimeout(id)
  }, [gambleSession?.roundId, gambleSession?.expiresAt])

  const gambleExpiresAtMs = gambleSession?.expiresAt ? new Date(gambleSession.expiresAt).getTime() : null
  const gambleRemainingMs = gambleExpiresAtMs !== null ? Math.max(0, gambleExpiresAtMs - gambleNowTick) : null
  // 남은 시간이 0이 되면(로컬 시계 기준) "더블"부터 바로 숨긴다 — 실제 회수 동기화(위 effect)가
  // 끝나길 기다리지 않고 즉시 반응하게 한다. "받기"는 서버가 회수를 마칠 때까지 계속 눌러도 된다.
  const gambleExpired = gambleRemainingMs !== null && gambleRemainingMs <= 0
  // "더블" 버튼에 실제 확률을 보여준다 — math.gamble이 없을 리 없다(showGambleActions가 이미
  // 그 존재를 전제한다), 그래도 방어적으로 50%를 기본값으로 둔다.
  const gambleChancePercent = math?.gamble ? Math.round(math.gamble.chance * 100) : 50
  // 더블업 동전은 게임 그림으로 — 앞면은 와일드, 뒷면은 스캐터, 버튼은 테마 강조색(palette.frame).
  const gambleWildId = math ? [...getWildIds(math)][0] : undefined
  const gambleCoinLook = {
    headsImage: gambleWildId !== undefined ? theme?.symbols[gambleWildId] : undefined,
    tailsImage: math?.scatter ? theme?.symbols[math.scatter.symbol] : undefined,
    accentColor: theme?.palette.frame,
  }

  const title = gameSummary ? (locale === 'ko' && gameSummary.name.ko ? gameSummary.name.ko : gameSummary.name.en) : gameId
  // 헤더 제목 한 줄(T9): 전체 이름 16/15/14px → 짧은 이름 16~12px → 12px 말줄임.
  const titleRef = useRef<HTMLSpanElement | null>(null)
  const headerTitle = useHeaderTitle(titleRef, title, gameSummary?.shortName?.[locale === 'ko' ? 'ko' : 'en'])

  // WinStrip 표시값 — 우선순위: (1) 더블업 세션이 있으면 걸려 있는 금액 + 받기/더블 버튼(사용자가
  // 누르거나 만료될 때까지 고정 — 더 이상 승리 배너에 가려 깜빡이지 않는다, 애초에 배너 자체가
  // 없어졌다), (2) winRollupValue가 0이 아니면(굴러가는 중이거나 다음 스핀 전이라 최종값이 남아
  // 있는 경우) "WIN", (3) 0이고 프리스핀 중이면 누적 총액을 "FREE SPINS TOTAL", (4) 그 외
  // (진짜 유휴)엔 "WIN 0".
  // math.gamble이 없는데(설정이 아예 없는 게임) gambleSession이 있는 건 있을 수 없는 상태지만,
  // 방어적으로 한 번 더 걸어 둔다 — 서버/엔진 쪽 계약이 어긋나도 UI가 조용히 숨는 쪽이 안전하다.
  const showGambleActions = gambleSession !== null && math?.gamble !== undefined
  // 릴이 멈추면(공개) 서버 누적에는 이번 판 당첨이 이미 들어 있다. 그 판의 롤업이 시작되기 전에
  // 누적이 먼저 오르면 결과를 미리 알려 주는 셈이라(검수 F13), 판이 끝날 때까지는 이번 판 몫을 뺀 값을 보인다.
  const unrolledFreeSpinWin =
    freeSpins &&
    lastResult?.isFreeSpin === true &&
    phase !== 'idle' &&
    winRollupValue === 0 &&
    rolledRoundIdRef.current !== lastResult.roundId
      ? lastResult.totalWin
      : 0
  // 코인 리스핀 도중(정산 전)에는 판 위 코인 합계가 리스핀마다 오른다. 정산이 시작되면 «모은 코인»을 0부터 센다.
  const respinOnBoard =
    respinActive && (respinPhase === 'cave' || respinPhase === 'spinning' || respinPhase === 'wrapping')
  const winStripAmount = showGambleActions
    ? gambleSession.pendingWin
    : roundTotal !== null
      ? roundTotal.amount
    : respinOnBoard
      ? respinBoardTotal
      : freeSpins && winRollupValue === 0
        ? Math.max(0, freeSpins.accumulatedWin - unrolledFreeSpinWin)
      : winRollupValue
  // 연쇄 2단계부터는 라벨이 "연쇄 n"이고, 주문 완료 때는 "주문 완료"다. 둘 다 금액이 있을 때만이다.
  const chainStep =
    lineLabelSource?.kind === 'chain'
      ? lineLabelSource.n
      : lineLabelSource?.kind === 'line' && lineLabelSource.cascade !== undefined && lineLabelSource.cascade >= 1
        ? lineLabelSource.cascade + 1
        : null
  // 코인 리스핀 정산 중에는 «모은 코인»이다(동굴에서 나오면 평소의 «당첨»으로 돌아간다).
  const respinCollecting = respinPhase === 'collecting' || (respinPhase === 'done' && respinActive)
  // 룰렛이 클립 단계로 들어가면 WinStrip은 «룰렛 합계»가 된다(그 전까지는 기본 지급을 보여 준다).
  const rouletteStripActive = roulette !== null && roulette.stage !== 'pre'
  const boardStripSettled = lineLabelSource?.kind === 'board'
  const winStripLabel = rouletteStripActive
    ? t('stageRouletteTotal')
    : boardStripSettled
    ? t('boardRoundTotal')
    : roundTotal !== null
    ? t(roundTotalLabelKey(roundTotal))
    : showGambleActions
    ? t('gamblePendingWinLabel')
    : respinOnBoard
      ? t('coinRespinOnBoardLabel')
      : respinCollecting
      ? t('coinRespinCollected')
      : lineLabelSource?.kind === 'order'
      ? t('orderDoneLabel')
      : chainStep !== null && winRollupValue > 0
        ? t('chainLabel', { n: chainStep })
        : freeSpins && winRollupValue === 0
          ? t(isPegBoard ? 'marbleFallsTotalLabel' : math?.cardDeal ? 'teahouseFreeDealTotal' : isOrderRound ? 'orderRoundTotalLabel' : 'freeSpinsTotalLabel')
          : winBandInfo?.band === 'under'
            ? t('winBandUnder')
            : winBandInfo?.band === 'good' && winBandInfo.x !== ''
              ? t('winBandGood', { x: winBandInfo.x })
              : winBandInfo?.band === 'great' && winBandInfo.x !== ''
                ? t('winBandGreat', { x: winBandInfo.x })
                : winStripAmount === 0 &&
                    (phase === 'spinning' ||
                      (phase !== 'showingWin' &&
                        (rolledRoundIdRef.current === null || rolledRoundIdRef.current !== lastResult?.roundId)))
                  ?' ' // 꽝·대기 중에는 «당첨» 글자를 띄우지 않는다(줄 높이만 유지).
                  : t('winStripLabel')

  // WinStrip 아래 프리스핀 진행 상황("프리스핀 5/8 ×2") — 릴 위에 그리던 명판을 대신한다.
  // 렌더러 이벤트가 아니라 store의 freeSpins 상태(left/total/multiplier)를 쓰되, 커튼 전환이
  // 도는 동안은 displayedFreeSpins(전환이 끝나야 갱신되는 스냅샷)를 대신 쓴다 — 릴은 아직 커튼에
  // 가려 있는데 카운터만 먼저 갈아 끼워지면 어색하다. 배수는 1보다 클 때만 붙인다(×1은 정보가
  // 없고 시야만 어지럽힌다 — 릴 위 명판이 지키던 규칙을 그대로 옮겼다).
  // 라운드가 끝났는데(서버 freeSpins는 null) 종료 팝업·복귀 커튼이 도는 동안 마지막 판 전 값 «1/8»이
  // 남으면 낡은 정보다(검수 R5). 커튼이 걷힐 때까지 줄은 남기되 남은 횟수는 0으로 맞춘다.
  const counterState =
    displayedFreeSpins && freeSpins === null ? { ...displayedFreeSpins, left: 0 } : displayedFreeSpins
  const freeSpinsCounter = roundTotal !== null
    ? null
    : counterState
    ? isPegBoard
      ? t('marbleFallsCounter', { left: counterState.left, total: counterState.total })
      : math?.cardDeal
      ? t('teahouseFreeDealCounter', {
          n: freeDealNumber(counterState.left, counterState.total, phase === 'spinning'),
          total: counterState.total,
        })
      : isOrderRound
      ? t('orderRoundCounter', { left: counterState.left, total: counterState.total })
      : counterState.multiplier > 1
      ? t('freeSpinsCounterWithMultiplier', {
          left: counterState.left,
          total: counterState.total,
          multiplier: counterState.multiplier,
        })
      : t('freeSpinsCounter', { left: counterState.left, total: counterState.total })
    : null

  // 당첨 패널의 «빈 시간» 진행 한 줄(받을 미션 > 진행률 최고 미션 > 다음 레벨까지). 라인 문구·당첨 금액·
  // 더블업·프리스핀·룰렛·리스핀이 하나도 없는 idle 때만 보인다. WinStrip은 같은 line-label 모양으로 그린다.
  const progressLine =
    lineLabelSource === null &&
    phase === 'idle' &&
    !roundBusy &&
    winStripAmount === 0 &&
    !showGambleActions &&
    freeSpins === null &&
    roulette === null &&
    !respinActive
      ? pickProgressLine({ missions: hubMissions?.missions, gameId, levelInfo: hubLevelInfo })
      : null
  // 카드 판은 «스핀» 말을 쓰지 않는다 — 전체 스핀 미션만 «N번 카드 받기»로 바꿔 적는다(서버 미션 정의는 그대로).
  const progressLineText = progressLine
    ? math?.cardDeal && progressLine.kind === 'mission' && progressLine.mission.id === 'spin_50'
      ? t('progressLineMission', {
          name: t('teahouseMissionSpinName', { n: progressLine.mission.target }),
          progress: Math.min(progressLine.mission.progress, progressLine.mission.target).toLocaleString('en-US'),
          target: progressLine.mission.target.toLocaleString('en-US'),
        })
      : formatProgressLine(progressLine, locale)
    : null
  const progressLineLabel: WinStripLineLabel | null = progressLineText
    ? { key: progressLineText.length, text: progressLineText }
    : null

  /** 카드 판 당첨 줄 한 줄: «세로 3줄 · 풀하우스 (조커 = ♠K) · +500», 프리 딜이면 배당 × 딜 배수를 끼운다. */
  function handLineText(source: Extract<LineLabelSource, { kind: 'hand' }>): string {
    const deal = lastResult ? cardDealOf(lastResult.features) : undefined
    const joker = deal?.jokerAs[source.cardLine] ?? null
    const parts = [
      ...(source.cardLine >= 0 ? [cardLineLabel(t, source.cardLine)] : []),
      joker ? `${handLabel(t, source.hand)} ${t('teahouseJokerAs', { card: cardLabel(t, joker) })}` : handLabel(t, source.hand),
    ]
    const pays = math?.cardDeal?.pays as Record<string, number> | undefined
    const pay = pays?.[source.hand]
    if (deal !== undefined && deal.multiplier > 1 && pay !== undefined) {
      parts.push(t('teahouseDealTimes', { pay: formatPay(pay), m: deal.multiplier }))
    }
    parts.push(`+${source.win.toLocaleString('en-US')}`)
    return parts.join(' · ')
  }

  // WinStrip 아래 라인 문구 — 항상 최신 t()/locale/math로 지금 계산한다(handleRendererEvent는
  // 원천 데이터만 담아 두고, 문구 자체는 여기서 만든다 — 렌더러 생성 시점에 캡처된 콜백 안에서
  // 만들면 그 뒤 로케일을 바꿔도 옛 언어로 굳어버린다). 더블업 받기/더블 버튼이 떠 있는 동안에도
  // 계속 보여준다 — 사용자가 "루핑 돌 때마다 어떤 심볼이 얼마 당첨됐는지" 반복 표기를 요청했고,
  // WinStrip은 이 문구와 버튼 줄을 서로 다른 고정 높이 줄에 나눠 그려 자리를 다투지 않는다.
  //
  // 지급 종류별 문구 형태(winLineLabel은 이름만 주므로 count/ways/금액은 여기서 합성한다):
  //   라인/그룹 승리: "위스키 ×3 · 20"        (이름, ×맞은개수, · 금액)
  //   ways 승리:     "판다 ×5 · 4 ways · 348" (이름, ×맞은개수, · N ways, · 금액)
  // 예전엔 winLineLabel이 스스로 "심볼 × N ways"를 만들고 여기서 다시 ×count를 이어 붙여
  // "판다 × 4 ways ×5"처럼 이중으로 겹쳐 보였다 — 이제 이름/count/ways/금액을 한 곳에서만 합성한다.
  const lineLabel: WinStripLineLabel | null = lineLabelSource && !rouletteStripActive
    ? {
        key: lineLabelSource.key,
        text:
          lineLabelSource.kind === 'cycle'
            ? t('winStripCycleTotal', { amount: lineLabelSource.totalWin.toLocaleString('en-US') })
            : lineLabelSource.kind === 'forgeSettle'
              ? `${lineLabelSource.base.toLocaleString('en-US')} × ${lineLabelSource.multiplier.toLocaleString('en-US')} = ${lineLabelSource.boosted.toLocaleString('en-US')}`
            : lineLabelSource.kind === 'gardenGrow'
              ? t('gardenWinGrow', { size: lineLabelSource.size })
            : lineLabelSource.kind === 'gardenSun'
              ? t('gardenWinSun')
            : lineLabelSource.kind === 'chain'
              ? [
                  t('chainLabel', { n: lineLabelSource.n }),
                  ...(lineLabelSource.symbol !== undefined && math
                    ? [`${symbolLabel(math, lineLabelSource.symbol, locale)} ×${lineLabelSource.count ?? 0}`]
                    : [`×${lineLabelSource.multiplier}`]),
                  lineLabelSource.stepWin.toLocaleString('en-US'),
                ].join(' · ')
              : lineLabelSource.kind === 'frost'
                ? t('auroraIceBonusLine', { amount: lineLabelSource.bonus.toLocaleString('en-US') })
              : lineLabelSource.kind === 'hand'
                ? handLineText(lineLabelSource)
              : lineLabelSource.kind === 'toy'
                ? [
                    `${math ? symbolLabel(math, lineLabelSource.symbol, locale) : lineLabelSource.symbol} ${t('toyBoxHelpColumns', { n: lineLabelSource.count })}`,
                    t('toyBoxWays', { n: lineLabelSource.ways }),
                    `×${lineLabelSource.multiplier}`,
                    lineLabelSource.win.toLocaleString('en-US'),
                  ].join(' · ')
              : lineLabelSource.kind === 'toyKeys'
                ? t('toyBoxKeysLine', { n: lineLabelSource.n })
              : lineLabelSource.kind === 'roulette'
                ? t('stageRouletteWinAdd', { amount: lineLabelSource.total.toLocaleString('en-US') })
              : lineLabelSource.kind === 'board'
                ? t('boardWinAdd', { amount: lineLabelSource.total.toLocaleString('en-US') })
              : lineLabelSource.kind === 'order'
                ? `${orderCardText(lineLabelSource.order, math, locale, t, true)} · +${lineLabelSource.order.prize.toLocaleString('en-US')}`
                : math
                  ? [
                      `${winLineLabel(math, lineLabelSource, locale)} ×${lineLabelSource.count}`,
                      ...(lineLabelSource.ways ? [waysText(math, locale, lineLabelSource.ways)] : []),
                      ...(lineLabelSource.ladder !== undefined ? [`×${lineLabelSource.ladder}`] : []),
                      ...(lineLabelSource.seed !== undefined ? [t('gardenWinSeed', { n: lineLabelSource.seed })] : []),
                      lineLabelSource.win.toLocaleString('en-US'),
                    ].join(' · ')
                  : '',
        // 'text'는 항상 완전한 폴백 문구로 채워 둔다(위) — 아이콘은 그 위에 얹는 표시 방식일
        // 뿐이다(사용자 요청: 심볼 이름 대신 이미지). 아이콘은 이번 판 그리드(lastResult.grid)를
        // 좌표로 짚어 «칸에 실제로 있던 것»을 보여준다 — 와일드는 와일드로, 섞인 BAR는 그
        // BAR들로. 짚을 수 없거나 이미지가 없으면 buildWinLineIcons가 undefined를 돌려주고
        // WinStrip이 자동으로 text로 폴백한다.
        ...(lineLabelSource.kind === 'hand'
          ? {
              fitFontPx: fitLineFontPx(handLineText(lineLabelSource)),
              ...(lineLabelSource.cardLine >= 0 ? { glyph: <LineGlyph line={lineLabelSource.cardLine} size={15} /> } : {}),
            }
          : {}),
        icons:
          lineLabelSource.kind === 'line' && math
            ? buildWinLineIcons(math, theme, locale, lineLabelSource, lastResult?.grid)
            : lineLabelSource.kind === 'order'
              ? buildOrderIcons(theme, lineLabelSource.order, orderCardText(lineLabelSource.order, math, locale, t, true))
              : lineLabelSource.kind === 'chain' && lineLabelSource.symbol !== undefined && math
                ? buildChainIcons(math, theme, locale, lineLabelSource, t('chainLabel', { n: lineLabelSource.n }))
                : lineLabelSource.kind === 'toy' && theme?.symbols[lineLabelSource.symbol] && math
                  ? {
                      srcs: [theme.symbols[lineLabelSource.symbol] as string],
                      ariaLabel: `${symbolLabel(math, lineLabelSource.symbol, locale)} ×${lineLabelSource.count}`,
                      suffix: [
                        t('toyBoxHelpColumns', { n: lineLabelSource.count }),
                        t('toyBoxWays', { n: lineLabelSource.ways }),
                        `×${lineLabelSource.multiplier}`,
                        lineLabelSource.win.toLocaleString('en-US'),
                      ].join(' · '),
                    }
                  : undefined,
      }
    : progressLineLabel
  // 라운드 합계가 켜져 있으면 아래 줄도 같은 총액을 말한다(«프리스핀 8회 · 베팅의 15.8배»).
  const stripLineLabel: WinStripLineLabel | null =
    roundTotal !== null ? { key: 900001, text: roundTotalLineOf(roundTotal, t) } : lineLabel

  // 카드 판 프리 딜 라운드 결과(종료 팝업 안). 서버 요약(`freeSpinsSummary.deal`) + 베팅 대비 배수.
  const dealSummary: DealSummaryData | undefined =
    math?.cardDeal !== undefined && lastResult?.freeSpinsSummary?.deal !== undefined && roundPopup?.kind === 'freeSpinsExit'
      ? {
          bestHand: lastResult.freeSpinsSummary.deal.bestHand,
          bestDeal: lastResult.freeSpinsSummary.deal.bestDeal,
          bestDealIndex: lastResult.freeSpinsSummary.deal.bestDealIndex,
          bestDealMultiplier: dealMultiplierAt(math.cardDeal, lastResult.freeSpinsSummary.deal.bestDealIndex),
          paidLines: lastResult.freeSpinsSummary.deal.paidLines,
          totalBet: lastResult.totalBet,
          ...(lastResult.totalBet > 0 ? { multipleOfBet: roundPopup.totalWin / lastResult.totalBet } : {}),
        }
      : undefined

  // 얼려 두기 프리스핀 라운드 결과(종료 팝업 안). 서버가 라운드 끝 판에 실어 준 요약 + 베팅 대비 배수.
  const frostSummary: FrostSummaryData | undefined =
    math?.frostRespin !== undefined && lastResult?.freeSpinsSummary?.frost !== undefined && roundPopup?.kind === 'freeSpinsExit'
      ? {
          bestCount: lastResult.freeSpinsSummary.frost.bestCount,
          auroraLevel: lastResult.freeSpinsSummary.frost.auroraLevel,
          bonusTotal: lastResult.freeSpinsSummary.frost.bonusTotal,
          ladder: math.frostRespin.aurora.ladder,
          ...(lastResult.totalBet > 0 ? { multipleOfBet: roundPopup.totalWin / lastResult.totalBet } : {}),
        }
      : undefined

  const marbleSummary =
    isPegBoard && lastResult?.freeSpinsSummary?.marble !== undefined && roundPopup?.kind === 'freeSpinsExit'
      ? { ...lastResult.freeSpinsSummary.marble, ...(lastResult.totalBet > 0 ? { totalBet: lastResult.totalBet } : {}) }
      : undefined

  // 배수 유지 프리스핀 라운드 결과(종료 팝업 안). 서버가 라운드 끝 판에 실어 준 요약 그대로.
  const toyBoxSummary: ToyBoxSummaryData | undefined =
    math?.turnBox !== undefined && lastResult?.freeSpinsSummary?.turnBox !== undefined && roundPopup?.kind === 'freeSpinsExit'
      ? {
          ...lastResult.freeSpinsSummary.turnBox,
          totalWin: roundPopup.totalWin,
          totalBet: lastResult.totalBet,
        }
      : undefined

  const handleSpin = (): void => {
    if (isBusy || !math) return
    haptic('medium')
    void spinAction()
  }

  /** 오토스핀이 돌고 있는 동안 메인 버튼은 "중지 (남은 수)"로 바뀐다. */
  const autoSpinning = autoSpin !== null

  // 피처 구매 — 대표 보너스가 있는 팩만 버튼을 띄운다. 비용은 지금 베팅 기준이고 막힌 이유는 하나만 보여 준다.
  const featureBuyConfig = math?.featureBuy
  const featureBuyPrice = featureBuyConfig ? featureBuyCost(featureBuyConfig.price, currentBet) : 0
  const featureBuyBlock = featureBuyConfig
    ? featureBuyBlockReason({
        autoSpinning,
        inRound: freeSpins !== null,
        busy: isBusy || roulette !== null || curtainUp,
        gambleOpen: gambleSession !== null,
        balance: wallet?.coins ?? 0,
        cost: featureBuyPrice,
      })
    : null

  /** 오토스핀 시트의 [오토스핀 시작] — 고른 값을 기억하고 시트를 닫은 뒤 무장한다(첫 판은 store가 건다). */
  const handleAutoSpinStart = (): void => {
    writeAutoSpinPrefs(autoPrefs)
    setAutoSpinSheetOpen(false)
    haptic('medium')
    playUiSound('toggle')
    startAutoSpinAction(autoPrefs.count, { lossLimit: autoPrefs.lossLimit, stopOnBigWin: autoPrefs.stopOnBigWin })
  }

  /**
   * 오토스핀 중지 — 지금 돌고 있는 판은 그대로 끝나고 다음 판만 취소된다(store.stopAutoSpin).
   * 릴 건너뛰기(requestSkip)로 대신 해석하지 않는다: 오토스핀 중 메인 버튼은 오직 "중지"다.
   */
  const handleStopAutoSpin = (): void => {
    stopAutoSpinAction()
    playUiSound('toggle')
    haptic('light')
  }

  /**
   * SPIN(/STOP) 버튼 클릭 — phase별로 다른 일을 한다:
   * - 'spinning': STOP으로 바뀐 상태다 — 릴 회전만 건너뛴다(requestSkip). 프리젠테이션은 아직
   *   시작도 안 했으니 건드릴 게 없다.
   * - 'showingWin': 버튼은 여전히 SPIN(또는 FREE SPIN)으로 보인다 — 승리 연출을 접고 곧장 다음
   *   스핀으로 넘어간다(handleSkipWinsAndAdvance).
   * - 그 외('idle' 등): 평소처럼 새 스핀을 시작한다.
   */
  const handleSpinButtonClick = (): void => {
    // 오토스핀 중이면 이 버튼은 "중지" 하나만 한다 — 커튼이 떠 있어도 눌러서 멈출 수 있어야 하므로
    // (새 스핀을 거는 게 아니라 예약을 거두는 것뿐이다) 아래 커튼 가드보다 먼저 처리한다.
    if (autoSpinning) {
      handleStopAutoSpin()
      return
    }
    // 세리머니(팝업 → 커튼)가 도는 동안은 스핀/스킵 모두 무시한다 — phase가 이미 idle로
    // 돌아와 있어도 커튼이 다 걷히기 전까진 막는다(릴은 그때까지 완전히 멈춰 있어야 한다).
    // 예외: 코인 리스핀의 진입 클립은 스핀 도중에 화면을 덮는다. 그때 누른 STOP은 버리지 않고 걸어 둔다 — 클립이 걷힌 뒤 압축 재생된다.
    if (roundBusy) {
      if (curtainDuringSpin) {
        skipSpin()
        haptic('light')
      }
      return
    }
    if (phase === 'spinning') {
      skipSpin()
      haptic('light')
      return
    }
    if (phase === 'showingWin') {
      handleSkipWinsAndAdvance()
      haptic('light')
      return
    }
    handleSpin()
  }

  // 스페이스바 단축키(데스크탑 편의) — SPIN/STOP 버튼과 정확히 같은 phase별 동작을 따른다:
  // 'spinning'이면 릴 스킵만, 'showingWin'이면 연출 스킵 + 즉시 다음 스핀, 'idle'이고 시트/모달이
  // 없고 프리스핀 자동 진행 중이 아니면 스핀을 시작한다. 다 페이지 스크롤을 막고, 키를 누르고
  // 있어도(오토리핏) keyup 전까지 한 번만 반응한다. 텍스트 입력/모달에 포커스가 가 있으면 아예
  // 가로채지 않는다.
  //
  // "누르고 있으면 터보"는 여기가 아니라 위의 별도 effect(spaceTurbo)가 맡는다 — 이 effect는
  // "무엇을 할 것인가"(스핀/스킵/중지)를, 저쪽은 "얼마나 빠르게"를 정한다. 계속 누르고 있는
  // 동안 시작되는 스핀(프리스핀 자동진행 등)이 그 속도로 돈다.
  useEffect(() => {
    const isModalOpen =
      betSheetOpen || helpSheetOpen || autoSpinSheetOpen || errorCode === 'INSUFFICIENT_FUNDS' || gambleModalOpen

    function handleKeyDown(event: KeyboardEvent): void {
      if (!isSpaceKey(event)) return
      if (isEditableTarget(event.target)) return
      if (isActivatableTarget(event.target)) return
      if (spaceHeldRef.current) return // 오토리핏 — keyup에서 풀릴 때까지 무시한다.
      // 말판 화면이 떠 있으면 스페이스는 말판이 쓴다(던지기·넘기기·받기) — 오토스핀 중지로 새면 안 된다.
      if (board.active) return

      // 오토스핀 중이면 스페이스도 메인 버튼과 똑같이 "중지"다 — 그렇지 않으면 판 사이의 짧은
      // idle 틈에 스페이스가 여분의 스핀을 하나 더 끼워 넣는다.
      if (autoSpinning) {
        spaceHeldRef.current = true
        event.preventDefault()
        handleStopAutoSpin()
        return
      }

      // 세리머니가 도는 동안은 스페이스도 무시한다(스핀 버튼과 동일 규칙 — 스핀 도중의 클립에서는 STOP을 걸어 둔다).
      if (roundBusy) {
        if (curtainDuringSpin) {
          spaceHeldRef.current = true
          event.preventDefault()
          skipSpin()
        }
        return
      }

      if (phase === 'spinning') {
        spaceHeldRef.current = true
        event.preventDefault()
        skipSpin()
        haptic('light')
        return
      }

      if (phase === 'showingWin') {
        spaceHeldRef.current = true
        event.preventDefault()
        handleSkipWinsAndAdvance()
        haptic('light')
        return
      }

      if (phase === 'idle' && !isModalOpen && !freeSpins) {
        spaceHeldRef.current = true
        event.preventDefault()
        handleSpin()
      }
    }

    function handleKeyUp(event: KeyboardEvent): void {
      if (!isSpaceKey(event)) return
      spaceHeldRef.current = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
    // handleSpin/handleSkipWinsAndAdvance는 매 렌더마다 새로 만들어지는 클로저라 deps에 넣어도
    // 사실상 매번 재구독되지만, 명시해 두는 편이 "이 값들이 바뀌면 다시 걸어야 한다"는 의도를
    // 정확히 드러낸다.
  }, [
    phase,
    betSheetOpen,
    helpSheetOpen,
    autoSpinSheetOpen,
    errorCode,
    freeSpins,
    gambleModalOpen,
    roundBusy,
    curtainDuringSpin,
    board.active,
    autoSpinning,
    handleSpin,
    handleSkipWinsAndAdvance,
    handleStopAutoSpin,
  ])

  const handleBetDec = (): void => {
    if (betLevels.length === 0) return
    if (errorCode === 'BET_LOCKED') dismissError()
    playUiSound('down')
    setBet((betIndex - 1 + betLevels.length) % betLevels.length)
  }

  const handleBetInc = (): void => {
    if (betLevels.length === 0) return
    if (errorCode === 'BET_LOCKED') dismissError()
    playUiSound('up')
    setBet((betIndex + 1) % betLevels.length)
  }

  const handleBetPick = (index: number): void => {
    if (errorCode === 'BET_LOCKED') dismissError()
    playUiSound('tap')
    setBet(index)
    setBetSheetOpen(false)
  }

  const handleRescueClaim = async (): Promise<void> => {
    const result = await claimRescue()
    if (result) dismissError()
  }

  /** 게임 제목 5탭(빠르게) — 숨은 제스처로 디버그 패널을 켠다(디버그 패널 참고). 껐다 켜는 UI는 없다. */
  const handleTitleTap = (): void => {
    const { complete, remaining } = evaluateTapGesture([...titleTapsRef.current, Date.now()])
    if (complete) {
      titleTapsRef.current = []
      writeStoredDebugFlag(true)
      setDebugEnabled(true)
      return
    }
    titleTapsRef.current = remaining
  }

  /** 디버그 패널의 "연출 다시 재생" — 마지막 결과로 승리 연출만 다시 튼다(라인 문구도 다시 순환). */
  const handleReplayWins = (): void => {
    if (!rendererInstance || !lastResult) return
    const shown = winsForDisplay(lastResult, freeSpinMultiplierOf(lastResult))
    void rendererInstance.showWins(shown.wins, {
      totalBet: lastResult.totalBet,
      features: shown.features,
      ...(hasCascadeSteps(lastResult) || hasGardenSteps(lastResult) ? { mode: 'cascade' as const } : {}),
    })
  }

  const openGambleModal = (): void => {
    if (gambleResultTimeoutRef.current !== null) {
      clearTimeout(gambleResultTimeoutRef.current)
      gambleResultTimeoutRef.current = null
    }
    setGambleFlip({ flipping: false, side: null, outcome: null })
    setGambleLockedPick(null)
    setGambleModalOpen(true)
  }

  const closeGambleModal = (): void => {
    if (gambleResultTimeoutRef.current !== null) {
      clearTimeout(gambleResultTimeoutRef.current)
      gambleResultTimeoutRef.current = null
    }
    setGambleModalOpen(false)
    setGambleFlip({ flipping: false, side: null, outcome: null })
    setGambleLockedPick(null)
  }

  const handleGambleCollect = (): void => {
    // 성공하면 WinStrip이 다음 스핀 전까지 보여줄 최종 금액을 지금 아는 pendingWin으로 맞춘다 —
    // 안 그러면 더블업을 시작하기 전의(더블업과 무관한) 오래된 당첨액이 그대로 남아있는 것처럼 보인다.
    const pendingAtCollect = gambleSession?.pendingWin ?? 0
    setGambleCollecting(true)
    void collectGambleAction()
      .then(() => setWinRollupValue(pendingAtCollect))
      .catch((err: unknown) => {
        // store가 이미 NOT_GAMBLEABLE(서버엔 세션이 없었음)은 로컬 세션 정리 + 잔액 새로고침까지
        // 끝내둔다 — 여기선 예외가 처리되지 않은 채 남지 않게만 한다.
        console.error('[game] collect failed', err)
      })
      .finally(() => setGambleCollecting(false))
  }

  /**
   * 서버 응답만 신뢰한다 — pick이 맞았는지는 절대 스스로 계산하지 않는다.
   * outcome은 항상 response.outcome을 그대로 따른다('win'|'lose'|'collected'). 'collected'는
   * 판정 없이 이미 회수됐거나(예: 막 만료됐는데 픽이 들어온 경쟁 상황) 이겼지만 상한(단계/금액)에
   * 닿아 즉시 회수된 경우다 — 두 경우 다 코인을 뒤집힌 것처럼 보여주면 안 되므로, side는
   * response.side가 실제로 있을 때만 쓰고 pick으로 대체하지 않는다.
   */
  const handleGamblePick = async (pick: GambleSide): Promise<void> => {
    setGambleFlip({ flipping: true, side: null, outcome: null })
    haptic('medium')
    playGambleToss()
    try {
      const response = await gambleAction(pick)
      if (!response) return

      // 성공했으니(응답을 받았으니) 더 이상 잠글 이유가 없다 — 다음 픽은 새 키로 자유롭게 고른다.
      setGambleLockedPick(null)

      const outcome: 'win' | 'lose' | 'collected' =
        response.outcome === 'collected' || response.autoCollected
          ? 'collected'
          : response.outcome === 'win'
            ? 'win'
            : 'lose'
      const side = outcome === 'collected' ? null : (response.side ?? null)
      setGambleFlip({ flipping: false, side, outcome })
      haptic(outcome === 'win' ? 'success' : 'light')
      if (outcome === 'win') playGambleWin()
      else if (outcome === 'lose') playGambleLose()

      // 더블업 세션이 끝났으면(졌거나, 이겼지만 상한에 닿아 즉시 회수됐거나, 판정 없이 회수됐으면)
      // WinStrip이 다음 스핀 전까지 보여줄 금액을 이 결과로 맞춘다 — response.pendingWin은
      // 졌을 땐 이미 0이고, 회수된 경우엔 지갑에 들어간 금액 그대로다. 세션이 계속되면(이겨서
      // 다음 단계로 넘어가면) gambleSession.pendingWin이 표시를 대신 맡으므로 손대지 않는다.
      if (outcome !== 'win' || response.stepsLeft === 0) {
        // 진행 중인 승리 롤업(rAF)이 뒤늦게 틱하면 이 최종값을 옛 당첨액으로 덮어쓴다 — 먼저 멈춘다.
        if (winRafRef.current !== null) {
          cancelAnimationFrame(winRafRef.current)
          winRafRef.current = null
        }
        setWinRollupValue(response.pendingWin)
      }

      if (gambleResultTimeoutRef.current !== null) clearTimeout(gambleResultTimeoutRef.current)
      gambleResultTimeoutRef.current = setTimeout(() => {
        gambleResultTimeoutRef.current = null
        setGambleModalOpen(false)
        setGambleFlip({ flipping: false, side: null, outcome: null })
        // 코인 연출이 다 끝난 뒤에 닫는다 — 착지 1.4s + 금액 롤업 0.6s + 버튼 팝인이 그 안에 들어간다.
        // 이 값을 줄이면 모달이 연출 도중에 언마운트되어 결과를 못 보고 사라진다(GambleModal 참고).
      }, GAMBLE_RESULT_HOLD_MS)
    } catch (err) {
      console.error('[game] gamble pick failed', err)
      setGambleFlip({ flipping: false, side: null, outcome: null })
      // idempotencyKey가 남아 있으면(store가 재시도 가능한 실패로 판단해 키를 그대로 들고 있음)
      // 서버가 다음 요청을 "같은 시도의 재전송"으로 보므로, 재시도는 반드시 같은 픽이어야 한다 —
      // 다른 면을 고르면 서버가 원래 픽 기준으로 이미 저장된 판정을 그대로 돌려줄 수 있다.
      setGambleLockedPick(useGameStore.getState().gambleIdempotencyKey !== null ? pick : null)
    }
  }

  const handleRevealSeed = async (): Promise<void> => {
    if (!lastResult || !token || !math) return
    setVerifyState('checking')
    setVerifyResult(null)
    try {
      const seedInfo = await getRoundSeed(token, lastResult.roundId)
      const hashMatch = (await sha256Hex(seedInfo.seed)) === lastResult.seedHash

      // 서버가 공개한 seedInput으로 스핀을 그대로 재생해 릴 정지 위치까지 검증한다 — 재생 결과가
      // 서버가 공개한 stops와 같아야 하고(계산이 재현 가능함), 그 공개된 stops도 이미 화면에서
      // 본 결과(lastResult.stops)와 같아야 한다(서버가 다른 라운드의 증명을 준 게 아님).
      const rng = createSeededRng(seedInfo.seedInput)
      // 서버는 상태 없는 라운드에 `stateBefore: null`을 준다. 엔진은 `undefined`만 «상태 없음»으로 읽는다 —
      // null을 그대로 넘기면 기본 스핀을 프리스핀으로 착각해 터지고, 말판도 열리지 않아 금액이 어긋난다.
      const stateBefore = seedInfo.stateBefore ?? undefined
      const replay = replaySpin(math, { totalBet: lastResult.totalBet }, rng, stateBefore)
      const stopsMatch = math.cardDeal
        ? cardDealMatches(replay, lastResult)
        : stopsEqual(replay.stops, seedInfo.stops) && stopsEqual(seedInfo.stops, lastResult.stops)
      // 프리스핀·주문 라운드의 스핀은 시작 상태(배수·카드)가 있어야 같은 금액이 나온다. 서버가 `stateBefore`를
      // 주지 않는 라운드는 비교하지 않는다.
      const winMatch =
        lastResult.isFreeSpin && stateBefore === undefined ? null : replay.totalWin === lastResult.totalWin
      // 코인 리스핀 라운드: 합계가 같아도 도중 경로가 다를 수 있다 — 종료 판·리스핀 수·지급까지 비교한다.
      const respinMatch = lastResult.features.some((feature) => feature.type === 'coinRespin')
        ? respinFeaturesMatch(replay.features, lastResult.features)
        : null

      setVerifyResult({ hashMatch, stopsMatch, winMatch, respinMatch })
      setVerifyState('done')
    } catch (err) {
      console.error('[game] provably fair verification failed', err)
      setVerifyState('error')
    }
  }

  if (phase === 'error' && errorCode !== 'INSUFFICIENT_FUNDS') {
    return (
      <div className="hub-game-screen hub-game-screen--error">
        <button
          type="button"
          className="hub-game-screen__back hub-game-screen__back--standalone"
          onClick={navigateToLobby}
          aria-label={t('back')}
        >
          ←
        </button>
        <p className="hub-game-screen__error-message">{error ?? t('gameLoadError')}</p>
        <button type="button" className="hub-game-screen__retry" onClick={() => void load(gameId)}>
          {t('errorRetry')}
        </button>
      </div>
    )
  }

  return (
    <div className="hub-game-screen">
      <div className="hub-game-screen__topbar">
        <button
          type="button"
          className="hub-game-screen__back"
          onClick={navigateToLobby}
          aria-label={t('back')}
        >
          ←
        </button>
        {/* onClick은 숨은 디버그 제스처(5번 빠르게 탭)다 — 평소 사용자에게는 아무 표시도 안 하고,
            시각적으로도 버튼처럼 보이지 않게 그대로 둔다(디버그 패널 참고). */}
        <span
          ref={titleRef}
          className="hub-game-screen__title"
          style={{ fontSize: `${headerTitle.fontPx}px`, ...(headerTitle.ellipsis ? { textOverflow: 'ellipsis' } : {}) }}
          onClick={handleTitleTap}
        >
          {headerTitle.text}
        </span>
        <span className="hub-game-screen__jackpot-pill" aria-label={t('jackpot')}>
          <span aria-hidden="true">🎰</span>
          <Odometer value={jackpotPool} />
        </span>
        <button
          type="button"
          className="hub-game-screen__icon-btn"
          onClick={() => {
            playUiSound('open')
            setHelpSheetOpen(true)
          }}
          disabled={!math || roulette !== null}
          aria-label={t('help')}
        >
          ?
        </button>
        {sessionUser && (
          <button
            type="button"
            className="hub-game-screen__icon-btn hub-game-screen__icon-btn--settings"
            onClick={() => {
              playUiSound('open')
              setSettingsOpen(true)
            }}
            aria-label={t('settings')}
          >
            <span aria-hidden="true">⚙</span>
          </button>
        )}
        <span className="hub-game-screen__wallet-pill" aria-label={t('coins')}>
          <span aria-hidden="true">🪙</span>
          <Odometer value={wallet?.coins ?? 0} />
        </span>
      </div>

      {math?.coinRespin && (
        <CoinRespinLayer math={math} bet={currentBet} props={theme?.props} locale={locale} />
      )}

      {math?.growBoard && (
        <GardenHud math={math} view={gardenView} symbols={theme?.symbols} hideGoal={freeSpins !== null} />
      )}

      {math?.frostRespin && (
        <FrostLayer
          math={math}
          symbols={theme?.symbols}
          locale={locale}
          inFreeSpins={displayedFreeSpins !== null}
          carryLevel={(freeSpins ?? displayedFreeSpins)?.carry?.frost?.level ?? 0}
        />
      )}

      {isCascade && math?.cascade && !forge.enabled && !math.turnBox && (
        <div className="hub-game-screen__cascade-hud">
          <LadderMeter ladder={math.cascade.multiplierLadder} activeIndex={ladderIndex} />
          {math.orderRound && (
            <OrderBoard
              ref={orderBoardRef}
              cards={orderRound?.cards ?? null}
              slots={math.orderRound.slots}
              visible={displayedFreeSpins !== null}
              math={math}
              locale={locale}
              symbols={theme?.symbols}
              reducedMotion={reducedMotion}
              onTick={playOrderTick}
              onComplete={playOrderComplete}
              onDeal={playOrderDeal}
            />
          )}
        </div>
      )}

      <div
        className="hub-game-screen__stage"
        data-phase={phase}
        onClick={handleStageTap}
      >
        <div ref={containerRef} className="hub-game-screen__canvas" />
        {math?.cardDeal && (
          <TeaHouseLayer
            config={math.cardDeal}
            containerRef={containerRef}
            renderer={rendererInstance ? slotRendererRef.current : null}
            inFreeDeals={displayedFreeSpins !== null}
            carry={(freeSpins ?? displayedFreeSpins)?.carry?.deal}
            board={lastResult?.isFreeSpin === true ? (cardDealOf(lastResult.features) ?? null) : null}
            dealing={phase === 'spinning'}
            hidden={curtainUp}
            bonusDeals={freeSpinsRetrigger?.spins ?? null}
          />
        )}
        {toyBand.enabled && math?.turnBox && (
          <ToyTurnBand
            view={toyBand.view}
            top={toyBand.top}
            inFreeSpins={displayedFreeSpins !== null}
            freeLeft={counterState?.left ?? 0}
            freeTotal={counterState?.total ?? 0}
            trigger={math.turnBox.freeSpins.trigger}
            scatterSrc={theme?.symbols[math.scatter?.symbol ?? '']}
            keySrc={theme?.symbols[math.cascade?.turn?.lap?.symbol ?? '']}
            lapEvery={math.cascade?.turn?.lap?.every}
            reducedMotion={reducedMotion}
            veiled={curtainUp}
          />
        )}
        {forge.enabled && math?.forgeRail && (
          <div className="hub-forge-rail-slot" style={{ '--forge-rail-y': `${railTop ?? 0}px` } as CSSProperties} onClick={(e) => e.stopPropagation()}>
            <ForgeRail
              ref={forge.railRef}
              heat={forge.view.heat}
              filled={forge.view.filled}
              slots={math.forgeRail.slots}
              anvil={{
                count: forge.view.anvilCount,
                // 프리스핀 안에서는 추가 스핀 조건(forgeRail.retrigger)을 센다
                need: forgeAnvilNeed,
                hot: forge.view.anvilCount >= forgeAnvilNeed - 1,
              }}
              burning={displayedFreeSpins !== null}
              tickKey={forge.view.tickKey}
              fullKey={forge.view.fullKey}
              slamKey={forge.view.slamKey}
              settling={forge.view.settling}
              props={theme?.props}
              reducedMotion={reducedMotion}
            />
          </div>
        )}
        {phase === 'loading' && <div className="hub-game-screen__loading">{t('loading')}</div>}
        {rendererError && (
          <div className="hub-game-screen__renderer-note" role="status">
            {t('graphicsUnavailable')}
          </div>
        )}
        {replayNotice && (
          <div className="hub-game-screen__renderer-note" role="status">
            {t('coinRespinReplayNotice')}
          </div>
        )}
        <div className="hub-game-screen__banners">
          {freeSpinsRetrigger && (
            <div className="hub-game-screen__win-banner hub-game-screen__win-banner--freespins">
              <span className="hub-game-screen__win-tier-label">
                {t(math?.cardDeal ? 'teahouseRetrigger' : 'freeSpinsRetrigger', math?.cardDeal ? { n: freeSpinsRetrigger.spins } : { spins: freeSpinsRetrigger.spins })}
              </span>
            </div>
          )}
          {lastResult?.jackpotWin !== undefined && (
            <div className="hub-game-screen__win-banner hub-game-screen__win-banner--jackpot">
              <span className="hub-game-screen__jackpot-win-label">{t('jackpotWin')}</span>
              <Odometer className="hub-game-screen__win-value" value={lastResult.jackpotWin} />
            </div>
          )}
        </div>

        <MissionToast
          idle={phase === 'idle' && !roundBusy}
          autoSpinning={autoSpinning}
          held={winCelebration !== null || roundPopup !== null}
        />
        {autoSpinNotice && (
          <AutoSpinStopToast
            noticeId={autoSpinNotice.id}
            text={
              autoSpinNotice.reason === 'lossLimit'
                ? t('autoSpinStoppedLoss', { limit: (autoSpinNotice.limitAmount ?? 0).toLocaleString('en-US') })
                : autoSpinNotice.reason === 'lossLimitStart'
                  ? t('autoSpinLossLimitTooSmall', { limit: (autoSpinNotice.limitAmount ?? 0).toLocaleString('en-US') })
                : autoSpinNotice.reason === 'bigWin'
                  ? t('autoSpinStoppedBigWin')
                  : t('autoSpinStoppedBreak')
            }
            onDone={dismissAutoSpinNotice}
          />
        )}
        <LevelUpCard
          levelUp={lastResult?.levelUp}
          roundId={lastResult?.roundId}
          idle={phase === 'idle'}
          blocked={roundBusy || roundPopup !== null || showGambleActions || freeSpins !== null}
          autoSpinning={autoSpinning}
          levelInfo={hubLevelInfo}
          reducedMotion={reducedMotion}
          getWindowTop={measureReelWindowTop}
          onStageCardChange={setLevelUpStageCard}
        />

        {/* 코인 리스핀 첫 진입 규칙 배너 — 동굴로 들어가는 순간부터 3.5초(탭하면 닫힘). */}
        {respinIntro !== null && (
          <FeatureIntroBanner text={respinIntro} onShown={handleIntroShown} />
        )}

        {/* 무대 룰렛 — 릴 캔버스 위 DOM 오버레이(캔버스 리사이즈 0). 결과는 서버 응답(roulette.feature)이 정한다. */}
        {roulette !== null && math?.stageRoulette !== undefined && (
          <StageRoulette
            ref={rouletteRef}
            key={roulette.roundId}
            session={roulette}
            math={math}
            locale={locale}
            symbols={theme?.symbols}
            speed={effectiveSpinSpeed}
            reducedMotion={reducedMotion}
            autoSpin={autoSpin !== null}
            onProgress={handleRouletteProgress}
            onFinished={finishRouletteAction}
            {...(introLine === undefined ? {} : { introLine, onIntroShown: handleIntroShown })}
          />
        )}

        {/* debugEnabled일 때만 마운트되는 진입점 — 절대 기본으로 보이면 안 된다(디버그 패널 참고).
            stage 자체에 onClick(handleStageTap)이 있으므로 버블링을 막아야 스킵/탭-스킵을 대신
            발동시키지 않는다. */}
        {debugEnabled && (
          <button
            type="button"
            className="hub-game-screen__debug-btn"
            onClick={(e) => {
              e.stopPropagation()
              setDebugPanelOpen(true)
            }}
            aria-label={t('debugButtonLabel')}
          >
            🐞
            {debugPreset && (
              <span className="hub-game-screen__debug-btn-badge" aria-hidden="true">
                {debugPreset.slice(0, 2).toUpperCase()}
              </span>
            )}
          </button>
        )}

        {debugMessage && (
          <div className="hub-game-screen__debug-toast" role="status">
            {debugMessage.message}
          </div>
        )}
      </div>

      {/* 탭으로 승리 연출을 건너뛰는 기능은 없앴다(사용자 피드백) — 연출 스킵은 SPIN 버튼/스페이스
          몫이다(handleSkipWinsAndAdvance). 더블업 세션이 있으면 받기/더블 버튼을 보여준다 —
          한 번 뜨면 사용자가 누르거나 만료될 때까지 고정이다(더 이상 승리 배너에 가려 깜빡이지 않는다). */}
      <WinStrip
        band={roundTotal !== null || showGambleActions || respinOnBoard || respinCollecting || rouletteStripActive || boardStripSettled ? undefined : winBandInfo?.band}
        label={winStripLabel}
        amount={winStripAmount}
        lineLabel={stripLineLabel}
        freeSpinsCounter={freeSpinsCounter}
        gambleActions={
          showGambleActions
            ? {
                onCollect: handleGambleCollect,
                onDouble: openGambleModal,
                collectLabel: t('gambleCollect'),
                doubleLabel: t('gambleDouble', { percent: gambleChancePercent }),
                disabled: gambleCollecting || gambleFlip.flipping,
                // 만료됐으면(로컬 시계 기준) "더블"부터 숨긴다 — "받기"는 서버 동기화가 끝날 때까지 남겨둔다.
                hideDouble: gambleExpired,
                hint: t('gambleAutoCollectHint'),
              }
            : undefined
        }
      />

      {/* 프리스핀 진입/종료 세리머니 팝업 — 커튼은 이게 닫힌 뒤에야 시작한다(roundFlow). */}
      {/* 세리머니 팝업에 넘기는 값은 «그 판의 서버 응답»에서 온다.
          - freeSpinsPlayed: 서버가 세션 종료 스핀에만 실어 주는 실제 소진 횟수(리트리거 포함).
          - scatterImageUrl: 진입 팝업 상단에 떨어지는 트리거 심볼. 테마가 아직 없으면 그냥 생략된다.
          총 베팅(totalBet)은 등급을 매기려는 게 아니라 «베팅의 ×N» 한 줄과 베팅 미만일 때 샤워를 끄는 데만 쓴다 —
          이 팝업은 세션 총액으로 등급(이름·색)을 매기지 않는다
          (프리스핀 도중 빅윈은 그 판에서 이미 오버레이로 축하했다. RoundPopup.tsx의 tier 주석 참고). */}
      {roundPopup && (
        <RoundPopupView
          popup={roundPopup}
          onDismiss={dismissRoundPopupAction}
          skin={celebrationSkin}
          orderText={(order) => orderCardText(order, math, locale, t, true)}
          {...(lastResult?.totalBet ? { totalBet: lastResult.totalBet } : {})}
          {...(lastResult?.freeSpinsSummary && !isPegBoard ? { freeSpinsPlayed: lastResult.freeSpinsSummary.spins } : {})}
          {...(scatterImageUrl === undefined ? {} : { scatterImageUrl })}
          {...(frostSummary === undefined ? {} : { frost: frostSummary })}
          {...(introLine === undefined ? {} : { introLine, onIntroShown: handleIntroShown })}
          {...(marbleSummary === undefined ? {} : { marble: marbleSummary })}
          {...(isPegBoard ? { pegBoard: true } : {})}
          {...(dealSummary === undefined ? {} : { deal: dealSummary })}
          cardDeals={math?.cardDeal !== undefined}
          {...(toyBoxSummary === undefined ? {} : { toyBox: toyBoxSummary })}
        />
      )}

      {/* 일반 스핀(또는 진행 중인 프리스핀)의 빅윈 오버레이 — 세리머니 팝업이 뜨는 판에서는
          store가 애초에 winCelebration을 세팅하지 않으므로 위 팝업과 동시에 나타나지 않는다.
          등급·타이밍·탭 규칙(굴러가는 중엔 감기, 다 굴렀으면 닫기)은 전부 컴포넌트 자신이 계산한다 —
          여기서는 이번 판의 결과값과 서두를지(hurried) 여부만 넘긴다. */}
      {winCelebration && (
        <WinCelebrationOverlay
          totalWin={winCelebration.totalWin}
          totalBet={winCelebration.totalBet}
          hurried={winCelebration.hurried}
          onDismiss={dismissWinCelebrationAction}
          skin={celebrationSkin}
          onRollPhase={handleCelebrationRollPhase}
          onPromote={(tier, info) => playCelebrationPromote(tier, info.remainingMs)}
        />
      )}

      {/* 말판 보너스(커튼 + 말판 화면). 스토어가 boardPlay를 세운 동안만 뜨고, 끝나면 멈춰 있던 판이 이어진다. */}
      {board.overlay}

      {/* gambleSession이 아니라 gambleModalOpen만으로 마운트를 결정한다 — 지는 픽은 세션을
          즉시 지우므로(store), 세션 존재를 조건으로 걸면 결과가 뜨기도 전에 모달이 닫혀버린다. */}
      {gambleModalOpen && (
        <GambleModal
          onClose={closeGambleModal}
          onCollect={() => {
            handleGambleCollect()
            closeGambleModal()
          }}
          onPick={(pick) => void handleGamblePick(pick)}
          flipping={gambleFlip.flipping}
          revealedSide={gambleFlip.side}
          outcome={gambleFlip.outcome}
          pendingWin={gambleSession?.pendingWin ?? 0}
          payout={math?.gamble?.payout ?? 2}
          chancePercent={gambleChancePercent}
          lockedPick={gambleLockedPick}
          {...gambleCoinLook}
        />
      )}

      {debugPanelOpen && (
        <DebugPanel
          onClose={() => setDebugPanelOpen(false)}
          armedPreset={debugPreset}
          onSetPreset={setDebugPresetAction}
          busy={isBusy}
          onReplay={handleReplayWins}
          canReplay={Boolean(rendererInstance && lastResult)}
          timing={lastSpinTiming}
          lastResult={lastResult}
          lastSpinDebug={lastSpinDebug}
          phase={phase}
          freeSpins={freeSpins}
          gambleSession={gambleSession}
          presets={presetsFor(math, { inRound: freeSpins !== null })}
          orderRoundActive={orderRound !== null && freeSpins !== null}
          diagnostics={slotRendererRef.current?.diagnostics?.() ?? null}
        />
      )}

      <div className="hub-game-screen__controls">
        {/* 스핀 속도 3분할 세그먼트 — 예전엔 스핀 버튼 옆 ⚡ 순환 버튼이었다. 세 칸에 이름을 다
            적으려면 폭이 필요해 베팅/스핀 줄 위 자체 줄로 올렸다(그 자리는 AUTO 버튼이 이어받았다) —
            390px에서도 스핀 버튼을 좁히지 않고 세 칸 모두 편히 누를 수 있다. 설정 모달의 같은
            항목과 값을 공유한다(useSettingsStore.spinSpeed 하나뿐이다). */}
        {/* 스페이스를 누르고 있는 동안의 임시 터보는 «선택»과 구별해서 보여준다(data-override) —
            고른 칸은 그대로 켜 둔 채(aria-checked는 저장된 선호 그대로다: 실제로 바뀐 건 없다)
            터보 칸에 점선 테두리만 덧입힌다. 안 그러면 "보통"이 켜져 있는데 릴은 터보로 도는
            것처럼 보여 사용자가 고장으로 읽는다. */}
        <div className="hub-game-screen__controls-top">
        <div
          className="hub-game-screen__speed-seg"
          role="radiogroup"
          aria-label={t('spinSpeedTitle')}
        >
          {SPIN_SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              role="radio"
              aria-checked={spinSpeed === speed}
              data-active={spinSpeed === speed}
              data-override={effectiveSpinSpeed === speed && spinSpeed !== speed ? 'true' : undefined}
              className="hub-game-screen__speed-seg-btn"
              onClick={() => {
                if (spinSpeed === speed) return
                setSpinSpeedAction(speed)
                haptic('light')
              }}
            >
              {t(spinSpeedLabelKey(speed))}
            </button>
          ))}
        </div>
          {math && featureBuyConfig && (
            <FeatureBuy
              price={featureBuyConfig.price}
              trigger={featureBuyConfig.trigger}
              triggerCount={featureBuyTriggerCount(math, featureBuyConfig.trigger)}
              whatKey={isPegBoard ? 'featureBuyWhatMarbleFalls' : math.cardDeal ? 'teahouseFeatureBuyWhat' : undefined}
              bet={currentBet}
              cost={featureBuyPrice}
              balance={wallet?.coins ?? 0}
              block={featureBuyBlock}
              onBuy={() => {
                haptic('medium')
                void buyFeatureAction()
              }}
            />
          )}
        </div>

        <div className="hub-game-screen__controls-row">
          <div className="hub-game-screen__bet">
            <button
              type="button"
              className="hub-game-screen__bet-btn"
              onClick={handleBetDec}
              disabled={isBusy || betLevels.length === 0 || betLocked}
              aria-label="-"
            >
              −
            </button>
            <button
              type="button"
              className="hub-game-screen__bet-display"
              onClick={() => {
                playUiSound('open')
                setBetSheetOpen(true)
              }}
              disabled={isBusy || betLevels.length === 0 || betLocked}
              aria-label={t('bet')}
            >
              <span className="hub-game-screen__bet-label">
                {math?.pegBoard ? `${t('marbleBetMarbles', { n: math.pegBoard.marbles })} · ${t('bet')}` : t('bet')}
              </span>
              <span className="hub-game-screen__bet-value">{currentBet}</span>
            </button>
            <button
              type="button"
              className="hub-game-screen__bet-btn"
              onClick={handleBetInc}
              disabled={isBusy || betLevels.length === 0 || betLocked}
              aria-label="+"
            >
              +
            </button>
          </div>

          {/* 오토스핀 중에는 이 버튼 하나가 "중지 (남은 수)"가 된다 — 별도의 중지 버튼을 두지
              않는다(누르면 지금 도는 판만 마치고 멈춘다). */}
          <button
            type="button"
            className={
              phase === 'spinning' || autoSpinning
                ? 'hub-game-screen__spin hub-game-screen__spin--stop'
                : curtainUp
                  ? 'hub-game-screen__spin hub-game-screen__spin--waiting'
                  : 'hub-game-screen__spin'
            }
            onClick={handleSpinButtonClick}
            disabled={!math || (roulette !== null && !autoSpinning)}
            aria-disabled={curtainUp && phase !== 'spinning' && !autoSpinning ? true : undefined}
          >
            {autoSpinning
              ? t('autoSpinStop', { n: Number.isFinite(autoSpin.remaining) ? autoSpin.remaining : '∞' })
              : phase === 'spinning'
                ? t('stop')
                : freeSpins
                  ? t(isPegBoard ? 'marbleFallsButton' : math?.cardDeal ? 'teahouseFreeDealButton' : isOrderRound ? 'orderRoundSpinButton' : 'freeSpinButton', { n: freeSpins.left })
                  : t(isPegBoard ? 'marbleDropButton' : math?.cardDeal ? 'teahouseDealButton' : 'spin')}
          </button>

          {/* 오토스핀 진입 — 회수(10/25/50/100)를 고르는 작은 중앙 모달을 연다. 프리스핀 중에는
              그 자동진행이 루프의 주인이므로 무장할 수 없다. */}
          <button
            type="button"
            className="hub-game-screen__auto-btn"
            onClick={() => {
              playUiSound('open')
              setAutoSpinSheetOpen(true)
            }}
            disabled={!math || autoSpinning || freeSpins !== null || roulette !== null}
            aria-label={t('autoSpinTitle')}
          >
            {t('autoSpin')}
          </button>
        </div>

        {(errorCode === 'FEATURE_BUY_BLOCKED' || errorCode === 'FEATURE_BUY_UNAVAILABLE' || errorCode === 'FEATURE_BUY_SEARCH_FAILED') && (
          <p className="hub-game-screen__bet-hint" role="alert">
            {t(errorCode === 'FEATURE_BUY_BLOCKED' ? 'featureBuyRejectedBlocked' : 'featureBuyRejectedRetry')}
          </p>
        )}

        {errorCode === 'BET_LOCKED' && (
          <p className="hub-game-screen__bet-hint" role="alert">
            {t('betLockedHint', { maxBet: (hubLevelInfo?.maxBet ?? 0).toLocaleString('en-US') })}
          </p>
        )}
      </div>

      {/* 오토스핀 설정 — 설정 모달과 같은 중앙 모달(Modal)을 쓴다(포커스 트랩/Esc/스크롤
          잠금을 그대로 물려받는다). 횟수·손실 한도·큰 당첨 멈춤을 고르고 [오토스핀 시작]을 누른다. */}
      {autoSpinSheetOpen && (
        <Modal onClose={() => setAutoSpinSheetOpen(false)} titleId={AUTO_SPIN_SHEET_TITLE_ID}>
          <h2 id={AUTO_SPIN_SHEET_TITLE_ID} className="hub-sheet__title">
            {t('autoSpinTitle')}
          </h2>
          <p className="hub-sheet__message">{t(math?.stageRoulette ? 'stageRouletteAutoSpinHint' : math?.scatter?.freeSpins || math?.orderRound || math?.turnBox ? 'autoSpinHint' : 'autoSpinHintNoFreeSpins')}</p>
          <span className="hub-autospin__label">{t('autoSpinCountLabel')}</span>
          <div className="hub-autospin__counts" role="group" aria-label={t('autoSpinCountLabel')}>
            {AUTO_SPIN_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={autoPrefs.count === count}
                data-active={autoPrefs.count === count}
                className="hub-autospin__count"
                onClick={() => setAutoPrefs((p) => ({ ...p, count }))}
              >
                {Number.isFinite(count) ? t('autoSpinCount', { n: count }) : t('autoSpinInfinite')}
              </button>
            ))}
          </div>
          <span className="hub-autospin__label">{t('autoSpinLossLimitLabel')}</span>
          <div className="hub-autospin__limits" role="group" aria-label={t('autoSpinLossLimitLabel')}>
            {AUTO_SPIN_LOSS_LIMITS.map((limit) => (
              <button
                key={String(limit)}
                type="button"
                aria-pressed={autoPrefs.lossLimit === limit}
                data-active={autoPrefs.lossLimit === limit}
                className="hub-autospin__count"
                onClick={() => setAutoPrefs((p) => ({ ...p, lossLimit: limit }))}
              >
                {limit === null ? t('autoSpinLossLimitNone') : t('autoSpinLossLimitPercent', { percent: Math.round(limit * 100) })}
              </button>
            ))}
          </div>
          <p className="hub-autospin__note">
            {autoPrefs.lossLimit === null
              ? t('autoSpinLossLimitNoteNone')
              : t('autoSpinLossLimitNote', {
                  limit: (lossLimitAmount(wallet?.coins ?? 0, autoPrefs.lossLimit) ?? 0).toLocaleString('en-US'),
                })}
          </p>
          <div className="hub-autospin__toggle-row">
            <div className="hub-autospin__toggle-text">
              <span className="hub-autospin__label">{t('autoSpinStopOnBigWinLabel')}</span>
              <span className="hub-autospin__note">{t('autoSpinStopOnBigWinHint')}</span>
            </div>
            <button
              type="button"
              className="hub-settings__switch"
              role="switch"
              aria-checked={autoPrefs.stopOnBigWin}
              aria-label={t('autoSpinStopOnBigWinLabel')}
              data-on={autoPrefs.stopOnBigWin}
              onClick={() => setAutoPrefs((p) => ({ ...p, stopOnBigWin: !p.stopOnBigWin }))}
            >
              <span className="hub-settings__switch-knob" />
            </button>
          </div>
          <button type="button" className="hub-sheet__reveal hub-autospin__start" onClick={handleAutoSpinStart}>
            {t('autoSpinStart')}
          </button>
          <button type="button" className="hub-sheet__close" onClick={() => setAutoSpinSheetOpen(false)}>
            {t('close')}
          </button>
        </Modal>
      )}

      {errorCode === 'INSUFFICIENT_FUNDS' && (
        <div className="hub-sheet-backdrop" role="presentation" onClick={dismissError}>
          <div
            ref={outOfCoinsSheetRef}
            className="hub-sheet"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="hub-sheet__title">{t('outOfCoinsTitle')}</h2>
            <p className="hub-sheet__message">{t('outOfCoinsMessage')}</p>
            {bonusStatus?.rescue.claimable && (
              <button
                type="button"
                className="hub-sheet__reveal"
                onClick={() => void handleRescueClaim()}
                disabled={claimingBonus === 'rescue'}
              >
                {t('rescueBonus')} · +{bonusStatus.rescue.amount.toLocaleString('en-US')} 🪙
              </button>
            )}
            <button type="button" className="hub-sheet__close" onClick={dismissError}>
              {t('close')}
            </button>
          </div>
        </div>
      )}

      {betSheetOpen && math && (
        <div className="hub-sheet-backdrop" role="presentation" onClick={() => setBetSheetOpen(false)}>
          <div ref={betSheetRef} className="hub-sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2 className="hub-sheet__title">{t('bet')}</h2>
            <ul className="hub-bet-picker__list">
              {betLevels.map((level, index) => {
                const lineBet = isWays
                  ? level / (math.ways?.betDivisor ?? 25)
                  : math.paylines.length > 0
                    ? level / math.paylines.length
                    : level
                const isCurrent = index === betIndex
                // 현재 레벨의 최대 베팅을 넘는 항목은 골라도 어차피 서버가 BET_LOCKED로 거절한다 —
                // 미리 비활성화하고 표시해 헛걸음을 막는다.
                const locked = hubLevelInfo !== null && level > hubLevelInfo.maxBet
                return (
                  <li key={level}>
                    <button
                      type="button"
                      className={
                        isCurrent
                          ? 'hub-bet-picker__row hub-bet-picker__row--current'
                          : locked
                            ? 'hub-bet-picker__row hub-bet-picker__row--locked'
                            : 'hub-bet-picker__row'
                      }
                      onClick={() => handleBetPick(index)}
                      disabled={locked}
                    >
                      <span className="hub-bet-picker__amount">{level}</span>
                      <span className="hub-bet-picker__per-line">
                        {locked ? '🔒 ' : ''}
                        {isCluster || isAnywhere || isPegBoard ? '' : t(isWays ? 'betPerWay' : 'betPerLine', { amount: lineBet.toLocaleString('en-US') })}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {hubLevelInfo && betLevels.some((level) => level > hubLevelInfo.maxBet) && (
              <p className="hub-game-screen__bet-hint" role="note">
                {t('betLockedHint', { maxBet: hubLevelInfo.maxBet.toLocaleString('en-US') })}
              </p>
            )}
            <button type="button" className="hub-sheet__close" onClick={() => setBetSheetOpen(false)}>
              {t('close')}
            </button>
          </div>
        </div>
      )}

      {settingsOpen && sessionUser && <SettingsModal user={sessionUser} onClose={() => setSettingsOpen(false)} />}

      {helpSheetOpen && math && (
        <div className="hub-sheet-backdrop" role="presentation" onClick={() => setHelpSheetOpen(false)}>
          <div
            ref={helpSheetRef}
            className="hub-sheet"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="hub-sheet__title">{t('help')}</h2>
            <div className="hub-help-tabs" role="tablist">
              {math.cardDeal ? (
                <PokerHelpTabs page={helpPage} onSelect={setHelpPage} />
              ) : (
              <>
              <button
                type="button"
                role="tab"
                aria-selected={helpPage === 'paytable'}
                className={
                  helpPage === 'paytable' ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'
                }
                onClick={() => setHelpPage('paytable')}
              >
                {math.pegBoard ? t('marbleHelpTab') : t('paytableTitle')}
              </button>
              {!math.pegBoard && (
              <button
                type="button"
                role="tab"
                aria-selected={helpPage === 'paylines'}
                className={
                  helpPage === 'paylines' ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'
                }
                onClick={() => setHelpPage('paylines')}
              >
                {math.turnBox
                  ? t('toyBoxTabBoard')
                  : isAnywhere
                  ? t('forgeHelpTab')
                  : math.growBoard
                    ? t('gardenHelpTab')
                    : math.frostRespin
                      ? t('auroraTabBoard')
                      : isCluster
                        ? t('tabCluster')
                        : isWays
                          ? t(math.stageRoulette ? 'stageRouletteTabWays' : 'tabWays')
                          : t('paylinesTitle')}
              </button>
              )}
              {hasRespinPage && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={helpPage === 'respin'}
                  className={
                    helpPage === 'respin' ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'
                  }
                  onClick={() => setHelpPage('respin')}
                >
                  {math.turnBox ? t('toyBoxTabTurn') : t('coinRespinTab')}
                </button>
              )}
              {hasFeaturesPage && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={helpPage === 'features'}
                  className={
                    helpPage === 'features' ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'
                  }
                  onClick={() => setHelpPage('features')}
                >
                  {math.turnBox ? t('toyBoxTabFree') : math.frostRespin ? t('auroraTabFreeze') : t(math.stageRoulette ? 'stageRouletteTitle' : 'tabFeatures')}
                </button>
              )}
              </>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={helpPage === 'fairness'}
                className={
                  helpPage === 'fairness' ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'
                }
                onClick={() => setHelpPage('fairness')}
              >
                {math.cardDeal ? t('teahouseHelpTabEtc') : t('tabFairness')}
              </button>
            </div>

            <div className="hub-sheet__scroll" ref={helpScrollRef}>
              {math.cardDeal && helpPage !== 'respin' && <PokerHelp page={helpPage as PokerHelpPage} math={math} />}
              {!math.cardDeal && (
              <>
              {helpPage === 'paytable' && math.pegBoard && <PegBoardHelp math={math} symbols={theme?.symbols} />}
              {helpPage === 'paytable' && !math.pegBoard && (
                <>
                  <p className="hub-paytable__bet-per-line">
                    {isCluster || isAnywhere
                      ? t('clusterHelpBetBasis')
                      : t(math.turnBox ? 'toyBoxBetPerWay' : isWays ? 'betPerWay' : 'betPerLine', { amount: betPerLine.toLocaleString('en-US') })}
                  </p>
                  {/* 1개 지급 각주는 표 위에 둔다 — 아래에 두면 390폭에서 스크롤해야 보였다. */}
                  {hasSingleCountPay && <p className="hub-paytable__wild-note">{t('singlePayFootnote')}</p>}
                  {math.featureBuy && (
                    <div className="hub-features__section hub-feature-buy__help" data-testid="feature-buy-help">
                      <h3 className="hub-sheet__subtitle">{t('featureBuyHelpTitle')}</h3>
                      <p className="hub-sheet__message">
                        {t('featureBuyHelpRule', {
                          price: math.featureBuy.price.toLocaleString('en-US'),
                          start: t(FEATURE_BUY_WHAT_KEY[math.featureBuy.trigger], {
                            n: featureBuyTriggerCount(math, math.featureBuy.trigger) ?? '',
                          }),
                          rtp: (math.rtpTarget * 100).toFixed(1),
                        })}
                      </p>
                    </div>
                  )}
                  {math.frostRespin && <FrostPaytableSpecials math={math} symbols={theme?.symbols} />}
                  <ul className="hub-paytable__list">
                    {Object.entries(math.paytable).map(([id, payrule]) => {
                      const isGroup = Boolean(math.groups?.[id])
                      const label = isGroup ? groupLabel(math, id, locale) : symbolLabel(math, id, locale)
                      const counts = Object.keys(payrule)
                        .map(Number)
                        .sort((a, b) => a - b)

                      return (
                        <li key={id} className="hub-paytable__row">
                          {isGroup ? (
                            <div className="hub-paytable__symbol-stack" aria-hidden="true">
                              {groupMembers(math, id)
                                .slice(0, 3)
                                .map((memberId, i) => {
                                  const memberImage = theme?.symbols[memberId]
                                  return memberImage ? (
                                    <img
                                      key={memberId}
                                      className="hub-paytable__symbol-stack-img"
                                      style={{ zIndex: i }}
                                      src={memberImage}
                                      alt=""
                                      width={40}
                                      height={40}
                                    />
                                  ) : (
                                    <span
                                      key={memberId}
                                      className="hub-paytable__symbol-stack-img hub-paytable__symbol-stack-img--fallback"
                                      style={{ zIndex: i }}
                                    />
                                  )
                                })}
                            </div>
                          ) : theme?.symbols[id] ? (
                            <img
                              className="hub-paytable__symbol-img"
                              src={theme.symbols[id]}
                              alt={label}
                              width={40}
                              height={40}
                            />
                          ) : (
                            <span className="hub-paytable__symbol-fallback" aria-hidden="true">
                              {label}
                            </span>
                          )}
                          <div className="hub-paytable__row-body">
                            {isGroup && <span className="hub-paytable__row-label">{label}</span>}
                            {math.stageRoulette?.cheer.symbol === id && (
                              <span className="hub-roulette-help__light-mark">{t('stageRouletteHelpPaytableLight')}</span>
                            )}
                            <div className="hub-paytable__chips">
                              {counts.map((count) => (
                                <span key={count} className="hub-paytable__chip">
                                  {t(math.turnBox ? 'toyBoxPayChip' : 'payChip', { n: count, pay: payrule[count] ?? 0 })}
                                </span>
                              ))}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                  {math.wild && !math.coinRespin && !math.frostRespin && (
                    <p className="hub-paytable__wild-note">{t(isCluster ? 'wildClusterNote' : math.stageRoulette ? 'stageRouletteWildNote' : wildAllKey)}</p>
                  )}
                  {math.coinRespin && (
                    <>
                      {math.wild && (
                        <p className="hub-paytable__wild-note hub-coin-note">
                          {theme?.symbols[math.symbols.find((s) => s.wild)?.id ?? ''] && (
                            <img
                              className="hub-coin-note__icon"
                              src={theme.symbols[math.symbols.find((s) => s.wild)?.id ?? '']}
                              alt=""
                              width={36}
                              height={36}
                            />
                          )}
                          {t('coinRespinWildNote', {
                            reels: math.strips
                              .map((strip, index) => (strip.includes(math.symbols.find((s) => s.wild)?.id ?? '') ? index + 1 : null))
                              .filter((n): n is number => n !== null)
                              .join(', '),
                          })}
                        </p>
                      )}
                      <p className="hub-paytable__wild-note hub-coin-note">
                        {theme?.symbols[math.coinRespin.symbol] && (
                          <img className="hub-coin-note__icon" src={theme.symbols[math.coinRespin.symbol]} alt="" width={36} height={36} />
                        )}
                        {t('coinRespinPaytableNote', { trigger: math.coinRespin.trigger })}
                      </p>
                    </>
                  )}
                </>
              )}

              {helpPage === 'paylines' && payRules.length > 0 && (
                <ul className="hub-features__rules hub-paylines__rules">
                  {payRules.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}

              {helpPage === 'paylines' && math.frostRespin && <DiamondBoardHelp math={math} symbols={theme?.symbols} />}

              {helpPage === 'paylines' && math.turnBox && <ToyBoxBoardHelp math={math} />}

              {helpPage === 'paylines' && isWays && !math.frostRespin && !math.turnBox && (
                <div className="hub-paylines__ways-explainer">
                  <p className="hub-sheet__message">
                    {t(math.stageRoulette ? 'stageRouletteWaysExplainer' : 'waysExplainer', { base: math.ways?.base ?? 0 })}
                  </p>
                  {math.stageRoulette && <p className="hub-sheet__message">{t('stageRouletteWaysLeftNote')}</p>}
                  {math.ways?.bothWays && <p className="hub-sheet__message">{t('waysBothWaysNote')}</p>}
                </div>
              )}

              {helpPage === 'paylines' && isCluster && !math.growBoard && (
                <ClusterHelp math={math} symbols={theme?.symbols} locale={locale} />
              )}

              {helpPage === 'paylines' && isAnywhere && (
                <ForgeHelp math={math} symbols={theme?.symbols} locale={locale} />
              )}

              {helpPage === 'paylines' && math.growBoard && (
                <GardenHelp math={math} symbols={theme?.symbols} props={theme?.props} locale={locale} />
              )}

              {helpPage === 'paylines' && !isWays && !isCluster && !isAnywhere && !math.frostRespin && (
                <div className="hub-paylines__grid-list">
                  {math.paylines.map((line, index) => (
                    <div key={index} className="hub-paylines__item">
                      <div
                        className="hub-paylines__mini-grid"
                        style={{
                          gridTemplateColumns: `repeat(${math.reels}, var(--hub-payline-cell))`,
                          gridTemplateRows: `repeat(${math.rows}, var(--hub-payline-cell))`,
                        }}
                      >
                        {Array.from({ length: math.rows * math.reels }, (_, cellIndex) => {
                          const row = Math.floor(cellIndex / math.reels)
                          const reel = cellIndex % math.reels
                          const active = line[reel] === row
                          return (
                            <span
                              key={cellIndex}
                              className={
                                active ? 'hub-paylines__cell hub-paylines__cell--active' : 'hub-paylines__cell'
                              }
                            />
                          )
                        })}
                      </div>
                      <span className="hub-paylines__number">{index + 1}</span>
                    </div>
                  ))}
                </div>
              )}

              {helpPage === 'respin' && math.turnBox && (
                <ToyBoxTurnHelp math={math} keySrc={theme?.symbols[math.cascade?.turn?.lap?.symbol ?? '']} />
              )}

              {helpPage === 'respin' && hasRespinPage && !math.turnBox && (
                <CoinRespinHelp math={math} symbols={theme?.symbols} props={theme?.props} bet={currentBet} locale={locale} />
              )}

              {helpPage === 'features' && hasFeaturesPage && (
                <>
                  {!math.frostRespin && !math.turnBox && (
                    <FeatureRules sections={ruleSections.filter((section) => section.title === t('rulesTitle'))} />
                  )}
                  {math.turnBox && (
                    <ToyBoxFreeHelp
                      math={math}
                      scatterSrc={theme?.symbols[math.scatter?.symbol ?? '']}
                      heartSrc={theme?.symbols['block_pink']}
                    />
                  )}
                  {math.wild && !math.stageRoulette && !math.frostRespin && !math.turnBox && (
                    <div className="hub-features__section">
                      <h3 className="hub-sheet__subtitle">{t('featuresWildTitle')}</h3>
                      <p className="hub-paytable__wild-note">
                        {isCluster
                          ? t('wildClusterNote')
                          : math.wild.substitutesFor === 'all'
                          ? t(wildAllKey)
                          : t('wildSubstitutesSome', {
                              symbols: math.wild.substitutesFor.map((id) => symbolLabel(math, id, locale)).join(', '),
                            })}
                      </p>
                    </div>
                  )}
                  {math.scatter && !math.stageRoulette && !math.frostRespin && !math.turnBox && (
                    <div className="hub-features__section">
                      <h3 className="hub-sheet__subtitle">{t('featuresScatterTitle')}</h3>
                      <div className="hub-paytable__row">
                        {theme?.symbols[math.scatter.symbol] ? (
                          <img
                            className="hub-paytable__symbol-img"
                            src={theme.symbols[math.scatter.symbol]}
                            alt={symbolLabel(math, math.scatter.symbol, locale)}
                            width={40}
                            height={40}
                          />
                        ) : (
                          <span className="hub-paytable__symbol-fallback" aria-hidden="true">
                            {symbolLabel(math, math.scatter.symbol, locale)}
                          </span>
                        )}
                        <div className="hub-paytable__chips">
                          {math.scatter.pays &&
                            Object.entries(math.scatter.pays)
                              .map(([count, multiplier]) => [Number(count), multiplier] as [number, number])
                              .sort((a, b) => a[0] - b[0])
                              .map(([count, multiplier]) => (
                                <span key={count} className="hub-paytable__chip">
                                  {t('scatterPayChip', { n: count, pay: multiplier })}
                                </span>
                              ))}
                        </div>
                      </div>
                      {math.scatter.freeSpins && (
                        <div className="hub-features__freespins-rules">
                          <p>{t('freeSpinsTriggerRule', { count: math.scatter.freeSpins.trigger })}</p>
                          <p>
                            {t('freeSpinsGrantRule', {
                              spins: math.scatter.freeSpins.count,
                              multiplier: math.scatter.freeSpins.multiplier,
                            })}
                          </p>
                          {math.scatter.freeSpins.multiplier > 1 && (
                            <p>
                              {t(math.payModel === 'ways' ? 'freeSpinsMultiplierRuleWays' : 'freeSpinsMultiplierRule', {
                                multiplier: math.scatter.freeSpins.multiplier,
                              })}
                            </p>
                          )}
                          <p>{t('freeSpinsNoBetRule')}</p>
                          {math.scatter.freeSpins.retrigger && (
                            <p>{t('freeSpinsRetriggerRule', { spins: math.scatter.freeSpins.count })}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {!math.turnBox && <FeatureRules sections={ruleSections.filter((section) => section.title !== t('rulesTitle'))} />}
                  {math.frostRespin && <FrostFeatureHelp math={math} />}
                  {math.orderRound && <OrderRoundHelp math={math} locale={locale} />}
                  {math.boardBonus && <BoardHelp math={math} symbols={theme?.symbols} />}
                  {math.stageRoulette && <RouletteHelp math={math} symbols={theme?.symbols} locale={locale} />}
                </>
              )}

              </>
              )}
              {helpPage === 'fairness' && (
                <div className="hub-features__section">
                  {math.turnBox && <ToyBoxFairNote math={math} />}
                  {math.stageRoulette && <p className="hub-sheet__message">{t('stageRouletteHelpFairnessNote')}</p>}
                  {lastResult ? (
                    <>
                      <dl className="hub-sheet__fair-list">
                        <dt>{t('provablyFairSeedHash')}</dt>
                        <dd className="hub-sheet__mono">{lastResult.seedHash}</dd>
                        <dt>{t('provablyFairNonce')}</dt>
                        <dd className="hub-sheet__mono">{lastResult.nonce}</dd>
                      </dl>
                      {math.pegBoard && <MarblePathList result={lastResult} rows={math.pegBoard.rows} />}
                      <button
                        type="button"
                        className="hub-sheet__reveal"
                        onClick={() => void handleRevealSeed()}
                        disabled={verifyState === 'checking'}
                      >
                        {t('revealSeed')}
                      </button>
                      {verifyState === 'checking' && <p className="hub-sheet__verify-status">{t('verifying')}</p>}
                      {verifyState === 'done' && verifyResult && (
                        <>
                          <p
                            className={
                              verifyResult.hashMatch
                                ? 'hub-sheet__verify-status hub-sheet__verify-status--ok'
                                : 'hub-sheet__verify-status hub-sheet__verify-status--fail'
                            }
                          >
                            {verifyResult.hashMatch ? '✓' : '✗'} {t('fairVerifyHash')}:{' '}
                            {verifyResult.hashMatch ? t('fairVerifyOk') : t('fairVerifyFail')}
                          </p>
                          <p
                            className={
                              verifyResult.stopsMatch
                                ? 'hub-sheet__verify-status hub-sheet__verify-status--ok'
                                : 'hub-sheet__verify-status hub-sheet__verify-status--fail'
                            }
                          >
                            {verifyResult.stopsMatch ? '✓' : '✗'} {t(math?.cardDeal ? 'teahouseFairVerifyCards' : 'fairVerifyStops')}:{' '}
                            {verifyResult.stopsMatch ? t('fairVerifyOk') : t('fairVerifyFail')}
                          </p>
                          {verifyResult.respinMatch !== null && (
                            <p
                              className={
                                verifyResult.respinMatch
                                  ? 'hub-sheet__verify-status hub-sheet__verify-status--ok'
                                  : 'hub-sheet__verify-status hub-sheet__verify-status--fail'
                              }
                            >
                              {verifyResult.respinMatch ? '✓' : '✗'} {t('coinRespinFairVerify')}:{' '}
                              {verifyResult.respinMatch ? t('fairVerifyOk') : t('fairVerifyFail')}
                            </p>
                          )}
                          {verifyResult.winMatch !== null && (
                            <p
                              className={
                                verifyResult.winMatch
                                  ? 'hub-sheet__verify-status hub-sheet__verify-status--ok'
                                  : 'hub-sheet__verify-status hub-sheet__verify-status--fail'
                              }
                            >
                              {verifyResult.winMatch ? '✓' : '✗'} {t('fairVerifyWin')}:{' '}
                              {verifyResult.winMatch ? t('fairVerifyOk') : t('fairVerifyFail')}
                            </p>
                          )}
                        </>
                      )}
                      {verifyState === 'error' && (
                        <p className="hub-sheet__verify-status hub-sheet__verify-status--fail">
                          ✗ {t('verifyError')}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="hub-sheet__message">{t(math?.cardDeal ? 'teahouseFairnessNoRoundYet' : 'fairnessNoRoundYet')}</p>
                  )}
                </div>
              )}
            </div>

            <button type="button" className="hub-sheet__close" onClick={() => setHelpSheetOpen(false)}>
              {t('close')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

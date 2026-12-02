import type { GameMath, GridPosition, WinLine } from '@tgslot/slot-engine'
import {
  findFreeSpins,
  findStageRoulette,
  scatterPositions,
  type FeatureTrigger,
  type FreeSpinsTrigger,
  type StageRouletteTrigger,
} from './features.js'
import { planRouletteHighlight } from './rouletteFeature.js'
import {
  BRIEF_PHASE_ALL_SCALE,
  PHASE_ALL_BIGWIN_MS,
  PHASE_ALL_MEGA_MS,
  PHASE_ALL_MULTI_DWELL_MS,
  PHASE_ALL_MS,
  PHASE_FEATURE_MS,
  PHASE_LINE_MS,
  REDUCED_WIN_CYCLE_MS,
} from './constants.js'
import { totalWinOf, winTier, winTierForMultiple, type WinTier } from './wins.js'
import { defaultWaysLabel, isWaysGame, isWaysWin, sortWaysWins } from './ways.js'
import type { RendererEvent } from './types.js'
import { spinSpeedProfile, type SpinSpeed } from './timing.js'
import { bandHoldMs, bandRollupMs, isTimedWinBand, winBandFor, type WinBand } from './winBands.js'

/**
 * 연출 단계. 10배 이상(`tier`가 있음)은 `big`으로 넘겨 기존 계산이 이어받고,
 * 그 아래는 총 당첨 ÷ 총 베팅으로 단계를 정한다.
 */
function bandOfTotal(tier: WinTier, totalWin: number, totalBet: number | undefined, paid: boolean | undefined): WinBand {
  if (tier !== 'none') return 'big'
  return winBandFor(totalWin, totalBet, paid === undefined ? {} : { paid })
}

/** 등급에 맞는 A단계 길이(ms). 등급이 높을수록 오래 머문다. */
export function phaseAllDurationMs(tier: WinTier): number {
  switch (tier) {
    case 'none':
      return PHASE_ALL_MS
    case 'big':
      return PHASE_ALL_BIGWIN_MS
    default:
      return PHASE_ALL_MEGA_MS
  }
}

/**
 * 승리 연출 한 스텝.
 *
 * - `all`: 이긴 심볼 전부를 동시에 보여주는 A단계
 * - `feature`: 프리스핀에 걸렸을 때 A와 B 사이에 한 번 끼는 스캐터 연출
 * - `line`: 라인을 하나씩 짚어 가는 B단계. ways 게임에서는 라인 대신 **심볼 하나**를 짚는다
 *
 * `scatters`는 모든 스텝이 함께 들고 다닌다. 스캐터는 페이라인과 무관하게 이긴 자리라
 * 라인 순환 중에도 어두워지면 안 되기 때문이다.
 */
export type PresentationStep =
  | {
      phase: 'all'
      wins: WinLine[]
      totalWin: number
      tier: WinTier
      /** 배수 단계. `under`~`great`는 짧은 연출, `big`은 기존 연출, `none`은 당첨 0(스캐터만). */
      band: WinBand
      /** `under`일 때만 true. 얇은 테두리만 두르고 딤·심볼 연출·파티클·순환을 모두 끈다. */
      quiet?: true
      scatters: GridPosition[]
      durationMs: number
      /** 총합 롤업 길이. 당첨이 여럿이면 `durationMs`보다 짧아 최종값이 머무는 시간이 생긴다. */
      rollupMs: number
      /** 연쇄 모드에서만. 연쇄 재생 중에 이미 올린 금액이고 롤업은 여기서 시작한다. */
      fromAmount?: number
      /**
       * 연쇄 모드에서만 true. 이긴 칸은 연쇄 중에 이미 터져 끝난 판에 없으므로 다시 짚지 않는다
       * (스캐터만 강조한다).
       */
      cascade?: true
    }
  | { phase: 'feature'; feature: FreeSpinsTrigger; scatters: GridPosition[]; durationMs: number }
  /**
   * 무대 룰렛 진입. `pass`는 초대권 칸 강조(`featureTriggered`), `cheer`는 응원봉 칸 강조(`rouletteCheer`).
   * 룰렛 자체는 허브 오버레이가 이어받으므로 렌더러 순환(B단계·반복)에는 끼지 않는다 — 허브가 `brief`로 부른다.
   */
  | {
      phase: 'roulette'
      stage: 'pass' | 'cheer'
      feature: StageRouletteTrigger
      /** 초대권 칸(두 단계 모두 계속 밝게 남는다). */
      scatters: GridPosition[]
      /** 응원봉 칸. `pass` 단계에서는 비어 있다. */
      cheer: GridPosition[]
      durationMs: number
    }
  | { phase: 'line'; win: WinLine; scatters: GridPosition[]; durationMs: number }

export interface PresentationOptions {
  totalBet?: number
  /** 베팅을 내고 얻은 판인지. 기본 true. 프리스핀 판은 false라 `under`가 `small`로 올라간다. */
  paid?: boolean
  reducedMotion?: boolean
  /** 서버가 준 피처 트리거. 스캐터 좌표와 프리스핀 진입이 여기서 온다. */
  features?: readonly FeatureTrigger[]
  /**
   * 지금 걸린 스핀 속도. A단계 홀드에 `winHoldScale`이 곱해진다.
   * 릴이 0.45초에 서는 터보에서 배당을 3초 붙들면 빨라진 것이 하나도 없기 때문이다.
   */
  speed?: SpinSpeed
  /**
   * 연출 분량. 기본 `'full'`(A단계 + 피처 + 라인별 B단계).
   *
   * `'brief'`는 **A단계(와 피처)만** 만들고 라인 스텝을 아예 만들지 않는다 — 오토스핀처럼
   * 다음 판으로 곧장 넘어가야 하는 흐름용이다. `loop: false`는 순환만 막을 뿐 첫 바퀴 전체
   * (A 1.26~3.08초 + 라인당 1.9초)를 그대로 재생해서, 라인이 4~5개면 연출만 9초를 넘겼다.
   * 홀드도 등급과 무관하게 `PHASE_ALL_MS * BRIEF_PHASE_ALL_SCALE`로 고정한다(속도 배율은 그대로).
   */
  presentation?: 'full' | 'brief'
  /**
   * `'cascade'`는 연쇄 재생으로 강조를 이미 마친 스핀이다. A단계와 피처만 만들고 라인 스텝은 없다.
   * 총합은 연쇄 지급에 스캐터 배당과 주문 상품을 더한 값이고, 롤업은 연쇄 합에서 시작한다.
   * 다중 당첨 머무름은 연쇄가 2단계 이상일 때만 붙는다.
   */
  mode?: 'standard' | 'cascade'
}

/** 승리에 실린 연쇄 단계 수(서로 다른 `cascade` 인덱스 개수). */
export function cascadeStepCountOf(wins: readonly WinLine[]): number {
  const seen = new Set<number>()
  for (const win of wins) if (win.cascade !== undefined) seen.add(win.cascade)
  return seen.size
}

/**
 * 코인 리스핀 지급 합계. 리스핀은 동굴에서 정산이 끝난 뒤라 총배당 롤업이 거기서 이어 세야 한다
 * (`fromAmount`). 코인 리스핀이 없는 게임은 0이라 아무것도 달라지지 않는다.
 */
export function respinPayoutOf(features: readonly FeatureTrigger[]): number {
  let sum = 0
  for (const feature of features) if (feature.type === 'coinRespin') sum += feature.win
  return sum
}

/** 연쇄 모드 총합에 더할 피처 지급: 스캐터 배당과 주문 상품. */
function featurePayout(features: readonly FeatureTrigger[]): number {
  let sum = 0
  for (const feature of features) {
    if (feature.type === 'scatterWin') sum += feature.win
    else if (feature.type === 'orderComplete') sum += feature.prize
    // 화로 배율 줄: 연쇄 지급은 배율 전 값이라 배율·상한이 만든 차이를 더한다(= boostedWin + 모루 지급이 총합).
    else if (feature.type === 'forgeRail') sum += feature.boostedWin - feature.baseWin
    else if (feature.type === 'gardenTopUp') sum += feature.amount
  }
  return sum
}

/**
 * 연쇄 모드 계획. 등급은 연쇄 합이 아니라 스캐터·주문 상품까지 더한 총합으로 정한다 —
 * 빅윈·코인·셀레브레이션은 연쇄와 정산이 끝난 뒤 이 한 번만 나간다.
 */
function buildCascadePresentation(
  wins: readonly WinLine[],
  math: GameMath,
  options: PresentationOptions,
  scatters: GridPosition[],
  freeSpins: FreeSpinsTrigger | null,
): PresentationStep[] {
  const features = options.features ?? []
  const cascadeWin = totalWinOf(wins)
  const totalWin = cascadeWin + featurePayout(features)
  if (totalWin <= 0 && scatters.length === 0 && freeSpins === null) return []

  const reduced = options.reducedMotion === true
  const cap = (ms: number): number => (reduced ? Math.min(ms, REDUCED_WIN_CYCLE_MS) : ms)
  const brief = options.presentation === 'brief'
  const tier = tierOfTotal(totalWin, wins, math, options.totalBet)
  const band = bandOfTotal(tier, totalWin, options.totalBet, options.paid)
  const timed = isTimedWinBand(band)
  const holdBase = brief ? PHASE_ALL_MS * BRIEF_PHASE_ALL_SCALE : phaseAllDurationMs(tier)
  const hold = timed
    ? bandHoldMs(band, bandInput(options))
    : Math.round(holdBase * spinSpeedProfile(options.speed).winHoldScale)
  // 단계 연출(under~great)은 머무름을 붙이지 않는다. 연쇄 «히트→딜레이→팝»은 이미 끝난 뒤다.
  const dwell = !timed && !brief && cascadeStepCountOf(wins) >= 2 ? PHASE_ALL_MULTI_DWELL_MS : 0
  const ordered = sortWaysWins(wins)

  const steps: PresentationStep[] = [
    {
      phase: 'all',
      wins: ordered,
      totalWin,
      tier,
      band,
      ...(band === 'under' ? { quiet: true as const } : {}),
      scatters,
      durationMs: timed ? hold : cap(hold + dwell),
      rollupMs: timed ? bandRollupMs(band, bandInput(options)) : cap(hold),
      fromAmount: cascadeWin,
      cascade: true,
    },
  ]
  if (freeSpins !== null) {
    steps.push({ phase: 'feature', feature: freeSpins, scatters, durationMs: cap(PHASE_FEATURE_MS) })
  }
  return steps
}

function bandInput(options: PresentationOptions): {
  speed?: SpinSpeed
  brief: boolean
  reducedMotion: boolean
} {
  return {
    ...(options.speed === undefined ? {} : { speed: options.speed }),
    brief: options.presentation === 'brief',
    reducedMotion: options.reducedMotion === true,
  }
}

function tierOfTotal(totalWin: number, wins: readonly WinLine[], math: GameMath, totalBet?: number): WinTier {
  if (typeof totalBet !== 'number' || totalBet <= 0) return winTier(wins, math, totalBet)
  return totalWin > 0 ? winTierForMultiple(totalWin / totalBet) : 'none'
}

/**
 * 한 바퀴 분량의 연출 순서. 호출 측이 이 목록을 반복 재생한다.
 *
 * - 라인 승리도 피처도 없으면 빈 목록이다.
 * - A단계는 보여줄 것이 하나라도 있으면 언제나 맨 앞에 온다. 등급이 높을수록 더 길게 머문다.
 * - 프리스핀에 걸렸으면 A 다음에 스캐터 연출이 한 번 끼어든다.
 * - B단계는 라인 인덱스 순서다. 승리가 하나뿐이어도 그 라인 하나가 그대로 반복된다.
 * - 라인 승리 없이 스캐터만 이겨도 A단계와 피처 단계는 나온다.
 *
 * 순수 함수라 타이머 없이 순서와 길이를 그대로 검증할 수 있다.
 */
export function buildPresentation(
  wins: readonly WinLine[],
  math: GameMath,
  options: PresentationOptions = {},
): PresentationStep[] {
  const features = options.features ?? []
  const scatters = scatterPositions(features)
  const freeSpins = findFreeSpins(features)
  const roulette = findStageRoulette(features)
  if (options.mode === 'cascade') return buildCascadePresentation(wins, math, options, scatters, freeSpins)
  if (wins.length === 0 && scatters.length === 0 && freeSpins === null && roulette === null) return []

  const reduced = options.reducedMotion === true
  const cap = (ms: number): number => (reduced ? Math.min(ms, REDUCED_WIN_CYCLE_MS) : ms)

  const brief = options.presentation === 'brief'
  const tier = winTier(wins, math, options.totalBet)
  // 홀드만 속도를 탄다. 라인 스텝은 읽는 시간이라 속도와 무관하게 같은 길이를 지킨다.
  // brief는 등급을 홀드에 반영하지 않는다 — 빅윈에서도 같은 길이로 스쳐 지나가야 짧다.
  // (등급 자체는 살아 있다: 스텝의 `tier`와 그에 딸린 코인/색종이 연출은 그대로 간다.)
  // ways 게임에는 라인 인덱스가 없다(-1 고정). 배당 큰 심볼부터 보여준다.
  const ordered = isWaysGame(math) ? sortWaysWins(wins) : [...wins].sort((a, b) => a.line - b.line)
  // 코인 리스핀을 한 스핀이면 총합에 리스핀 지급이 얹히고, 롤업은 이미 센 리스핀 합계에서 이어진다.
  const respinWin = respinPayoutOf(features)
  const lineWin = totalWinOf(ordered)
  const grandTotal = lineWin + featurePayout(features) + respinWin
  const allTier = respinWin > 0 ? tierOfTotal(grandTotal, wins, math, options.totalBet) : tier
  const band = bandOfTotal(allTier, grandTotal, options.totalBet, options.paid)
  const timed = isTimedWinBand(band)
  const holdBase = brief ? PHASE_ALL_MS * BRIEF_PHASE_ALL_SCALE : phaseAllDurationMs(allTier)
  const hold = timed
    ? bandHoldMs(band, bandInput(options))
    : Math.round(holdBase * spinSpeedProfile(options.speed).winHoldScale)
  // 단계 연출(under~great)은 머무름 없이 A단계만 첫 바퀴에 들어간다. 라인별 B단계는 배경 순환이다.
  const dwell = !timed && !brief && ordered.length > 1 ? PHASE_ALL_MULTI_DWELL_MS : 0

  const steps: PresentationStep[] = []
  // 무대 룰렛만 걸린 스핀(기본 지급 없음)은 보여 줄 «전체 당첨»이 없다 — 0원 A단계를 거치지 않고 곧장 초대권 강조로 간다.
  const rouletteOnly = roulette !== null && wins.length === 0 && scatters.length === 0 && freeSpins === null
  if (!rouletteOnly) {
    steps.push({
      phase: 'all',
      wins: ordered,
      // 스캐터 배당·코인 리스핀 지급도 이 스핀의 당첨이다 — 빼면 지갑엔 들어갔는데 카운터는 0으로 남는다.
      totalWin: grandTotal,
      tier: allTier,
      band,
      ...(band === 'under' ? { quiet: true as const } : {}),
      scatters,
      durationMs: timed ? hold : cap(dwell > 0 ? hold + dwell : hold),
      rollupMs: timed ? bandRollupMs(band, bandInput(options)) : cap(hold),
      ...(respinWin > 0 ? { fromAmount: respinWin } : {}),
    })
  }
  if (freeSpins !== null) {
    steps.push({ phase: 'feature', feature: freeSpins, scatters, durationMs: cap(PHASE_FEATURE_MS) })
  }
  if (roulette !== null) {
    // 무대 룰렛: 초대권 강조 → 응원봉 강조. 길이는 이 계획이 정하고 모션 축소는 `cap`이 아니라 계획이 따로 안다.
    for (const highlight of planRouletteHighlight(roulette, {
      reducedMotion: reduced,
      ...(options.speed === undefined ? {} : { speed: options.speed }),
    })) {
      steps.push({
        phase: 'roulette',
        stage: highlight.stage,
        feature: roulette,
        scatters: copyPositions(roulette.positions),
        cheer: highlight.stage === 'cheer' ? highlight.positions : [],
        durationMs: highlight.durationMs,
      })
    }
  }
  // brief는 여기서 끝난다 — 라인별 순차(B단계)를 만들지 않는 것이 이 모드의 전부다.
  // 피처 스텝은 남긴다: 그걸 빼면 `featureTriggered`가 나가지 않아 허브의 프리스핀 인트로
  // 배너와 진입 게이트가 조용히 끊긴다(연출 단축보다 계약이 우선이다).
  if (brief) return steps
  // 베팅 미만(under)은 순환 없이 A단계 하나로 끝난다 — 라인별 B단계를 만들지 않는다.
  if (band === 'under') return steps
  for (const win of ordered) {
    steps.push({ phase: 'line', win, scatters, durationMs: cap(PHASE_LINE_MS) })
  }
  return steps
}

function copyPositions(positions: readonly (readonly [number, number])[]): GridPosition[] {
  return positions.map(([reel, row]) => [reel, row] as GridPosition)
}

/** 한 바퀴 전체 길이(ms). */
export function presentationCycleMs(steps: readonly PresentationStep[]): number {
  return steps.reduce((sum, step) => sum + step.durationMs, 0)
}

/**
 * 허브가 «첫 바퀴가 끝났다»고 볼 스텝 수. 10배 이상(`big`)은 기존대로 전부(라인 B단계 포함),
 * 그 아래 단계는 라인이 아닌 스텝(A·피처·룰렛)까지만이다 — 라인 B단계는 배경 순환으로 넘어간다.
 */
export function firstPassStepCount(steps: readonly PresentationStep[]): number {
  const first = steps[0]
  if (first !== undefined && first.phase === 'all' && first.band === 'big') return steps.length
  return steps.reduce((count, step) => (step.phase === 'line' ? count : count + 1), 0)
}

/** 한 바퀴에서 라인 스텝이 몇 개인지. `winLine` 이벤트의 `total`이 이 값이다. */
export function lineStepCount(steps: readonly PresentationStep[]): number {
  return steps.reduce((count, step) => (step.phase === 'line' ? count + 1 : count), 0)
}

/**
 * 스텝 하나가 이번 바퀴에서 어디쯤인지.
 *
 * - `cycle`: 몇 바퀴째인지. 0부터 늘어난다.
 * - `index`: 이번 바퀴의 라인 스텝 중 몇 번째인지. 라인 스텝이 아닌 자리에서는 뜻이 없다.
 * - `total`: 이번 바퀴의 라인 스텝 개수.
 */
export interface PresentationStepContext {
  cycle: number
  index: number
  total: number
}

/** `winLine` 이벤트 한 개. 타입은 렌더러 이벤트 유니온에서 그대로 뽑아 쓴다. */
export type WinLineEvent = Extract<RendererEvent, { type: 'winLine' }>

/**
 * 라인 스텝 하나를 `winLine` 이벤트로 옮긴다.
 *
 * 허브가 릴 밖에 문구를 그리는 데 필요한 것을 전부 싣는다. 렌더러는 번역도 이름도 모르므로
 * 심볼/그룹은 id 그대로 간다. 없는 값은 키 자체를 넣지 않는다 —
 * `ways: undefined`가 들어가면 라인 승리가 ways 승리처럼 보인다.
 */
export function winLineEvent(win: WinLine, context: PresentationStepContext): WinLineEvent {
  const event: WinLineEvent = {
    type: 'winLine',
    line: win.line,
    win: win.win,
    symbol: win.symbol,
    count: win.count,
    index: context.index,
    total: context.total,
    cycle: context.cycle,
  }
  if (win.ways !== undefined) event.ways = win.ways
  if (win.group !== undefined) event.group = win.group
  if (win.direction !== undefined) event.direction = win.direction
  // 이긴 칸 좌표 — 그룹 지급에서 허브가 "어떤 BAR들이 이겼는지"를 그리드에서 짚는 데 쓴다.
  // 빈 목록은 짚을 것이 없다는 뜻이므로 다른 값들과 같이 키 자체를 넣지 않는다.
  if (win.positions.length > 0) event.positions = win.positions
  // 카드 판: 줄 번호와 지급 종류를 실어 허브가 «세로 3줄 · 풀하우스»를 만든다(기존 팩은 키가 없다).
  if (win.payKind === 'hand') event.payKind = 'hand'
  if (win.cardLine !== undefined) event.cardLine = win.cardLine
  return event
}

export interface PresentationRunnerDeps {
  /** 스텝 하나를 화면에 올린다. 이벤트도 여기서 나간다. */
  render: (step: PresentationStep, context: PresentationStepContext) => void
  /** `ms`만큼 기다린다. 실제 렌더러는 setTimeout, 테스트는 즉시 resolve를 넣는다. */
  wait: (ms: number) => Promise<void>
  /** true가 되면 그 자리에서 멈춘다. 다음 스핀·`clearWins`·`destroy`가 이걸 켠다. */
  cancelled: () => boolean
  /** 기본 true. false면 한 바퀴만 돌고 끝낸다. */
  loop?: boolean
  /**
   * 이 수만큼 스텝을 그린 뒤(마지막 스텝의 유지 시간까지 기다린 뒤) `firstPass`를 resolve한다.
   * 같은 바퀴의 나머지 스텝은 그 뒤에도 배경에서 계속 그린다. 기본값은 `steps.length`(바퀴 끝).
   */
  firstPassAfter?: number
}

export interface PresentationHandle {
  /**
   * 첫 바퀴가 끝나면 resolve. `skip()`으로 접으면 그 자리에서 곧장 resolve한다.
   * 기다리는 쪽(허브 store)은 이것만 보고 `showingWin`을 빠져나간다.
   */
  firstPass: Promise<void>
  /**
   * 지금 돌고 있는 바퀴를 곧장 접는다. 남은 스텝은 렌더하지 않고 이벤트도 내지 않는다.
   * 순환은 멈추지 않는다 — 접은 자리에서 다음 바퀴가 A단계부터 다시 시작한다.
   * 이미 순환이 끝났거나 취소된 뒤에 불러도 아무 일도 일어나지 않는다.
   */
  skip: () => void
}

/**
 * 연출을 재생한다. `firstPass`는 **첫 바퀴**가 끝나면 resolve한다.
 *
 * `loop`면 그 뒤로도 배경에서 A→B→A로 계속 돈다. 기다리는 쪽(허브 store)은 첫 바퀴만 보고
 * `showingWin`을 빠져나가고, 화면은 다음 스핀까지 계속 순환한다. 승리가 하나뿐이어도
 * 매 바퀴 같은 스텝을 다시 렌더하므로 하이라이트와 심볼 연출이 주기적으로 되살아난다.
 *
 * 타이머를 직접 만들지 않고 `wait`/`cancelled`를 받아 쓰므로 순서와 횟수를 그대로 검증할 수 있다.
 */
export function runPresentation(
  steps: readonly PresentationStep[],
  deps: PresentationRunnerDeps,
): PresentationHandle {
  const total = lineStepCount(steps)
  const firstPassAfter = Math.max(1, Math.min(deps.firstPassAfter ?? steps.length, steps.length))
  /** 스킵마다 늘어난다. 돌고 있던 바퀴는 자기 토큰이 밀리면 그 자리에서 접는다. */
  let skipToken = 0
  /** 지금 기다리는 중인 스텝을 깨우는 함수. 기다리는 중이 아니면 null이다. */
  let wake: (() => void) | null = null
  let settleFirstPass: (() => void) | null = null
  let failFirstPass: ((error: unknown) => void) | null = null

  const firstPass = new Promise<void>((resolve, reject) => {
    settleFirstPass = resolve
    failFirstPass = reject
  })

  /** 스텝 하나만큼 기다린다. 스킵이 들어오면 남은 시간을 버리고 곧장 깨어난다. */
  const waitStep = async (ms: number): Promise<void> => {
    await Promise.race([
      deps.wait(ms),
      new Promise<void>((resolve) => {
        wake = resolve
      }),
    ])
    wake = null
  }

  const runPass = async (cycle: number): Promise<void> => {
    const token = skipToken
    let index = 0
    let drawn = 0
    for (const step of steps) {
      if (deps.cancelled() || token !== skipToken) return
      deps.render(step, { cycle, index, total })
      if (step.phase === 'line') index += 1
      await waitStep(step.durationMs)
      // 스킵으로 깨어났다면 남은 스텝은 그리지도 알리지도 않는다.
      if (token !== skipToken) return
      drawn += 1
      if (cycle === 0 && drawn === firstPassAfter && drawn < steps.length) settleFirstPass?.()
    }
  }

  const drive = async (): Promise<void> => {
    try {
      await runPass(0)
    } catch (error) {
      failFirstPass?.(error)
      return
    }
    settleFirstPass?.()
    if (deps.loop === false || steps.length === 0) return

    let cycle = 1
    while (!deps.cancelled()) {
      await runPass(cycle)
      cycle += 1
    }
  }

  void drive().catch(() => {
    // 배경 순환에는 기다리는 사람이 없다. 첫 바퀴의 오류만 호출 측으로 올라간다.
  })

  return {
    firstPass,
    skip: () => {
      skipToken += 1
      wake?.()
    },
  }
}

/**
 * 릴 밖 문구의 기본형. 렌더러는 이제 릴 위에 아무 글자도 찍지 않는다.
 * 허브가 `winLine` 이벤트로 문구를 만들기 전에 쓸 수 있는 폴백이다.
 *
 * 이름 자리에는 그룹 배당이면 그룹 id(`anybar` 등), 아니면 심볼 id가 온다.
 * 렌더러는 번역을 모르므로 id를 그대로 쓴다. 사람이 읽을 이름은 허브가 넣는다.
 *
 * ways 승리에는 라인 번호가 없으므로 `{심볼} × {경로 수} ways`로 바꿔 찍는다.
 */
export function defaultLineLabel(win: WinLine): string {
  if (isWaysWin(win)) return defaultWaysLabel(win)
  const name = win.group ?? win.symbol
  return `Line ${win.line + 1} · ${name} · ${win.win.toLocaleString('en-US')}`
}

/**
 * `showWins`의 옵션을 연출 계획 옵션으로 옮긴다.
 *
 * 손으로 옮기다 `features`를 빠뜨리면 스캐터 링도 피처 단계도 조용히 사라진다.
 * 실제로 그런 적이 있어서 이 한 줄을 따로 떼어 테스트한다.
 */
export function presentationOptionsFor(
  opts:
    | {
        totalBet?: number
        paid?: boolean
        features?: readonly FeatureTrigger[]
        presentation?: 'full' | 'brief'
        mode?: 'standard' | 'cascade'
      }
    | undefined,
  reducedMotion: boolean,
  speed?: SpinSpeed,
): PresentationOptions {
  const options: PresentationOptions = { reducedMotion }
  if (opts?.totalBet !== undefined) options.totalBet = opts.totalBet
  if (opts?.paid !== undefined) options.paid = opts.paid
  if (opts?.features !== undefined) options.features = opts.features
  if (opts?.presentation !== undefined) options.presentation = opts.presentation
  if (opts?.mode !== undefined) options.mode = opts.mode
  if (speed !== undefined) options.speed = speed
  return options
}

/**
 * `showWins` 옵션이 순환을 원하는지. 기본은 순환(true)이다.
 *
 * `presentation: 'brief'`는 언제나 한 바퀴다 — `loop`를 함께 넘겨도 무시한다(계약 그대로).
 * `presentationOptionsFor`와 같은 이유로 한 줄이지만 따로 떼어 둔다: 여기가 틀리면 오토스핀이
 * 짧은 연출을 무한히 반복하며 다음 판을 영영 걸지 않는다.
 */
export function shouldLoopPresentation(
  opts: { loop?: boolean; presentation?: 'full' | 'brief'; mode?: 'standard' | 'cascade' } | undefined,
): boolean {
  if (opts?.presentation === 'brief') return false
  // 연쇄 모드는 끝난 판에서 지난 단계를 되짚지 않는다. 한 바퀴(A·피처)로 끝난다.
  if (opts?.mode === 'cascade') return false
  return opts?.loop !== false
}

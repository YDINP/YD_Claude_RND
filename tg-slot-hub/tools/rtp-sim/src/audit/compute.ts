import { MAX_ENUMERATION_COMBOS, computeExactRtp, getBetUnit } from '@tgslot/slot-engine'
import type { GameMath } from '@tgslot/slot-engine'
import { analyzeDistribution, buildFeatureReport, canEnumerate, resolveMethod } from './distribution.js'
import { runMonteCarlo } from './mc.js'
import { coinRespinGates } from './coinRespinStats.js'
import { rouletteGates } from './rouletteStats.js'
import { forgeGates } from './forgeStats.js'
import { gardenGates } from './gardenStats.js'
import { frostGates } from './frostStats.js'
import { pegBoardGates } from './pegBoardStats.js'
import { cardGates } from './cardStats.js'
import { turnBoxGates } from './turnBoxStats.js'
import { Z95 } from './stats.js'
import { readGroups } from './groups.js'
import { jackpotAccounting, readManifestExtras } from './jackpot.js'
import { DEFAULT_MC_SAMPLE_SPINS, DEFAULT_SAMPLE_SPINS } from './sampleDistribution.js'
import { DEFAULT_RUIN_SPINS, DEFAULT_RUIN_START_MULTIPLE, DEFAULT_RUIN_TRIALS, simulateRuin } from './ruin.js'
import { agreementVerdict, pp, requiredAuditSpins } from './stats.js'
import type {
  AgreementVerdict,
  AuditOptions,
  AuditResult,
  BetLevelRow,
  BoardReport,
  CascadeReport,
  DistributionMethod,
  DistributionReport,
  FeatureReport,
  GateRow,
  JackpotAccounting,
  ManifestExtras,
  MonteCarloResult,
  McAggregate,
  RuinReport,
} from './types.js'

/** 목표 RTP 허용 오차 (±0.5%p). CI 게이트(`games.test.ts`)와 같은 값. */
export const RTP_TOLERANCE = 0.005
export const MIN_HIT_RATE = 0.1
export const MAX_HIT_RATE = 0.6
/** 기여도 합계와 전체 RTP가 같다고 볼 오차. */
export const SUM_EPSILON = 1e-9

/**
 * 최대 배수 하한. 릴이 많아질수록 배당은 라인 수로 쪼개져 한 스핀의 최대 배수가 작아진다.
 * 3릴 클래식은 100x를 넘겨야 하지만 5릴 20라인에 같은 잣대를 대면 구조적으로 실패한다.
 * `manifest.maxWinTarget`이 있으면 그 값이 우선이다.
 */
export const MIN_MAX_WIN_MULTIPLIER = 100
export const MIN_MAX_WIN_MULTIPLIER_5REEL = 50
export const WIDE_REEL_THRESHOLD = 5

export const DEFAULT_AUDIT_SPINS = 2_000_000
export const DEFAULT_AUDIT_SEED = '42'

/** 감사 스핀 수. 명시값 > manifest.auditSpins > 기본값 순. */
export function pickAuditSpins(requested: number | null, manifestJson: unknown): number {
  if (requested !== null) return requested
  return readManifestExtras(manifestJson)?.auditSpins ?? DEFAULT_AUDIT_SPINS
}

/**
 * 몬테카를로로 RTP를 낼 때 요구하는 정밀도. 95% 신뢰구간 반폭이 이보다 넓으면
 * "목표에 들어왔다"는 말 자체가 성립하지 않으므로 표본 부족으로 떨어뜨린다.
 */
export const MAX_CI95_HALF_WIDTH = 0.002

/** 연쇄 게이트. 한 단계 뒤 다음 단계가 이어질 확률, 첫 클러스터 뒤 평균 단계 수, 상한 도달률. */
export const MAX_CONTINUE_PROBABILITY = 0.55
export const MAX_MEAN_CASCADES = 2.5
export const MAX_CASCADE_CAP_RATE = 0.0001

/**
 * 몬테카를로 게임의 베팅 레벨별 검증에 쓰는 스핀 수.
 *
 * 레벨마다 전체 검수(2천5백만)를 다시 돌릴 수는 없다. 대신 판정을 표본에 맞춘다 —
 * 아래 `betLevelPasses`를 볼 것. 스핀을 줄이면 신뢰구간이 넓어져 판정이 느슨해질 뿐,
 * 없는 근거로 실패시키지는 않는다.
 */
export const BET_LEVEL_MC_SPINS = 2_000_000

function pct(value: number, digits = 4): string {
  return `${(value * 100).toFixed(digits)}%`
}

/** 이 게임에 적용할 최대 배수 하한. */
export function maxWinThreshold(math: GameMath, extras: ManifestExtras | null): number {
  const declared = extras?.maxWinTarget
  if (declared !== undefined && declared > 0) return declared
  return math.reels >= WIDE_REEL_THRESHOLD ? MIN_MAX_WIN_MULTIPLIER_5REEL : MIN_MAX_WIN_MULTIPLIER
}

/**
 * 베팅 레벨별 RTP. 게이트가 "모든 레벨"을 요구하므로 전부 돈다.
 * 해석 모드에서는 레벨마다 표본을 다시 돌리지 않는다 (RTP는 표본과 무관하게 정확하다).
 */
export interface BetLevelOptions {
  /** 몬테카를로 모델에서 레벨마다 돌릴 스핀 수. */
  spins?: number
  seed?: string
  /** 방법을 직접 지정한다. 지정하지 않으면 모델에서 판단한다. */
  method?: DistributionMethod
  onProgress?: (ratio: number) => void
}

/**
 * 베팅 레벨별 RTP. 게이트가 "모든 레벨"을 요구하므로 전부 돈다.
 *
 * - 전수·해석 모델은 닫힌 식이라 레벨마다 즉시 나온다.
 * - 몬테카를로 모델은 **레벨마다 따로 돌린다**. RTP가 베팅액과 무관하다는 보장이 없고,
 *   지급 반올림이나 캡이 레벨에 따라 다르게 물릴 수 있기 때문이다.
 *   전체 검수보다 작은 스핀 수를 쓰되 판정은 같은 ±0.5%p를 쓴다.
 */
export function auditBetLevels(
  math: GameMath,
  onProgressOrOptions?: ((ratio: number) => void) | BetLevelOptions,
): BetLevelRow[] {
  const options: BetLevelOptions =
    typeof onProgressOrOptions === 'function' ? { onProgress: onProgressOrOptions } : (onProgressOrOptions ?? {})
  const method = options.method ?? resolveMethod(math, math.betLevels[0] ?? math.paylines.length)
  const exactDistribution = method === 'enumerate'
  const spins = options.spins ?? BET_LEVEL_MC_SPINS
  const seed = options.seed ?? DEFAULT_AUDIT_SEED
  const rows: BetLevelRow[] = []

  math.betLevels.forEach((totalBet, index) => {
    if (method === 'monte-carlo') {
      const run = runMonteCarlo(math, totalBet, spins, `${seed}:level-${totalBet}`, { points: 1 })
      rows.push(betLevelRowFromRun(math, totalBet, run))
    } else {
      const report = computeExactRtp(math, totalBet, { sampleSpins: 0 })
      const delta = report.rtp - math.rtpTarget
      rows.push({
        totalBet,
        betPerLine: getBetUnit(math, totalBet),
        rtp: report.rtp,
        hitRate: exactDistribution ? report.hitRate : null,
        maxWinMultiplier: exactDistribution ? report.maxWinMultiplier : null,
        method,
        ci95HalfWidth: null,
        delta,
        pass: Math.abs(delta) <= RTP_TOLERANCE,
      })
    }
    onProgress(options, (index + 1) / math.betLevels.length)
  })
  return rows
}

/** 몬테카를로로 잰 레벨 한 줄. 샤드로 나눠 돌린 뒤 합친 집계도 같은 판정을 받는다. */
export function betLevelRowFromRun(math: GameMath, totalBet: number, run: McAggregate): BetLevelRow {
  const halfWidth = Z95 * (run.stdDev / Math.sqrt(run.spins))
  const delta = run.rtp - math.rtpTarget
  return {
    totalBet,
    betPerLine: getBetUnit(math, totalBet),
    rtp: run.rtp,
    hitRate: run.hitRate,
    maxWinMultiplier: run.maxWin / totalBet,
    method: 'monte-carlo',
    ci95HalfWidth: halfWidth,
    delta,
    pass: betLevelPasses(delta, halfWidth),
  }
}

function onProgress(options: BetLevelOptions, ratio: number): void {
  options.onProgress?.(ratio)
}

/**
 * 표본으로 잰 베팅 레벨을 통과시킬지.
 *
 * 고정 오차 ±0.5%p로 자르면 안 된다. 50만 스핀에서 신뢰구간 반폭은 1.4%p라
 * 0.9%p 벗어난 추정값도 순수한 표본 오차로 흔히 나온다. 그것을 실패로 세우면
 * 게이트가 무작위로 깜빡인다 (실제로 sheriff-sixgun에서 3개 레벨이 그렇게 떨어졌다).
 *
 * 그래서 "목표를 벗어났다는 **근거**가 있는가"로 묻는다. 허용 오차에 그 레벨 자신의
 * 신뢰구간을 더한 것보다 멀면, 표본 오차만으로는 설명되지 않으므로 실패다.
 */
export function betLevelPasses(delta: number, ci95HalfWidth: number | null): boolean {
  const allowance = RTP_TOLERANCE + (ci95HalfWidth ?? 0)
  return Math.abs(delta) <= allowance
}

export interface GateInput {
  math: GameMath
  extras: ManifestExtras | null
  distribution: DistributionReport
  betLevels: BetLevelRow[]
  agreement: AgreementVerdict
  jackpot: JackpotAccounting | null
}

/**
 * 몬테카를로 RTP 판정 모드.
 *
 * - `ci` — 빠른 1차 관문. 40만 스핀으로 몇 초 안에 돈다. 규칙은 카탈로그의
 *   `|rtp-target| <= max(0.5%p, 3xSE)`. 표본이 거칠수록 허용 오차가 넓어지므로
 *   **크게 어긋난 모델만** 잡는다. 이걸 통과했다고 "목표를 맞췄다"고 말할 수 없다.
 * - `audit` — 정식 감사. 2천5백만 스핀 이상으로 돌리고 거리와 정밀도를 함께 본다.
 *   최종 판정은 여기서만 나오며 근거는 커밋된 리포트에 남는다.
 */
export type McGateMode = 'ci' | 'audit'

export interface McMeasurement {
  rtp: number
  target: number
  /** 스핀당 지급 배수의 표본표준편차 / sqrt(n). 엔진의 `monteCarlo.stdErr`. */
  stdErr: number
}

/** 몬테카를로 RTP 수용 판정. 게이트 테스트와 검수 리포트가 이 함수 하나를 공유한다. */
export interface McAcceptance {
  mode: McGateMode
  /** 목표와의 거리가 이 모드의 허용 오차 안인가. */
  withinTarget: boolean
  /** 신뢰구간이 판정할 수 있을 만큼 좁은가. `ci` 모드에서는 요구하지 않으므로 항상 true. */
  precise: boolean
  pass: boolean
  /** 이 모드가 적용한 거리 허용 오차. */
  tolerance: number
  ci95HalfWidth: number
  delta: number
}

/**
 * 몬테카를로로 낸 RTP를 받아들일지 정한다. 두 관문이 이 함수 하나를 나눠 쓴다.
 *
 * 규칙을 두 곳에 따로 적으면 CI는 통과하는데 리포트는 실패하는(또는 그 반대) 상태가 생긴다.
 * 그래서 분기는 `mode` 하나로만 두고, 어느 규칙이 적용됐는지 결과에 실어 보낸다.
 */
export function acceptMonteCarloRtp(measurement: McMeasurement, mode: McGateMode): McAcceptance {
  const { rtp, target, stdErr } = measurement
  const delta = rtp - target
  const ci95HalfWidth = Z95 * stdErr

  if (mode === 'ci') {
    // 표본이 거칠면 허용 오차가 넓어진다. 정밀도는 따로 묻지 않는다.
    const tolerance = Math.max(RTP_TOLERANCE, 3 * stdErr)
    const withinTarget = Math.abs(delta) <= tolerance
    return { mode, withinTarget, precise: true, pass: withinTarget, tolerance, ci95HalfWidth, delta }
  }

  const withinTarget = Math.abs(delta) <= RTP_TOLERANCE
  const precise = ci95HalfWidth <= MAX_CI95_HALF_WIDTH
  return {
    mode,
    withinTarget,
    precise,
    pass: withinTarget && precise,
    tolerance: RTP_TOLERANCE,
    ci95HalfWidth,
    delta,
  }
}

/**
 * RTP 게이트. 방법에 따라 요구 조건이 다르다.
 *
 * 전수·해석은 RTP가 정확값이라 목표와의 거리만 본다.
 * 몬테카를로는 RTP 자체가 추정이므로 **거리와 정밀도를 함께** 본다.
 * 신뢰구간이 넓으면 "목표 안에 있다"는 주장이 성립하지 않기 때문에 표본 부족으로 떨어뜨린다.
 */
export function rtpGate(
  math: GameMath,
  distribution: DistributionReport,
  delta: number,
  methodLabel: string,
): GateRow {
  const withinTarget = Math.abs(delta) <= RTP_TOLERANCE
  const label = `${methodLabel} RTP가 목표 ${pct(math.rtpTarget, 2)} ± 0.5%p 안`

  if (distribution.method !== 'monte-carlo') {
    return { label, pass: withinTarget, detail: `${pct(distribution.rtp)} (${pp(delta)})` }
  }

  const precision = distribution.precision
  if (precision === null) {
    return {
      label: `${label} + 95% CI 반폭 ≤ 0.2%p`,
      pass: false,
      detail: '표본 부족: 신뢰구간이 기록되지 않았다',
    }
  }

  const verdict = acceptMonteCarloRtp(
    { rtp: distribution.rtp, target: math.rtpTarget, stdErr: precision.stdErr },
    'audit',
  )
  const detail =
    `${pct(distribution.rtp)} (${pp(delta)}), 95% CI ±${(precision.ci95HalfWidth * 100).toFixed(3)}%p` +
    ` / ${precision.spins.toLocaleString('en-US')} 스핀, 시드 ${precision.seed}` +
    (verdict.precise ? '' : ' — 표본 부족')
  return { label: `${label} + 95% CI 반폭 ≤ 0.2%p`, pass: verdict.pass, detail }
}

/** 리포트 맨 위에 오는 합격/불합격 목록. */
export function buildGates(input: GateInput): GateRow[] {
  const { math, extras, distribution, betLevels, agreement, jackpot } = input
  const delta = distribution.rtp - math.rtpTarget
  const histogramSum = distribution.histogram.reduce((acc, row) => acc + row.probability, 0)
  const failedLevels = betLevels.filter((row) => !row.pass)
  const threshold = maxWinThreshold(math, extras)
  const methodLabel =
    distribution.method === 'enumerate' ? '전수 조사' : distribution.method === 'analytic' ? '해석적' : '몬테카를로'

  const gates: GateRow[] = [rtpGate(math, distribution, delta, methodLabel)]
  gates.push(
    {
      label:
        distribution.method === 'monte-carlo'
          ? '모든 베팅 레벨이 목표 ± 0.5%p + 자기 신뢰구간 안'
          : '모든 베팅 레벨에서 목표 ± 0.5%p 안',
      pass: failedLevels.length === 0,
      detail:
        failedLevels.length === 0
          ? `${betLevels.length}개 레벨 전부 통과`
          : `이탈: ${failedLevels.map((row) => `${row.totalBet}(${pp(row.delta)})`).join(', ')}`,
    },
    {
      label: `적중률 ${pct(MIN_HIT_RATE, 0)}~${pct(MAX_HIT_RATE, 0)}`,
      pass: distribution.hitRate > MIN_HIT_RATE && distribution.hitRate < MAX_HIT_RATE,
      detail: `${pct(distribution.hitRate)}${distribution.estimated ? ' (표본 추정)' : ''}`,
    },
    {
      label: `최대 배수 ${threshold}x 이상 (${math.reels}릴${extras?.maxWinTarget === undefined ? '' : ', manifest 지정'})`,
      pass: distribution.maxWinMultiplier >= threshold,
      detail: `${distribution.maxWinMultiplier.toFixed(2)}x${distribution.estimated ? ' (표본 관측)' : ''}`,
    },
    {
      // 몬테카를로 모델에서는 분포도 표본이라 "다른 시드로 다시 돌려도 같은 답이 나오는가"를 재는 셈이다.
      label:
        distribution.method === 'monte-carlo'
          ? '독립 몬테카를로 재현이 3 표준오차 안에서 일치'
          : `몬테카를로가 ${methodLabel} 값과 3 표준오차 안에서 일치`,
      pass: agreement.pass,
      detail: `차이 ${pp(agreement.diff)} / 임계 ±${(agreement.threshold * 100).toFixed(3)}%p`,
    },
  )

  if (!distribution.estimated) {
    const symbolSum = distribution.symbols.reduce((acc, row) => acc + row.rtp, 0)
    gates.push({
      label: '심볼별 기여 합계 = 전체 RTP',
      pass: Math.abs(symbolSum - distribution.rtp) < SUM_EPSILON,
      detail: `차이 ${Math.abs(symbolSum - distribution.rtp).toExponential(2)}`,
    })
  }

  gates.push({
    label: '배수 분포 확률 합계 = 1',
    pass: Math.abs(histogramSum - 1) < SUM_EPSILON,
    detail: `합계 ${histogramSum.toFixed(12)}`,
  })

  if (distribution.method === 'monte-carlo' && extras?.auditSpins !== undefined && distribution.precision !== null) {
    const precision = distribution.precision
    const sigma = precision.stdErr * Math.sqrt(precision.spins)
    const needed = requiredAuditSpins(sigma)
    gates.push({
      label: '정식 감사 스핀 수 n ≥ n* = ⌈(1.96·σ̂·1.1/0.002)²⌉',
      pass: precision.spins >= needed,
      detail: `n ${precision.spins.toLocaleString('en-US')} / n* ${needed.toLocaleString('en-US')} (σ̂ ${sigma.toFixed(4)}, manifest.auditSpins ${extras.auditSpins.toLocaleString('en-US')})`,
    })
  }

  if (distribution.cascade !== undefined) gates.push(...cascadeGates(distribution.cascade))
  if (distribution.coinRespin !== undefined) gates.push(...coinRespinGates(distribution.coinRespin))
  if (distribution.board !== undefined) gates.push(...boardGates(distribution.board))
  if (distribution.roulette !== undefined) gates.push(...rouletteGates(distribution.roulette))
  if (distribution.forge !== undefined) gates.push(...forgeGates(distribution.forge))
  if (distribution.garden !== undefined) gates.push(...gardenGates(distribution.garden))
  if (distribution.frost !== undefined) gates.push(...frostGates(distribution.frost))
  if (distribution.pegBoard !== undefined) gates.push(...pegBoardGates(distribution.pegBoard))
  if (distribution.card !== undefined) gates.push(...cardGates(distribution.card))
  if (distribution.turnBox !== undefined) gates.push(...turnBoxGates(distribution.turnBox))

  if (jackpot !== null) {
    gates.push({
      label:
        jackpot.target === null
          ? '잭팟 총 RTP (목표 미지정)'
          : `잭팟 포함 총 RTP가 목표 ${pct(jackpot.target, 2)} ± 0.5%p 안`,
      pass: jackpot.pass ?? true,
      detail:
        jackpot.delta === null
          ? `${pct(jackpot.totalRtp)} (기본 ${pct(jackpot.baseRtp)} + 기여 ${pct(jackpot.contribution)})`
          : `${pct(jackpot.totalRtp)} (${pp(jackpot.delta)})`,
    })
  }

  return gates
}

/** 연쇄·주문 카드 게이트. 계획 §3 M3. */
export function cascadeGates(cascade: CascadeReport): GateRow[] {
  const gates: GateRow[] = [
    {
      label: `연쇄 지속 확률 P(지속) ≤ ${MAX_CONTINUE_PROBABILITY}`,
      pass: cascade.continueProbability <= MAX_CONTINUE_PROBABILITY,
      detail: `${cascade.continueProbability.toFixed(4)} (유료 스핀, 단계 합산)`,
    },
    {
      label: `평균 연쇄 ≤ ${MAX_MEAN_CASCADES}`,
      pass: cascade.meanCascades <= MAX_MEAN_CASCADES,
      detail: `${cascade.meanCascades.toFixed(4)} (첫 클러스터가 터진 유료 스핀 기준)`,
    },
    {
      label: `maxCascades(${cascade.maxCascades}) 도달 < ${pct(MAX_CASCADE_CAP_RATE, 2)}`,
      pass: cascade.maxCascadesHitRate < MAX_CASCADE_CAP_RATE,
      detail: `${pct(cascade.maxCascadesHitRate, 6)} (${cascade.maxCascadesHits.toLocaleString('en-US')}스핀)`,
    },
  ]
  const orders = cascade.orders
  if (orders === null) return gates
  const roundSum = cascade.breakdown.orderPrize + cascade.breakdown.roundClusters
  gates.push(
    {
      label: `주문 라운드 길이 ≤ ${orders.longestAllowed} (위반 0건)`,
      pass: orders.overLength === 0 && orders.rounds > 0,
      detail: `최장 ${orders.maxLength}스핀, 위반 ${orders.overLength}건 / ${orders.rounds.toLocaleString('en-US')}라운드`,
    },
    {
      label: '주문 카드 종류별 완료율이 리포트에 있다',
      pass: orders.byKind.length > 0 && orders.byKind.every((row) => row.dealt > 0),
      detail: orders.byKind.map((row) => `${row.kind} ${pct(row.rate, 1)}`).join(', '),
    },
    {
      label: '상품 몫 + 라운드 클러스터 몫 = 라운드 몫',
      pass: Math.abs(roundSum - cascade.breakdown.round) < SUM_EPSILON,
      detail: `${pct(cascade.breakdown.orderPrize)} + ${pct(cascade.breakdown.roundClusters)} = ${pct(roundSum)} / 라운드 ${pct(cascade.breakdown.round)}`,
    },
  )
  return gates
}

/** 말판 보너스 게이트. 기획서 §5-3 «말판» 줄. */
export function boardGates(board: BoardReport): GateRow[] {
  const endSum = board.ends.reduce((sum, row) => sum + row.probability, 0)
  const diff = board.meanPayout - board.exactMean
  return [
    {
      label: `최장 던지기 ≤ maxThrows(${board.maxThrows}) (위반 0건)`,
      pass: board.overMaxThrows === 0 && board.boards > 0,
      detail: `최장 ${board.longestThrows}번, 위반 ${board.overMaxThrows}건 / ${board.boards.toLocaleString('en-US')}판`,
    },
    {
      label: '말판 평균 지급(MC)이 DP 정확값과 3 표준오차 안',
      pass: Math.abs(diff) <= 3 * board.stdErr,
      detail: `MC ${board.meanPayout.toFixed(3)}x / DP ${board.exactMean.toFixed(3)}x (차 ${diff.toFixed(3)}, 3SE ${(3 * board.stdErr).toFixed(3)})`,
    },
    {
      label: `관측 최대 말판 지급 ≤ maxWin(${board.maxWin}x)`,
      pass: board.overMaxWin === 0 && board.maxPayout <= board.maxWin,
      detail: `관측 최대 ${board.maxPayout}x, DP 최대 ${board.exactMax}x`,
    },
    {
      label: '종료 사유 비율 합 = 1 (리포트에 있다)',
      pass: Math.abs(endSum - 1) < SUM_EPSILON,
      detail: board.ends.map((row) => `${row.end} ${pct(row.probability, 2)}`).join(', '),
    },
    {
      label: 'winCapped 도달 0건 (구조상 캡에 닿지 않는다)',
      pass: board.winCappedSpins === 0,
      detail: `${board.winCappedSpins.toLocaleString('en-US')}스핀`,
    },
  ]
}

/** 따로 계산해 둔 검수 조각들. GUI는 분포(전수/표본)와 몬테카를로를 나눠 돌린다. */
export interface AuditParts {
  distribution: DistributionReport
  betLevels: BetLevelRow[]
  mc: MonteCarloResult
  ruin: RuinReport
}

/**
 * 이미 계산된 조각들을 리포트 한 덩어리로 묶는다.
 * CLI와 GUI가 게이트 판정·요약 구성을 한 곳에서만 하도록 `runAudit`도 이 함수를 거친다.
 */
export function composeAuditResult(
  math: GameMath,
  manifestJson: unknown,
  options: Pick<AuditOptions, 'totalBet' | 'spins' | 'seed' | 'generatedAt'> & { shards?: number },
  parts: AuditParts,
): AuditResult {
  const { totalBet, spins, seed } = options
  const extras: ManifestExtras | null = readManifestExtras(manifestJson)
  const { distribution, betLevels, mc, ruin } = parts
  const agreement = agreementVerdict(mc, distribution.rtp)
  const jackpot = jackpotAccounting(distribution.rtp, extras)
  const features: FeatureReport | null = buildFeatureReport(math, distribution)

  return {
    generatedAt: (options.generatedAt ?? new Date()).toISOString(),
    game: {
      id: math.id,
      nameKo: extras?.nameKo ?? null,
      nameEn: extras?.nameEn ?? null,
      reels: math.reels,
      rows: math.rows,
      lines: math.paylines.length,
      payModel: math.payModel ?? 'lines',
      betLevels: [...math.betLevels],
      stripLengths: math.strips.map((strip) => strip.length),
      symbolCount: math.symbols.length,
      rtpTarget: math.rtpTarget,
      volatility: math.volatility,
      groups: readGroups(math),
    },
    manifest: extras,
    options: { totalBet, spins, seed, ...(options.shards === undefined ? {} : { shards: options.shards }) },
    distribution,
    features,
    betLevels,
    mc,
    agreement,
    ruin,
    jackpot,
    gates: buildGates({ math, extras, distribution, betLevels, agreement, jackpot }),
  }
}

/**
 * 검수 전체를 한 번에 돈다. 순수 계산만 하므로 CLI와 브라우저(Web Worker) 양쪽에서 같은 결과를 낸다.
 * 조합이 500만을 넘는 모델은 전수 조사 대신 해석적 RTP + 고정 시드 표본으로 간다.
 * @param manifestJson manifest.json 원본. 없으면 null.
 */
export function runAudit(math: GameMath, manifestJson: unknown, options: AuditOptions): AuditResult {
  const { totalBet, spins, seed } = options
  const progress = options.onProgress
  const method = resolveMethod(math, totalBet, { maxCombos: options.maxCombos, forceMethod: options.forceMethod })
  const phase =
    method === 'enumerate' ? '전수 조사' : method === 'analytic' ? '해석적 계산 + 표본' : '몬테카를로 표본'

  // 표본 수를 지정하지 않으면 방법에 맡긴다. 몬테카를로 모델은 정밀도 게이트 때문에
  // 훨씬 큰 표본이 필요하므로 여기서 2백만으로 못박으면 항상 "표본 부족"으로 떨어진다.
  /*
   * 몬테카를로 모델에서는 이 표본이 곧 RTP 측정이다. 그래서 `--spins`(options.spins)를
   * 그대로 받아들인다 — 사용자가 "스핀 수"라고 말할 때 뜻하는 것이 이 값이기 때문이다.
   * 해석 모델에서 `--spins`는 교차 검증용 몬테카를로이고 분포 표본과 별개다.
   */
  const defaultSampleSpins =
    method === 'monte-carlo' ? Math.max(spins, DEFAULT_MC_SAMPLE_SPINS) : DEFAULT_SAMPLE_SPINS
  const distribution = analyzeDistribution(math, totalBet, {
    sampleSpins: options.sampleSpins ?? defaultSampleSpins,
    sampleSeed: seed,
    maxCombos: options.maxCombos,
    forceMethod: method,
    onProgress: (ratio) => progress?.(phase, ratio),
  })

  const betLevels = auditBetLevels(math, {
    method,
    seed,
    spins: options.betLevelSpins ?? BET_LEVEL_MC_SPINS,
    onProgress: (ratio) => progress?.('베팅 레벨별 RTP', ratio),
  })

  const mc = runMonteCarlo(math, totalBet, spins, seed, {
    onProgress: (ratio) => progress?.('몬테카를로', ratio),
  })

  progress?.('파산 확률 시뮬', 0)
  const ruin: RuinReport = simulateRuin(math, totalBet, seed, {
    trials: options.ruinTrials ?? DEFAULT_RUIN_TRIALS,
    spins: options.ruinSpins ?? DEFAULT_RUIN_SPINS,
    startMultiple: options.ruinStartMultiple ?? DEFAULT_RUIN_START_MULTIPLE,
  })
  progress?.('파산 확률 시뮬', 1)

  return composeAuditResult(math, manifestJson, options, { distribution, betLevels, mc, ruin })
}

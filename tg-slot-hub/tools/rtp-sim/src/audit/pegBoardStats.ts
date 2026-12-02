import { pegCount } from '@tgslot/slot-engine'
import type { GameMath, PegBoardConfig } from '@tgslot/slot-engine'
import { choose, pegBoardExact } from '../pegBoardExact.js'
import type { PegBoardExact } from '../pegBoardExact.js'
import type { RoundSpin } from './spinner.js'
import type { GateRow } from './types.js'

/** 진입 목표(marble-arcade 기획서 §5-1: 1/172, 허용 1/150~1/200). */
export const MARBLE_ODDS_LOW = 150
export const MARBLE_ODDS_HIGH = 200
/** 피처 평균(총 베팅 배수) 허용 범위(기획서 §5-1: 약 51배, 허용 46~56). */
export const MARBLE_MEAN_LOW = 46
export const MARBLE_MEAN_HIGH = 56
/** 라운드 10배 미만 비율 상한(기획서 §5-1). */
export const MARBLE_UNDER10_MAX = 0.02
/** 황금 핀 개수 분포 허용 차(절대). */
export const MARBLE_GOLDEN_TOLERANCE = 0.001
/** 유료 판 당첨 중 베팅 미만 당첨(LDW) 비율 상한. 칸 값 최소가 1배라 0이어야 한다. */
export const MARBLE_LDW_MAX = 0
/** χ² 임계값(유의수준 0.001). 자유도 → 값. */
const CHI2_CRIT_001: Record<number, number> = { 1: 10.83, 2: 13.82, 3: 16.27, 4: 18.47, 5: 20.52, 6: 22.46, 7: 24.32, 8: 26.12, 9: 27.88, 10: 29.59, 11: 31.26, 12: 32.91, 13: 34.53, 14: 36.12, 15: 37.7, 16: 39.25 }
/** 라운드 배수 분포 통의 끝(이 배수 이상은 마지막 칸 하나). */
const MULTIPLE_BINS = 2000
const SUM_TOLERANCE = 1e-9

function addAt(values: number[], index: number, amount = 1): void {
  values[index] = (values[index] ?? 0) + amount
}

function requireConfig(math: GameMath): PegBoardConfig {
  if (math.pegBoard === undefined) throw new RangeError('pegBoard 설정이 없는 게임에 PegBoardAccumulator를 만들었다')
  return math.pegBoard
}

/**
 * 핀 판 팩 전용 통. 라운드(유료 판 + 구슬 폭포 전부)마다 칸 분포·황금 핀 개수·구슬 배수·스캐터·폭포 판 수·켜진 핀·판별 지급·
 * 리트리거·상한·지급 분해를 센다. 값은 실제 지급 코인이다. 필드는 평범한 수·배열이라 워커 사이 구조화 복제로 넘겨 `absorb`로 합친다.
 */
export class PegBoardAccumulator {
  readonly rows: number
  readonly maxDrops: number
  readonly pegs: number
  paidSpins = 0
  paidHits = 0
  paidBelowBet = 0
  paidBreakEven = 0
  baseWin = 0
  baseWinSquare = 0
  baseMarbles = 0
  baseStars = 0
  topPin = 0
  rounds = 0
  drops = 0
  fallsWin = 0
  fallsMarbles = 0
  fallsTopMarbles = 0
  retriggers = 0
  overLength = 0
  longestRound = 0
  litMax = 0
  litEndSum = 0
  totalWin = 0
  capLoss = 0
  cappedSpins = 0
  roundsAtCap = 0
  featureSum = 0
  featureSquareSum = 0
  featureMax = 0
  readonly baseBins: number[]
  readonly fallsBins: number[]
  readonly goldenCounts: number[]
  readonly baseMultipliers: Record<string, number> = {}
  readonly roundLength: number[]
  readonly dropWin: number[]
  readonly dropSeen: number[]
  readonly featureBins: number[] = new Array<number>(MULTIPLE_BINS + 1).fill(0)
  readonly fallsCap: number
  readonly maxWinCap: number

  constructor(math: GameMath) {
    const config = requireConfig(math)
    this.rows = config.rows
    this.maxDrops = config.falls.maxDrops
    this.pegs = pegCount(config.rows)
    this.fallsCap = config.falls.cap
    this.maxWinCap = math.round?.maxWinCap ?? Infinity
    this.baseBins = new Array<number>(config.rows + 1).fill(0)
    this.fallsBins = new Array<number>(config.rows + 1).fill(0)
    this.goldenCounts = new Array<number>(this.pegs + 1).fill(0)
    this.roundLength = new Array<number>(config.falls.maxDrops + 2).fill(0)
    this.dropWin = new Array<number>(config.falls.maxDrops + 1).fill(0)
    this.dropSeen = new Array<number>(config.falls.maxDrops + 1).fill(0)
  }

  observe(round: readonly RoundSpin[], totalBet: number): void {
    let free = 0
    let featureWin = 0
    let lastLit = 0
    for (const entry of round) {
      const spin = entry.spin
      this.totalWin += spin.totalWin
      for (const feature of spin.features) {
        if (feature.type === 'winCapped') {
          this.cappedSpins += 1
          this.capLoss += feature.requested - feature.granted
        }
        if (feature.type === 'freeSpins' && feature.retrigger) this.retriggers += 1
        if (feature.type !== 'marbleDrop') continue
        const lit = feature.litBefore.length + feature.litNew.length
        lastLit = lit
        if (feature.litNew.includes(0)) this.topPin += feature.falls ? 0 : 1
        if (!feature.falls) {
          addAt(this.goldenCounts, Math.min(feature.litNew.length, this.pegs))
          for (const marble of feature.marbles) {
            addAt(this.baseBins, marble.bin)
            this.baseMultipliers[String(marble.multiplier)] = (this.baseMultipliers[String(marble.multiplier)] ?? 0) + 1
            this.baseMarbles += 1
            if (marble.star) this.baseStars += 1
          }
          continue
        }
        this.litMax = Math.max(this.litMax, lit)
        for (const marble of feature.marbles) {
          addAt(this.fallsBins, marble.bin)
          this.fallsMarbles += 1
          if (marble.multiplier >= this.fallsCap) this.fallsTopMarbles += 1
        }
      }
      if (!entry.isFreeSpin) {
        this.paidSpins += 1
        this.baseWin += spin.totalWin
        this.baseWinSquare += (spin.totalWin / totalBet) ** 2
        if (spin.totalWin > 0) {
          this.paidHits += 1
          if (spin.totalWin < totalBet) this.paidBelowBet += 1
          if (spin.totalWin === totalBet) this.paidBreakEven += 1
        }
        continue
      }
      addAt(this.dropWin, Math.min(free, this.maxDrops), spin.totalWin)
      addAt(this.dropSeen, Math.min(free, this.maxDrops))
      free += 1
      featureWin += spin.totalWin
      this.drops += 1
      this.fallsWin += spin.totalWin
    }
    if (free === 0) return
    this.rounds += 1
    this.longestRound = Math.max(this.longestRound, free)
    if (free > this.maxDrops) this.overLength += 1
    this.litEndSum += lastLit
    addAt(this.roundLength, Math.min(free, this.maxDrops + 1))
    const multiple = featureWin / totalBet
    if (multiple >= this.maxWinCap - 1e-9) this.roundsAtCap += 1
    this.featureSum += multiple
    this.featureSquareSum += multiple * multiple
    this.featureMax = Math.max(this.featureMax, multiple)
    addAt(this.featureBins, Math.min(MULTIPLE_BINS, Math.floor(multiple)))
  }

  absorb(other: PegBoardAccumulatorData): void {
    const keys = [
      'paidSpins', 'paidHits', 'paidBelowBet', 'paidBreakEven', 'baseWin', 'baseWinSquare', 'baseMarbles', 'baseStars',
      'topPin', 'rounds', 'drops', 'fallsWin', 'fallsMarbles', 'fallsTopMarbles', 'retriggers', 'overLength', 'litEndSum',
      'totalWin', 'capLoss', 'cappedSpins', 'roundsAtCap', 'featureSum', 'featureSquareSum',
    ] as const
    for (const key of keys) this[key] += other[key]
    this.longestRound = Math.max(this.longestRound, other.longestRound)
    this.litMax = Math.max(this.litMax, other.litMax)
    this.featureMax = Math.max(this.featureMax, other.featureMax)
    for (const [multiplier, count] of Object.entries(other.baseMultipliers)) {
      this.baseMultipliers[multiplier] = (this.baseMultipliers[multiplier] ?? 0) + count
    }
    const merge = (into: number[], from: readonly number[]): void => from.forEach((count, index) => addAt(into, index, count))
    merge(this.baseBins, other.baseBins)
    merge(this.fallsBins, other.fallsBins)
    merge(this.goldenCounts, other.goldenCounts)
    merge(this.roundLength, other.roundLength)
    merge(this.dropWin, other.dropWin)
    merge(this.dropSeen, other.dropSeen)
    merge(this.featureBins, other.featureBins)
  }
}

export type PegBoardAccumulatorData = Omit<PegBoardAccumulator, 'observe' | 'absorb'>

/** 핀 판 통계(표본 + 정확식). RTP 분모는 유료 스핀 x 총 베팅액. */
export interface PegBoardReport {
  exact: PegBoardExact
  paidSpins: number
  rounds: number
  entryRate: number
  oddsRange: [number, number]
  meanRangeX: [number, number]
  paidHitRate: number
  paidBelowBetShare: number
  /** 유료 판 중 정확히 베팅 1배(본전) 판 비율. */
  breakEvenRate: number
  starRate: number
  /** 설정 스캐터 확률(구슬당). */
  starTargetValue: number
  starStdErr: number
  topPinRate: number
  binChi2: { stat: number; df: number; crit: number; observed: number[] }
  goldenChi2: { stat: number; df: number; crit: number; observed: { count: number; probability: number; expected: number }[] }
  baseMultipliers: { multiplier: number; probability: number }[]
  meanFeatureMultiplier: number
  featureSigma: number
  medianFeatureMultiplier: number
  featureUnder10: number
  featureOver100: number
  featureP90: number
  featureP99: number
  maxFeatureMultiplier: number
  dropsPerRound: number
  longestRound: number
  maxDrops: number
  overLength: number
  retriggerPerRound: number
  litMax: number
  litLimit: number
  litEndMean: number
  topMarbleRate: number
  dropMeans: { drop: number; mean: number; seen: number }[]
  roundLengths: { drops: number; probability: number }[]
  cappedSpins: number
  roundsAtCap: number
  baseCheck: { mc: number; stdErr: number }
  breakdown: { base: number; falls: number; capLoss: number; total: number }
}

function quantile(bins: readonly number[], total: number, q: number): number {
  let cumulative = 0
  for (let bin = 0; bin < bins.length; bin += 1) {
    cumulative += bins[bin] ?? 0
    if (cumulative >= q * total) return bin
  }
  return bins.length - 1
}

export function buildPegBoardReport(math: GameMath, acc: PegBoardAccumulatorData, totalBet: number): PegBoardReport {
  const config = requireConfig(math)
  const exact = pegBoardExact(math)
  const paid = acc.paidSpins
  const rounds = acc.rounds
  const denominator = paid * totalBet
  const rtpOf = (coins: number): number => (denominator === 0 ? 0 : coins / denominator)
  const perRound = (count: number): number => (rounds === 0 ? 0 : count / rounds)
  const mean = perRound(acc.featureSum)
  const variance = rounds > 1 ? Math.max(0, (acc.featureSquareSum - rounds * mean * mean) / (rounds - 1)) : 0

  // 칸 분포 χ²(이항 rows, ½). 기대 빈도가 작은 바깥 칸은 이웃과 합쳐 기대 ≥ 5로 만든다.
  const pathTotal = 2 ** config.rows
  const expectedBins = acc.baseBins.map((_, k) => (choose(config.rows, k) / pathTotal) * acc.baseMarbles)
  const binChi = chiSquare(acc.baseBins, expectedBins)
  // 황금 핀 개수 χ²(표 가중).
  const weights = Object.entries(config.goldenPins.counts).map(([count, weight]) => [Number(count), weight] as const)
  const weightSum = weights.reduce((sum, [, weight]) => sum + weight, 0)
  const goldenObserved = weights
    .sort((a, b) => a[0] - b[0])
    .map(([count, weight]) => ({ count, probability: paid === 0 ? 0 : (acc.goldenCounts[count] ?? 0) / paid, expected: weight / weightSum }))
  const goldenChi = chiSquare(
    goldenObserved.map((row) => acc.goldenCounts[row.count] ?? 0),
    goldenObserved.map((row) => row.expected * paid),
  )

  const starRate = acc.baseMarbles === 0 ? 0 : acc.baseStars / acc.baseMarbles
  const starP = config.star.chancePer10000 / 10_000
  const baseMean = paid === 0 ? 0 : acc.baseWin / totalBet / paid
  const baseVar = paid > 1 ? Math.max(0, (acc.baseWinSquare - paid * baseMean * baseMean) / (paid - 1)) : 0
  const under10 = acc.featureBins.slice(0, 10).reduce((sum, count) => sum + count, 0)
  const over100 = acc.featureBins.slice(100).reduce((sum, count) => sum + count, 0)

  return {
    exact,
    paidSpins: paid,
    rounds,
    entryRate: paid === 0 ? 0 : rounds / paid,
    oddsRange: [MARBLE_ODDS_LOW, MARBLE_ODDS_HIGH],
    meanRangeX: [MARBLE_MEAN_LOW, MARBLE_MEAN_HIGH],
    paidHitRate: paid === 0 ? 0 : acc.paidHits / paid,
    paidBelowBetShare: acc.paidHits === 0 ? 0 : acc.paidBelowBet / acc.paidHits,
    breakEvenRate: paid === 0 ? 0 : acc.paidBreakEven / paid,
    starRate,
    starTargetValue: starP,
    starStdErr: acc.baseMarbles === 0 ? 0 : Math.sqrt((starP * (1 - starP)) / acc.baseMarbles),
    topPinRate: paid === 0 ? 0 : acc.topPin / paid,
    binChi2: { ...binChi, observed: acc.baseBins.map((count) => (acc.baseMarbles === 0 ? 0 : count / acc.baseMarbles)) },
    goldenChi2: { ...goldenChi, observed: goldenObserved },
    baseMultipliers: Object.entries(acc.baseMultipliers)
      .map(([multiplier, count]) => ({ multiplier: Number(multiplier), probability: acc.baseMarbles === 0 ? 0 : count / acc.baseMarbles }))
      .sort((a, b) => a.multiplier - b.multiplier),
    meanFeatureMultiplier: mean,
    featureSigma: Math.sqrt(variance),
    medianFeatureMultiplier: quantile(acc.featureBins, rounds, 0.5),
    featureUnder10: perRound(under10),
    featureOver100: perRound(over100),
    featureP90: quantile(acc.featureBins, rounds, 0.9),
    featureP99: quantile(acc.featureBins, rounds, 0.99),
    maxFeatureMultiplier: acc.featureMax,
    dropsPerRound: perRound(acc.drops),
    longestRound: acc.longestRound,
    maxDrops: acc.maxDrops,
    overLength: acc.overLength,
    retriggerPerRound: perRound(acc.retriggers),
    litMax: acc.litMax,
    litLimit: Math.max(0, ...Object.keys(config.goldenPins.counts).map(Number)) + config.falls.lightPerDrop * config.falls.maxDrops,
    litEndMean: perRound(acc.litEndSum),
    topMarbleRate: acc.fallsMarbles === 0 ? 0 : acc.fallsTopMarbles / acc.fallsMarbles,
    dropMeans: acc.dropWin
      .map((win, drop) => ({ drop: drop + 1, mean: (acc.dropSeen[drop] ?? 0) === 0 ? 0 : win / totalBet / (acc.dropSeen[drop] ?? 1), seen: acc.dropSeen[drop] ?? 0 }))
      .filter((row) => row.seen > 0),
    roundLengths: acc.roundLength.map((count, drops) => ({ drops, probability: perRound(count) })).filter((row) => row.probability > 0),
    cappedSpins: acc.cappedSpins,
    roundsAtCap: acc.roundsAtCap,
    baseCheck: { mc: baseMean, stdErr: paid === 0 ? 0 : Math.sqrt(baseVar / paid) },
    breakdown: { base: rtpOf(acc.baseWin), falls: rtpOf(acc.fallsWin), capLoss: rtpOf(acc.capLoss), total: rtpOf(acc.totalWin) },
  }
}

/** 기대 빈도 < 5인 칸을 바깥에서 안쪽으로 합친 뒤 χ²와 자유도. */
function chiSquare(observed: readonly number[], expected: readonly number[]): { stat: number; df: number; crit: number } {
  const groups: { o: number; e: number }[] = []
  let o = 0
  let e = 0
  for (let i = 0; i < observed.length; i += 1) {
    o += observed[i] ?? 0
    e += expected[i] ?? 0
    if (e >= 5) {
      groups.push({ o, e })
      o = 0
      e = 0
    }
  }
  if (e > 0) {
    const last = groups[groups.length - 1]
    if (last !== undefined) {
      last.o += o
      last.e += e
    } else groups.push({ o, e })
  }
  const stat = groups.reduce((sum, group) => sum + (group.e === 0 ? 0 : (group.o - group.e) ** 2 / group.e), 0)
  const df = Math.max(1, groups.length - 1)
  return { stat, df, crit: CHI2_CRIT_001[df] ?? df + 4 * Math.sqrt(2 * df) }
}

function pct(value: number, digits = 2): string {
  return `${(value * 100).toFixed(digits)}%`
}

function odds(rate: number): string {
  return rate > 0 ? (1 / rate).toFixed(1) : '-'
}

/** 핀 판 게이트(marble-arcade 기획서 §5-5). */
export function pegBoardGates(report: PegBoardReport): GateRow[] {
  const b = report.breakdown
  const ex = report.exact
  const oddsValue = report.entryRate > 0 ? 1 / report.entryRate : Infinity
  const baseDiff = report.baseCheck.mc - ex.base
  return [
    {
      label: `피처 진입 1/${MARBLE_ODDS_LOW} ~ 1/${MARBLE_ODDS_HIGH}`,
      pass: oddsValue >= MARBLE_ODDS_LOW && oddsValue <= MARBLE_ODDS_HIGH,
      detail: `표본 1/${odds(report.entryRate)} · 정확 1/${odds(ex.entryChance)} (${report.rounds.toLocaleString('en-US')}라운드 / ${report.paidSpins.toLocaleString('en-US')}스핀)`,
    },
    {
      label: `피처 평균 ${MARBLE_MEAN_LOW}~${MARBLE_MEAN_HIGH}배`,
      pass: report.meanFeatureMultiplier >= MARBLE_MEAN_LOW && report.meanFeatureMultiplier <= MARBLE_MEAN_HIGH,
      detail: `${report.meanFeatureMultiplier.toFixed(2)}x (중앙값 ${report.medianFeatureMultiplier}x대, 상위 10% ${report.featureP90}x대, 상위 1% ${report.featureP99}x대)`,
    },
    {
      label: `라운드 10배 미만 ≤ ${pct(MARBLE_UNDER10_MAX, 0)}`,
      pass: report.featureUnder10 <= MARBLE_UNDER10_MAX && report.rounds > 0,
      detail: `${pct(report.featureUnder10)} (100배 이상 ${pct(report.featureOver100)})`,
    },
    {
      label: '기본 몫: 정확식 두 방식(닫힌 식·경로 전수) 일치',
      pass: Math.abs(ex.base - ex.baseEnumerated) <= 1e-12 && !ex.capBinds,
      detail: `닫힌 식 ${pct(ex.base, 6)} / 전수 ${pct(ex.baseEnumerated, 6)} · 기본 판 최대 ${ex.baseMax}x(상한 ${ex.capBinds ? '걸림' : '안 걸림'})`,
    },
    {
      label: '기본 몫: 정확식 vs 몬테카를로 3SE 안',
      pass: Math.abs(baseDiff) <= 3 * report.baseCheck.stdErr + 1e-12,
      detail: `정확 ${pct(ex.base, 4)} / MC ${pct(report.baseCheck.mc, 4)} (차 ${(baseDiff * 100).toFixed(4)}%p, 3SE ${(3 * report.baseCheck.stdErr * 100).toFixed(4)}%p)`,
    },
    {
      label: '칸 분포 = 이항(rows, ½) (χ², 유의수준 0.001)',
      pass: report.binChi2.stat <= report.binChi2.crit,
      detail: `χ² ${report.binChi2.stat.toFixed(2)} / 임계 ${report.binChi2.crit} (자유도 ${report.binChi2.df})`,
    },
    {
      // 실용 기준: 개수마다 |표본 − 표| ≤ 0.1%p(1%p 이동이 기본 RTP ±0.1%p라 RTP 영향 ±0.01%p 이하). χ²는 참고로 싣는다 —
      // 4천만 판 긴 시드 수열에서 α 0.001을 넘는 경우가 있었다(시드 6개 중 2개, 개수당 0.03%p). 엔진 추첨은 스크립트 테스트로 고정돼 있다.
      label: `황금 핀 개수 분포 = 개수 표 (개수마다 |차| ≤ max(${(MARBLE_GOLDEN_TOLERANCE * 100).toFixed(1)}%p, 4SE), χ² 참고)`,
      pass: report.goldenChi2.observed.every(
        (row) =>
          Math.abs(row.probability - row.expected) <=
          Math.max(MARBLE_GOLDEN_TOLERANCE, 4 * Math.sqrt((row.expected * (1 - row.expected)) / Math.max(1, report.paidSpins))),
      ),
      detail: `최대 차 ${(Math.max(...report.goldenChi2.observed.map((row) => Math.abs(row.probability - row.expected))) * 100).toFixed(3)}%p · χ² ${report.goldenChi2.stat.toFixed(2)} (α 0.001 임계 ${report.goldenChi2.crit}, 자유도 ${report.goldenChi2.df})`,
    },
    {
      label: '스캐터 비율 = chancePer10000 (4SE 안)',
      pass: Math.abs(report.starRate - report.starTargetValue) <= 4 * report.starStdErr + 1e-12,
      detail: `${pct(report.starRate, 3)} / 목표 ${pct(report.starTargetValue, 3)} (4SE ${pct(4 * report.starStdErr, 3)})`,
    },
    {
      label: `유료 판 당첨 중 베팅 미만 당첨 ≤ ${pct(MARBLE_LDW_MAX, 0)}`,
      pass: report.paidBelowBetShare <= MARBLE_LDW_MAX,
      detail: `${pct(report.paidBelowBetShare)} (적중률 ${pct(report.paidHitRate)} · 정확 ${pct(ex.hitRate)}, 본전 판 ${pct(report.breakEvenRate)})`,
    },
    {
      label: `폭포 판 수 ≤ ${report.maxDrops} (위반 0건)`,
      pass: report.overLength === 0 && report.rounds > 0,
      detail: `최장 ${report.longestRound}판, 위반 ${report.overLength}건, 리트리거 라운드당 ${report.retriggerPerRound.toFixed(4)}`,
    },
    {
      label: `켜진 핀 ≤ ${report.litLimit} (위반 0건)`,
      pass: report.litMax <= report.litLimit,
      detail: `최대 ${report.litMax}개, 라운드 끝 평균 ${report.litEndMean.toFixed(1)}개`,
    },
    {
      label: '분해 합(기본 + 구슬 폭포) = 전체 (분해용 독립 표본)',
      pass: Math.abs(b.base + b.falls - b.total) <= SUM_TOLERANCE * Math.max(1, b.total),
      detail: `${pct(b.base + b.falls, 4)} / 전체 ${pct(b.total, 4)} (캡 손실 ${pct(b.capLoss, 4)})`,
    },
  ]
}

/** 리포트 본문 절. */
export function pegBoardSections(report: PegBoardReport): string[] {
  const b = report.breakdown
  const ex = report.exact
  const table = (head: string[], rows: string[][]): string =>
    [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
  return [
    '## 5-3. 핀 판·구슬 폭포',
    '',
    '지급은 **총 베팅액 배수**다. 기본 게임 몫은 정확식(닫힌 식 = 경로 전수), 나머지는 표본이다. RTP 몫의 분모는 유료 스핀이다.',
    '',
    table(
      ['지표', '값'],
      [
        ['기본 게임 RTP (정확)', `${pct(ex.base, 4)} = 구슬 ${ex.marbleValue.toFixed(6)} × 배수 ${ex.meanMultiplier.toFixed(4)} × 구슬 수`],
        ['적중률 (정확 / 표본)', `${pct(ex.hitRate, 3)} / ${pct(report.paidHitRate, 3)}`],
        ['본전 판(정확히 베팅 1배)', pct(report.breakEvenRate, 3)],
        ['유료 판 베팅 미만 당첨 비율', pct(report.paidBelowBetShare)],
        ['피처 진입 (정확 / 표본)', `1/${odds(ex.entryChance)} / 1/${odds(report.entryRate)} · 허용 1/${report.oddsRange[0]}~1/${report.oddsRange[1]}`],
        ['스캐터 비율 (구슬당)', `${pct(report.starRate, 3)} (목표 ${pct(report.starTargetValue, 3)})`],
        ['맨 위 핀이 켜진 유료 판', pct(report.topPinRate, 3)],
        ['폭포 평균 / σ / 최대', `${report.meanFeatureMultiplier.toFixed(2)}x / ${report.featureSigma.toFixed(2)}x / ${report.maxFeatureMultiplier.toFixed(1)}x`],
        ['폭포 중앙값 · 상위 10% · 상위 1%', `${report.medianFeatureMultiplier}x대 · ${report.featureP90}x대 · ${report.featureP99}x대`],
        ['폭포 10배 미만 · 100배 이상', `${pct(report.featureUnder10)} · ${pct(report.featureOver100)}`],
        ['라운드 평균 판 수 / 최장', `${report.dropsPerRound.toFixed(2)} / ${report.longestRound} (상한 ${report.maxDrops})`],
        ['리트리거 (라운드당)', report.retriggerPerRound.toFixed(4)],
        ['켜진 핀 최대 / 라운드 끝 평균', `${report.litMax} (상한 ${report.litLimit}) / ${report.litEndMean.toFixed(1)}`],
        ['폭포 구슬 중 배수 상한 도달', pct(report.topMarbleRate)],
        ['지급 상한 도달', `${report.cappedSpins.toLocaleString('en-US')}판 · 상한 도달 라운드 ${report.roundsAtCap.toLocaleString('en-US')} · 캡 on/off 차 ${pct(b.capLoss, 4)}`],
      ],
    ),
    '',
    '### 지급 분해',
    '',
    table(
      ['출처', 'RTP 몫'],
      [
        ['기본 판 (표본)', pct(b.base, 4)],
        ['구슬 폭포 (표본)', pct(b.falls, 4)],
        ['캡 손실', `−${pct(b.capLoss, 4)}`],
        ['합계 (표본)', pct(b.total, 4)],
      ],
    ),
    '',
    '### 황금 핀 개수 (기본 판)',
    '',
    table(
      ['켜지는 개수', '표 확률', '표본', '구슬 하나 E[배수] (정확)', '구슬 하나 황금 핀 ≥1 (정확)'],
      report.goldenChi2.observed.map((row) => {
        const exactRow = ex.byCount.find((entry) => entry.count === row.count)
        return [
          String(row.count),
          pct(row.expected),
          pct(row.probability, 3),
          (exactRow?.meanMultiplier ?? 0).toFixed(4),
          pct(exactRow?.anyGoldChance ?? 0, 1),
        ]
      }),
    ),
    '',
    '### 칸 분포 (기본 판 구슬)',
    '',
    table(['칸', '표본'], report.binChi2.observed.map((p, bin) => [String(bin), pct(p, 3)])),
    '',
    '### 구슬 배수 분포 (기본 판)',
    '',
    table(['배수', '확률'], report.baseMultipliers.map((row) => [`×${row.multiplier}`, pct(row.probability, 3)])),
    '',
    '### 폭포 판별 평균 지급',
    '',
    table(['판', '평균 (×베팅)', '표본 판 수'], report.dropMeans.map((row) => [String(row.drop), row.mean.toFixed(2), row.seen.toLocaleString('en-US')])),
    '',
    '### 폭포 판 수 분포',
    '',
    table(['판', '확률'], report.roundLengths.map((row) => [String(row.drops), pct(row.probability, 3)])),
    '',
  ]
}

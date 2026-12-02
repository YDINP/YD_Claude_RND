import { expectedWaysMultiplier, getBetPerWay } from '@tgslot/slot-engine'
import type { GameMath } from '@tgslot/slot-engine'
import type { RoundSpin } from './spinner.js'
import type { GateRow } from './types.js'

/** 배수 유지 프리스핀 게이트(turning-toy-box 기획서 §5-5). */
export const TURN_ODDS_LOW = 180
export const TURN_ODDS_HIGH = 220
export const TURN_MEAN_LOW = 68
export const TURN_MEAN_HIGH = 78
export const TURN_UNDER10_MAX = 0.15
export const TURN_RETRIGGER_MAX = 0.03
/** 리포트용 기준(게이트 아님): ×10으로 끝나는 라운드 ≤ 85%, 기본 한 바퀴율 4~6%. */
export const TURN_END_AT_MAX_REPORT = 0.85
const SUM_TOLERANCE = 1e-9
/** 배수 상한(사다리 끝). 이 이상 회전은 «×10 도달»로 센다. */
const MAX_HIST = 20

function addAt(values: number[], index: number, amount: number): void {
  values[index] = (values[index] ?? 0) + amount
}

function bump(map: Map<number, number>, key: number, amount = 1): void {
  map.set(key, (map.get(key) ?? 0) + amount)
}

/**
 * 회전 연쇄 + 배수 유지 프리스핀 팩 전용 통. 라운드(유료 스핀 + 프리스핀)를 하나씩 받는다.
 * 필드는 평범한 수·배열·Map이라 워커 사이 구조화 복제로 넘겨 `absorb`로 합칠 수 있다.
 */
export class TurnBoxAccumulator {
  readonly ladderTop: number
  readonly maxTotal: number
  paidSpins = 0
  paidHits = 0
  paidBelowBet = 0
  baseLine = 0
  baseScatter = 0
  freeLine = 0
  freeScatter = 0
  capLoss = 0
  cappedSpins = 0
  roundsAtCap = 0
  /** 유료 판 회전 수 분포(index = 회전 수, 끝 칸은 MAX_HIST 이상). */
  readonly baseTurns: number[] = new Array<number>(MAX_HIST + 1).fill(0)
  baseLapSpins = 0
  keyDrops = 0
  keyCells = 0
  /** 열쇠가 떨어진 단계 뒤 다음 평가가 당첨이었던 횟수. */
  keyThenWin = 0
  /** 배수별 지급 코인(index = 배수). */
  readonly ladderWin: number[] = []
  /** 단계 0 길 지급(배수 1 기준) 합·제곱합. 유료 / 프리스핀. */
  stepZeroBase = 0
  stepZeroBaseSq = 0
  stepZeroFree = 0
  stepZeroFreeSq = 0
  freeSpins = 0
  retriggers = 0
  rounds = 0
  longestRound = 0
  overLength = 0
  featureSum = 0
  featureSq = 0
  featureMax = 0
  under10 = 0
  over100 = 0
  /** 피처(프리스핀 합) 배수의 정수 내림 히스토그램(중앙값용). 1000 이상은 1000 칸. */
  readonly featureHist = new Map<number, number>()
  /** 라운드 끝 배수 분포(index = 배수). */
  readonly endMultiplier: number[] = []
  /** 배수가 상한에 닿은 프리스핀 번호(1부터). 0 = 끝까지 못 닿음. */
  readonly reachMaxAt = new Map<number, number>()

  constructor(math: GameMath) {
    const config = math.turnBox
    const ladder = math.cascade?.multiplierLadder
    if (config === undefined || ladder === undefined) throw new RangeError('turnBox 설정이 없는 게임에 TurnBoxAccumulator를 만들었다')
    this.ladderTop = ladder[ladder.length - 1] ?? 1
    this.maxTotal = config.freeSpins.maxTotal
  }

  observe(round: readonly RoundSpin[], totalBet: number): void {
    let free = 0
    let featureWin = 0
    let turns = 0
    let reachedAt = 0
    let capped = false
    for (const entry of round) {
      const spin = entry.spin
      const steps = spin.cascades ?? []
      const scatter = spin.scatterWin
      for (const feature of spin.features) {
        if (feature.type === 'winCapped') {
          this.cappedSpins += 1
          this.capLoss += feature.requested - feature.granted
          capped = true
        } else if (feature.type === 'freeSpins' && feature.retrigger) this.retriggers += 1
      }
      steps.forEach((step, k) => {
        addAt(this.ladderWin, step.multiplier, step.stepWin)
        if (step.wildDrop !== undefined) {
          this.keyDrops += 1
          this.keyCells += step.wildDrop.cells.length
          if (k + 1 < steps.length) this.keyThenWin += 1
        }
      })
      const zero = steps[0] === undefined ? 0 : steps[0].stepWin / steps[0].multiplier / totalBet
      if (!entry.isFreeSpin) {
        this.paidSpins += 1
        if (spin.totalWin > 0) this.paidHits += 1
        if (spin.totalWin > 0 && spin.totalWin < totalBet) this.paidBelowBet += 1
        this.baseLine += spin.lineWin
        this.baseScatter += scatter
        addAt(this.baseTurns, Math.min(MAX_HIST, steps.length), 1)
        if (steps.some((step) => step.wildDrop !== undefined)) this.baseLapSpins += 1
        this.stepZeroBase += zero
        this.stepZeroBaseSq += zero * zero
      } else {
        free += 1
        this.freeSpins += 1
        this.freeLine += spin.lineWin
        this.freeScatter += scatter
        featureWin += spin.totalWin
        this.stepZeroFree += zero
        this.stepZeroFreeSq += zero * zero
        turns += steps.length
        if (reachedAt === 0 && turns + 1 >= this.ladderTop) reachedAt = free
      }
    }
    if (free === 0) return
    this.rounds += 1
    if (capped) this.roundsAtCap += 1
    this.longestRound = Math.max(this.longestRound, free)
    if (free > this.maxTotal) this.overLength += 1
    const multiple = featureWin / totalBet
    this.featureSum += multiple
    this.featureSq += multiple * multiple
    this.featureMax = Math.max(this.featureMax, multiple)
    if (multiple < 10) this.under10 += 1
    if (multiple >= 100) this.over100 += 1
    bump(this.featureHist, Math.min(1000, Math.floor(multiple)))
    addAt(this.endMultiplier, Math.min(this.ladderTop, turns + 1), 1)
    bump(this.reachMaxAt, reachedAt)
  }

  absorb(other: TurnBoxAccumulatorData): void {
    const scalars = [
      'paidSpins', 'paidHits', 'paidBelowBet', 'baseLine', 'baseScatter', 'freeLine', 'freeScatter', 'capLoss', 'cappedSpins',
      'roundsAtCap', 'baseLapSpins', 'keyDrops', 'keyCells', 'keyThenWin', 'stepZeroBase', 'stepZeroBaseSq', 'stepZeroFree',
      'stepZeroFreeSq', 'freeSpins', 'retriggers', 'rounds', 'overLength', 'featureSum', 'featureSq', 'under10', 'over100',
    ] as const
    for (const key of scalars) this[key] += other[key]
    this.longestRound = Math.max(this.longestRound, other.longestRound)
    this.featureMax = Math.max(this.featureMax, other.featureMax)
    other.baseTurns.forEach((value, index) => addAt(this.baseTurns, index, value))
    other.ladderWin.forEach((value, index) => addAt(this.ladderWin, index, value ?? 0))
    other.endMultiplier.forEach((value, index) => addAt(this.endMultiplier, index, value ?? 0))
    for (const [key, value] of other.featureHist) bump(this.featureHist, key, value)
    for (const [key, value] of other.reachMaxAt) bump(this.reachMaxAt, key, value)
  }
}

export type TurnBoxAccumulatorData = Omit<TurnBoxAccumulator, 'observe' | 'absorb'>

export interface TurnBoxReport {
  paidSpins: number
  rounds: number
  entryRate: number
  paidHitRate: number
  paidBelowBetShare: number
  meanFeatureMultiplier: number
  featureSigma: number
  medianFeatureMultiplier: number
  featureUnder10: number
  featureOver100: number
  maxFeatureMultiplier: number
  spinsPerRound: number
  longestRound: number
  maxTotal: number
  overLength: number
  retriggerPerSpin: number
  baseTurns: { turns: string; probability: number }[]
  baseLapRate: number
  keyDropsPerPaidSpin: number
  keyThenWinRate: number
  ladderShare: { multiplier: number; rtp: number }[]
  endMultiplier: { multiplier: number; probability: number }[]
  endAtMaxRate: number
  reachMaxAt: { spin: string; probability: number }[]
  reachMaxMedianSpin: number | null
  cappedSpins: number
  roundsAtCap: number
  breakdown: { baseLine: number; baseScatter: number; freeLine: number; freeScatter: number; capLoss: number; total: number }
  stepZero: {
    base: { mc: number; stdErr: number; exact: number }
    free: { mc: number; stdErr: number; exact: number }
  }
}

/** 단계 0(첫 착지) 길 지급의 정확값: 연쇄·turnBox를 뺀 사본의 ways 해석식(배수 1, 총 베팅 배수). */
export function turnBoxStepZeroExact(math: GameMath, free: boolean): number {
  const { cascade: _cascade, turnBox, featureBuy: _buy, ...rest } = math
  const copy = { ...rest, strips: free && turnBox !== undefined ? turnBox.freeStrips : math.strips } as GameMath
  const unit = getBetPerWay(math, math.betLevels[0] ?? 50) / (math.betLevels[0] ?? 50)
  return expectedWaysMultiplier(copy) * unit
}

function sampleMean(sum: number, sq: number, n: number): { mc: number; stdErr: number } {
  if (n === 0) return { mc: 0, stdErr: 0 }
  const mean = sum / n
  const variance = n > 1 ? Math.max(0, (sq - n * mean * mean) / (n - 1)) : 0
  return { mc: mean, stdErr: Math.sqrt(variance / n) }
}

export function buildTurnBoxReport(math: GameMath, acc: TurnBoxAccumulatorData, totalBet: number): TurnBoxReport {
  const paid = Math.max(1, acc.paidSpins)
  const rounds = Math.max(1, acc.rounds)
  const denom = paid * totalBet
  const mean = acc.featureSum / rounds
  let median = 0
  let seen = 0
  for (const key of [...acc.featureHist.keys()].sort((a, b) => a - b)) {
    seen += acc.featureHist.get(key) ?? 0
    if (seen >= acc.rounds / 2) {
      median = key
      break
    }
  }
  const reach = [...acc.reachMaxAt.entries()].sort((a, b) => a[0] - b[0])
  let reachMedian: number | null = null
  let reachSeen = 0
  for (const [spin, count] of reach) {
    reachSeen += count
    if (spin > 0 && reachMedian === null && reachSeen - (acc.reachMaxAt.get(0) ?? 0) >= (acc.rounds - (acc.reachMaxAt.get(0) ?? 0)) / 2) reachMedian = spin
  }
  const breakdown = {
    baseLine: acc.baseLine / denom,
    baseScatter: acc.baseScatter / denom,
    freeLine: acc.freeLine / denom,
    freeScatter: acc.freeScatter / denom,
    capLoss: acc.capLoss / denom,
    total: (acc.baseLine + acc.baseScatter + acc.freeLine + acc.freeScatter) / denom,
  }
  return {
    paidSpins: acc.paidSpins,
    rounds: acc.rounds,
    entryRate: acc.rounds / paid,
    paidHitRate: acc.paidHits / paid,
    paidBelowBetShare: acc.paidBelowBet / Math.max(1, acc.paidHits),
    meanFeatureMultiplier: mean,
    featureSigma: Math.sqrt(Math.max(0, acc.featureSq / rounds - mean * mean)),
    medianFeatureMultiplier: median,
    featureUnder10: acc.under10 / rounds,
    featureOver100: acc.over100 / rounds,
    maxFeatureMultiplier: acc.featureMax,
    spinsPerRound: acc.freeSpins / rounds,
    longestRound: acc.longestRound,
    maxTotal: acc.maxTotal,
    overLength: acc.overLength,
    retriggerPerSpin: acc.retriggers / Math.max(1, acc.freeSpins),
    baseTurns: acc.baseTurns.map((count, turns) => ({ turns: turns === MAX_HIST ? `${MAX_HIST}+` : String(turns), probability: count / paid })).filter((row) => row.probability > 0),
    baseLapRate: acc.baseLapSpins / paid,
    keyDropsPerPaidSpin: acc.keyDrops / paid,
    keyThenWinRate: acc.keyThenWin / Math.max(1, acc.keyDrops),
    ladderShare: acc.ladderWin.flatMap((win, multiplier) => (win > 0 ? [{ multiplier, rtp: win / denom }] : [])),
    endMultiplier: acc.endMultiplier.flatMap((count, multiplier) => (count > 0 ? [{ multiplier, probability: count / rounds }] : [])),
    endAtMaxRate: (acc.endMultiplier[acc.ladderTop] ?? 0) / rounds,
    reachMaxAt: reach.map(([spin, count]) => ({ spin: spin === 0 ? '못 닿음' : String(spin), probability: count / rounds })),
    reachMaxMedianSpin: reachMedian,
    cappedSpins: acc.cappedSpins,
    roundsAtCap: acc.roundsAtCap,
    breakdown,
    stepZero: {
      base: { ...sampleMean(acc.stepZeroBase, acc.stepZeroBaseSq, acc.paidSpins), exact: turnBoxStepZeroExact(math, false) },
      free: { ...sampleMean(acc.stepZeroFree, acc.stepZeroFreeSq, acc.freeSpins), exact: turnBoxStepZeroExact(math, true) },
    },
  }
}

function pct(value: number, digits = 2): string {
  return `${(value * 100).toFixed(digits)}%`
}

function odds(rate: number): string {
  return rate > 0 ? (1 / rate).toFixed(1) : '-'
}

export function turnBoxGates(report: TurnBoxReport): GateRow[] {
  const b = report.breakdown
  const oddsValue = report.entryRate > 0 ? 1 / report.entryRate : Infinity
  const sum = b.baseLine + b.baseScatter + b.freeLine + b.freeScatter
  const zero = (label: string, row: { mc: number; stdErr: number; exact: number }): GateRow => {
    const diff = row.mc - row.exact
    return {
      label: `단계 0 길 몫(배수 1 기준, ${label}): ways 해석식 vs 몬테카를로 3SE 안`,
      pass: Math.abs(diff) <= 3 * row.stdErr + 1e-12,
      detail: `해석 ${pct(row.exact, 4)} / MC ${pct(row.mc, 4)} (차 ${(diff * 100).toFixed(4)}%p, 3SE ${(3 * row.stdErr * 100).toFixed(4)}%p)`,
    }
  }
  return [
    {
      label: `프리스핀 진입 1/${TURN_ODDS_LOW} ~ 1/${TURN_ODDS_HIGH}`,
      pass: oddsValue >= TURN_ODDS_LOW && oddsValue <= TURN_ODDS_HIGH,
      detail: `1/${odds(report.entryRate)} (${report.rounds.toLocaleString('en-US')}라운드 / ${report.paidSpins.toLocaleString('en-US')}스핀)`,
    },
    {
      label: `프리스핀 평균 ${TURN_MEAN_LOW}~${TURN_MEAN_HIGH}배`,
      pass: report.meanFeatureMultiplier >= TURN_MEAN_LOW && report.meanFeatureMultiplier <= TURN_MEAN_HIGH,
      detail: `${report.meanFeatureMultiplier.toFixed(2)}x (중앙값 ${report.medianFeatureMultiplier}x대, 100배 이상 ${pct(report.featureOver100)}, 최대 ${report.maxFeatureMultiplier.toFixed(0)}x)`,
    },
    {
      label: `프리스핀 10배 미만 라운드 ≤ ${pct(TURN_UNDER10_MAX, 0)}`,
      pass: report.featureUnder10 <= TURN_UNDER10_MAX,
      detail: pct(report.featureUnder10),
    },
    {
      label: `리트리거 프리스핀 판당 ≤ ${pct(TURN_RETRIGGER_MAX, 0)}`,
      pass: report.retriggerPerSpin <= TURN_RETRIGGER_MAX,
      detail: pct(report.retriggerPerSpin, 3),
    },
    {
      label: `라운드 판 수 ≤ ${report.maxTotal} (위반 0건)`,
      pass: report.overLength === 0 && report.rounds > 0,
      detail: `최장 ${report.longestRound}판, 위반 ${report.overLength}건`,
    },
    zero('유료 판', report.stepZero.base),
    zero('프리스핀 판', report.stepZero.free),
    {
      label: '분해 합(기본 길 + 기본 스캐터 + 프리스핀 길 + 프리스핀 스캐터) = 표본 전체',
      pass: Math.abs(sum - b.total) <= SUM_TOLERANCE * Math.max(1, b.total),
      detail: `${pct(sum, 4)} / 전체 ${pct(b.total, 4)}`,
    },
    {
      label: '회전 지표(회전 수 분포·한 바퀴율·열쇠 뒤 당첨률·×10 종료·×10 도달 판 번호)가 리포트에 있다',
      pass: report.baseTurns.length > 0 && report.endMultiplier.length > 0,
      detail:
        `한 바퀴 ${pct(report.baseLapRate)} · 열쇠 뒤 당첨 ${pct(report.keyThenWinRate)} · ×10 종료 ${pct(report.endAtMaxRate)}` +
        ` (기준 ≤ ${pct(TURN_END_AT_MAX_REPORT, 0)}, 리포트) · ×10 도달 판 중앙값 ${report.reachMaxMedianSpin ?? '-'}번째`,
    },
  ]
}

export function turnBoxSections(report: TurnBoxReport): string[] {
  const b = report.breakdown
  const table = (head: string[], rows: string[][]): string =>
    [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
  return [
    '## 5-3. 회전 연쇄 · 배수 유지 프리스핀',
    '',
    '지급은 **총 베팅액 배수**다. RTP 몫의 분모는 유료 스핀이다. _(표본 추정)_',
    '',
    table(
      ['지표', '값'],
      [
        ['진입 (유료 스핀)', `1/${odds(report.entryRate)} (${pct(report.entryRate, 4)}) · 허용 1/${TURN_ODDS_LOW}~1/${TURN_ODDS_HIGH}`],
        ['유료 판 적중률 / 베팅 미만 당첨 비율', `${pct(report.paidHitRate)} / ${pct(report.paidBelowBetShare)}`],
        ['프리스핀 평균 / σ / 최대', `${report.meanFeatureMultiplier.toFixed(2)}x / ${report.featureSigma.toFixed(2)}x / ${report.maxFeatureMultiplier.toFixed(1)}x`],
        ['프리스핀 중앙값 · 10배 미만 · 100배 이상', `${report.medianFeatureMultiplier}x대 · ${pct(report.featureUnder10)} · ${pct(report.featureOver100)}`],
        ['라운드 평균 판 수 / 최장', `${report.spinsPerRound.toFixed(2)} / ${report.longestRound} (상한 ${report.maxTotal})`],
        ['리트리거 (프리스핀 판당)', pct(report.retriggerPerSpin, 3)],
        ['기본 한 바퀴율(한 스핀 열쇠 투하 1회+)', pct(report.baseLapRate)],
        ['열쇠 투하 / 유료 스핀 · 열쇠 뒤 다음 평가 당첨률', `${report.keyDropsPerPaidSpin.toFixed(4)} · ${pct(report.keyThenWinRate)}`],
        ['×10으로 끝나는 라운드 (리포트, 기준 ≤ 85%)', pct(report.endAtMaxRate)],
        ['×10 도달 프리스핀 번호 중앙값 (닿은 라운드 기준)', report.reachMaxMedianSpin === null ? '-' : `${report.reachMaxMedianSpin}번째`],
        ['지급 상한 도달', `${report.cappedSpins.toLocaleString('en-US')}스핀 · 상한 도달 라운드 ${report.roundsAtCap.toLocaleString('en-US')} · 캡 손실 ${pct(b.capLoss, 4)}`],
        ['단계 0 길 몫 (유료) 해석 / MC', `${pct(report.stepZero.base.exact, 4)} / ${pct(report.stepZero.base.mc, 4)} (SE ${(report.stepZero.base.stdErr * 100).toFixed(4)}%p)`],
        ['단계 0 길 몫 (프리스핀, 배수 1 기준) 해석 / MC', `${pct(report.stepZero.free.exact, 4)} / ${pct(report.stepZero.free.mc, 4)} (SE ${(report.stepZero.free.stdErr * 100).toFixed(4)}%p)`],
      ],
    ),
    '',
    '### 지급 분해',
    '',
    table(
      ['출처', 'RTP 몫'],
      [
        ['기본 길 (유료 판)', pct(b.baseLine, 4)],
        ['기본 스캐터 (유료 판)', pct(b.baseScatter, 4)],
        ['프리스핀 길', pct(b.freeLine, 4)],
        ['프리스핀 스캐터', pct(b.freeScatter, 4)],
        ['캡 손실', `−${pct(b.capLoss, 4)}`],
        ['합계 (표본)', pct(b.total, 4)],
      ],
    ),
    '',
    '### 단계 배수별 지급 몫 (유료 + 프리스핀)',
    '',
    table(['배수', 'RTP 몫'], report.ladderShare.map((row) => [`×${row.multiplier}`, pct(row.rtp, 4)])),
    '',
    '### 유료 판 회전 수 분포',
    '',
    table(['회전', '확률'], report.baseTurns.map((row) => [row.turns, pct(row.probability, 4)])),
    '',
    '### 라운드 끝 배수',
    '',
    table(['배수', '확률'], report.endMultiplier.map((row) => [`×${row.multiplier}`, pct(row.probability, 3)])),
    '',
    '### ×10에 닿은 프리스핀 번호',
    '',
    table(['번호', '확률'], report.reachMaxAt.map((row) => [row.spin, pct(row.probability, 3)])),
    '',
  ]
}

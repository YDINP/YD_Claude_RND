import { HAND_RANKS, isPayingHand, revealHints } from '@tgslot/slot-engine'
import type { CardDealTrigger, GameMath, HandRank } from '@tgslot/slot-engine'
import { computeCardDealExact } from '../cardDealAnalytic.js'
import type { CardDealExact } from '../cardDealAnalytic.js'
import type { RoundSpin } from './spinner.js'
import type { GateRow } from './types.js'

/** 진입 목표(poker-tea-house 기획서 §5-1: 1/160~1/190). */
export const CARD_ODDS_LOW = 160
export const CARD_ODDS_HIGH = 190
/** 피처 평균(총 베팅 배수) 허용 범위. */
export const CARD_MEAN_LOW = 45
export const CARD_MEAN_HIGH = 58
/** 유료 딜 당첨 중 베팅 미만 당첨 비율 상한(LDW, 구조상 약 51%). */
export const CARD_LDW_MAX = 0.52
/** 기본 딜 쪼기 빈도·잡힘률 목표(표시 전용, 지급과 무관). */
export const CARD_SQUEEZE_LOW = 0.08
export const CARD_SQUEEZE_HIGH = 0.14
export const CARD_SQUEEZE_HIT_MIN = 0.2
/** 쪼기·예고 표본 상한(단계마다, 워커마다). 판정에 딜당 수백 번 족보 평가가 들어 전부 재지 않는다. */
export const CARD_TEASE_SAMPLE = 12_500

const MULTIPLE_BINS = 2600
const SUM_TOLERANCE = 1e-9

function addAt(values: number[], index: number, amount = 1): void {
  values[index] = (values[index] ?? 0) + amount
}

function dealOf(features: readonly { type: string }[]): CardDealTrigger | undefined {
  return features.find((feature) => feature.type === 'cardDeal') as CardDealTrigger | undefined
}

/**
 * 카드 판 전용 통. 라운드(유료 딜 + 프리 딜 전부)마다 진입, 단계별 딜 지급·족보, 당첨 줄 수, 라운드 분포,
 * 리트리거, 상한, 쪼기·예고 빈도(표본 상한 안)를 센다. 값은 실제 지급 코인이다.
 * 필드는 평범한 수·배열이라 워커 사이 구조화 복제로 넘겨 `absorb`로 합칠 수 있다.
 */
export class CardAccumulator {
  readonly stageCount: number
  readonly maxTotal: number
  readonly tease: NonNullable<GameMath['cardDeal']>['tease']
  paidDeals = 0
  paidHits = 0
  paidBelowBet = 0
  baseWin = 0
  baseWinSquare = 0
  rounds = 0
  totalWin = 0
  totalSquare = 0
  freeDeals = 0
  retriggers = 0
  overLength = 0
  longestRound = 0
  cappedDeals = 0
  capLoss = 0
  roundsAtCap = 0
  featureSum = 0
  featureSquareSum = 0
  featureMax = 0
  jokerPaidLines = 0
  readonly paidLinesHist: number[] = new Array<number>(13).fill(0)
  readonly stageDeals: number[]
  readonly stageWin: number[]
  /** [단계][족보] 줄 수. */
  readonly stageHands: number[][]
  readonly roundLength: number[]
  readonly featureBins: number[] = new Array<number>(MULTIPLE_BINS + 1).fill(0)
  readonly teaseDeals: number[]
  readonly squeezes: number[]
  readonly squeezeHits: number[]
  readonly teaseCells: number[]

  constructor(math: GameMath) {
    const config = math.cardDeal
    if (config === undefined) throw new RangeError('cardDeal 설정이 없는 게임에 CardAccumulator를 만들었다')
    this.stageCount = config.freeDeals.stages.length + 1
    this.maxTotal = config.freeDeals.maxTotal
    this.tease = config.tease
    const zeros = (): number[] => new Array<number>(this.stageCount).fill(0)
    this.stageDeals = zeros()
    this.stageWin = zeros()
    this.stageHands = Array.from({ length: this.stageCount }, () => new Array<number>(HAND_RANKS.length).fill(0))
    this.roundLength = new Array<number>(this.maxTotal + 2).fill(0)
    this.teaseDeals = zeros()
    this.squeezes = zeros()
    this.squeezeHits = zeros()
    this.teaseCells = zeros()
  }

  observe(round: readonly RoundSpin[], totalBet: number): void {
    let roundWin = 0
    let free = 0
    let featureWin = 0
    let capped = false
    for (const entry of round) {
      const spin = entry.spin
      const deal = dealOf(spin.features)
      if (deal === undefined) continue
      roundWin += spin.totalWin
      for (const feature of spin.features) {
        if (feature.type === 'winCapped') {
          this.cappedDeals += 1
          this.capLoss += feature.requested - feature.granted
          capped = true
        }
        if (feature.type === 'freeSpins' && feature.retrigger) this.retriggers += 1
      }
      const stage = Math.min(deal.stage, this.stageCount - 1)
      addAt(this.stageDeals, stage)
      addAt(this.stageWin, stage, spin.totalWin)
      const hands = this.stageHands[stage]
      deal.hands.forEach((hand, line) => {
        if (hands !== undefined) addAt(hands, HAND_RANKS.indexOf(hand))
        if (deal.jokerAs[line] !== null && isPayingHand(hand)) this.jokerPaidLines += 1
      })
      if (entry.isFreeSpin) {
        free += 1
        featureWin += spin.totalWin
      } else {
        this.paidDeals += 1
        this.baseWin += spin.totalWin
        this.baseWinSquare += spin.totalWin * spin.totalWin
        if (spin.totalWin > 0) this.paidHits += 1
        if (spin.totalWin > 0 && spin.totalWin < totalBet) this.paidBelowBet += 1
        addAt(this.paidLinesHist, Math.min(12, spin.wins.length))
      }
      if ((this.teaseDeals[stage] ?? 0) < CARD_TEASE_SAMPLE) this.observeTease(spin.grid, deal, stage)
    }
    this.totalWin += roundWin
    this.totalSquare += roundWin * roundWin
    if (free > 0) {
      this.rounds += 1
      this.freeDeals += free
      this.longestRound = Math.max(this.longestRound, free)
      if (free > this.maxTotal) this.overLength += 1
      addAt(this.roundLength, Math.min(this.maxTotal + 1, free))
      const multiple = featureWin / totalBet
      this.featureSum += multiple
      this.featureSquareSum += multiple * multiple
      this.featureMax = Math.max(this.featureMax, multiple)
      addAt(this.featureBins, Math.min(MULTIPLE_BINS, Math.floor(multiple)))
      if (capped) this.roundsAtCap += 1
    }
  }

  private observeTease(grid: string[][], deal: CardDealTrigger, stage: number): void {
    addAt(this.teaseDeals, stage)
    const hints = revealHints(grid, { lowRank: deal.lowRank }, this.tease)
    addAt(this.teaseCells, stage, hints.tease.length)
    if (hints.squeezeHint === null) return
    addAt(this.squeezes, stage)
    const hit = hints.squeezeHint.lines.some((line) => {
      const hand = deal.hands[line]
      return hand !== undefined && HAND_RANKS.indexOf(hand) <= HAND_RANKS.indexOf(this.tease.minRank)
    })
    if (hit) addAt(this.squeezeHits, stage)
  }

  absorb(other: CardAccumulatorData): void {
    const keys = [
      'paidDeals', 'paidHits', 'paidBelowBet', 'baseWin', 'baseWinSquare', 'rounds',
      'totalWin', 'totalSquare', 'freeDeals', 'retriggers', 'overLength', 'cappedDeals', 'capLoss', 'roundsAtCap',
      'featureSum', 'featureSquareSum', 'jokerPaidLines',
    ] as const
    for (const key of keys) this[key] += other[key]
    this.longestRound = Math.max(this.longestRound, other.longestRound)
    this.featureMax = Math.max(this.featureMax, other.featureMax)
    const merge = (into: number[], from: readonly number[]): void => from.forEach((count, index) => addAt(into, index, count))
    merge(this.paidLinesHist, other.paidLinesHist)
    merge(this.stageDeals, other.stageDeals)
    merge(this.stageWin, other.stageWin)
    other.stageHands.forEach((row, stage) => {
      const into = this.stageHands[stage]
      if (into !== undefined) merge(into, row)
    })
    merge(this.roundLength, other.roundLength)
    merge(this.featureBins, other.featureBins)
    merge(this.teaseDeals, other.teaseDeals)
    merge(this.squeezes, other.squeezes)
    merge(this.squeezeHits, other.squeezeHits)
    merge(this.teaseCells, other.teaseCells)
  }
}

export type CardAccumulatorData = Omit<CardAccumulator, 'observe' | 'absorb'>

export interface CardStageRow {
  stage: number
  deals: number
  /** 딜 평균 지급(총 베팅 배수, 표본) vs 정확값. */
  meanDeal: number
  exactDeal: number
  /** 족보별 줄 비율(표본). */
  handShare: { hand: HandRank; rate: number }[]
  teaseDeals: number
  squeezeRate: number
  squeezeHitRate: number
  teaseCellsPerDeal: number
}

/** 카드 판 통계(표본 + 정확값). RTP 몫의 분모는 유료 딜 × 총 베팅액. */
export interface CardReport {
  paidDeals: number
  rounds: number
  entryRate: number
  paidHitRate: number
  paidBelowBetShare: number
  paidLines: { lines: number; probability: number }[]
  meanFeatureMultiplier: number
  featureSigma: number
  medianFeatureMultiplier: number
  featureUnder10: number
  featureOver100: number
  featureP90: number
  featureP99: number
  maxFeatureMultiplier: number
  dealsPerRound: number
  longestRound: number
  maxTotal: number
  overLength: number
  retriggerPerRound: number
  jokerPaidLinesPerDeal: number
  cappedDeals: number
  roundsAtCap: number
  stages: CardStageRow[]
  roundLengths: { deals: number; probability: number }[]
  /** MC 몫(표본)과 SE. */
  mc: { base: number; baseStdErr: number; total: number; totalStdErr: number; feature: number; capLoss: number }
  exact: CardDealExact
}

function percentile(bins: readonly number[], total: number, q: number): number {
  let seen = 0
  for (let i = 0; i < bins.length; i += 1) {
    seen += bins[i] ?? 0
    if (seen >= q * total) return i
  }
  return bins.length - 1
}

export function buildCardReport(math: GameMath, acc: CardAccumulatorData, totalBet: number): CardReport {
  const exact = computeCardDealExact(math)
  const paid = Math.max(1, acc.paidDeals)
  const rounds = acc.rounds
  const denominator = paid * totalBet
  const meanX = rounds === 0 ? 0 : acc.featureSum / rounds
  const varX = rounds > 1 ? Math.max(0, (acc.featureSquareSum - rounds * meanX * meanX) / (rounds - 1)) : 0
  const totalBins = acc.featureBins.reduce((sum, count) => sum + count, 0)
  const baseMean = acc.baseWin / denominator
  const baseVar = Math.max(0, acc.baseWinSquare / (paid * totalBet * totalBet) - baseMean * baseMean)
  const totalMean = acc.totalWin / denominator
  const totalVar = Math.max(0, acc.totalSquare / (paid * totalBet * totalBet) - totalMean * totalMean)
  const lengthTotal = acc.roundLength.reduce((sum, count) => sum + count, 0)
  return {
    paidDeals: acc.paidDeals,
    rounds,
    entryRate: rounds / paid,
    paidHitRate: acc.paidHits / paid,
    paidBelowBetShare: acc.paidHits === 0 ? 0 : acc.paidBelowBet / acc.paidHits,
    paidLines: acc.paidLinesHist.map((count, lines) => ({ lines, probability: count / paid })).filter((row) => row.probability > 0),
    meanFeatureMultiplier: meanX,
    featureSigma: Math.sqrt(varX),
    medianFeatureMultiplier: percentile(acc.featureBins, totalBins, 0.5),
    featureUnder10: totalBins === 0 ? 0 : acc.featureBins.slice(0, 10).reduce((sum, count) => sum + count, 0) / totalBins,
    featureOver100: totalBins === 0 ? 0 : acc.featureBins.slice(100).reduce((sum, count) => sum + count, 0) / totalBins,
    featureP90: percentile(acc.featureBins, totalBins, 0.9),
    featureP99: percentile(acc.featureBins, totalBins, 0.99),
    maxFeatureMultiplier: acc.featureMax,
    dealsPerRound: rounds === 0 ? 0 : acc.freeDeals / rounds,
    longestRound: acc.longestRound,
    maxTotal: acc.maxTotal,
    overLength: acc.overLength,
    retriggerPerRound: rounds === 0 ? 0 : acc.retriggers / rounds,
    jokerPaidLinesPerDeal: acc.jokerPaidLines / Math.max(1, acc.paidDeals + acc.freeDeals),
    cappedDeals: acc.cappedDeals,
    roundsAtCap: acc.roundsAtCap,
    stages: acc.stageDeals.map((deals, stage) => {
      const hands = acc.stageHands[stage] ?? []
      const lines = hands.reduce((sum, count) => sum + count, 0)
      const teaseDeals = acc.teaseDeals[stage] ?? 0
      const squeezes = acc.squeezes[stage] ?? 0
      return {
        stage,
        deals,
        meanDeal: deals === 0 ? 0 : (acc.stageWin[stage] ?? 0) / deals / totalBet,
        exactDeal: exact.stages[stage]?.dealExpectation ?? 0,
        handShare: HAND_RANKS.map((hand, i) => ({ hand, rate: lines === 0 ? 0 : (hands[i] ?? 0) / lines })),
        teaseDeals,
        squeezeRate: teaseDeals === 0 ? 0 : squeezes / teaseDeals,
        squeezeHitRate: squeezes === 0 ? 0 : (acc.squeezeHits[stage] ?? 0) / squeezes,
        teaseCellsPerDeal: teaseDeals === 0 ? 0 : (acc.teaseCells[stage] ?? 0) / teaseDeals,
      }
    }),
    roundLengths: acc.roundLength
      .map((count, deals) => ({ deals, probability: lengthTotal === 0 ? 0 : count / lengthTotal }))
      .filter((row) => row.probability > 0),
    mc: {
      base: baseMean,
      baseStdErr: Math.sqrt(baseVar / paid),
      total: totalMean,
      totalStdErr: Math.sqrt(totalVar / paid),
      feature: totalMean - baseMean,
      capLoss: acc.capLoss / denominator,
    },
    exact,
  }
}

function pct(value: number, digits = 2): string {
  return `${(value * 100).toFixed(digits)}%`
}

function odds(rate: number): string {
  return rate > 0 ? (1 / rate).toFixed(1) : '-'
}

/** 카드 판 게이트(poker-tea-house 기획서 §5-5). */
export function cardGates(report: CardReport): GateRow[] {
  const oddsValue = report.entryRate > 0 ? 1 / report.entryRate : Infinity
  const mc = report.mc
  const exact = report.exact
  const stage0 = report.stages[0]
  const sum = mc.base + mc.feature
  return [
    {
      label: '정확 RTP(단계 덱 전수 + 금테 이항 + 리트리거 DP) vs 몬테카를로(분해용 독립 표본) 3SE 안',
      pass: Math.abs(mc.total - exact.total) <= 3 * mc.totalStdErr + 1e-12,
      detail: `정확 ${pct(exact.total, 4)} (기본 ${pct(exact.base, 4)} + 프리 딜 ${pct(exact.feature, 4)}) / MC ${pct(mc.total, 4)} (3SE ${(3 * mc.totalStdErr * 100).toFixed(4)}%p)`,
    },
    {
      label: '기본 딜 몫: 정확값 vs 몬테카를로 3SE 안',
      pass: Math.abs(mc.base - exact.base) <= 3 * mc.baseStdErr + 1e-12,
      detail: `정확 ${pct(exact.base, 4)} / MC ${pct(mc.base, 4)} (3SE ${(3 * mc.baseStdErr * 100).toFixed(4)}%p)`,
    },
    {
      label: `프리 딜 진입 1/${CARD_ODDS_LOW} ~ 1/${CARD_ODDS_HIGH}`,
      pass: oddsValue >= CARD_ODDS_LOW && oddsValue <= CARD_ODDS_HIGH,
      detail: `표본 1/${odds(report.entryRate)} · 정확 1/${odds(exact.entry)} (${report.rounds.toLocaleString('en-US')}라운드)`,
    },
    {
      label: `프리 딜 평균 ${CARD_MEAN_LOW}~${CARD_MEAN_HIGH}배`,
      pass: exact.featureMean >= CARD_MEAN_LOW && exact.featureMean <= CARD_MEAN_HIGH,
      detail: `정확 ${exact.featureMean.toFixed(3)}x · 표본 ${report.meanFeatureMultiplier.toFixed(2)}x (σ ${report.featureSigma.toFixed(1)})`,
    },
    {
      label: `라운드 딜 수 ≤ ${report.maxTotal} (위반 0건)`,
      pass: report.overLength === 0 && report.rounds > 0,
      detail: `최장 ${report.longestRound}딜, 위반 ${report.overLength}건, 리트리거 라운드당 ${report.retriggerPerRound.toFixed(4)}`,
    },
    {
      label: `유료 딜 당첨 중 베팅 미만 당첨 ≤ ${pct(CARD_LDW_MAX, 0)} (트리플 한 줄 0.5배가 만드는 구조값)`,
      pass: report.paidBelowBetShare <= CARD_LDW_MAX,
      detail: `${pct(report.paidBelowBetShare)} (적중률 ${pct(report.paidHitRate)})`,
    },
    {
      label: '분해 합(기본 딜 + 프리 딜) = 전체 (분해용 독립 표본)',
      pass: Math.abs(sum - mc.total) <= SUM_TOLERANCE * Math.max(1, mc.total),
      detail: `${pct(sum, 4)} / 전체 ${pct(mc.total, 4)}`,
    },
    {
      label: `기본 딜 쪼기 ${pct(CARD_SQUEEZE_LOW, 0)}~${pct(CARD_SQUEEZE_HIGH, 0)} · 잡힘 ≥ ${pct(CARD_SQUEEZE_HIT_MIN, 0)} (표시 전용)`,
      pass:
        stage0 !== undefined &&
        stage0.squeezeRate >= CARD_SQUEEZE_LOW &&
        stage0.squeezeRate <= CARD_SQUEEZE_HIGH &&
        stage0.squeezeHitRate >= CARD_SQUEEZE_HIT_MIN,
      detail:
        stage0 === undefined
          ? '-'
          : `쪼기 ${pct(stage0.squeezeRate)} · 잡힘 ${pct(stage0.squeezeHitRate)} (${stage0.teaseDeals.toLocaleString('en-US')}딜 표본)`,
    },
  ]
}

/** 리포트 본문 절. */
export function cardSections(report: CardReport): string[] {
  const table = (head: string[], rows: string[][]): string =>
    [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n')
  const mc = report.mc
  const exact = report.exact
  const handLabel: Record<HandRank, string> = {
    five: '파이브카드',
    royal: '로열 스트레이트 플러시',
    straightFlush: '스트레이트 플러시',
    quads: '포카드',
    fullHouse: '풀하우스',
    flush: '플러시',
    straight: '스트레이트',
    trips: '트리플',
    twoPair: '투페어(상 없음)',
    pair: '원페어(상 없음)',
    high: '노페어(상 없음)',
  }
  return [
    '## 5-3. 카드 판 (5×5 카드 25장 · 12줄 포커 족보 · 얇아지는 덱 프리 딜)',
    '',
    '지급은 **총 베팅액 배수**다. 정확값은 엔진 판정기로 단계 덱마다 5장 조합을 전수한 값(지급 상한 무시)이고, 표본 값에는 _(표본)_을 붙였다.',
    '',
    table(
      ['지표', '값'],
      [
        ['정확 RTP (기본 + 프리 딜)', `${pct(exact.total, 4)} = ${pct(exact.base, 4)} + ${pct(exact.feature, 4)}`],
        ['MC RTP (표본, 분해용)', `${pct(mc.total, 4)} ± ${(1.96 * mc.totalStdErr * 100).toFixed(3)}%p (기본 ${pct(mc.base, 4)} · 프리 딜 ${pct(mc.feature, 4)})`],
        ['프리 딜 진입', `정확 1/${odds(exact.entry)} · 표본 1/${odds(report.entryRate)}`],
        ['프리 딜 평균 / 기대 딜 수', `정확 ${exact.featureMean.toFixed(3)}x / ${exact.meanDeals.toFixed(3)}딜 · 표본 ${report.meanFeatureMultiplier.toFixed(2)}x / ${report.dealsPerRound.toFixed(3)}딜`],
        ['프리 딜 σ · 중앙값 · 상위 10% · 상위 1% · 최대 (표본)', `${report.featureSigma.toFixed(1)}x · ${report.medianFeatureMultiplier}x대 · ${report.featureP90}x대 · ${report.featureP99}x대 · ${report.maxFeatureMultiplier.toFixed(1)}x`],
        ['프리 딜 10배 미만 · 100배 이상 (표본)', `${pct(report.featureUnder10)} · ${pct(report.featureOver100)}`],
        ['유료 딜 적중률 / 당첨 중 베팅 미만 (표본)', `${pct(report.paidHitRate)} / ${pct(report.paidBelowBetShare)}`],
        ['리트리거 (라운드당) / 최장 라운드', `${report.retriggerPerRound.toFixed(4)} / ${report.longestRound}딜 (상한 ${report.maxTotal})`],
        ['조커가 낀 상 난 줄 (딜당, 표본)', report.jokerPaidLinesPerDeal.toFixed(4)],
        ['지급 상한 도달', `${report.cappedDeals.toLocaleString('en-US')}딜 · 라운드 ${report.roundsAtCap.toLocaleString('en-US')} · 캡 on/off 차 ${pct(mc.capLoss, 4)}`],
      ],
    ),
    '',
    '### 단계별 딜 (정확 vs 표본) · 기대 연출 빈도(표시 전용)',
    '',
    table(
      ['단계', '최저 숫자 · 덱', '딜 배수', '딜 기대값(정확)', '딜 평균(표본)', '표본 딜', '쪼기', '쪼기 잡힘', '예고 칸/딜'],
      report.stages.map((row) => {
        const info = exact.stages[row.stage]
        return [
          row.stage === 0 ? '유료' : String(row.stage),
          info === undefined ? '-' : `${info.lowRank} · ${info.deckSize}장`,
          info === undefined ? '-' : `×${info.multiplier}`,
          `${row.exactDeal.toFixed(4)}x`,
          `${row.meanDeal.toFixed(4)}x`,
          row.deals.toLocaleString('en-US'),
          pct(row.squeezeRate, 1),
          pct(row.squeezeHitRate, 1),
          row.teaseCellsPerDeal.toFixed(2),
        ]
      }),
    ),
    '',
    '### 줄 하나 족보 확률 (정확, 단계 덱 전수)',
    '',
    table(
      ['족보', ...exact.stages.map((s) => (s.stage === 0 ? '유료(53)' : `${s.stage}(${s.deckSize})`))],
      HAND_RANKS.map((hand, i) => [handLabel[hand], ...exact.stages.map((s) => pct((s.counts[i] ?? 0) / s.combos, 4))]),
    ),
    '',
    '### 유료 딜 당첨 줄 수 분포 (표본)',
    '',
    table(['줄', '확률'], report.paidLines.map((row) => [String(row.lines), pct(row.probability, 3)])),
    '',
    '### 프리 딜 라운드 길이 (표본)',
    '',
    table(['딜', '확률'], report.roundLengths.map((row) => [String(row.deals), pct(row.probability, 3)])),
    '',
  ]
}

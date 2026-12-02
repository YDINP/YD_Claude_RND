import type { GameMath } from './schema.js'
import type { CardDealConfig } from './cardDealSchema.js'
import { CARD_BOARD_SIZE, CARD_CELLS, CARD_LINES, cardId, cellPosition, gridToCodes, stageDeckCodes } from './cards.js'
import { evaluateHandCodes, handStrength, rankHandCodes } from './pokerHand.js'
import { MAX_FREE_SPINS_PER_ROUND } from './limits.js'
import type {
  CardDealTrigger,
  DealCarry,
  FeatureTrigger,
  GridPosition,
  HandRank,
  Rng,
  RoundState,
  SpinResult,
  SymbolId,
  WinLine,
} from './types.js'

function requireConfig(math: GameMath): CardDealConfig {
  const config = math.cardDeal
  if (config === undefined) throw new RangeError('cardDeal 설정이 없는 게임이다')
  return config
}

/** 프리 딜 라운드 시작 때의 이월 상태. */
export function initialDealCarry(): DealCarry {
  return { dealt: 0, paid: 0, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 }
}

/** 딜 한 번의 단계 정보. 유료 딜은 단계 0(표준 덱, 배수 1). */
export interface DealStage {
  stage: number
  lowRank: number
  deckSize: number
  multiplier: number
}

/**
 * 이 딜의 단계. 유료 딜(`dealIndex` null) = 단계 0, 프리 딜 번호 d = 단계 `min(d, 단계 수 − 1) + 1`.
 * 리트리거 딜은 번호가 단계 수 이상이라 자동으로 가장 얇은 덱·가장 큰 배수를 쓴다.
 */
export function dealStageFor(config: CardDealConfig, dealIndex: number | null): DealStage {
  if (dealIndex === null) return { stage: 0, lowRank: 2, deckSize: stageDeckCodes(2).length, multiplier: 1 }
  const stages = config.freeDeals.stages
  const index = Math.min(dealIndex, stages.length - 1)
  const entry = stages[index]
  if (entry === undefined) throw new RangeError('프리 딜 단계가 없다')
  return { stage: index + 1, lowRank: entry.lowRank, deckSize: stageDeckCodes(entry.lowRank).length, multiplier: entry.multiplier }
}

/** 줄 족보 → 줄당 배당(총 베팅 배수). 상 없음이면 0. */
export function handPay(config: CardDealConfig, rank: HandRank): number {
  switch (rank) {
    case 'twoPair':
    case 'pair':
    case 'high':
      return 0
    default:
      return config.pays[rank]
  }
}

/** 딜 정산 입력. RNG가 없는 순수 정산이라 시드 재생·테스트·허브가 같은 함수를 쓴다. */
export interface DealContext {
  totalBet: number
  lowRank: number
  multiplier: number
  /** 이 딜에 쓸 수 있는 남은 지급 코인(라운드 상한 − 이미 낸 몫). 상한이 없으면 Infinity. */
  room: number
}

export interface DealScore {
  wins: WinLine[]
  hands: HandRank[]
  jokerAs: (SymbolId | null)[]
  /** 상한 반영 지급 합 코인. */
  win: number
  /** 상한 전 지급 합 코인. */
  requested: number
}

/**
 * 판 `grid[row][reel]`(카드 id 25장)의 12줄 정산. 줄 번호 순으로 상한 안에서 채운다.
 * `wins[]`는 상이 난 줄만, `line: -1`·`payKind: 'hand'`·`cardLine`·`symbol`(족보)·`positions`(줄 순서 칸 5개).
 */
export function scoreDeal(grid: readonly (readonly SymbolId[])[], ctx: DealContext, config: CardDealConfig): DealScore {
  return scoreCodes(gridToCodes(grid), ctx, config)
}

function scoreCodes(codes: readonly number[], ctx: DealContext, config: CardDealConfig): DealScore {
  const wins: WinLine[] = []
  const hands: HandRank[] = []
  const jokerAs: (SymbolId | null)[] = []
  let room = ctx.room
  let win = 0
  let requested = 0
  CARD_LINES.forEach((cells, line) => {
    const [a = 0, b = 0, c = 0, d = 0, e = 0] = cells.map((cell) => codes[cell] ?? 0)
    const hasJoker = a === 52 || b === 52 || c === 52 || d === 52 || e === 52
    const rank = hasJoker ? evaluateHandCodes([a, b, c, d, e], ctx.lowRank) : { rank: rankHandCodes(a, b, c, d, e, ctx.lowRank), jokerAs: null }
    hands.push(rank.rank)
    jokerAs.push(rank.jokerAs)
    const pay = handPay(config, rank.rank)
    if (pay <= 0) return
    const multiplier = pay * ctx.multiplier
    const lineWin = Math.round(multiplier * ctx.totalBet)
    const granted = Math.min(lineWin, room)
    room -= granted
    win += granted
    requested += lineWin
    wins.push({
      line: -1,
      symbol: rank.rank,
      count: 5,
      multiplier,
      win: granted,
      positions: cells.map(cellPosition),
      payKind: 'hand',
      cardLine: line,
    })
  })
  return { wins, hands, jokerAs, win, requested }
}

/** 단계 덱에서 부분 Fisher–Yates로 25장을 뽑는다(RNG 25회). 칸 번호 순 코드. */
export function dealCards(lowRank: number, rng: Rng): number[] {
  const deck = [...stageDeckCodes(lowRank)]
  const n = deck.length
  for (let i = 0; i < CARD_CELLS; i += 1) {
    const j = i + rng.nextInt(n - i)
    const swap = deck[i] ?? 0
    deck[i] = deck[j] ?? 0
    deck[j] = swap
  }
  return deck.slice(0, CARD_CELLS)
}

/** 금테 칸 번호(RNG 25회, 칸 0 → 24). */
export function drawGold(config: CardDealConfig, rng: Rng): number[] {
  const gold: number[] = []
  for (let cell = 0; cell < CARD_CELLS; cell += 1) if (rng.nextInt(config.gold.per) < config.gold.hits) gold.push(cell)
  return gold
}

function codesToGrid(codes: readonly number[]): SymbolId[][] {
  const grid: SymbolId[][] = []
  for (let row = 0; row < CARD_BOARD_SIZE; row += 1) {
    const line: SymbolId[] = []
    for (let reel = 0; reel < CARD_BOARD_SIZE; reel += 1) line.push(cardId(codes[row * CARD_BOARD_SIZE + reel] ?? 0))
    grid.push(line)
  }
  return grid
}

/** 지급이 있는 족보인가(트리플 이상). 스키마가 8족보 배당을 모두 양수로 강제하므로 배당표 없이 판단한다. */
export function isPayingHand(rank: HandRank): boolean {
  return handStrength(rank) >= handStrength('trips')
}

function bestHandOf(hands: readonly HandRank[]): HandRank | null {
  let best: HandRank | null = null
  for (const hand of hands) {
    if (!isPayingHand(hand)) continue
    if (best === null || handStrength(hand) > handStrength(best)) best = hand
  }
  return best
}

/**
 * 카드 판 딜 1번. 유료 딜(`state` 없음) 또는 프리 딜(`state.carry.deal`로 단계를 안다).
 *
 * 지급 상한(`round.maxWinCap × totalBet`): 유료 딜은 딜 단위, 프리 딜은 진입 딜을 뺀 누적(`carry.deal.paid`).
 * 누적이 상한에 닿으면 남은 딜과 상관없이 라운드를 끝낸다(`nextState` 없음). 피처 순서:
 * 유료 `cardDeal → freeSpins? → freeSpinsCapped? → winCapped?`, 프리 `cardDeal → freeSpins(retrigger)? → freeSpinsCapped? → winCapped?`.
 */
export function spinCardDeal(math: GameMath, totalBet: number, rng: Rng, state?: RoundState): SpinResult {
  const config = requireConfig(math)
  const carry = state === undefined ? undefined : (state.carry?.deal ?? initialDealCarry())
  const dealIndex = carry === undefined ? null : carry.dealt
  const stage = dealStageFor(config, dealIndex)

  // RNG 계약: 셔플 25회 → 금테 25회. 딜 한 번은 항상 50회다.
  const codes = dealCards(stage.lowRank, rng)
  const goldCells = drawGold(config, rng)

  const cap = math.round === undefined ? Infinity : Math.round(math.round.maxWinCap * totalBet)
  const room = Math.max(0, cap - (carry?.paid ?? 0))
  const score = scoreCodes(codes, { totalBet, lowRank: stage.lowRank, multiplier: stage.multiplier, room }, config)
  const gold: GridPosition[] = goldCells.map(cellPosition)

  const deal: CardDealTrigger = {
    type: 'cardDeal',
    stage: stage.stage,
    lowRank: stage.lowRank,
    deckSize: stage.deckSize,
    multiplier: stage.multiplier,
    dealIndex,
    gold,
    hands: score.hands,
    jokerAs: score.jokerAs,
    dealWin: score.win,
  }
  const features: FeatureTrigger[] = [deal]
  const fd = config.freeDeals
  const triggered = goldCells.length >= fd.trigger
  let nextState: RoundState | undefined

  if (state === undefined) {
    if (triggered) {
      const granted = Math.min(fd.count, fd.maxTotal, MAX_FREE_SPINS_PER_ROUND)
      features.push({ type: 'freeSpins', spins: granted, multiplier: 1, retrigger: false })
      if (granted < fd.count) features.push({ type: 'freeSpinsCapped', requested: fd.count, granted, cap: fd.maxTotal })
      nextState = { freeSpinsLeft: granted, freeSpinsTotal: granted, multiplier: 1, carry: { deal: initialDealCarry() } }
    }
  } else {
    const previous = carry ?? initialDealCarry()
    let left = Math.max(0, state.freeSpinsLeft - 1)
    let total = state.freeSpinsTotal
    const paid = previous.paid + score.win
    // 누적 상한에 닿은 딜은 라운드가 여기서 끝난다 — 추가 딜을 싣지 않는다(허브가 «2번 추가» 배너를 띄운 뒤 끝내지 않게).
    if (triggered && fd.retrigger > 0 && paid < cap) {
      const spare = Math.max(0, fd.maxTotal - total)
      const granted = Math.min(fd.retrigger, spare)
      if (granted > 0) {
        features.push({ type: 'freeSpins', spins: granted, multiplier: 1, retrigger: true })
        left += granted
        total += granted
      }
      if (granted < fd.retrigger) features.push({ type: 'freeSpinsCapped', requested: fd.retrigger, granted, cap: fd.maxTotal })
    }
    const better = score.win > previous.bestDeal
    const dealBest = bestHandOf(score.hands)
    const bestHand =
      dealBest !== null && (previous.bestHand === null || handStrength(dealBest) > handStrength(previous.bestHand))
        ? dealBest
        : previous.bestHand
    if (left > 0 && paid < cap) {
      nextState = {
        freeSpinsLeft: left,
        freeSpinsTotal: total,
        multiplier: 1,
        carry: {
          deal: {
            dealt: previous.dealt + 1,
            paid,
            bestDeal: better ? score.win : previous.bestDeal,
            bestDealIndex: better ? previous.dealt : previous.bestDealIndex,
            bestHand,
            paidLines: previous.paidLines + score.wins.filter((line) => line.win > 0).length,
          },
        },
      }
    }
  }

  if (Number.isFinite(cap) && score.win < score.requested) {
    features.push({ type: 'winCapped', requested: score.requested, granted: score.win, cap })
  }

  const grid = codesToGrid(codes)
  const result: SpinResult = {
    stops: Array.from({ length: math.reels }, () => 0),
    gridBefore: grid,
    grid,
    mutations: [],
    wins: score.wins,
    lineWin: score.win,
    scatterWin: 0,
    totalWin: score.win,
    features,
  }
  if (nextState !== undefined) result.nextState = nextState
  return result
}

/**
 * 프리 딜 라운드를 마친 뒤의 요약(마지막 딜은 `nextState`가 없어 carry가 사라지므로 이전 carry + 마지막 딜로 맞춘다).
 * API `freeSpinsSummary.deal`과 허브 결과 화면이 쓴다.
 */
export function summarizeDealRound(
  previous: DealCarry,
  last: CardDealTrigger | undefined,
): { bestDeal: number; bestDealIndex: number | null; bestHand: HandRank | null; paidLines: number } {
  if (last === undefined) {
    return { bestDeal: previous.bestDeal, bestDealIndex: previous.bestDealIndex, bestHand: previous.bestHand, paidLines: previous.paidLines }
  }
  const better = last.dealWin > previous.bestDeal
  const dealBest = bestHandOf(last.hands)
  const bestHand =
    dealBest !== null && (previous.bestHand === null || handStrength(dealBest) > handStrength(previous.bestHand))
      ? dealBest
      : previous.bestHand
  const paidLines = last.hands.filter(isPayingHand).length
  return {
    bestDeal: better ? last.dealWin : previous.bestDeal,
    bestDealIndex: better ? (last.dealIndex ?? previous.dealt) : previous.bestDealIndex,
    bestHand,
    paidLines: previous.paidLines + paidLines,
  }
}

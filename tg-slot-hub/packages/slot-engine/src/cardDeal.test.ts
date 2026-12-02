import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseGameMath, safeParseGameMath } from './schema.js'
import { buildGrid, spin, spinUnchecked } from './spin.js'
import { createSeededRng } from './rng/seeded.js'
import { dealStageFor, initialDealCarry, scoreDeal, summarizeDealRound } from './cardDeal.js'
import { CARD_BACK, cardCodeOf, rankOf, stageDeckCodes } from './cards.js'
import { canTriggerFeatureBuy } from './featureBuySchema.js'
import { isAnalytic } from './analytic.js'
import { pickIdleStops } from './idle.js'
import type { CardDealTrigger, Rng, RoundState, SpinResult } from './types.js'

const RAW = JSON.parse(readFileSync(new URL('../../../games/poker-tea-house/math.json', import.meta.url), 'utf8')) as Record<
  string,
  unknown
>
const MATH = parseGameMath(RAW)
const CONFIG = MATH.cardDeal!
const BET = 20
const CAP = 2500 * BET

/** 셔플 25회 + 금테 25회를 정해 둔 값으로. 다 쓰면 던진다(호출 수 고정). */
function scripted(shuffle: number[], gold: number[]): Rng & { calls: number } {
  const values = [...shuffle, ...gold]
  let index = 0
  return {
    calls: 0,
    nextInt(max: number): number {
      this.calls += 1
      if (index >= values.length) throw new Error('RNG 값이 모자란다')
      const value = values[index] ?? 0
      index += 1
      if (value >= max) throw new Error(`값 ${value}가 범위 ${max} 밖이다`)
      return value
    },
  }
}

/** 셔플 항등(표준 순서 앞 25장) + `goldCells` 칸만 금테. */
function identity(goldCells: number[] = []): Rng & { calls: number } {
  return scripted(
    Array.from({ length: 25 }, () => 0),
    Array.from({ length: 25 }, (_, cell) => (goldCells.includes(cell) ? 0 : 99_999)),
  )
}

function counting(rng: Rng): Rng & { calls: number } {
  return {
    calls: 0,
    nextInt(max: number): number {
      this.calls += 1
      return rng.nextInt(max)
    },
  }
}

function dealOf(result: SpinResult): CardDealTrigger {
  const deal = result.features.find((feature) => feature.type === 'cardDeal')
  if (deal?.type !== 'cardDeal') throw new Error('cardDeal 피처가 없다')
  return deal
}

function freeState(dealt: number, extra: Partial<RoundState> = {}): RoundState {
  return {
    freeSpinsLeft: 6 - Math.min(dealt, 5),
    freeSpinsTotal: 6,
    multiplier: 1,
    carry: { deal: { ...initialDealCarry(), dealt } },
    ...extra,
  }
}

describe('카드 판 — 스키마', () => {
  it('poker-tea-house math.json이 통과하고 피처 구매 대상·MC 경로로 분류된다', () => {
    expect(MATH.payModel).toBe('cardLines')
    expect(canTriggerFeatureBuy(MATH, 'freeSpins')).toBe(true)
    expect(isAnalytic(MATH)).toBe(false)
  })

  const broken = (patch: (math: Record<string, unknown>) => void): boolean => {
    const copy = JSON.parse(JSON.stringify(RAW)) as Record<string, unknown>
    patch(copy)
    return safeParseGameMath(copy).success
  }
  const deal = (math: Record<string, unknown>): Record<string, unknown> => math['cardDeal'] as Record<string, unknown>

  it('잘못된 설정을 거부한다', () => {
    expect(broken(() => {})).toBe(true)
    expect(broken((m) => { m['paytable'] = { AS: { 5: 1 } } })).toBe(false)
    expect(broken((m) => { m['payModel'] = 'lines' })).toBe(false)
    expect(broken((m) => { delete m['cardDeal'] })).toBe(false)
    expect(broken((m) => { delete m['round'] })).toBe(false)
    expect(broken((m) => { (m['symbols'] as unknown[]).pop() })).toBe(false)
    expect(broken((m) => { m['strips'] = [['AS', 'BACK', 'BACK', 'BACK', 'BACK'], ...(m['strips'] as unknown[]).slice(1)] })).toBe(false)
    expect(broken((m) => { (deal(m)['pays'] as Record<string, number>)['trips'] = 3 })).toBe(false) // 단조 깨짐
    expect(broken((m) => { (deal(m)['pays'] as Record<string, number>)['trips'] = 0.33 })).toBe(false)
    expect(broken((m) => { (deal(m)['freeDeals'] as Record<string, unknown>)['stages'] = [{ lowRank: 10, multiplier: 1 }] })).toBe(false)
    expect(broken((m) => { (deal(m)['freeDeals'] as Record<string, unknown>)['retrigger'] = 200 })).toBe(false)
    expect(broken((m) => { (deal(m)['gold'] as Record<string, number>)['hits'] = 100_000 })).toBe(false)
    expect(broken((m) => { m['reels'] = 4 })).toBe(false)
  })
})

describe('카드 판 — 딜', () => {
  it('딜 한 번의 RNG 호출은 유료·프리 딜 모두 항상 50회다', () => {
    const rng = counting(createSeededRng('calls'))
    for (let i = 0; i < 200; i += 1) {
      const before = rng.calls
      const paid = spin(MATH, { totalBet: BET }, rng)
      expect(rng.calls - before).toBe(50)
      const mid = rng.calls
      spin(MATH, { totalBet: BET }, rng, freeState(i % 8))
      expect(rng.calls - mid).toBe(50)
      void paid
    }
  })

  it('같은 시드 = 같은 딜, 판에는 단계 덱의 서로 다른 카드 25장만(뒷면 없음)', () => {
    const a = spin(MATH, { totalBet: BET }, createSeededRng('same'))
    const b = spin(MATH, { totalBet: BET }, createSeededRng('same'))
    expect(a).toEqual(b)
    for (let dealt = 0; dealt < 8; dealt += 1) {
      const result = spin(MATH, { totalBet: BET }, createSeededRng(`stage-${dealt}`), freeState(dealt))
      const cards = result.grid.flat()
      expect(cards).toHaveLength(25)
      expect(new Set(cards).size).toBe(25)
      expect(cards).not.toContain(CARD_BACK)
      const lowRank = dealStageFor(CONFIG, dealt).lowRank
      for (const id of cards) {
        const code = cardCodeOf(id)
        expect(code).toBeDefined()
        if (code !== 52) expect(rankOf(code ?? 0)).toBeGreaterThanOrEqual(lowRank)
      }
      expect(dealOf(result).lowRank).toBe(lowRank)
    }
  })

  it('정산 재생(scoreDeal) = 스핀 결과', () => {
    const rng = createSeededRng('replay')
    for (let i = 0; i < 300; i += 1) {
      const state = i % 3 === 0 ? undefined : freeState(i % 7)
      const result = spin(MATH, { totalBet: BET }, rng, state)
      const deal = dealOf(result)
      const score = scoreDeal(result.grid, { totalBet: BET, lowRank: deal.lowRank, multiplier: deal.multiplier, room: CAP }, CONFIG)
      expect(score.wins).toEqual(result.wins)
      expect(score.hands).toEqual(deal.hands)
      expect(score.jokerAs).toEqual(deal.jokerAs)
      expect(score.win).toBe(result.totalWin)
      expect(deal.dealWin).toBe(result.totalWin)
    }
  })

  it('항등 셔플 판의 줄 지급 = 배당 × 딜 배수 × 총 베팅', () => {
    // 행: 2222 3 · 333 44 · 44 555 · 5 6666 · 7777 8, 대각 ↙ = 3S 4S 5S 6S 7S
    const result = spin(MATH, { totalBet: BET }, identity())
    const deal = dealOf(result)
    expect(deal.hands).toEqual(['quads', 'fullHouse', 'fullHouse', 'quads', 'quads', 'high', 'high', 'high', 'high', 'high', 'high', 'straightFlush'])
    expect(result.totalWin).toBe((8 + 2.5 + 2.5 + 8 + 8 + 30) * BET)
    const flush = result.wins.find((win) => win.cardLine === 11)
    expect(flush).toMatchObject({ line: -1, payKind: 'hand', symbol: 'straightFlush', count: 5, multiplier: 30, win: 30 * BET })
    expect(flush?.positions).toEqual([[4, 0], [3, 1], [2, 2], [1, 3], [0, 4]])
    expect(result.stops).toEqual([0, 0, 0, 0, 0])
    expect(deal.dealIndex).toBeNull()
    expect(deal.stage).toBe(0)
    expect(deal.deckSize).toBe(53)
    // 프리 딜 3번째(단계 3, ×3)면 같은 모양이라도 배수가 붙는다.
    const free = spin(MATH, { totalBet: BET }, identity(), freeState(2))
    expect(dealOf(free).multiplier).toBe(3)
    expect(free.wins.every((win) => Number.isInteger(win.win))).toBe(true)
  })

  it('2~6이 빠진 덱에서 A-7-8-9-10은 스트레이트로 지급한다', () => {
    const grid = [
      ['AS', '7H', '8D', '9C', 'TS'],
      ['JS', 'JH', 'QD', 'KC', '8S'],
      ['QS', 'KS', '9H', 'TH', '7S'],
      ['TC', '9S', 'KH', 'QC', 'JD'],
      ['8H', '7D', 'AC', 'AD', 'KD'],
    ]
    const score = scoreDeal(grid, { totalBet: BET, lowRank: 7, multiplier: 6, room: CAP }, CONFIG)
    expect(score.hands[0]).toBe('straight')
    expect(score.wins.find((win) => win.cardLine === 0)?.win).toBe(1 * 6 * BET)
    const standard = scoreDeal(grid, { totalBet: BET, lowRank: 2, multiplier: 1, room: CAP }, CONFIG)
    expect(standard.hands[0]).toBe('high')
  })

  it('셔플이 균등하다(칸별 카드 빈도 χ²)', () => {
    const rng = createSeededRng('chi')
    const deals = 53 * 600
    const first = new Array<number>(53).fill(0)
    const last = new Array<number>(53).fill(0)
    for (let i = 0; i < deals; i += 1) {
      const grid = spinUnchecked(MATH, BET, rng).grid
      first[cardCodeOf(grid[0]?.[0] ?? '') ?? 0] = (first[cardCodeOf(grid[0]?.[0] ?? '') ?? 0] ?? 0) + 1
      last[cardCodeOf(grid[4]?.[4] ?? '') ?? 0] = (last[cardCodeOf(grid[4]?.[4] ?? '') ?? 0] ?? 0) + 1
    }
    const chi = (observed: number[]): number => observed.reduce((sum, o) => sum + (o - 600) ** 2 / 600, 0)
    // 자유도 52, 유의수준 0.001의 임계값 ≈ 90.6
    expect(chi(first)).toBeLessThan(90.6)
    expect(chi(last)).toBeLessThan(90.6)
  }, 60_000)
})

describe('카드 판 — 프리 딜 라운드', () => {
  it('금테 3장이면 프리 딜 6번이 열리고 진입 딜 줄 지급은 그대로', () => {
    const result = spin(MATH, { totalBet: BET }, identity([3, 11, 24]))
    expect(result.features.map((feature) => feature.type)).toEqual(['cardDeal', 'freeSpins'])
    expect(result.features[1]).toEqual({ type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false })
    expect(dealOf(result).gold).toEqual([[3, 0], [1, 2], [4, 4]])
    expect(result.nextState).toEqual({ freeSpinsLeft: 6, freeSpinsTotal: 6, multiplier: 1, carry: { deal: initialDealCarry() } })
    expect(result.totalWin).toBe(59 * BET)
    // 금테 2장은 진입 없음
    expect(spin(MATH, { totalBet: BET }, identity([3, 11])).nextState).toBeUndefined()
  })

  it('딜마다 단계가 오르고(덱 49 → 29, 배수 ×1 → ×7), 추가 딜은 가장 얇은 덱', () => {
    const expected = [
      [3, 49, 1],
      [4, 45, 2],
      [5, 41, 3],
      [6, 37, 4],
      [7, 33, 6],
      [8, 29, 7],
      [8, 29, 7],
      [8, 29, 7],
    ]
    expected.forEach(([lowRank, deckSize, multiplier], dealt) => {
      const deal = dealOf(spin(MATH, { totalBet: BET }, createSeededRng(`s${dealt}`), freeState(dealt)))
      expect([deal.lowRank, deal.deckSize, deal.multiplier, deal.stage, deal.dealIndex]).toEqual([
        lowRank,
        deckSize,
        multiplier,
        Math.min(dealt, 5) + 1,
        dealt,
      ])
      expect(stageDeckCodes(lowRank ?? 2)).toHaveLength(deckSize ?? 0)
    })
  })

  it('프리 딜 소진·리트리거 +2·총 12 상한·carry 누적', () => {
    const state: RoundState = {
      freeSpinsLeft: 2,
      freeSpinsTotal: 6,
      multiplier: 1,
      carry: { deal: { dealt: 4, paid: 100, bestDeal: 100, bestDealIndex: 1, bestHand: 'trips', paidLines: 3 } },
    }
    const plain = spin(MATH, { totalBet: BET }, identity(), state)
    // 단계 5(최저 7): 7S 7H 7D 7C 8S … 포카드가 생긴다.
    expect(plain.nextState?.freeSpinsLeft).toBe(1)
    expect(plain.nextState?.carry?.deal).toMatchObject({ dealt: 5, paid: 100 + plain.totalWin, bestDealIndex: 4, paidLines: 3 + plain.wins.length })
    expect(plain.nextState?.carry?.deal?.bestHand).toBe(summarizeDealRound(state.carry!.deal!, dealOf(plain)).bestHand)

    const retrigger = spin(MATH, { totalBet: BET }, identity([0, 1, 2]), state)
    expect(retrigger.features.filter((f) => f.type === 'freeSpins')).toEqual([{ type: 'freeSpins', spins: 2, multiplier: 1, retrigger: true }])
    expect(retrigger.nextState).toMatchObject({ freeSpinsLeft: 3, freeSpinsTotal: 8 })

    const nearCap = spin(MATH, { totalBet: BET }, identity([0, 1, 2]), { ...state, freeSpinsTotal: 11 })
    expect(nearCap.features.filter((f) => f.type === 'freeSpins' || f.type === 'freeSpinsCapped')).toEqual([
      { type: 'freeSpins', spins: 1, multiplier: 1, retrigger: true },
      { type: 'freeSpinsCapped', requested: 2, granted: 1, cap: 12 },
    ])
    expect(nearCap.nextState).toMatchObject({ freeSpinsLeft: 2, freeSpinsTotal: 12 })

    const last = spin(MATH, { totalBet: BET }, identity(), { ...state, freeSpinsLeft: 1 })
    expect(last.nextState).toBeUndefined()
  })

  it('라운드 누적 상한(2,500배)에 닿으면 잘라 winCapped를 남기고 라운드를 끝낸다', () => {
    const state: RoundState = {
      freeSpinsLeft: 3,
      freeSpinsTotal: 6,
      multiplier: 1,
      carry: { deal: { dealt: 5, paid: CAP - 10, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 } },
    }
    const result = spin(MATH, { totalBet: BET }, identity(), state)
    expect(result.totalWin).toBe(10)
    expect(result.features.at(-1)).toMatchObject({ type: 'winCapped', granted: 10, cap: CAP })
    expect(result.nextState).toBeUndefined()
    expect(result.wins.reduce((sum, win) => sum + win.win, 0)).toBe(10)
  })

  it('상한에 닿아 끝나는 딜은 금테 3장이어도 추가 딜을 싣지 않는다', () => {
    const state: RoundState = {
      freeSpinsLeft: 3,
      freeSpinsTotal: 6,
      multiplier: 1,
      carry: { deal: { dealt: 5, paid: CAP - 10, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 } },
    }
    const result = spin(MATH, { totalBet: BET }, identity([0, 1, 2]), state)
    expect(dealOf(result).gold).toHaveLength(3)
    expect(result.features.some((f) => f.type === 'freeSpins' || f.type === 'freeSpinsCapped')).toBe(false)
    expect(result.nextState).toBeUndefined()
  })

  it('라운드 끝 요약은 이전 carry + 마지막 딜', () => {
    const previous = { dealt: 5, paid: 500, bestDeal: 300, bestDealIndex: 2, bestHand: 'flush' as const, paidLines: 4 }
    const last = dealOf(spin(MATH, { totalBet: BET }, identity(), freeState(5)))
    const summary = summarizeDealRound(previous, last)
    expect(summary.bestHand).toBe('straightFlush')
    expect(summary.bestDeal).toBe(Math.max(300, last.dealWin))
    expect(summary.paidLines).toBe(4 + last.hands.filter((h) => ['quads', 'fullHouse', 'straightFlush', 'straight', 'flush', 'trips', 'five', 'royal'].includes(h)).length)
  })

  it('대기 판은 뒷면 스트립(장식)이고 기존 대기 검사를 통과한다', () => {
    expect(buildGrid(MATH, pickIdleStops(MATH)).flat().every((id) => id === CARD_BACK)).toBe(true)
  })
})

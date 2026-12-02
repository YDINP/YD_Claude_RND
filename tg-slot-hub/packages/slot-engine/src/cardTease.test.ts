import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseGameMath } from './schema.js'
import { spinUnchecked } from './spin.js'
import { createSeededRng } from './rng/seeded.js'
import { hintAt, revealHints } from './cardTease.js'
import { gridToCodes, stageDeckCodes, cardId } from './cards.js'
import { handStrength, rankHandCodes } from './pokerHand.js'
import { CARD_LINES } from './cards.js'
import type { CardDealTrigger, RoundState, SymbolId } from './types.js'

const MATH = parseGameMath(
  JSON.parse(readFileSync(new URL('../../../games/poker-tea-house/math.json', import.meta.url), 'utf8')),
)
const TEASE = MATH.cardDeal!.tease
const BET = 20

function lowRankOf(features: readonly { type: string }[]): number {
  const deal = features.find((feature) => feature.type === 'cardDeal') as CardDealTrigger | undefined
  return deal?.lowRank ?? 2
}

function toGrid(ids: readonly SymbolId[]): SymbolId[][] {
  return Array.from({ length: 5 }, (_, row) => ids.slice(row * 5, row * 5 + 5))
}

describe('기대 연출 판단(cardTease)', () => {
  it('쪼기·예고 판단은 25번째 카드 값과 무관하다(공개된 24장만 본다)', () => {
    const rng = createSeededRng('tease-independent')
    for (let i = 0; i < 400; i += 1) {
      const state: RoundState | undefined =
        i % 2 === 0 ? undefined : { freeSpinsLeft: 3, freeSpinsTotal: 6, multiplier: 1, carry: { deal: { dealt: i % 6, paid: 0, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 } } }
      const result = spinUnchecked(MATH, BET, rng, state)
      const lowRank = lowRankOf(result.features)
      const ids = result.grid.flat()
      const onBoard = new Set(ids)
      const spare = stageDeckCodes(lowRank).map(cardId).find((id) => !onBoard.has(id))
      if (spare === undefined) continue
      const swapped = [...ids.slice(0, 24), spare]
      expect(revealHints(toGrid(swapped), { lowRank }, TEASE)).toEqual(revealHints(result.grid, { lowRank }, TEASE))
    }
  })

  it('문턱 경계: outs = 문턱이면 연출, 문턱 + 1이면 없음', () => {
    const rng = createSeededRng('tease-boundary')
    let checked = 0
    for (let i = 0; i < 300 && checked < 30; i += 1) {
      const result = spinUnchecked(MATH, BET, rng)
      const codes = gridToCodes(result.grid)
      const loose = hintAt(codes, 24, 2, { minRank: 'straight', minChance: 0.001, minOuts: 1 })
      if (loose === null) continue
      expect(hintAt(codes, 24, 2, { minRank: 'straight', minChance: 0.001, minOuts: loose.outs })).toEqual(loose)
      expect(hintAt(codes, 24, 2, { minRank: 'straight', minChance: 0.001, minOuts: loose.outs + 1 })).toBeNull()
      // outs는 줄마다 «그 칸에 놓이면 스트레이트 이상»인 안 보인 카드의 합집합이다.
      const unseen = stageDeckCodes(2).filter((code) => !codes.slice(0, 24).includes(code))
      const outs = unseen.filter((card) =>
        loose.lines.some((line) => {
          const hand = (CARD_LINES[line] ?? []).map((cell) => (cell === 24 ? card : (codes[cell] ?? 0)))
          const [a = 0, b = 0, c = 0, d = 0, e = 0] = hand
          return handStrength(rankHandCodes(a, b, c, d, e, 2)) >= handStrength('straight')
        }),
      )
      expect(loose.outs).toBe(outs.length)
      expect(loose.unseen).toBe(29)
      checked += 1
    }
    expect(checked).toBeGreaterThan(5)
  })

  it('조커 한 장만 남은 줄(outs 1)은 쪼지 않는다', () => {
    // 가로 5줄 앞 4칸 2S 3H 4D 6C: 5가 네 장 다 공개돼 있어 조커만 스트레이트를 만든다.
    // 칸 24가 완성하는 다른 두 줄(세로 5줄 2H 7S 9C KD, 대각 ↘ 3S 8D TH QC)은 무엇이 와도 원페어 이하.
    const board: SymbolId[] = [
      '3S', '5S', '5H', '5D', '2H',
      '5C', '8D', 'AS', 'AH', '7S',
      'AD', 'AC', 'TH', 'KS', '9C',
      'KH', 'JS', 'JH', 'QC', 'KD',
      '2S', '3H', '4D', '6C', 'JD',
    ]
    const codes = gridToCodes(toGrid(board))
    const loose = hintAt(codes, 24, 2, { minRank: 'straight', minChance: 0.001, minOuts: 1 })
    expect(loose).toMatchObject({ outs: 1, lines: [4] })
    expect(hintAt(codes, 24, 2, TEASE)).toBeNull()
    expect(revealHints(toGrid(board), { lowRank: 2 }, TEASE).squeeze).toBe(false)
  })

  it('기본 딜 쪼기 빈도·잡힘률이 기획 범위(쪼기 8~14%, 잡힘 ≥ 20%) 안이다', () => {
    const rng = createSeededRng('tease-rate')
    const deals = 4000
    let squeezes = 0
    let hits = 0
    for (let i = 0; i < deals; i += 1) {
      const result = spinUnchecked(MATH, BET, rng)
      const hints = revealHints(result.grid, { lowRank: 2 }, TEASE)
      if (!hints.squeeze || hints.squeezeHint === null) continue
      squeezes += 1
      const deal = result.features.find((feature) => feature.type === 'cardDeal') as CardDealTrigger
      if (hints.squeezeHint.lines.some((line) => handStrength(deal.hands[line] ?? 'high') >= handStrength('straight'))) hits += 1
    }
    expect(squeezes / deals).toBeGreaterThan(0.08)
    expect(squeezes / deals).toBeLessThan(0.14)
    expect(hits / squeezes).toBeGreaterThan(0.17)
  }, 60_000)
})

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { GameMathSchema, createSeededRng, spinCardDeal, revealHints, type GameMath } from '@tgslot/slot-engine'
import type { FeatureTrigger } from '@tgslot/shared'
import {
  cardDealMatches,
  cardDealOf,
  cardLineKind,
  cardShortLabel,
  dealMarkKey,
  dealMeterView,
  dealMultiplierAt,
  dealRevealInput,
  formatPay,
  freeDealNumber,
  parseDealMark,
} from './dealDirector'

const MATH: GameMath = GameMathSchema.parse(
  JSON.parse(readFileSync(resolve(__dirname, '../../../../games/poker-tea-house/math.json'), 'utf8')),
)
const CONFIG = MATH.cardDeal!

function deal(seed: string) {
  const result = spinCardDeal(MATH, 20, createSeededRng(seed))
  return { grid: result.grid, features: result.features as unknown as FeatureTrigger[] }
}

describe('dealRevealInput — 응답을 공개 계획으로', () => {
  it('상 난 줄만, 그 줄이 완성되는 칸에 표식을 단다', () => {
    for (let i = 0; i < 40; i += 1) {
      const result = deal(`marks-${i}`)
      const feature = cardDealOf(result.features)!
      const input = dealRevealInput(result, CONFIG)
      const paying = feature.hands.filter((hand) => !['twoPair', 'pair', 'high'].includes(hand)).length
      expect(input.marks).toHaveLength(paying)
      for (const mark of input.marks) {
        const parsed = parseDealMark(mark.key)!
        expect(feature.hands[parsed.line]).toBe(parsed.hand)
        const expected = parsed.line < 5 ? parsed.line * 5 + 4 : parsed.line < 10 ? 20 + (parsed.line - 5) : parsed.line === 10 ? 24 : 20
        expect(mark.afterIndex).toBe(expected)
        expect(mark.positions).toHaveLength(5)
      }
    }
  })

  it('금테는 덧그림으로, 두 번째 금테부터 감속하고 세 번째에서 끝난다', () => {
    const grid = deal('gold').grid
    const gold = (cells: number[]): FeatureTrigger[] => [
      { ...cardDealOf(deal('gold').features)!, gold: cells.map((c) => [c % 5, Math.floor(c / 5)] as [number, number]) },
    ]
    const two = dealRevealInput({ grid, features: gold([3, 11]) }, CONFIG)
    expect(two.overlays.map((o) => o.position)).toEqual([[3, 0], [1, 2]])
    expect(two.slowFrom).toBe(11)
    expect(two.slowUntil).toBeUndefined()
    const three = dealRevealInput({ grid, features: gold([3, 11, 17]) }, CONFIG)
    expect(three.slowFrom).toBe(11)
    expect(three.slowUntil).toBe(17)
    const one = dealRevealInput({ grid, features: gold([5]) }, CONFIG)
    expect(one.slowFrom).toBeUndefined()
    // 두 번째 금테가 마지막 칸이면 남은 카드가 없어 감속하지 않는다.
    const last = dealRevealInput({ grid, features: gold([2, 24]) }, CONFIG)
    expect(last.slowFrom).toBeUndefined()
  })

  it('예고·천천히 열기는 엔진 판단 그대로이고 25번째 카드 값과 무관하다', () => {
    let squeezes = 0
    for (let i = 0; i < 200; i += 1) {
      const result = deal(`hint-${i}`)
      const input = dealRevealInput(result, CONFIG)
      const hints = revealHints(result.grid, { lowRank: 2 }, CONFIG.tease)
      expect(input.squeeze).toBe(hints.squeeze)
      expect(input.tease.map((t) => t.index)).toEqual(hints.tease.map((h) => h.index))
      if (input.squeeze) {
        squeezes += 1
        expect(input.squeezePositions?.length ?? 0).toBeGreaterThan(0)
        // 25번째 카드를 다른 카드로 바꿔도 판단이 같다.
        const swapped = result.grid.map((row) => [...row])
        const other = swapped[0]![0]!
        swapped[4]![4] = other === 'JOKER' ? '2S' : other
        expect(dealRevealInput({ ...result, grid: swapped }, CONFIG).squeeze).toBe(true)
      }
    }
    expect(squeezes).toBeGreaterThan(0)
  })
})

describe('표시 값', () => {
  it('표식 키는 줄·족보를 오간다', () => {
    expect(parseDealMark(dealMarkKey(7, 'fullHouse'))).toEqual({ hand: 'fullHouse', line: 7 })
    expect(parseDealMark('nope')).toBeNull()
  })

  it('줄 이름: 가로 1~5, 세로 1~5, 대각 둘', () => {
    expect(cardLineKind(0)).toEqual({ kind: 'row', n: 1 })
    expect(cardLineKind(7)).toEqual({ kind: 'column', n: 3 })
    expect(cardLineKind(10).kind).toBe('diagDown')
    expect(cardLineKind(11).kind).toBe('diagUp')
  })

  it('배당 숫자', () => {
    expect(formatPay(0.5)).toBe('0.5')
    expect(formatPay(2.5)).toBe('2.5')
    expect(formatPay(150)).toBe('150')
  })

  it('프리 딜 띠: 도는 중엔 이제 깔릴 딜, 쉬는 중엔 판 위 딜, 첫 딜 전엔 아무것도 안 빠짐', () => {
    expect(dealMeterView(CONFIG, { dealt: 0 }, null, false)).toMatchObject({ removed: 0, step: 0, pending: true, multiplier: 1 })
    expect(dealMeterView(CONFIG, { dealt: 0 }, null, true)).toMatchObject({ removed: 1, step: 0, pending: false })
    const board = { dealIndex: 4, lowRank: 7, multiplier: 6, stage: 5 }
    expect(dealMeterView(CONFIG, { dealt: 5 }, board, false)).toMatchObject({ removed: 5, multiplier: 6, step: 4 })
    expect(dealMeterView(CONFIG, { dealt: 5 }, board, true)).toMatchObject({ removed: 6, multiplier: 7, step: 5 })
    // 추가 딜은 가장 얇은 덱에 머문다.
    expect(dealMeterView(CONFIG, { dealt: 9 }, null, true)).toMatchObject({ removed: 6, multiplier: 7, step: 5 })
    // 새로고침으로 이어 온 라운드(판 없음): 덱·사다리 모두 끝낸 딜(3번째, ×3) 시점.
    expect(dealMeterView(CONFIG, { dealt: 3 }, null, false)).toMatchObject({ removed: 3, step: 2, multiplier: 3, pending: false })
    expect(dealMeterView(CONFIG, { dealt: 0 }, null, false).ladder).toEqual([1, 2, 3, 4, 6, 7])
  })

  it('프리 딜 번호', () => {
    expect(freeDealNumber(6, 6, false)).toBe(1)
    expect(freeDealNumber(6, 6, true)).toBe(1)
    expect(freeDealNumber(4, 6, false)).toBe(2)
    expect(freeDealNumber(4, 6, true)).toBe(3)
    expect(freeDealNumber(0, 8, false)).toBe(8)
  })

  it('가장 큰 딜의 배수와 카드 짧은 이름', () => {
    expect(dealMultiplierAt(CONFIG, 5)).toBe(7)
    expect(dealMultiplierAt(CONFIG, 0)).toBe(1)
    expect(dealMultiplierAt(CONFIG, null)).toBe(1)
    expect(cardShortLabel('TS')).toEqual({ rank: '10', suit: 'S' })
    expect(cardShortLabel('JOKER')).toBeNull()
  })
})

describe('buildSpinToOptions — 카드 판', () => {
  it('카드 판이면 릴 멈춤 위치(stops)·프리스핀 빠름 옵션 없이 카드 공개 계획만 넘긴다', async () => {
    const { buildSpinToOptions } = await import('../store/game')
    const result = deal('spin-to')
    const response = { ...result, stops: [3, 1, 4, 1, 5], isFreeSpin: true, mutations: [], wins: [] } as never
    const options = buildSpinToOptions(response, MATH)
    expect(options).toEqual({ reveal: dealRevealInput(result, CONFIG) })
    expect(options).not.toHaveProperty('fast')
    expect(options).not.toHaveProperty('gridBefore')
  })
})

describe('formatDealMultiple — 결과 화면 배수', () => {
  it('반올림으로 부풀리지 않는다', async () => {
    const { formatDealMultiple } = await import('../components/game/DealSummary')
    expect(formatDealMultiple(247.5)).toBe('247.5')
    expect(formatDealMultiple(247.96)).toBe('247.9')
    expect(formatDealMultiple(22)).toBe('22')
    expect(formatDealMultiple(1234.9)).toBe('1234')
    expect(formatDealMultiple(0)).toBe('0')
  })
})

describe('cardDealMatches — 공정성 검증(카드 25장·금테)', () => {
  it('같은 시드로 다시 깐 판은 일치, 카드 한 장이나 금테가 다르면 불일치', () => {
    const shown = deal('fair-1')
    expect(cardDealMatches(deal('fair-1'), shown)).toBe(true)
    expect(cardDealMatches(deal('fair-2'), shown)).toBe(false)
    const swapped = shown.grid.map((row) => [...row])
    const first = swapped[0]![0]!
    swapped[0]![0] = swapped[4]![4]!
    swapped[4]![4] = first
    expect(cardDealMatches({ ...shown, grid: swapped }, shown)).toBe(false)
    const noGold = shown.features.map((f) => (f.type === 'cardDeal' ? { ...f, gold: [[9, 9]] } : f))
    expect(cardDealMatches({ ...shown, features: noGold }, shown)).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { CARD_LINES, cardCodeOf, cardId, cellPosition, lineCompletesAt, linesThroughCell, stageDeckCodes, standardDeckIds } from './cards.js'

describe('카드 표기', () => {
  it('표준 순서: 숫자 오름차순, 숫자 안 ♠♥♦♣, 맨 끝 조커(셔플 계약)', () => {
    const deck = standardDeckIds()
    expect(deck).toHaveLength(53)
    expect(deck.slice(0, 5)).toEqual(['2S', '2H', '2D', '2C', '3S'])
    expect(deck.slice(-6)).toEqual(['KC', 'AS', 'AH', 'AD', 'AC', 'JOKER'])
    expect(new Set(deck).size).toBe(53)
    for (const id of deck) expect(cardId(cardCodeOf(id) ?? -1)).toBe(id)
    expect(cardCodeOf('BACK')).toBeUndefined()
    expect(deck).toContain('TS')
  })

  it('단계 덱은 낮은 숫자를 빼고 표준 순서와 조커를 유지한다', () => {
    expect([2, 3, 4, 5, 6, 7, 8].map((low) => stageDeckCodes(low).length)).toEqual([53, 49, 45, 41, 37, 33, 29])
    expect(stageDeckCodes(8).map(cardId).slice(0, 4)).toEqual(['8S', '8H', '8D', '8C'])
    expect(stageDeckCodes(8).at(-1)).toBe(52)
  })

  it('줄 12개와 완성 칸: 마지막 줄(칸 20~24)에서 8줄이 정해진다', () => {
    expect(CARD_LINES).toHaveLength(12)
    expect(CARD_LINES[10]).toEqual([0, 6, 12, 18, 24])
    expect(CARD_LINES[11]).toEqual([4, 8, 12, 16, 20])
    expect(CARD_LINES[7]).toEqual([2, 7, 12, 17, 22])
    const completes = CARD_LINES.map((_, line) => lineCompletesAt(line))
    expect(completes).toEqual([4, 9, 14, 19, 24, 20, 21, 22, 23, 24, 24, 20])
    expect(completes.filter((cell) => cell >= 20)).toHaveLength(8)
    expect(linesThroughCell(12)).toEqual([2, 7, 10, 11])
    expect(cellPosition(13)).toEqual([3, 2])
  })
})

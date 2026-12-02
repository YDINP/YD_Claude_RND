import { describe, expect, it } from 'vitest'
import { betMultipleText, bestStepWin, freeOnlyAvoid, starsLanded, starsOnBoard, toyBoxSpinOptions, turnBandState, turnsBeforeSpin } from './toyTurns'

const LADDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('turnBandState', () => {
  it('회전 수 → 다음 배수와 한 바퀴 칸', () => {
    expect(turnBandState(0, LADDER)).toEqual({ multiplier: 1, lapFilled: 0, atMax: false })
    expect(turnBandState(3, LADDER)).toEqual({ multiplier: 4, lapFilled: 3, atMax: false })
    expect(turnBandState(5, LADDER)).toEqual({ multiplier: 6, lapFilled: 1, atMax: false })
  })

  it('열쇠가 떨어지는 순간엔 4칸이 찬 채로 보인다', () => {
    expect(turnBandState(4, LADDER, true).lapFilled).toBe(4)
    expect(turnBandState(4, LADDER).lapFilled).toBe(0)
    expect(turnBandState(0, LADDER, true).lapFilled).toBe(0)
  })

  it('×10 위로는 오르지 않고 «최대»다', () => {
    expect(turnBandState(9, LADDER)).toMatchObject({ multiplier: 10, atMax: true })
    expect(turnBandState(23, LADDER)).toMatchObject({ multiplier: 10, atMax: true, lapFilled: 3 })
  })
})

describe('turnsBeforeSpin / toyBoxSpinOptions', () => {
  const step = { index: 0, wins: [], removed: [], refill: [], multiplier: 1, stepWin: 0 }

  it('유료 판은 0', () => {
    expect(turnsBeforeSpin({ isFreeSpin: false, cascades: [step, step] } as never)).toBe(0)
  })

  it('프리스핀은 응답 뒤 누적에서 이 스핀 단계 수를 뺀다', () => {
    const freeSpins = { left: 4, total: 10, multiplier: 1, totalBet: 100, carry: { turnBox: { turns: 7, paid: 0, laps: 1, bestSpin: 0 } } }
    expect(turnsBeforeSpin({ isFreeSpin: true, cascades: [step, step, step], freeSpins } as never)).toBe(4)
  })

  it('라운드 끝 판은 요약의 누적에서 뺀다', () => {
    const summary = { totalWin: 0, spins: 10, turnBox: { turns: 12, multiplier: 10, laps: 3, bestSpin: 0 } }
    expect(turnsBeforeSpin({ isFreeSpin: true, cascades: [step], freeSpins: null, freeSpinsSummary: summary } as never)).toBe(11)
  })

  it('베팅 미만 당첨이면 짧은 시간표', () => {
    const base = { isFreeSpin: false, cascades: [step], totalBet: 100 }
    expect(toyBoxSpinOptions({ ...base, totalWin: 40 } as never)).toEqual({ freeSpin: false, turnsStart: 0, under: true })
    expect(toyBoxSpinOptions({ ...base, totalWin: 100 } as never).under).toBe(false)
    expect(toyBoxSpinOptions({ ...base, totalWin: 0 } as never).under).toBe(false)
  })
})

describe('기타', () => {
  it('starsOnBoard', () => {
    expect(starsOnBoard([['star', 'a'], ['b', 'star']], 'star')).toBe(2)
    expect(starsOnBoard(undefined, 'star')).toBe(0)
  })

  it('freeOnlyAvoid는 프리스핀 스트립에 없는 심볼만, 라운드 중일 때만 준다', () => {
    const math = { strips: [['a', 'pink', 'b']], turnBox: { freeStrips: [['a', 'b']] } }
    expect(freeOnlyAvoid(math, true)).toEqual(['pink'])
    expect(freeOnlyAvoid(math, false)).toEqual([])
    expect(freeOnlyAvoid({ strips: [['a']] }, true)).toEqual([])
  })

  it('starsLanded는 멈춘 열까지만 센다', () => {
    const grid = [
      ['star', 'a', 'star'],
      ['b', 'star', 'c'],
    ]
    expect(starsLanded(grid, 'star', 0)).toBe(1)
    expect(starsLanded(grid, 'star', 1)).toBe(2)
    expect(starsLanded(grid, 'star', 4)).toBe(3)
    expect(starsLanded(undefined, 'star', 4)).toBe(0)
  })

  it('bestStepWin은 가장 큰 지급을 고른다', () => {
    expect(
      bestStepWin({
        wins: [
          { symbol: 'top', count: 3, ways: 2, win: 12 },
          { symbol: 'robot', count: 4, ways: 1, win: 46 },
        ],
      }),
    ).toEqual({ symbol: 'robot', count: 4, ways: 1, win: 46 })
    expect(bestStepWin({ wins: [] })).toBeNull()
  })

  it('betMultipleText', () => {
    expect(betMultipleText(7420, 100)).toBe('74.2')
    expect(betMultipleText(130700, 100)).toBe('1307')
    expect(betMultipleText(0, 100)).toBe('0')
  })
})

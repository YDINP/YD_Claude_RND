import { describe, expect, it } from 'vitest'
import { HAND_RANKS, evaluateHand, evaluateHandCodes, handStrength, rankHandCodes } from './pokerHand.js'
import { JOKER_CODE, cardCodeOf, rankOf, stageDeckCodes } from './cards.js'
import type { HandRank } from './types.js'

/** 5장 조합 전수 → 족보별 조합 수(HAND_RANKS 순). */
function distribution(deck: readonly number[], lowRank: number): number[] {
  const counts = new Map<HandRank, number>()
  const n = deck.length
  const at = (i: number): number => deck[i] ?? 0
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let c = b + 1; c < n; c += 1)
        for (let d = c + 1; d < n; d += 1)
          for (let e = d + 1; e < n; e += 1) {
            const rank = rankHandCodes(at(a), at(b), at(c), at(d), at(e), lowRank)
            counts.set(rank, (counts.get(rank) ?? 0) + 1)
          }
  return HAND_RANKS.map((rank) => counts.get(rank) ?? 0)
}

const ids = (list: string): string[] => list.split(' ')

describe('족보 판정기 — 전수 분포', () => {
  it('52장(조커 없음) 표준 분포와 조합 수까지 같다', () => {
    const deck = stageDeckCodes(2).filter((code) => code !== JOKER_CODE)
    // five, royal, straightFlush, quads, fullHouse, flush, straight, trips, twoPair, pair, high
    expect(distribution(deck, 2)).toEqual([0, 4, 36, 624, 3744, 5108, 10200, 54912, 123552, 1098240, 1302540])
  })

  // 기획서 §2-4·§3-3과 같은 값(53장 = C(53,5) 2,869,685 조합). 단계 덱은 숫자 2..(lowRank−1)을 뺀 덱이다.
  const STAGES: [number, number[]][] = [
    [2, [13, 24, 180, 3120, 6552, 7804, 20532, 137280, 123552, 1268088, 1302540]],
    [3, [12, 24, 160, 2640, 5544, 4964, 18504, 105600, 95040, 875736, 798660]],
    [4, [11, 24, 140, 2200, 4620, 3004, 16476, 79200, 71280, 581724, 463080]],
    [5, [10, 24, 120, 1800, 3780, 1704, 14448, 57600, 51840, 368172, 249900]],
    [6, [9, 24, 100, 1440, 3024, 884, 12420, 40320, 36288, 218988, 122400]],
    [7, [8, 24, 80, 1120, 2352, 400, 10392, 26880, 24192, 119868, 52020]],
    [8, [7, 24, 60, 840, 1764, 140, 8364, 16800, 15120, 58296, 17340]],
  ]
  for (const [lowRank, expected] of STAGES) {
    it(`최저 숫자 ${lowRank} 덱(${stageDeckCodes(lowRank).length}장) 전수 분포가 고정값과 같다`, () => {
      expect(distribution(stageDeckCodes(lowRank), lowRank)).toEqual(expected)
    }, 30_000)
  }
})

describe('조커 직접 규칙 = 무차별 대입', () => {
  for (const lowRank of [2, 3, 4, 5, 6, 7, 8]) {
    it(`최저 숫자 ${lowRank}: 조커가 낀 모든 5장에서 같은 족보, 대신 카드로 다시 판정해도 같은 족보`, () => {
      const real = stageDeckCodes(lowRank).filter((code) => code !== JOKER_CODE)
      // 조커가 대신할 수 있는 카드 = 지금 덱 숫자의 52장 중 카드(같은 카드를 한 번 더 대신해도 된다).
      const subs = real
      const n = real.length
      const at = (i: number): number => real[i] ?? 0
      let checked = 0
      for (let a = 0; a < n; a += 1)
        for (let b = a + 1; b < n; b += 1)
          for (let c = b + 1; c < n; c += 1)
            for (let d = c + 1; d < n; d += 1) {
              const direct = rankHandCodes(JOKER_CODE, at(a), at(b), at(c), at(d), lowRank)
              let best = 0
              for (const sub of subs) {
                const strength = handStrength(rankHandCodes(sub, at(a), at(b), at(c), at(d), lowRank))
                if (strength > best) best = strength
              }
              if (handStrength(direct) !== best) {
                throw new Error(`불일치: ${[a, b, c, d].map((i) => at(i)).join(',')} 직접 ${direct}, 대입 ${best}`)
              }
              const { rank, jokerAs } = evaluateHandCodes([at(a), at(b), JOKER_CODE, at(c), at(d)], lowRank)
              const as = jokerAs === null ? undefined : cardCodeOf(jokerAs)
              if (rank !== direct || as === undefined || rankOf(as) < lowRank) throw new Error(`대신 카드 없음: ${rank}`)
              if (rankHandCodes(at(a), at(b), as, at(c), at(d), lowRank) !== rank) {
                throw new Error(`대신 카드 ${jokerAs}로 다시 판정한 족보가 ${rank}가 아니다`)
              }
              checked += 1
            }
      expect(checked).toBeGreaterThan(0)
    }, 60_000)
  }
})

describe('족보 판정기 — 사례', () => {
  it('A는 가장 낮은 숫자 바로 아래로도 이어진다(단계별)', () => {
    expect(evaluateHand(ids('AS 2H 3D 4C 5S')).rank).toBe('straight')
    expect(evaluateHand(ids('AS 7H 8D 9C TS'), { lowRank: 7 }).rank).toBe('straight')
    // 표준 덱 기준이면 A-7-8-9-10은 스트레이트가 아니다.
    expect(evaluateHand(ids('AS 7H 8D 9C TS')).rank).toBe('high')
    expect(evaluateHand(ids('AH 8H 9H TH JH'), { lowRank: 8 }).rank).toBe('straightFlush')
    expect(evaluateHand(ids('TS JH QD KC AS')).rank).toBe('straight')
  })

  it('로열 스트레이트 플러시(조커 포함)', () => {
    expect(evaluateHand(ids('TH JH QH KH AH')).rank).toBe('royal')
    const joker = evaluateHand(ids('TH JH JOKER KH AH'))
    expect(joker).toEqual({ rank: 'royal', jokerAs: 'QH' })
    // 9-10-J-Q 같은 무늬 + 조커 → K로 이어지는 스트레이트 플러시(로열 아님)
    expect(evaluateHand(ids('9S TS JS QS JOKER')).rank).toBe('straightFlush')
  })

  it('조커는 줄마다 가장 좋은 카드가 된다', () => {
    expect(evaluateHand(ids('7S 7H 7D 7C JOKER'))).toEqual({ rank: 'five', jokerAs: '7S' })
    expect(evaluateHand(ids('7S 7H 7D 2C JOKER'))).toEqual({ rank: 'quads', jokerAs: '7C' })
    expect(evaluateHand(ids('7S 7H 2D 2C JOKER'))).toEqual({ rank: 'fullHouse', jokerAs: '7D' })
    expect(evaluateHand(ids('2H 7H 9H KH JOKER'))).toEqual({ rank: 'flush', jokerAs: 'AH' })
    expect(evaluateHand(ids('5S 6H 8D 9C JOKER'))).toEqual({ rank: 'straight', jokerAs: '7S' })
    expect(evaluateHand(ids('7S 7H 2D 9C JOKER')).rank).toBe('trips')
    expect(evaluateHand(ids('2S 7H 9D KC JOKER')).rank).toBe('pair')
  })

  it('조커는 지금 덱의 숫자로만 대신한다(빠진 숫자로는 안 된다)', () => {
    // 2~6이 빠진 덱(최저 7): 8-9-10-J + 조커 → 7이나 Q로 스트레이트. 대신 카드 숫자는 7 이상.
    const hand = evaluateHand(ids('8S 9H TD JC JOKER'), { lowRank: 7 })
    expect(hand.rank).toBe('straight')
    expect(hand.jokerAs).toBe('QS')
  })

  it('투페어·원페어·노페어', () => {
    expect(evaluateHand(ids('7S 7H 2D 2C 9S')).rank).toBe('twoPair')
    expect(evaluateHand(ids('7S 7H 2D 3C 9S')).rank).toBe('pair')
    expect(evaluateHand(ids('7S 8H 2D 3C KS')).rank).toBe('high')
  })
})

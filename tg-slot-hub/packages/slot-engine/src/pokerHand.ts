import { ACE, JOKER_CODE, cardCode, cardCodeOf, cardId, rankOf, suitOf } from './cards.js'
import type { HandRank, SymbolId } from './types.js'

/**
 * 포커 족보 판정(카드 판 cardDeal). 순수 함수이고 RNG를 쓰지 않는다.
 *
 * - 덱의 최저 숫자 `lowRank`(2..8)를 받는다. A는 가장 높은 숫자이면서 «lowRank 바로 아래»로도 이어진다
 *   (표준 덱 A-2-3-4-5, 2~6을 뺀 덱 A-7-8-9-10).
 * - 조커(코드 52)는 그 줄에서 가장 좋은 족보가 되도록 **지금 덱에 있는 숫자**의 아무 카드나 대신한다.
 *   같은 카드를 한 번 더 대신해도 된다(그래서 파이브카드가 있다). 판정은 무차별 대입이 아니라 직접 규칙이고,
 *   테스트가 «조커를 모든 카드로 바꿔 본 최선»과 단계 덱 전수로 일치함을 고정한다.
 */

/** 족보, 좋은 것부터. */
export const HAND_RANKS: readonly HandRank[] = [
  'five',
  'royal',
  'straightFlush',
  'quads',
  'fullHouse',
  'flush',
  'straight',
  'trips',
  'twoPair',
  'pair',
  'high',
]

const STRENGTH: Record<HandRank, number> = {
  five: 10,
  royal: 9,
  straightFlush: 8,
  quads: 7,
  fullHouse: 6,
  flush: 5,
  straight: 4,
  trips: 3,
  twoPair: 2,
  pair: 1,
  high: 0,
}

/** 족보의 세기(클수록 좋음). `high` = 0, `five` = 10. */
export function handStrength(rank: HandRank): number {
  return STRENGTH[rank]
}

export interface HandResult {
  rank: HandRank
  /** 조커가 대신한 카드 id. 조커가 없으면 null. 표시·공정성 설명용(지급은 `rank`만 본다). */
  jokerAs: SymbolId | null
}

function wheelMask(lowRank: number): number {
  return (1 << ACE) | (0b1111 << lowRank)
}

const ROYAL_MASK = 0b11111 << 10

/**
 * 숫자 비트마스크(서로 다른 숫자 ≤ 5개)를 담는 가장 높은 스트레이트 창의 시작 숫자.
 * A 낮은 창(A, lowRank..lowRank+3)은 1을 돌려준다. 없으면 0.
 */
function bestWindow(mask: number, lowRank: number): number {
  for (let start = ACE - 4; start >= lowRank; start -= 1) {
    if ((mask & ~(0b11111 << start)) === 0) return start
  }
  if ((mask & ~wheelMask(lowRank)) === 0) return 1
  return 0
}

/** 창 시작 숫자 → 그 창의 숫자 비트마스크. */
function windowMask(start: number, lowRank: number): number {
  return start === 1 ? wheelMask(lowRank) : 0b11111 << start
}

/**
 * 조커 없는 5장(같은 카드가 겹쳐도 됨 — 무차별 대입 검증용). 감사 MC의 뜨거운 경로라 배열을 만들지 않는다.
 * 같은 숫자 쌍의 수(10쌍 비교)로 모양을 가른다: 0 노페어 · 1 원페어 · 2 투페어 · 3 트리플 · 4 풀하우스 · 6 포카드 · 10 파이브.
 */
function rankRealFive(a: number, b: number, c: number, d: number, e: number, lowRank: number): HandRank {
  const ra = a >> 2
  const rb = b >> 2
  const rc = c >> 2
  const rd = d >> 2
  const re = e >> 2
  const sa = a & 3
  const sameSuit = sa === (b & 3) && sa === (c & 3) && sa === (d & 3) && sa === (e & 3)
  const eq =
    (ra === rb ? 1 : 0) + (ra === rc ? 1 : 0) + (ra === rd ? 1 : 0) + (ra === re ? 1 : 0) +
    (rb === rc ? 1 : 0) + (rb === rd ? 1 : 0) + (rb === re ? 1 : 0) +
    (rc === rd ? 1 : 0) + (rc === re ? 1 : 0) + (rd === re ? 1 : 0)
  if (eq === 0) {
    const mask = (1 << (ra + 2)) | (1 << (rb + 2)) | (1 << (rc + 2)) | (1 << (rd + 2)) | (1 << (re + 2))
    const low = mask & -mask
    const straight = mask === low * 0b11111 || mask === wheelMask(lowRank)
    if (sameSuit) return straight ? (mask === ROYAL_MASK ? 'royal' : 'straightFlush') : 'flush'
    return straight ? 'straight' : 'high'
  }
  if (eq === 10) return 'five'
  if (eq === 6) return 'quads'
  if (eq === 4) return 'fullHouse'
  if (sameSuit) return 'flush'
  if (eq === 3) return 'trips'
  return eq === 2 ? 'twoPair' : 'pair'
}

interface JokerShape {
  mask: number
  /** 같은 숫자 쌍의 수(6쌍 비교). 0 서로 다름 · 1 원페어 · 2 투페어 · 3 트리플 · 6 포카드. */
  eq: number
  sameSuit: boolean
  suit: number
}

function jokerShape(a: number, b: number, c: number, d: number): JokerShape {
  const ra = a >> 2
  const rb = b >> 2
  const rc = c >> 2
  const rd = d >> 2
  const suit = a & 3
  return {
    mask: (1 << (ra + 2)) | (1 << (rb + 2)) | (1 << (rc + 2)) | (1 << (rd + 2)),
    eq:
      (ra === rb ? 1 : 0) + (ra === rc ? 1 : 0) + (ra === rd ? 1 : 0) +
      (rb === rc ? 1 : 0) + (rb === rd ? 1 : 0) + (rc === rd ? 1 : 0),
    sameSuit: suit === (b & 3) && suit === (c & 3) && suit === (d & 3),
    suit,
  }
}

/** 조커 1장 + 진짜 카드 4장(서로 다른 카드)의 족보. 직접 규칙. */
function rankJoker(shape: JokerShape, lowRank: number): HandRank {
  const { mask, eq, sameSuit } = shape
  if (eq === 6) return 'five'
  if (sameSuit) {
    if ((mask & ~ROYAL_MASK) === 0) return 'royal'
    return bestWindow(mask, lowRank) !== 0 ? 'straightFlush' : 'flush'
  }
  if (eq === 3) return 'quads'
  if (eq === 2) return 'fullHouse'
  if (eq === 1) return 'trips'
  return bestWindow(mask, lowRank) !== 0 ? 'straight' : 'pair'
}

/** 같은 숫자 `rank`의 카드들이 쓰지 않은 첫 무늬(♠ ♥ ♦ ♣ 순). 다 쓰였으면 ♠. */
function freeSuit(cards: readonly number[], rank: number): number {
  for (let s = 0; s < 4; s += 1) {
    if (!cards.some((code) => rankOf(code) === rank && suitOf(code) === s)) return s
  }
  return 0
}

/** 조커가 대신한 카드(표시용). `rank`는 `rankJoker`의 결과여야 한다. */
function jokerCard(cards: readonly number[], shape: JokerShape, rank: HandRank, lowRank: number): number {
  const ranksDesc = cards.map(rankOf).sort((x, y) => y - x)
  const top = ranksDesc[0] ?? ACE
  const countOf = (r: number): number => cards.filter((code) => rankOf(code) === r).length
  switch (rank) {
    case 'five':
      return cardCode(top, 0)
    case 'royal':
    case 'straightFlush':
    case 'straight': {
      const start = rank === 'royal' ? 10 : bestWindow(shape.mask, lowRank)
      const missingMask = windowMask(start, lowRank) & ~shape.mask
      let missing = ACE
      for (let r = ACE; r >= 2; r -= 1) if ((missingMask & (1 << r)) !== 0) { missing = r; break }
      return cardCode(missing, rank === 'straight' ? 0 : shape.suit)
    }
    case 'flush': {
      for (let r = ACE; r >= lowRank; r -= 1) if ((shape.mask & (1 << r)) === 0) return cardCode(r, shape.suit)
      return cardCode(ACE, shape.suit)
    }
    case 'quads': {
      const r = ranksDesc.find((x) => countOf(x) === 3) ?? top
      return cardCode(r, freeSuit(cards, r))
    }
    case 'fullHouse':
    case 'trips': {
      const r = ranksDesc.find((x) => countOf(x) === 2) ?? top
      return cardCode(r, freeSuit(cards, r))
    }
    default: {
      const card = cards.find((code) => rankOf(code) === top) ?? cardCode(top, 0)
      return cardCode(top, (suitOf(card) + 1) & 3)
    }
  }
}

/**
 * 카드 코드 5장의 족보만(조커 대신 카드 계산 없음). 감사 MC의 뜨거운 경로가 쓴다.
 * 조커는 1장까지(덱에 1장뿐). 조커가 없으면 같은 카드가 겹쳐도 판정한다(검증용).
 */
export function rankHandCodes(a: number, b: number, c: number, d: number, e: number, lowRank: number): HandRank {
  if (a === JOKER_CODE) return rankJoker(jokerShape(b, c, d, e), lowRank)
  if (b === JOKER_CODE) return rankJoker(jokerShape(a, c, d, e), lowRank)
  if (c === JOKER_CODE) return rankJoker(jokerShape(a, b, d, e), lowRank)
  if (d === JOKER_CODE) return rankJoker(jokerShape(a, b, c, e), lowRank)
  if (e === JOKER_CODE) return rankJoker(jokerShape(a, b, c, d), lowRank)
  return rankRealFive(a, b, c, d, e, lowRank)
}

/** 카드 코드 5장의 족보와 조커가 대신한 카드. */
export function evaluateHandCodes(cards: readonly number[], lowRank: number): HandResult {
  if (cards.length !== 5) throw new RangeError(`카드 5장이 필요하다: ${cards.length}`)
  const [a = 0, b = 0, c = 0, d = 0, e = 0] = cards
  const jokers = cards.filter((code) => code === JOKER_CODE).length
  if (jokers > 1) throw new RangeError('조커는 1장까지다')
  const rank = rankHandCodes(a, b, c, d, e, lowRank)
  if (jokers === 0) return { rank, jokerAs: null }
  const real = cards.filter((code) => code !== JOKER_CODE)
  const shape = jokerShape(real[0] ?? 0, real[1] ?? 0, real[2] ?? 0, real[3] ?? 0)
  return { rank, jokerAs: cardId(jokerCard(real, shape, rank, lowRank)) }
}

/** 카드 id 5장의 족보. `lowRank`는 덱의 최저 숫자(표준 덱 2). */
export function evaluateHand(cards: readonly SymbolId[], options: { lowRank: number } = { lowRank: 2 }): HandResult {
  const codes = cards.map((id) => {
    const code = cardCodeOf(id)
    if (code === undefined) throw new RangeError(`카드가 아니다: ${id}`)
    return code
  })
  return evaluateHandCodes(codes, options.lowRank)
}

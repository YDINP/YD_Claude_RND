/**
 * 카드 판 문구 조각(족보·줄·카드 이름). 족보 이름은 표준 이름 그대로(줄임말 금지), 투페어·원페어는 «상 없음».
 */
import { isPayingHand, type HandRank } from '@tgslot/slot-engine'
import type { TranslationKey } from '../../i18n'
import { cardLineKind, cardShortLabel, SUIT_GLYPH } from '../../lib/dealDirector'

type T = (key: TranslationKey, vars?: Record<string, string | number>) => string

export const HAND_LABEL_KEY: Record<HandRank, TranslationKey> = {
  five: 'teahouseHandFive',
  royal: 'teahouseHandRoyal',
  straightFlush: 'teahouseHandStraightFlush',
  quads: 'teahouseHandQuads',
  fullHouse: 'teahouseHandFullHouse',
  flush: 'teahouseHandFlush',
  straight: 'teahouseHandStraight',
  trips: 'teahouseHandTrips',
  twoPair: 'teahouseHandTwoPair',
  pair: 'teahouseHandPair',
  high: 'teahouseHandHigh',
}

export function handLabel(t: T, hand: string): string {
  const key = HAND_LABEL_KEY[hand as HandRank]
  return key === undefined ? hand : t(key)
}

/** 띠·결과 화면용: 상 없는 족보는 «상 없음». */
export function prizeLabel(t: T, hand: HandRank): string {
  return isPayingHand(hand) ? t(HAND_LABEL_KEY[hand]) : t('teahouseNoPrize')
}

/** «가로 3번 줄» «세로 2번 줄» «대각 ↘». */
export function cardLineLabel(t: T, line: number): string {
  const { kind, n } = cardLineKind(line)
  if (kind === 'row') return t('teahouseLineRow', { n })
  if (kind === 'column') return t('teahouseLineColumn', { n })
  return t(kind === 'diagDown' ? 'teahouseLineDiagDown' : 'teahouseLineDiagUp')
}

/** «♠K», «♥10», 조커는 «조커». */
export function cardLabel(t: T, id: string): string {
  if (id === 'JOKER') return t('teahouseJoker')
  const card = cardShortLabel(id)
  return card === null ? id : `${SUIT_GLYPH[card.suit]}${card.rank}`
}

/**
 * WinStrip 한 줄 문구가 화면 폭(줄 그림·여백 제외)에 한 줄로 들어가는 글자 크기(px). 13px에서 9.5px까지 줄인다.
 * 한글·전각은 1em, 그 밖은 0.58em으로 어림한다(측정 없이 — 캔버스 리사이즈를 일으키지 않게 높이를 고정하는 것이 목적).
 */
export function fitLineFontPx(text: string, width: number = typeof window === 'undefined' ? 390 : window.innerWidth): number {
  let ems = 0
  for (const char of text) ems += (char.codePointAt(0) ?? 0) >= 0x1100 && !/[←-⇿♠-♧︎]/.test(char) ? 1 : 0.58
  const room = Math.max(160, width - 64)
  return Math.max(9.5, Math.min(13, Math.floor((room / Math.max(1, ems)) * 2) / 2))
}

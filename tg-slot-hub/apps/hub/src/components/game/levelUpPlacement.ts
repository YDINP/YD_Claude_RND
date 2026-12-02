/**
 * 레벨업 카드 자리 — 순수 함수. 릴 창 윗변 위에 카드가 들어갈 빈 곳이 있으면 «무대 모드»(창 바로 위),
 * 없으면 «상단바 모드»(화면 위 고정, 상단바를 덮는다). 어느 쪽이든 릴은 가리지 않는다.
 */
export const LEVEL_UP_CARD_HEIGHT = 56
export const LEVEL_UP_CARD_GAP = 8

export type LevelUpPlacement = { mode: 'stage'; top: number } | { mode: 'bar' }

export function levelUpPlacement(input: {
  /** 무대 기준 릴 창 윗변(px). 모르면 null. */
  windowTop: number | null
  cardHeight?: number
  gap?: number
}): LevelUpPlacement {
  const cardHeight = input.cardHeight ?? LEVEL_UP_CARD_HEIGHT
  const gap = input.gap ?? LEVEL_UP_CARD_GAP
  const { windowTop } = input
  if (windowTop === null || !Number.isFinite(windowTop)) return { mode: 'bar' }
  const top = windowTop - gap - cardHeight
  return top >= 0 ? { mode: 'stage', top: Math.round(top) } : { mode: 'bar' }
}

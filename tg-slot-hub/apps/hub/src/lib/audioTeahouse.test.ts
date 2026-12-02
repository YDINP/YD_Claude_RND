import { describe, expect, it } from 'vitest'
import { teahouseHandTier } from './audioTeahouse'

describe('teahouseHandTier', () => {
  it('베팅 미만 족보(트리플 이하)는 무음이다', () => {
    expect(teahouseHandTier('trips')).toBe('quiet')
    expect(teahouseHandTier('unknown')).toBe('quiet')
  })
  it('스트레이트·플러시·풀하우스는 낮은 등급, 포카드 이상은 높은 등급이다', () => {
    for (const hand of ['straight', 'flush', 'fullHouse']) expect(teahouseHandTier(hand)).toBe('low')
    for (const hand of ['quads', 'straightFlush', 'royal', 'five']) expect(teahouseHandTier(hand)).toBe('high')
  })
})

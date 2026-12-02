import { describe, expect, it } from 'vitest'
import { BGM_STYLES } from './bgm'
import { TOYBOX_Q } from './bgmToyBox'
import { lapFilled, starsInReel } from './toyBoxSfx'

describe('toyBoxSfx', () => {
  it('한 바퀴 칸 수는 회전 수 mod 4이고 4회전째는 4칸이다', () => {
    expect([0, 1, 2, 3, 4, 5, 8].map((turns) => lapFilled(turns))).toEqual([0, 1, 2, 3, 4, 1, 4])
    // 한 바퀴 회전 수는 math가 정한다.
    expect([3, 6, 7].map((turns) => lapFilled(turns, 3))).toEqual([3, 3, 1])
  })

  it('스캐터 착지음은 그 열에 스캐터가 있을 때만(열 단위)', () => {
    const grid = [
      ['star', 'a', 'b'],
      ['c', 'd', 'star'],
    ]
    expect([0, 1, 2].map((reel) => starsInReel(grid, 'star', reel))).toEqual([1, 0, 1])
    expect(starsInReel(undefined, 'star', 0)).toBe(0)
  })
})

describe('toybox score', () => {
  const style = BGM_STYLES.toybox
  it('박 한 칸이 점4분음표라 4분음표는 2/3박 간격이고 bpm은 100×2/3이다', () => {
    expect(style.bpm).toBeCloseTo(100 * TOYBOX_Q, 5)
    expect(style.swing).toBe(0)
  })
  it('나무 블록은 3/4박의 첫 4분음표(0, 2박)에만 온다', () => {
    const woods = style.perc.flatMap((bar) => bar.filter((n) => n.role === 'wood').map((n) => n.beat))
    expect(new Set(woods.map((b) => Math.round(b * 1000) / 1000))).toEqual(new Set([0, 2]))
  })
  it('모든 타악·음 위치가 한 마디(4박) 안이다', () => {
    for (const bar of [...style.perc, style.freePerc]) for (const n of bar) expect(n.beat).toBeLessThan(4)
  })
})

import { describe, expect, it } from 'vitest'
import { pathBin, pathCount, pathPegs } from '@tgslot/slot-engine'
import { binLandingPoint, pegBoardLayout, pegContactPoint } from './layout.js'
import { marbleKeyframes, marblePositionAt, marbleSegmentTimes } from './marblePath.js'

const ROWS = 10
const layout = pegBoardLayout({ window: { x: 4, y: 76, width: 381, height: 426 }, rows: ROWS })
const timing = { enterMs: 120, rowMs: 80, settleMs: 180, slow: 1 }

describe('구슬 키프레임 — 경로 비트 → 최종 칸', () => {
  it('1024 경로 전부: 마지막 x = 서버 칸 가운데, 닿은 핀 = pathPegs', () => {
    for (let path = 0; path < pathCount(ROWS); path += 1) {
      const frames = marbleKeyframes(path, layout, timing)
      const bin = pathBin(path, ROWS)
      const land = binLandingPoint(layout, bin)
      const last = frames[frames.length - 1]
      expect(last?.x).toBeCloseTo(land.x, 6)
      const hitPegs = frames.filter((frame) => frame.kind === 'hit').map((frame) => frame.peg)
      expect(hitPegs).toEqual(pathPegs(path, ROWS))
    }
  })

  it('키프레임 y는 줄을 따라 단조 증가하고, 줄마다 x는 반 칸씩 옮겨 간다', () => {
    for (const path of [0, 1023, 0b0101010101, 0b1100110011, 777]) {
      const frames = marbleKeyframes(path, layout, timing).filter((frame) => frame.kind !== 'settle')
      for (let i = 1; i < frames.length; i += 1) {
        expect(frames[i]!.y).toBeGreaterThan(frames[i - 1]!.y)
        if (i >= 2) expect(Math.abs(frames[i]!.x - frames[i - 1]!.x)).toBeCloseTo(layout.dx / 2, 6)
      }
    }
  })

  it('닿는 순간 구슬은 그 핀 바로 위에 있다', () => {
    const frames = marbleKeyframes(5, layout, timing)
    for (const frame of frames) {
      if (frame.kind !== 'hit' || frame.peg === null) continue
      const contact = pegContactPoint(layout, frame.peg)
      const at = marblePositionAt(frames, frame.t)
      expect(at.x).toBeCloseTo(contact.x, 6)
      expect(at.y).toBeCloseTo(contact.y, 6)
    }
  })

  it('구간 시각: 발사 120 + 10줄 × 80 + 정착 180 = 1,100ms, 슬로모션은 마지막 두 구간만 늘린다', () => {
    const times = marbleSegmentTimes(ROWS, timing)
    expect(times.length).toBe(ROWS + 3)
    expect(times[times.length - 1]).toBe(1100)
    const slowed = marbleSegmentTimes(ROWS, { ...timing, slow: 1 / 0.6 })
    expect(slowed[ROWS - 1]).toBe(times[ROWS - 1])
    expect(Math.round((slowed[slowed.length - 1] ?? 0) - 1100)).toBe(107)
  })
})

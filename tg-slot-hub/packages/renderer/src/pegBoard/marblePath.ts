import { pathBin, pathPegs } from '@tgslot/slot-engine'
import { binLandingPoint, pegContactPoint, type PegBoardLayout } from './layout.js'

/**
 * 구슬 한 개의 키프레임. **물리 엔진을 쓰지 않는다** — 서버가 정한 경로 비트를 엔진 `pathPegs`·`pathBin`으로
 * 풀어 «닿는 핀 10개 → 칸» 자리를 그대로 잇는다. 그래서 화면의 착지 칸은 언제나 서버 `bin`과 같다.
 *
 * 줄 사이는 포물선이다(핀에 튕겨 살짝 떴다가 떨어짐). 가로는 등속, 세로는 `y0 − a·u + (Δ + a)·u²`.
 */

export type MarbleKeyframeKind = 'enter' | 'hit' | 'land' | 'settle'

export interface MarbleKeyframe {
  /** 발사 시각부터 잰 ms. */
  t: number
  x: number
  y: number
  /** 닿은 핀 번호(`hit`만). */
  peg: number | null
  /** 줄 번호(`hit`만). */
  row: number | null
  kind: MarbleKeyframeKind
}

/** 한 구슬의 구간 길이(ms). `slow`가 1보다 크면 마지막 두 구간(줄 rows−2 → rows−1 → 칸)이 그만큼 늘어난다. */
export interface MarbleTiming {
  enterMs: number
  rowMs: number
  settleMs: number
  slow: number
}

/** 발사부터 잰 구간 경계 시각 [발사, 줄0, …, 줄rows−1, 칸, 정착]. 길이 rows + 3. */
export function marbleSegmentTimes(rows: number, timing: MarbleTiming): number[] {
  const times = [0, timing.enterMs]
  for (let r = 1; r <= rows; r += 1) {
    // 구간 r = 줄 r−1 → 줄 r(마지막은 칸). 마지막 두 구간만 슬로모션을 탄다.
    const slowed = r >= rows - 1 ? timing.slow : 1
    times.push((times[times.length - 1] ?? 0) + timing.rowMs * slowed)
  }
  times.push((times[times.length - 1] ?? 0) + timing.settleMs)
  return times
}

/** 경로 하나의 키프레임. 마지막 x = 칸 `pathBin(path)`의 가운데, 닿은 핀 = `pathPegs(path)`. */
export function marbleKeyframes(path: number, layout: PegBoardLayout, timing: MarbleTiming): MarbleKeyframe[] {
  const rows = layout.rows
  const pegs = pathPegs(path, rows)
  const bin = pathBin(path, rows)
  const times = marbleSegmentTimes(rows, timing)
  const frames: MarbleKeyframe[] = [
    {
      t: 0,
      x: layout.launcher.x,
      y: layout.launcher.y + layout.launcher.size * 0.18,
      peg: null,
      row: null,
      kind: 'enter',
    },
  ]
  pegs.forEach((peg, row) => {
    const point = pegContactPoint(layout, peg)
    frames.push({ t: times[row + 1] ?? 0, x: point.x, y: point.y, peg, row, kind: 'hit' })
  })
  const land = binLandingPoint(layout, bin)
  frames.push({ t: times[rows + 1] ?? 0, x: land.x, y: land.y, peg: null, row: null, kind: 'land' })
  frames.push({ t: times[rows + 2] ?? 0, x: land.x, y: land.y, peg: null, row: null, kind: 'settle' })
  return frames
}

/** 핀에 튕겨 오르는 정도(다음 줄까지 낙차 대비). 0.5면 낙차의 약 4% 높이로 뜬다. */
const BOUNCE = 0.5
/** 칸 안 통통 높이(px). */
const SETTLE_HOP_PX = 5

/** 시각 t(ms, 발사 기준)의 구슬 중심. 범위 밖이면 양 끝에 붙는다. */
export function marblePositionAt(frames: readonly MarbleKeyframe[], t: number): { x: number; y: number } {
  const first = frames[0]
  if (first === undefined) return { x: 0, y: 0 }
  if (t <= first.t) return { x: first.x, y: first.y }
  for (let i = 1; i < frames.length; i += 1) {
    const to = frames[i]
    const from = frames[i - 1]
    if (to === undefined || from === undefined || t > to.t) continue
    const span = to.t - from.t
    const u = span > 0 ? (t - from.t) / span : 1
    if (to.kind === 'settle') {
      // 칸 안에서 작게 두 번 통통.
      const hop = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * 0.9
      return { x: to.x, y: to.y - hop * SETTLE_HOP_PX }
    }
    const drop = to.y - from.y
    if (from.kind === 'enter') {
      // 발사구에서 첫 핀까지는 가속 낙하.
      return { x: from.x + (to.x - from.x) * u, y: from.y + drop * u * u }
    }
    const a = Math.max(0, drop) * BOUNCE
    return { x: from.x + (to.x - from.x) * u, y: from.y - a * u + (drop + a) * u * u }
  }
  const last = frames[frames.length - 1] ?? first
  return { x: last.x, y: last.y }
}

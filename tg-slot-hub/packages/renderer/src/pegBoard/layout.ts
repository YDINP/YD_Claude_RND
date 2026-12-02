import type { Point, Rect } from '../layout.js'
import { pegCount, pegIndex } from '@tgslot/slot-engine'

/**
 * 핀 판(릴 없는 판)의 배치. 순수 함수라 화면 없이 크기·간격을 검증한다.
 *
 * 판: 줄 r(0..rows−1)에 핀 r+1개. 핀 (r, j)의 x = 가운데 + (j − r/2)·dx, 바닥 칸 k의 x = 가운데 + (k − rows/2)·dx.
 * 구슬은 핀 (r, j)에서 왼쪽이면 (r+1, j), 오른쪽이면 (r+1, j+1)로 반 칸(dx/2)씩 옮겨 간다 —
 * 그래서 칸 폭 = 핀 가로 간격 = dx다. 삼각 판이라 창 위쪽 두 모서리가 비고, 그 자리에 칩을 둔다.
 */

/** 칸 폭이 이보다 작으면 위아래 여백부터 줄인다(390px 목표 32px, 360px 기기 하한 28px). */
export const PEG_MIN_BIN_PX = 28
/** 핀 지름 / 칸 폭. 32px 칸에서 약 8px. */
export const PEG_RADIUS_RATIO = 0.13
/** 황금 핀 지름 / 칸 폭(별 갓 포함). */
export const GOLD_PEG_RADIUS_RATIO = 0.165
/** 구슬 지름 / 칸 폭. 32px 칸에서 약 18px. */
export const MARBLE_RADIUS_RATIO = 0.28
/** 줄 간격 / 칸 폭의 상한. 판이 세로로 남아도 이보다 벌리지 않는다(구슬이 줄 사이에서 붕 뜬다). */
export const ROW_GAP_MAX_RATIO = 1.08
/** 바닥 칸 높이 / 칸 폭. */
export const BIN_HEIGHT_RATIO = 1.55
/** 발사구 높이 / 칸 폭. */
export const LAUNCHER_RATIO = 1.15

export interface PegBoardLayoutInput {
  /** 판을 놓을 창(캔버스 좌표). 프레임 창이 있으면 그 사각형. */
  window: Rect
  rows: number
}

export interface PegBoardLayout {
  rows: number
  /** 칸 폭 = 핀 가로 간격. */
  dx: number
  /** 줄 간격. */
  dy: number
  pegRadius: number
  goldRadius: number
  marbleRadius: number
  /** 핀 중심. 인덱스 = `pegIndex(r, j)`. */
  pegs: Point[]
  /** 바닥 칸 rows+1개(왼→오른). */
  bins: Rect[]
  /** 발사구 중심과 크기(정사각 한 변). */
  launcher: { x: number; y: number; size: number }
  /** 판이 실제로 쓰는 사각형(발사구 위 ~ 칸 아래). */
  board: Rect
  /** 창 왼쪽 위 모서리 칩 자리(켜진 황금 핀 수). 삼각 판 바깥이라 핀을 가리지 않는다. */
  chipLeft: Rect
  /** 창 오른쪽 위 모서리 안내 자리(«황금 핀 5개!» 등). */
  chipRight: Rect
  /** 칸 값 글자 크기(px). */
  binFont: number
  /** 칩 글자 크기(px). */
  chipFont: number
}

/** 창 안에 판을 놓는다. 가로는 칸 rows+1개가 창 폭에 들어가게, 세로는 줄 간격을 줄여 맞춘다. */
export function pegBoardLayout(input: PegBoardLayoutInput): PegBoardLayout {
  const { window, rows } = input
  if (!(rows >= 1)) throw new RangeError(`핀 판 줄 수가 올바르지 않다: ${rows}`)
  const bins = rows + 1
  const sidePad = Math.max(4, window.width * 0.018)
  const topPad = Math.max(4, window.height * 0.012)
  const bottomPad = Math.max(4, window.height * 0.014)

  let dx = Math.max(1, (window.width - sidePad * 2) / bins)
  // 세로 합 = 위 여백 + 발사구 + (rows − 1)·dy + 핀→칸 간격(0.75dy) + 칸 + 아래 여백.
  const heightFor = (cell: number, rowGap: number): number =>
    topPad + cell * LAUNCHER_RATIO + rowGap * 0.35 + (rows - 1) * rowGap + rowGap * 0.75 + cell * BIN_HEIGHT_RATIO + bottomPad
  let dy = dx * ROW_GAP_MAX_RATIO
  // 부동소수 오차로 «딱 맞음»이 «넘침»으로 읽히지 않게 0.5px 여유를 둔다.
  const fits = (cell: number, rowGap: number): boolean => heightFor(cell, rowGap) <= window.height + 0.5
  if (!fits(dx, dy)) {
    // 먼저 줄 간격을 칸 폭의 0.82배까지 줄이고, 그래도 안 들어가면 칸 폭 자체를 줄인다(폭 기준 값보다 커지지는 않는다).
    const fixed = topPad + dx * LAUNCHER_RATIO + dx * BIN_HEIGHT_RATIO + bottomPad
    dy = Math.max(dx * 0.82, (window.height - fixed) / (rows - 1 + 1.1))
    if (!fits(dx, dy)) {
      const perCell = LAUNCHER_RATIO + BIN_HEIGHT_RATIO + 0.82 * (rows - 1 + 1.1)
      dx = Math.max(1, Math.min(dx, (window.height - topPad - bottomPad) / perCell))
      dy = dx * 0.82
    }
  }
  const total = heightFor(dx, dy)
  const cx = window.x + window.width / 2
  const top = window.y + Math.max(topPad, (window.height - total) / 2)

  const launcherSize = dx * LAUNCHER_RATIO
  const launcher = { x: cx, y: top + launcherSize / 2, size: launcherSize }
  const row0 = top + launcherSize + dy * 0.35

  const pegs: Point[] = new Array<Point>(pegCount(rows))
  for (let r = 0; r < rows; r += 1) {
    for (let j = 0; j <= r; j += 1) {
      pegs[pegIndex(r, j)] = { x: cx + (j - r / 2) * dx, y: row0 + r * dy }
    }
  }
  const binTop = row0 + (rows - 1) * dy + dy * 0.75
  const binHeight = dx * BIN_HEIGHT_RATIO
  const binRects: Rect[] = []
  for (let k = 0; k < bins; k += 1) {
    binRects.push({ x: cx + (k - rows / 2) * dx - dx / 2, y: binTop, width: dx, height: binHeight })
  }

  const chipFont = Math.max(11, Math.round(dx * 0.42))
  const chipHeight = Math.round(chipFont * 1.9)
  const cornerWidth = Math.max(dx * 2.2, (window.width / 2 - dx * 1.6) * 0.92)
  const boardLeft = cx - (bins * dx) / 2
  return {
    rows,
    dx,
    dy,
    pegRadius: dx * PEG_RADIUS_RATIO,
    goldRadius: dx * GOLD_PEG_RADIUS_RATIO,
    marbleRadius: dx * MARBLE_RADIUS_RATIO,
    pegs,
    bins: binRects,
    launcher,
    board: { x: boardLeft, y: top, width: bins * dx, height: binTop + binHeight - top },
    chipLeft: { x: window.x + sidePad, y: top, width: cornerWidth, height: chipHeight },
    chipRight: { x: window.x + window.width - sidePad - cornerWidth, y: top, width: cornerWidth, height: chipHeight },
    binFont: Math.max(11, Math.round(dx * 0.4)),
    chipFont,
  }
}

/** 칸 k의 가운데(착지점 x)와 칸 안 구슬 자리 y. */
export function binLandingPoint(layout: PegBoardLayout, bin: number): Point {
  const rect = layout.bins[bin]
  if (rect === undefined) throw new RangeError(`칸 ${bin}이 판 밖이다`)
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height * 0.42 }
}

/** 구슬이 핀 위에 닿은 순간의 구슬 중심. 핀 바로 위에 얹힌다. */
export function pegContactPoint(layout: PegBoardLayout, peg: number): Point {
  const point = layout.pegs[peg]
  if (point === undefined) throw new RangeError(`핀 ${peg}이 판 밖이다`)
  return { x: point.x, y: point.y - (layout.pegRadius + layout.marbleRadius) * 0.92 }
}

/** 프레임 배치. 프레임이 없으면 창 = 캔버스 안쪽 여백만 뺀 사각형이고 마퀴는 높이 0이다. */
export interface PegFrameGeometry {
  frame: Rect
  window: Rect
  marquee: Rect
}

/**
 * 타이틀 그림 자리. 마퀴(프레임 윗부분)에 가운데로 얹고, 판(창) 위로는 최대 `overlap`만 겹친다 —
 * 발사구가 창 맨 위 가운데라 그 아래로 내려가면 판을 가린다. 마퀴가 화면 위로 잘렸으면 보이는 만큼만 쓴다.
 */
export function titleLogoRect(
  geometry: PegFrameGeometry,
  aspect: number,
  options: { maxHeight: number; maxWidth: number; overlap: number },
): Rect | null {
  if (!(aspect > 0)) return null
  const visibleTop = Math.max(0, geometry.marquee.y)
  const bottom = geometry.window.y + options.overlap
  const room = bottom - visibleTop - 2
  if (room < 18) return null
  let height = Math.min(options.maxHeight, room)
  let width = height * aspect
  const maxWidth = Math.min(options.maxWidth, geometry.frame.width * 0.86)
  if (width > maxWidth) {
    width = maxWidth
    height = width / aspect
  }
  const centerY = visibleTop + (bottom - visibleTop) / 2
  return {
    x: geometry.window.x + geometry.window.width / 2 - width / 2,
    y: Math.max(visibleTop + 1, centerY - height / 2),
    width,
    height,
  }
}

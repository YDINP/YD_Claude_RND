import { describe, expect, it } from 'vitest'
import { pegCount, pegIndex } from '@tgslot/slot-engine'
import { PEG_MIN_BIN_PX, pegBoardLayout, titleLogoRect } from './layout.js'

/** 390×844 · 430×932에서 프레임(1024×1536, 창 x 1~99%·y 13~86%)을 스테이지에 맞춘 창(실측 예산 §7-1). */
const WINDOW_390 = { x: 4.3, y: 75.8, width: 381, height: 425.6 }
const WINDOW_430 = { x: 4.7, y: 85.7, width: 423, height: 481 }

describe('핀 판 배치', () => {
  it('390: 칸 ≥ 32px, 핀 지름 ≥ 7px, 구슬 지름 ≥ 16px, 값 글자 ≥ 13px', () => {
    const layout = pegBoardLayout({ window: WINDOW_390, rows: 10 })
    expect(layout.dx).toBeGreaterThanOrEqual(32)
    expect(layout.pegRadius * 2).toBeGreaterThanOrEqual(7)
    expect(layout.marbleRadius * 2).toBeGreaterThanOrEqual(16)
    expect(layout.binFont).toBeGreaterThanOrEqual(13)
  })

  it('430: 칸 ≥ 35px', () => {
    expect(pegBoardLayout({ window: WINDOW_430, rows: 10 }).dx).toBeGreaterThanOrEqual(35)
  })

  it('핀 55개·칸 11개, 판 전체가 창 안에 든다', () => {
    const layout = pegBoardLayout({ window: WINDOW_390, rows: 10 })
    expect(layout.pegs.length).toBe(pegCount(10))
    expect(layout.bins.length).toBe(11)
    const bottom = layout.board.y + layout.board.height
    expect(layout.board.y).toBeGreaterThanOrEqual(WINDOW_390.y)
    expect(bottom).toBeLessThanOrEqual(WINDOW_390.y + WINDOW_390.height + 0.01)
    expect(layout.board.x).toBeGreaterThanOrEqual(WINDOW_390.x)
    expect(layout.board.x + layout.board.width).toBeLessThanOrEqual(WINDOW_390.x + WINDOW_390.width + 0.01)
  })

  it('칸 폭 = 핀 가로 간격, 맨 아래 줄 핀 사이가 칸 경계 위에 온다', () => {
    const layout = pegBoardLayout({ window: WINDOW_390, rows: 10 })
    const a = layout.pegs[pegIndex(9, 0)]!
    const b = layout.pegs[pegIndex(9, 1)]!
    expect(b.x - a.x).toBeCloseTo(layout.dx, 6)
    expect(layout.bins[0]!.x + layout.bins[0]!.width).toBeCloseTo(a.x, 6)
  })

  it('창 위쪽 모서리 칩은 삼각 판 핀을 가리지 않는다', () => {
    const layout = pegBoardLayout({ window: WINDOW_390, rows: 10 })
    for (const chip of [layout.chipLeft, layout.chipRight]) {
      for (const peg of layout.pegs) {
        const inside =
          peg.x >= chip.x && peg.x <= chip.x + chip.width && peg.y >= chip.y && peg.y <= chip.y + chip.height
        expect(inside).toBe(false)
      }
    }
  })

  it('세로가 딱 맞는 창에서도 판이 창 폭을 넘지 않는다(430 프레임 창 실측)', () => {
    for (const window of [
      { x: 4.3, y: 83.9, width: 421.4, height: 471.1 },
      { x: 4.7, y: 85.7, width: 423, height: 481 },
      WINDOW_390,
    ]) {
      const layout = pegBoardLayout({ window, rows: 10 })
      expect(layout.board.x).toBeGreaterThanOrEqual(window.x - 0.01)
      expect(layout.board.x + layout.board.width).toBeLessThanOrEqual(window.x + window.width + 0.01)
      expect(layout.board.y + layout.board.height).toBeLessThanOrEqual(window.y + window.height + 0.6)
    }
    for (let height = 380; height <= 560; height += 0.37) {
      const layout = pegBoardLayout({ window: { x: 0, y: 0, width: 421.4, height }, rows: 10 })
      expect(layout.board.width).toBeLessThanOrEqual(421.4 + 0.01)
    }
  })

  it('세로가 모자라면 줄 간격부터 줄이고, 360px 기기에서도 칸 ≥ 28px', () => {
    const tight = pegBoardLayout({ window: { x: 0, y: 0, width: 352, height: 360 }, rows: 10 })
    expect(tight.board.height).toBeLessThanOrEqual(360.01)
    const narrow = pegBoardLayout({ window: { x: 0, y: 0, width: 330, height: 400 }, rows: 10 })
    expect(narrow.dx).toBeGreaterThanOrEqual(PEG_MIN_BIN_PX)
  })

  it('타이틀 그림은 마퀴 가운데에 얹히고 창 위로는 정해진 만큼만 겹친다', () => {
    const geometry = {
      frame: { x: 0.6, y: 0, width: 388.7, height: 583 },
      window: WINDOW_390,
      marquee: { x: 0.6, y: 0, width: 388.7, height: 75.8 },
    }
    const rect = titleLogoRect(geometry, 3.4, { maxHeight: 60, maxWidth: 300, overlap: 8 })
    expect(rect).not.toBeNull()
    expect(rect!.height).toBeLessThanOrEqual(60)
    expect(rect!.width).toBeLessThanOrEqual(300)
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(WINDOW_390.y + 8 + 0.01)
    expect(rect!.x + rect!.width / 2).toBeCloseTo(WINDOW_390.x + WINDOW_390.width / 2, 6)
  })
})

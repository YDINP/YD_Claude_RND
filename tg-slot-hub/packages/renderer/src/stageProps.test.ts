import { describe, expect, it } from 'vitest'
import type { StageProp } from './theme.js'
import {
  createPropFrame,
  planStageProps,
  seededRandom,
  stagePropArea,
  stagePropFrame,
  STAGE_PROP_ALPHA_MAX,
  STAGE_PROP_MAX_SPRITES,
  type StagePropRects,
} from './stageProps.js'

const rects: StagePropRects = {
  canvas: { width: 390, height: 640 },
  frame: { x: -10, y: 60, width: 410, height: 512 },
  window: { x: 10, y: 209, width: 370, height: 221 },
}

const petals: StageProp = { preset: 'fall', shape: 'petal', colors: ['#ffc4d6', '#ffffff'], count: 16 }

describe('stagePropArea', () => {
  it('full·aboveFrame·belowFrame·frameTop', () => {
    expect(stagePropArea({}, rects)).toEqual({ x: 0, y: 0, width: 390, height: 640 })
    expect(stagePropArea({ area: 'aboveFrame' }, rects)).toEqual({ x: 0, y: 0, width: 390, height: 209 })
    expect(stagePropArea({ area: 'belowFrame' }, rects)).toEqual({ x: 0, y: 430, width: 390, height: 210 })
    const top = stagePropArea({ area: 'frameTop' }, rects)
    expect(top.height).toBe(0)
    expect(top.y).toBeLessThan(rects.window!.y)
  })

  it('line은 프레임 분수 좌표', () => {
    const line = stagePropArea({ area: 'line', points: [0.1, 0.05, 0.9, 0.05] }, rects)
    expect(line.x).toBeCloseTo(-10 + 41, 5)
    expect(line.width).toBeCloseTo(410 * 0.8, 5)
  })
})

describe('planStageProps', () => {
  it('개수는 count 그대로, 상한 24', () => {
    expect(planStageProps(petals, rects, seededRandom(1))?.sprites).toHaveLength(16)
    const many = planStageProps({ ...petals, count: 99 }, rects, seededRandom(1))
    expect(many?.sprites.length).toBe(STAGE_PROP_MAX_SPRITES)
  })

  it('같은 씨앗이면 같은 배치(결정론)', () => {
    expect(planStageProps(petals, rects, seededRandom(7))).toEqual(planStageProps(petals, rects, seededRandom(7)))
  })

  it('보조 모양은 count 안에서 센다(회전초 2 + 먼지 12)', () => {
    const plan = planStageProps(
      { preset: 'drift', shape: 'dot', area: 'belowFrame', colors: ['#b98a52', '#e8c99a'], count: 14, accent: { shape: 'tumbleweed', count: 2 } },
      rects,
      seededRandom(3),
    )
    expect(plan?.sprites.filter((s) => s.motion === 'roll')).toHaveLength(2)
    expect(plan?.sprites.filter((s) => s.motion === 'dust')).toHaveLength(12)
  })

  it('영역이 0이면 null', () => {
    expect(planStageProps({ ...petals, area: 'aboveFrame' }, { ...rects, window: { ...rects.window!, y: 0 } }, seededRandom(1))).toBeNull()
  })

  it('전구는 프레임 위 층, 그 밖은 아래 층', () => {
    expect(planStageProps({ preset: 'bulbs', shape: 'bulb', area: 'frameTop', colors: ['#ffe7a3'], count: 12 }, rects, seededRandom(1))?.overFrame).toBe(true)
    expect(planStageProps(petals, rects, seededRandom(1))?.overFrame).toBe(false)
  })
})

describe('stagePropFrame', () => {
  it('릴 창(여유 4%) 안에서는 언제나 알파 0 — 판 위로 지나가지 않는다', () => {
    const plan = planStageProps(petals, rects, seededRandom(2))!
    const out = createPropFrame()
    const ex = plan.exclude!
    for (let t = 0; t < 20000; t += 37) {
      for (let i = 0; i < plan.sprites.length; i += 1) {
        stagePropFrame(plan, i, t, out)
        const insideWindow = out.x >= ex.x && out.x <= ex.x + ex.width && out.y >= ex.y && out.y <= ex.y + ex.height
        if (insideWindow) expect(out.alpha).toBe(0)
        expect(out.alpha).toBeLessThanOrEqual(STAGE_PROP_ALPHA_MAX + 1e-9)
      }
    }
  })

  it('한 바퀴 뒤 같은 자리(반복)', () => {
    const plan = planStageProps(petals, rects, seededRandom(4))!
    const s = plan.sprites[0]!
    const a = { ...stagePropFrame(plan, 0, 1234, createPropFrame()) }
    const b = { ...stagePropFrame(plan, 0, 1234 + s.periodMs, createPropFrame()) }
    expect(b.y).toBeCloseTo(a.y, 3)
    expect(b.x).toBeCloseTo(a.x, 3)
  })

  it('출력 객체를 다시 쓴다(할당 없음)', () => {
    const plan = planStageProps(petals, rects, seededRandom(5))!
    const out = createPropFrame()
    expect(stagePropFrame(plan, 3, 500, out)).toBe(out)
  })

  it('전구는 차례로 밝아진다', () => {
    const plan = planStageProps({ preset: 'bulbs', shape: 'bulb', area: 'frameTop', colors: ['#ffe7a3'], count: 12 }, rects, seededRandom(1))!
    const out = createPropFrame()
    const brightAt = (t: number): number => {
      let best = -1
      let alpha = -1
      for (let i = 0; i < 12; i += 1) {
        stagePropFrame(plan, i, t, out)
        if (out.alpha > alpha) {
          alpha = out.alpha
          best = i
        }
      }
      return best
    }
    expect(brightAt(0)).toBe(0)
    expect(brightAt(plan.chaseMs * 3)).toBe(3)
  })
})

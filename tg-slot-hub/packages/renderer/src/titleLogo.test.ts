import { describe, expect, it } from 'vitest'
import { planTitleLogo, TITLE_LOGO_MAX_HEIGHT, TITLE_LOGO_MAX_WIDTH, TITLE_LOGO_TOP_MARGIN } from './titleLogo.js'

/** 390 무대의 royal 비슷한 배치: 프레임 위가 캔버스 안, 창 윗변 209. */
const royal = {
  frameRect: { x: -10, y: 60, width: 410, height: 512 },
  windowRect: { x: 10, y: 209, width: 370, height: 221 },
  canvas: { width: 390, height: 640 },
  logoAspect: 3.5,
}

describe('planTitleLogo', () => {
  it('기본값: 폭 = 창 × 0.9, 프레임 윗변~창 윗변 가운데, 창 가운데 x', () => {
    const rect = planTitleLogo(royal)
    expect(rect).not.toBeNull()
    expect(rect!.width).toBeCloseTo(333, 5)
    expect(rect!.height).toBeCloseTo(333 / 3.5, 5)
    expect(rect!.x + rect!.width / 2).toBeCloseTo(195, 5)
    // 띠 바닥 = 209 − 0.02×512 = 198.76 → 중심은 띠 안으로 끼워진다.
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(209 - 0.02 * 512 + 1e-9)
  })

  it('창 윗변을 절대 넘지 않는다(bottomGap 만큼 비운다)', () => {
    for (const bottomGap of [0, 0.02, 0.13]) {
      const rect = planTitleLogo({ ...royal, layout: { bottomGap } })
      if (rect === null) continue
      expect(rect.y + rect.height).toBeLessThanOrEqual(royal.windowRect.y - bottomGap * royal.frameRect.height + 1e-9)
      expect(rect.y).toBeGreaterThanOrEqual(TITLE_LOGO_TOP_MARGIN - 1e-9)
    }
  })

  it('띠가 낮으면 높이를 띠에 맞추고 폭도 비율대로 줄인다', () => {
    const rect = planTitleLogo({ ...royal, windowRect: { ...royal.windowRect, y: 80 }, layout: { bottomGap: 0 } })
    expect(rect).not.toBeNull()
    expect(rect!.height).toBeCloseTo(76, 5)
    expect(rect!.width).toBeCloseTo(76 * 3.5, 5)
    expect(rect!.y).toBeCloseTo(TITLE_LOGO_TOP_MARGIN, 5)
  })

  it('높이가 32px 미만이 되면 null', () => {
    expect(planTitleLogo({ ...royal, windowRect: { ...royal.windowRect, y: 30 }, layout: { bottomGap: 0 } })).toBeNull()
    // 아주 납작한 그림도 마찬가지.
    expect(planTitleLogo({ ...royal, logoAspect: 20 })).toBeNull()
  })

  it('폭 360·높이 120 상한', () => {
    const wide = planTitleLogo({
      frameRect: { x: 0, y: 0, width: 600, height: 900 },
      windowRect: { x: 20, y: 400, width: 560, height: 300 },
      canvas: { width: 600, height: 900 },
      logoAspect: 3.5,
    })
    expect(wide!.width).toBeCloseTo(TITLE_LOGO_MAX_WIDTH, 5)
    const tall = planTitleLogo({
      frameRect: { x: 0, y: 0, width: 600, height: 900 },
      windowRect: { x: 20, y: 400, width: 560, height: 300 },
      canvas: { width: 600, height: 900 },
      logoAspect: 2,
    })
    expect(tall!.height).toBeCloseTo(TITLE_LOGO_MAX_HEIGHT, 5)
    expect(tall!.width).toBeCloseTo(240, 5)
  })

  it('cy를 주면 프레임 기준 그 자리를 중심으로 쓴다(띠 안이면 그대로)', () => {
    const rect = planTitleLogo({ ...royal, layout: { cy: 0.15, w: 0.6 } })
    expect(rect).not.toBeNull()
    expect(rect!.y + rect!.height / 2).toBeCloseTo(60 + 0.15 * 512, 5)
    expect(rect!.width).toBeCloseTo(370 * 0.6, 5)
  })

  it('프레임 윗변이 캔버스 밖이어도 그림은 캔버스 안(4px 아래)에 든다', () => {
    const rect = planTitleLogo({ ...royal, frameRect: { ...royal.frameRect, y: -200 } })
    expect(rect).not.toBeNull()
    expect(rect!.y).toBeGreaterThanOrEqual(TITLE_LOGO_TOP_MARGIN - 1e-9)
  })

  it('비율이 이상하면 null', () => {
    expect(planTitleLogo({ ...royal, logoAspect: 0 })).toBeNull()
    expect(planTitleLogo({ ...royal, logoAspect: Number.NaN })).toBeNull()
  })
})

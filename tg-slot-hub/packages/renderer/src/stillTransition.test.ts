import { describe, expect, it } from 'vitest'
import { STILL_DEFAULT_MS, STILL_FADE_IN_MS, STILL_GLOW_MAX, STILL_SCALE_TO } from './constants.js'
import { buildModeTransition, clipAlphaAt, stillAlphaAt } from './transition.js'
import { planTransitionClip, stillMotionAt, transitionClipSkipReason } from './transitionClip.js'

// 공통 개선(polish) laneB · T12: 새 전환은 정지 그림 한 장 + 코드 움직임.
const inputs = { defaultOpaqueMs: 380, bannerMs: 700 }

describe('정지 그림 전환 계획', () => {
  it('still이면 덮는 시각 280ms·전체 1.8초가 기본값이고 still 표시를 싣는다', () => {
    expect(planTransitionClip({ ...inputs, clip: { src: '/g/enter.webp', still: true } })).toEqual({
      url: '/g/enter.webp',
      opaqueMs: STILL_FADE_IN_MS,
      durationMs: STILL_DEFAULT_MS,
      still: true,
    })
  })

  it('opaqueMs·durationMs를 주면 그 값을 쓴다', () => {
    const plan = planTransitionClip({ ...inputs, clip: { src: '/g/e.webp', still: true, opaqueMs: 200, durationMs: 2400 } })
    expect(plan).toMatchObject({ opaqueMs: 200, durationMs: 2400, still: true })
  })

  it('모션 축소에서도 정지 그림은 접지 않는다(영상 클립은 접는다)', () => {
    expect(transitionClipSkipReason({ ...inputs, reducedMotion: true, clip: { src: '/g/e.webp', still: true } })).toBeNull()
    expect(transitionClipSkipReason({ ...inputs, reducedMotion: true, clip: { src: '/g/e.webp' } })).toBe('reducedMotion')
  })

  it('영상 클립 계획은 그대로다(still 키 없음)', () => {
    expect(planTransitionClip({ ...inputs, clip: { src: '/g/clip.webp' } })).toEqual({ url: '/g/clip.webp', opaqueMs: 380 })
  })
})

describe('stillAlphaAt', () => {
  const plan = buildModeTransition('freeSpins', { hasFreeSpinsBackground: true, clipOpaqueMs: STILL_FADE_IN_MS, clipDurationMs: STILL_DEFAULT_MS })

  it('0에서 시작해 교체 순간(swapAtMs)에 정확히 1이 된다', () => {
    expect(stillAlphaAt(plan, 0)).toBe(0)
    expect(stillAlphaAt(plan, plan.swapAtMs / 2)).toBeGreaterThan(0)
    expect(stillAlphaAt(plan, plan.swapAtMs / 2)).toBeLessThan(1)
    expect(stillAlphaAt(plan, plan.swapAtMs)).toBe(1)
  })

  it('교체 뒤로는 clipAlphaAt과 같다(끝 페이드)', () => {
    for (const t of [plan.swapAtMs + 1, plan.totalMs - 300, plan.totalMs - 10, plan.totalMs]) {
      expect(stillAlphaAt(plan, t)).toBe(clipAlphaAt(plan, t))
    }
    expect(plan.totalMs).toBeGreaterThanOrEqual(STILL_DEFAULT_MS)
  })

  it('모션 축소 전환에서도 짧은 덮기 안에 1이 된다', () => {
    const reduced = buildModeTransition('base', { hasFreeSpinsBackground: true, reducedMotion: true })
    expect(stillAlphaAt(reduced, reduced.swapAtMs)).toBe(1)
  })
})

describe('stillMotionAt', () => {
  it('0ms 1.0, 끝 1.06, 사이는 단조 증가', () => {
    expect(stillMotionAt(0, 1800, false).scale).toBe(1)
    expect(stillMotionAt(1800, 1800, false).scale).toBeCloseTo(STILL_SCALE_TO, 6)
    let prev = 1
    for (let t = 100; t <= 1800; t += 100) {
      const s = stillMotionAt(t, 1800, false).scale
      expect(s).toBeGreaterThanOrEqual(prev)
      prev = s
    }
  })

  it('빛은 0 → 600ms에 0.35 → 끝 0', () => {
    expect(stillMotionAt(0, 1800, false).glowAlpha).toBe(0)
    expect(stillMotionAt(600, 1800, false).glowAlpha).toBeCloseTo(STILL_GLOW_MAX, 6)
    expect(stillMotionAt(1800, 1800, false).glowAlpha).toBe(0)
    expect(stillMotionAt(1200, 1800, false).glowAlpha).toBeCloseTo(STILL_GLOW_MAX / 2, 6)
  })

  it('모션 축소면 크기 1·빛 0', () => {
    expect(stillMotionAt(900, 1800, true)).toEqual({ scale: 1, glowAlpha: 0 })
  })
})

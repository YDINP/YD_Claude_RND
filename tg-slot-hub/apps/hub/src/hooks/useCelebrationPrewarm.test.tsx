import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveCelebrationSkin } from '@tgslot/renderer'
import {
  browserPrewarmEnv,
  CELEBRATION_PREWARM_DELAY_MS,
  CELEBRATION_PREWARM_ENABLED,
  planCelebrationPrewarm,
  useCelebrationPrewarm,
  type CelebrationPrewarmEnv,
  type CelebrationPrewarmInput,
} from './useCelebrationPrewarm'

// 공통 개선(polish) laneB · R2: 큰 당첨 오버레이 첫 열림 사전 준비.
const skin = resolveCelebrationSkin(
  { particles: { shapes: ['gem'], symbols: ['diamond', 'diamond', 'seven'] }, title: { font: 'serif', weight: 900 } },
  { symbols: { diamond: '/g/diamond.webp', seven: '/g/seven.webp' } },
)

function fakeEnv() {
  const scheduled: { run: () => void; delay: number; cancelled: boolean }[] = []
  const runs: string[][] = []
  const cleanups = vi.fn()
  const env: CelebrationPrewarmEnv = {
    schedule(run, delay) {
      const entry = { run, delay, cancelled: false }
      scheduled.push(entry)
      return () => {
        entry.cancelled = true
      }
    },
    run(plan) {
      runs.push(plan.images)
      return cleanups
    },
  }
  const fire = (): void => {
    for (const s of scheduled) if (!s.cancelled) s.run()
    scheduled.length = 0
  }
  return { env, scheduled, runs, cleanups, fire }
}

afterEach(() => cleanup())

describe('planCelebrationPrewarm', () => {
  it('입자 그림은 중복 없이, 글꼴은 등급별 지정을 중복 없이 모은다', () => {
    const plan = planCelebrationPrewarm(skin)
    expect(plan.images).toEqual(['/g/diamond.webp', '/g/seven.webp'])
    expect(plan.fonts.length).toBeGreaterThanOrEqual(1)
    expect(plan.fonts[0]).toContain('900 48px')
    expect(plan.sample).toContain('큰 당첨')
  })

  it('기본 스킨(금화)은 그림이 없다', () => {
    expect(planCelebrationPrewarm(resolveCelebrationSkin(undefined)).images).toEqual([])
  })
})

describe('useCelebrationPrewarm', () => {
  const base: CelebrationPrewarmInput = { key: 'royal', idle: true, skin, reducedMotion: false, enabled: true }

  it('기본값은 꺼짐: 빌드 변수가 없으면 걸지 않는다', () => {
    const f = fakeEnv()
    expect(CELEBRATION_PREWARM_ENABLED).toBe(false)
    renderHook(() => useCelebrationPrewarm({ key: 'royal', idle: true, skin, reducedMotion: false }, f.env))
    renderHook(() => useCelebrationPrewarm({ ...base, enabled: false }, f.env))
    expect(f.scheduled).toHaveLength(0)
  })

  it('한가해지면 1.5초 뒤 한 번만 한다', () => {
    const f = fakeEnv()
    const { rerender } = renderHook((props: CelebrationPrewarmInput) => useCelebrationPrewarm(props, f.env), { initialProps: base })
    expect(f.scheduled).toHaveLength(1)
    expect(f.scheduled[0]?.delay).toBe(CELEBRATION_PREWARM_DELAY_MS)
    f.fire()
    expect(f.runs).toHaveLength(1)
    rerender({ ...base, idle: false })
    rerender({ ...base, idle: true })
    expect(f.scheduled).toHaveLength(0)
    expect(f.runs).toHaveLength(1)
  })

  it('한가하지 않거나·테마 전이거나·모션 축소면 걸지 않는다', () => {
    const f = fakeEnv()
    renderHook(() => useCelebrationPrewarm({ ...base, idle: false }, f.env))
    renderHook(() => useCelebrationPrewarm({ ...base, key: null }, f.env))
    renderHook(() => useCelebrationPrewarm({ ...base, reducedMotion: true }, f.env))
    expect(f.scheduled).toHaveLength(0)
  })

  it('기다리는 동안 바빠지면 취소하고, 다시 한가해지면 다시 건다', () => {
    const f = fakeEnv()
    const { rerender } = renderHook((props: CelebrationPrewarmInput) => useCelebrationPrewarm(props, f.env), { initialProps: base })
    rerender({ ...base, idle: false })
    expect(f.scheduled[0]?.cancelled).toBe(true)
    rerender({ ...base, idle: true })
    f.fire()
    expect(f.runs).toHaveLength(1)
  })

  it('게임이 바뀌면 다시 한다', () => {
    const f = fakeEnv()
    const { rerender } = renderHook((props: CelebrationPrewarmInput) => useCelebrationPrewarm(props, f.env), { initialProps: base })
    f.fire()
    rerender({ ...base, key: 'shiba' })
    f.fire()
    expect(f.runs).toHaveLength(2)
  })

  it('언마운트하면 걸어 둔 일을 취소하고 껍데기를 걷는다', () => {
    const f = fakeEnv()
    const { unmount } = renderHook(() => useCelebrationPrewarm(base, f.env))
    f.fire()
    unmount()
    expect(f.cleanups).toHaveBeenCalledTimes(1)
    const g = fakeEnv()
    const second = renderHook(() => useCelebrationPrewarm(base, g.env))
    second.unmount()
    expect(g.scheduled[0]?.cancelled).toBe(true)
  })
})

describe('browserPrewarmEnv.run', () => {
  it('거의 투명한 껍데기(data-prewarm)를 붙였다가 걷는다 — 실제 오버레이는 아니다', () => {
    const dispose = browserPrewarmEnv.run(planCelebrationPrewarm(skin), skin)
    const shell = document.querySelector('[data-prewarm="celebration"]') as HTMLElement | null
    expect(shell).not.toBeNull()
    expect(shell?.querySelector('.hub-win-fx__rays')).not.toBeNull()
    expect(shell?.querySelector('.hub-win__number')?.textContent).toBe('1,234,567')
    expect(document.querySelector('.hub-win-overlay:not([data-prewarm])')).toBeNull()
    expect(shell?.style.opacity).toBe('0.01')
    expect(shell?.getAttribute('aria-hidden')).toBe('true')
    dispose()
    expect(document.querySelector('[data-prewarm="celebration"]')).toBeNull()
  })
})

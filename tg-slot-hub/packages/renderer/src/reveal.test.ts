import { describe, expect, it } from 'vitest'
import {
  REVEAL_STOP_ROW_MS,
  REVEAL_TIMINGS,
  buildRevealPlan,
  compressReveal,
  flipPose,
  revealOrder,
  squeezeLift,
  SQUEEZE_SUIT_LIFT,
  type RevealPlanInput,
} from './reveal.js'

const BASE: RevealPlanInput = { cells: 25, cols: 5, speed: 'normal', reducedMotion: false }

function endOf(plan: ReturnType<typeof buildRevealPlan>, index: number): number {
  const flip = plan.flips[index]
  if (flip === undefined) throw new Error(`no flip ${index}`)
  return flip.startMs + flip.flipMs
}

describe('buildRevealPlan — 시간표', () => {
  it('normal 연출 없는 딜은 1,650ms(엎기 180 + 1~4행 960 + 5행 510)', () => {
    const plan = buildRevealPlan(BASE)
    expect(plan.cover.endMs).toBe(180)
    expect(plan.flips[0]?.startMs).toBe(180)
    expect(plan.flips[20]?.startMs).toBe(180 + 960)
    expect(plan.totalMs).toBe(1650)
  })

  it('1~4행은 40ms 간격에 행이 끝날 때마다 40ms 쉰다', () => {
    const plan = buildRevealPlan(BASE)
    expect((plan.flips[1]?.startMs ?? 0) - (plan.flips[0]?.startMs ?? 0)).toBe(40)
    expect((plan.flips[5]?.startMs ?? 0) - (plan.flips[4]?.startMs ?? 0)).toBe(80)
    expect((plan.flips[21]?.startMs ?? 0) - (plan.flips[20]?.startMs ?? 0)).toBe(95)
  })

  it('quick ≈ 0.96초, turbo는 행 단위 ≈ 0.49초, 모션 축소는 행 단위 크로스페이드 ≈ 0.42초', () => {
    expect(buildRevealPlan({ ...BASE, speed: 'quick' }).totalMs).toBe(960)
    const turbo = buildRevealPlan({ ...BASE, speed: 'turbo' })
    expect(turbo.totalMs).toBe(80 + 4 * 70 + 130)
    expect(turbo.flips[0]?.startMs).toBe(turbo.flips[4]?.startMs)
    const reduced = buildRevealPlan({ ...BASE, reducedMotion: true })
    expect(reduced.totalMs).toBe(4 * 90 + 60)
    expect(reduced.cover.endMs).toBe(0)
    expect(reduced.flips.every((flip) => flip.fade)).toBe(true)
  })

  it('예고는 그 카드 뒤집기 앞에 180ms를 끼운다', () => {
    const plan = buildRevealPlan({ ...BASE, tease: [21, 22] })
    expect(plan.flips[21]?.teaseMs).toBe(180)
    expect(plan.totalMs).toBe(1650 + 360)
  })

  it('천천히 열기는 마지막 카드를 800ms로 늘린다(예고와 겹치면 천천히 열기만)', () => {
    const plan = buildRevealPlan({ ...BASE, squeeze: true, tease: [24] })
    const last = plan.flips[24]
    expect(last?.squeeze).toBe(true)
    expect(last?.flipMs).toBe(800)
    expect(last?.teaseMs).toBe(0)
    expect(plan.totalMs).toBe(1650 - 130 + 800)
  })

  it('turbo·모션 축소는 예고·천천히 열기·감속이 없다', () => {
    for (const input of [{ ...BASE, speed: 'turbo' as const }, { ...BASE, reducedMotion: true }]) {
      const plan = buildRevealPlan({ ...input, tease: [21], squeeze: true, slowFrom: 10 })
      expect(plan.flips.some((flip) => flip.squeeze || flip.teaseMs > 0)).toBe(false)
      expect(plan.scatter).toBeNull()
    }
  })

  it('덧그림 감속은 남은 간격을 두 배로 하고 1,600ms를 넘지 않는다', () => {
    const plain = buildRevealPlan(BASE)
    const slowed = buildRevealPlan({ ...BASE, slowFrom: 3 })
    const extra = slowed.totalMs - plain.totalMs
    expect(extra).toBeGreaterThan(0)
    expect(extra).toBeLessThanOrEqual(REVEAL_TIMINGS.normal.scatterCapMs + 1)
    expect(slowed.scatter?.outcome).toBe('miss')
    expect(slowed.scatter?.endMs).toBe(endOf(slowed, 24) + 260)
  })

  it('감속 + 천천히 열기 합은 2,400ms 상한', () => {
    const plain = buildRevealPlan(BASE)
    const both = buildRevealPlan({ ...BASE, slowFrom: 2, squeeze: true })
    expect(both.totalMs - plain.totalMs).toBeLessThanOrEqual(2400 - 130 + 1)
  })

  it('트리거를 채우는 카드가 나오면 감속이 `hit`으로 그 순간 끝나고 뒤는 평소 속도', () => {
    const plan = buildRevealPlan({ ...BASE, slowFrom: 20, slowUntil: 22 })
    expect(plan.scatter?.outcome).toBe('hit')
    const hit = plan.flips[22]
    expect(plan.scatter?.endMs).toBe((hit?.startMs ?? 0) + 65)
    expect((plan.flips[23]?.startMs ?? 0) - (plan.flips[22]?.startMs ?? 0)).toBe(95)
    expect((plan.flips[22]?.startMs ?? 0) - (plan.flips[21]?.startMs ?? 0)).toBe(190)
  })

  it('마지막 카드에서 감속을 시작하면 남은 카드가 없어 감속하지 않는다', () => {
    expect(buildRevealPlan({ ...BASE, slowFrom: 24 }).scatter).toBeNull()
  })

  it('표식은 그 순번 카드가 다 뒤집힌 순간이고 시각 순서로 정렬된다', () => {
    const plan = buildRevealPlan({ ...BASE, marks: [{ afterIndex: 24, key: 'b' }, { afterIndex: 4, key: 'a' }] })
    expect(plan.marks.map((mark) => mark.key)).toEqual(['a', 'b'])
    expect(plan.marks[0]?.atMs).toBe(endOf(plan, 4))
    expect(plan.marks[1]?.atMs).toBe(plan.totalMs)
  })

  it('공개 순서를 주면 그 순서의 칸 번호로 계획한다', () => {
    const order = Array.from({ length: 25 }, (_, index) => 24 - index)
    const plan = buildRevealPlan({ ...BASE, order })
    expect(plan.flips[0]?.cell).toBe(24)
    expect(revealOrder(25, [1, 2])).toHaveLength(25)
  })

  it('같은 입력이면 같은 계획(순수)', () => {
    const input = { ...BASE, tease: [21], squeeze: true, slowFrom: 6, marks: [{ afterIndex: 9, key: 'x' }] }
    expect(buildRevealPlan(input)).toEqual(buildRevealPlan(input))
  })
})

describe('compressReveal — STOP', () => {
  it('남은 카드를 행 물결로 당겨 350ms 안에 끝낸다', () => {
    const plan = buildRevealPlan({ ...BASE, tease: [22], squeeze: true, slowFrom: 1 })
    for (const now of [0, 100, 500, 1200, 1700]) {
      const compressed = compressReveal(plan, now)
      expect(compressed.totalMs - now).toBeLessThanOrEqual(350)
      expect(compressed.flips.some((flip) => flip.startMs > now && (flip.squeeze || flip.teaseMs > 0))).toBe(false)
    }
  })

  it('표식은 하나도 빠지지 않고 순서를 지킨다', () => {
    const marks = [0, 4, 9, 14, 19, 20, 21, 22, 23, 24].map((afterIndex) => ({ afterIndex, key: `m${afterIndex}` }))
    const plan = buildRevealPlan({ ...BASE, marks })
    const compressed = compressReveal(plan, 400)
    expect(compressed.marks.map((mark) => mark.key)).toEqual(plan.marks.map((mark) => mark.key))
    const times = compressed.marks.map((mark) => mark.atMs)
    expect([...times].sort((a, b) => a - b)).toEqual(times)
  })

  it('행 하나는 같은 시각에 함께 뒤집히고 행 사이는 40ms', () => {
    const plan = buildRevealPlan(BASE)
    const compressed = compressReveal(plan, 300)
    const pending = compressed.flips.filter((flip) => flip.startMs >= 300)
    const rows = [...new Set(pending.map((flip) => flip.startMs))]
    expect(rows[1]! - rows[0]!).toBe(REVEAL_STOP_ROW_MS)
  })

  it('천천히 여는 중이면 그 자리에서 끝내고 감속은 결과 없이 끊긴다', () => {
    const plan = buildRevealPlan({ ...BASE, squeeze: true, slowFrom: 10 })
    const squeeze = plan.flips[24]!
    const now = squeeze.startMs + 100
    const compressed = compressReveal(plan, now)
    const after = compressed.flips[24]!
    expect(after.squeeze).toBe(false)
    expect(after.startMs + after.flipMs).toBeLessThanOrEqual(now + 1)
    const stopped = compressReveal(buildRevealPlan({ ...BASE, slowFrom: 3 }), 800)
    expect(stopped.scatter?.outcome).toBeNull()
  })

  it('엎는 중에 누르면 엎기가 곧장 끝난다', () => {
    const compressed = compressReveal(buildRevealPlan(BASE), 50)
    expect(compressed.cover.endMs).toBe(50)
    expect(compressed.flips[0]?.startMs).toBe(50)
  })
})

describe('뒤집기·걷힘 모양', () => {
  it('뒤집기는 가운데에서 그림을 갈아 끼운다', () => {
    expect(flipPose(0)).toMatchObject({ scaleX: 1, showNew: false })
    expect(flipPose(0.49).showNew).toBe(false)
    expect(flipPose(0.5)).toMatchObject({ scaleX: 0, showNew: true })
    expect(flipPose(1)).toMatchObject({ scaleX: 1, showNew: true })
    expect(flipPose(0.5).scaleY).toBeGreaterThan(1)
  })

  it('걷힘은 무늬 높이에서 멈췄다가 끝까지 간다', () => {
    expect(squeezeLift(0)).toBe(0)
    expect(squeezeLift(0.6)).toBeCloseTo(SQUEEZE_SUIT_LIFT)
    expect(squeezeLift(1)).toBe(1)
    let previous = 0
    for (let p = 0; p <= 1; p += 0.05) {
      const lift = squeezeLift(p)
      expect(lift).toBeGreaterThanOrEqual(previous - 1e-9)
      previous = lift
    }
  })
})

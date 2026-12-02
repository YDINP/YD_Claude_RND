import { describe, expect, it } from 'vitest'
import { pathBin, pathCount } from '@tgslot/slot-engine'
import type { PegDropInput } from '../types.js'
import { slowFinish, starTeaseDelays } from './anticipation.js'
import { buildDropPlan, compressDropPlan, DROP_SKIP_BUDGET_MS, dropSkipRate, type DropPlanInput } from './dropPlan.js'

const BASE_VALUES = [16, 2, 1, 0, 0, 0, 0, 0, 1, 2, 16]
const FALLS_VALUES = [16, 2, 1, 0.1, 0.1, 0.1, 0.1, 0.1, 1, 2, 16]

function marble(path: number, star = false, goldRows: number[] = [], win = 0): PegDropInput['marbles'][number] {
  return { star, path, bin: pathBin(path, 10), goldRows, multiplier: Math.min(8, 2 ** goldRows.length), win }
}

/** 가운데로만 떨어지는(슬로모션 없는) 경로. 0b0000011111 → 칸 5, 줄 8 위치 5. */
const MIDDLE = 0b0000011111

function input(drop: Partial<PegDropInput> = {}, extra: Partial<DropPlanInput> = {}): DropPlanInput {
  return {
    drop: {
      litBefore: [],
      litNew: [12],
      marbles: [marble(MIDDLE), marble(MIDDLE), marble(MIDDLE)],
      stars: 0,
      win: 0,
      falls: false,
      ...drop,
    },
    rows: 10,
    values: BASE_VALUES,
    trigger: 2,
    speed: 'normal',
    reducedMotion: false,
    ...extra,
  }
}

describe('기대 연출 대응판 — 사실에만 반응', () => {
  it('슬로모션은 줄 8 위치 ≤ 1 또는 ≥ 7일 때만(구슬당 18/256)', () => {
    let slow = 0
    for (let path = 0; path < pathCount(10); path += 1) if (slowFinish(path, 10, BASE_VALUES)) slow += 1
    expect(slow / pathCount(10)).toBeCloseTo(18 / 256, 10)
    expect(slowFinish(MIDDLE, 10, BASE_VALUES)).toBe(false)
    expect(slowFinish(0, 10, BASE_VALUES)).toBe(true)
  })

  it('스캐터 지연: 기본 판은 앞 구슬이 스캐터 1개일 동안 반복, 폭포 판은 한 번만', () => {
    expect(starTeaseDelays([true, false, false], 2, false, 800)).toEqual([0, 800, 800])
    expect(starTeaseDelays([false, true, true], 2, false, 800)).toEqual([0, 0, 800])
    expect(starTeaseDelays([true, true, false], 2, false, 800)).toEqual([0, 800, 0])
    expect(starTeaseDelays([false, false, false], 2, false, 800)).toEqual([0, 0, 0])
    expect(starTeaseDelays([true, false, false, false, false], 2, true, 500)).toEqual([0, 500, 0, 0, 0])
  })

  it('지연의 hit/miss는 늦춰진 구슬이 실제 스캐터였는지와 같다', () => {
    const plan = buildDropPlan(input({ marbles: [marble(MIDDLE, true), marble(MIDDLE, false), marble(MIDDLE, true)], stars: 2 }))
    expect(plan.teases.map((tease) => [tease.marble, tease.outcome])).toEqual([
      [1, 'miss'],
      [2, 'hit'],
    ])
    expect(plan.notices.some((notice) => notice.kind === 'scatter2')).toBe(true)
  })
})

describe('핀 판 시각표', () => {
  it('꽝 판(황금 핀 1개) normal ≈ 1.8초 — 점등 → 발사 260ms 간격 → 1,100ms 낙하', () => {
    const plan = buildDropPlan(input())
    expect(plan.lightsEndMs).toBe(200)
    expect(plan.marbles.map((m) => m.launchAtMs)).toEqual([200, 460, 720])
    expect(plan.totalMs).toBe(1820)
  })

  it('황금 핀 5개는 520ms에 점등을 마치고 «황금 핀 5개!», 맨 위 핀이면 «모든 구슬 ×2»', () => {
    const plan = buildDropPlan(input({ litNew: [0, 9, 20, 33, 40] }))
    expect(plan.lightsEndMs).toBe(520)
    expect(plan.notices.map((notice) => notice.kind).sort()).toEqual(['gold5', 'topPin'])
    expect(plan.events.filter((entry) => entry.event.type === 'pegLight').length).toBe(5)
  })

  it('점등은 모든 구슬 발사 전에 끝난다', () => {
    const plan = buildDropPlan(input({ litNew: [1, 2, 3, 4, 5] }))
    const lastLight = Math.max(...plan.lights.map((light) => light.atMs))
    expect(Math.min(...plan.marbles.map((m) => m.launchAtMs))).toBeGreaterThan(lastLight)
  })

  it('황금 핀 닿음 이벤트는 서버 goldRows와 같고 배수는 ×2씩 오르다 최종 배수에서 멈춘다', () => {
    const plan = buildDropPlan(input({ marbles: [marble(0, false, [0, 3, 6, 9], 160)], litNew: [0] }))
    const hits = plan.events.flatMap((entry) => (entry.event.type === 'marbleHit' ? [entry.event] : []))
    expect(hits.filter((hit) => hit.gold).map((hit) => hit.row)).toEqual([0, 3, 6, 9])
    expect(hits.map((hit) => hit.multiplier)).toEqual([2, 2, 2, 4, 4, 4, 8, 8, 8, 8])
    const land = plan.events.find((entry) => entry.event.type === 'marbleLand')?.event
    expect(land).toMatchObject({ bin: 0, value: 16, multiplier: 8, win: 160 })
  })

  it('착지 이벤트의 칸은 서버 bin 그대로(경로 무작위 표본)', () => {
    const paths = [3, 1023, 512, 77, 900]
    const plan = buildDropPlan(input({ marbles: paths.map((path) => marble(path)), falls: true }, { values: FALLS_VALUES }))
    const lands = plan.events.flatMap((entry) => (entry.event.type === 'marbleLand' ? [entry.event] : []))
    expect(lands.map((land) => land.bin).sort()).toEqual(paths.map((path) => pathBin(path, 10)).sort())
  })

  it('폭포 판(구슬 5개, 새 핀 3개)은 normal 약 2.7초 안', () => {
    const plan = buildDropPlan(
      input({ litBefore: [4, 7], litNew: [10, 11, 12], falls: true, marbles: [1, 2, 3, 4, 5].map(() => marble(MIDDLE)) }, { values: FALLS_VALUES }),
    )
    expect(plan.lightsEndMs).toBe(410)
    expect(plan.totalMs).toBeLessThanOrEqual(2400)
  })

  it('빠름은 ×0.55, 터보는 슬로모션·점등 간격 없이 짧다', () => {
    const normal = buildDropPlan(input({ marbles: [marble(0), marble(1023), marble(MIDDLE)] }))
    const quick = buildDropPlan(input({ marbles: [marble(0), marble(1023), marble(MIDDLE)] }, { speed: 'quick' }))
    const turbo = buildDropPlan(input({ marbles: [marble(0), marble(1023), marble(MIDDLE)] }, { speed: 'turbo' }))
    expect(quick.totalMs).toBeLessThan(normal.totalMs * 0.6)
    expect(turbo.marbles.every((m) => !m.slow)).toBe(true)
    expect(turbo.events.some((entry) => entry.event.type === 'marbleSlow')).toBe(false)
    expect(turbo.totalMs).toBeLessThanOrEqual(800)
  })

  it('모션 축소: 낙하·닿음 없이 칸에 나타나고 약 0.4초, 결과는 같다', () => {
    const paths = [0, 1023, MIDDLE]
    const plan = buildDropPlan(input({ marbles: paths.map((path) => marble(path)) }, { reducedMotion: true }))
    expect(plan.instant).toBe(true)
    expect(plan.events.some((entry) => entry.event.type === 'marbleHit')).toBe(false)
    expect(plan.totalMs).toBeLessThanOrEqual(400)
    const lands = plan.events.flatMap((entry) => (entry.event.type === 'marbleLand' ? [entry.event.bin] : []))
    expect(lands).toEqual(paths.map((path) => pathBin(path, 10)))
  })

  it('STOP: 남은 연출을 예산 안으로 당기되 이벤트 순서·칸·배수는 그대로', () => {
    const plan = buildDropPlan(input({ marbles: [marble(0, true), marble(1023), marble(MIDDLE, true)], stars: 2 }))
    const at = 600
    const compressed = compressDropPlan(plan, at)
    expect(compressed.totalMs).toBeCloseTo(at + DROP_SKIP_BUDGET_MS, 6)
    expect(compressed.events.map((entry) => entry.event)).toEqual(plan.events.map((entry) => entry.event))
    for (let i = 1; i < compressed.events.length; i += 1) {
      expect(compressed.events[i]!.atMs).toBeGreaterThanOrEqual(compressed.events[i - 1]!.atMs)
    }
    expect(dropSkipRate(plan, plan.totalMs - 100)).toBe(1)
  })
})

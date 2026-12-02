import { describe, expect, it } from 'vitest'
import { createMarbleCueGate, isBreakEvenDrop, isMarbleEvent } from './marbleDirector'

const hit = (row: number, gold = false, lead = true) =>
  ({ type: 'marbleHit', marble: 0, row, gold, multiplier: gold ? 2 : 1, lead }) as const

describe('구슬 오락실 디렉터', () => {
  it('본전 판은 유료 판에서 합이 정확히 베팅 1배일 때만', () => {
    expect(isBreakEvenDrop(30, 30, true)).toBe(true)
    expect(isBreakEvenDrop(30, 30, false)).toBe(false)
    expect(isBreakEvenDrop(60, 30, true)).toBe(false)
    expect(isBreakEvenDrop(0, 30, true)).toBe(false)
  })

  it('핀 틱은 40ms 간격으로 거르고 황금 핀은 언제나 낸다', () => {
    const gate = createMarbleCueGate()
    const ctx = (nowMs: number) => ({ speed: 'normal' as const, nowMs })
    expect(gate.cueFor(hit(0), ctx(0))).toEqual({ kind: 'pinTick', row: 0 })
    expect(gate.cueFor(hit(1), ctx(20))).toBeNull()
    expect(gate.cueFor(hit(1, true), ctx(25))).toEqual({ kind: 'goldPin', row: 1, multiplier: 2 })
    expect(gate.cueFor(hit(2), ctx(45))).toEqual({ kind: 'pinTick', row: 2 })
  })

  it('선두가 아닌 구슬과 터보에서는 핀 틱을 내지 않는다', () => {
    const gate = createMarbleCueGate()
    expect(gate.cueFor(hit(0, false, false), { speed: 'normal', nowMs: 0 })).toBeNull()
    expect(gate.cueFor(hit(0), { speed: 'turbo', nowMs: 100 })).toBeNull()
    expect(gate.cueFor(hit(0, true), { speed: 'turbo', nowMs: 200 })?.kind).toBe('goldPin')
  })

  it('착지 소리 등급: 0칸 툭 / 값 칸 동전 / 16칸 메달', () => {
    const gate = createMarbleCueGate()
    const land = (value: number) =>
      gate.cueFor(
        { type: 'marbleLand', marble: 0, bin: 0, value, win: 0, multiplier: 4, star: false, index: 0, total: 3 },
        { speed: 'normal', nowMs: 0 },
      )
    expect(land(0)).toMatchObject({ tier: 'zero' })
    expect(land(1)).toMatchObject({ tier: 'coin' })
    expect(land(16)).toMatchObject({ tier: 'medal' })
  })

  it('핀 판 이벤트만 걸러 낸다', () => {
    expect(isMarbleEvent({ type: 'pegLight', peg: 0, index: 0, total: 1, falls: false })).toBe(true)
    expect(isMarbleEvent({ type: 'spinEnd' })).toBe(false)
  })
})

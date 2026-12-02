import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  applyTurnStep,
  createSeededRng,
  parseGameMath,
  spin,
  type CascadeStep,
  type GameMath,
  type RoundState,
  type SymbolId,
} from '@tgslot/slot-engine'
import {
  applyTurnStepToGrid,
  lapProgress,
  lidOpenTimes,
  rotateBoard,
  rotateCell,
  sweepOrder,
  turnMoves,
  turnPhaseRow,
  turnScale,
  turnSkipSchedule,
  turnStepDurations,
} from './cascadeTurn.js'
import { applyCascadeStepToGrid, buildCascadePlan, cascadeMoves } from './cascade.js'
import { anticipatedReels, featureTriggerCount } from './anticipation.js'
import { featureTriggerCount as engineTriggerCount } from '@tgslot/slot-engine'

const repoRoot = resolve(__dirname, '../../..')
const toyMath: GameMath = parseGameMath(
  JSON.parse(readFileSync(join(repoRoot, 'games/turning-toy-box/math.json'), 'utf8')) as unknown,
)

/** 손 그리드: 행마다 글자 하나가 칸 하나. */
function board(...rows: string[]): SymbolId[][] {
  return rows.map((line) => line.split(''))
}

describe('회전 좌표', () => {
  it('시계 방향이면 맨 아래 줄이 왼쪽 열이 된다', () => {
    const grid = board('abcde', 'fghij', 'klmno', 'pqrst', 'uvwxy')
    const turned = rotateBoard(grid, 'cw')
    expect(turned.map((row) => row[0]).join('')).toBe('uvwxy')
    expect(turned[0]?.join('')).toBe('upkfa')
    expect(rotateCell([0, 4], 5, 'cw')).toEqual([0, 0])
    expect(rotateCell([4, 0], 5, 'cw')).toEqual([4, 4])
  })

  it('네 번 돌리면 제자리다', () => {
    const grid = board('abcde', 'fghij', 'klmno', 'pqrst', 'uvwxy')
    let turned = grid
    for (let i = 0; i < 4; i += 1) turned = rotateBoard(turned, 'cw')
    expect(turned).toEqual(grid)
  })
})

describe('applyTurnStepToGrid는 엔진 applyTurnStep과 같다', () => {
  it('손 그리드: 왼쪽 3열 지급 → 회전 → 아래로 모임 → 채움 → 열쇠', () => {
    const grid = board('rxxxx', 'rxxxx', 'rxxxx', 'xxxxx', 'xxxxx')
    // 왼쪽 열 위 세 칸(0,0)(0,1)(0,2)이 빠진다 → 돌린 뒤 맨 위 줄 오른쪽 세 칸(4,0)(3,0)(2,0)이 빈다.
    const step: CascadeStep = {
      index: 0,
      wins: [],
      removed: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      refill: [[], [], ['a'], ['b'], ['c']],
      multiplier: 1,
      stepWin: 0,
      turn: 'cw',
      wildDrop: { symbol: 'k', cells: [[0, 4]] },
    }
    const ours = applyTurnStepToGrid(grid, step)
    expect(ours).toEqual(applyTurnStep(grid, step))
    expect(ours[0]?.join('')).toBe('xxabc')
    expect(ours[4]?.[0]).toBe('k')
    expect(applyCascadeStepToGrid(grid, step)).toEqual(ours)
  })

  it('실제 팩 스핀 3,000판(기본·프리스핀)에서 단계를 접은 판이 엔진 finalGrid와 같다', () => {
    let checked = 0
    for (let seed = 0; seed < 3000; seed += 1) {
      const free = seed % 3 === 0
      const state: RoundState | undefined = free
        ? { freeSpinsLeft: 5, freeSpinsTotal: 10, multiplier: 1, carry: { turnBox: { turns: seed % 13, paid: 0, laps: 0, bestSpin: 0 } } }
        : undefined
      const result = spin(toyMath, { totalBet: 100 }, createSeededRng(`toy-${seed}`), state)
      const steps = result.cascades ?? []
      if (steps.length === 0) continue
      let ours: SymbolId[][] = result.grid.map((row) => [...row])
      let engine: SymbolId[][] = result.grid.map((row) => [...row])
      for (const step of steps) {
        ours = applyTurnStepToGrid(ours, step)
        engine = applyTurnStep(engine, step)
        expect(ours).toEqual(engine)
      }
      expect(ours).toEqual(result.finalGrid)
      const plan = buildCascadePlan(result.grid, steps, { finalGrid: result.finalGrid, turnsStart: state?.carry?.turnBox?.turns ?? 0, scatter: 'star' })
      expect(plan.mismatch).toBe(false)
      checked += 1
    }
    expect(checked).toBeGreaterThan(800)
  })
})

describe('turnMoves', () => {
  it('돌린 뒤 판 좌표로 낙하·리필을 내고, 제자리 장난감은 fromRow === toRow다', () => {
    const grid = board('rxxxx', 'rxxxx', 'rxxxx', 'xxxxx', 'xxxxx')
    const step: CascadeStep = {
      index: 0,
      wins: [],
      removed: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      refill: [[], [], ['a'], ['b'], ['c']],
      multiplier: 1,
      stepWin: 0,
      turn: 'cw',
    }
    const moves = turnMoves(grid, step)
    const refills = moves.filter((move) => move.refill)
    expect(refills.map((move) => [move.reel, move.fromRow, move.toRow, move.symbol])).toEqual([
      [2, -1, 0, 'a'],
      [3, -1, 0, 'b'],
      [4, -1, 0, 'c'],
    ])
    // 맨 아래 줄 왼쪽 칸(0,4)은 돌린 뒤 왼쪽 열 맨 위(0,0) — 빈칸이 없는 열이라 제자리다.
    const corner = moves.find((move) => move.source?.[0] === 0 && move.source?.[1] === 4)
    expect(corner).toMatchObject({ reel: 0, fromRow: 0, toRow: 0, refill: false })
    // 리필 3 + 남은 22칸 = 25 이동(제자리 포함).
    expect(moves).toHaveLength(25)
    expect(cascadeMoves(grid, step)).toEqual(moves)
  })
})

describe('turnScale', () => {
  it('0도·90도는 1, 45도는 1/√2 — 돌아가는 외곽이 창을 넘지 않는다', () => {
    expect(turnScale(0)).toBeCloseTo(1, 6)
    expect(turnScale(Math.PI / 2)).toBeCloseTo(1, 6)
    expect(turnScale(Math.PI / 4)).toBeCloseTo(Math.SQRT1_2, 6)
    for (let i = 0; i <= 90; i += 1) {
      const theta = (i * Math.PI) / 180
      const outer = turnScale(theta) * (Math.abs(Math.cos(theta)) + Math.abs(Math.sin(theta)))
      expect(outer).toBeLessThanOrEqual(1 + 1e-9)
    }
  })
})

describe('시간표 게이트 (기획서 §7-3)', () => {
  const sum12 = (row: ReturnType<typeof turnPhaseRow>): number =>
    Array.from({ length: 12 }, (_, i) => turnStepDurations(i, row, 5).totalMs).reduce((a, b) => a + b, 0)

  it('회전 0.45초 이하, 연속 회전 사이 멈춤 0.15초', () => {
    const first = turnStepDurations(0, turnPhaseRow('normal', false, false), 5)
    expect(first.turnMs).toBeLessThanOrEqual(450)
    expect(first.pauseMs).toBe(150)
    expect(first.totalMs).toBe(2000)
    expect(turnStepDurations(0, turnPhaseRow('normal', false, false), 5, { lap: true }).totalMs).toBe(2500)
  })

  it('12단계 합: normal ≤ 17s · quick ≤ 12.5s · turbo ≤ 7.5s · 모션 축소 ≤ 3.5s', () => {
    expect(sum12(turnPhaseRow('normal', false, false))).toBeLessThanOrEqual(17000)
    expect(sum12(turnPhaseRow('quick', false, false))).toBeLessThanOrEqual(12500)
    expect(sum12(turnPhaseRow('turbo', false, false))).toBeLessThanOrEqual(7500)
    expect(sum12(turnPhaseRow('normal', true, false))).toBeLessThanOrEqual(3500)
  })

  it('베팅 미만 스핀: 1회전 ≤ 1.0s, 2회전 ≤ 2.0s (릴 정지 실측 약 1.7s를 더해 2.7s·3.8s 게이트)', () => {
    const under = turnPhaseRow('normal', false, true)
    const one = turnStepDurations(0, under, 5).totalMs
    const two = one + turnStepDurations(1, under, 5).totalMs
    expect(one).toBeLessThanOrEqual(1000)
    expect(two).toBeLessThanOrEqual(2000)
    // quick·turbo도 베팅 미만이면 더 길어지지 않는다.
    expect(turnStepDurations(0, turnPhaseRow('turbo', false, true), 5).totalMs).toBeLessThanOrEqual(
      turnStepDurations(0, turnPhaseRow('turbo', false, false), 5).totalMs,
    )
  })

  it('4번째 단계부터 줄되 회전은 0.6배 아래로 내려가지 않고 멈춤은 그대로다', () => {
    const row = turnPhaseRow('normal', false, false)
    const late = turnStepDurations(15, row, 5)
    expect(late.turnMs).toBe(270)
    expect(late.pauseMs).toBe(150)
    expect(late.highlightMs).toBe(Math.round(760 * 0.4))
  })

  it('스캐터 2장 기대 연출은 낙하만 1.5배', () => {
    const row = turnPhaseRow('normal', false, false)
    const base = turnStepDurations(1, row, 5)
    const slow = turnStepDurations(1, row, 5, { slowDrop: 1.5 })
    expect(slow.dropMs).toBe(Math.round(base.dropMs * 1.5))
    expect(slow.turnMs).toBe(base.turnMs)
  })

  it('STOP 압축: 남은 20단계(한 바퀴 5번)여도 3.0초 이하, 회전 구간은 0보다 길다', () => {
    const laps = Array.from({ length: 20 }, (_, i) => i % 4 === 3)
    const schedule = turnSkipSchedule(laps, 5)
    const total = schedule.reduce((sum, d) => sum + d.totalMs, 0)
    expect(total).toBeLessThanOrEqual(3000)
    expect(schedule.every((d) => d.turnMs > 0 && d.dropMs > 0 && d.pauseMs === 0)).toBe(true)
    const short = turnSkipSchedule([false, false], 5)
    expect(short[0]?.turnMs).toBe(120)
    expect((short[0]?.highlightMs ?? 0) + (short[0]?.popMs ?? 0) + (short[0]?.dropMs ?? 0)).toBe(220)
  })
})

describe('띠 진행과 강조 순서', () => {
  it('한 바퀴 칸 = (t₀ + k + 1) mod 4', () => {
    expect(lapProgress(0, 0)).toEqual({ turns: 1, lap: 1, lapDone: false })
    expect(lapProgress(0, 3)).toEqual({ turns: 4, lap: 0, lapDone: true })
    expect(lapProgress(6, 1)).toEqual({ turns: 8, lap: 0, lapDone: true })
    // 한 바퀴 회전 수는 math가 정한다(기본 4).
    expect(lapProgress(0, 2, 3)).toEqual({ turns: 3, lap: 0, lapDone: true })
  })

  it('맞은 칸은 왼쪽 열부터 차례로 빛난다', () => {
    const order = sweepOrder([
      [2, 1],
      [0, 3],
      [1, 0],
      [0, 1],
    ])
    expect(order.map((cell) => [cell.reel, cell.order])).toEqual([
      [0, 0],
      [0, 0],
      [1, 1],
      [2, 2],
    ])
  })

  it('계획: 열쇠가 떨어지는 단계에만 뚜껑이 덜컹거린다', () => {
    for (let seed = 0; seed < 4000; seed += 1) {
      const result = spin(toyMath, { totalBet: 100 }, createSeededRng(`lap-${seed}`))
      const steps = result.cascades ?? []
      if (!steps.some((step) => step.wildDrop !== undefined)) continue
      const plan = buildCascadePlan(result.grid, steps, { finalGrid: result.finalGrid, scatter: 'star' })
      for (const planned of plan.steps) {
        expect(planned.turn?.lidRattle).toBe(planned.step.wildDrop !== undefined)
        if (planned.turn?.lidRattle === true) expect(planned.turn.lapDone).toBe(true)
      }
      return
    }
    throw new Error('한 바퀴 스핀을 못 찾았다')
  })
})

describe('릴 감속 기대 연출(스캐터 2장)', () => {
  it('렌더러 사본의 트리거 수가 엔진과 같다(3장)', () => {
    expect(featureTriggerCount(toyMath)).toBe(engineTriggerCount(toyMath))
    expect(featureTriggerCount(toyMath)).toBe(3)
  })

  it('앞 릴에 스캐터 2장이 서면 남은 릴에 감속이 걸린다(실제 정지 위치로만)', () => {
    const strips = toyMath.strips
    const stopWithStar = (reel: number): number => {
      const strip = strips[reel] ?? []
      const at = strip.indexOf('star')
      return (at - 2 + strip.length) % strip.length
    }
    const stopWithout = (reel: number): number => {
      const strip = strips[reel] ?? []
      for (let i = 0; i < strip.length; i += 1) {
        if (![0, 1, 2, 3, 4].some((r) => strip[(i + r) % strip.length] === 'star')) return i
      }
      return 0
    }
    const stops = [stopWithStar(0), stopWithStar(1), stopWithout(2), stopWithout(3), stopWithout(4)]
    expect(anticipatedReels(toyMath, stops)).toEqual([2, 3, 4])
  })
})

describe('뚜껑 열림 시각표 (lidOpenTimes)', () => {
  const laps = [
    ...(['normal', 'quick', 'turbo'] as const).map((speed) => turnPhaseRow(speed, false, false).lapMs),
    turnPhaseRow('normal', false, true).lapMs,
    ...turnSkipSchedule([true], 5).map((d) => d.lapMs),
  ]

  it('들림 → 열림 → 닫힘 순서이고 열림·빛은 0.4초 안, 닫힘 끝 = 구간 끝', () => {
    for (const lapMs of laps) {
      const t = lidOpenTimes(lapMs, false)
      expect(t.liftMs).toBeGreaterThan(0)
      expect(t.liftMs).toBeLessThan(t.openMs)
      expect(t.openMs).toBeLessThanOrEqual(400)
      expect(t.lightOutMs).toBeLessThanOrEqual(400)
      expect(t.openMs).toBeLessThanOrEqual(t.lightOutMs)
      expect(t.lightOutMs).toBeLessThanOrEqual(t.closeAtMs)
      expect(t.closeAtMs + t.closeMs).toBeCloseTo(lapMs, 6)
      // 열쇠는 두 짝이 벌어지는 중에 떨어지기 시작한다(다 열리기 전, 들린 뒤).
      expect(t.keysAtMs).toBeGreaterThan(t.liftMs)
      expect(t.keysAtMs).toBeLessThan(t.openMs)
    }
  })

  it('normal 500ms: 열림 200ms, 열쇠 120ms(예전 시각 그대로), 닫힘 375ms부터', () => {
    expect(lidOpenTimes(500, false)).toEqual({ liftMs: 70, openMs: 200, keysAtMs: 120, lightOutMs: 375, closeAtMs: 375, closeMs: 125 })
  })

  it('모션 축소: 들림 없음, 열쇠는 구간 시작에 바로(페이드), 같은 구간 안', () => {
    const lapMs = turnPhaseRow('normal', true, false).lapMs
    const t = lidOpenTimes(lapMs, true)
    expect(t.liftMs).toBe(0)
    expect(t.keysAtMs).toBe(0)
    expect(t.closeAtMs + t.closeMs).toBeCloseTo(lapMs, 6)
    expect(t.lightOutMs).toBeLessThanOrEqual(400)
  })
})

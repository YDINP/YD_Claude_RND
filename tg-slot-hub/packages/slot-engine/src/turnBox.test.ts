import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseGameMath, safeParseGameMath } from './schema.js'
import { applyTurnStep, rotateGrid, rotatePosition, turnedHolesPerReel, wildDropCandidates } from './cascadeTurn.js'
import { runWaysCascades } from './waysCascade.js'
import { evaluateWaysLeft } from './waysLeftFast.js'
import { evaluateWays } from './ways.js'
import { foldCascades } from './cascade.js'
import { featureTriggerCount } from './evaluate.js'
import { canTriggerFeatureBuy } from './featureBuySchema.js'
import {
  initialTurnBoxCarry,
  resolveTurnBoxSpin,
  turnBoxMultiplier,
  turnBoxSpinMath,
  turnBoxSpinsFor,
} from './turnBox.js'
import { buildGrid, spin, spinUnchecked } from './spin.js'
import { createSeededRng } from './rng/seeded.js'
import type { CascadeStep, Rng, RoundState, SpinResult, SymbolId } from './types.js'

const RAW = JSON.parse(readFileSync(new URL('../../../games/turning-toy-box/math.json', import.meta.url), 'utf8')) as Record<string, unknown>
const TOY = parseGameMath(RAW)
const BET = 50
const CAP = 5000 * BET

/** 정해 둔 값을 차례로 돌려주는 RNG. 다 쓰면 던진다(호출 수를 정확히 고정하려고). */
function scripted(values: number[]): Rng & { calls: number } {
  let index = 0
  return {
    calls: 0,
    nextInt(max: number): number {
      this.calls += 1
      const value = values[index]
      index += 1
      if (value === undefined) throw new Error('scripted RNG 소진')
      return value % max
    },
  }
}

function counting(rng: Rng): Rng & { calls: number } {
  return {
    calls: 0,
    nextInt(max: number): number {
      this.calls += 1
      return rng.nextInt(max)
    },
  }
}

/** 행 단위로 쓴 판(`rows[row][reel]`). */
function grid(rows: string[]): SymbolId[][] {
  return rows.map((line) => line.split(' '))
}

describe('cascadeTurn: 회전 성질', () => {
  const base = grid(['a b c d e', 'f g h i j', 'k l m n o', 'p q r s t', 'u v w x y'])

  it('시계 방향: 맨 아래 줄이 왼쪽 릴(위→아래 = 왼→오), 왼쪽 릴이 맨 위 줄', () => {
    const turned = rotateGrid(base, 'cw')
    expect(turned.map((row) => row[0])).toEqual(['u', 'v', 'w', 'x', 'y'])
    expect(turned[0]).toEqual(['u', 'p', 'k', 'f', 'a'])
    expect(rotatePosition([0, 4], 5, 'cw')).toEqual([0, 0])
    expect(rotatePosition([0, 0], 5, 'cw')).toEqual([4, 0])
  })

  it('네 번 돌리면 원래 판, cw 다음 ccw도 원래 판', () => {
    let current = base
    for (let k = 0; k < 4; k += 1) current = rotateGrid(current, 'cw')
    expect(current).toEqual(base)
    expect(rotateGrid(rotateGrid(base, 'cw'), 'ccw')).toEqual(base)
  })

  it('applyTurnStep: 빈칸은 늘 각 릴 위쪽, 채움 칸 수 = 빠진 칸 수, 와일드 칸 덮어쓰기', () => {
    const removed: [number, number][] = [[0, 0], [0, 1], [1, 1], [2, 4]]
    const holes = turnedHolesPerReel(removed, 5, 'cw')
    expect(holes.reduce((a, b) => a + b, 0)).toBe(removed.length)
    const refill = holes.map((count, reel) => Array.from({ length: count }, (_, k) => `N${reel}${k}`))
    const step: CascadeStep = { index: 0, wins: [], removed, refill, multiplier: 1, stepWin: 0, turn: 'cw' }
    const next = applyTurnStep(base, step)
    for (let reel = 0; reel < 5; reel += 1) {
      const column = next.map((row) => row[reel] as string)
      const fresh = column.filter((symbol) => symbol.startsWith('N')).length
      expect(fresh).toBe(holes[reel])
      // 새 칸은 위쪽에 모여 있다.
      expect(column.slice(0, fresh).every((symbol) => symbol.startsWith('N'))).toBe(true)
    }
    const withWild = applyTurnStep(base, { ...step, wildDrop: { symbol: 'K', cells: [[4, 4]] } })
    expect(withWild[4]?.[4]).toBe('K')
    expect(() => applyTurnStep(base, { ...step, refill: [[], [], [], [], []] })).toThrow()
  })

  it('와일드 후보는 스캐터·와일드를 빼고 릴 0→4, 행 0→4 순', () => {
    const board = grid(['star a a a a', 'a key a a a', 'a a a a a', 'a a a a a', 'a a a a a'])
    const cells = wildDropCandidates(board, new Set(['star', 'key']))
    expect(cells.length).toBe(23)
    expect(cells[0]).toEqual([0, 1])
    expect(cells[4]).toEqual([1, 0])
    expect(cells[5]).toEqual([1, 2])
  })
})

describe('waysLeftFast = evaluateWays', () => {
  it('무작위 판 5만 개(와일드 많은 판 포함)에서 결과가 바이트 단위로 같다', () => {
    const rng = createSeededRng('fast-ways')
    const ids = TOY.symbols.map((symbol) => symbol.id)
    for (let i = 0; i < 50_000; i += 1) {
      const pool = rng.nextInt(3) === 0 ? 4 : ids.length
      const board = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ids[rng.nextInt(pool)] as string))
      expect(JSON.stringify(evaluateWaysLeft(board, TOY, 2))).toBe(JSON.stringify(evaluateWays(board, TOY, 2)))
    }
  })
})

describe('runWaysCascades', () => {
  it('왼쪽 3열 로봇 → 빠짐 → 시계 회전: 빠진 칸이 위쪽 줄로 가고 아래 줄이 왼쪽 릴이 된다', () => {
    const board = grid([
      'robot robot robot bear train',
      'block_red block_blue block_yellow block_teal block_purple',
      'block_orange block_pink block_red block_blue block_yellow',
      'block_teal block_purple block_orange block_pink block_red',
      'top duck top duck top',
    ])
    const outcome = runWaysCascades(TOY, board, [0, 0, 0, 0, 0], BET, CAP, { strips: TOY.strips, turnsStart: 0, free: false })
    const first = outcome.steps[0] as CascadeStep
    expect(first.turn).toBe('cw')
    expect(first.wins[0]?.symbol).toBe('robot')
    expect(first.wins[0]?.win).toBe(6) // 1길 x 6 x 길당 1
    expect(first.removed).toEqual([[0, 0], [1, 0], [2, 0]])
    // 시계 방향: 맨 위 줄의 칸(행 0)은 오른쪽 릴(릴 4)로 간다 → 채움은 릴 4에만 3칸.
    expect(first.refill.map((column) => column.length)).toEqual([0, 0, 0, 0, 3])
    expect(foldCascades(board, outcome.steps)).toEqual(outcome.finalGrid)
  })

  it('사다리: 단계 k 배수 = ladder[min(turnsStart + k, 9)], 상한 ×10', () => {
    expect(turnBoxMultiplier(TOY, 0)).toBe(1)
    expect(turnBoxMultiplier(TOY, 3)).toBe(4)
    expect(turnBoxMultiplier(TOY, 9)).toBe(10)
    expect(turnBoxMultiplier(TOY, 12)).toBe(10)
    const rng = createSeededRng('ladder')
    let checked = 0
    for (let i = 0; i < 4000 && checked < 50; i += 1) {
      const stops = TOY.strips.map((strip) => rng.nextInt(strip.length))
      const g = buildGrid(TOY, stops)
      for (const turnsStart of [0, 3, 9, 12]) {
        const outcome = runWaysCascades(TOY, g, stops, BET, CAP, { strips: TOY.strips, turnsStart, free: true, rng: createSeededRng("k" + i) })
        outcome.steps.forEach((step, k) => {
          expect(step.multiplier).toBe(Math.min(turnsStart + k + 1, 10))
          for (const win of step.wins) expect(win.ladder).toBe(step.multiplier)
        })
        if (outcome.steps.length > 1) checked += 1
      }
    }
    expect(checked).toBeGreaterThan(0)
  })
})

describe('resolveTurnBoxSpin / spin', () => {
  it('RNG 호출 수 = 5 + 한 바퀴 횟수 x 열쇠 수, foldCascades === finalGrid, 열쇠는 스캐터·열쇠 칸에 안 떨어짐', () => {
    const rng = createSeededRng('rng-contract')
    let laps = 0
    for (let i = 0; i < 20_000; i += 1) {
      const counter = counting(rng)
      const result = spinUnchecked(TOY, BET, counter)
      const drops = (result.cascades ?? []).filter((step) => step.wildDrop !== undefined)
      const keys = drops.reduce((sum, step) => sum + (step.wildDrop?.cells.length ?? 0), 0)
      expect(counter.calls).toBe(5 + keys)
      expect(foldCascades(result.grid, result.cascades ?? [])).toEqual(result.finalGrid)
      let current = result.grid
      for (const step of result.cascades ?? []) {
        const before = applyTurnStep(current, { ...step, wildDrop: undefined })
        for (const [reel, row] of step.wildDrop?.cells ?? []) {
          expect(['star', 'key']).not.toContain(before[row]?.[reel])
          expect(drops.length > 0).toBe(true)
        }
        if (step.wildDrop !== undefined) {
          laps += 1
          expect(step.wildDrop.cells.length).toBe(2)
          expect((step.index + 1) % 4).toBe(0)
        }
        current = applyTurnStep(current, step)
      }
    }
    expect(laps).toBeGreaterThan(100)
  })

  it('한 바퀴 열쇠 위치는 scripted RNG로 정확히 고정된다(후보 목록에서 빼며 고름)', () => {
    // 3번 돈 상태에서 시작하는 프리스핀: 첫 당첨 단계 뒤 누적 4 → 열쇠 3개.
    const board = grid([
      'robot robot robot bear train',
      'block_red block_blue block_yellow block_teal block_purple',
      'block_orange block_pink block_red block_blue block_yellow',
      'block_teal block_purple block_orange block_pink block_red',
      'top duck top duck top',
    ])
    const state: RoundState = { freeSpinsLeft: 5, freeSpinsTotal: 10, multiplier: 1, carry: { turnBox: { turns: 3, paid: 0, laps: 0, bestSpin: 0 } } }
    const rng = scripted([0, 0, 0])
    const result = resolveTurnBoxSpin(TOY, board, [0, 0, 0, 0, 0], BET, state, rng)
    const first = result.cascades?.[0] as CascadeStep
    expect(first.multiplier).toBe(4)
    expect(first.wins[0]?.win).toBe(24)
    expect(first.wildDrop?.symbol).toBe('key')
    expect(first.wildDrop?.cells.length).toBe(3)
    // 후보 첫 칸들(릴 0 행 0,1,2)이 차례로 뽑힌다(별 스티커가 있으면 건너뜀).
    expect(first.wildDrop?.cells[0]?.[0]).toBe(0)
    expect(rng.calls).toBeGreaterThanOrEqual(3)
  })

  it('진입: 끝난 판 스캐터 3·4·5 → 10·12·15회, carry.turnBox 시작값(paid = 진입 판 지급)', () => {
    const config = TOY.turnBox!
    expect(turnBoxSpinsFor(config, 2)).toBe(0)
    expect(turnBoxSpinsFor(config, 3)).toBe(10)
    expect(turnBoxSpinsFor(config, 4)).toBe(12)
    expect(turnBoxSpinsFor(config, 7)).toBe(15)
    const rng = createSeededRng('entry')
    let found: SpinResult | undefined
    for (let i = 0; i < 20_000 && found === undefined; i += 1) {
      const result = spin(TOY, { totalBet: BET }, rng)
      if (result.nextState !== undefined) found = result
    }
    expect(found).toBeDefined()
    const stars = (found!.finalGrid ?? []).flat().filter((id) => id === 'star').length
    const entry = found!.features.find((feature) => feature.type === 'freeSpins')
    expect(entry).toMatchObject({ type: 'freeSpins', spins: turnBoxSpinsFor(config, stars), multiplier: 1, retrigger: false })
    expect(found!.nextState?.carry?.turnBox).toEqual(initialTurnBoxCarry(found!.totalWin))
    // 스캐터는 배당이 없지만 진입 판에는 끝난 판 좌표를 실어 보낸다(화면이 연 스캐터를 밝힌다).
    const scatter = found!.features.find((feature) => feature.type === 'scatterWin')
    expect(scatter).toMatchObject({ type: 'scatterWin', symbol: 'star', count: stars, win: 0 })
    if (scatter?.type === 'scatterWin') {
      for (const [reel, row] of scatter.positions) expect(found!.finalGrid?.[row]?.[reel]).toBe('star')
    }
  })

  it('프리스핀: 회전 수가 이어지고(turns 누적), 라운드가 끝나며, 총 부여 30 상한, 프리스핀 정지는 freeStrips 기준', () => {
    const rng = createSeededRng('round')
    let rounds = 0
    for (let i = 0; i < 60_000 && rounds < 30; i += 1) {
      const paid = spin(TOY, { totalBet: BET }, rng)
      let state = paid.nextState
      if (state === undefined) continue
      rounds += 1
      let guard = 0
      while (state !== undefined) {
        guard += 1
        expect(guard).toBeLessThanOrEqual(30)
        const before = state.carry?.turnBox ?? initialTurnBoxCarry()
        const free = spin(TOY, { totalBet: BET }, rng, state)
        const freeMath = turnBoxSpinMath(TOY, true)
        // 착지 판은 freeStrips로 만든 판이다(하트 블록 없음).
        free.stops.forEach((stop, reel) => expect(free.grid[0]?.[reel]).toBe(freeMath.strips[reel]?.[stop]))
        expect(free.grid.flat()).not.toContain('block_pink')
        ;(free.cascades ?? []).forEach((step, k) => expect(step.multiplier).toBe(Math.min(before.turns + k + 1, 10)))
        if (free.nextState !== undefined) {
          const after = free.nextState.carry?.turnBox
          expect(after?.turns).toBe(before.turns + (free.cascades?.length ?? 0))
          expect(after?.paid).toBe(before.paid + free.totalWin)
          expect(free.nextState.freeSpinsTotal).toBeLessThanOrEqual(30)
        }
        state = free.nextState
      }
    }
    expect(rounds).toBe(30)
  })

  it('상한: 유료 판 지급은 판 단위 상한을 넘지 않고, 프리스핀은 라운드 누적이 상한에 닿으면 끝난다', () => {
    const small = parseGameMath({ ...RAW, round: { maxWinCap: 1 } })
    const rng = createSeededRng('cap')
    let cappedPaid = 0
    let cappedRound = 0
    for (let i = 0; i < 20_000; i += 1) {
      const paid = spinUnchecked(small, BET, rng)
      expect(paid.totalWin).toBeLessThanOrEqual(BET)
      if (paid.features.some((feature) => feature.type === 'winCapped')) {
        cappedPaid += 1
        const last = paid.cascades?.at(-1)
        expect(last?.wildDrop).toBeUndefined()
        expect(paid.nextState).toBeUndefined()
      }
      const state: RoundState = { freeSpinsLeft: 5, freeSpinsTotal: 10, multiplier: 1, carry: { turnBox: { turns: 2, paid: BET - 10, laps: 0, bestSpin: 0 } } }
      const free = spinUnchecked(small, BET, rng, state)
      expect(free.totalWin).toBeLessThanOrEqual(10)
      if (free.totalWin === 10) {
        cappedRound += 1
        expect(free.nextState).toBeUndefined()
      }
    }
    expect(cappedPaid).toBeGreaterThan(0)
    expect(cappedRound).toBeGreaterThan(0)
  })

  it('같은 시드·상태면 결과가 같다(재현), 공용 판정 함수가 turnBox를 안다', () => {
    const state: RoundState = { freeSpinsLeft: 3, freeSpinsTotal: 10, multiplier: 1, carry: { turnBox: { turns: 6, paid: 900, laps: 1, bestSpin: 500 } } }
    const a = spin(TOY, { totalBet: 100 }, createSeededRng('same:1'), state)
    const b = spin(TOY, { totalBet: 100 }, createSeededRng('same:1'), state)
    expect(a).toEqual(b)
    expect(featureTriggerCount(TOY)).toBe(3)
    expect(canTriggerFeatureBuy(TOY, 'freeSpins')).toBe(true)
  })
})

describe('turnBox 스키마', () => {
  const broken = (patch: (copy: Record<string, unknown>) => void): boolean => {
    const copy = JSON.parse(JSON.stringify(RAW)) as Record<string, unknown>
    patch(copy)
    return safeParseGameMath(copy).success
  }
  it('정본 팩은 통과, 깨진 설정은 거절', () => {
    expect(safeParseGameMath(RAW).success).toBe(true)
    expect(broken((c) => { (c['strips'] as string[][])[0]?.push('key') })).toBe(false)
    expect(broken((c) => { delete c['turnBox'] })).toBe(false)
    expect(broken((c) => { delete c['round'] })).toBe(false)
    expect(broken((c) => { (c['scatter'] as Record<string, unknown>)['freeSpins'] = { trigger: 3, count: 10, multiplier: 1, retrigger: true } })).toBe(false)
    expect(broken((c) => { ((c['turnBox'] as Record<string, unknown>)['freeSpins'] as Record<string, unknown>)['counts'] = { 4: 12 } })).toBe(false)
    expect(broken((c) => { c['rows'] = 4; c['strips'] = (c['strips'] as string[][]) })).toBe(false)
  })
})

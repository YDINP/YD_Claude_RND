import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseGameMath } from './schema.js'
import { drawGoldenCount, evaluateMarblePath, initialMarbleCarry, lightPegs, spinPegBoard, verifyMarbleDrop } from './pegBoard.js'
import { pathBin, pathPegs } from './pegPath.js'
import { spin, spinUnchecked } from './spin.js'
import { createSeededRng } from './rng/seeded.js'
import { canTriggerFeatureBuy } from './featureBuySchema.js'
import { findFeatureBuySpin } from './featureBuy.js'
import type { MarbleDropTrigger, Rng, RoundState, SpinResult } from './types.js'

const MATH = parseGameMath(JSON.parse(readFileSync(new URL('../../../games/marble-arcade/math.json', import.meta.url), 'utf8')))
const CONFIG = MATH.pegBoard!
const BET = 30

/** 정해 둔 값을 차례로 돌려주는 RNG. 다 쓰면 던진다(호출 수를 정확히 고정하려고). */
function scripted(values: number[]): Rng & { calls: number } {
  let index = 0
  return {
    get calls() {
      return index
    },
    nextInt(max: number): number {
      const value = values[index]
      if (value === undefined) throw new Error(`스크립트 RNG 소진(${index}번째 호출, max ${max})`)
      if (value >= max) throw new Error(`스크립트 값 ${value}가 max ${max} 이상`)
      index += 1
      return value
    },
  }
}

/** 호출 수를 세는 RNG 래퍼. */
function counting(rng: Rng): Rng & { calls: number } {
  const wrapped = {
    calls: 0,
    nextInt(max: number): number {
      wrapped.calls += 1
      return rng.nextInt(max)
    },
  }
  return wrapped
}

function dropOf(result: SpinResult): MarbleDropTrigger {
  const drop = result.features.find((feature): feature is MarbleDropTrigger => feature.type === 'marbleDrop')
  if (drop === undefined) throw new Error('marbleDrop 피처가 없다')
  return drop
}

function fallsState(lit: number[], left = 6, total = 6, paid = 0): RoundState {
  return { freeSpinsLeft: left, freeSpinsTotal: total, multiplier: 1, carry: { marble: { lit, paid, bestMarble: 0 } } }
}

describe('drawGoldenCount', () => {
  it('개수 표 경계: u 0–44 → 1, 45–82 → 2, 83–95 → 3, 96–99 → 5', () => {
    const cases: [number, number][] = [
      [0, 1],
      [44, 1],
      [45, 2],
      [82, 2],
      [83, 3],
      [95, 3],
      [96, 5],
      [99, 5],
    ]
    for (const [u, count] of cases) expect(drawGoldenCount(CONFIG, scripted([u]))).toBe(count)
  })
})

describe('lightPegs', () => {
  it('꺼진 핀을 번호 오름차순으로 늘어놓은 목록의 idx번째를 켠다(비복원)', () => {
    // 꺼진 핀 [0..54] → idx 0 = 0번 / 남은 [1..54] → idx 0 = 1번 / 남은 [2..54] → idx 52 = 54번
    expect(lightPegs(scripted([0, 0, 52]), [], 3, 55)).toEqual([0, 1, 54])
    // 0·1·2가 켜져 있으면 idx 0 = 3번
    expect(lightPegs(scripted([0]), [0, 1, 2], 1, 55)).toEqual([3])
    // 가운데가 켜져 있으면 건너뛴다: 꺼진 [0,1,3,4,…] → idx 2 = 3번
    expect(lightPegs(scripted([2]), [2], 1, 55)).toEqual([3])
  })

  it('같은 시드면 같은 자리, 중복 없음', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const a = lightPegs(createSeededRng(`peg-${seed}`), [], 5, 55)
      const b = lightPegs(createSeededRng(`peg-${seed}`), [], 5, 55)
      expect(a).toEqual(b)
      expect(new Set(a).size).toBe(5)
      for (const peg of a) expect(peg >= 0 && peg < 55).toBe(true)
    }
  })

  it('꺼진 핀보다 많이 켜려 하면 던진다', () => {
    expect(() => lightPegs(scripted([0, 0]), Array.from({ length: 54 }, (_, i) => i), 2, 55)).toThrow(RangeError)
  })
})

describe('evaluateMarblePath', () => {
  it('맨 위 핀이 켜지면 모든 경로가 ×2 이상', () => {
    const lit = new Set([0])
    for (let path = 0; path < 1024; path += 1) expect(evaluateMarblePath(path, 10, lit, 8).multiplier).toBeGreaterThanOrEqual(2)
  })

  it('배수 상한: 기본 ×8, 폭포 ×16', () => {
    // 왼쪽 끝 경로(0)가 닿는 핀 10개를 전부 켠다 → 2^10이지만 상한
    const lit = new Set(pathPegs(0, 10))
    expect(evaluateMarblePath(0, 10, lit, 8)).toEqual({ bin: 0, goldRows: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], multiplier: 8 })
    expect(evaluateMarblePath(0, 10, lit, 16).multiplier).toBe(16)
  })
})

describe('spinPegBoard — 유료 판', () => {
  it('RNG 계약·지급·진입을 스크립트로 고정한다', () => {
    // 황금 핀 1개(u 0) → 0번(맨 위) / 구슬 0: 스캐터·경로 0(칸 0) / 구슬 1: 일반·경로 1023(칸 10) / 구슬 2: 스캐터·경로 31(칸 5)
    const rng = scripted([0, 0, 0, 0, 9999, 1023, 446, 31])
    const result = spinPegBoard(MATH, BET, rng)
    expect(rng.calls).toBe(1 + 1 + 6)
    const drop = dropOf(result)
    expect(drop.litBefore).toEqual([])
    expect(drop.litNew).toEqual([0])
    expect(drop.falls).toBe(false)
    expect(drop.stars).toBe(2)
    expect(drop.marbles.map((marble) => [marble.star, marble.path, marble.bin, marble.multiplier, marble.win])).toEqual([
      [true, 0, 0, 2, 16 * 2 * BET],
      [false, 1023, 10, 2, 16 * 2 * BET],
      [true, 31, 5, 2, 0],
    ])
    expect(result.totalWin).toBe(2 * 16 * 2 * BET)
    expect(result.lineWin).toBe(result.totalWin)
    expect(result.scatterWin).toBe(0)
    expect(result.stops).toEqual([0, 1023, 31])
    expect(result.grid).toEqual([['star', 'marble', 'star']])
    expect(result.gridBefore).toEqual(result.grid)
    expect(result.wins).toEqual([
      { line: 0, symbol: 'star', count: 1, multiplier: 32, win: 960, positions: [[0, 0]] },
      { line: 1, symbol: 'marble', count: 1, multiplier: 32, win: 960, positions: [[1, 0]] },
    ])
    // 스캐터 2개 → 구슬 폭포 6판, 진입 판 황금 핀 이어받기
    expect(result.features).toContainEqual({ type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false })
    expect(result.nextState).toEqual({
      freeSpinsLeft: 6,
      freeSpinsTotal: 6,
      multiplier: 1,
      carry: { marble: { lit: [0], paid: 0, bestMarble: 0 } },
    })
  })

  it('스캐터 1개면 진입 없음, 기본 배수 상한 ×8', () => {
    // 황금 핀 5개(u 99) → 경로 0이 지나는 0·1·3·6·10번 / 구슬 셋 모두 경로 0
    const rng = scripted([99, 0, 0, 1, 3, 6, 0, 0, 9999, 0, 9999, 0])
    const result = spinPegBoard(MATH, BET, rng)
    const drop = dropOf(result)
    expect(drop.litNew).toEqual([0, 1, 3, 6, 10])
    expect(drop.marbles.every((marble) => marble.multiplier === 8 && marble.goldRows.length === 5)).toBe(true)
    expect(result.totalWin).toBe(3 * 16 * 8 * BET)
    expect(result.nextState).toBeUndefined()
    expect(result.features.map((feature) => feature.type)).toEqual(['marbleDrop'])
  })

  it('RNG 호출 수 = 1 + L + 6 (시드 2000개)', () => {
    for (let seed = 0; seed < 2000; seed += 1) {
      const rng = counting(createSeededRng(`paid-${seed}`))
      const result = spinPegBoard(MATH, BET, rng)
      expect(rng.calls).toBe(1 + dropOf(result).litNew.length + 6)
    }
  })
})

describe('spinPegBoard — 구슬 폭포', () => {
  it('새 핀 3개 → 구슬 5개, RNG 13회, 켜진 핀 이월', () => {
    const state = fallsState([0, 4, 20])
    const rng = counting(createSeededRng('falls-a'))
    const result = spinPegBoard(MATH, BET, rng, state)
    expect(rng.calls).toBe(13)
    const drop = dropOf(result)
    expect(drop.falls).toBe(true)
    expect(drop.litBefore).toEqual([0, 4, 20])
    expect(drop.litNew).toHaveLength(3)
    for (const peg of drop.litNew) expect([0, 4, 20]).not.toContain(peg)
    expect(drop.marbles).toHaveLength(5)
    expect(result.grid[0]).toHaveLength(5)
    expect(result.nextState?.freeSpinsLeft).toBe(5)
    expect(result.nextState?.carry?.marble?.lit).toEqual([0, 4, 20, ...drop.litNew].sort((a, b) => a - b))
    expect(result.nextState?.carry?.marble?.paid).toBe(result.totalWin)
  })

  it('폭포 칸 값(가운데 0.1)과 상한 ×16', () => {
    // 새 핀: 꺼진 목록에서 idx 0,0,0 → 1·2·3번(0번은 이미 켜짐). 구슬 5개 모두 경로 0(칸 0, 0·1·3·6·10·15·21·28·36·45번)
    const lit = [0, 6, 10, 15, 21, 28, 36, 45]
    const rng = scripted([0, 0, 0, 9999, 0, 9999, 0, 9999, 0, 9999, 31, 9999, 31])
    const result = spinPegBoard(MATH, BET, rng, fallsState(lit))
    const drop = dropOf(result)
    expect(drop.litNew).toEqual([1, 2, 3])
    // 경로 0: 0·1·3·6·10·15·21·28·36·45 전부 켜짐 → 2^10 → 상한 16
    expect(drop.marbles[0]?.multiplier).toBe(16)
    expect(drop.marbles[0]?.win).toBe(16 * 16 * BET)
    // 경로 31(칸 5, 폭포 0.1배): 0·2·5·9·14·20·26·33·41·50 중 켜진 것 0·2 → ×4
    expect(pathBin(31, 10)).toBe(5)
    expect(drop.marbles[3]?.multiplier).toBe(4)
    expect(drop.marbles[3]?.win).toBe(Math.round(0.1 * 4 * BET))
    expect(result.totalWin).toBe(3 * 16 * 16 * BET + 2 * Math.round(0.1 * 4 * BET))
  })

  it('리트리거 +2판, 총 12판 상한(잘리면 freeSpins를 싣지 않는다)', () => {
    // 스캐터 2개 + 나머지 꽝 경로(31 = 칸 5, 기본도 폭포도 0.1)
    const script = [0, 0, 0, 0, 31, 0, 31, 9999, 31, 9999, 31, 9999, 31]
    const open = spinPegBoard(MATH, BET, scripted(script), fallsState([], 3, 6))
    expect(open.features).toContainEqual({ type: 'freeSpins', spins: 2, multiplier: 1, retrigger: true })
    expect(open.nextState).toMatchObject({ freeSpinsLeft: 4, freeSpinsTotal: 8 })

    const partial = spinPegBoard(MATH, BET, scripted(script), fallsState([], 3, 11))
    expect(partial.features).toContainEqual({ type: 'freeSpins', spins: 1, multiplier: 1, retrigger: true })
    expect(partial.features).toContainEqual({ type: 'freeSpinsCapped', requested: 2, granted: 1, cap: 12 })
    expect(partial.nextState).toMatchObject({ freeSpinsLeft: 3, freeSpinsTotal: 12 })

    const full = spinPegBoard(MATH, BET, scripted(script), fallsState([], 3, 12))
    expect(full.features.some((feature) => feature.type === 'freeSpins')).toBe(false)
    expect(full.features).toContainEqual({ type: 'freeSpinsCapped', requested: 2, granted: 0, cap: 12 })
    expect(full.nextState).toMatchObject({ freeSpinsLeft: 2, freeSpinsTotal: 12 })
  })

  it('마지막 판이면 nextState가 없다', () => {
    const result = spinPegBoard(MATH, BET, createSeededRng('last'), fallsState([1, 2], 1, 6))
    if (result.features.some((feature) => feature.type === 'freeSpins')) return
    expect(result.nextState).toBeUndefined()
  })

  it('라운드 상한: 폭포 누적이 5,000배에 닿으면 구슬 지급을 깎고 라운드를 끝낸다', () => {
    const cap = 5000 * BET
    const lit = [0, 6, 10, 15, 21, 28, 36, 45]
    // 구슬 0이 16 × 16 × 30 = 7,680을 받으려 하지만 남은 상한은 1,000
    const rng = scripted([0, 0, 0, 9999, 0, 9999, 0, 9999, 31, 9999, 31, 9999, 31])
    const result = spinPegBoard(MATH, BET, rng, fallsState(lit, 4, 6, cap - 1000))
    const drop = dropOf(result)
    expect(drop.marbles[0]?.win).toBe(1000)
    expect(drop.marbles[1]?.win).toBe(0)
    expect(result.totalWin).toBe(1000)
    expect(result.features).toContainEqual({ type: 'winCapped', requested: 2 * 7680 + 3 * 12, granted: 1000, cap })
    expect(result.nextState).toBeUndefined()
  })

  it('carry가 없는 상태도 빈 핀에서 시작한다', () => {
    const state: RoundState = { freeSpinsLeft: 6, freeSpinsTotal: 6, multiplier: 1 }
    const drop = dropOf(spinPegBoard(MATH, BET, createSeededRng('nocarry'), state))
    expect(drop.litBefore).toEqual([])
    expect(drop.litNew).toHaveLength(3)
  })
})

describe('spinPegBoard — 재생·일치', () => {
  it('spin/spinUnchecked가 pegBoard로 분기하고 같은 시드면 같은 결과', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const a = spin(MATH, { totalBet: BET }, createSeededRng(`r-${seed}`))
      const b = spinUnchecked(MATH, BET, createSeededRng(`r-${seed}`))
      expect(a).toEqual(b)
      expect(a.stops).toHaveLength(3)
    }
  })

  it('라운드 전체 재생: 기록의 경로 → 칸·배수·지급이 다시 계산과 같다', () => {
    let rounds = 0
    for (let seed = 0; rounds < 40 && seed < 20000; seed += 1) {
      const rng = createSeededRng(`round-${seed}`)
      let result = spinUnchecked(MATH, BET, rng)
      if (result.nextState === undefined) continue
      rounds += 1
      let state: RoundState | undefined = result.nextState
      let drops = 0
      const entryLit = dropOf(result).litNew
      expect(state.carry?.marble?.lit).toEqual([...entryLit].sort((a, b) => a - b))
      while (state !== undefined) {
        const before: RoundState = state
        result = spinUnchecked(MATH, BET, rng, before)
        drops += 1
        const drop = dropOf(result)
        expect(drop.litBefore).toEqual(before.carry?.marble?.lit)
        expect(verifyMarbleDrop(MATH, drop)).toBe(true)
        expect(drop.litBefore.length + drop.litNew.length).toBeLessThanOrEqual(41)
        const values = CONFIG.falls.values
        for (const marble of drop.marbles) {
          expect(marble.bin).toBe(pathBin(marble.path, 10))
          expect(marble.win).toBe(Math.round((values[marble.bin] ?? 0) * marble.multiplier * BET))
        }
        expect(result.totalWin).toBe(drop.marbles.reduce((sum, marble) => sum + marble.win, 0))
        // 같은 상태·같은 RNG 위치에서 다시 돌리면 같은 판
        state = result.nextState
      }
      expect(drops).toBeGreaterThanOrEqual(6)
      expect(drops).toBeLessThanOrEqual(12)
    }
    expect(rounds).toBe(40)
  })

  it('stateBefore + 시드면 폭포 판 하나가 그대로 재생된다', () => {
    const state = fallsState([3, 7, 11, 30])
    const a = spinUnchecked(MATH, BET, createSeededRng('replay:7'), state)
    const b = spinUnchecked(MATH, BET, createSeededRng('replay:7'), JSON.parse(JSON.stringify(state)) as RoundState)
    expect(b).toEqual(a)
  })

  it('initialMarbleCarry는 번호 오름차순', () => {
    expect(initialMarbleCarry([9, 2, 5])).toEqual({ lit: [2, 5, 9], paid: 0, bestMarble: 0 })
  })
})

describe('피처 구매', () => {
  it('pegBoard 팩은 freeSpins 구매를 열 수 있고 거절 표본이 진입 판을 찾는다', () => {
    expect(canTriggerFeatureBuy(MATH, 'freeSpins')).toBe(true)
    let n = 0
    const found = findFeatureBuySpin({
      math: MATH,
      trigger: 'freeSpins',
      totalBet: BET,
      nonce: 1,
      newSeed: () => `buy-${(n += 1)}`,
      createRng: (seed, nonce) => createSeededRng(`${seed}:${nonce}`),
    })
    expect(found).not.toBeNull()
    expect(dropOf(found!.result).stars).toBeGreaterThanOrEqual(2)
    expect(found!.result.nextState?.freeSpinsLeft).toBe(6)
  })
})

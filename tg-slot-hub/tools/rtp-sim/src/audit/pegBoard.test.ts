import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createSeededRng, parseGameMath, spinUnchecked } from '@tgslot/slot-engine'
import { choose, hypergeometric, pegBoardExact } from '../pegBoardExact.js'
import { collectSample, finishSample } from './sampleDistribution.js'
import { pegBoardGates } from './pegBoardStats.js'

const RAW = JSON.parse(readFileSync(new URL('../../../../games/marble-arcade/math.json', import.meta.url), 'utf8')) as Record<string, unknown>
const MARBLE = parseGameMath(RAW)

describe('pegBoardExact', () => {
  it('marble-arcade 기본 몫: 닫힌 식 = 경로 전수, 기획서 값과 같다', () => {
    const exact = pegBoardExact(MARBLE)
    expect(Math.abs(exact.base - exact.baseEnumerated)).toBeLessThan(1e-12)
    // 기획서 §2-4: 구슬 기대 칸 값 162/1024, E[배수] 1.3643, 기본 64.753%, 적중률 29.35%, 진입 1/172.0
    expect(exact.marbleValue).toBeCloseTo(162 / 1024, 12)
    expect(exact.meanMultiplier).toBeCloseTo(1.3643, 4)
    expect(exact.base).toBeCloseTo(0.64753, 5)
    expect(exact.hitRate).toBeCloseTo(0.2935, 4)
    expect(1 / exact.entryChance).toBeCloseTo(172.0, 0)
    expect(exact.byCount.map((row) => Number(row.meanMultiplier.toFixed(4)))).toEqual([1.1818, 1.3939, 1.6409, 2.2375])
    expect(exact.baseMax).toBe(384)
    expect(exact.capBinds).toBe(false)
  })

  it('초기하 분포 합 = 1, 이항계수', () => {
    expect(choose(10, 5)).toBe(252)
    let total = 0
    for (let h = 0; h <= 5; h += 1) total += hypergeometric(h, 55, 10, 5)
    expect(total).toBeCloseTo(1, 12)
  })

  it('작은 판(4줄): 정확식이 경로·핀 자리 완전 열거와 같다', () => {
    // 4줄 = 핀 10개, 경로 16개. 켜는 개수 1·2개를 모든 부분집합으로 열거한다.
    const tiny = parseGameMath({
      ...RAW,
      id: 'tiny-peg',
      pegBoard: {
        rows: 4,
        marbles: 2,
        values: [5, 1, 0, 1, 5],
        goldenPins: { counts: { '1': 3, '2': 1 }, cap: 4 },
        star: { symbol: 'star', chancePer10000: 100, trigger: 2 },
        falls: { drops: 2, marbles: 5, lightPerDrop: 1, carryEntryPins: true, cap: 4, values: [5, 1, 0.2, 1, 5], retrigger: 0, maxDrops: 2 },
      },
    })
    const exact = pegBoardExact(tiny)
    const pegs = 10
    const paths = 16
    const pathPegs = (path: number): number[] => {
      const list: number[] = []
      let j = 0
      for (let r = 0; r < 4; r += 1) {
        list.push((r * (r + 1)) / 2 + j)
        j += (path >> r) & 1
      }
      return list
    }
    const bin = (path: number): number => [0, 1, 2, 3].reduce((sum, r) => sum + ((path >> r) & 1), 0)
    const values = [5, 1, 0, 1, 5]
    const subsets = (size: number): number[][] => {
      const out: number[][] = []
      const walk = (start: number, picked: number[]): void => {
        if (picked.length === size) {
          out.push([...picked])
          return
        }
        for (let p = start; p < pegs; p += 1) walk(p + 1, [...picked, p])
      }
      walk(0, [])
      return out
    }
    let total = 0
    for (const [count, weight] of [[1, 0.75], [2, 0.25]] as const) {
      const sets = subsets(count)
      let sum = 0
      for (const set of sets) {
        for (let path = 0; path < paths; path += 1) {
          const hits = pathPegs(path).filter((peg) => set.includes(peg)).length
          sum += (values[bin(path)] ?? 0) * Math.min(2 ** hits, 4)
        }
      }
      total += weight * (sum / sets.length / paths)
    }
    expect(exact.base).toBeCloseTo(2 * total, 12)
    expect(exact.baseEnumerated).toBeCloseTo(2 * total, 12)
  })

  it('기본 몫 정확식이 엔진 몬테카를로 3SE 안', () => {
    const rng = createSeededRng('peg-exact-mc')
    const n = 300_000
    let sum = 0
    let square = 0
    for (let i = 0; i < n; i += 1) {
      const x = spinUnchecked(MARBLE, 100, rng).totalWin / 100
      sum += x
      square += x * x
    }
    const mean = sum / n
    const se = Math.sqrt((square / n - mean * mean) / n)
    expect(Math.abs(pegBoardExact(MARBLE).base - mean)).toBeLessThan(3 * se)
  }, 60_000)
})

describe('pegBoardStats', () => {
  it('표본 리포트: 분해 합 = 전체, 구조·분포 게이트 통과', () => {
    const state = collectSample(MARBLE, 100, { spins: 120_000, seed: 'peg-stats', skipEngineMc: true, rtpSource: 'sample' })
    const report = finishSample(MARBLE, state).pegBoard
    expect(report).toBeDefined()
    if (report === undefined) return
    const b = report.breakdown
    expect(b.base + b.falls).toBeCloseTo(b.total, 9)
    expect(report.rounds).toBeGreaterThan(400)
    expect(report.longestRound).toBeLessThanOrEqual(12)
    expect(report.litMax).toBeLessThanOrEqual(41)
    expect(report.paidBelowBetShare).toBe(0)
    const gates = pegBoardGates(report)
    const structural = gates.filter(
      (gate) =>
        gate.label.includes('폭포 판 수') ||
        gate.label.includes('켜진 핀') ||
        gate.label.includes('분해 합') ||
        gate.label.includes('정확식 두 방식') ||
        gate.label.includes('χ²') ||
        gate.label.includes('스캐터 비율') ||
        gate.label.includes('베팅 미만'),
    )
    expect(structural.length).toBe(8)
    expect(structural.filter((gate) => !gate.pass).map((gate) => gate.label)).toEqual([])
  }, 90_000)
})

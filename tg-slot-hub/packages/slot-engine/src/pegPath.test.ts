import { describe, expect, it } from 'vitest'
import {
  pathBin,
  pathCount,
  pathDirections,
  pathPegs,
  pathPositions,
  pegCount,
  pegIndex,
  pegRowOf,
} from './pegPath.js'

const ROWS = 10

function popcount(value: number): number {
  let count = 0
  for (let v = value; v > 0; v >>= 1) count += v & 1
  return count
}

describe('pegPath', () => {
  it('핀 번호는 위에서 아래, 왼쪽에서 오른쪽으로 0..54', () => {
    expect(pegCount(ROWS)).toBe(55)
    expect(pathCount(ROWS)).toBe(1024)
    expect(pegIndex(0, 0)).toBe(0)
    expect(pegIndex(1, 0)).toBe(1)
    expect(pegIndex(1, 1)).toBe(2)
    expect(pegIndex(9, 9)).toBe(54)
    for (let peg = 0; peg < 55; peg += 1) {
      const [row, position] = pegRowOf(peg)
      expect(position).toBeGreaterThanOrEqual(0)
      expect(position).toBeLessThanOrEqual(row)
      expect(pegIndex(row, position)).toBe(peg)
    }
  })

  it('1024 경로 전부: 최종 칸 = popcount, 줄마다 핀 하나, 이웃 줄 위치 차이 0 또는 1', () => {
    const binCounts = new Array<number>(ROWS + 1).fill(0)
    for (let path = 0; path < 1024; path += 1) {
      const bin = pathBin(path, ROWS)
      expect(bin).toBe(popcount(path))
      binCounts[bin] = (binCounts[bin] ?? 0) + 1

      const positions = pathPositions(path, ROWS)
      expect(positions).toHaveLength(ROWS)
      expect(positions[0]).toBe(0)
      for (let row = 1; row < ROWS; row += 1) {
        const step = (positions[row] ?? 0) - (positions[row - 1] ?? 0)
        expect(step === 0 || step === 1).toBe(true)
        expect(step).toBe((path >> (row - 1)) & 1)
      }
      // 마지막 핀에서 마지막 비트로 한 칸 더 → 바닥 칸
      expect((positions[ROWS - 1] ?? 0) + ((path >> (ROWS - 1)) & 1)).toBe(bin)

      const pegs = pathPegs(path, ROWS)
      expect(pegs).toHaveLength(ROWS)
      pegs.forEach((peg, row) => {
        expect(pegRowOf(peg)).toEqual([row, positions[row]])
      })
      expect(pathDirections(path, ROWS).filter(Boolean)).toHaveLength(bin)
    }
    // 칸 분포 = C(10, k)
    expect(binCounts).toEqual([1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1])
  })

  it('모든 경로가 맨 위 핀(0번)을 지난다', () => {
    for (let path = 0; path < 1024; path += 1) expect(pathPegs(path, ROWS)[0]).toBe(0)
  })

  it('범위 밖 경로는 던진다', () => {
    expect(() => pathBin(1024, ROWS)).toThrow(RangeError)
    expect(() => pathPegs(-1, ROWS)).toThrow(RangeError)
    expect(() => pathPositions(1.5, ROWS)).toThrow(RangeError)
  })
})

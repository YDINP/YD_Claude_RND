import type { CascadeStep, CascadeTurn, GridPosition, SymbolId } from './types.js'

/**
 * 중력 방향 회전 연쇄(`cascade.turn`)의 순수 함수 모음. 정사각 판(`rows === reels`) 전용이다.
 *
 * 시계 방향(`cw`): 옛 칸 (릴 c, 행 r) → 새 칸 (릴 n−1−r, 행 c). 맨 아래 줄이 왼쪽 릴이 된다.
 * 반시계(`ccw`): 옛 칸 (릴 c, 행 r) → 새 칸 (릴 r, 행 n−1−c). 맨 위 줄이 왼쪽 릴이 된다.
 * 돌린 뒤 중력은 늘 화면 아래(행이 커지는 쪽)다. RNG를 쓰지 않는다.
 */

/** 칸 하나를 `n`×`n` 판에서 90도 돌린 좌표. */
export function rotatePosition([reel, row]: readonly [number, number], n: number, dir: CascadeTurn): GridPosition {
  return dir === 'cw' ? [n - 1 - row, reel] : [row, n - 1 - reel]
}

/** 판 전체를 90도 돌린다(빈칸 `null` 포함 가능). `grid[row][reel]`. 입력은 건드리지 않는다. */
export function rotateGrid<T>(grid: readonly (readonly T[])[], dir: CascadeTurn): T[][] {
  const n = grid.length
  const next: T[][] = Array.from({ length: n }, () => new Array<T>(n))
  for (let row = 0; row < n; row += 1) {
    const line = grid[row]
    if (line === undefined || line.length !== n) throw new RangeError('회전 연쇄는 정사각 판에서만 쓴다')
    for (let reel = 0; reel < n; reel += 1) {
      const [toReel, toRow] = rotatePosition([reel, row], n, dir)
      ;(next[toRow] as T[])[toReel] = line[reel] as T
    }
  }
  return next
}

/** 지운 칸(돌리기 전 좌표)이 돌린 뒤 화면 릴마다 몇 칸인가. 채움 칸 수와 같다. */
export function turnedHolesPerReel(removed: readonly GridPosition[], n: number, dir: CascadeTurn): number[] {
  const holes = new Array<number>(n).fill(0)
  for (const cell of removed) {
    const [reel] = rotatePosition(cell, n, dir)
    holes[reel] = (holes[reel] ?? 0) + 1
  }
  return holes
}

/**
 * 회전 연쇄 1단계를 판에 입힌다: 지운 칸 표시 → 판 회전 → 릴마다 화면 아래로 중력 → 위 빈자리를
 * `step.refill[reel]`(위→아래)로 채움 → `step.wildDrop` 칸을 와일드로 바꿈. 입력은 건드리지 않는다.
 * 엔진·API 재전송·렌더러가 같은 함수로 다음 판을 만든다. 어긋난 단계는 던진다.
 */
export function applyTurnStep(grid: readonly (readonly SymbolId[])[], step: CascadeStep): SymbolId[][] {
  const n = grid.length
  const marked: (SymbolId | null)[][] = grid.map((line) => {
    if (line.length !== n) throw new RangeError(`연쇄 ${step.index}: 회전 연쇄는 정사각 판에서만 쓴다`)
    return [...line]
  })
  for (const [reel, row] of step.removed) {
    const line = marked[row]
    if (line === undefined || reel < 0 || reel >= n) {
      throw new RangeError(`연쇄 ${step.index}: 지울 칸 [${reel}, ${row}]이 그리드 밖이다`)
    }
    line[reel] = null
  }
  const turned = step.turn === undefined ? marked : rotateGrid(marked, step.turn)
  if (step.refill.length !== n) {
    throw new RangeError(`연쇄 ${step.index}: refill 릴 수(${step.refill.length})가 reels(${n})와 다르다`)
  }
  const next: SymbolId[][] = Array.from({ length: n }, () => new Array<SymbolId>(n))
  for (let reel = 0; reel < n; reel += 1) {
    const kept: SymbolId[] = []
    for (let row = 0; row < n; row += 1) {
      const symbol = turned[row]?.[reel]
      if (symbol !== null && symbol !== undefined) kept.push(symbol)
    }
    const refill = step.refill[reel] ?? []
    if (refill.length !== n - kept.length) {
      throw new RangeError(`연쇄 ${step.index}: 릴 ${reel} refill(${refill.length})이 빈 칸 수(${n - kept.length})와 다르다`)
    }
    const column = [...refill, ...kept]
    for (let row = 0; row < n; row += 1) (next[row] as SymbolId[])[reel] = column[row] as SymbolId
  }
  for (const [reel, row] of step.wildDrop?.cells ?? []) {
    const line = next[row]
    if (line === undefined || reel < 0 || reel >= n) {
      throw new RangeError(`연쇄 ${step.index}: 와일드 칸 [${reel}, ${row}]이 그리드 밖이다`)
    }
    line[reel] = step.wildDrop?.symbol as SymbolId
  }
  return next
}

/**
 * 와일드 투하 후보 칸. 제외 심볼(스캐터·와일드)이 아닌 칸을 릴 0→끝, 릴 안 행 0→끝 순서로.
 * 엔진이 이 목록에서 `nextInt(후보 수)`로 하나씩 고르고 뺀다(RNG 계약).
 */
export function wildDropCandidates(grid: readonly (readonly SymbolId[])[], excluded: ReadonlySet<SymbolId>): GridPosition[] {
  const n = grid.length
  const reels = grid[0]?.length ?? 0
  const cells: GridPosition[] = []
  for (let reel = 0; reel < reels; reel += 1) {
    for (let row = 0; row < n; row += 1) {
      const symbol = grid[row]?.[reel]
      if (symbol !== undefined && !excluded.has(symbol)) cells.push([reel, row])
    }
  }
  return cells
}

import type { CascadeStep, CascadeTurn, GridPosition, SymbolId } from '@tgslot/slot-engine'
import {
  CASCADE_DECAY,
  CASCADE_DECAY_FROM_INDEX,
  TURN_FLOOR_RATIO,
  TURN_PHASE_MS,
  TURN_SKIP_BUDGET_MS,
  TURN_SKIP_LAP_MS,
  TURN_SKIP_MAX_MS,
  TURN_SKIP_MIN_MS,
  TURN_SKIP_MS,
  TURN_SKIP_TOTAL_MAX_MS,
  TURN_SPIN_FLOOR_RATIO,
} from './constants.js'
import type { SpinSpeed } from './timing.js'

/**
 * 회전 연쇄(`cascade.turn`, turning-toy-box)의 화면 계획. 전부 순수 함수다.
 *
 * 판 규칙의 정본은 엔진 `slot-engine/src/cascadeTurn.ts`다. 렌더러 루트는 slot-engine을 타입으로만 가져오므로
 * 같은 규칙을 여기 한 벌 더 두고, 테스트가 엔진 결과와 칸 단위로 비교한다.
 *
 * 시계 방향(`cw`): 옛 칸 (릴 c, 행 r) → 새 칸 (릴 n−1−r, 행 c). 맨 아래 줄이 왼쪽 릴이 된다.
 * 단계의 `removed`는 돌리기 전 좌표, `refill[reel]`은 돌린 뒤 화면 릴 기준(위→아래), `wildDrop.cells`는 채움이 끝난 판 좌표다.
 */

type Grid = readonly (readonly SymbolId[])[]

export function isTurnStep(step: Pick<CascadeStep, 'turn' | 'wildDrop'>): boolean {
  return step.turn !== undefined || step.wildDrop !== undefined
}

/** 칸 하나를 `n`×`n` 판에서 90도 돌린 좌표. */
export function rotateCell([reel, row]: readonly [number, number], n: number, dir: CascadeTurn): GridPosition {
  return dir === 'cw' ? [n - 1 - row, reel] : [row, n - 1 - reel]
}

/** 판 전체를 90도 돌린다(빈칸 `null` 포함 가능). 입력은 건드리지 않는다. */
export function rotateBoard<T>(grid: readonly (readonly T[])[], dir: CascadeTurn): T[][] {
  const n = grid.length
  const next: T[][] = Array.from({ length: n }, () => new Array<T>(n))
  for (let row = 0; row < n; row += 1) {
    const line = grid[row]
    if (line === undefined || line.length !== n) throw new RangeError('회전 연쇄는 정사각 판에서만 쓴다')
    for (let reel = 0; reel < n; reel += 1) {
      const [toReel, toRow] = rotateCell([reel, row], n, dir)
      ;(next[toRow] as T[])[toReel] = line[reel] as T
    }
  }
  return next
}

/** 지운 칸을 `null`로 표시한 판(돌리기 전). */
function markRemoved(grid: Grid, step: CascadeStep): (SymbolId | null)[][] {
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
  return marked
}

/** 돌린 뒤의 빈자리 판(낙하 전). 모션 축소 크로스페이드가 «돌린 뒤 빈자리 판»으로 바로 바꿀 때 쓴다. */
export function turnedHoles(grid: Grid, step: CascadeStep): (SymbolId | null)[][] {
  const marked = markRemoved(grid, step)
  return step.turn === undefined ? marked : rotateBoard(marked, step.turn)
}

/**
 * 회전 연쇄 1단계를 판에 입힌다. 엔진 `applyTurnStep`과 같은 결과여야 한다(테스트가 비교한다).
 * 지운 칸 표시 → 회전 → 릴마다 화면 아래로 중력 → 위 빈자리를 `refill`로 채움 → `wildDrop` 칸을 와일드로.
 */
export function applyTurnStepToGrid(grid: Grid, step: CascadeStep): SymbolId[][] {
  const n = grid.length
  const turned = turnedHoles(grid, step)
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
 * 돌린 뒤 판 기준의 칸 이동 하나. `source`가 있으면 돌리기 전 그 칸에 있던 장난감이고(회전을 따라 온다),
 * 없으면 창 위에서 들어오는 리필이다(`fromRow` 음수). `fromRow === toRow`면 제자리(회전 끝 «털썩»만 한다).
 */
export interface TurnMove {
  reel: number
  fromRow: number
  toRow: number
  symbol: SymbolId
  refill: boolean
  source?: GridPosition
}

/** 단계의 이동 목록(돌린 뒤 판 좌표). 남은 장난감은 아래로 모이고, 리필은 창 위에 쌓아 두었다가 떨어진다. */
export function turnMoves(grid: Grid, step: CascadeStep): TurnMove[] {
  const n = grid.length
  const dir = step.turn
  const marked = markRemoved(grid, step)
  // 돌린 뒤 칸 → 돌리기 전 칸. 회전이 없으면(와일드만 있는 단계) 그대로다.
  const sourceOf = (reel: number, row: number): GridPosition => {
    if (dir === undefined) return [reel, row]
    // cw 역변환: 새 (R, W) ← 옛 (W, n−1−R). ccw 역변환: 새 (R, W) ← 옛 (n−1−W, R).
    return dir === 'cw' ? [row, n - 1 - reel] : [n - 1 - row, reel]
  }
  const moves: TurnMove[] = []
  for (let reel = 0; reel < n; reel += 1) {
    const keptRows: number[] = []
    for (let row = 0; row < n; row += 1) {
      const [srcReel, srcRow] = sourceOf(reel, row)
      if (marked[srcRow]?.[srcReel] !== null) keptRows.push(row)
    }
    const holes = n - keptRows.length
    const refill = step.refill[reel] ?? []
    refill.forEach((symbol, j) => {
      moves.push({ reel, fromRow: j - holes, toRow: j, symbol, refill: true })
    })
    keptRows.forEach((fromRow, i) => {
      const source = sourceOf(reel, fromRow)
      const symbol = grid[source[1]]?.[source[0]] as SymbolId
      moves.push({ reel, fromRow, toRow: holes + i, symbol, refill: false, source })
    })
  }
  return moves
}

/**
 * 돌아가는 동안 상자를 줄이는 배율. 정사각을 θ만큼 돌린 외곽 사각형의 한 변은 `|cos θ|+|sin θ|`배라
 * 그 역수로 줄이면 외곽이 창을 절대 넘지 않는다(0도·90도 1, 45도 0.707).
 */
export function turnScale(theta: number): number {
  return 1 / (Math.abs(Math.cos(theta)) + Math.abs(Math.sin(theta)))
}

/** 단계 k가 끝난 뒤의 띠 상태. `turnsStart`는 이 스핀 시작 때 누적 회전 수(기본 게임 0), `every`는 한 바퀴 회전 수. */
export function lapProgress(
  turnsStart: number,
  stepIndex: number,
  every = 4,
): { turns: number; lap: number; lapDone: boolean } {
  const turns = turnsStart + stepIndex + 1
  const lap = turns % Math.max(1, every)
  return { turns, lap, lapDone: lap === 0 }
}

/** 시간표 행. 베팅 미만 스핀이면 normal 대신 `under` 열이고, 다른 행은 구간마다 더 짧은 값을 쓴다. */
export type TurnSpeedRow = keyof typeof TURN_PHASE_MS

export interface TurnPhaseRow {
  highlightMs: number
  popMs: number
  turnMs: number
  pauseMs: number
  dropMs: number
  lapMs: number
  sweepMs: number
}

export function turnPhaseRow(speed: SpinSpeed | undefined, reducedMotion: boolean, under: boolean): TurnPhaseRow {
  const base: TurnPhaseRow = { ...TURN_PHASE_MS[reducedMotion ? 'reduced' : (speed ?? 'normal')] }
  if (!under || reducedMotion) return base
  const short = TURN_PHASE_MS.under
  return {
    highlightMs: Math.min(base.highlightMs, short.highlightMs),
    popMs: Math.min(base.popMs, short.popMs),
    turnMs: Math.min(base.turnMs, short.turnMs),
    pauseMs: Math.min(base.pauseMs, short.pauseMs),
    dropMs: Math.min(base.dropMs, short.dropMs),
    lapMs: Math.min(base.lapMs, short.lapMs),
    sweepMs: Math.min(base.sweepMs, short.sweepMs),
  }
}

/** 회전 단계 하나의 구간 길이. 순서: 강조 → 빠짐 → 회전 → 멈춤 → 낙하 → (한 바퀴) 뚜껑·열쇠. */
export interface TurnStepDurations {
  highlightMs: number
  popMs: number
  turnMs: number
  pauseMs: number
  dropMs: number
  /** 한 바퀴(열쇠 투하) 단계만 0보다 크다. */
  lapMs: number
  /** 강조에서 열마다 늦게 빛나는 간격(왼쪽 열부터). */
  sweepMs: number
  /** 낙하에서 릴마다 늦게 출발하는 간격. */
  staggerMs: number
  totalMs: number
}

function withTotal(d: Omit<TurnStepDurations, 'totalMs' | 'staggerMs'>, reels: number): TurnStepDurations {
  const staggerMs = reels <= 1 ? 0 : Math.min(30, Math.floor((d.dropMs * 0.3) / (reels - 1)))
  return { ...d, staggerMs, totalMs: d.highlightMs + d.popMs + d.turnMs + d.pauseMs + d.dropMs + d.lapMs }
}

/**
 * 단계 `index`(0부터)의 길이. 4번째 단계부터 강조·빠짐·낙하는 ×0.85씩 줄고(하한 0.4배), 회전은 하한 0.6배,
 * 멈춤·한 바퀴는 줄이지 않는다. `slowDrop`이면 낙하만 그 배율로 늘린다(스캐터 2장 기대 연출).
 */
export function turnStepDurations(
  index: number,
  row: TurnPhaseRow,
  reels: number,
  options: { lap?: boolean; slowDrop?: number } = {},
): TurnStepDurations {
  const decay = index < CASCADE_DECAY_FROM_INDEX ? 1 : CASCADE_DECAY ** (index - CASCADE_DECAY_FROM_INDEX + 1)
  const scale = Math.max(TURN_FLOOR_RATIO, decay)
  const spinScale = Math.max(TURN_SPIN_FLOOR_RATIO, decay)
  const slow = options.slowDrop !== undefined && options.slowDrop > 1 ? options.slowDrop : 1
  return withTotal(
    {
      highlightMs: Math.round(row.highlightMs * scale),
      popMs: Math.round(row.popMs * scale),
      turnMs: Math.round(row.turnMs * spinScale),
      pauseMs: row.pauseMs,
      dropMs: Math.round(row.dropMs * scale * slow),
      lapMs: options.lap === true ? row.lapMs : 0,
      sweepMs: Math.round(row.sweepMs * scale),
    },
    reels,
  )
}

/**
 * STOP 뒤 남은 단계들의 길이표. 강조+빠짐+낙하 = clamp(1200/남은 수, 90, 220), 회전 = clamp(같은 몫, 60, 120),
 * 멈춤 0, 한 바퀴 150. 합이 3.0초를 넘으면 모든 구간을 같은 비율로 줄인다(남은 20단계여도 3.0초 이하).
 * 낙하는 언제나 위치 트윈이라 장난감이 제자리에서 바뀌어 보이지 않는다.
 */
export function turnSkipSchedule(laps: readonly boolean[], reels: number): TurnStepDurations[] {
  const count = Math.max(1, laps.length)
  const share = TURN_SKIP_BUDGET_MS / count
  const body = Math.max(TURN_SKIP_MIN_MS, Math.min(TURN_SKIP_MAX_MS, share))
  const spin = Math.max(TURN_SKIP_MS[0], Math.min(TURN_SKIP_MS[1], share))
  const raw = laps.reduce((sum, lap) => sum + body + spin + (lap ? TURN_SKIP_LAP_MS : 0), 0)
  const fit = raw > TURN_SKIP_TOTAL_MAX_MS ? TURN_SKIP_TOTAL_MAX_MS / raw : 1
  return laps.map((lap) => {
    const total = body * fit
    const dropMs = Math.max(1, Math.floor(total * 0.5))
    const popMs = Math.floor(total * 0.2)
    return withTotal(
      {
        highlightMs: Math.max(0, Math.floor(total - dropMs - popMs)),
        popMs,
        turnMs: Math.max(1, Math.floor(spin * fit)),
        pauseMs: 0,
        dropMs,
        lapMs: lap ? Math.floor(TURN_SKIP_LAP_MS * fit) : 0,
        sweepMs: 0,
      },
      reels,
    )
  })
}

/** 뚜껑 열림 시각표(한 바퀴 구간 시작 기준 ms). 열림·빛은 0.4초 안에 끝난다. */
export interface LidOpenTimes {
  /** 걸쇠가 풀리며 두 짝이 두꺼워지는(들리는) 끝. 모션 축소면 0. */
  liftMs: number
  /** 두 짝이 좌우로 밀려 창 밖으로 나가 다 열린 시각(모션 축소: 흐려짐 끝). 빛도 이때 가장 밝다. */
  openMs: number
  /** 열쇠가 떨어지기 시작하는 시각 — 두 짝이 벌어지는 틈으로 들어온다. */
  keysAtMs: number
  /** 빛이 다 사라지는 시각. */
  lightOutMs: number
  /** 다시 닫히기 시작하는 시각과 길이. 닫힘 끝 = 한 바퀴 구간 끝. */
  closeAtMs: number
  closeMs: number
}

/** 뚜껑이 다 열리기까지의 상한. 구간이 길어도 열림은 짧고 분명하게. */
const LID_OPEN_MAX_MS = 220
/** 빛이 사라지는 상한(열림 연출 전체 0.4초 안). */
const LID_LIGHT_MAX_MS = 400

/**
 * 한 바퀴 뚜껑 열림의 순수 시각표. 구간 길이(`lapMs`)는 계획이 이미 정했다(normal 500 · quick 380 · turbo 240 ·
 * 모션 축소 120 · STOP 150) — 그 안에서 «걸쇠 풀림(들림) → 두 짝이 좌우로 열림 + 빛 → 열쇠 → 닫힘» 순서를 나눈다.
 */
export function lidOpenTimes(lapMs: number, reducedMotion: boolean): LidOpenTimes {
  const lap = Math.max(0, lapMs)
  const openMs = Math.min(LID_OPEN_MAX_MS, lap * 0.4)
  const closeAtMs = lap * 0.75
  return {
    liftMs: reducedMotion ? 0 : openMs * 0.35,
    openMs,
    keysAtMs: reducedMotion ? 0 : openMs * 0.6,
    lightOutMs: Math.min(LID_LIGHT_MAX_MS, closeAtMs),
    closeAtMs,
    closeMs: lap - closeAtMs,
  }
}

/** 판에 스캐터가 몇 장인가. */
export function countSymbol(grid: Grid, symbol: SymbolId | undefined): number {
  if (symbol === undefined) return 0
  let count = 0
  for (const line of grid) for (const cell of line) if (cell === symbol) count += 1
  return count
}

/** 단계 하나의 화면 계획(연쇄 계획 단계에 덧붙는 회전 몫). */
export interface TurnPlanInfo {
  /** 이 단계 회전 방향. 와일드만 있는 단계면 undefined. */
  dir: CascadeTurn | undefined
  /** 돌린 뒤 빈자리 판. */
  holes: (SymbolId | null)[][]
  moves: TurnMove[]
  /** 이 단계가 끝난 뒤 누적 회전 수 · 한 바퀴 칸(0~3) · 방금 4칸이 찼는가. */
  turns: number
  lap: number
  lapDone: boolean
  /** 열쇠 투하(채움이 끝난 판 좌표). */
  wildDrop: { symbol: SymbolId; cells: GridPosition[] } | null
  /** 이 단계 회전이 한 바퀴를 채워 열쇠가 실제로 떨어진다 → 이 단계 강조에 뚜껑이 덜컹거린다(덜컹거림은 언제나 열쇠로 끝난다). */
  lidRattle: boolean
  /** 앞 단계 끝 판에 스캐터 정확히 2장 → 이 단계 낙하가 느리다(세 번째가 온다는 보장은 없다). */
  scatterTease: boolean
  /** 이 단계가 끝난 판의 스캐터 수. */
  stars: number
  /** 스캐터 심볼(맥동할 칸을 고른다). */
  scatter: SymbolId | undefined
  /** 맞은 칸이 빛나기 시작하는 열 순서(왼쪽부터). 칸마다 [reel, row]와 그 열 순번. */
  sweep: { reel: number; row: number; order: number }[]
}

/** 맞은 칸을 왼쪽 열부터 차례로 빛낼 순서. 같은 열은 함께 빛난다. */
export function sweepOrder(removed: readonly GridPosition[]): { reel: number; row: number; order: number }[] {
  const reels = [...new Set(removed.map(([reel]) => reel))].sort((a, b) => a - b)
  return removed
    .map(([reel, row]) => ({ reel, row, order: reels.indexOf(reel) }))
    .sort((a, b) => a.order - b.order || a.row - b.row)
}

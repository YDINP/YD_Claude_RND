import type { GridPosition, SymbolId } from '@tgslot/slot-engine'
import type { SpinSpeed } from './timing.js'

/**
 * 카드 공개 모드의 **순수 계획**. 릴을 돌리지 않고 칸이 «엎기 물결 → 한 장씩 뒤집기»로 공개된다.
 *
 * 렌더러는 카드 규칙을 모른다. 무엇을 어떤 순서로 보이고 어디서 멈칫할지는 허브가 `RevealInput`으로 정하고,
 * 여기서는 그 입력을 **시각표**(칸별 시작·길이, 표식 시각, 기대 구간)로 바꿀 뿐이다. 결과(카드)는 이미 서버가 정했다 —
 * 계획은 표시 순서·속도만 바꾼다.
 *
 * 시간표(normal, 칸 25·한 줄 5): 엎기 180ms → 1~4행 간격 40ms·행 쉼 40ms·뒤집기 130ms → 5행 간격 95ms.
 * 연출 없는 딜 = 180 + 960 + 510 = **1,650ms**(5릴 normal과 같다). quick ≈ 960ms, turbo ≈ 490ms(행 단위), 모션 축소 ≈ 420ms(행 단위 크로스페이드).
 * STOP(`compressReveal`)은 남은 카드를 행 물결(간격 40ms)로 한 번에 뒤집는다 — 남은 연출 ≤ 350ms.
 */

/** 허브가 정한 사건 표식(줄 완성 등). `afterIndex`번째(공개 순번) 카드가 다 뒤집힌 순간에 `dealMark`로 나간다. */
export interface RevealMark {
  afterIndex: number
  key: string
  positions?: readonly GridPosition[]
}

/** 뒤집기 직전에 빛낼 칸(이미 공개된 칸). */
export interface RevealTease {
  index: number
  positions: readonly GridPosition[]
}

/** 허브 → 렌더러. 공개할 판과 순서·예고·표식. */
export interface RevealInput {
  /** 응답 판 `grid[row][reel]`. 끝나면 화면이 이 판과 같다. */
  grid: readonly (readonly SymbolId[])[]
  /** 칸 번호(`row × reels + reel`) 공개 순서. 기본 0..칸 수−1(왼쪽 위부터 행 단위). */
  order?: readonly number[]
  marks?: readonly RevealMark[]
  /** 앞면과 함께 드러날 덧그림(금테). */
  overlays?: readonly { position: GridPosition; kind: 'gold' }[]
  /** 이 순번 카드가 공개된 뒤부터 남은 뒤집기를 느리게(덧그림 감속 시작). */
  slowFrom?: number
  /** 감속을 끝내는 순번(그 카드가 트리거를 채운다 → `hit`). 없으면 끝까지 감속하고 `miss`. */
  slowUntil?: number
  tease?: readonly RevealTease[]
  /** 마지막 순번을 천천히 열기로. */
  squeeze?: boolean
  /** 천천히 열기 동안 빛낼 칸(이미 공개된 칸). */
  squeezePositions?: readonly GridPosition[]
  /** 이 순번부터 «마지막 행» 간격(느린 결승 구간)을 쓴다. 기본 칸 수 − 한 줄 칸 수. */
  lastRowFrom?: number
}

export type RevealPace = SpinSpeed | 'reduced'
export type RevealRowMode = 'none' | 'flip' | 'fade'

export interface RevealTiming {
  /** 엎기 물결: 칸당 지연과 한 장 엎는 시간. */
  coverStaggerMs: number
  coverFlipMs: number
  /** 1~4행 뒤집기 간격·행 쉼·5행 간격. */
  intervalMs: number
  rowRestMs: number
  lastIntervalMs: number
  flipMs: number
  /** 줄 예고 빛남. 0이면 예고 없음. */
  teaseMs: number
  /** 천천히 열기 전체 길이. 0이면 없음. */
  squeezeMs: number
  /** 덧그림 감속이 더할 수 있는 시간 상한. 0이면 감속 없음. */
  scatterCapMs: number
  /** 감속 + 천천히 열기 합 상한. */
  comboCapMs: number
  /** 감속이 빗나가 조용히 꺼지기까지. */
  scatterMissMs: number
  /** 행 단위 공개(turbo·모션 축소). */
  rowMode: RevealRowMode
  rowIntervalMs: number
}

export const REVEAL_TIMINGS: Readonly<Record<RevealPace, RevealTiming>> = {
  normal: {
    coverStaggerMs: 6,
    coverFlipMs: 36,
    intervalMs: 40,
    rowRestMs: 40,
    lastIntervalMs: 95,
    flipMs: 130,
    teaseMs: 180,
    squeezeMs: 800,
    scatterCapMs: 1600,
    comboCapMs: 2400,
    scatterMissMs: 260,
    rowMode: 'none',
    rowIntervalMs: 0,
  },
  quick: {
    coverStaggerMs: 3,
    coverFlipMs: 28,
    intervalMs: 25,
    rowRestMs: 20,
    lastIntervalMs: 52,
    flipMs: 72,
    teaseMs: 100,
    squeezeMs: 450,
    scatterCapMs: 880,
    comboCapMs: 1320,
    scatterMissMs: 160,
    rowMode: 'none',
    rowIntervalMs: 0,
  },
  turbo: {
    coverStaggerMs: 2,
    coverFlipMs: 32,
    intervalMs: 0,
    rowRestMs: 0,
    lastIntervalMs: 0,
    flipMs: 130,
    teaseMs: 0,
    squeezeMs: 0,
    scatterCapMs: 0,
    comboCapMs: 0,
    scatterMissMs: 0,
    rowMode: 'flip',
    rowIntervalMs: 70,
  },
  reduced: {
    coverStaggerMs: 0,
    coverFlipMs: 0,
    intervalMs: 0,
    rowRestMs: 0,
    lastIntervalMs: 0,
    flipMs: 60,
    teaseMs: 0,
    squeezeMs: 0,
    scatterCapMs: 0,
    comboCapMs: 0,
    scatterMissMs: 0,
    rowMode: 'fade',
    rowIntervalMs: 90,
  },
}

/** STOP 압축: 남은 행 간격과 한 장 길이 상한. */
export const REVEAL_STOP_ROW_MS = 40
export const REVEAL_STOP_FLIP_MS = 90
/** 천천히 열기 안의 박자(전체 길이 대비): 큰 무늬까지 걷힘 → 정적 → 숫자까지. */
export const SQUEEZE_SUIT_AT = 0.525
export const SQUEEZE_HOLD_UNTIL = 0.7125
/** 큰 무늬가 드러나는 걷힘 높이(카드 높이 대비, 아래에서 위로). */
export const SQUEEZE_SUIT_LIFT = 0.62

export interface RevealPlanInput {
  cells: number
  /** 한 줄 칸 수(행 단위 계산용). */
  cols: number
  order?: readonly number[]
  marks?: readonly Pick<RevealMark, 'afterIndex' | 'key'>[]
  slowFrom?: number
  slowUntil?: number
  /** 예고가 붙는 순번. */
  tease?: readonly number[]
  squeeze?: boolean
  lastRowFrom?: number
  speed: SpinSpeed
  reducedMotion: boolean
}

export interface RevealFlipPlan {
  /** 공개 순번. */
  index: number
  cell: number
  /** 공개 순서 기준 행(순번 ÷ 한 줄 칸 수). STOP 압축이 행 물결로 묶는 단위다. */
  row: number
  startMs: number
  flipMs: number
  /** 뒤집기 직전 예고 빛남 길이(`startMs - teaseMs`부터). */
  teaseMs: number
  squeeze: boolean
  /** 크로스페이드(모션 축소)로 바뀌는가. */
  fade: boolean
}

export interface RevealPlan {
  /** 엎기 물결. 공개 순번 i의 카드가 `i × staggerMs`에 엎이기 시작해 `flipMs` 걸린다. */
  cover: { staggerMs: number; flipMs: number; endMs: number }
  flips: RevealFlipPlan[]
  marks: { key: string; afterIndex: number; atMs: number }[]
  /** 덧그림 감속 구간. `outcome`이 null이면 STOP으로 끊겼다. */
  scatter: { startMs: number; endMs: number; outcome: 'hit' | 'miss' | null; fromIndex: number } | null
  totalMs: number
}

export function revealPace(speed: SpinSpeed, reducedMotion: boolean): RevealPace {
  return reducedMotion ? 'reduced' : speed
}

function clampIndex(value: number, length: number): number {
  return Math.max(0, Math.min(length - 1, Math.floor(value)))
}

function finishPlan(
  cover: RevealPlan['cover'],
  flips: RevealFlipPlan[],
  marks: readonly Pick<RevealMark, 'afterIndex' | 'key'>[],
  scatter: RevealPlan['scatter'],
): RevealPlan {
  const ends = flips.map((flip) => flip.startMs + flip.flipMs)
  const planMarks = marks
    .map((mark) => {
      const index = clampIndex(mark.afterIndex, flips.length)
      return { key: mark.key, afterIndex: index, atMs: ends[index] ?? cover.endMs }
    })
    .sort((a, b) => a.atMs - b.atMs || a.afterIndex - b.afterIndex)
  const totalMs = Math.max(cover.endMs, ...ends, ...planMarks.map((mark) => mark.atMs), scatter?.endMs ?? 0)
  return { cover, flips, marks: planMarks, scatter, totalMs }
}

/** 공개 순서. 주지 않았거나 칸 수와 다르면 0..cells−1. */
export function revealOrder(cells: number, order: readonly number[] | undefined): number[] {
  if (order === undefined || order.length !== cells) return Array.from({ length: cells }, (_, index) => index)
  return [...order]
}

export function buildRevealPlan(input: RevealPlanInput): RevealPlan {
  const timing = REVEAL_TIMINGS[revealPace(input.speed, input.reducedMotion)]
  const order = revealOrder(input.cells, input.order)
  const count = order.length
  const cols = Math.max(1, input.cols)
  const cover = {
    staggerMs: timing.coverStaggerMs,
    flipMs: timing.coverFlipMs,
    endMs: count === 0 ? 0 : (count - 1) * timing.coverStaggerMs + timing.coverFlipMs,
  }
  const marks = input.marks ?? []
  if (count === 0) return finishPlan(cover, [], [], null)

  if (timing.rowMode !== 'none') {
    const flips = order.map((cell, index) => {
      const row = Math.floor(index / cols)
      return {
        index,
        cell,
        row,
        startMs: cover.endMs + row * timing.rowIntervalMs,
        flipMs: timing.flipMs,
        teaseMs: 0,
        squeeze: false,
        fade: timing.rowMode === 'fade',
      }
    })
    return finishPlan(cover, flips, marks, null)
  }

  const lastRowFrom = clampIndex(input.lastRowFrom ?? count - cols, count)
  const squeezeIndex = input.squeeze === true && timing.squeezeMs > 0 ? count - 1 : null
  const teaseSet = new Set((input.tease ?? []).filter((index) => index !== squeezeIndex && index >= 0 && index < count))
  const slowFrom = input.slowFrom
  const scatterOn = timing.scatterCapMs > 0 && slowFrom !== undefined && slowFrom >= 0 && slowFrom < count - 1
  const slowUntil = scatterOn && input.slowUntil !== undefined && input.slowUntil > (slowFrom ?? 0) ? clampIndex(input.slowUntil, count) : null

  // 1) 기본 간격(이전 카드 시작 → 이번 카드 시작).
  const gaps = order.map((_, index) => {
    if (index === 0) return 0
    if (index < lastRowFrom) return timing.intervalMs + (index % cols === 0 ? timing.rowRestMs : 0)
    if (index === lastRowFrom) return timing.intervalMs + timing.rowRestMs
    return timing.lastIntervalMs
  })
  // 2) 덧그림 감속: 감속 구간 간격을 두 배로 — 더한 몫이 상한을 넘으면 비율로 줄인다.
  if (scatterOn && slowFrom !== undefined) {
    const until = slowUntil ?? count - 1
    let extra = 0
    for (let index = slowFrom + 1; index <= until; index += 1) extra += gaps[index] ?? 0
    const cap = Math.max(0, Math.min(timing.scatterCapMs, timing.comboCapMs - (squeezeIndex === null ? 0 : timing.squeezeMs)))
    const factor = extra > cap ? (extra > 0 ? cap / extra : 0) : 1
    for (let index = slowFrom + 1; index <= until; index += 1) gaps[index] = (gaps[index] ?? 0) * (1 + factor)
  }
  // 3) 시각표. 예고는 그 카드 뒤집기 앞에 끼어든다.
  const flips: RevealFlipPlan[] = []
  let start = cover.endMs
  order.forEach((cell, index) => {
    const teaseMs = teaseSet.has(index) ? timing.teaseMs : 0
    start += (gaps[index] ?? 0) + teaseMs
    const squeeze = index === squeezeIndex
    flips.push({
      index,
      cell,
      row: Math.floor(index / cols),
      startMs: Math.round(start),
      flipMs: squeeze ? timing.squeezeMs : timing.flipMs,
      teaseMs,
      squeeze,
      fade: false,
    })
  })

  let scatter: RevealPlan['scatter'] = null
  if (scatterOn && slowFrom !== undefined) {
    const from = flips[slowFrom]
    const last = flips[flips.length - 1]
    if (from !== undefined && last !== undefined) {
      const startMs = from.startMs + Math.round(from.flipMs / 2)
      if (slowUntil !== null) {
        const hit = flips[slowUntil]
        scatter = { startMs, endMs: hit === undefined ? startMs : hit.startMs + Math.round(hit.flipMs / 2), outcome: 'hit', fromIndex: slowFrom }
      } else {
        scatter = { startMs, endMs: last.startMs + last.flipMs + timing.scatterMissMs, outcome: 'miss', fromIndex: slowFrom }
      }
    }
  }
  return finishPlan(cover, flips, marks, scatter)
}

/**
 * STOP: `nowMs` 이후에 시작할 카드를 행 물결(간격 40ms, 한 장 ≤ 90ms)로 당긴다. 예고·천천히 열기·감속은 끊는다.
 * 이미 시작한 뒤집기는 그대로 끝나고, 열던 천천히 열기는 그 자리에서 끝난다. 표식은 같은 순서로 다시 맞춘다.
 */
export function compressReveal(plan: RevealPlan, nowMs: number): RevealPlan {
  const now = Math.max(0, nowMs)
  const cover = now < plan.cover.endMs ? { staggerMs: 0, flipMs: 0, endMs: now } : plan.cover
  const pendingRows = [...new Set(plan.flips.filter((flip) => flip.startMs > now).map((flip) => flip.row))].sort((a, b) => a - b)
  const rowSlot = new Map(pendingRows.map((row, slot) => [row, slot]))
  const flips = plan.flips.map((flip) => {
    if (flip.startMs > now) {
      const slot = rowSlot.get(flip.row) ?? 0
      return {
        ...flip,
        startMs: now + slot * REVEAL_STOP_ROW_MS,
        flipMs: Math.min(flip.flipMs, REVEAL_STOP_FLIP_MS),
        teaseMs: 0,
        squeeze: false,
      }
    }
    if (flip.squeeze && flip.startMs + flip.flipMs > now) {
      return { ...flip, flipMs: Math.max(1, now - flip.startMs), squeeze: false }
    }
    return flip
  })
  const scatter =
    plan.scatter !== null && plan.scatter.endMs > now
      ? { ...plan.scatter, endMs: Math.max(plan.scatter.startMs, now), outcome: null }
      : plan.scatter
  return finishPlan(cover, flips, plan.marks, scatter)
}

/** 천천히 열기 진행률(0..1) → 걷힌 높이(카드 높이 대비, 아래에서 위로). 무늬까지 → 정적 → 숫자까지. */
export function squeezeLift(progress: number): number {
  const p = Math.max(0, Math.min(1, progress))
  if (p <= SQUEEZE_SUIT_AT) {
    const k = p / SQUEEZE_SUIT_AT
    return SQUEEZE_SUIT_LIFT * (1 - (1 - k) * (1 - k))
  }
  if (p <= SQUEEZE_HOLD_UNTIL) return SQUEEZE_SUIT_LIFT
  const k = (p - SQUEEZE_HOLD_UNTIL) / (1 - SQUEEZE_HOLD_UNTIL)
  return SQUEEZE_SUIT_LIFT + (1 - SQUEEZE_SUIT_LIFT) * k * k
}

/**
 * 뒤집기 한 장의 모양(진행률 0..1). 앞 절반은 옛 그림이 좁아지고(가로 배율 1 → 0), 뒤 절반은 새 그림이 넓어진다.
 * 가운데에서 살짝 들린다(세로 배율 +6%). `showNew`가 바뀌는 순간에 텍스처를 갈아 끼운다.
 */
export function flipPose(progress: number): { scaleX: number; scaleY: number; showNew: boolean } {
  const p = Math.max(0, Math.min(1, progress))
  const showNew = p >= 0.5
  const scaleX = showNew ? (p - 0.5) * 2 : 1 - p * 2
  const scaleY = 1 + 0.06 * Math.sin(Math.PI * p)
  return { scaleX: Math.max(0, scaleX), scaleY, showNew }
}

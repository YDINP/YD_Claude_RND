/**
 * 돌아가는 장난감 상자(turning-toy-box) 띠·라운드 표시용 순수 계산. 값은 전부 서버 응답에서 온다.
 *
 * - 회전 수 `turns`(그 스핀, 프리스핀은 라운드 누적) → 다음 당첨 배수 = ladder[min(turns, 끝)], 한 바퀴 칸 = turns mod 4.
 * - 이 스핀 시작 때 회전 수 t₀는 응답만으로 되짚는다: 유료 판 0, 프리스핀은 (응답 뒤 누적 − 이 스핀 단계 수).
 */
import type { SpinResponse } from '@tgslot/shared'

export interface ToyBandState {
  /** 다음 당첨에 곱해질 배수. */
  multiplier: number
  /** 한 바퀴 칸(0~4). 4는 «방금 네 칸이 찼다»(열쇠가 떨어지는 순간)다. */
  lapFilled: number
  /** 배수가 사다리 끝(×10)에 닿았다. */
  atMax: boolean
}

/** 누적 회전 수 → 띠 상태. `justLapped`면 0 대신 꽉 찬 칸(`every`)을 보인다(열쇠가 떨어지는 동안). */
export function turnBandState(turns: number, ladder: readonly number[], justLapped = false, every = 4): ToyBandState {
  const safe = Math.max(0, Math.floor(turns))
  const last = Math.max(0, ladder.length - 1)
  const size = Math.max(1, every)
  const lap = safe % size
  return {
    multiplier: ladder[Math.min(safe, last)] ?? 1,
    lapFilled: lap === 0 && justLapped && safe > 0 ? size : lap,
    atMax: ladder.length > 0 && safe >= last,
  }
}

/** 판의 스캐터 수. */
export function starsOnBoard(grid: readonly (readonly string[])[] | undefined, scatter: string | undefined): number {
  if (grid === undefined || scatter === undefined) return 0
  let count = 0
  for (const line of grid) for (const cell of line) if (cell === scatter) count += 1
  return count
}

/**
 * 프리스핀 복원 대기 판에서 뺄 심볼: 기본 스트립에는 있는데 프리스핀 스트립(`turnBox.freeStrips`)에는 없는 것(분홍 하트).
 * 새로고침으로 라운드 중에 들어오면 첫 판을 기본 스트립으로 그리므로, 프리스핀 상자에 없는 장난감이 보이지 않게 한다.
 */
export function freeOnlyAvoid(
  math: { strips: readonly (readonly string[])[]; turnBox?: { freeStrips: readonly (readonly string[])[] } | undefined },
  inFreeSpins: boolean,
): string[] {
  if (!inFreeSpins || math.turnBox === undefined) return []
  const free = new Set(math.turnBox.freeStrips.flat())
  return [...new Set(math.strips.flat())].filter((symbol) => !free.has(symbol))
}

/** 착지한 열(0..`throughReel`)의 스캐터 수. 릴이 하나씩 멈출 때 띠 스캐터 칸을 실제 판대로 채운다. */
export function starsLanded(
  grid: readonly (readonly string[])[] | undefined,
  scatter: string | undefined,
  throughReel: number,
): number {
  if (grid === undefined || scatter === undefined) return 0
  let count = 0
  for (const line of grid) {
    for (let reel = 0; reel <= throughReel && reel < line.length; reel += 1) if (line[reel] === scatter) count += 1
  }
  return count
}

/** 이 스핀 시작 때 라운드 누적 회전 수. 유료 판(진입 판 포함)은 0이다. */
export function turnsBeforeSpin(
  result: Pick<SpinResponse, 'isFreeSpin' | 'cascades' | 'freeSpins' | 'freeSpinsSummary'>,
): number {
  if (!result.isFreeSpin) return 0
  const after = result.freeSpins?.carry?.turnBox?.turns ?? result.freeSpinsSummary?.turnBox?.turns
  if (after === undefined) return 0
  return Math.max(0, after - (result.cascades?.length ?? 0))
}

/** 렌더러 `spinTo`의 `turnBox` 옵션: 프리스핀 스트립 · 시작 회전 수 · 베팅 미만이면 짧은 시간표. */
export function toyBoxSpinOptions(
  result: Pick<SpinResponse, 'isFreeSpin' | 'cascades' | 'freeSpins' | 'freeSpinsSummary' | 'totalWin' | 'totalBet'>,
): { freeSpin: boolean; turnsStart: number; under: boolean } {
  return {
    freeSpin: result.isFreeSpin,
    turnsStart: turnsBeforeSpin(result),
    under: result.totalWin > 0 && result.totalWin < result.totalBet,
  }
}

/** 단계 하나의 대표 당첨(가장 큰 지급). WinStrip 한 줄 «[로봇] ×4 · 6길 · ×3 · 120». */
export function bestStepWin(
  step: { wins: readonly { symbol: string; count: number; ways?: number | undefined; win: number }[] } | undefined,
): { symbol: string; count: number; ways: number; win: number } | null {
  if (step === undefined || step.wins.length === 0) return null
  let best = step.wins[0]
  for (const win of step.wins) if (best === undefined || win.win > best.win) best = win
  if (best === undefined) return null
  return { symbol: best.symbol, count: best.count, ways: best.ways ?? 1, win: best.win }
}

/** 라운드 결과 «베팅의 ×N». 100배 이상은 소수 없이, 그 아래는 소수 첫째 자리까지. */
export function betMultipleText(totalWin: number, totalBet: number): string {
  if (!(totalBet > 0) || !(totalWin > 0)) return '0'
  const value = totalWin / totalBet
  return value >= 100 ? String(Math.round(value)) : String(Math.round(value * 10) / 10)
}

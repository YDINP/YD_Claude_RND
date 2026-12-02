import type { GridPosition, SymbolId } from './types.js'

/**
 * 카드 판(cardDeal, poker-tea-house) 공용 카드 표기.
 *
 * 카드 id는 «숫자 글자 + 무늬 글자»다: 숫자 `2`…`9`·`T`(10)·`J`·`Q`·`K`·`A`, 무늬 `S`(♠)·`H`(♥)·`D`(♦)·`C`(♣).
 * 엔진 안에서는 빠른 판정을 위해 정수 코드로 바꿔 쓴다: `code = (숫자 − 2) × 4 + 무늬`(0..51), 조커 = 52.
 * 숫자는 2..14(A = 14), 무늬는 0..3(♠ ♥ ♦ ♣ 순).
 */

export const JOKER: SymbolId = 'JOKER'
export const CARD_BACK: SymbolId = 'BACK'
export const JOKER_CODE = 52

export const RANK_CHARS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const
export const SUIT_CHARS = ['S', 'H', 'D', 'C'] as const

export const ACE = 14
/** 카드 판 한 변의 칸 수. 판은 5×5 고정이다(스키마가 강제). */
export const CARD_BOARD_SIZE = 5
export const CARD_CELLS = CARD_BOARD_SIZE * CARD_BOARD_SIZE

export function rankOf(code: number): number {
  return (code >> 2) + 2
}

export function suitOf(code: number): number {
  return code & 3
}

export function cardCode(rank: number, suit: number): number {
  return (rank - 2) * 4 + suit
}

/** 코드 → 카드 id. */
export function cardId(code: number): SymbolId {
  if (code === JOKER_CODE) return JOKER
  return `${RANK_CHARS[rankOf(code) - 2]}${SUIT_CHARS[suitOf(code)]}`
}

const ID_TO_CODE = new Map<SymbolId, number>()
for (let code = 0; code <= JOKER_CODE; code += 1) ID_TO_CODE.set(cardId(code), code)

/** 카드 id → 코드. 카드가 아니면(`BACK` 포함) undefined. */
export function cardCodeOf(id: SymbolId): number | undefined {
  return ID_TO_CODE.get(id)
}

/** 표준 순서 53장 id: 숫자 오름차순(2…A), 숫자 안에서 ♠ ♥ ♦ ♣, 맨 끝 조커. **이 순서가 셔플 계약이다.** */
export function standardDeckIds(): SymbolId[] {
  const ids: SymbolId[] = []
  for (let code = 0; code <= JOKER_CODE; code += 1) ids.push(cardId(code))
  return ids
}

const stageDeckCache = new Map<number, readonly number[]>()

/**
 * 최저 숫자가 `lowRank`인 덱의 코드 목록(표준 순서 유지, 조커 포함). `lowRank` 2 = 표준 53장.
 * 캐시된 배열이라 고치면 안 된다(셔플은 복사본에 한다).
 */
export function stageDeckCodes(lowRank: number): readonly number[] {
  const cached = stageDeckCache.get(lowRank)
  if (cached !== undefined) return cached
  const codes: number[] = []
  for (let code = 0; code < JOKER_CODE; code += 1) if (rankOf(code) >= lowRank) codes.push(code)
  codes.push(JOKER_CODE)
  stageDeckCache.set(lowRank, codes)
  return codes
}

/**
 * 줄 12개. 칸 번호 `cell = row × 5 + reel`.
 * 0~4 가로(행), 5~9 세로(열), 10 대각 ↘(칸 0·6·12·18·24), 11 대각 ↙(칸 4·8·12·16·20).
 * 각 줄의 칸은 «줄 순서»(가로는 왼→오, 세로는 위→아래, 대각은 위→아래)다.
 */
export const CARD_LINES: readonly (readonly number[])[] = (() => {
  const n = CARD_BOARD_SIZE
  const lines: number[][] = []
  for (let row = 0; row < n; row += 1) lines.push(Array.from({ length: n }, (_, reel) => row * n + reel))
  for (let reel = 0; reel < n; reel += 1) lines.push(Array.from({ length: n }, (_, row) => row * n + reel))
  lines.push(Array.from({ length: n }, (_, i) => i * n + i))
  lines.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)))
  return lines
})()

export const CARD_LINE_COUNT = CARD_LINES.length

/** 칸 0 → 24 순서로 공개할 때 줄 `line`이 완성되는 칸 번호(줄 칸 중 가장 큰 번호). */
export function lineCompletesAt(line: number): number {
  const cells = CARD_LINES[line]
  if (cells === undefined) throw new RangeError(`줄 ${line}이 없다`)
  return Math.max(...cells)
}

/** 칸 번호 → `[reel, row]`. */
export function cellPosition(cell: number): GridPosition {
  return [cell % CARD_BOARD_SIZE, Math.floor(cell / CARD_BOARD_SIZE)]
}

/** 칸 번호가 속한 줄 번호 목록(오름차순). */
export function linesThroughCell(cell: number): number[] {
  const lines: number[] = []
  CARD_LINES.forEach((cells, line) => {
    if (cells.includes(cell)) lines.push(line)
  })
  return lines
}

/** 판 `grid[row][reel]`(카드 id) → 칸 번호 순 코드. 카드가 아닌 칸이 있으면 던진다. */
export function gridToCodes(grid: readonly (readonly SymbolId[])[]): number[] {
  const codes: number[] = []
  for (let cell = 0; cell < CARD_CELLS; cell += 1) {
    const [reel, row] = cellPosition(cell)
    const id = grid[row]?.[reel]
    const code = id === undefined ? undefined : cardCodeOf(id)
    if (code === undefined) throw new RangeError(`칸 ${cell}(${String(id)})은 카드가 아니다`)
    codes.push(code)
  }
  return codes
}

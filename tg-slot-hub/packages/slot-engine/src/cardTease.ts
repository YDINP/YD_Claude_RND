import type { CardDealConfig } from './cardDealSchema.js'
import { CARD_CELLS, CARD_LINES, cellPosition, gridToCodes, lineCompletesAt, stageDeckCodes } from './cards.js'
import { handStrength, rankHandCodes } from './pokerHand.js'
import type { GridPosition, SymbolId } from './types.js'

/**
 * 카드 판 기대 연출 판단(세로줄 예고·마지막 카드 쪼기). **표시 전용**이고 지급과 무관하다.
 *
 * 칸 `index`를 뒤집기 직전, 이미 공개된 칸(0..index−1)만 본다. 안 보인 카드 = 단계 덱 − 공개된 카드.
 * 그 칸이 완성하는 줄들(나머지 4칸은 이미 공개)에 대해 «그 칸에 놓이면 줄이 `minRank` 이상이 되는 안 보인 카드 수»
 * (줄들의 합집합 = outs)가 `max(minOuts, ⌈minChance × 안 보인 장수⌉)` 이상이면 연출한다. 다음 카드는 안 보인 카드 중
 * 균등이므로 outs / 안 보인 장수가 플레이어가 보는 정직한 확률이다. 실제 그 칸 카드 값은 보지 않는다(꾸며낸 니어미스 없음).
 */

export interface CardHint {
  /** 뒤집기 직전의 칸 번호(행 우선 0..24). */
  index: number
  /** 이 칸이 완성하는 줄 중 연출 대상 줄(줄 번호 오름차순, outs가 1장 이상인 줄만). */
  lines: number[]
  /** 빛낼 칸(대상 줄의 이미 공개된 칸 합집합) [reel, row]. 칸 번호 순. */
  positions: GridPosition[]
  /** 대상 줄을 `minRank` 이상으로 만드는 안 보인 카드 수(줄들의 합집합). */
  outs: number
  /** 안 보인 카드 장수(단계 덱 − 공개된 카드). */
  unseen: number
}

export interface RevealHints {
  /** 마지막 줄(칸 20..23) 세로줄 예고. 공개 순서대로. */
  tease: CardHint[]
  /** 마지막 칸(24)을 천천히 여는가. */
  squeeze: boolean
  /** 쪼기일 때 그 판단 근거(`squeeze`가 false면 null). */
  squeezeHint: CardHint | null
}

/** 칸 `index`의 기대 연출 판단. 문턱 미달이면 null. `codes`는 칸 번호 순 카드 코드(0..index−1만 읽는다). */
export function hintAt(
  codes: readonly number[],
  index: number,
  lowRank: number,
  tease: CardDealConfig['tease'],
): CardHint | null {
  const lines: number[] = []
  CARD_LINES.forEach((_, line) => {
    if (lineCompletesAt(line) === index) lines.push(line)
  })
  if (lines.length === 0) return null

  const revealed = new Set<number>()
  for (let cell = 0; cell < index; cell += 1) revealed.add(codes[cell] ?? -1)
  const unseen = stageDeckCodes(lowRank).filter((code) => !revealed.has(code))
  const minStrength = handStrength(tease.minRank)

  const outs = new Set<number>()
  const hitLines: number[] = []
  for (const line of lines) {
    const cells = CARD_LINES[line] ?? []
    const slot = cells.indexOf(index)
    const hand = cells.map((cell) => codes[cell] ?? 0)
    let lineOuts = 0
    for (const card of unseen) {
      hand[slot] = card
      const [a = 0, b = 0, c = 0, d = 0, e = 0] = hand
      if (handStrength(rankHandCodes(a, b, c, d, e, lowRank)) >= minStrength) {
        outs.add(card)
        lineOuts += 1
      }
    }
    if (lineOuts > 0) hitLines.push(line)
  }
  const need = Math.max(tease.minOuts, Math.ceil(tease.minChance * unseen.length))
  if (outs.size < need) return null

  const glow = new Set<number>()
  for (const line of hitLines) for (const cell of CARD_LINES[line] ?? []) if (cell !== index) glow.add(cell)
  return {
    index,
    lines: hitLines,
    positions: [...glow].sort((a, b) => a - b).map(cellPosition),
    outs: outs.size,
    unseen: unseen.length,
  }
}

/**
 * 공개된 판으로 계산한 기대 연출 전부. 허브(연출 계획)와 API 디버그 프리셋(`dealSqueeze`)이 쓴다.
 * `grid`는 응답의 `grid[row][reel]`, `lowRank`는 응답 `cardDeal.lowRank`.
 */
export function revealHints(
  grid: readonly (readonly SymbolId[])[],
  ctx: { lowRank: number },
  tease: CardDealConfig['tease'],
): RevealHints {
  const codes = gridToCodes(grid)
  const hints: CardHint[] = []
  for (let index = CARD_CELLS - 5; index < CARD_CELLS - 1; index += 1) {
    const hint = hintAt(codes, index, ctx.lowRank, tease)
    if (hint !== null) hints.push(hint)
  }
  const squeezeHint = hintAt(codes, CARD_CELLS - 1, ctx.lowRank, tease)
  return { tease: hints, squeeze: squeezeHint !== null, squeezeHint }
}

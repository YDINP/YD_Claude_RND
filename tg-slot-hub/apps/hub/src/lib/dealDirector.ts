/**
 * 카드 판(poker-tea-house) 연출 계획 — 서버 응답 → 렌더러 공개 입력(`RevealInput` 모양)·표시 값.
 *
 * 전부 순수 함수다. 결과(카드·금테·족보·지급)는 응답에 이미 있고, 여기서는 «무엇을 어떤 순서로 보이고 어디서 멈칫할지»만 정한다.
 * - 줄 완성 표식: 줄이 완성되는 칸(가로 r = 칸 5r+4, 세로 c = 칸 20+c, ↘ 24, ↙ 20)이 뒤집힌 순간, 상이 난 줄만 족보 띠를 켠다.
 * - 스캐터 감속: 두 번째 금테가 공개된 순간부터(남은 카드가 있을 때) 세 번째 금테까지. 진짜 공개된 금테로만 반응한다.
 * - 세로줄 예고·마지막 카드 천천히 열기: 엔진 `revealHints`(공개된 24장만 본다 — 25번째 카드 값과 무관).
 * store는 렌더러 패키지를 직접 import하지 않으므로(테스트 가짜 렌더러) 입력 모양을 여기서 구조로 정의한다.
 */
import {
  CARD_LINES,
  dealStageFor,
  isPayingHand,
  lineCompletesAt,
  revealHints,
  type CardDealConfig,
  type GridPosition,
  type HandRank,
} from '@tgslot/slot-engine'
import type { CardDealFeature, DealCarry, FeatureTrigger } from '@tgslot/shared'

/** 렌더러 `RevealInput`과 같은 모양(store가 렌더러 패키지를 몰라도 되게). */
export interface DealRevealInput {
  grid: string[][]
  marks: { afterIndex: number; key: string; positions: GridPosition[] }[]
  overlays: { position: GridPosition; kind: 'gold' }[]
  slowFrom?: number
  slowUntil?: number
  tease: { index: number; positions: GridPosition[] }[]
  squeeze: boolean
  squeezePositions?: GridPosition[]
}

export function cardDealOf(features: readonly FeatureTrigger[]): CardDealFeature | undefined {
  for (const feature of features) if (feature.type === 'cardDeal') return feature
  return undefined
}

/** 줄 완성 표식 키. 렌더러는 키를 모르는 채 돌려준다. */
export function dealMarkKey(line: number, hand: HandRank): string {
  return `hand:${hand}:${line}`
}

export function parseDealMark(key: string): { hand: HandRank; line: number } | null {
  const parts = key.split(':')
  if (parts.length !== 3 || parts[0] !== 'hand') return null
  const line = Number(parts[2])
  if (!Number.isInteger(line)) return null
  return { hand: parts[1] as HandRank, line }
}

/** 칸 번호 → [reel, row]. */
function position(cell: number): GridPosition {
  return [cell % 5, Math.floor(cell / 5)]
}

/** 금테 칸 번호(오름차순 = 공개 순서). */
function goldCells(feature: CardDealFeature): number[] {
  return feature.gold.map(([reel, row]) => row * 5 + reel).sort((a, b) => a - b)
}

/**
 * 응답 → 공개 입력. 공개 순서는 기본(칸 0 → 24, 행 단위)이라 공개 순번 = 칸 번호다.
 * `trigger`는 금테 몇 장이 프리 딜(또는 추가 딜)을 여는지(`freeDeals.trigger`).
 */
export function dealRevealInput(
  result: { grid: string[][]; features: readonly FeatureTrigger[] },
  config: CardDealConfig,
): DealRevealInput {
  const feature = cardDealOf(result.features)
  const marks: DealRevealInput['marks'] = []
  if (feature !== undefined) {
    CARD_LINES.forEach((cells, line) => {
      const hand = feature.hands[line]
      if (hand === undefined || !isPayingHand(hand)) return
      marks.push({ afterIndex: lineCompletesAt(line), key: dealMarkKey(line, hand), positions: cells.map(position) })
    })
  }
  const gold = feature === undefined ? [] : goldCells(feature)
  const trigger = config.freeDeals.trigger
  const input: DealRevealInput = {
    grid: result.grid,
    marks,
    overlays: gold.map((cell) => ({ position: position(cell), kind: 'gold' as const })),
    tease: [],
    squeeze: false,
  }
  // 스캐터 감속: 트리거 직전 장수(2장)가 공개된 순간부터, 남은 카드가 있을 때만.
  const before = trigger >= 2 ? gold[trigger - 2] : undefined
  if (before !== undefined && before < 24) {
    input.slowFrom = before
    const hit = gold[trigger - 1]
    if (hit !== undefined) input.slowUntil = hit
  }
  // 세로줄 예고·마지막 카드 천천히 열기: 공개된 카드로만(엔진 판단).
  const hints = revealHints(result.grid, { lowRank: feature?.lowRank ?? 2 }, config.tease)
  input.tease = hints.tease.map((hint) => ({ index: hint.index, positions: hint.positions }))
  input.squeeze = hints.squeeze
  if (hints.squeezeHint !== null) input.squeezePositions = hints.squeezeHint.positions
  return input
}

/** 줄 번호 → 종류·순번(가로 0~4, 세로 5~9, 대각 10 ↘, 11 ↙). 화면은 1부터 센다. */
export function cardLineKind(line: number): { kind: 'row' | 'column' | 'diagDown' | 'diagUp'; n: number } {
  if (line < 5) return { kind: 'row', n: line + 1 }
  if (line < 10) return { kind: 'column', n: line - 4 }
  return line === 10 ? { kind: 'diagDown', n: 1 } : { kind: 'diagUp', n: 1 }
}

/** 족보 띠 순서(좋은 것부터, 1줄 3개 · 2줄 5개). */
export const BAND_ROWS: readonly (readonly HandRank[])[] = [
  ['five', 'royal', 'straightFlush'],
  ['quads', 'fullHouse', 'flush', 'straight', 'trips'],
]

/** 배당 숫자 표기(0.5 → «0.5», 2.5 → «2.5»). */
export function formatPay(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100)
}

/** 2..A 숫자 칩 13개 표기. */
/**
 * 카드 판 프리 딜 진입 팝업(«프리 딜! 6번»)의 자동 닫힘 — 숫자 올라가기 600ms + 강조 900ms 뒤 저절로 닫고 프리 딜을 시작한다.
 * 공용 10초 안전장치를 기다리면 시작이 늘어진다(기획서 §7 진입 강조 900ms). 탭하면 그 전에 닫힌다.
 */
export const DEAL_ENTRY_POPUP_MS = 1500

/**
 * 카드 판 프리 딜 결과 팝업이 저절로 닫히는 시간(ms). 금액 롤업(최대 2.0초) + 기획서 §7-6의 읽는 시간 2.5초.
 * 공용 10초 안전장치는 30~70배 라운드의 마무리로 너무 길다. 탭하면 그 전에 닫힌다.
 */
export const DEAL_SUMMARY_POPUP_MS = 4500

export const RANK_CHIPS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const

/** 프리 딜 띠(`DeckMeter`)에 보일 값. */
export interface DealMeterView {
  /** 빠진 숫자 개수(2부터 센다). 0이면 아직 다 있다. */
  removed: number
  /** 지금(또는 막 시작한) 딜의 배수와 사다리 칸(0부터). 아직 딜 전이면 다음 딜의 칸을 가리키고 `pending`이 true. */
  multiplier: number
  step: number
  pending: boolean
  /** 사다리 배수 목록(단계 순). */
  ladder: number[]
}

/**
 * 띠가 보일 단계. 딜이 도는 동안(응답은 아직 화면에 공개되지 않았다)은 «이제 깔릴 딜» = `dealStageFor(carry.dealt)`.
 * 쉬는 동안은 판 위 딜(`board` = 마지막으로 공개된 프리 딜) 단계. 라운드 첫 딜 전이면 아무것도 안 빠진 덱에 다음 칸을 가리킨다.
 */
export function dealMeterView(
  config: CardDealConfig,
  carry: Pick<DealCarry, 'dealt'> | null | undefined,
  board: Pick<CardDealFeature, 'dealIndex' | 'lowRank' | 'multiplier' | 'stage'> | null | undefined,
  dealing: boolean,
): DealMeterView {
  const ladder = config.freeDeals.stages.map((stage) => stage.multiplier)
  const dealt = carry?.dealt ?? 0
  const next = dealStageFor(config, dealt)
  if (dealing) return { removed: next.lowRank - 2, multiplier: next.multiplier, step: next.stage - 1, pending: false, ladder }
  if (board != null && board.dealIndex !== null) {
    return { removed: board.lowRank - 2, multiplier: board.multiplier, step: board.stage - 1, pending: false, ladder }
  }
  // 새로고침으로 이어 온 라운드(판 없음): 덱·빠진 숫자·사다리를 모두 «방금 끝낸 딜» 한 시점으로 맞춘다.
  if (dealt > 0) {
    const done = dealStageFor(config, dealt - 1)
    return { removed: done.lowRank - 2, multiplier: done.multiplier, step: done.stage - 1, pending: false, ladder }
  }
  // 라운드 첫 딜 전: 아무것도 안 빠진 덱에 다음 칸을 가리킨다.
  return { removed: 0, multiplier: next.multiplier, step: next.stage - 1, pending: true, ladder }
}

/** «프리 딜 n/총» 의 n — 도는 중이면 이제 깔릴 딜 번호, 쉬는 중이면 판 위 딜 번호(라운드 첫 딜 전은 1). */
export function freeDealNumber(left: number, total: number, dealing: boolean): number {
  const done = Math.max(0, total - left)
  return dealing ? Math.min(total, done + 1) : Math.max(1, Math.min(total, done))
}

/** 결과 화면 «가장 큰 딜 n번째 ×m»의 배수. */
export function dealMultiplierAt(config: CardDealConfig, dealIndex: number | null): number {
  return dealIndex === null ? 1 : dealStageFor(config, dealIndex).multiplier
}

/** 카드 id → 무늬 글자·숫자 표기(«♠K», «♥10», 조커 «조커»는 호출자 몫). 엔진 id 형식(`TS` = 10♠). */
export function cardShortLabel(id: string): { rank: string; suit: 'S' | 'H' | 'D' | 'C' } | null {
  if (id.length !== 2) return null
  const rank = id[0] === 'T' ? '10' : (id[0] ?? '')
  const suit = id[1]
  if (suit !== 'S' && suit !== 'H' && suit !== 'D' && suit !== 'C') return null
  return { rank, suit }
}

/** 무늬 글자. 뒤에 텍스트 표시 선택자(U+FE0E)를 붙여 기기가 컬러 이모지로 바꾸지 않게 한다. */
export const SUIT_GLYPH: Record<'S' | 'H' | 'D' | 'C', string> = { S: '♠︎', H: '♥︎', D: '♦︎', C: '♣︎' }

export type DealProof = { grid: readonly (readonly string[])[]; features: readonly { type: string }[] }

/** 공정성 검증: 카드 판은 릴 정지 위치가 늘 0이라 뜻이 없다 — 깔린 25장과 금테(cardDeal.gold)를 비교한다. */
export function cardDealMatches(replay: DealProof, shown: DealProof): boolean {
  const goldOf = (features: DealProof['features']): string =>
    JSON.stringify((features.find((f) => f.type === 'cardDeal') as { gold?: unknown } | undefined)?.gold ?? null)
  return JSON.stringify(replay.grid) === JSON.stringify(shown.grid) && goldOf(replay.features) === goldOf(shown.features)
}

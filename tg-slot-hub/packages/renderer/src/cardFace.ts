import type { SymbolId } from '@tgslot/slot-engine'

/**
 * 카드 앞면 합성의 **순수 배치**(카드 공개 모드). 카드 id → 숫자·무늬·색, 칸 크기 → 카드 사각형·글자 크기·무늬 자리.
 *
 * 렌더러는 포커 규칙을 모른다. 여기서 아는 것은 카드 id의 글자 모양뿐이다 — 숫자 글자(2…9·T·J·Q·K·A) + 무늬 글자(S·H·D·C),
 * 그리고 조커(`JOKER`)와 뒷면(테마 `reveal.back`). 엔진 런타임을 가져오지 않으려고(src 루트 규칙) 글자를 직접 읽는다.
 * 그리는 일은 `pixi/cardFaceCache.ts`가 캔버스로 한다.
 */

export type CardSuit = 'S' | 'H' | 'D' | 'C'

/** theme.json `cardFaces`를 풀어 둔 값. 그림 키는 `theme.props`의 키다. */
export interface CardFacesTheme {
  faces?: Partial<Record<'J' | 'Q' | 'K', string>>
  joker?: string
  back?: string
  suitColors?: Partial<Record<CardSuit, string>>
  paper?: string
}

/** 기본 무늬 4색(♠ 먹색 · ♥ 다홍 · ♦ 호박 · ♣ 숲초록). 390px에서 플러시 줄이 한눈에 읽히게 네 색으로 나눈다. */
export const DEFAULT_SUIT_COLORS: Record<CardSuit, string> = {
  S: '#1d2a3a',
  H: '#c8323c',
  D: '#d9822b',
  C: '#2f7a4a',
}
export const DEFAULT_CARD_PAPER = '#fbf5e8'
export const JOKER_ID = 'JOKER'

export type CardKind = 'number' | 'face' | 'joker' | 'back' | 'unknown'

export interface CardSpec {
  id: SymbolId
  kind: CardKind
  /** 화면 숫자 글자. 10은 «10». 조커·뒷면은 빈 문자열. */
  rank: string
  /** 인물 카드 글자(J·Q·K). 그 밖은 null. */
  face: 'J' | 'Q' | 'K' | null
  suit: CardSuit | null
}

const RANK_LABEL: Record<string, string> = {
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  T: '10',
  J: 'J',
  Q: 'Q',
  K: 'K',
  A: 'A',
}

/** 카드 id를 읽는다. `back`은 테마의 뒷면 심볼 id. 모르는 id는 `unknown`(그래도 그려지게 글자만 둔다). */
export function parseCardId(id: SymbolId, back: SymbolId): CardSpec {
  if (id === back) return { id, kind: 'back', rank: '', face: null, suit: null }
  if (id === JOKER_ID) return { id, kind: 'joker', rank: '', face: null, suit: null }
  if (id.length === 2) {
    const rankChar = id[0] ?? ''
    const suitChar = id[1] ?? ''
    const rank = RANK_LABEL[rankChar]
    if (rank !== undefined && (suitChar === 'S' || suitChar === 'H' || suitChar === 'D' || suitChar === 'C')) {
      const face = rankChar === 'J' || rankChar === 'Q' || rankChar === 'K' ? rankChar : null
      return { id, kind: face === null ? 'number' : 'face', rank, face, suit: suitChar }
    }
  }
  return { id, kind: 'unknown', rank: id.slice(0, 3), face: null, suit: null }
}

export function suitColor(suit: CardSuit | null, theme: CardFacesTheme | undefined): string {
  if (suit === null) return DEFAULT_SUIT_COLORS.S
  return theme?.suitColors?.[suit] ?? DEFAULT_SUIT_COLORS[suit]
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/**
 * 칸 한 변 `cell`(그리는 픽셀 단위) 안의 카드 배치. 텍스처는 칸과 같은 정사각이고 카드는 가운데에 선다.
 * - 카드 폭 = 칸의 0.86, 높이 = 칸의 0.98(390px 칸 68 → 58×67).
 * - 숫자 글자 = 칸의 0.324(68 → 22px, 64 → 20.7px; 판독 하한 18px), 작은 무늬 0.206(14px), 큰 무늬 0.41(28px).
 * - 인물·조커 그림 창 = 카드 안쪽 여백 6%/5%. 모서리 숫자는 그 위 작은 종이 받침에 얹는다.
 */
export interface CardLayout {
  cell: number
  card: Box
  radius: number
  border: number
  rankFont: number
  /** 숫자 글자의 왼쪽·위(글자 상자의 왼쪽 위). */
  rankAt: { x: number; y: number }
  smallSuit: Box
  bigSuit: Box
  /** 인물·조커 그림 창. */
  window: Box
  windowRadius: number
  /** 그림 창 위 모서리 받침(숫자+작은 무늬 자리). 인물 얼굴을 덮지 않게 낮고 작은 가로 띠다. */
  cornerTab: Box
  /** 인물·조커 카드의 작은 숫자 자리 — 숫자 오른쪽에 작은 무늬가 나란히 선다(받침 안). */
  faceIndex: { rankFont: number; rankAt: { x: number; y: number }; smallSuit: Box }
}

export const CARD_WIDTH_RATIO = 0.86
export const CARD_HEIGHT_RATIO = 0.98
export const RANK_FONT_RATIO = 0.324
export const SMALL_SUIT_RATIO = 0.206
export const BIG_SUIT_RATIO = 0.41

export function cardLayout(cell: number): CardLayout {
  const w = Math.round(cell * CARD_WIDTH_RATIO)
  const h = Math.round(cell * CARD_HEIGHT_RATIO)
  const card: Box = { x: Math.round((cell - w) / 2), y: Math.round((cell - h) / 2), w, h }
  const radius = Math.max(3, Math.round(w * 0.1))
  const border = Math.max(1, Math.round(cell * 0.018))
  const rankFont = Math.round(cell * RANK_FONT_RATIO)
  const pad = Math.max(2, Math.round(w * 0.07))
  const rankAt = { x: card.x + pad, y: card.y + Math.round(h * 0.04) }
  const small = Math.round(cell * SMALL_SUIT_RATIO)
  const smallSuit: Box = { x: card.x + pad, y: rankAt.y + Math.round(rankFont * 1.02), w: small, h: small }
  const big = Math.round(cell * BIG_SUIT_RATIO)
  const bigSuit: Box = { x: card.x + Math.round((w - big) / 2) + Math.round(w * 0.08), y: card.y + h - big - Math.round(h * 0.08), w: big, h: big }
  const window: Box = {
    x: card.x + Math.round(w * 0.06),
    y: card.y + Math.round(h * 0.05),
    w: w - 2 * Math.round(w * 0.06),
    h: h - 2 * Math.round(h * 0.05),
  }
  // 인물 카드: 숫자·무늬를 줄여 가로로 나란히 — 받침이 그림 창 왼쪽 위 귀퉁이(귀·모자 자리)만 덮고 눈·얼굴은 비운다.
  const faceFont = Math.round(rankFont * 0.66)
  const faceSuit = Math.round(small * 0.8)
  const tabPad = Math.max(2, Math.round(pad * 0.45))
  const faceRankAt = { x: window.x + tabPad, y: window.y + tabPad }
  const faceSmallSuit: Box = {
    x: faceRankAt.x + Math.round(faceFont * 0.66) + Math.max(1, Math.round(tabPad * 0.5)),
    y: faceRankAt.y + Math.round((faceFont - faceSuit) * 0.45),
    w: faceSuit,
    h: faceSuit,
  }
  const cornerTab: Box = {
    x: window.x,
    y: window.y,
    w: faceSmallSuit.x + faceSuit + tabPad - window.x,
    h: Math.round(faceFont * 0.92) + 2 * tabPad,
  }
  const faceIndex = { rankFont: faceFont, rankAt: faceRankAt, smallSuit: faceSmallSuit }
  return {
    cell,
    card,
    radius,
    border,
    rankFont,
    rankAt,
    smallSuit,
    bigSuit,
    window,
    windowRadius: Math.max(2, radius - 2),
    cornerTab,
    faceIndex,
  }
}

/** «10»처럼 두 글자 숫자는 폭이 넘치지 않게 글자를 조금 줄인다. */
export function rankFontFor(layout: Pick<CardLayout, 'rankFont'>, rank: string): number {
  return rank.length >= 2 ? Math.round(layout.rankFont * 0.86) : layout.rankFont
}

/**
 * 무늬 모양(단위 상자 0..1 좌표). 캔버스 `Path2D`·Pixi 어디서든 같은 명령으로 그린다.
 * 글꼴 글리프(♥)는 기기에 따라 컬러 이모지로 그려져 쓰지 않는다.
 */
export type SuitOp =
  | { op: 'M' | 'L'; x: number; y: number }
  | { op: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { op: 'Z' }
  | { op: 'O'; x: number; y: number; r: number }

export function suitShape(suit: CardSuit): readonly SuitOp[] {
  switch (suit) {
    case 'D':
      return [
        { op: 'M', x: 0.5, y: 0.02 },
        { op: 'C', x1: 0.62, y1: 0.2, x2: 0.76, y2: 0.36, x: 0.92, y: 0.5 },
        { op: 'C', x1: 0.76, y1: 0.64, x2: 0.62, y2: 0.8, x: 0.5, y: 0.98 },
        { op: 'C', x1: 0.38, y1: 0.8, x2: 0.24, y2: 0.64, x: 0.08, y: 0.5 },
        { op: 'C', x1: 0.24, y1: 0.36, x2: 0.38, y2: 0.2, x: 0.5, y: 0.02 },
        { op: 'Z' },
      ]
    case 'H':
      return [
        { op: 'M', x: 0.5, y: 0.94 },
        { op: 'C', x1: 0.42, y1: 0.86, x2: 0.04, y2: 0.62, x: 0.04, y: 0.34 },
        { op: 'C', x1: 0.04, y1: 0.16, x2: 0.17, y2: 0.06, x: 0.3, y: 0.06 },
        { op: 'C', x1: 0.4, y1: 0.06, x2: 0.47, y2: 0.12, x: 0.5, y: 0.2 },
        { op: 'C', x1: 0.53, y1: 0.12, x2: 0.6, y2: 0.06, x: 0.7, y: 0.06 },
        { op: 'C', x1: 0.83, y1: 0.06, x2: 0.96, y2: 0.16, x: 0.96, y: 0.34 },
        { op: 'C', x1: 0.96, y1: 0.62, x2: 0.58, y2: 0.86, x: 0.5, y: 0.94 },
        { op: 'Z' },
      ]
    case 'S':
      return [
        { op: 'M', x: 0.5, y: 0.03 },
        { op: 'C', x1: 0.6, y1: 0.18, x2: 0.95, y2: 0.36, x: 0.95, y: 0.6 },
        { op: 'C', x1: 0.95, y1: 0.76, x2: 0.84, y2: 0.84, x: 0.71, y: 0.84 },
        { op: 'C', x1: 0.62, y1: 0.84, x2: 0.56, y2: 0.8, x: 0.53, y: 0.75 },
        { op: 'L', x: 0.6, y: 0.97 },
        { op: 'L', x: 0.4, y: 0.97 },
        { op: 'L', x: 0.47, y: 0.75 },
        { op: 'C', x1: 0.44, y1: 0.8, x2: 0.38, y2: 0.84, x: 0.29, y: 0.84 },
        { op: 'C', x1: 0.16, y1: 0.84, x2: 0.05, y2: 0.76, x: 0.05, y: 0.6 },
        { op: 'C', x1: 0.05, y1: 0.36, x2: 0.4, y2: 0.18, x: 0.5, y: 0.03 },
        { op: 'Z' },
      ]
    case 'C':
      return [
        { op: 'O', x: 0.5, y: 0.27, r: 0.21 },
        { op: 'O', x: 0.26, y: 0.56, r: 0.21 },
        { op: 'O', x: 0.74, y: 0.56, r: 0.21 },
        { op: 'O', x: 0.5, y: 0.52, r: 0.12 },
        { op: 'M', x: 0.46, y: 0.55 },
        { op: 'L', x: 0.54, y: 0.55 },
        { op: 'L', x: 0.6, y: 0.97 },
        { op: 'L', x: 0.4, y: 0.97 },
        { op: 'Z' },
      ]
  }
}

/** 그림을 창에 «덮기»로 맞춘다(위쪽 정렬 — 인물 머리가 위 40% 안에 있다). 그림의 어느 부분을 잘라 쓸지 돌려준다. */
export function coverCrop(imageW: number, imageH: number, target: Pick<Box, 'w' | 'h'>, alignTop = true): Box {
  if (imageW <= 0 || imageH <= 0 || target.w <= 0 || target.h <= 0) return { x: 0, y: 0, w: Math.max(0, imageW), h: Math.max(0, imageH) }
  const scale = Math.max(target.w / imageW, target.h / imageH)
  const w = target.w / scale
  const h = target.h / scale
  const x = (imageW - w) / 2
  const y = alignTop ? 0 : (imageH - h) / 2
  return { x, y, w, h }
}

/** 텍스처 캐시 키. 같은 카드·같은 칸 픽셀이면 같은 그림이다. */
export function cardTextureKey(id: SymbolId, pixels: number): string {
  return `${id}@${pixels}`
}

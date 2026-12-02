import { CanvasSource, Texture } from 'pixi.js'
import type { SymbolId } from '@tgslot/slot-engine'
import {
  cardLayout,
  cardTextureKey,
  coverCrop,
  DEFAULT_CARD_PAPER,
  parseCardId,
  rankFontFor,
  suitColor,
  suitShape,
  type Box,
  type CardFacesTheme,
  type CardLayout,
  type CardSpec,
  type CardSuit,
} from '../cardFace.js'
import { RefCountLru, type RefCountLruStats } from '../refCountLru.js'
import type { TextureRegistry } from '../textureRegistry.js'

/**
 * 카드 앞면·뒷면 텍스처(카드 공개 모드). 숫자·무늬는 캔버스로 그리고, 인물(J·Q·K)·조커·뒷면은 그림을 창에 잘라 넣는다.
 *
 * - 53장을 미리 굽지 않는다. 칸이 쓰는 카드만 그려 **참조 수 + LRU 상한 32장**으로 돌려 쓴다(판 25장 + 덮기 여유).
 * - 칸 크기(픽셀)가 바뀌면(리사이즈) 전부 해제하고 새 크기로 다시 그린다 — 옛 텍스처를 남기지 않는다.
 * - 그림이 없거나 못 읽으면 코드 폴백(인물 칸에 큰 J·Q·K, 조커는 별, 뒷면은 녹색 격자)으로 그린다.
 * - 금테 덮개(스캐터)는 같은 크기 텍스처 한 장을 모든 칸이 나눠 쓴다.
 */

export const CARD_FACE_CACHE_MAX = 32

export interface CardArt {
  faces: Partial<Record<'J' | 'Q' | 'K', Texture>>
  joker: Texture | null
  back: Texture | null
}

type Drawable = CanvasImageSource & { width: number; height: number }

function asDrawable(texture: Texture | null | undefined): Drawable | null {
  const resource = (texture?.source as { resource?: unknown } | undefined)?.resource
  if (typeof HTMLImageElement !== 'undefined' && resource instanceof HTMLImageElement) return resource
  if (typeof HTMLCanvasElement !== 'undefined' && resource instanceof HTMLCanvasElement) return resource
  if (typeof ImageBitmap !== 'undefined' && resource instanceof ImageBitmap) return resource
  return null
}

const RANK_FONT_STACK = 'Georgia, "Times New Roman", "Noto Serif KR", serif'
const CARD_EDGE = '#cdbf9f'
const GOLD_DARK = '#8a5a17'
const GOLD_MID = '#d9a441'
const GOLD_LIGHT = '#fbe7a1'

export interface CardFaceStats extends RefCountLruStats {
  /** 지금 칸 한 변 픽셀. */
  pixels: number
}

export class CardFaceCache {
  private readonly lru: RefCountLru<Texture>
  private pixels = 0
  private gold: Texture | null = null

  constructor(
    private readonly art: CardArt,
    private readonly theme: CardFacesTheme | undefined,
    private readonly back: SymbolId,
    private readonly registry: TextureRegistry,
    max: number = CARD_FACE_CACHE_MAX,
  ) {
    this.lru = new RefCountLru<Texture>(
      (key) => this.draw(key),
      (texture) => {
        this.registry.release(texture)
      },
      max,
    )
  }

  /** 칸 한 변(CSS px)과 해상도. 픽셀 크기가 바뀌면 전부 해제한다 — 쥐고 있던 쪽은 다시 `acquire`해야 한다. */
  setCellSize(cssPx: number, resolution: number): boolean {
    const pixels = Math.max(8, Math.round(cssPx * Math.max(1, resolution)))
    if (pixels === this.pixels) return false
    this.pixels = pixels
    this.clear()
    return true
  }

  acquire(id: SymbolId): Texture {
    return this.lru.acquire(cardTextureKey(id, this.pixels))
  }

  release(id: SymbolId): void {
    this.lru.release(cardTextureKey(id, this.pixels))
  }

  /** 금테 덮개(모든 금테 칸이 같이 쓴다). */
  goldTexture(): Texture {
    if (this.gold === null) this.gold = this.registry.own(this.paintGold())
    return this.gold
  }

  clear(): void {
    this.lru.clear()
    if (this.gold !== null) {
      this.registry.release(this.gold)
      this.gold = null
    }
  }

  get stats(): CardFaceStats {
    return { ...this.lru.stats, pixels: this.pixels }
  }

  private canvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
    const canvas = document.createElement('canvas')
    canvas.width = this.pixels
    canvas.height = this.pixels
    return { canvas, ctx: canvas.getContext('2d') }
  }

  private toTexture(canvas: HTMLCanvasElement): Texture {
    return this.registry.own(new Texture({ source: new CanvasSource({ resource: canvas }) }))
  }

  private draw(key: string): Texture {
    const id = key.slice(0, key.lastIndexOf('@'))
    const { canvas, ctx } = this.canvas()
    if (ctx === null) return Texture.EMPTY
    const layout = cardLayout(this.pixels)
    const spec = parseCardId(id, this.back)
    if (spec.kind === 'back') paintBack(ctx, layout, asDrawable(this.art.back))
    else paintFront(ctx, layout, spec, this.theme, this.portraitOf(spec))
    return this.toTexture(canvas)
  }

  private portraitOf(spec: CardSpec): Drawable | null {
    if (spec.kind === 'joker') return asDrawable(this.art.joker)
    if (spec.face !== null) return asDrawable(this.art.faces[spec.face])
    return null
  }

  private paintGold(): Texture {
    const { canvas, ctx } = this.canvas()
    if (ctx === null) return Texture.EMPTY
    const layout = cardLayout(this.pixels)
    const { card, radius } = layout
    const unit = Math.max(1, this.pixels / 68)
    const band = (inset: number, width: number, color: string): void => {
      roundRectPath(ctx, card.x + inset, card.y + inset, card.w - inset * 2, card.h - inset * 2, Math.max(1, radius - inset))
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    }
    // 바깥 금빛 번짐 → 굵은 금 띠 → 어두운 테두리 → 안쪽 밝은 선. 숫자 카드의 무늬 색 테두리와 한눈에 갈리게 굵게 둔다.
    ctx.save()
    ctx.shadowColor = 'rgba(255, 204, 92, 0.95)'
    ctx.shadowBlur = unit * 5
    band(unit * 2.2, unit * 4.4, GOLD_MID)
    ctx.restore()
    band(unit * 0.6, unit * 1.2, GOLD_DARK)
    band(unit * 2.2, unit * 2.6, GOLD_MID)
    band(unit * 1.9, unit * 0.9, GOLD_LIGHT)
    band(unit * 4.6, unit * 0.9, GOLD_DARK)
    // 모서리 덩굴(작은 잎 셋).
    const corners: [number, number, number, number][] = [
      [card.x, card.y, 1, 1],
      [card.x + card.w, card.y, -1, 1],
      [card.x, card.y + card.h, 1, -1],
      [card.x + card.w, card.y + card.h, -1, -1],
    ]
    for (const [cx, cy, sx, sy] of corners) {
      const leaf = (dx: number, dy: number, r: number): void => {
        ctx.beginPath()
        ctx.arc(cx + sx * dx * unit, cy + sy * dy * unit, r * unit, 0, Math.PI * 2)
        ctx.fillStyle = GOLD_MID
        ctx.fill()
        ctx.lineWidth = unit * 0.6
        ctx.strokeStyle = GOLD_DARK
        ctx.stroke()
      }
      leaf(5.6, 5.6, 3.2)
      leaf(11, 4.6, 1.8)
      leaf(4.6, 11, 1.8)
    }
    return new Texture({ source: new CanvasSource({ resource: canvas }) })
  }
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function suitPath(suit: CardSuit, box: Box): Path2D {
  const path = new Path2D()
  const px = (value: number): number => box.x + value * box.w
  const py = (value: number): number => box.y + value * box.h
  for (const op of suitShape(suit)) {
    if (op.op === 'O') {
      path.moveTo(px(op.x) + op.r * box.w, py(op.y))
      path.arc(px(op.x), py(op.y), op.r * box.w, 0, Math.PI * 2)
    } else if (op.op === 'C') path.bezierCurveTo(px(op.x1), py(op.y1), px(op.x2), py(op.y2), px(op.x), py(op.y))
    else if (op.op === 'Z') path.closePath()
    else if (op.op === 'M') path.moveTo(px(op.x), py(op.y))
    else path.lineTo(px(op.x), py(op.y))
  }
  return path
}

function paintSuit(ctx: CanvasRenderingContext2D, suit: CardSuit, box: Box, color: string): void {
  ctx.fillStyle = color
  ctx.fill(suitPath(suit, box), 'nonzero')
}

function paintStar(ctx: CanvasRenderingContext2D, box: Box, color: string): void {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const outer = Math.min(box.w, box.h) / 2
  const inner = outer * 0.45
  ctx.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function paintPaper(ctx: CanvasRenderingContext2D, layout: CardLayout, paper: string): void {
  const { card, radius, border } = layout
  ctx.save()
  ctx.shadowColor = 'rgba(10, 20, 16, 0.35)'
  ctx.shadowBlur = border * 2
  ctx.shadowOffsetY = border
  roundRectPath(ctx, card.x, card.y, card.w, card.h, radius)
  ctx.fillStyle = paper
  ctx.fill()
  ctx.restore()
  roundRectPath(ctx, card.x + border / 2, card.y + border / 2, card.w - border, card.h - border, radius)
  ctx.lineWidth = border
  ctx.strokeStyle = CARD_EDGE
  ctx.stroke()
}

function paintIndex(ctx: CanvasRenderingContext2D, layout: Pick<CardLayout, 'rankFont' | 'rankAt' | 'smallSuit'>, spec: CardSpec, color: string): void {
  if (spec.kind === 'joker') {
    paintStar(ctx, { x: layout.rankAt.x, y: layout.rankAt.y + layout.rankFont * 0.05, w: layout.rankFont * 0.9, h: layout.rankFont * 0.9 }, '#c8323c')
    return
  }
  if (spec.rank !== '') {
    const font = rankFontFor(layout, spec.rank)
    ctx.font = `800 ${font}px ${RANK_FONT_STACK}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillStyle = color
    ctx.fillText(spec.rank, layout.rankAt.x - (spec.rank.length >= 2 ? font * 0.08 : 0), layout.rankAt.y)
  }
  if (spec.suit !== null) paintSuit(ctx, spec.suit, layout.smallSuit, color)
}

function paintFront(
  ctx: CanvasRenderingContext2D,
  layout: CardLayout,
  spec: CardSpec,
  theme: CardFacesTheme | undefined,
  portrait: Drawable | null,
): void {
  const paper = theme?.paper ?? DEFAULT_CARD_PAPER
  const color = suitColor(spec.suit, theme)
  paintPaper(ctx, layout, paper)

  if (spec.kind === 'number' || spec.kind === 'unknown') {
    paintIndex(ctx, layout, spec, color)
    if (spec.suit !== null) paintSuit(ctx, spec.suit, layout.bigSuit, color)
    return
  }

  // 인물·조커: 그림 창(무늬 색 얇은 테두리) + 모서리 받침 위 숫자.
  const { window, windowRadius, cornerTab } = layout
  ctx.save()
  roundRectPath(ctx, window.x, window.y, window.w, window.h, windowRadius)
  ctx.clip()
  if (portrait !== null && portrait.width > 0 && portrait.height > 0) {
    // 그림을 받침 높이 절반쯤 아래로 내려 얼굴이 받침에 덮이지 않게 한다. 위쪽 빈 띠는 그림 맨 윗줄(민무늬 바탕)을 늘여 채운다.
    const drop = Math.round(cornerTab.h * 0.6)
    const art: Box = { x: window.x, y: window.y + drop, w: window.w, h: window.h - drop }
    // 인물은 얼굴이 위쪽이라 위 맞춤, 조커(찻주전자 요정)는 몸통이 그림 가운데라 가운데 맞춤 — 위 맞춤이면 몸통 아래가 잘린다.
    const crop = coverCrop(portrait.width, portrait.height, art, spec.kind !== 'joker')
    ctx.drawImage(portrait, crop.x, crop.y, crop.w, 1, window.x, window.y, window.w, drop + 1)
    ctx.drawImage(portrait, crop.x, crop.y, crop.w, crop.h, art.x, art.y, art.w, art.h)
  } else {
    // 코드 폴백: 옅은 무늬 색 바탕 + 큰 글자(인물) / 별(조커).
    ctx.fillStyle = spec.kind === 'joker' ? '#f6e3b4' : `${color}22`
    ctx.fillRect(window.x, window.y, window.w, window.h)
    const big: Box = {
      x: window.x + window.w * 0.22,
      y: window.y + window.h * 0.3,
      w: window.w * 0.62,
      h: window.h * 0.62,
    }
    if (spec.kind === 'joker') {
      paintStar(ctx, big, '#c8323c')
    } else if (spec.face !== null) {
      const font = Math.round(window.h * 0.46)
      ctx.font = `800 ${font}px ${RANK_FONT_STACK}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      ctx.fillText(spec.face, window.x + window.w * 0.6, window.y + window.h * 0.64)
    }
  }
  ctx.restore()
  roundRectPath(ctx, window.x, window.y, window.w, window.h, windowRadius)
  ctx.lineWidth = Math.max(1, layout.border * 0.8)
  ctx.strokeStyle = spec.kind === 'joker' ? '#c8323c' : color
  ctx.globalAlpha = 0.55
  ctx.stroke()
  ctx.globalAlpha = 1

  // 모서리 받침(종이 색) — 숫자·작은 무늬가 그림 위에서도 읽히게.
  roundRectPath(ctx, cornerTab.x, cornerTab.y, cornerTab.w, cornerTab.h, Math.max(2, windowRadius))
  ctx.fillStyle = paper
  ctx.globalAlpha = 0.94
  ctx.fill()
  ctx.globalAlpha = 1
  paintIndex(ctx, layout.faceIndex, spec, color)
}

function paintBack(ctx: CanvasRenderingContext2D, layout: CardLayout, art: Drawable | null): void {
  const { card, radius, border } = layout
  ctx.save()
  ctx.shadowColor = 'rgba(10, 20, 16, 0.35)'
  ctx.shadowBlur = border * 2
  ctx.shadowOffsetY = border
  roundRectPath(ctx, card.x, card.y, card.w, card.h, radius)
  ctx.fillStyle = '#1f4a3a'
  ctx.fill()
  ctx.restore()
  ctx.save()
  roundRectPath(ctx, card.x, card.y, card.w, card.h, radius)
  ctx.clip()
  if (art !== null && art.width > 0 && art.height > 0) {
    const crop = coverCrop(art.width, art.height, card, false)
    ctx.drawImage(art, crop.x, crop.y, crop.w, crop.h, card.x, card.y, card.w, card.h)
  } else {
    // 코드 폴백: 펠트 녹색 + 호박색 마름모 격자 + 크림 테두리.
    const step = Math.max(4, card.w / 5)
    ctx.strokeStyle = 'rgba(224, 166, 75, 0.55)'
    ctx.lineWidth = Math.max(1, border)
    for (let k = -card.h; k < card.w + card.h; k += step) {
      ctx.beginPath()
      ctx.moveTo(card.x + k, card.y)
      ctx.lineTo(card.x + k + card.h, card.y + card.h)
      ctx.moveTo(card.x + k + card.h, card.y)
      ctx.lineTo(card.x + k, card.y + card.h)
      ctx.stroke()
    }
  }
  ctx.restore()
  roundRectPath(ctx, card.x + border * 1.5, card.y + border * 1.5, card.w - border * 3, card.h - border * 3, Math.max(1, radius - border))
  ctx.lineWidth = Math.max(1, border * 1.2)
  ctx.strokeStyle = '#f3e6cc'
  ctx.stroke()
}

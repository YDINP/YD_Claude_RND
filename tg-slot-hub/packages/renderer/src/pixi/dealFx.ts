import { Container, Graphics, Sprite, type Texture, type Ticker } from 'pixi.js'
import type { GridPosition, SymbolId } from '@tgslot/slot-engine'
import { cardLayout } from '../cardFace.js'
import { positionRects, type Layout } from '../layout.js'
import {
  buildRevealPlan,
  compressReveal,
  flipPose,
  revealOrder,
  squeezeLift,
  SQUEEZE_SUIT_AT,
  type RevealInput,
  type RevealPlan,
} from '../reveal.js'
import type { SpinSpeed } from '../timing.js'
import type { RendererEvent } from '../types.js'

/**
 * 카드 공개 모드의 무대(그림 쪽). 계획(`reveal.ts`)을 티커 한 개로 재생한다 — 트윈을 만들지 않으므로 끝나면 남는 것이 없다.
 *
 * 칸 그림은 렌더러의 릴 칸을 그대로 쓴다(`host.showGrid`가 칸 심볼을 갈아 끼우고, 여기서는 칸 컨테이너의 가로 배율로 뒤집는다).
 * 당첨 표시·딤·심볼 연출은 렌더러 기존 경로가 같은 칸 위에서 그대로 한다.
 *
 * 금테 덮개는 풀(최대 칸 수)에서 꺼내 칸 컨테이너에 붙이고, 판을 덮을 때(다음 딜·모드 전환) 풀로 돌려준다.
 * 천천히 열기는 칸 위에 앞면 스프라이트 하나 + 아래에서 위로 넓어지는 마스크를 붙였다가 끝나면 뗀다.
 */

export interface DealHost {
  readonly reels: number
  readonly rows: number
  readonly back: SymbolId
  readonly ticker: Ticker
  layout(): Layout
  /** 칸 [reel,row]의 그림 컨테이너(원점 = 칸 가운데). */
  cellView(reel: number, row: number): Container | null
  /** 화면 판을 이 그리드로(칸 심볼 교체). */
  showGrid(grid: readonly (readonly SymbolId[])[]): void
  emit(event: RendererEvent): void
  gold(): Texture
  /** 천천히 열기 덧그림용 앞면(참조 +1). 끝나면 `releaseFace`. */
  acquireFace(id: SymbolId): Texture
  releaseFace(id: SymbolId): void
  speed(): SpinSpeed
  readonly reducedMotion: boolean
}

interface CellState {
  reel: number
  row: number
  cell: number
  next: SymbolId
  gold: boolean
  coverDone: boolean
  faceShown: boolean
  done: boolean
  revealedAtMs: number | null
}

interface Squeeze {
  index: number
  face: Sprite
  mask: Graphics
  edge: Graphics
  id: SymbolId
  suit: boolean
  started: boolean
}

/**
 * 꺼진 카드 표시 — 알파로 낮추면 카드 종이 너머 배경이 비쳐 이중 노출처럼 보인다.
 * 카드는 불투명하게 두고 색만 어둡게 곱한다(검정 덮개 약 52%와 같은 밝기).
 */
export const CARD_DIM_TINT = 0x7a7670
const LIT_TINT = 0xffffff
const SCATTER_PULSE = 0.12
const SCATTER_PULSE_MS = 520
const FLASH_MS = 180

export class DealScene {
  readonly layer = new Container()
  private readonly glow = new Graphics()
  private readonly flashes = new Graphics()
  private readonly goldPool: Sprite[] = []
  private readonly goldOn = new Map<number, Sprite>()
  private goldCreated = 0
  private shown: SymbolId[][]
  private plan: RevealPlan | null = null
  private input: RevealInput | null = null
  private states: CellState[] = []
  private firedMarks: boolean[] = []
  private teaseOn = new Set<number>()
  private teaseDone = new Set<number>()
  private scatterStarted = false
  private scatterEnded = false
  private squeeze: Squeeze | null = null
  private flashList: { cell: number; startMs: number }[] = []
  private t0 = 0
  private resolve: (() => void) | null = null
  private readonly tick = (): void => this.update()
  private ticking = false

  constructor(private readonly host: DealHost) {
    this.layer.label = 'deal-fx'
    this.layer.addChild(this.glow, this.flashes)
    this.shown = this.blankGrid()
  }

  get playing(): boolean {
    return this.plan !== null
  }

  get stats(): { gold: number; goldPooled: number; goldCreated: number; ticking: boolean; squeeze: boolean } {
    return {
      gold: this.goldOn.size,
      goldPooled: this.goldPool.length,
      goldCreated: this.goldCreated,
      ticking: this.ticking,
      squeeze: this.squeeze !== null,
    }
  }

  /** 지금 화면 판(뒷면 포함). */
  get grid(): readonly (readonly SymbolId[])[] {
    return this.shown
  }

  private blankGrid(): SymbolId[][] {
    return Array.from({ length: this.host.rows }, () => new Array<SymbolId>(this.host.reels).fill(this.host.back))
  }

  /** 판을 곧장 맞춘다(복원·모드 전환). 금테는 걷는다. 재생 중이면 끊는다. */
  setBoard(grid: readonly (readonly SymbolId[])[] | null): void {
    this.abort()
    this.shown = grid === null ? this.blankGrid() : grid.map((row) => [...row])
    this.returnAllGold()
    this.host.showGrid(this.shown)
  }

  /** 리사이즈 뒤 덧그림(금테) 크기를 다시 맞춘다. */
  /**
   * 천천히 열기 덧그림을 지금 끝낸다(앞면을 바로 보인다). 렌더러가 카드 텍스처 크기를 바꾸기 **전에** 부른다 —
   * 덧그림이 쥔 앞면을 쥘 때의 크기 키로 놓아야 새 크기 텍스처의 참조를 잘못 깎지 않는다.
   */
  cutSqueeze(): void {
    if (this.squeeze !== null) this.endSqueeze(true)
  }

  layoutChanged(): void {
    const size = this.host.layout().symbolSize
    for (const sprite of this.goldOn.values()) {
      sprite.texture = this.host.gold()
      sprite.setSize(size)
    }
    if (this.plan !== null) this.compress()
  }

  play(input: RevealInput): Promise<void> {
    this.abort()
    const { reels, rows } = this.host
    const cells = reels * rows
    const order = revealOrder(cells, input.order)
    const goldCells = new Set(
      (input.overlays ?? []).filter((overlay) => overlay.kind === 'gold').map(({ position: [reel, row] }) => row * reels + reel),
    )
    const teaseIndices = (input.tease ?? []).map((tease) => tease.index)
    this.plan = buildRevealPlan({
      cells,
      cols: reels,
      order,
      ...(input.marks === undefined ? {} : { marks: input.marks }),
      ...(input.slowFrom === undefined ? {} : { slowFrom: input.slowFrom }),
      ...(input.slowUntil === undefined ? {} : { slowUntil: input.slowUntil }),
      tease: teaseIndices,
      ...(input.squeeze === undefined ? {} : { squeeze: input.squeeze }),
      ...(input.lastRowFrom === undefined ? {} : { lastRowFrom: input.lastRowFrom }),
      speed: this.host.speed(),
      reducedMotion: this.host.reducedMotion,
    })
    this.input = input
    this.states = order.map((cell) => {
      const reel = cell % reels
      const row = Math.floor(cell / reels)
      return {
        reel,
        row,
        cell,
        next: input.grid[row]?.[reel] ?? this.host.back,
        gold: goldCells.has(cell),
        coverDone: false,
        faceShown: false,
        done: false,
        revealedAtMs: null,
      }
    })
    this.firedMarks = this.plan.marks.map(() => false)
    this.teaseOn.clear()
    this.teaseDone.clear()
    this.scatterStarted = false
    this.scatterEnded = false
    this.flashList = []
    this.t0 = performance.now()
    this.host.emit({ type: 'dealFlip', phase: 'cover', index: -1, cell: -1, gold: false })
    const done = new Promise<void>((resolve) => {
      this.resolve = resolve
    })
    this.startTicking()
    this.update()
    return done
  }

  /** STOP: 남은 카드를 행 물결로 당긴다(≤ 350ms). 표식은 빠짐없이 나간다. */
  compress(): void {
    if (this.plan === null) return
    const now = performance.now() - this.t0
    if (this.squeeze !== null) this.endSqueeze(true)
    if (this.teaseOn.size > 0) {
      for (const index of this.teaseOn) {
        this.teaseDone.add(index)
        this.host.emit({ type: 'dealTease', phase: 'end', kind: 'line', index })
      }
      this.teaseOn.clear()
      this.glow.clear()
    }
    this.plan = compressReveal(this.plan, now)
    this.update()
  }

  /** 재생을 끊고 판을 최종 그리드로 확정한다(새 스핀·해제·리사이즈). 약속은 곧장 풀린다. */
  abort(): void {
    if (this.plan === null) return
    this.finish(true)
  }

  destroy(): void {
    this.abort()
    this.stopTicking()
    this.returnAllGold()
    for (const sprite of this.goldPool) sprite.destroy()
    this.goldPool.length = 0
    this.layer.destroy({ children: true })
  }

  // ------------------------------------------------------------------ 재생

  private startTicking(): void {
    if (this.ticking) return
    this.ticking = true
    this.host.ticker.add(this.tick)
  }

  private stopTicking(): void {
    if (!this.ticking) return
    this.ticking = false
    this.host.ticker.remove(this.tick)
  }

  private view(state: CellState): Container | null {
    return this.host.cellView(state.reel, state.row)
  }

  private setShown(state: CellState, symbol: SymbolId): void {
    const row = this.shown[state.row]
    if (row === undefined || row[state.reel] === symbol) return
    row[state.reel] = symbol
    this.host.showGrid(this.shown)
  }

  private update(): void {
    const plan = this.plan
    if (plan === null) return
    const t = performance.now() - this.t0
    const coverPose = (index: number): number => {
      if (plan.cover.flipMs <= 0) return t >= plan.cover.endMs ? 1 : t >= index * plan.cover.staggerMs ? 1 : -1
      return (t - index * plan.cover.staggerMs) / plan.cover.flipMs
    }

    // 1) 엎기 물결: 깔린 카드가 뒷면으로.
    this.states.forEach((state, index) => {
      if (state.coverDone) return
      const view = this.view(state)
      const p = t >= plan.cover.endMs ? 1 : coverPose(index)
      if (p < 0) return
      const pose = flipPose(p)
      if (pose.showNew) {
        this.hideGold(state.cell)
        this.setShown(state, this.host.back)
      }
      if (view !== null) view.scale.set(p >= 1 ? 1 : pose.scaleX, p >= 1 ? 1 : pose.scaleY)
      if (p >= 1) state.coverDone = true
    })

    // 2) 뒤집기(예고 → 뒤집기 / 천천히 열기 / 크로스페이드).
    plan.flips.forEach((flip) => {
      const state = this.states[flip.index]
      if (state === undefined || state.done) return
      if (flip.teaseMs > 0 && !this.teaseDone.has(flip.index)) {
        if (t >= flip.startMs - flip.teaseMs && !this.teaseOn.has(flip.index) && t < flip.startMs) {
          this.teaseOn.add(flip.index)
          this.drawTease(flip.index)
          this.host.emit({ type: 'dealTease', phase: 'start', kind: 'line', index: flip.index })
        }
        if (t >= flip.startMs) {
          if (this.teaseOn.delete(flip.index)) {
            this.glow.clear()
            this.host.emit({ type: 'dealTease', phase: 'end', kind: 'line', index: flip.index })
          }
          this.teaseDone.add(flip.index)
        }
      }
      if (t < flip.startMs || !state.coverDone) return
      const p = flip.flipMs <= 0 ? 1 : (t - flip.startMs) / flip.flipMs
      if (flip.squeeze) {
        this.updateSqueeze(flip.index, state, Math.min(1, p))
        return
      }
      const view = this.view(state)
      if (flip.fade) {
        if (p >= 0.5) this.revealFace(state, t)
        if (view !== null) view.alpha = p >= 1 ? 1 : p < 0.5 ? 1 - p : p
      } else {
        const pose = flipPose(p)
        if (pose.showNew) this.revealFace(state, t)
        if (view !== null) view.scale.set(p >= 1 ? 1 : pose.scaleX, p >= 1 ? 1 : pose.scaleY)
      }
      if (p >= 1) {
        this.revealFace(state, t)
        state.done = true
      }
    })

    // 3) 표식(줄 완성 등).
    plan.marks.forEach((mark, index) => {
      if (this.firedMarks[index] === true || t < mark.atMs) return
      this.firedMarks[index] = true
      this.host.emit({ type: 'dealMark', key: mark.key, afterIndex: mark.afterIndex })
    })

    // 4) 덧그림 감속.
    this.updateScatter(plan, t)

    // 5) 금테 반짝.
    this.drawFlashes(t)

    if (t >= plan.totalMs && this.states.every((state) => state.done) && this.squeeze === null) this.finish(false)
  }

  private revealFace(state: CellState, t: number): void {
    if (state.faceShown) return
    state.faceShown = true
    state.revealedAtMs = t
    this.setShown(state, state.next)
    if (state.gold) {
      this.showGold(state)
      if (!this.host.reducedMotion) this.flashList.push({ cell: state.cell, startMs: t })
    }
    this.host.emit({ type: 'dealFlip', phase: 'face', index: this.states.indexOf(state), cell: state.cell, gold: state.gold })
  }

  private finish(aborted: boolean): void {
    const plan = this.plan
    if (plan === null) return
    // 남은 표식·짝 이벤트를 빠짐없이 내보내고 판을 최종 그리드로.
    if (this.squeeze !== null) this.endSqueeze(true)
    for (const index of this.teaseOn) this.host.emit({ type: 'dealTease', phase: 'end', kind: 'line', index })
    this.teaseOn.clear()
    if (this.scatterStarted && !this.scatterEnded) {
      this.scatterEnded = true
      this.host.emit({ type: 'dealTease', phase: 'end', kind: 'scatter', ...(aborted || plan.scatter?.outcome == null ? {} : { outcome: plan.scatter.outcome }) })
    }
    for (const state of this.states) {
      if (!state.faceShown) {
        state.faceShown = true
        const row = this.shown[state.row]
        if (row !== undefined) row[state.reel] = state.next
        if (state.gold) this.showGold(state)
      }
      const view = this.view(state)
      if (view !== null) {
        view.scale.set(1)
        view.alpha = 1
        view.tint = LIT_TINT
      }
    }
    if (aborted) {
      plan.marks.forEach((mark, index) => {
        if (this.firedMarks[index] === true) return
        this.firedMarks[index] = true
        this.host.emit({ type: 'dealMark', key: mark.key, afterIndex: mark.afterIndex })
      })
    }
    this.host.showGrid(this.shown)
    this.glow.clear()
    this.flashes.clear()
    this.flashList = []
    this.plan = null
    this.input = null
    this.stopTicking()
    const resolve = this.resolve
    this.resolve = null
    resolve?.()
  }

  // ------------------------------------------------------------------ 예고·감속

  private drawTease(index: number): void {
    const tease = this.input?.tease?.find((entry) => entry.index === index)
    if (tease === undefined) return
    this.drawGlow(tease.positions, 0xfff6e0, 0.75)
  }

  private drawGlow(positions: readonly GridPosition[], color: number, alpha: number): void {
    this.glow.clear()
    const layout = this.host.layout()
    const card = cardLayout(layout.symbolSize)
    const radius = card.radius + 2
    for (const rect of positionRects(layout, positions)) {
      const x = rect.x + card.card.x - 2
      const y = rect.y + card.card.y - 2
      const w = card.card.w + 4
      const h = card.card.h + 4
      for (const [width, a] of [
        [9, 0.12],
        [5, 0.22],
        [2.5, 0.85],
      ] as const) {
        this.glow.roundRect(x, y, w, h, radius).stroke({ width, color, alpha: a * alpha })
      }
    }
  }

  private updateScatter(plan: RevealPlan, t: number): void {
    const scatter = plan.scatter
    if (scatter === null || this.scatterEnded) return
    if (!this.scatterStarted) {
      if (t < scatter.startMs) return
      this.scatterStarted = true
      this.host.emit({ type: 'dealTease', phase: 'start', kind: 'scatter', durationMs: Math.max(0, Math.round(scatter.endMs - scatter.startMs)) })
    }
    const ending = t >= scatter.endMs
    const phase = ((t - scatter.startMs) % SCATTER_PULSE_MS) / SCATTER_PULSE_MS
    const pulse = 1 + SCATTER_PULSE * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2))
    for (const state of this.states) {
      if (!state.done || state.revealedAtMs === null) continue
      const view = this.view(state)
      if (view === null) continue
      if (state.gold) view.scale.set(ending ? 1 : pulse)
      else view.tint = ending || state.revealedAtMs > scatter.startMs ? LIT_TINT : CARD_DIM_TINT
    }
    if (!ending) return
    this.scatterEnded = true
    if (scatter.outcome === 'hit' && !this.host.reducedMotion) {
      for (const state of this.states) if (state.gold && state.faceShown) this.flashList.push({ cell: state.cell, startMs: t })
    }
    this.host.emit({ type: 'dealTease', phase: 'end', kind: 'scatter', ...(scatter.outcome === null ? {} : { outcome: scatter.outcome }) })
  }

  private drawFlashes(t: number): void {
    if (this.flashList.length === 0) return
    this.flashList = this.flashList.filter((flash) => t - flash.startMs < FLASH_MS)
    this.flashes.clear()
    const layout = this.host.layout()
    const card = cardLayout(layout.symbolSize)
    for (const flash of this.flashList) {
      const reel = flash.cell % this.host.reels
      const row = Math.floor(flash.cell / this.host.reels)
      const [rect] = positionRects(layout, [[reel, row]])
      if (rect === undefined) continue
      const a = 0.85 * (1 - (t - flash.startMs) / FLASH_MS)
      this.flashes.roundRect(rect.x + card.card.x, rect.y + card.card.y, card.card.w, card.card.h, card.radius).fill({ color: 0xfff1c4, alpha: Math.max(0, a) })
    }
  }

  // ------------------------------------------------------------------ 천천히 열기

  private updateSqueeze(index: number, state: CellState, p: number): void {
    const view = this.view(state)
    if (this.squeeze === null || this.squeeze.index !== index) {
      if (view === null) {
        this.revealFace(state, performance.now() - this.t0)
        state.done = true
        return
      }
      const face = new Sprite(this.host.acquireFace(state.next))
      face.anchor.set(0.5)
      face.setSize(this.host.layout().symbolSize)
      const mask = new Graphics()
      const edge = new Graphics()
      face.mask = mask
      view.addChild(face, mask, edge)
      this.squeeze = { index, face, mask, edge, id: state.next, suit: false, started: true }
      this.host.emit({ type: 'dealSqueeze', phase: 'start' })
      const lit = this.input?.squeezePositions ?? []
      const litKeys = new Set(lit.map(([reel, row]) => `${reel}:${row}`))
      for (const other of this.states) {
        if (other === state || !other.done) continue
        const otherView = this.view(other)
        if (otherView !== null) otherView.tint = litKeys.has(`${other.reel}:${other.row}`) ? LIT_TINT : CARD_DIM_TINT
      }
      this.drawGlow([...lit, [state.reel, state.row]], 0xfff6e0, 1)
    }
    const squeeze = this.squeeze
    if (squeeze === null) return
    const size = this.host.layout().symbolSize
    const card = cardLayout(size)
    const top = card.card.y - size / 2
    const bottom = card.card.y + card.card.h - size / 2
    const lift = squeezeLift(p)
    const edgeY = bottom - (bottom - top) * lift
    squeeze.mask.clear().rect(-size / 2, edgeY, size, bottom - edgeY + 1).fill({ color: 0xffffff })
    squeeze.edge.clear()
    if (lift > 0 && lift < 1) {
      const left = card.card.x - size / 2
      squeeze.edge
        .rect(left, edgeY - 3, card.card.w, 3)
        .fill({ color: 0x0b1712, alpha: 0.35 })
        .rect(left, edgeY, card.card.w, 1.5)
        .fill({ color: 0xffffff, alpha: 0.7 })
    }
    if (!squeeze.suit && p >= SQUEEZE_SUIT_AT) {
      squeeze.suit = true
      this.host.emit({ type: 'dealSqueeze', phase: 'suit' })
    }
    if (p >= 1) {
      this.host.emit({ type: 'dealSqueeze', phase: 'rank' })
      this.endSqueeze(false)
      this.revealFace(state, performance.now() - this.t0)
      state.done = true
    }
  }

  private endSqueeze(cut: boolean): void {
    const squeeze = this.squeeze
    if (squeeze === null) return
    this.squeeze = null
    squeeze.face.mask = null
    squeeze.face.destroy()
    squeeze.mask.destroy()
    squeeze.edge.destroy()
    this.host.releaseFace(squeeze.id)
    this.glow.clear()
    for (const state of this.states) {
      const view = this.view(state)
      if (view !== null) {
        view.alpha = 1
        view.tint = LIT_TINT
      }
    }
    if (cut) {
      const state = this.states[squeeze.index]
      if (state !== undefined) {
        this.revealFace(state, performance.now() - this.t0)
        state.done = true
      }
    }
    this.host.emit({ type: 'dealSqueeze', phase: 'end' })
  }

  // ------------------------------------------------------------------ 금테

  private showGold(state: CellState): void {
    if (this.goldOn.has(state.cell)) return
    const view = this.view(state)
    if (view === null) return
    const sprite = this.goldPool.pop() ?? this.newGold()
    sprite.texture = this.host.gold()
    sprite.setSize(this.host.layout().symbolSize)
    sprite.visible = true
    view.addChild(sprite)
    this.goldOn.set(state.cell, sprite)
  }

  private newGold(): Sprite {
    this.goldCreated += 1
    const sprite = new Sprite()
    sprite.anchor.set(0.5)
    sprite.label = 'deal-gold'
    return sprite
  }

  private hideGold(cell: number): void {
    const sprite = this.goldOn.get(cell)
    if (sprite === undefined) return
    this.goldOn.delete(cell)
    sprite.removeFromParent()
    sprite.visible = false
    this.goldPool.push(sprite)
  }

  private returnAllGold(): void {
    for (const cell of [...this.goldOn.keys()]) this.hideGold(cell)
  }
}

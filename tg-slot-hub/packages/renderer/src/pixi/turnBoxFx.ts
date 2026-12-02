import { Container, Graphics, type Sprite, type Texture } from 'pixi.js'
import { gsap } from 'gsap'
import type { GridPosition, SymbolId } from '@tgslot/slot-engine'
import {
  CASCADE_DEBRIS_PER_CELL,
  MUTATION_PARTICLE_DISTANCE_RATIO,
  SYMBOL_FILL_RATIO,
  TOY_BOX_RIM_RATIO,
  TURN_ARROW_MS,
  TURN_THUD_RATIO,
} from '../constants.js'
import type { CascadePlanStep } from '../cascade.js'
import { lidOpenTimes, turnScale, type LidOpenTimes, type TurnStepDurations } from '../cascadeTurn.js'
import { cellPitch, symbolCenter, type Layout } from '../layout.js'
import { LayerSpritePool } from './spritePool.js'

/**
 * 돌아가는 장난감 상자(회전 연쇄) 무대.
 *
 * - 상자(`box`)는 릴 마스크 안 층에 산다. 피벗이 판 가운데라 상자째 90도 돌릴 수 있다.
 *   테두리·뚜껑은 코드로 그린다(네 변이 같아 몇 번 돌아도 위쪽 변이 뚜껑이다). 한 모서리의 별 표식만 회전을 따라 옮겨 간다.
 * - 단계 하나: 왼쪽 열부터 빛남 → 빠짐 → 상자 회전(`turnScale`로 외곽이 창을 넘지 않게) → 멈춤(털썩) → 낙하·리필
 *   → (한 바퀴면) 뚜껑이 열리고 열쇠가 떨어짐. 모든 움직임은 타임라인 하나라 STOP 압축은 배속 하나로 끝난다.
 * - 회전이 끝나는 tick에 상자를 0도로 되돌리고 장난감을 돌린 칸 좌표로 옮긴다(같은 tick이라 깜빡임이 없다).
 *   장난감은 옆으로 누운 채 옮겨지고 멈춤·낙하 동안 똑바로 선다.
 * - 모션 축소: 상자를 돌리지 않는다. «돌린 뒤 빈자리 판»으로 크로스페이드 + 모서리 ↻ 표식, 낙하는 짧게.
 *
 * 텍스처는 `TextureRegistry`·테마 소유라 여기서 파괴하지 않는다. 스프라이트는 풀, 그래픽은 무대가 끝날 때 파괴한다.
 */

const WOOD = 0xc98a4b
const WOOD_DARK = 0x5a3a22
const BRASS = 0xe2b64f
const CREAM = 0xfff4e0
const GLOW = 0xffd76a
const STAR = 0xffd76a
/** 단계 하나의 최악: 25칸 + 리필 25 + 열쇠 3. */
const SYMBOL_POOL_MAX = 64
const GLOW_POOL_MAX = 32
/** 뚜껑이 들릴 때 두 짝의 두께(칸 간격 대비). 얇은 띠는 프레임 테두리에 거의 가려져 판자 두께로 키워야 보인다. */
const LID_LIFT_RATIO = 0.42
/** 뚜껑 틈에서 쏟아지는 반짝임 수. */
const LID_SPARKS = 8

export type BoxTurnPhase = 'rattle' | 'tease' | 'start' | 'end' | 'lid' | 'keys'

export interface ToyBoxSceneOptions {
  /** 릴 마스크 안 층(릴 위). 상자가 여기 산다. */
  layer: Container
  /** 마스크 밖 파편 풀(창 가장자리에서 잘리지 않는다). */
  debris: LayerSpritePool
  textures: ReadonlyMap<SymbolId, Texture>
  spark: Texture
  getLayout: () => Layout
  reducedMotion: boolean
}

export interface TurnFxHandle {
  /** 남은 재생을 `ms` 안에 끝내도록 빨리 돌린다. 이미 그보다 짧으면 그대로 둔다. */
  compress(ms: number): void
  /** 타임라인을 끊고 꺼낸 스프라이트를 전부 돌려준다. 완료 콜백은 부르지 않는다. */
  release(): void
}

export interface TurnFxCallbacks {
  onPhase: (phase: BoxTurnPhase, cells?: readonly GridPosition[]) => void
  onComplete: () => void
}

export class ToyBoxScene {
  private readonly box = new Container()
  private readonly floor = new Graphics()
  private readonly glowLayer = new Container()
  private readonly symbolLayer = new Container()
  private readonly rim = new Graphics()
  private readonly lidLeft = new Graphics()
  private readonly lidRight = new Graphics()
  private readonly arrow = new Graphics()
  private readonly spin = new Graphics()
  private readonly symbols: LayerSpritePool
  private readonly glows: LayerSpritePool
  private readonly timelines = new Set<gsap.core.Timeline>()
  /** 지금까지 돈 4분의 1 바퀴 수. 별 표식이 붙은 모서리를 정한다(상자를 0도로 되돌려도 표식은 제자리). */
  private quarter = 0
  private destroyed = false

  constructor(private readonly options: ToyBoxSceneOptions) {
    this.symbols = new LayerSpritePool(this.symbolLayer, SYMBOL_POOL_MAX)
    this.glows = new LayerSpritePool(this.glowLayer, GLOW_POOL_MAX)
    this.floor.alpha = 0
    this.box.addChild(this.floor, this.glowLayer, this.symbolLayer, this.rim, this.lidLeft, this.lidRight)
    this.arrow.visible = false
    this.spin.visible = false
    options.layer.addChild(this.box, this.arrow, this.spin)
    this.layout()
  }

  /** 레이아웃이 바뀌면 피벗·테두리·뚜껑·화살표를 다시 그린다. */
  layout(): void {
    if (this.destroyed) return
    const layout = this.options.getLayout()
    const area = layout.reelArea
    const cx = area.x + area.width / 2
    const cy = area.y + area.height / 2
    this.box.pivot.set(cx, cy)
    this.box.position.set(cx, cy)
    this.box.rotation = 0
    this.box.scale.set(1)
    const band = Math.max(3, layout.symbolSize * TOY_BOX_RIM_RATIO)
    const radius = band * 1.2

    this.floor.clear()
    this.floor.roundRect(area.x, area.y, area.width, area.height, radius).fill({ color: WOOD_DARK, alpha: 0.35 })
    this.floor.roundRect(area.x + band, area.y + band, area.width - band * 2, area.height - band * 2, radius * 0.6).fill({ color: CREAM, alpha: 0.18 })

    this.drawRim(layout, band, radius)

    // 뚜껑: 위쪽 변을 두 짝으로. 경첩은 바깥 끝이고, 창 밖은 마스크에 잘리므로 상자 안쪽(아래)으로 젖혀 열린다.
    const half = area.width / 2
    this.lidLeft.clear()
    this.lidLeft.rect(0, 0, half, band).fill({ color: WOOD })
    this.lidLeft.rect(0, band * 0.62, half, band * 0.38).fill({ color: WOOD_DARK, alpha: 0.55 })
    this.lidLeft.pivot.set(0, 0)
    this.lidLeft.position.set(area.x, area.y)
    this.lidLeft.rotation = 0
    this.lidLeft.scale.set(1)
    this.lidRight.clear()
    this.lidRight.rect(-half, 0, half, band).fill({ color: WOOD })
    this.lidRight.rect(-half, band * 0.62, half, band * 0.38).fill({ color: WOOD_DARK, alpha: 0.55 })
    this.lidRight.position.set(area.x + area.width, area.y)
    this.lidRight.rotation = 0
    this.lidRight.scale.set(1)

    // 회전 직후 «▶»: 길은 늘 화면 왼쪽 열부터다.
    const size = layout.symbolSize * 0.22
    this.arrow.clear()
    this.arrow.poly([0, -size, size * 1.1, 0, 0, size]).fill({ color: CREAM }).stroke({ color: WOOD_DARK, width: 2 })
    this.arrow.position.set(area.x + band + size * 0.4, cy)

    // 모션 축소의 ↻ 표식(상자 오른쪽 위 모서리).
    const r = layout.symbolSize * 0.2
    this.spin.clear()
    this.spin.circle(0, 0, r * 1.25).fill({ color: WOOD_DARK, alpha: 0.75 })
    this.spin.arc(0, 0, r * 0.7, -Math.PI * 0.9, Math.PI * 0.55).stroke({ color: CREAM, width: Math.max(2, r * 0.22) })
    this.spin.poly([r * 0.25, r * 0.55, r * 0.95, r * 0.75, r * 0.55, r * 0.05]).fill({ color: CREAM })
    this.spin.position.set(area.x + area.width - r * 1.6, area.y + r * 1.6)
  }

  private drawRim(layout: Layout, band: number, radius: number): void {
    const area = layout.reelArea
    this.rim.clear()
    // 위쪽 변은 뚜껑(두 짝)이 그린다. 테두리는 나머지 세 변이다.
    const line = Math.max(1, band * 0.3)
    this.rim.rect(area.x, area.y, band, area.height).fill({ color: WOOD })
    this.rim.rect(area.x + area.width - band, area.y, band, area.height).fill({ color: WOOD })
    this.rim.rect(area.x, area.y + area.height - band, area.width, band).fill({ color: WOOD })
    this.rim.rect(area.x + band, area.y + band, line, area.height - band * 2).fill({ color: WOOD_DARK, alpha: 0.6 })
    this.rim.rect(area.x + area.width - band - line, area.y + band, line, area.height - band * 2).fill({ color: WOOD_DARK, alpha: 0.6 })
    this.rim.rect(area.x + band, area.y + area.height - band - line, area.width - band * 2, line).fill({ color: WOOD_DARK, alpha: 0.6 })
    void radius
    const corners: [number, number][] = [
      [area.x + band / 2, area.y + band / 2],
      [area.x + area.width - band / 2, area.y + band / 2],
      [area.x + area.width - band / 2, area.y + area.height - band / 2],
      [area.x + band / 2, area.y + area.height - band / 2],
    ]
    for (const [x, y] of corners) this.rim.circle(x, y, band * 0.85).fill({ color: BRASS }).stroke({ color: WOOD_DARK, width: 1 })
    // 별 표식: 처음엔 왼쪽 위, 시계 방향으로 한 번 돌 때마다 다음 모서리로.
    const [sx, sy] = corners[this.quarter % 4] as [number, number]
    const outer = band * 1.6
    const inner = outer * 0.45
    const points: number[] = []
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5
      const r = i % 2 === 0 ? outer : inner
      points.push(sx + Math.cos(angle) * r, sy + Math.sin(angle) * r)
    }
    this.rim.poly(points).fill({ color: STAR }).stroke({ color: WOOD_DARK, width: 1 })
  }

  /**
   * 회전 단계 하나를 재생한다. 시작 tick에 `gridBefore`를 풀 스프라이트로 세운다(호출부가 같은 tick에 릴을 감춘다).
   * 끝나면 `onComplete` — 호출부가 같은 tick에 `gridAfter`를 확정하고 `release`한다.
   */
  play(step: CascadePlanStep, d: TurnStepDurations, callbacks: TurnFxCallbacks): TurnFxHandle {
    const turn = step.turn
    const layout = this.options.getLayout()
    const reduced = this.options.reducedMotion
    const size = layout.symbolSize * SYMBOL_FILL_RATIO
    const pitch = cellPitch(layout)
    const n = step.gridBefore.length
    const live: Sprite[] = []
    const liveGlows: Sprite[] = []
    const liveDebris: Sprite[] = []
    const s = (ms: number): number => ms / 1000

    const place = (symbol: SymbolId, reel: number, row: number): Sprite | null => {
      const texture = this.options.textures.get(symbol)
      if (texture === undefined) return null
      const sprite = this.symbols.acquire(texture)
      sprite.setSize(size)
      const center = symbolCenter(layout, reel, row)
      sprite.position.set(center.x, center.y)
      live.push(sprite)
      return sprite
    }

    const byCell = new Map<string, Sprite>()
    step.gridBefore.forEach((line, row) => {
      line.forEach((symbol, reel) => {
        const sprite = place(symbol, reel, row)
        if (sprite !== null) byCell.set(`${reel}:${row}`, sprite)
      })
    })

    const tHighlight = 0
    const tPop = d.highlightMs
    const tTurn = tPop + d.popMs
    const tPause = tTurn + d.turnMs
    const tDrop = tPause + d.pauseMs
    const tLap = tDrop + d.dropMs

    const timeline = gsap.timeline({
      onComplete: () => {
        this.timelines.delete(timeline)
        callbacks.onComplete()
      },
    })
    this.timelines.add(timeline)
    timeline.to({}, { duration: s(d.totalMs) }, 0)

    // ---- 강조: 맞은 칸이 왼쪽 열부터 차례로 빛난다(당첨 선 없음). 뚜껑이 덜컹거리면 이 단계 끝에 열쇠가 실제로 떨어진다.
    const removed = new Set(step.removed.map(([reel, row]) => `${reel}:${row}`))
    const hitMs = Math.max(1, d.highlightMs * 0.45)
    for (const cell of turn?.sweep ?? step.removed.map(([reel, row]) => ({ reel, row, order: reel }))) {
      const sprite = byCell.get(`${cell.reel}:${cell.row}`)
      const at = tHighlight + cell.order * d.sweepMs
      const glow = this.glows.acquire(this.options.spark)
      const center = symbolCenter(layout, cell.reel, cell.row)
      glow.position.set(center.x, center.y)
      glow.setSize(layout.symbolSize * 1.15)
      glow.tint = GLOW
      glow.alpha = 0
      liveGlows.push(glow)
      timeline.to(glow, { alpha: 0.85, duration: s(Math.min(120, hitMs)), ease: 'power1.out' }, s(at))
      timeline.to(glow, { alpha: 0, duration: s(Math.max(1, d.popMs)), ease: 'power1.in' }, s(tPop))
      if (sprite !== undefined && !reduced && d.highlightMs > 0) {
        const base = sprite.scale.x
        timeline.to(sprite.scale, { x: base * 1.12, y: base * 1.12, duration: s(hitMs / 2), ease: 'sine.inOut', yoyo: true, repeat: 1 }, s(at))
      }
    }
    if (turn?.lidRattle === true && !reduced && d.highlightMs > 0) {
      timeline.call(() => callbacks.onPhase('rattle'), [], s(tHighlight + d.highlightMs * 0.35))
      // 덜컹: 뚜껑 두 짝이 제자리에서 살짝 들썩인다(판을 가로지르는 선처럼 보이지 않게 아주 작게).
      const wiggle = s(Math.max(40, d.highlightMs * 0.1))
      const lift = Math.max(2, layout.symbolSize * 0.04)
      const y0 = this.lidLeft.position.y
      for (let i = 0; i < 2; i += 1) {
        const at = s(tHighlight + d.highlightMs * (0.35 + i * 0.25))
        timeline.to(this.lidLeft, { y: y0 - lift, rotation: -0.03, duration: wiggle, ease: 'power2.out', yoyo: true, repeat: 1 }, at)
        timeline.to(this.lidRight, { y: y0 - lift, rotation: 0.03, duration: wiggle, ease: 'power2.out', yoyo: true, repeat: 1 }, at)
      }
    }

    // ---- 빠짐: «뽁» 팝 + 파편.
    for (const key of removed) {
      const sprite = byCell.get(key)
      if (sprite === undefined) continue
      if (d.popMs > 0) {
        timeline.to(sprite.scale, { x: 0, y: 0, duration: s(d.popMs), ease: 'back.in(2)' }, s(tPop))
        timeline.to(sprite, { alpha: 0, duration: s(d.popMs), ease: 'power1.in' }, s(tPop))
      } else {
        timeline.set(sprite, { visible: false }, s(tPop))
      }
    }
    if (!reduced && d.popMs > 0) {
      const distance = layout.symbolSize * MUTATION_PARTICLE_DISTANCE_RATIO
      for (const [reel, row] of step.removed) {
        const center = symbolCenter(layout, reel, row)
        for (let i = 0; i < CASCADE_DEBRIS_PER_CELL; i += 1) {
          const angle = (Math.PI * 2 * i) / CASCADE_DEBRIS_PER_CELL + (reel * 7 + row * 3) * 0.21
          const spark = this.options.debris.acquire(this.options.spark)
          spark.tint = i % 2 === 0 ? GLOW : CREAM
          spark.position.set(center.x, center.y)
          spark.setSize(layout.symbolSize * (0.12 + (i % 3) * 0.05))
          spark.visible = false
          liveDebris.push(spark)
          timeline.set(spark, { visible: true }, s(tPop))
          timeline.to(
            spark,
            {
              x: center.x + Math.cos(angle) * distance,
              y: center.y + Math.sin(angle) * distance + layout.symbolSize * 0.2,
              alpha: 0,
              duration: s(d.popMs + d.turnMs * 0.5),
              ease: 'power2.out',
            },
            s(tPop),
          )
        }
      }
    }

    // ---- 회전. 남는 장난감 스프라이트(돌리기 전 칸 → 돌린 뒤 칸)를 이어 쓴다.
    const moves = turn?.moves ?? []
    const keptSprites = new Map<string, Sprite>()
    const dir = turn?.dir
    if (dir !== undefined) {
      timeline.call(() => callbacks.onPhase('start'), [], s(tTurn))
      const quarter = dir === 'cw' ? Math.PI / 2 : -Math.PI / 2
      if (!reduced) {
        const state = { theta: 0 }
        timeline.to(this.floor, { alpha: 1, duration: s(Math.min(80, d.turnMs * 0.3)) }, s(tTurn))
        timeline.to(
          state,
          {
            theta: quarter,
            duration: s(d.turnMs),
            ease: 'sine.inOut',
            onUpdate: () => {
              this.box.rotation = state.theta
              this.box.scale.set(turnScale(state.theta))
            },
          },
          s(tTurn),
        )
        timeline.to(this.floor, { alpha: 0, duration: s(Math.max(1, d.pauseMs)) }, s(tPause))
      }
      // 회전이 끝나는 tick: 상자를 0도로 되돌리고 장난감을 돌린 칸으로 옮긴다(눈에는 같은 자리). 표식은 다음 모서리로.
      timeline.call(
        () => {
          this.box.rotation = 0
          this.box.scale.set(1)
          this.quarter = (this.quarter + (dir === 'cw' ? 1 : 3)) % 4
          this.drawRim(layout, Math.max(3, layout.symbolSize * TOY_BOX_RIM_RATIO), Math.max(3, layout.symbolSize * TOY_BOX_RIM_RATIO) * 1.2)
          for (const move of moves) {
            if (move.refill || move.source === undefined) continue
            const old = byCell.get(`${move.source[0]}:${move.source[1]}`)
            if (old === undefined) continue
            if (reduced) {
              old.visible = false
              continue
            }
            const center = symbolCenter(layout, move.reel, move.fromRow)
            old.position.set(center.x, center.y)
            old.rotation += quarter
          }
          callbacks.onPhase('end')
        },
        [],
        s(tPause),
      )
      if (reduced) {
        // 크로스페이드: 지금 판은 사라지고 돌린 뒤 빈자리 판이 나타난다.
        for (const sprite of byCell.values()) timeline.to(sprite, { alpha: 0, duration: s(d.turnMs) }, s(tTurn))
        // ↻ 표식 약 0.3초. 단계 길이를 늘리지 않게 남은 시간 안에서 접는다.
        const markMs = Math.max(1, Math.min(300, d.totalMs - tTurn))
        timeline.set(this.spin, { visible: true, alpha: 1 }, s(tTurn))
        timeline.to(this.spin, { alpha: 0, duration: s(markMs * 0.8), ease: 'power1.in' }, s(tTurn + markMs * 0.2))
        timeline.set(this.spin, { visible: false }, s(tTurn + markMs))
      }
    }
    for (const move of moves) {
      if (move.refill || move.source === undefined) continue
      if (reduced && dir !== undefined) {
        const sprite = place(move.symbol, move.reel, move.fromRow)
        if (sprite === null) continue
        sprite.alpha = 0
        timeline.to(sprite, { alpha: 1, duration: s(d.turnMs) }, s(tTurn))
        keptSprites.set(`${move.reel}:${move.fromRow}`, sprite)
      } else {
        const sprite = byCell.get(`${move.source[0]}:${move.source[1]}`)
        if (sprite !== undefined) keptSprites.set(`${move.reel}:${move.fromRow}`, sprite)
      }
    }

    // ---- 멈춤: 회전 끝 «탁» + 제자리 장난감 털썩, 누운 장난감은 똑바로 선다.
    if (!reduced && dir !== undefined) {
      const thud = layout.symbolSize * TURN_THUD_RATIO
      for (const move of moves) {
        if (move.refill) continue
        const sprite = keptSprites.get(`${move.reel}:${move.fromRow}`)
        if (sprite === undefined) continue
        timeline.to(sprite, { rotation: 0, duration: s(Math.max(1, d.pauseMs + d.dropMs * 0.6)), ease: 'back.out(1.6)' }, s(tPause))
        if (move.fromRow === move.toRow && d.pauseMs > 0) {
          const y = symbolCenter(layout, move.reel, move.toRow).y
          timeline.to(sprite, { y: y + thud, duration: s(d.pauseMs * 0.45), ease: 'power2.in' }, s(tPause))
          timeline.to(sprite, { y, duration: s(d.pauseMs * 0.55), ease: 'power2.out' }, s(tPause + d.pauseMs * 0.45))
        }
      }
      if (d.pauseMs > 0) {
        const arrowMs = Math.min(TURN_ARROW_MS, d.totalMs - tPause)
        timeline.set(this.arrow, { visible: true, alpha: 1 }, s(tPause))
        timeline.to(this.arrow, { alpha: 0, duration: s(arrowMs * 0.4), ease: 'power1.in' }, s(tPause + arrowMs * 0.6))
        timeline.set(this.arrow, { visible: false }, s(tPause + arrowMs))
      }
    }

    // ---- 낙하·리필. 스캐터 2장 기대 연출이면 남은 스캐터가 맥동한다(낙하 길이는 계획이 이미 늘렸다).
    if (turn?.scatterTease === true) timeline.call(() => callbacks.onPhase('tease'), [], s(tDrop))
    const moveMs = Math.max(1, d.dropMs - d.staggerMs * Math.max(0, n - 1))
    const finalByCell = new Map<string, Sprite>()
    for (const move of moves) {
      const sprite = move.refill ? place(move.symbol, move.reel, move.fromRow) : keptSprites.get(`${move.reel}:${move.fromRow}`)
      if (sprite === null || sprite === undefined) continue
      if (move.refill) {
        // 리필은 돌린 뒤 판 좌표다. 상자가 도는 동안 상자와 함께 돌아 창 안으로 들어오지 않게 회전이 끝난 뒤에 꺼낸다.
        sprite.visible = false
        timeline.set(sprite, { visible: true }, s(tPause))
      }
      finalByCell.set(`${move.reel}:${move.toRow}`, sprite)
      if (turn?.scatterTease === true && !reduced && !move.refill && move.symbol === turn.scatter) {
        timeline.to(sprite.scale, { x: sprite.scale.x * 1.12, y: sprite.scale.y * 1.12, duration: s(d.dropMs / 4), yoyo: true, repeat: 1, ease: 'sine.inOut' }, s(tDrop))
      }
      if (move.refill && reduced) sprite.alpha = 0
      if (move.fromRow === move.toRow) continue
      const to = symbolCenter(layout, move.reel, move.toRow)
      const at = s(tDrop + move.reel * d.staggerMs)
      timeline.to(sprite, { y: to.y, duration: s(moveMs), ease: 'power2.in' }, at)
      if (move.refill && reduced) timeline.to(sprite, { alpha: 1, duration: s(moveMs) }, at)
    }

    // ---- 한 바퀴: 뚜껑이 열리고 열쇠가 위에서 떨어져 «딸깍» 박힌다(서버 `wildDrop` 칸 그대로).
    const drop = turn?.wildDrop
    if (drop !== null && drop !== undefined && d.lapMs > 0) {
      const lid = lidOpenTimes(d.lapMs, reduced)
      timeline.call(() => callbacks.onPhase('lid', drop.cells), [], s(tLap))
      this.playLidOpen(timeline, layout, lid, tLap, liveDebris)
      const fallMs = Math.max(1, d.lapMs - lid.keysAtMs)
      const fallAt = tLap + lid.keysAtMs
      for (const [reel, row] of drop.cells) {
        const texture = this.options.textures.get(drop.symbol)
        if (texture === undefined) continue
        const key = this.symbols.acquire(texture)
        // 풀에서 꺼낸 스프라이트는 층 안 옛 자리에 있다. 열쇠는 장난감 위에 떨어져야 하니 맨 위로 올린다.
        this.symbolLayer.addChild(key)
        key.setSize(size)
        live.push(key)
        const to = symbolCenter(layout, reel, row)
        const top = layout.reelArea.y - pitch * 0.6
        key.position.set(to.x, reduced ? to.y : top)
        key.visible = false
        timeline.set(key, { visible: true, alpha: reduced ? 0 : 1 }, s(fallAt))
        if (reduced) timeline.to(key, { alpha: 1, duration: s(fallMs) }, s(fallAt))
        else timeline.to(key, { y: to.y, duration: s(fallMs * 0.8), ease: 'bounce.out' }, s(fallAt))
        // 열쇠가 박히는 칸의 장난감은 열쇠에 자리를 내준다.
        const under = finalByCell.get(`${reel}:${row}`)
        if (under !== undefined) timeline.to(under, { alpha: 0, duration: s(fallMs * 0.3) }, s(fallAt + fallMs * 0.5))
      }
      timeline.call(() => callbacks.onPhase('keys', drop.cells), [], s(fallAt + fallMs * 0.8))
    }

    let released = false
    return {
      compress: (ms: number): void => {
        if (released) return
        const remaining = (timeline.duration() - timeline.time()) * 1000
        const scale = remaining / Math.max(1, ms)
        if (scale > timeline.timeScale()) timeline.timeScale(scale)
      },
      release: (): void => {
        if (released) return
        released = true
        timeline.kill()
        this.timelines.delete(timeline)
        this.box.rotation = 0
        this.box.scale.set(1)
        this.floor.alpha = 0
        for (const lid of [this.lidLeft, this.lidRight]) {
          lid.rotation = 0
          lid.scale.set(1)
          lid.alpha = 1
          lid.position.y = layout.reelArea.y
        }
        this.lidLeft.position.x = layout.reelArea.x
        this.lidRight.position.x = layout.reelArea.x + layout.reelArea.width
        this.arrow.visible = false
        this.spin.visible = false
        for (const sprite of live) this.symbols.release(sprite)
        for (const sprite of liveGlows) this.glows.release(sprite)
        for (const sprite of liveDebris) this.options.debris.release(sprite)
      },
    }
  }

  /**
   * 뚜껑 열림(한 바퀴, 0.4초 안): 걸쇠가 번쩍이며 위쪽 변 두 짝이 두꺼워졌다가(들림) 좌우로 밀려 창 밖으로 열리고,
   * 벌어진 틈으로 따뜻한 빛과 반짝임이 쏟아진다 → 그 틈으로 열쇠가 떨어진다 → 두 짝이 미끄러져 닫힌다.
   * 두 짝은 늘 수평 띠라 판을 가로지르는 사선이 생기지 않는다. 모션 축소: 움직임 없이 두 짝이 흐려졌다 돌아오고 빛만 잠깐.
   * 빛·반짝임은 파편 풀(릴 마스크 밖, 프레임 아래)에서 꺼내 단계 손잡이가 함께 반납한다.
   */
  private playLidOpen(timeline: gsap.core.Timeline, layout: Layout, t: LidOpenTimes, at: number, liveDebris: Sprite[]): void {
    const s = (ms: number): number => ms / 1000
    const area = layout.reelArea
    const pitch = cellPitch(layout)
    const cx = area.x + area.width / 2
    const band = Math.max(3, layout.symbolSize * TOY_BOX_RIM_RATIO)
    const reduced = this.options.reducedMotion
    const take = (tint: number): Sprite => {
      const sprite = this.options.debris.acquire(this.options.spark)
      sprite.tint = tint
      sprite.blendMode = 'add'
      sprite.alpha = 0
      liveDebris.push(sprite)
      return sprite
    }

    // 빛: 위쪽 변 가운데서 아래로 퍼지는 둥근 빛 한 장. 창 위로 넘친 부분은 프레임 그림이 가린다.
    const light = take(GLOW)
    light.position.set(cx, area.y + pitch * 0.1)
    light.setSize(area.width * 0.75, pitch * 1.3)
    timeline.to(light, { alpha: reduced ? 0.6 : 0.95, duration: s(Math.max(1, t.openMs)), ease: 'power2.out' }, s(at))
    timeline.to(light, { alpha: 0, duration: s(Math.max(1, t.lightOutMs - t.openMs)), ease: 'power1.in' }, s(at + t.openMs))

    if (reduced) {
      for (const lid of [this.lidLeft, this.lidRight]) {
        timeline.to(lid, { alpha: 0.25, duration: s(Math.max(1, t.openMs)) }, s(at))
        timeline.to(lid, { alpha: 1, duration: s(Math.max(1, t.closeMs)) }, s(at + t.closeAtMs))
      }
      return
    }

    // 걸쇠: 가운데 이음매가 번쩍인다.
    const latch = take(CREAM)
    latch.position.set(cx, area.y + band)
    latch.setSize(layout.symbolSize * 0.7)
    timeline.to(latch, { alpha: 1, duration: s(Math.max(1, t.liftMs)), ease: 'power2.out' }, s(at))
    timeline.to(latch, { alpha: 0, duration: s(Math.max(1, t.openMs - t.liftMs)), ease: 'power1.in' }, s(at + t.liftMs))

    // 들림 → 좌우로 열림(창 밖은 마스크에 잘린다) → 닫힘.
    const half = area.width / 2
    const liftScale = Math.max(1, (pitch * LID_LIFT_RATIO) / band)
    const slide = s(Math.max(1, t.openMs - t.liftMs))
    const close = s(Math.max(1, t.closeMs))
    for (const lid of [this.lidLeft, this.lidRight]) {
      timeline.to(lid.scale, { y: liftScale, duration: s(Math.max(1, t.liftMs)), ease: 'back.out(2)' }, s(at))
      timeline.to(lid.scale, { y: 1, duration: close, ease: 'power2.out' }, s(at + t.closeAtMs))
    }
    timeline.to(this.lidLeft, { x: area.x - half, duration: slide, ease: 'power2.in' }, s(at + t.liftMs))
    timeline.to(this.lidRight, { x: area.x + area.width + half, duration: slide, ease: 'power2.in' }, s(at + t.liftMs))
    timeline.to(this.lidLeft, { x: area.x, duration: close, ease: 'power2.out' }, s(at + t.closeAtMs))
    timeline.to(this.lidRight, { x: area.x + area.width, duration: close, ease: 'power2.out' }, s(at + t.closeAtMs))

    // 틈에서 쏟아지는 반짝임 — 열쇠와 같은 아래 방향, 부채꼴로 퍼진다.
    for (let i = 0; i < LID_SPARKS; i += 1) {
      const spread = (i / (LID_SPARKS - 1)) * 2 - 1
      const spark = take(i % 2 === 0 ? GLOW : CREAM)
      spark.position.set(cx + spread * pitch * 0.2, area.y + band)
      spark.setSize(layout.symbolSize * (0.1 + (i % 3) * 0.04))
      spark.visible = false
      timeline.set(spark, { visible: true, alpha: 1 }, s(at + t.liftMs))
      timeline.to(
        spark,
        { x: cx + spread * pitch * 1.4, y: area.y + pitch * (0.55 + (i % 3) * 0.2), alpha: 0, duration: s(Math.max(1, t.lightOutMs - t.liftMs)), ease: 'power2.out' },
        s(at + t.liftMs),
      )
    }
  }

  /** 진행 중인 단계를 끊는다(새 스핀·해제). 스프라이트 반납은 각 단계 손잡이가 한다. */
  clear(): void {
    for (const timeline of this.timelines) timeline.kill()
    this.timelines.clear()
    this.box.rotation = 0
    this.box.scale.set(1)
  }

  get stats(): { sprites: number; pooled: number; glows: number; timelines: number } {
    return { sprites: this.symbols.live, pooled: this.symbols.size, glows: this.glows.live, timelines: this.timelines.size }
  }

  destroy(): void {
    if (this.destroyed) return
    this.clear()
    this.destroyed = true
    this.symbols.clear()
    this.glows.clear()
    this.box.removeFromParent()
    this.arrow.removeFromParent()
    this.spin.removeFromParent()
    this.box.destroy({ children: true })
    this.arrow.destroy()
    this.spin.destroy()
  }
}

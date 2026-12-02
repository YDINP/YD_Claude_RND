import { Container, Rectangle, Sprite, Texture, type Ticker } from 'pixi.js'
import type { StageProp, StagePropShape } from '@tgslot/game-sdk'
import {
  createPropFrame,
  planStageProps,
  seededRandom,
  stagePropFrame,
  STAGE_PROP_CELL_PX,
  type StagePropPlan,
  type StagePropRects,
} from '../stageProps.js'
import type { TextureRegistry } from '../textureRegistry.js'
import { createCanvasTexture } from './textures.js'

/**
 * 대기 화면 무대 소품 층(POLISH_SPEC T8). 계획은 `stageProps.ts`(순수), 여기는 그리기만 한다.
 *
 * 메모리: 캔버스 텍스처 1장(64×32, 본 모양·보조 모양 두 칸)과 스프라이트 최대 24개를 처음에 만들어 끝까지 재사용한다.
 * 움직임은 `ticker` 콜백 하나가 매 프레임 같은 출력 객체에 계산해 옮긴다(입자마다 트윈을 만들지 않는다, 프레임당 할당 0).
 * 탭이 숨으면 Pixi 티커가 rAF를 따라 멈춘다.
 */
export class StagePropLayer {
  readonly container = new Container()
  private readonly frames: { main: Texture; accent: Texture }
  private readonly atlas: Texture
  private readonly sprites: Sprite[] = []
  private readonly out = createPropFrame()
  private plan: StagePropPlan | null = null
  private elapsed = 0
  private destroyed = false

  private readonly tick = (ticker: Ticker): void => {
    const plan = this.plan
    if (plan === null) return
    this.elapsed += ticker.deltaMS
    const out = this.out
    for (let i = 0; i < plan.sprites.length; i += 1) {
      const sprite = this.sprites[i]
      if (sprite === undefined) continue
      stagePropFrame(plan, i, this.elapsed, out)
      sprite.position.set(out.x, out.y)
      sprite.rotation = out.rotation
      sprite.alpha = out.alpha
      sprite.width = out.width
      sprite.height = out.height
    }
  }

  constructor(
    private readonly spec: StageProp,
    registry: TextureRegistry,
    private readonly ticker: Ticker,
    private readonly seed: number,
  ) {
    const cell = STAGE_PROP_CELL_PX
    const accentShape: StagePropShape = spec.accent?.shape ?? spec.shape
    this.atlas = createCanvasTexture(cell * 2, cell, (ctx) => {
      paintShape(ctx, spec.shape, 0, cell)
      paintShape(ctx, accentShape, cell, cell)
    }, registry)
    this.frames = {
      main: new Texture({ source: this.atlas.source, frame: new Rectangle(0, 0, cell, cell) }),
      accent: new Texture({ source: this.atlas.source, frame: new Rectangle(cell, 0, cell, cell) }),
    }
    this.container.eventMode = 'none'
    this.ticker.add(this.tick)
  }

  /** 레이아웃이 바뀔 때 다시 배치한다. 스프라이트는 처음 만든 것을 다시 쓴다. */
  layout(rects: StagePropRects): void {
    if (this.destroyed) return
    this.plan = planStageProps(this.spec, rects, seededRandom(this.seed))
    const plan = this.plan
    const needed = plan === null ? 0 : plan.sprites.length
    while (this.sprites.length < needed) {
      const sprite = new Sprite(this.frames.main)
      this.sprites.push(sprite)
      this.container.addChild(sprite)
    }
    this.sprites.forEach((sprite, i) => {
      const s = plan?.sprites[i]
      sprite.visible = s !== undefined
      if (s === undefined) return
      sprite.texture = s.cell === 'accent' ? this.frames.accent : this.frames.main
      // 빛기둥·원뿔은 꼭대기를 기준점으로 늘이고 돌린다. 나머지는 가운데.
      if (s.motion === 'beam' || s.motion === 'cone') sprite.anchor.set(0.5, 0)
      else sprite.anchor.set(0.5)
      sprite.tint = this.spec.colors[s.color] ?? this.spec.colors[0] ?? '#ffffff'
      sprite.alpha = 0
    })
  }

  get stats(): { sprites: number; textures: number } {
    return { sprites: this.destroyed ? 0 : this.sprites.length, textures: this.destroyed ? 0 : 1 }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.ticker.remove(this.tick)
    this.plan = null
    this.container.destroy({ children: true })
    this.sprites.length = 0
    // 아틀라스 원본은 렌더러 장부(`registry`)가 파괴한다. 잘라 본 칸만 버린다.
    this.frames.main.destroy(false)
    this.frames.accent.destroy(false)
  }
}

/** 모양 하나를 흰색 계열로 칠한다(색은 스프라이트 tint가 입힌다). 칸 왼쪽 위가 (ox, 0). */
function paintShape(ctx: CanvasRenderingContext2D, shape: StagePropShape, ox: number, size: number): void {
  const c = size / 2
  ctx.save()
  ctx.translate(ox, 0)
  switch (shape) {
    case 'petal': {
      const g = ctx.createLinearGradient(0, 4, 0, size - 4)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, 'rgba(255,255,255,0.75)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(c, 3)
      ctx.bezierCurveTo(size - 4, 8, size - 6, size - 6, c, size - 3)
      ctx.bezierCurveTo(6, size - 6, 4, 8, c, 3)
      ctx.fill()
      break
    }
    case 'flake': {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.2
      ctx.lineCap = 'round'
      for (let k = 0; k < 6; k += 1) {
        const a = (k * Math.PI) / 3
        const ex = c + Math.cos(a) * (c - 3)
        const ey = c + Math.sin(a) * (c - 3)
        ctx.beginPath()
        ctx.moveTo(c, c)
        ctx.lineTo(ex, ey)
        ctx.stroke()
      }
      break
    }
    case 'bubble': {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(c, c, c - 3, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.18)'
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.beginPath()
      ctx.arc(c - 5, c - 5, 3, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'tumbleweed': {
      // 마른 덤불 공: 같은 중심 타원만 겹치면 속 빈 고리로 보인다(통합 QA 2차) — 중심을 흩뜨린 짧은 곡선 가지를
      // 여러 겹 얹고 속을 옅게 채운다. 결정론(고정 수열)이라 매번 같은 그림이다.
      const r = c - 3
      ctx.fillStyle = 'rgba(255,255,255,0.16)'
      ctx.beginPath()
      ctx.arc(c, c, r * 0.82, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineCap = 'round'
      for (let k = 0; k < 30; k += 1) {
        const a = k * 2.399963
        const d = r * (0.12 + 0.3 * ((k * 7) % 10) / 10)
        const rr = r * (0.38 + 0.5 * ((k * 3) % 10) / 10)
        const start = a * 1.7
        ctx.lineWidth = k % 3 === 0 ? 1.8 : 1.1
        ctx.beginPath()
        ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, Math.min(rr, r - d), start, start + 1.1 + (k % 4) * 0.35)
        ctx.stroke()
      }
      break
    }
    case 'cone': {
      const g = ctx.createLinearGradient(0, 0, 0, size)
      g.addColorStop(0, 'rgba(255,255,255,0.9)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(c - 1.5, 0)
      ctx.lineTo(c + 1.5, 0)
      ctx.lineTo(size, size)
      ctx.lineTo(0, size)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'beam': {
      const g = ctx.createLinearGradient(0, 0, size, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.5, 'rgba(255,255,255,0.9)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
      const v = ctx.createLinearGradient(0, 0, 0, size)
      v.addColorStop(0, 'rgba(0,0,0,0)')
      v.addColorStop(1, 'rgba(0,0,0,1)')
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = v
      ctx.fillRect(0, 0, size, size)
      ctx.globalCompositeOperation = 'source-over'
      break
    }
    case 'bulb':
    case 'ember':
    case 'dot':
    default: {
      const core = shape === 'bulb' ? 0.32 : shape === 'ember' ? 0.18 : 0.22
      const g = ctx.createRadialGradient(c, c, 0, c, c, c)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(core, 'rgba(255,255,255,0.95)')
      g.addColorStop(0.55, 'rgba(255,255,255,0.35)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
      break
    }
  }
  ctx.restore()
}

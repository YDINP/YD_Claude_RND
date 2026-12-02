import { Container, Sprite, type Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { ObjectPool, type PoolStats } from '../pool.js'
import type { TextureRegistry } from '../textureRegistry.js'
import { createCanvasTexture } from './textures.js'

/**
 * 핀 판 장면의 코드 그림과 짧은 연출. 핀·빛·대체 구슬은 8~20px라 생성 그림의 디테일이 의미 없어 코드로 굽는다.
 * 사선 광택은 그리지 않는다(하이라이트는 왼쪽 위 작은 점 하나).
 */

/** 핀 판 팔레트(기획서 §8-1). */
export const ARCADE_COLORS = {
  indigo: 0x140f3a,
  pink: 0xff4fa3,
  sky: 0x36d6ff,
  medal: 0xffd84a,
  cream: 0xfff6c9,
  chrome: 0xb9c2d0,
} as const

export interface PegBoardTextures {
  pegChrome: Texture
  pegGold: Texture
  glow: Texture
  vignette: Texture
  marble: Texture
  star: Texture
  gold: Texture
  medal: Texture
}

function sphere(ctx: CanvasRenderingContext2D, size: number, inner: string, mid: string, edge: string): void {
  const r = size / 2 - 2
  const gradient = ctx.createRadialGradient(size * 0.38, size * 0.34, r * 0.08, size / 2, size / 2, r)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(0.45, mid)
  gradient.addColorStop(1, edge)
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2)
  ctx.fill()
  // 하이라이트는 작은 점 하나(사선 줄 금지).
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.beginPath()
  ctx.arc(size * 0.36, size * 0.32, r * 0.16, 0, Math.PI * 2)
  ctx.fill()
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, outer: number, inner: number): void {
  ctx.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

/** 코드로 굽는 핀·빛 텍스처와, 테마 그림이 없을 때의 대체 구슬·메달. 모두 `registry` 소유라 해제 때 함께 사라진다. */
export function createPegBoardTextures(
  registry: TextureRegistry,
  images: { marble: Texture | null; star: Texture | null; gold: Texture | null; medal: Texture | null },
): PegBoardTextures {
  const pegChrome = createCanvasTexture(
    48,
    48,
    (ctx, size) => sphere(ctx, size, '#ffffff', '#c9d2df', '#59627a'),
    registry,
  )
  const pegGold = createCanvasTexture(
    64,
    64,
    (ctx, size) => {
      sphere(ctx, size, '#fff8d2', '#ffd84a', '#b0740e')
      // 별 갓: 색약 대비를 위해 색 + 모양으로 구별한다.
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      star(ctx, size / 2, size / 2, size * 0.26, size * 0.11)
      ctx.fill()
    },
    registry,
  )
  const glow = createCanvasTexture(
    96,
    96,
    (ctx, size) => {
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, size, size)
    },
    registry,
  )
  // 슬로모션 비네트: 가운데 투명, 가장자리만 어둡다(사선 없음).
  const vignette = createCanvasTexture(
    128,
    192,
    (ctx, width, height) => {
      const gradient = ctx.createRadialGradient(width / 2, height / 2, height * 0.22, width / 2, height / 2, height * 0.62)
      gradient.addColorStop(0, 'rgba(8,5,24,0)')
      gradient.addColorStop(1, 'rgba(8,5,24,0.78)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
    },
    registry,
  )
  const marble =
    images.marble ??
    createCanvasTexture(128, 128, (ctx, size) => sphere(ctx, size, '#ffffff', '#9fe6ff', '#1f6f9a'), registry)
  const starTexture =
    images.star ??
    createCanvasTexture(
      128,
      128,
      (ctx, size) => {
        sphere(ctx, size, '#ffe1f0', '#ff4fa3', '#8a1450')
        ctx.fillStyle = '#ffd84a'
        star(ctx, size / 2, size / 2, size * 0.27, size * 0.12)
        ctx.fill()
      },
      registry,
    )
  const gold =
    images.gold ??
    createCanvasTexture(128, 128, (ctx, size) => sphere(ctx, size, '#fffbe0', '#ffd84a', '#9a5d06'), registry)
  const medal =
    images.medal ??
    createCanvasTexture(
      64,
      64,
      (ctx, size) => {
        sphere(ctx, size, '#fff6c9', '#ffd84a', '#a8680a')
        ctx.strokeStyle = 'rgba(120,70,0,0.8)'
        ctx.lineWidth = 3
        star(ctx, size / 2, size / 2, size * 0.24, size * 0.1)
        ctx.stroke()
      },
      registry,
    )
  return { pegChrome, pegGold, glow, vignette, marble, star: starTexture, gold, medal }
}

/** 메달 쏟아짐 한 번에 쓰는 최대 장수. */
export const MEDAL_BURST_MAX = 14

/**
 * 16칸 착지·큰 당첨의 메달 쏟아짐. 스프라이트는 풀에서 빌려 쓰고 트윈이 끝나면 반납한다.
 * 메달은 `scaleX` 트윈으로 뒤집히며(시트 없음) 튀어 올랐다가 떨어진다.
 */
export class MedalBurst {
  private readonly pool: ObjectPool<Sprite>
  private readonly live = new Set<Sprite>()
  private readonly timelines = new Set<gsap.core.Timeline>()

  constructor(
    private readonly layer: Container,
    private texture: Texture,
  ) {
    this.pool = new ObjectPool<Sprite>({
      create: () => {
        const sprite = new Sprite(this.texture)
        sprite.anchor.set(0.5)
        return sprite
      },
      reset: (sprite) => {
        sprite.visible = false
        sprite.removeFromParent()
      },
      dispose: (sprite) => sprite.destroy(),
      maxRetained: MEDAL_BURST_MAX * 2,
    })
  }

  /** `(x, y)`에서 `count`장이 위로 튀어 `floorY`까지 떨어진다. */
  burst(x: number, y: number, count: number, size: number, floorY: number, spread: number): void {
    const n = Math.min(count, MEDAL_BURST_MAX * 2 - this.live.size)
    for (let i = 0; i < n; i += 1) {
      const sprite = this.pool.acquire()
      sprite.texture = this.texture
      sprite.visible = true
      sprite.alpha = 1
      sprite.position.set(x, y)
      sprite.width = size
      sprite.height = size
      const base = sprite.scale.y
      this.layer.addChild(sprite)
      this.live.add(sprite)
      const dx = (Math.random() - 0.5) * spread
      const peak = y - size * (2.2 + Math.random() * 2.4)
      const duration = 0.9 + Math.random() * 0.45
      const timeline = gsap.timeline({
        onComplete: () => {
          this.timelines.delete(timeline)
          this.give(sprite)
        },
      })
      timeline
        .to(sprite, { x: x + dx, duration, ease: 'none' }, 0)
        .to(sprite, { y: peak, duration: duration * 0.38, ease: 'power2.out' }, 0)
        .to(sprite, { y: floorY, duration: duration * 0.62, ease: 'power2.in' }, duration * 0.38)
        .to(sprite.scale, { x: -base, duration: 0.18, repeat: Math.ceil(duration / 0.18), yoyo: true, ease: 'sine.inOut' }, 0)
        .to(sprite, { alpha: 0, duration: 0.2 }, duration - 0.2)
      this.timelines.add(timeline)
    }
  }

  setTexture(texture: Texture): void {
    this.texture = texture
  }

  private give(sprite: Sprite): void {
    if (!this.live.delete(sprite)) return
    this.pool.release(sprite)
  }

  /** 돌고 있는 메달을 모두 걷는다(다음 판·모드 전환·해제). */
  stopAll(): void {
    for (const timeline of this.timelines) timeline.kill()
    this.timelines.clear()
    for (const sprite of [...this.live]) this.give(sprite)
  }

  get liveCount(): number {
    return this.live.size
  }

  get tweenCount(): number {
    return this.timelines.size
  }

  get stats(): PoolStats {
    return this.pool.stats
  }

  destroy(): void {
    this.stopAll()
    this.pool.clear()
  }
}

import { Assets, CanvasSource, Texture } from 'pixi.js'
import type { SymbolId } from '@tgslot/slot-engine'
import { keyOutGreen } from '../chromaKey.js'
import { FALLBACK_TEXTURE_SIZE } from '../constants.js'
import { resolveSymbolSource } from '../theme.js'
import { celebrationShapePoints } from '../celebration.js'
import type { CelebrationShape } from '@tgslot/game-sdk'
import type { TextureRegistry } from '../textureRegistry.js'
import type { Theme } from '../types.js'
import { ThemeAssetCache, type ThemeAssetCacheSnapshot } from '../themeAssetCache.js'

/** 폴백 텍스처를 그릴 때 쓰는 비율. 캔버스 한 변 기준. */
const FALLBACK_PADDING_RATIO = 0.08
const FALLBACK_RADIUS_RATIO = 0.14
const FALLBACK_FONT_RATIO = 0.2
/** 금화 파티클 텍스처 한 변(px). */
const COIN_TEXTURE_SIZE = 64

export type CanvasPainter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

/**
 * 캔버스에 직접 그려 만든 텍스처. 전역 에셋 캐시가 소유하지 않으므로
 * `registry`에 등록해 렌더러 해제 때 함께 파괴한다.
 * 2D 컨텍스트를 못 얻는 환경에서는 Pixi 공유 싱글턴을 돌려주고 등록하지 않는다.
 */
export function createCanvasTexture(
  width: number,
  height: number,
  paint: CanvasPainter,
  registry?: TextureRegistry,
): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx === null) return Texture.EMPTY

  paint(ctx, width, height)

  const texture = new Texture({ source: new CanvasSource({ resource: canvas }) })
  return registry === undefined ? texture : registry.own(texture)
}

/**
 * 이미지가 없을 때 심볼 id를 글자로 찍은 대체 텍스처.
 * 렌더러가 에셋 하나 때문에 멈추지 않게 하는 안전망이다.
 */
export function createFallbackTexture(label: string, theme: Theme, registry?: TextureRegistry): Texture {
  const size = FALLBACK_TEXTURE_SIZE
  return createCanvasTexture(
    size,
    size,
    (ctx) => {
      const pad = size * FALLBACK_PADDING_RATIO
      const radius = size * FALLBACK_RADIUS_RATIO
      ctx.clearRect(0, 0, size, size)
      ctx.fillStyle = theme.palette.reelBg
      ctx.strokeStyle = theme.palette.frame
      ctx.lineWidth = Math.max(2, size * 0.02)
      ctx.beginPath()
      ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, radius)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = theme.palette.text
      ctx.font = `600 ${Math.round(size * FALLBACK_FONT_RATIO)}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label.slice(0, 8), size / 2, size / 2)
    },
    registry,
  )
}

/** 금화 파티클용 원형 텍스처. 이미지 에셋 없이 그린다. 소유권은 렌더러에 있다. */
export function createCoinTexture(theme: Theme, registry?: TextureRegistry): Texture {
  const size = COIN_TEXTURE_SIZE
  return createCanvasTexture(
    size,
    size,
    (ctx) => {
      const gradient = ctx.createRadialGradient(size * 0.36, size * 0.32, size * 0.06, size / 2, size / 2, size / 2)
      gradient.addColorStop(0, '#fff3c4')
      gradient.addColorStop(0.55, theme.palette.frame)
      gradient.addColorStop(1, '#8a6316')
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.fill()
    },
    registry,
  )
}

/** 축하 파티클 텍스처 한 변(px). */
const CELEBRATION_TEXTURE_SIZE = 64

/**
 * 축하 파티클 한 모양을 주색·그늘로 칠한 텍스처. 윤곽은 허브 CSS와 같은 `celebrationShapePoints`다.
 * 위쪽은 흰빛, 아래는 그늘로 밀어 작아도 입체로 읽히게 하고, 가장자리에 밝은 선을 둘러 어두운 스크림 위에서도 떠 보이게 한다.
 */
export function createCelebrationShapeTexture(
  shape: CelebrationShape,
  color: string,
  shade: string,
  registry?: TextureRegistry,
): Texture {
  const size = CELEBRATION_TEXTURE_SIZE
  return createCanvasTexture(
    size,
    size,
    (ctx) => {
      const pad = 3
      const span = size - pad * 2
      const points = celebrationShapePoints(shape)
      ctx.beginPath()
      if (points === null) {
        ctx.arc(size / 2, size / 2, span / 2, 0, Math.PI * 2)
      } else {
        points.forEach(([x, y], i) => {
          if (i === 0) ctx.moveTo(pad + x * span, pad + y * span)
          else ctx.lineTo(pad + x * span, pad + y * span)
        })
        ctx.closePath()
      }
      if (shape === 'slice') {
        // 과일 단면: 과육 · 흰 속껍질 · 겉껍질. 원의 중심이 평평한 윗변에 있다(허브 CSS와 같은 겹).
        const rind = ctx.createRadialGradient(size / 2, pad + span * 0.22, 0, size / 2, pad + span * 0.22, span * 0.56)
        rind.addColorStop(0, '#ffffff')
        rind.addColorStop(0.18, color)
        rind.addColorStop(0.68, color)
        rind.addColorStop(0.68, '#fff8e6')
        rind.addColorStop(0.8, '#fff8e6')
        rind.addColorStop(0.8, shade)
        rind.addColorStop(1, shade)
        ctx.fillStyle = rind
      } else {
        const gradient = ctx.createLinearGradient(size * 0.2, 0, size * 0.8, size)
        gradient.addColorStop(0, '#ffffff')
        gradient.addColorStop(0.32, color)
        gradient.addColorStop(1, shade)
        ctx.fillStyle = gradient
      }
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.stroke()
    },
    registry,
  )
}

/** 흰 사각형 1장. tint로 색을 입혀 색종이·섬광·틴트로 쓴다. */
export function createSolidTexture(registry?: TextureRegistry): Texture {
  return createCanvasTexture(
    8,
    8,
    (ctx, width, height) => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
    },
    registry,
  )
}

/** 축출이 시작된 URL의 `Assets.unload` 약속. 같은 URL을 다시 받기 전에 끝나기를 기다린다(죽은 텍스처를 받지 않게). */
const unloading = new Map<string, Promise<void>>()

/**
 * 테마 그림(심볼·배경·프레임·제목 그림 등)의 전역 수명 장부. `Assets` 캐시가 쥔 그림을 «쓰는 렌더러가 없고
 * 놀고 있는 바이트가 상한을 넘으면» 오래된 것부터 내린다(POLISH_SPEC R1).
 */
const themeAssets = new ThemeAssetCache({
  unload: (url) => {
    const pending: Promise<void> = Assets.unload(url)
      .catch(() => undefined)
      .finally(() => {
        if (unloading.get(url) === pending) unloading.delete(url)
      })
    unloading.set(url, pending)
  },
})

/** 테마 그림 장부의 읽기 전용 사진(진단용). */
export function themeAssetSnapshot(): ThemeAssetCacheSnapshot {
  return themeAssets.snapshot
}

/** 해독된 그림 크기 추정(가로 × 세로 × RGBA). */
function textureBytes(texture: Texture): number {
  const source = texture.source as { pixelWidth?: number; pixelHeight?: number; width: number; height: number }
  return Math.round((source.pixelWidth ?? source.width) * (source.pixelHeight ?? source.height) * 4)
}

/**
 * 렌더러 하나가 빌린 테마 그림 목록. 받기 **전에** 장부에 잡아(받는 동안 축출 금지) 렌더러가 내려갈 때 `releaseAll`로 전부 놓는다.
 * 실패한 받기도 잡은 것은 놓는다(장부가 비대칭이 되지 않게).
 */
export class AssetLease {
  private readonly urls: string[] = []

  async load(url: string): Promise<Texture> {
    themeAssets.retain(url)
    this.urls.push(url)
    const pending = unloading.get(url)
    if (pending !== undefined) await pending
    const texture = await Assets.load<Texture>(url)
    themeAssets.measure(url, textureBytes(texture))
    return texture
  }

  /** 이 렌더러가 빌린 것 하나를 먼저 놓는다(정원 프리스핀 배경처럼 렌더러보다 먼저 끝나는 그림). */
  release(url: string): void {
    const index = this.urls.indexOf(url)
    if (index < 0) return
    this.urls.splice(index, 1)
    themeAssets.release(url)
  }

  releaseAll(): void {
    for (const url of this.urls) themeAssets.release(url)
    this.urls.length = 0
  }

  get size(): number {
    return this.urls.length
  }
}

/** 빌림 장부가 있으면 그것으로, 없으면 예전처럼 `Assets`에서 바로 받는다. */
function loadAsset(url: string, lease?: AssetLease): Promise<Texture> {
  return lease === undefined ? Assets.load<Texture>(url) : lease.load(url)
}

/**
 * 테마의 심볼 이미지를 모두 불러온다. 개별 실패는 폴백 텍스처로 대체하고 전체는 절대 실패하지 않는다.
 * `Assets.load`로 받은 것은 전역 캐시 소유라 `registry`에 넣지 않는다. 폴백만 등록한다.
 * @param symbolIds math.json이 선언한 심볼 id 전부
 */
export async function loadSymbolTextures(
  theme: Theme,
  symbolIds: readonly SymbolId[],
  registry?: TextureRegistry,
  lease?: AssetLease,
): Promise<Map<SymbolId, Texture>> {
  const entries = await Promise.all(
    symbolIds.map(async (id): Promise<[SymbolId, Texture]> => {
      const source = resolveSymbolSource(theme, id)
      if (source.kind === 'fallback') return [id, createFallbackTexture(source.label, theme, registry)]
      try {
        const texture = await loadAsset(source.url, lease)
        return [id, texture]
      } catch {
        return [id, createFallbackTexture(id, theme, registry)]
      }
    }),
  )
  return new Map(entries)
}

/**
 * 선택적 이미지 1장. URL이 없거나 로딩이 실패하면 null이다.
 * 배경과 프레임처럼 "있으면 좋고 없으면 그만"인 에셋에 쓴다.
 */
export async function loadImageTexture(url: string | undefined, lease?: AssetLease): Promise<Texture | null> {
  if (url === undefined || url.trim() === '') return null
  try {
    return await loadAsset(url, lease)
  } catch {
    return null
  }
}

/** 배경 이미지. 없거나 실패하면 null이고 호출 측이 팔레트 색으로 대신한다. */
export async function loadBackgroundTexture(theme: Theme, lease?: AssetLease): Promise<Texture | null> {
  return loadImageTexture(theme.background, lease)
}

/** 캔버스에 그릴 수 있는 이미지 원본. Pixi가 무엇을 물고 있든 이 셋 중 하나다. */
type Drawable = CanvasImageSource & { width: number; height: number }

function asDrawable(resource: unknown): Drawable | null {
  if (typeof HTMLImageElement !== 'undefined' && resource instanceof HTMLImageElement) return resource
  if (typeof HTMLCanvasElement !== 'undefined' && resource instanceof HTMLCanvasElement) return resource
  if (typeof ImageBitmap !== 'undefined' && resource instanceof ImageBitmap) return resource
  return null
}

/**
 * 프레임 텍스처에서 잔여 크로마키 초록을 지운 새 텍스처.
 * 지울 초록이 없거나 픽셀을 읽을 수 없으면 null이고, 호출 측이 원본을 그대로 쓴다.
 * (크로스오리진 이미지는 캔버스를 오염시켜 `getImageData`가 던진다.)
 */
export function keyFrameTexture(texture: Texture, registry: TextureRegistry): Texture | null {
  const drawable = asDrawable((texture.source as { resource?: unknown }).resource)
  if (drawable === null) return null

  const width = Math.round(drawable.width)
  const height = Math.round(drawable.height)
  if (width <= 0 || height <= 0) return null

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (ctx === null) return null

  try {
    ctx.drawImage(drawable, 0, 0, width, height)
    const image = ctx.getImageData(0, 0, width, height)
    // 지울 초록이 없으면 텍스처를 새로 만들지 않는다. GPU 메모리를 한 장 아낀다.
    if (keyOutGreen(image.data) === 0) return null
    ctx.putImageData(image, 0, 0)
    return registry.own(new Texture({ source: new CanvasSource({ resource: canvas }) }))
  } catch {
    return null
  }
}

/**
 * 베젤 아트. 아트 파이프라인이 놓친 초록 테두리가 있으면 여기서 한 번 더 지운다.
 * 키잉에 실패해도 원본 텍스처를 그대로 쓰므로 프레임이 사라지는 일은 없다.
 */
export async function loadFrameTexture(
  url: string | undefined,
  registry: TextureRegistry,
  lease?: AssetLease,
): Promise<Texture | null> {
  const loaded = await loadImageTexture(url, lease)
  if (loaded === null) return null
  return keyFrameTexture(loaded, registry) ?? loaded
}

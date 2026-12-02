import { Application, Color, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { pathPegs, type GameMath, type WinLine } from '@tgslot/slot-engine'
import {
  FALLBACK_CONTAINER_WIDTH,
  MODE_BANNER_MS,
  MODE_CLIP_MIN_COVERED_MS,
  MODE_COVER_IN_MS,
  MODE_CURTAIN_COLOR,
  MODE_TRANSITION_SPEED_SCALE,
} from '../constants.js'
import { computeWindowFitLayout, type Rect } from '../layout.js'
import { resolveFrameWindow } from '../theme.js'
import { resolveResolution } from '../motion.js'
import type { RendererMode } from '../features.js'
import {
  buildModeTransition,
  clipAlphaAt,
  curtainAlphaAt,
  isFreeSpinsActive,
  modeTransitionTarget,
  stillAlphaAt,
  type ModeTarget,
} from '../transition.js'
import {
  planTransitionClip,
  stillMotionAt,
  transitionClipFor,
  type TransitionClipLogger,
  type TransitionClipPlan,
} from '../transitionClip.js'
import { buildPresentation, presentationOptionsFor, runPresentation, type PresentationStep } from '../presentation.js'
import { ObjectPool } from '../pool.js'
import { TextureRegistry } from '../textureRegistry.js'
import { emptyDiagnostics, type RendererDiagnostics } from '../diagnostics.js'
import type { SpinSpeed } from '../timing.js'
import type { RendererCore, ResolvedRendererOptions } from '../internal.js'
import type {
  CellRect,
  PegBoardLabels,
  PegDropInput,
  PegFrameRects,
  RendererEvent,
  ShowWinsOptions,
  SpinHandle,
  SpinToOptions,
} from '../types.js'
import { pegBoardLayout, titleLogoRect, type PegBoardLayout, type PegFrameGeometry } from '../pegBoard/layout.js'
import { marbleKeyframes, marblePositionAt, type MarbleKeyframe } from '../pegBoard/marblePath.js'
import { buildDropPlan, dropSkipRate, type DropPlan, type PegNoticeKind } from '../pegBoard/dropPlan.js'
import { ARCADE_COLORS, MEDAL_BURST_MAX, MedalBurst, createPegBoardTextures, type PegBoardTextures } from './pegBoardFx.js'
import { createDevTransitionClipLogger, createTransitionClip, warnTransitionClip, type TransitionClipHandle } from './transitionClip.js'
import { AssetLease, loadImageTexture, loadFrameTexture } from './textures.js'

/**
 * 핀 판 장면(릴 없는 판, marble-arcade). `RendererCore`를 구현하고 릴 전용 메서드는 곧장 끝나는 빈 동작이다.
 *
 * 화면은 서버 `marbleDrop`을 그대로 그린다: 경로 비트 → 키프레임은 엔진 `pathPegs`·`pathBin`만 쓴다(물리 엔진 없음).
 * 시각표는 `pegBoard/dropPlan.ts`(순수)가 정하고, 여기서는 그 시각표를 티커로 재생하며 이벤트를 내보낸다.
 * STOP은 같은 시각표를 빠르게 흘린다(경로를 건너뛰어 칸으로 순간이동하지 않는다).
 *
 * 수명: 구슬·딱지·칩·메달은 풀에서 빌리고 판이 바뀌면 반납한다. 트윈은 판 끝·STOP·모드 전환·해제에서 모두 끈다.
 */

const FONT = '"Pretendard", "Noto Sans KR", system-ui, -apple-system, "Segoe UI", sans-serif'
const DEFAULT_LABELS: PegBoardLabels = { gold5: '5 golden pins!', topPin: 'All marbles ×2', scatter2: '2 Scatters!', multiple: '{x}x' }
/** 1회성 안내가 머무는 시간(ms). */
const NOTICE_MS = 900
/** 판 받침 기본 불투명도. */
const PANEL_ALPHA = 0.86

interface PegTextures extends PegBoardTextures {
  background: Texture | null
  freeSpins: Texture | null
  frame: Texture | null
  launcher: Texture | null
  titleLogo: Texture | null
}

interface Geometry extends PegFrameGeometry {
  canvasWidth: number
  canvasHeight: number
  framed: boolean
  logo: Rect | null
}

interface ActiveDrop {
  token: number
  input: PegDropInput
  plan: DropPlan
  frames: MarbleKeyframe[][]
  sprites: (Sprite | null)[]
  badges: (Text | null)[]
  eventIndex: number
  noticeIndex: number
  notices: { kind: PegNoticeKind; atMs: number }[]
  warpPlan: number
  warpReal: number
  rate: number
  slowCount: number
  resolve: () => void
}

/** 판 사이에도 남는 지난 판 화면(칸 안 구슬·칩). 다음 판·모드 전환에서 반납한다. */
interface BoardLeftovers {
  marbles: Sprite[]
  texts: Text[]
  /** 구슬 번호 → 들어간 칸. `getCellRect`·당첨 강조가 읽는다. */
  bins: number[]
  input: PegDropInput | null
}

/** 칸 값 글자. 0.1처럼 소수면 한 자리. */
export function formatBinValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10)
}

/** 칸 테두리 색(값 등급). 16칸 분홍, 2칸 하늘, 1칸 메달 노랑, 0·0.1칸 흐린 남보라. */
function binColor(value: number): number {
  if (value >= 16) return ARCADE_COLORS.pink
  if (value >= 2) return ARCADE_COLORS.sky
  if (value >= 1) return ARCADE_COLORS.medal
  return 0x5a4fa0
}

class PegBoardCore implements RendererCore {
  private readonly math: GameMath
  private readonly config: NonNullable<GameMath['pegBoard']>
  private readonly labels: PegBoardLabels
  private geometry: Geometry
  private layout: PegBoardLayout
  private mode: RendererMode = {}
  private fallsVisible = false
  private spinSpeed: SpinSpeed = 'normal'
  private destroyed = false
  private paused = false
  private spinToken = 0
  private winToken = 0
  private winSkip: (() => void) | null = null
  private readonly timers = new Map<ReturnType<typeof setTimeout>, () => void>()
  private readonly lit = new Set<number>()

  private readonly root = new Container()
  private readonly bgSprite: Sprite | null
  private readonly freeSpinsSprite: Sprite | null
  private readonly tint = new Graphics()
  private readonly panel = new Graphics()
  private readonly binsGraphics = new Graphics()
  private readonly binGlows: Graphics[] = []
  private readonly binTexts: Text[] = []
  private readonly pegLayer = new Container()
  private readonly pegSprites: Sprite[] = []
  private readonly goldSprites: Sprite[] = []
  private readonly flashSprites: Sprite[] = []
  /** 켜진 황금 핀 아래 은은한 빛 고리(색 + 별 갓 + 빛, 색약 대비). */
  private readonly haloSprites: Sprite[] = []
  private readonly marbleLayer = new Container()
  private readonly textLayer = new Container()
  private readonly fxLayer = new Container()
  private readonly launcherGlow: Sprite
  private readonly launcherSprite: Sprite | null
  private readonly launcherGraphics = new Graphics()
  private readonly frameSprite: Sprite | null
  private readonly logoSprite: Sprite | null
  private readonly vignette: Sprite
  private readonly chipBg = new Graphics()
  private readonly chipText: Text
  private readonly noticeBg = new Graphics()
  private readonly noticeText: Text
  private readonly curtain = new Graphics()

  private readonly marblePool: ObjectPool<Sprite>
  private readonly textPool: ObjectPool<Text>
  private readonly medals: MedalBurst
  private readonly boardTweens = new Set<gsap.core.Animation>()
  private readonly winTweens = new Set<gsap.core.Animation>()

  private drop: ActiveDrop | null = null
  private leftovers: BoardLeftovers = { marbles: [], texts: [], bins: [], input: null }
  private noticeTween: gsap.core.Animation | null = null
  private teaseTween: gsap.core.Animation | null = null
  private vignetteTween: gsap.core.Animation | null = null

  private modeTransition: gsap.core.Timeline | null = null
  private modeTransitionTo: ModeTarget | null = null
  private readonly transitionClips = new Map<ModeTarget, TransitionClipHandle>()
  private transitionClip: TransitionClipHandle | null = null
  /** 이번 전환의 클립이 정지 그림(`still: true`)인지. */
  private transitionStill = false
  private clipShowing = false
  private cancelClipWait: (() => void) | null = null
  private readonly clipLog: TransitionClipLogger = createDevTransitionClipLogger()

  private resizeObserver: ResizeObserver | null = null
  private readonly previousOverflow: string
  private readonly previousPosition: string
  private readonly onTick = (): void => this.tick()

  constructor(
    private readonly options: ResolvedRendererOptions,
    private readonly app: Application,
    private readonly textures: PegTextures,
    private readonly ownedTextures: TextureRegistry,
    private readonly assetLease: AssetLease | null = null,
  ) {
    const config = options.math.pegBoard
    if (config === undefined) throw new Error('핀 판 코어는 math.pegBoard가 있는 팩만 쓴다')
    this.math = options.math
    this.config = config
    this.labels = { ...DEFAULT_LABELS, ...options.pegLabels }
    // 컨테이너 위치 기준을 바꾸기 **전에** 잰다 — 허브 CSS(absolute·inset 0)일 때만 스테이지 높이 전체가 잡힌다.
    // relative로 바꾼 뒤에는 높이가 캔버스 크기를 따라가므로, 여기서 잰 크기로 캔버스를 먼저 키워 둔다.
    this.geometry = this.measureGeometry()
    this.layout = pegBoardLayout({ window: this.geometry.window, rows: config.rows })
    this.previousOverflow = options.container.style.overflow
    this.previousPosition = options.container.style.position
    if (options.container.style.position === '') options.container.style.position = 'relative'
    options.container.style.overflow = 'hidden'

    this.bgSprite = textures.background === null ? null : new Sprite(textures.background)
    this.freeSpinsSprite = textures.freeSpins === null ? null : new Sprite(textures.freeSpins)
    this.frameSprite = textures.frame === null ? null : new Sprite(textures.frame)
    this.logoSprite = textures.titleLogo === null ? null : new Sprite(textures.titleLogo)
    this.launcherSprite = textures.launcher === null ? null : new Sprite(textures.launcher)
    this.launcherSprite?.anchor.set(0.5)
    this.launcherGlow = new Sprite(textures.glow)
    this.launcherGlow.anchor.set(0.5)
    this.launcherGlow.blendMode = 'add'
    this.launcherGlow.alpha = 0
    this.vignette = new Sprite(textures.vignette)
    this.vignette.alpha = 0
    this.chipText = this.makeText(14, '#fff6c9')
    this.chipText.anchor.set(0, 0.5)
    this.noticeText = this.makeText(14, '#fff6c9')
    this.noticeText.anchor.set(0.5)
    this.noticeBg.alpha = 0
    this.noticeText.alpha = 0

    this.marblePool = new ObjectPool<Sprite>({
      create: () => {
        const sprite = new Sprite(textures.marble)
        sprite.anchor.set(0.5)
        return sprite
      },
      reset: (sprite) => {
        gsap.killTweensOf(sprite)
        sprite.visible = false
        sprite.alpha = 1
        sprite.removeFromParent()
      },
      dispose: (sprite) => sprite.destroy(),
      maxRetained: 12,
    })
    this.textPool = new ObjectPool<Text>({
      create: () => {
        const text = this.makeText(12, '#fff6c9')
        text.anchor.set(0.5, 1)
        return text
      },
      reset: (text) => {
        gsap.killTweensOf(text)
        gsap.killTweensOf(text.scale)
        text.visible = false
        text.alpha = 1
        text.scale.set(1)
        text.removeFromParent()
      },
      dispose: (text) => text.destroy(),
      maxRetained: 24,
    })
    this.medals = new MedalBurst(this.fxLayer, textures.medal)

    const pegs = (config.rows * (config.rows + 1)) / 2
    for (let i = 0; i < pegs; i += 1) {
      const flash = new Sprite(textures.glow)
      flash.anchor.set(0.5)
      flash.blendMode = 'add'
      flash.alpha = 0
      const peg = new Sprite(textures.pegChrome)
      peg.anchor.set(0.5)
      const gold = new Sprite(textures.pegGold)
      gold.anchor.set(0.5)
      gold.visible = false
      const halo = new Sprite(textures.glow)
      halo.anchor.set(0.5)
      halo.blendMode = 'add'
      halo.tint = ARCADE_COLORS.medal
      halo.alpha = 0.5
      halo.visible = false
      this.flashSprites.push(flash)
      this.haloSprites.push(halo)
      this.pegSprites.push(peg)
      this.goldSprites.push(gold)
    }
    this.pegLayer.addChild(...this.haloSprites, ...this.flashSprites, ...this.pegSprites, ...this.goldSprites)
    for (let k = 0; k <= config.rows; k += 1) {
      const glow = new Graphics()
      glow.alpha = 0
      this.binGlows.push(glow)
      const text = this.makeText(13, '#fff6c9')
      text.anchor.set(0.5)
      this.binTexts.push(text)
    }

    const stage = this.app.stage
    stage.addChild(this.root)
    if (this.bgSprite !== null) this.root.addChild(this.bgSprite)
    if (this.freeSpinsSprite !== null) {
      this.freeSpinsSprite.visible = false
      this.root.addChild(this.freeSpinsSprite)
    }
    this.tint.visible = false
    this.root.addChild(this.tint, this.panel, this.binsGraphics, ...this.binGlows, ...this.binTexts, this.pegLayer)
    if (this.launcherSprite !== null) this.root.addChild(this.launcherSprite)
    else this.root.addChild(this.launcherGraphics)
    this.root.addChild(this.launcherGlow, this.marbleLayer, this.fxLayer, this.textLayer, this.vignette)
    if (this.frameSprite !== null) this.root.addChild(this.frameSprite)
    if (this.logoSprite !== null) this.root.addChild(this.logoSprite)
    this.root.addChild(this.chipBg, this.chipText, this.noticeBg, this.noticeText, this.curtain)
    this.curtain.visible = false

    this.applyLayout()
    this.app.ticker.add(this.onTick)
    this.observeResize()
    this.warmTransitionClips()
  }

  // ------------------------------------------------------------------ 배치

  private makeText(size: number, fill: string): Text {
    return new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: size,
        fontWeight: '800',
        fill,
        stroke: { color: '#140f3a', width: Math.max(2, Math.round(size * 0.22)) },
        align: 'center',
      },
    })
  }

  private measureGeometry(): Geometry {
    const el = this.options.container
    const width = el.clientWidth > 0 ? el.clientWidth : FALLBACK_CONTAINER_WIDTH
    const height = el.clientHeight > 0 ? el.clientHeight : Math.round(width * 1.5)
    const frame = this.textures.frame
    let geometry: PegFrameGeometry & { framed: boolean }
    if (frame !== null && frame.width > 0 && frame.height > 0) {
      const fitted = computeWindowFitLayout({
        containerWidth: width,
        containerHeight: height,
        frameWidth: frame.width,
        frameHeight: frame.height,
        window: resolveFrameWindow(this.options.theme),
        reels: 1,
        rows: 1,
        overflowX: this.options.overflowX,
      })
      geometry = {
        frame: fitted.frameRect,
        window: fitted.window,
        marquee: {
          x: fitted.frameRect.x,
          y: fitted.frameRect.y,
          width: fitted.frameRect.width,
          height: Math.max(0, fitted.window.y - fitted.frameRect.y),
        },
        framed: true,
      }
    } else {
      // 프레임 그림이 없으면 위쪽 11%를 마퀴로 비워 두고 나머지를 창으로 쓴다.
      const top = Math.round(height * 0.11)
      geometry = {
        frame: { x: 0, y: 0, width, height },
        window: { x: 6, y: top, width: width - 12, height: height - top - 6 },
        marquee: { x: 0, y: 0, width, height: top },
        framed: false,
      }
    }
    const logoTexture = this.textures.titleLogo
    const narrow = width <= 400
    const logo =
      logoTexture === null || logoTexture.height <= 0
        ? null
        : titleLogoRect(geometry, logoTexture.width / logoTexture.height, {
            maxHeight: narrow ? 60 : 66,
            maxWidth: narrow ? 300 : 330,
            overlap: 8,
          })
    return { ...geometry, canvasWidth: width, canvasHeight: height, logo }
  }

  private applyLayout(): void {
    const { canvasWidth, canvasHeight, frame } = this.geometry
    this.app.renderer.resize(canvasWidth, canvasHeight)
    for (const sprite of [this.bgSprite, this.freeSpinsSprite]) {
      if (sprite === null) continue
      this.cover(sprite, canvasWidth, canvasHeight)
    }
    this.tint.clear().rect(0, 0, canvasWidth, canvasHeight).fill({ color: 0xffb02e, alpha: 0.16 })
    if (this.frameSprite !== null) {
      this.frameSprite.position.set(frame.x, frame.y)
      this.frameSprite.width = frame.width
      this.frameSprite.height = frame.height
    }
    const logo = this.geometry.logo
    if (this.logoSprite !== null) {
      this.logoSprite.visible = logo !== null
      if (logo !== null) {
        this.logoSprite.position.set(logo.x, logo.y)
        this.logoSprite.width = logo.width
        this.logoSprite.height = logo.height
      }
    }
    this.vignette.position.set(this.geometry.window.x, this.geometry.window.y)
    this.vignette.width = this.geometry.window.width
    this.vignette.height = this.geometry.window.height
    this.curtain.clear().rect(0, 0, canvasWidth, canvasHeight).fill({ color: MODE_CURTAIN_COLOR })

    const layout = this.layout
    layout.pegs.forEach((point, peg) => {
      const chrome = this.pegSprites[peg]
      const gold = this.goldSprites[peg]
      const flash = this.flashSprites[peg]
      const halo = this.haloSprites[peg]
      if (halo !== undefined) {
        halo.position.set(point.x, point.y)
        halo.width = halo.height = layout.goldRadius * 3.6
      }
      if (chrome !== undefined) {
        chrome.position.set(point.x, point.y)
        chrome.width = chrome.height = layout.pegRadius * 2
      }
      if (gold !== undefined) {
        gold.position.set(point.x, point.y)
        gold.width = gold.height = layout.goldRadius * 2
      }
      if (flash !== undefined) {
        flash.position.set(point.x, point.y)
        flash.width = flash.height = layout.goldRadius * 5
      }
    })
    const launcher = layout.launcher
    if (this.launcherSprite !== null) {
      this.launcherSprite.position.set(launcher.x, launcher.y)
      const tex = this.launcherSprite.texture
      const aspect = tex.height > 0 ? tex.width / tex.height : 2
      this.launcherSprite.height = launcher.size
      this.launcherSprite.width = launcher.size * aspect
    } else {
      this.drawLauncherFallback()
    }
    this.launcherGlow.position.set(launcher.x, launcher.y)
    this.launcherGlow.width = this.launcherGlow.height = launcher.size * 2.2
    this.drawPanel()
    this.drawBins()
    this.drawChip()
    this.layoutNotice()
    this.app.renderer.render(this.app.stage)
  }

  private cover(sprite: Sprite, width: number, height: number): void {
    const tex = sprite.texture
    const scale = Math.max(width / Math.max(1, tex.width), height / Math.max(1, tex.height))
    sprite.width = tex.width * scale
    sprite.height = tex.height * scale
    sprite.position.set((width - sprite.width) / 2, (height - sprite.height) / 2)
  }

  private drawLauncherFallback(): void {
    const { x, y, size } = this.layout.launcher
    const g = this.launcherGraphics
    g.clear()
    g.roundRect(x - size * 0.7, y - size * 0.5, size * 1.4, size * 0.62, size * 0.2).fill({ color: 0x8a6a2a }).stroke({ width: 2, color: ARCADE_COLORS.medal })
    g.poly([x - size * 0.42, y + size * 0.12, x + size * 0.42, y + size * 0.12, x + size * 0.16, y + size * 0.5, x - size * 0.16, y + size * 0.5]).fill({ color: ARCADE_COLORS.chrome })
    g.circle(x, y - size * 0.18, size * 0.16).stroke({ width: 2, color: ARCADE_COLORS.pink })
  }

  private drawPanel(): void {
    const g = this.panel
    g.clear()
    const backdrop = this.options.theme.reelBackdrop
    if (backdrop?.alpha === 0) return
    const window = this.geometry.window
    const color = this.fallsVisible ? 0x2b1d07 : backdrop?.color !== undefined ? new Color(backdrop.color).toNumber() : ARCADE_COLORS.indigo
    const alpha = backdrop?.alpha ?? PANEL_ALPHA
    g.roundRect(window.x, window.y, window.width, window.height, Math.min(18, window.width * 0.04)).fill({ color, alpha })
    if (this.fallsVisible) {
      g.roundRect(window.x + 2, window.y + 2, window.width - 4, window.height - 4, Math.min(16, window.width * 0.035)).stroke({
        width: 2,
        color: ARCADE_COLORS.medal,
        alpha: 0.7,
      })
    }
  }

  private currentValues(): readonly number[] {
    return this.fallsVisible ? this.config.falls.values : this.config.values
  }

  private drawBins(): void {
    const g = this.binsGraphics
    g.clear()
    const values = this.currentValues()
    const font = this.layout.binFont
    this.layout.bins.forEach((rect, k) => {
      const value = values[k] ?? 0
      const color = binColor(value)
      const radius = Math.min(7, rect.width * 0.2)
      g.roundRect(rect.x + 1.5, rect.y, rect.width - 3, rect.height, radius)
        .fill({ color: 0x0c0826, alpha: 0.94 })
        .stroke({ width: 2, color, alpha: value > 0.5 ? 1 : 0.55 })
      const glow = this.binGlows[k]
      if (glow !== undefined) {
        glow.clear()
        glow.roundRect(rect.x + 1.5, rect.y, rect.width - 3, rect.height, radius).fill({ color, alpha: 0.32 }).stroke({ width: 3, color, alpha: 1 })
      }
      const text = this.binTexts[k]
      if (text !== undefined) {
        text.text = formatBinValue(value)
        text.style.fontSize = font
        text.style.fill = value >= 1 ? '#fff6c9' : '#b7aee8'
        text.alpha = value > 0.5 ? 1 : 0.5
        text.position.set(rect.x + rect.width / 2, rect.y + rect.height * 0.7)
      }
    })
  }

  private drawChip(): void {
    const rect = this.layout.chipLeft
    const font = this.layout.chipFont
    const height = rect.height
    const label = String(this.lit.size)
    this.chipText.text = label
    this.chipText.style.fontSize = font
    const width = height * 0.95 + this.chipText.width + height * 0.45
    const g = this.chipBg
    g.clear()
    g.roundRect(rect.x, rect.y, width, height, height / 2).fill({ color: 0x0c0826, alpha: 0.82 }).stroke({ width: 1.5, color: ARCADE_COLORS.medal, alpha: 0.85 })
    // 작은 금빛 별(황금 핀 표시). 글자 기호 대신 그려서 글꼴과 무관하게 보인다.
    const cx = rect.x + height * 0.52
    const cy = rect.y + height / 2
    const outer = height * 0.3
    const points: number[] = []
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outer : outer * 0.45
      const angle = -Math.PI / 2 + (i * Math.PI) / 5
      points.push(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    }
    g.poly(points).fill({ color: ARCADE_COLORS.medal })
    this.chipText.position.set(rect.x + height * 0.95, cy)
  }

  private layoutNotice(): void {
    const rect = this.layout.chipRight
    this.noticeText.style.fontSize = this.layout.chipFont
    const width = Math.min(rect.width, this.noticeText.width + rect.height * 0.9)
    const x = rect.x + rect.width - width
    this.noticeBg.clear()
    this.noticeBg.roundRect(x, rect.y, width, rect.height, rect.height / 2).fill({ color: 0x2a0b2a, alpha: 0.88 }).stroke({ width: 1.5, color: ARCADE_COLORS.pink })
    this.noticeText.position.set(x + width / 2, rect.y + rect.height / 2)
  }

  private observeResize(): void {
    if (typeof ResizeObserver !== 'function') return
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.options.container)
  }

  resize(): void {
    if (this.destroyed) return
    const next = this.measureGeometry()
    if (next.canvasWidth === this.geometry.canvasWidth && next.canvasHeight === this.geometry.canvasHeight) return
    this.geometry = next
    this.layout = pegBoardLayout({ window: next.window, rows: this.config.rows })
    // 날고 있는 구슬은 새 배치로 키프레임을 다시 만든다(시각표는 그대로).
    const drop = this.drop
    if (drop !== null) drop.frames = this.buildFrames(drop.plan)
    this.applyLayout()
    this.relayoutLeftovers()
  }

  private relayoutLeftovers(): void {
    // 칸 안 구슬·칩은 다음 판까지 남는다. 리사이즈면 칸 자리로 다시 붙인다.
    if (this.drop !== null) return
    const input = this.leftovers.input
    if (input === null) return
    const plan = buildDropPlan(this.planInput(input))
    const frames = this.buildFrames(plan)
    this.leftovers.marbles.forEach((sprite, i) => {
      const frame = frames[i]?.[frames[i]!.length - 1]
      if (frame !== undefined) sprite.position.set(frame.x, frame.y)
      sprite.width = sprite.height = this.layout.marbleRadius * 2
    })
  }

  // ------------------------------------------------------------------ 핀 불빛

  private setLit(pegs: readonly number[]): void {
    this.lit.clear()
    for (const peg of pegs) this.lit.add(peg)
    this.goldSprites.forEach((sprite, peg) => {
      gsap.killTweensOf(sprite.scale)
      sprite.visible = this.lit.has(peg)
      sprite.width = sprite.height = this.layout.goldRadius * 2
    })
    this.pegSprites.forEach((sprite, peg) => {
      sprite.visible = !this.lit.has(peg)
    })
    this.haloSprites.forEach((sprite, peg) => {
      sprite.visible = this.lit.has(peg)
    })
    this.drawChip()
  }

  private lightPeg(peg: number, animate: boolean): void {
    this.lit.add(peg)
    const gold = this.goldSprites[peg]
    const chrome = this.pegSprites[peg]
    if (chrome !== undefined) chrome.visible = false
    const halo = this.haloSprites[peg]
    if (halo !== undefined) halo.visible = true
    if (gold !== undefined) {
      gold.visible = true
      const size = this.layout.goldRadius * 2
      gold.width = gold.height = size
      if (animate) {
        const base = gold.scale.x
        gold.scale.set(base * 1.7)
        this.track(this.boardTweens, gsap.to(gold.scale, { x: base, y: base, duration: 0.22, ease: 'back.out(2.4)' }))
      }
    }
    if (animate) this.flashPeg(peg, ARCADE_COLORS.medal, 0.95, 0.42)
    this.drawChip()
  }

  private flashPeg(peg: number, color: number, alpha: number, seconds: number): void {
    const flash = this.flashSprites[peg]
    if (flash === undefined) return
    gsap.killTweensOf(flash)
    flash.tint = color
    flash.alpha = alpha
    this.track(this.boardTweens, gsap.to(flash, { alpha: 0, duration: seconds, ease: 'power2.out' }))
  }

  // ------------------------------------------------------------------ 스핀(= 한 판)

  private planInput(input: PegDropInput): Parameters<typeof buildDropPlan>[0] {
    return {
      drop: input,
      rows: this.config.rows,
      values: input.falls ? this.config.falls.values : this.config.values,
      trigger: this.config.star.trigger,
      speed: this.spinSpeed,
      reducedMotion: this.options.reducedMotion,
    }
  }

  /** 계획의 구슬마다 키프레임. 같은 칸에 여럿 들면 위로 쌓아 겹치지 않게 한다. */
  private buildFrames(plan: DropPlan): MarbleKeyframe[][] {
    const byBin = new Map<number, number>()
    const order = [...plan.marbles].sort((a, b) => a.landAtMs - b.landAtMs || a.index - b.index)
    const stack = new Map<number, number>()
    for (const marble of order) {
      const n = byBin.get(marble.bin) ?? 0
      stack.set(marble.index, n)
      byBin.set(marble.bin, n + 1)
    }
    return plan.marbles.map((marble) => {
      const frames = marbleKeyframes(marble.path, this.layout, marble.timing)
      const level = stack.get(marble.index) ?? 0
      if (level > 0) {
        const lift = level * this.layout.marbleRadius * 0.95
        const shift = (level % 2 === 1 ? -1 : 1) * this.layout.marbleRadius * 0.25
        for (const frame of frames) {
          if (frame.kind === 'land' || frame.kind === 'settle') {
            frame.y -= lift
            frame.x += shift
          }
        }
      }
      return frames
    })
  }

  spinTo(_stops: number[], opts?: SpinToOptions): SpinHandle {
    const token = ++this.spinToken
    this.clearWins()
    this.finishDrop(false)
    this.clearBoardFx()
    const input = opts?.pegDrop
    if (input === undefined || this.destroyed) {
      this.emit({ type: 'spinEnd' })
      const done = Promise.resolve()
      return { done, skip: () => undefined, then: (a, b) => done.then(a, b) }
    }
    // 이전 판 불빛이 꺼진다(폭포는 이월된 핀이 그대로 남는다).
    this.setLit(input.falls ? input.litBefore : [])
    if (input.falls && input.litBefore.length > 0) {
      for (const peg of input.litBefore) this.flashPeg(peg, ARCADE_COLORS.medal, 0.55, 0.3)
    }
    const plan = buildDropPlan(this.planInput(input))
    const done = new Promise<void>((resolve) => {
      const now = performance.now()
      this.drop = {
        token,
        input,
        plan,
        frames: this.buildFrames(plan),
        sprites: plan.marbles.map(() => null),
        badges: plan.marbles.map(() => null),
        eventIndex: 0,
        noticeIndex: 0,
        notices: [...plan.notices].sort((a, b) => a.atMs - b.atMs),
        warpPlan: 0,
        warpReal: now,
        rate: 1,
        slowCount: 0,
        resolve,
      }
    })
    this.leftovers.input = input
    this.leftovers.bins = input.marbles.map((marble) => marble.bin)
    // 일시정지 중이면 티커가 돌지 않는다 — 허브는 일시정지 중에 판을 걸지 않지만 매달리지 않게 한 번 민다.
    if (this.paused) this.tick()
    return { done, skip: () => this.skipDrop(token), then: (a, b) => done.then(a, b) }
  }

  private skipDrop(token: number): void {
    const drop = this.drop
    if (drop === null || drop.token !== token) return
    const now = performance.now()
    const t = drop.warpPlan + (now - drop.warpReal) * drop.rate
    const rate = dropSkipRate(drop.plan, t)
    drop.warpPlan = t
    drop.warpReal = now
    drop.rate = Math.max(drop.rate, rate)
  }

  private tick(): void {
    const drop = this.drop
    if (drop === null || this.destroyed) return
    const now = performance.now()
    const t = drop.warpPlan + (now - drop.warpReal) * drop.rate
    const events = drop.plan.events
    while (drop.eventIndex < events.length) {
      const entry = events[drop.eventIndex]
      if (entry === undefined || entry.atMs > t) break
      drop.eventIndex += 1
      this.applyEvent(drop, entry.event)
      this.emit(entry.event)
      // 이벤트를 받은 허브가 다음 판을 걸었으면(드묾) 여기서 멈춘다.
      if (this.drop !== drop) return
    }
    while (drop.noticeIndex < drop.notices.length) {
      const notice = drop.notices[drop.noticeIndex]
      if (notice === undefined || notice.atMs > t) break
      drop.noticeIndex += 1
      this.showNotice(this.labels[notice.kind])
    }
    if (!drop.plan.instant) {
      for (const marble of drop.plan.marbles) {
        const sprite = drop.sprites[marble.index]
        if (sprite === null || sprite === undefined) continue
        const frames = drop.frames[marble.index]
        if (frames === undefined) continue
        const pos = marblePositionAt(frames, t - marble.launchAtMs)
        sprite.position.set(pos.x, pos.y)
        const badge = drop.badges[marble.index]
        if (badge !== null && badge !== undefined) badge.position.set(pos.x + this.layout.marbleRadius * 0.9, pos.y - this.layout.marbleRadius * 0.7)
      }
    }
    if (t >= drop.plan.totalMs) this.finishDrop(true)
  }

  private finishDrop(emitEnd: boolean): void {
    const drop = this.drop
    if (drop === null) return
    this.drop = null
    // 끊긴 판이면 남은 이벤트를 그림 상태에만 반영한다(소리·허브 이벤트는 내지 않는다).
    for (let i = drop.eventIndex; i < drop.plan.events.length; i += 1) {
      const entry = drop.plan.events[i]
      if (entry !== undefined) this.applyEvent(drop, entry.event, true)
    }
    for (const marble of drop.plan.marbles) {
      const sprite = drop.sprites[marble.index]
      const frames = drop.frames[marble.index]
      const last = frames?.[frames.length - 1]
      if (sprite !== null && sprite !== undefined && last !== undefined) {
        sprite.position.set(last.x, last.y)
        sprite.visible = true
      }
      const badge = drop.badges[marble.index]
      if (badge !== null && badge !== undefined) this.releaseText(badge)
    }
    this.hideTease(undefined)
    this.vignetteTo(0)
    if (emitEnd) this.emit({ type: 'spinEnd' })
    drop.resolve()
  }

  private applyEvent(drop: ActiveDrop, event: RendererEvent, silent = false): void {
    switch (event.type) {
      case 'pegLight':
        this.lightPeg(event.peg, !silent)
        return
      case 'marbleLaunch': {
        if (drop.sprites[event.marble] !== null && drop.sprites[event.marble] !== undefined) return
        const sprite = this.marblePool.acquire()
        sprite.texture = event.star ? this.textures.star : drop.input.falls ? this.textures.gold : this.textures.marble
        sprite.width = sprite.height = this.layout.marbleRadius * 2
        sprite.alpha = 1
        const first = drop.frames[event.marble]?.[0]
        if (first !== undefined) sprite.position.set(first.x, first.y)
        sprite.visible = !drop.plan.instant
        this.marbleLayer.addChild(sprite)
        drop.sprites[event.marble] = sprite
        this.leftovers.marbles.push(sprite)
        if (event.star && !silent) this.pulseLauncher(ARCADE_COLORS.pink, 0.45)
        return
      }
      case 'marbleHit': {
        const peg = pathPegs(drop.plan.marbles[event.marble]?.path ?? 0, this.config.rows)[event.row]
        if (silent) return
        if (peg !== undefined) {
          if (event.gold) this.flashPeg(peg, ARCADE_COLORS.medal, 1, 0.38)
          else this.flashPeg(peg, 0xffffff, 0.32, 0.16)
        }
        if (event.gold) this.setBadge(drop, event.marble, event.multiplier)
        return
      }
      case 'marbleSlow':
        if (silent) return
        drop.slowCount += event.phase === 'start' ? 1 : -1
        this.vignetteTo(drop.slowCount > 0 ? 1 : 0)
        return
      case 'marbleTease':
        if (silent) return
        if (event.phase === 'start') this.showTease(event.durationMs ?? 0)
        else this.hideTease(event.outcome)
        return
      case 'marbleLand':
        this.landMarble(drop, event, silent)
        return
      default:
    }
  }

  private setBadge(drop: ActiveDrop, marble: number, multiplier: number): void {
    if (multiplier <= 1) return
    let badge = drop.badges[marble] ?? null
    if (badge === null) {
      badge = this.textPool.acquire()
      badge.anchor.set(0.5)
      badge.style.fontSize = Math.max(10, Math.round(this.layout.chipFont * 0.82))
      badge.visible = true
      this.textLayer.addChild(badge)
      drop.badges[marble] = badge
    }
    badge.text = `×${multiplier}`
    badge.style.fill = multiplier >= this.config.falls.cap ? '#fff3a8' : '#ffd84a'
    // 딱지는 작게 붙는다 — 크게 피는 것은 값 칸에 든 순간뿐이다.
    badge.scale.set(1.25)
    this.track(this.boardTweens, gsap.to(badge.scale, { x: 1, y: 1, duration: 0.18, ease: 'power2.out' }))
  }

  private landMarble(drop: ActiveDrop, event: Extract<RendererEvent, { type: 'marbleLand' }>, silent: boolean): void {
    const sprite = drop.sprites[event.marble]
    const frames = drop.frames[event.marble]
    const land = frames?.[frames.length - 1]
    if (sprite !== null && sprite !== undefined && land !== undefined && drop.plan.instant) {
      sprite.position.set(land.x, land.y)
      sprite.visible = true
      if (!silent) {
        sprite.alpha = 0
        this.track(this.boardTweens, gsap.to(sprite, { alpha: 1, duration: 0.15 }))
      }
    }
    const badge = drop.badges[event.marble] ?? null
    if (badge !== null) {
      drop.badges[event.marble] = null
      if (event.value <= 0 || silent) this.releaseText(badge)
      else {
        // 0칸이 아니면 딱지가 칩으로 피어난다(아래 칩이 그 자리를 이어받는다).
        this.track(
          this.boardTweens,
          gsap.to(badge, { alpha: 0, duration: 0.18, onComplete: () => this.releaseText(badge) }),
        )
      }
    }
    if (event.value <= 0) {
      // 0칸은 낮게 «툭» — 당첨처럼 보이지 않게 테두리만 아주 잠깐.
      if (!silent) this.flashBin(event.bin, 0.25, 0.12, 0)
      return
    }
    if (event.win > 0) this.addChip(event.bin, event.value * event.multiplier, silent)
    this.flashBin(event.bin, 1, silent ? 0 : 0.35, 0.55)
    if (!silent && event.value >= 16 && !this.options.reducedMotion) {
      const rect = this.layout.bins[event.bin]
      if (rect !== undefined) {
        this.medals.burst(rect.x + rect.width / 2, rect.y, 10, this.layout.marbleRadius * 1.5, rect.y + rect.height, this.layout.dx * 4)
      }
    }
  }

  private flashBin(bin: number, peak: number, seconds: number, rest: number): void {
    const glow = this.binGlows[bin]
    if (glow === undefined) return
    gsap.killTweensOf(glow)
    if (seconds <= 0) {
      glow.alpha = rest
      return
    }
    glow.alpha = peak
    this.track(this.boardTweens, gsap.to(glow, { alpha: rest, duration: seconds, ease: 'power2.out' }))
  }

  /** 칸 바로 위 «N배» 칩. 같은 칸에 둘이면 위로 쌓는다. 배당 배수만 적고 코인은 WinStrip이 맡는다. */
  private addChip(bin: number, multiple: number, silent: boolean): void {
    const rect = this.layout.bins[bin]
    if (rect === undefined) return
    const stacked = this.leftovers.texts.filter((text) => text.label === `chip:${bin}`).length
    const text = this.textPool.acquire()
    text.anchor.set(0.5, 1)
    text.label = `chip:${bin}`
    text.text = this.labels.multiple.replace('{x}', formatBinValue(multiple))
    // 소수 배수(폭포 가운데 칸)는 한 단계 작게. 칩이 칸 폭보다 넓어 이웃 칸 칩과 겹치므로 홀수 칸은 한 줄 위로 엇갈린다.
    const font = Math.max(multiple < 1 ? 10 : 11, Math.round(this.layout.dx * (multiple < 1 ? 0.31 : 0.36)))
    text.style.fontSize = font
    text.style.fill = multiple >= 16 ? '#ffd84a' : '#fff6c9'
    text.visible = true
    const row = stacked * 2 + (bin % 2)
    text.position.set(rect.x + rect.width / 2, rect.y - 3 - row * (font + 3))
    this.textLayer.addChild(text)
    this.leftovers.texts.push(text)
    if (!silent && !this.options.reducedMotion) {
      text.scale.set(0.4)
      this.track(this.boardTweens, gsap.to(text.scale, { x: 1, y: 1, duration: 0.24, ease: 'back.out(2.2)' }))
    }
  }

  private releaseText(text: Text): void {
    const index = this.leftovers.texts.indexOf(text)
    if (index >= 0) this.leftovers.texts.splice(index, 1)
    text.label = ''
    this.textPool.release(text)
  }

  private pulseLauncher(color: number, seconds: number): void {
    gsap.killTweensOf(this.launcherGlow)
    this.launcherGlow.tint = color
    this.launcherGlow.alpha = 0.95
    this.track(this.boardTweens, gsap.to(this.launcherGlow, { alpha: 0, duration: seconds, ease: 'power2.out' }))
  }

  private showTease(durationMs: number): void {
    this.teaseTween?.kill()
    gsap.killTweensOf(this.launcherGlow)
    this.launcherGlow.tint = ARCADE_COLORS.pink
    this.launcherGlow.alpha = 0.25
    const period = 0.18
    this.teaseTween = this.track(
      this.boardTweens,
      gsap.to(this.launcherGlow, {
        alpha: 0.95,
        duration: period,
        yoyo: true,
        repeat: Math.max(1, Math.round(durationMs / 1000 / period)),
        ease: 'sine.inOut',
      }),
    )
  }

  private hideTease(outcome: 'hit' | 'miss' | undefined): void {
    if (this.teaseTween === null) return
    this.teaseTween.kill()
    this.teaseTween = null
    if (outcome === 'hit') this.pulseLauncher(ARCADE_COLORS.pink, 0.6)
    else {
      gsap.killTweensOf(this.launcherGlow)
      this.track(this.boardTweens, gsap.to(this.launcherGlow, { alpha: 0, duration: 0.2 }))
    }
  }

  private vignetteTo(alpha: number): void {
    if (this.vignette.alpha === alpha && this.vignetteTween === null) return
    this.vignetteTween?.kill()
    this.vignetteTween = this.track(
      this.boardTweens,
      gsap.to(this.vignette, {
        alpha,
        duration: 0.2,
        onComplete: () => {
          this.vignetteTween = null
        },
      }),
    )
  }

  private showNotice(label: string): void {
    if (label === '') return
    this.noticeTween?.kill()
    this.noticeText.text = label
    this.layoutNotice()
    this.noticeBg.alpha = 1
    this.noticeText.alpha = 1
    const hold = (this.options.reducedMotion ? 600 : NOTICE_MS) / 1000
    this.noticeTween = this.track(
      this.boardTweens,
      gsap.to([this.noticeBg, this.noticeText], { alpha: 0, duration: 0.22, delay: hold, ease: 'power1.in' }),
    )
  }

  /** 지난 판 화면(칸 안 구슬·칩·메달·불빛 반짝임)을 걷어 풀에 돌려준다. */
  private clearBoardFx(): void {
    for (const tween of this.boardTweens) tween.kill()
    this.boardTweens.clear()
    this.teaseTween = null
    this.vignetteTween = null
    this.noticeTween = null
    this.noticeBg.alpha = 0
    this.noticeText.alpha = 0
    this.vignette.alpha = 0
    this.launcherGlow.alpha = 0
    for (const sprite of this.leftovers.marbles) this.marblePool.release(sprite)
    for (const text of [...this.leftovers.texts]) this.releaseText(text)
    this.leftovers = { marbles: [], texts: [], bins: [], input: null }
    for (const glow of this.binGlows) {
      gsap.killTweensOf(glow)
      glow.alpha = 0
    }
    for (const flash of this.flashSprites) {
      gsap.killTweensOf(flash)
      flash.alpha = 0
    }
    this.medals.stopAll()
  }

  private track<T extends gsap.core.Animation>(set: Set<gsap.core.Animation>, tween: T): T {
    set.add(tween)
    tween.eventCallback('onComplete', ((original) => () => {
      set.delete(tween)
      original?.()
    })(tween.eventCallback('onComplete') as (() => void) | undefined))
    return tween
  }

  private emit(event: RendererEvent): void {
    this.options.onEvent?.(event)
  }

  // ------------------------------------------------------------------ 당첨 연출

  showWins(wins: WinLine[], opts?: ShowWinsOptions): Promise<void> {
    this.clearWins()
    const token = this.winToken
    // 판에 선을 긋지 않는다. B단계(구슬별 순차)는 없고 A단계(합계)와 피처 단계만 — 구슬별 결과는 칸 위 칩이 이미 보인다.
    const steps = buildPresentation(
      wins,
      this.math,
      presentationOptionsFor({ ...opts, mode: 'standard' }, this.options.reducedMotion, this.spinSpeed),
    ).filter((step) => step.phase !== 'line')
    if (steps.length === 0) return Promise.resolve()
    const first = steps[0]
    const totalWin = first?.phase === 'all' ? first.totalWin : 0
    // 본전 판(유료 판 합이 정확히 베팅 1배): 칩과 숫자만. 경로 빛·칸 맥동 없이 조용히.
    const breakEven = opts?.paid !== false && opts?.totalBet !== undefined && totalWin === opts.totalBet
    if (first?.phase === 'all' && first.tier !== 'none' && !this.options.reducedMotion) {
      const window = this.geometry.window
      const count = first.tier === 'max' ? 28 : first.tier === 'epic' ? 22 : first.tier === 'mega' ? 16 : 12
      this.medals.burst(window.x + window.width / 2, window.y + window.height * 0.82, count, this.layout.marbleRadius * 1.7, window.y + window.height, window.width * 0.9)
    }
    const handle = runPresentation(steps, {
      render: (step, context) => this.renderWinStep(step, context.cycle, breakEven),
      wait: (ms) => this.wait(ms),
      cancelled: () => token !== this.winToken || this.destroyed,
      loop: false,
    })
    this.winSkip = handle.skip
    return handle.firstPass
  }

  private renderWinStep(step: PresentationStep, cycle: number, breakEven: boolean): void {
    const input = this.leftovers.input
    if (step.phase === 'all') {
      if (!breakEven && step.quiet !== true && input !== null) this.highlightWinningPaths(input)
      this.emit({ type: 'winCycle', cycle, totalWin: step.totalWin })
      this.emit({
        type: 'winTotal',
        totalWin: step.totalWin,
        tier: step.tier,
        band: step.band,
        durationMs: step.quiet === true ? 0 : step.rollupMs,
      })
      return
    }
    if (step.phase === 'feature') {
      if (input !== null) {
        input.marbles.forEach((marble) => {
          if (!marble.star) return
          const glow = this.binGlows[marble.bin]
          if (glow === undefined) return
          glow.tint = ARCADE_COLORS.pink
          gsap.killTweensOf(glow)
          glow.alpha = 1
          this.track(this.winTweens, gsap.to(glow, { alpha: 0.4, duration: 0.35, yoyo: true, repeat: 1, ease: 'sine.inOut' }))
        })
      }
      this.emit({ type: 'featureTriggered', feature: step.feature })
    }
  }

  /** 값을 받은 구슬이 지나간 핀이 차례로 짧게 빛난다(선 없음). 칸은 맥동한다. */
  private highlightWinningPaths(input: PegDropInput): void {
    const reduced = this.options.reducedMotion
    input.marbles.forEach((marble, index) => {
      if (marble.win <= 0) return
      const glow = this.binGlows[marble.bin]
      if (glow !== undefined) {
        gsap.killTweensOf(glow)
        glow.tint = 0xffffff
        glow.alpha = 1
        if (!reduced) this.track(this.winTweens, gsap.to(glow, { alpha: 0.6, duration: 0.4, ease: 'power2.out' }))
      }
      if (reduced) return
      pathPegs(marble.path, this.config.rows).forEach((peg, row) => {
        const flash = this.flashSprites[peg]
        if (flash === undefined) return
        const tween = gsap.fromTo(
          flash,
          { alpha: 0.85 },
          {
            alpha: 0,
            duration: 0.32,
            delay: index * 0.12 + row * 0.045,
            ease: 'power2.out',
            immediateRender: false,
            onStart: () => {
              flash.tint = ARCADE_COLORS.sky
            },
          },
        )
        this.track(this.winTweens, tween)
      })
    })
  }

  skipWins(): void {
    this.winSkip?.()
  }

  clearWins(): void {
    this.winToken += 1
    this.winSkip = null
    for (const tween of this.winTweens) tween.kill()
    this.winTweens.clear()
    for (const glow of this.binGlows) glow.tint = 0xffffff
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const id = setTimeout(() => {
        this.timers.delete(id)
        resolve()
      }, ms)
      this.timers.set(id, resolve)
    })
  }

  // ------------------------------------------------------------------ 모드(구슬 폭포)

  setMode(mode: RendererMode): void {
    const target = modeTransitionTarget(this.mode, mode)
    if (target !== null) this.clearWins()
    this.mode = mode
    if (target === null) {
      if (mode.immediate === true) {
        this.finishModeTransition()
        this.applyModeSwap(isFreeSpinsActive(mode) ? 'freeSpins' : 'base', false)
      }
      return
    }
    this.playModeTransition(target)
  }

  private playModeTransition(to: ModeTarget): void {
    this.finishModeTransition()
    const clip = this.planClip(to)
    const plan = buildModeTransition(to, {
      hasFreeSpinsBackground: this.freeSpinsSprite !== null,
      reducedMotion: this.options.reducedMotion,
      speed: this.spinSpeed,
      ...(clip === null ? {} : { clipOpaqueMs: clip.opaqueMs }),
      ...(clip?.durationMs === undefined ? {} : { clipDurationMs: clip.durationMs }),
    })
    this.modeTransitionTo = to
    this.emit({ type: 'modeTransition', to, phase: 'start' })
    this.curtain.visible = true
    this.curtain.alpha = 0
    if (clip !== null) {
      const handle = this.transitionClips.get(to)
      if (handle !== undefined) {
        this.transitionClip = handle
        this.clipShowing = false
      }
    }
    const progress = { tMs: 0 }
    // 정지 그림(`still: true`)은 0→1로 나타나고 전체 길이 동안 살짝 커지며 가장자리 빛이 숨쉰다(릴 렌더러와 같은 함수).
    const still = clip?.still === true
    this.transitionStill = still
    const applyAlpha = (): void => {
      this.curtain.alpha = curtainAlphaAt(plan, progress.tMs, this.clipShowing)
      if (!still) {
        this.transitionClip?.setAlpha(clipAlphaAt(plan, progress.tMs))
        return
      }
      this.transitionClip?.setAlpha(stillAlphaAt(plan, progress.tMs))
      const motion = stillMotionAt(progress.tMs, plan.totalMs, this.options.reducedMotion)
      this.transitionClip?.setMotion(motion.scale, motion.glowAlpha)
    }
    const timeline = gsap.timeline({ onComplete: () => this.finishModeTransition() })
    timeline
      .call(() => this.startClip(), undefined, 0)
      .to(progress, { tMs: plan.totalMs, duration: plan.totalMs / 1000, ease: 'none', onUpdate: applyAlpha }, 0)
      .call(() => this.applyModeSwap(to, true), undefined, plan.swapAtMs / 1000)
    this.modeTransition = timeline
  }

  private planClip(to: ModeTarget): TransitionClipPlan | null {
    return planTransitionClip({
      clip: transitionClipFor(this.options.theme, to),
      reducedMotion: this.options.reducedMotion,
      speed: this.spinSpeed,
      defaultOpaqueMs: MODE_COVER_IN_MS,
      bannerMs: MODE_BANNER_MS * (MODE_TRANSITION_SPEED_SCALE[this.spinSpeed] ?? 1),
    })
  }

  private startClip(): void {
    const clip = this.transitionClip
    if (clip === null) return
    const show = (): void => {
      // 정지 그림은 0에서 나타나야 한다(첫 프레임이 1로 번쩍이지 않게).
      clip.setAlpha(this.transitionStill ? 0 : 1)
      clip.play()
      this.clipShowing = true
    }
    if (clip.isReady()) {
      show()
      return
    }
    this.cancelClipWait = clip.whenReady(() => {
      this.cancelClipWait = null
      if (this.transitionClip !== clip || this.modeTransitionTo === null) return
      show()
    })
  }

  private releaseClip(): void {
    this.cancelClipWait?.()
    this.cancelClipWait = null
    const clip = this.transitionClip
    if (clip === null) return
    this.transitionClip = null
    this.clipShowing = false
    clip.reset()
  }

  /** 커튼이 화면을 덮은 순간 배경·판 모양을 갈아 끼운다. 기본 판으로 돌아오면 켜진 핀이 한꺼번에 꺼진다. */
  private applyModeSwap(to: ModeTarget, animate: boolean): void {
    const falls = to === 'freeSpins'
    const changed = falls !== this.fallsVisible
    this.fallsVisible = falls
    if (this.freeSpinsSprite !== null) this.freeSpinsSprite.visible = falls
    this.tint.visible = falls && this.freeSpinsSprite === null
    if (!changed) return
    this.finishDrop(false)
    this.clearBoardFx()
    this.drawPanel()
    this.drawBins()
    if (!falls) this.setLit([])
    else if (animate && !this.options.reducedMotion) {
      // 판 이월: 진입 판의 황금 핀이 금빛으로 다시 한 번 «딸깍».
      for (const peg of this.lit) this.flashPeg(peg, ARCADE_COLORS.medal, 1, 0.5)
    }
  }

  private finishModeTransition(): void {
    const to = this.modeTransitionTo
    this.modeTransition?.kill()
    this.modeTransition = null
    if (to === null) {
      this.releaseClip()
      return
    }
    this.modeTransitionTo = null
    this.applyModeSwap(to, false)
    this.releaseClip()
    this.curtain.visible = false
    this.curtain.alpha = 0
    this.emit({ type: 'modeTransition', to, phase: 'end' })
  }

  private warmTransitionClips(): void {
    for (const to of ['freeSpins', 'base'] as const) {
      const clip = transitionClipFor(this.options.theme, to)
      if (clip === undefined) continue
      // 모션 축소에서는 영상 클립을 틀지 않으니 받지도 않는다. 정지 그림은 축소에서도 보여 주므로 받는다.
      if (this.options.reducedMotion && clip.still !== true) continue
      try {
        const handle = createTransitionClip(clip.src, { container: this.options.container, logger: this.clipLog })
        if (handle === null) {
          warnTransitionClip(this.clipLog, clip.src)
          continue
        }
        this.transitionClips.set(to, handle)
      } catch (error) {
        this.clipLog.always('클립 미리 받기 실패', { to, url: clip.src, error })
      }
    }
  }

  // ------------------------------------------------------------------ 복원·조회

  setPegBoardView(view: { lit: readonly number[] } | null): void {
    if (this.drop !== null) return
    this.setLit(view?.lit ?? [])
  }

  getFrameRect(): PegFrameRects {
    const toCell = (rect: Rect): CellRect => ({ x: rect.x, y: rect.y, w: rect.width, h: rect.height })
    const { frame, window, marquee, logo } = this.geometry
    return { frame: toCell(frame), window: toCell(window), marquee: toCell(marquee), logo: logo === null ? null : toCell(logo) }
  }

  /** 구슬 `reel`이 들어간 칸(지난 판 기준). 그 구슬이 없으면 발사구. */
  getCellRect(reel: number, _row: number): CellRect {
    const bin = this.leftovers.bins[reel]
    const rect = bin === undefined ? undefined : this.layout.bins[bin]
    if (rect !== undefined) return { x: rect.x, y: rect.y, w: rect.width, h: rect.height }
    const { x, y, size } = this.layout.launcher
    return { x: x - size / 2, y: y - size / 2, w: size, h: size }
  }

  diagnostics(): RendererDiagnostics {
    const base = emptyDiagnostics()
    return {
      ...base,
      pools: { ...base.pools, symbolFx: this.textPool.stats, particles: this.medals.stats, mutation: this.marblePool.stats },
      particleBudget: {
        inUse: this.medals.liveCount,
        capacity: MEDAL_BURST_MAX * 2,
        free: MEDAL_BURST_MAX * 2 - this.medals.liveCount,
      },
      textures: { ...base.textures, owned: this.ownedTextures.snapshot },
      pegBoard: {
        marblesLive: this.marblePool.live,
        marblesCreated: this.marblePool.stats.created,
        textsLive: this.textPool.live,
        textsCreated: this.textPool.stats.created,
        medalsLive: this.medals.liveCount,
        liveTweens: this.liveTweenCount(),
        lit: this.lit.size,
      },
    }
  }

  /** 아직 끝나지도 끊기지도 않은 트윈 수(지연 대기 포함). 판이 끝나고 연출이 가라앉으면 0이어야 한다. */
  private liveTweenCount(): number {
    const targets: object[] = [
      ...this.flashSprites,
      ...this.binGlows,
      ...this.goldSprites.map((sprite) => sprite.scale),
      this.launcherGlow,
      this.vignette,
      this.noticeBg,
      this.noticeText,
      ...this.leftovers.marbles,
      ...this.leftovers.texts,
      ...this.leftovers.texts.map((text) => text.scale),
    ]
    return gsap.getTweensOf(targets).length + (this.modeTransition === null ? 0 : 1) + this.medals.tweenCount
  }

  // ------------------------------------------------------------------ 릴 전용(빈 동작)·수명

  endRespin(): Promise<void> {
    return Promise.resolve()
  }

  playFrost(): Promise<void> {
    return Promise.resolve()
  }

  skipFrost(): void {}

  setGardenView(): void {}

  setSpinningIdle(): void {}

  setSpinSpeed(speed: SpinSpeed): void {
    this.spinSpeed = speed
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    if (paused) this.app.ticker.stop()
    else this.app.ticker.start()
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.finishModeTransition()
    this.releaseClip()
    for (const handle of this.transitionClips.values()) handle.dispose()
    this.transitionClips.clear()
    this.clearWins()
    this.finishDrop(false)
    this.clearBoardFx()
    for (const [id, resolve] of this.timers) {
      clearTimeout(id)
      resolve()
    }
    this.timers.clear()
    this.app.ticker.remove(this.onTick)
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.options.container.style.overflow = this.previousOverflow
    this.options.container.style.position = this.previousPosition
    this.medals.destroy()
    this.app.destroy({ removeView: true }, { children: true })
    this.ownedTextures.destroyAll()
    // Assets.load로 받은 테마 그림은 전역 캐시 소유다 — 빌림 장부에 «다 썼다»만 알린다(R1).
    this.assetLease?.releaseAll()
    this.marblePool.clear()
    this.textPool.clear()
  }
}

/** 핀 판 코어를 만든다. 테마 그림이 없거나 실패한 자리는 코드로 그린 대체 그림으로 동작한다. */
export async function createPegBoardCore(options: ResolvedRendererOptions): Promise<RendererCore> {
  const app = new Application()
  await app.init({
    width: FALLBACK_CONTAINER_WIDTH,
    height: FALLBACK_CONTAINER_WIDTH,
    backgroundAlpha: 0,
    antialias: true,
    autoDensity: true,
    resolution: resolveResolution(),
  })
  app.canvas.style.display = 'block'
  app.canvas.style.margin = '0 auto'
  app.canvas.style.touchAction = 'manipulation'
  options.container.appendChild(app.canvas)

  const theme = options.theme
  const registry = new TextureRegistry()
  const lease = new AssetLease()
  const starId = options.math.pegBoard?.star.symbol ?? 'star'
  const normalId = options.math.symbols.find((symbol) => symbol.id !== starId)?.id ?? 'marble'
  const [background, freeSpins, frame, marble, star, gold, medal, launcher, titleLogo] = await Promise.all([
    loadImageTexture(theme.background, lease),
    loadImageTexture(theme.backgroundFreeSpins, lease),
    loadFrameTexture(theme.frame, registry, lease),
    loadImageTexture(theme.symbols[normalId], lease),
    loadImageTexture(theme.symbols[starId], lease),
    loadImageTexture(theme.props?.['marbleGold'], lease),
    loadImageTexture(theme.props?.['medal'], lease),
    loadImageTexture(theme.props?.['launcher'], lease),
    loadImageTexture(theme.titleLogo, lease),
  ])
  const baked = createPegBoardTextures(registry, { marble, star, gold, medal })
  return new PegBoardCore(options, app, { ...baked, background, freeSpins, frame, launcher, titleLogo }, registry, lease)
}


import { Application, Assets, Color, Container, Graphics, Sprite, type Texture } from 'pixi.js'
import { gsap } from 'gsap'
import type { CoinCell, GameMath, GardenBounds, GardenSeed, GardenTrigger, GridPosition, SymbolId, WinLine } from '@tgslot/slot-engine'
import {
  ACCEL_DISTANCE_RATIO,
  ACCEL_TIME_RATIO,
  FALLBACK_CONTAINER_WIDTH,
  DIM_ALPHA,
  FREE_SPINS_EDGE_ALPHA,
  FREE_SPINS_EDGE_STROKE_PX,
  IDLE_AMPLITUDE_SYMBOLS,
  MODE_CURTAIN_COLOR,
  MODE_TINT_ALPHA,
  MODE_BANNER_MS,
  MODE_CLIP_MIN_COVERED_MS,
  MODE_COVER_IN_MS,
  MODE_TRANSITION_SPEED_SCALE,
  PHASE_CROSSFADE_MS,
  SCATTER_RING_PULSE_MS,
  SCATTER_RING_SCALE,
  SCATTER_RING_STROKE_PX,
  IDLE_CYCLE_MS,
  LANDING_SETTLE_SYMBOLS,
  PULL_UP_SYMBOLS,
  SKIP_SETTLE_SYMBOLS,
  SKIP_MUTATION_MS,
  MUTATION_SPRITE_POOL_MAX,
  SYMBOL_FILL_RATIO,
  WIN_GLOW_LAYERS,
  WIN_HIGHLIGHT_STROKE_PX,
  WIN_LINE_ALPHA,
  WIN_LINE_STROKE_PX,
} from '../constants.js'
import {
  dedupePositions,
  normalizePosition,
  spinTargetPosition,
  stopsToGrid,
  wrapIndex,
} from '../grid.js'
import {
  cellPitch,
  cellRect,
  computeFrameLayout,
  computeLayout,
  computeWindowFitLayout,
  paylinePoints,
  positionRects,
  reelLeft,
  rowTop,
  symbolCenter,
  type Layout,
  type Point,
  type Rect,
} from '../layout.js'
import { resolveResolution } from '../motion.js'
import { resolveFrameWindow } from '../theme.js'
import {
  buildSkipPlan,
  buildSpinPlan,
  winStartDelayMs,
  type ReelSpinPlan,
  type SpinPlan,
  type SpinSpeed,
} from '../timing.js'
import { anticipatedReels, anticipationOutcome, featureTriggerCount, scatterCountsByReel } from '../anticipation.js'
import { coinAnticipatedReels, coinCountsByReel } from '../coinAnticipation.js'
import { crawlStepAt, crawlTravel, planCrawl, type CrawlCurve } from '../reelCrawl.js'
import { AnticipationFx, type AnticipationOutcome, type FxRect } from './anticipationFx.js'
import {
  buildRespinPlan,
  compressRespin,
  compressRespinStep,
  respinCollectDurations,
  respinPulseGapMs,
  respinSkipStepMs,
  respinSkipWrapMs,
  respinWrapDurations,
  type RespinPlan,
  type RespinPlanStep,
  type RespinWrapPlan,
} from '../respin.js'
import { RESPIN_COVERED_HOLD_MS, RESPIN_FULL_HOLD_MS, RESPIN_SHAKE_AMPLITUDE, RESPIN_SHAKE_MS } from '../respinConstants.js'
import type { RendererMode } from '../features.js'
import {
  buildModeTransition,
  clipAlphaAt,
  curtainAlphaAt,
  isFreeSpinsActive,
  modeTransitionTarget,
  stillAlphaAt,
  type ModeTarget,
  type TransitionPlan,
} from '../transition.js'
import {
  planTransitionClip,
  stillMotionAt,
  transitionClipFor,
  transitionClipSkipReason,
  type TransitionClipLogger,
  type TransitionClipPlan,
} from '../transitionClip.js'
import { paylineColor } from '../wins.js'
import { resolveFxEffect, resolveSymbolFx, BUILTIN_FX } from '../fx.js'
import { isSheetOnly, planSheetFx } from '../sheet.js'
import {
  buildPresentation,
  firstPassStepCount,
  presentationOptionsFor,
  runPresentation,
  shouldLoopPresentation,
  winLineEvent,
  type PresentationStep,
  type PresentationStepContext,
} from '../presentation.js'
import {
  buildCascadePlan,
  cascadeSkipStepMs,
  compressCascadeStep,
  type CascadePlan,
  type CascadePlanStep,
  type CascadeStepDurations,
} from '../cascade.js'
import { CascadeSpritePool, playCascadeFx, type CascadeFxHandle } from './cascadeFx.js'
import {
  GARDEN_CAMERA_RESET_MS,
  GARDEN_IDENTITY_CAMERA,
  GARDEN_SKIP_GROW_MS,
  buildGardenPlan,
  buildGardenSunPlan,
  compressGardenStep,
  gardenActiveReels,
  gardenAnticipatedReels,
  gardenBounds,
  gardenCameraFor,
  gardenCellRect,
  gardenPlanIndexOf,
  gardenSkipStepMs,
  gardenTriggerCount,
  gardenWindowFromStops,
  sameGardenBounds,
  type GardenCamera,
  type GardenPlan,
  type GardenPlanStep,
  type GardenStepDurations,
} from '../garden.js'
import { GardenScene, type GardenFxHandle } from './gardenFx.js'
import { LayerSpritePool } from './spritePool.js'
import {
  applyMutationEventsToGrid,
  buildMutationPlan,
  compressMutationStep,
  expireMutationOverlay,
  fadeMutationOverlay,
  holdMutationOverlay,
  mutationOverlaySymbolAt,
  mutationReels,
  releaseMutationOverlayReel,
  NO_MUTATION_OVERLAY,
  type MutationOverlay,
  type MutationPlan,
  type MutationStep,
} from '../mutations.js'
import type { RendererCore, ResolvedRendererOptions } from '../internal.js'
import type { ResolvedFxEffect } from '../fx.js'
import { TextureRegistry } from '../textureRegistry.js'
import type { CellRect, RendererEvent, ShowWinsOptions, SpinHandle, SpinToOptions } from '../types.js'
import { DEFAULT_SPIN_SPEED, MAX_COIN_PARTICLES } from '../constants.js'
import { WIN_BAND_COIN_COUNT } from '../winBands.js'
import { createSparkleTexture, startSparkles, type AmbientEffect } from './ambient.js'
import { burstCelebration, burstCoins, burstConfetti, coinCountForTier, burstScatters } from './coins.js'
import {
  celebrationLevelForWinTier,
  celebrationParticleCount,
  opaqueHex,
  planCelebrationParticles,
  resolveCelebrationSkin,
  type CelebrationParticleLook,
  type ResolvedCelebrationSkin,
} from '../celebration.js'
import {
  createCelebrationShapeTexture,
  createCoinTexture,
  createSolidTexture,
  loadBackgroundTexture,
  loadFrameTexture,
  loadImageTexture,
  loadSymbolTextures,
  themeAssetSnapshot,
  AssetLease,
} from './textures.js'
import {
  createFxTextures,
  playSymbolFxSet,
  SymbolFxPool,
  type FxTextures,
  type SymbolFxHandle,
} from './symbolFx.js'
import {
  loadSheetFrames,
  peekSheet,
  playSheetFx,
  releaseSheet,
  retainSheet,
  sheetTextureSnapshot,
  SheetSpritePool,
  type LoadedSheet,
} from './sheetFx.js'
import { ParticlePool } from './particles.js'
import type { RendererDiagnostics } from '../diagnostics.js'
import { planReelBackdrop } from '../backdrop.js'
import {
  createDevTransitionClipLogger,
  createTransitionClip,
  warnTransitionClip,
  type TransitionClipHandle,
} from './transitionClip.js'
import {
  playMutationFx,
  MutationSpritePool,
  type MutationCellTarget,
  type MutationFxHandle,
} from './mutationFx.js'
import { CoinFaceCache, createBadgeTexture } from './coinFace.js'
import { RespinScene, type RespinHandle } from './respinFx.js'
import { buildFrostPlan, compressFrost, type FrostPlan, type FrostPlayInput, type FrostSpeed } from '../frost.js'
import { VOID_SYMBOL, reelWindowRects, replaceVoidCells, shapeHeights, withReelOffsets } from '../shapeLayout.js'
import {
  anticipatedGroups,
  buildOrderedSpinPlan,
  centerStopOrder,
  groupDone,
  groupIndexOf,
  shapeScatterCounts,
} from '../stopOrder.js'
import { drawDiamondBacking } from './diamondBacking.js'
import { FrostScene } from './frostFx.js'
import { planTitleLogo } from '../titleLogo.js'
import { StagePropLayer } from './stageProps.js'
import { CardFaceCache, type CardArt } from './cardFaceCache.js'
import { CARD_DIM_TINT, DealScene } from './dealFx.js'
import type { RevealInput } from '../reveal.js'
import { ToyBoxScene, type BoxTurnPhase, type TurnFxHandle } from './turnBoxFx.js'
import { turnSkipSchedule, type TurnStepDurations } from '../cascadeTurn.js'

/** 코인 리스핀 팩이 읽는 `theme.props` 키. 없는 키는 코드로 그린 대체 그림으로 동작한다. */
const PROP_KEYS = ['coin-small', 'coin-medium', 'coin-large', 'treasure-top', 'tentacle'] as const
type PropKey = (typeof PROP_KEYS)[number]
type PropTextures = Partial<Record<PropKey, Texture>>

/** 정원 팩이 읽는 `theme.props` 그림. 없는 것은 코드로 그린 대체 그림으로 동작한다. */
interface GardenProps {
  pot: Texture | null
  seeds: (Texture | null)[]
}

interface Cell {
  view: Container
  sprite: Sprite
  symbol: SymbolId | null
  /** 이 칸이 지금 입고 있는 코인 얼굴. 없으면 심볼 그림 그대로다. */
  face: Texture | null
}

/** 회전 중인 릴 하나. 스킵할 때 필요한 것만 담는다. */
interface ActiveReel {
  timeline: gsap.core.Timeline
  view: ReelView
  stop: number
  stripLength: number
  token: number
  land: () => void
  /** 이미 스킵된 릴인지. 두 번째 호출은 아무 일도 하지 않는다. */
  skipped: boolean
}

interface ReelView {
  root: Container
  cells: Cell[]
  /** 화면 행 0에 오는 스트립 위치. 소수부는 칸 사이 이동량이다. */
  position: number
  /** 유휴 모션이 더하는 미세 오프셋. `position`을 더럽히지 않는다. */
  idleOffset: number
  /**
   * 코인 금액 얼굴을 다는 중인가. 릴이 멈추러 들어가는 순간부터 켠다 — 착지 프레임에서 «제자리 교체»가 보이지 않게
   * 서는 자리의 코인은 감속하며 들어올 때부터 이미 금액을 달고 있다.
   */
  faceOn: boolean
}

/**
 * 한 번 계산된 화면 배치.
 * 프레임 아트가 있으면 캔버스는 프레임 크기이고 릴은 창 안으로 밀려 들어간다.
 * 없으면 캔버스가 곧 릴 레이아웃이고 오프셋은 0이다 (기존 벡터 베젤 동작 그대로).
 */
interface Geometry {
  canvasWidth: number
  canvasHeight: number
  /** 프레임 스프라이트를 놓을 사각형. 프레임 이미지가 없으면 null. 캔버스 밖으로 나갈 수 있다. */
  frameRect: Rect | null
  /** 릴 창(캔버스 좌표). 프레임 이미지가 없으면 null. */
  window: Rect | null
  /** 릴 레이아웃. 좌표는 `content`를 원점으로 하는 지역 좌표계다. */
  layout: Layout
  /** 릴 레이아웃이 놓이는 캔버스 좌표. */
  content: Point
  framed: boolean
}

class PixiRenderer implements RendererCore {
  /** 얼림 팩은 프리스핀에서 `options.math`의 스트립만 갈아 끼운다(`selectStrips`). 그래서 읽기 전용이 아니다. */
  private options: ResolvedRendererOptions
  /** 처음 받은 math. 프리스핀 스트립을 갈아 끼워도 이쪽은 그대로다. */
  private readonly baseMath: GameMath
  /** 프리스핀 스트립을 입힌 사본. 처음 쓸 때 한 번 만든다. */
  private freeMathCache: GameMath | null = null
  /** 릴별 높이가 다른 판(마름모)이면 높이 목록. 직사각 판은 null이고 아래 모양 코드는 전부 건너뛴다. */
  private readonly shape: readonly number[] | null
  /** 릴 정지 순서(묶음). 모양 판에서만 있고 가운데부터면 `[[2],[1,3],[0,4]]`. */
  private readonly stopOrder: number[][] | null
  private readonly shapeBacking = new Graphics()
  private readonly shapeVeil = new Graphics()
  /** 얼음 덮개 층(콘텐츠 좌표). 승리 오버레이 위, 파티클 아래. */
  private readonly frostLayer = new Container()
  /** 오로라 막대 층(캔버스 좌표, 프레임 위). */
  private readonly frostTop = new Container()
  private frostScene: FrostScene | null = null
  /** 카드 공개 모드(`theme.reveal`)만. 카드 앞면 텍스처 캐시와 뒤집기 무대. 그 밖의 팩은 null이고 기존 경로 그대로다. */
  private readonly cardFaces: CardFaceCache | null
  private readonly dealScene: DealScene | null
  /** 칸이 지금 쥐고 있는 카드 텍스처(참조 수). 칸 심볼이 바뀌면 옛것을 놓고 새것을 쥔다. */
  private readonly cardHeld = new Map<Cell, SymbolId>()
  /** 돌아가는 장난감 상자 무대(`cascade.turn` 팩만). 상자 테두리는 늘 보이고, 회전 단계를 재생한다. */
  private toyBox: ToyBoxScene | null = null
  private landedReels = new Set<number>()
  private frostRun = 0
  private frostSkipped = false
  private frostActive = false
  private readonly app: Application
  private readonly textures: Map<SymbolId, Texture>
  private readonly coinTexture: Texture
  /** 이 게임의 빅윈 스킨. 허브 오버레이와 같은 `resolveCelebrationSkin` 결과다. */
  private readonly celebration: ResolvedCelebrationSkin
  /** 모양×색 텍스처. 첫 빅윈에 그려 두고 렌더러가 내려갈 때 `ownedTextures`와 함께 파괴된다. */
  private readonly celebrationTextures = new Map<string, Texture>()
  private readonly confettiTexture: Texture
  /** 이 인스턴스가 직접 만든 텍스처. 해제할 때 GPU 리소스까지 되돌려준다. */
  private readonly ownedTextures: TextureRegistry

  private geometry: Geometry
  private readonly root = new Container()
  private readonly backgroundLayer = new Container()
  private readonly frameGraphics = new Graphics()
  /** 릴·마스크·승리 오버레이를 함께 옮기는 층. 프레임 창 위치로 통째로 민다. */
  private readonly contentLayer = new Container()
  /**
   * 릴 창 뒤 패널. 배경 **위**, 심볼·프레임 **아래**에 놓이도록 콘텐츠 층의 맨 앞에 둔다.
   * 콘텐츠 층에 넣었으므로 프레임 창 위치가 바뀌어도 좌표가 저절로 따라간다.
   * 배경이 프리스핀 것으로 갈려도 이 판은 그대로다 — 배경 층과 아예 다른 층이다.
   */
  private readonly backdropGraphics = new Graphics()
  private readonly reelsLayer = new Container()
  private readonly maskGraphics = new Graphics()
  private readonly winGraphics = new Graphics()
  private readonly fxLayer = new Container()
  /** 변형 연출의 기둥·먼지가 사는 층. 릴 마스크 밖이라 잘리지 않는다. */
  private readonly mutationLayer = new Container()
  /** 변형 파티클 재사용 풀. 스핀마다 수백 개를 새로 만들지 않으려고 둔다. */
  private readonly mutationPool = new MutationSpritePool(this.mutationLayer)
  /** 연쇄 심볼이 사는 층. 릴 마스크 안(`reelsLayer`의 맨 위 자식)이다. */
  private readonly cascadeLayer = new Container()
  private readonly cascadeSprites = new CascadeSpritePool(this.cascadeLayer, MUTATION_SPRITE_POOL_MAX)
  private readonly cascadeOutline = new Graphics()
  /**
   * 정원 카메라 층(`math.growBoard` 팩만 쓴다). 릴·연출 층을 담아 활성 n×n이 창을 채우도록 배율로 옮긴다.
   * 마스크는 이 층 **밖**(콘텐츠 층)에 있어 창 크기는 배율과 무관하다. 정원이 아니면 비어 있고 쓰지 않는다.
   */
  private readonly cameraLayer = new Container()
  private cameraState: GardenCamera = { ...GARDEN_IDENTITY_CAMERA }
  private cameraTween: gsap.core.Tween | null = null
  private gardenScene: GardenScene | null = null
  /** 카메라가 보고 있는(또는 보러 가는) 활성 범위. 정원 팩이 아니면 null. */
  private gardenView: GardenBounds | null = null
  /** 정원 연출 전용 풀. 8×8 한 단계가 심볼·리필·파편을 많이 쓰므로 연쇄 풀과 따로 둔다. */
  private readonly gardenSymbols = new CascadeSpritePool(this.cascadeLayer, MUTATION_SPRITE_POOL_MAX)
  private readonly gardenDebris = new LayerSpritePool(this.mutationLayer, MUTATION_SPRITE_POOL_MAX)
  /** 지금 릴이 읽는 스트립. 정원 프리스핀은 `bonus.strips`다. 나머지 팩은 늘 `math.strips`. */
  private strips: readonly (readonly SymbolId[])[]
  private activeGarden: { finish: () => void; compress: () => void } | null = null
  /** 정원 팩: 지금 쥐고 있는 프리스핀 배경 텍스처(프리스핀 동안만). */
  private freeSpinsBackground: Texture | null = null
  private freeSpinsBackgroundLoading = false
  /** 이번 스핀에서 소리를 내는 활성 열 범위(정원). 정원이 아니면 null. */
  private spinActive: { from: number; count: number } | null = null
  /** 승리 파티클 재사용 풀 겸 총량 예산. 코인·색종이·스캐터가 이 하나를 나눠 쓴다. */
  private readonly particlePool = new ParticlePool(this.fxLayer)
  /**
   * 시트 애니메이션 스프라이트 풀.
   * 승리 순환은 다음 스핀까지 계속 돈다 — 한 바퀴마다 새로 만들면 그 수가 초 단위로 쌓인다.
   */
  private readonly sheetSprites: SheetSpritePool
  /**
   * 절차적 심볼 연출(광채·빛줄기·분할 flash·파티클)의 덧그림 풀.
   * 시트가 없는 심볼은 순환 한 바퀴마다 이것들을 다시 건다.
   */
  private readonly symbolFxPool = new SymbolFxPool()
  /**
   * 이 렌더러가 붙잡고 있는 시트 URL.
   *
   * 시트당 정확히 한 번만 붙잡고 `destroy()`에서 전부 놓는다. 그래야 아틀라스의 수명이
   * "이 게임 화면이 살아 있는 동안"과 맞는다 — 만든 쪽이 아니라 쓰는 쪽을 따르는 규칙이다.
   */
  private readonly retainedSheets = new Set<string>()
  /** 스캐터 링. 맥동하느라 alpha가 계속 움직여서 다른 것과 섞으면 안 된다. */
  private readonly featureGraphics = new Graphics()
  /** 프리스핀 창 테두리. 전환이 이 층의 alpha를 0에서 끌어올린다. */
  private readonly modeGraphics = new Graphics()

  private readonly reels: ReelView[] = []
  private readonly backgroundSprite: Sprite | null
  /** 프리스핀 배경. 이미지가 없으면 금빛 틴트 스프라이트가 대신 선다. */
  private readonly freeSpinsSprite: Sprite
  /**
   * 전환 커튼. 화면 전체(프레임·베젤까지)를 완전히 덮는 불투명 레이어다 — 알파가 이 층 위로
   * 갈 뿐, 마스크로 배경을 교차시키던 예전 와이프와 달리 배경 교체 자체는 커튼이 완전히
   * 덮인 순간 한 번에 일어난다(그 순간이 커튼에 가려 보이지 않는다).
   */
  private readonly curtain: Sprite
  /** 베젤 아트. 릴 창이 알파로 뚫려 있어 릴 **위에** 얹는다. */
  private readonly frameSprite: Sprite | null
  /** 프레임 위 게임 제목 그림. 테마에 없거나 자리가 모자라면(`planTitleLogo` null) 보이지 않는다. */
  private readonly titleLogoSprite: Sprite | null
  private titleLogoHidden = false
  /** 이 렌더러가 빌린 테마 그림(`Assets` 캐시). `destroy()`에서 전부 놓는다 — 놀고 있는 것이 상한을 넘으면 내려간다. */
  private readonly assetLease: AssetLease | null
  /** 대기 화면 무대 소품(테마 `stageProp`). 없거나 모션 축소면 null. */
  private readonly stageProps: StagePropLayer | null
  /** 배경 위 반짝임. 프레임보다 아래에 둔다. */
  private readonly sparkleLayer = new Container()
  private readonly sparkleTexture: Texture | null
  private readonly fxTextures: FxTextures
  private ambient: AmbientEffect[] = []
  /** 캔버스가 컨테이너를 넘칠 수 있어 overflow를 바꾼다. 해제할 때 원래 값으로 되돌린다. */
  private readonly previousOverflow: string
  /**
   * 컨테이너의 원래 `position`. 클립 오버레이가 캔버스 위에 정확히 겹치려면 부모가
   * 위치 기준(containing block)이어야 해서 필요하면 `relative`로 바꾼다. 해제할 때 되돌린다.
   */
  private readonly previousPosition: string

  private resizeObserver: ResizeObserver | null = null
  private idleTweens: gsap.core.Tween[] = []
  private fxHandles: SymbolFxHandle[] = []
  /**
   * 셀 하나가 지금 물고 있는 연출. 순환이 한 바퀴 돌 때마다 같은 셀을 다시 터뜨리는데,
   * 앞엣것을 끄지 않으면 스프라이트가 무한히 쌓인다.
   */
  private cellFx = new Map<string, SymbolFxHandle[]>()
  /** 연출 세대. 늦게 도착한 시트가 이미 지난 연출에 끼어드는 것을 막는다. */
  private fxToken = 0
  private spinTimelines: gsap.core.Timeline[] = []
  /** 중단된 스핀의 대기자를 풀어 주기 위한 resolver 목록. */
  private spinResolvers: (() => void)[] = []
  /** 아직 돌고 있는 릴. 스킵이 이 목록을 훑어 곧장 착지시킨다. */
  private activeReels = new Map<number, ActiveReel>()
  private spinToken = 0
  private stopCoins: (() => void) | null = null
  private stopConfetti: (() => void) | null = null
  private stopScatterBurst: (() => void) | null = null
  private scatterTween: gsap.core.Tween | null = null
  private mode: RendererMode = { freeSpins: null }
  private modeTransition: gsap.core.Timeline | null = null
  /** 진행 중인 전환의 목적지. `end`를 한 번만 내보내기 위한 표식이다. */
  private modeTransitionTo: ModeTarget | null = null
  /**
   * 방향별 전환 클립. 생성자에서 **미리 받아 두고** 전환마다 다시 쓴다.
   *
   * 전환이 시작될 때 만들면 늦는다 — 실측으로 요소 생성부터 첫 프레임까지 230~280ms,
   * 목표 지점 탐색에 90ms가 더 들어 덮기 구간(normal 380ms) 안에 못 들어온다.
   * 실제로 그래서 매번 접히고 단색 커튼만 보였다. 반납은 `destroy()`가 한다.
   */
  private readonly transitionClips = new Map<ModeTarget, TransitionClipHandle>()
  /** 이번 전환이 쓰고 있는 클립. 전환이 끝나면 `reset()`으로 화면에서 걷는다. */
  private transitionClip: TransitionClipHandle | null = null
  /**
   * 이번 전환에서 클립이 실제로 화면에 떴는지.
   *
   * 커튼이 물러나도 되는지를 이 값이 정한다 — 클립이 못 떴는데 물러나면 교체가 그대로 비친다.
   * «틀기로 했다»(계획)와 «실제로 떴다»는 다르다. 늦은 디코드·로딩 실패가 그 사이에 있다.
   */
  private clipShowing = false
  /** 아직 준비되지 않은 클립을 기다리는 중이면 그 대기를 취소하는 손잡이. */
  private cancelTransitionClipWait: (() => void) | null = null
  /**
   * 전환 클립 진단 로거. 이 화면(게임 하나)의 수명 동안 같은 사유는 한 번만 남긴다 —
   * "이 방향엔 클립이 없다" 같은 예상된 폴백이 전환마다 찍히면 콘솔이 잠긴다.
   */
  private readonly clipLog: TransitionClipLogger = createDevTransitionClipLogger()
  /** 화면이 지금 프리스핀 모습인지. 전환이 끝난 시점에 갱신된다. */
  private freeSpinsVisible = false
  /** 이번 전환의 클립이 정지 그림(`still: true`)인지. */
  private transitionStill = false
  private crossfadeTween: gsap.core.Tween | null = null
  private winToken = 0
  /** 돌고 있는 승리 순환의 스킵 손잡이. 연출이 없으면 null이다. */
  private winSkip: (() => void) | null = null
  /** 지금 걸린 스핀 속도. `spinTo(opts.speed)`가 이번 스핀만 덮어쓸 수 있다. */
  private spinSpeed: SpinSpeed = DEFAULT_SPIN_SPEED
  /**
   * 변형이 끝난 뒤의 화면 그리드(`grid[row][reel]`). null이면 스트립이 보이는 대로다.
   *
   * 변형은 스트립에 없는 심볼을 칸에 앉힌다(물음표가 체리가 되는 식). 스트립만 읽으면
   * 다시 그릴 때마다 원래 심볼로 되돌아가므로, 화면이 무엇을 보여줄지는 이 층이 정한다.
   */
  /**
   * 변형이 앉힌 심볼 층. 스트립 자리로 못 박혀 있어 릴이 돌면 다른 심볼처럼 함께 흘러간다.
   * 스핀이 시작해도 곧장 걷지 않는다 — 걷는 순간이 화면에 보이면 그것이 곧 "물음표로 되돌아감"이다.
   */
  private overlay: MutationOverlay = NO_MUTATION_OVERLAY
  /** 재생 중인 변형 한 단계. 스킵이 이걸 붙잡아 곧장 끝낸다. */
  private activeMutation: { finish: () => void } | null = null
  /** 재생 중인 연쇄 단계. `compress`는 STOP, `finish`는 끼어들기(새 스핀·destroy)다. */
  private activeCascade: { finish: () => void; compress: () => void } | null = null
  /** 스킵이 눌린 스핀. 변형 단계가 이 값을 보고 남은 단계를 접는다. */
  private skipRequestedToken = -1
  /** 이번 스핀에서 기대감이 걸린 릴 인덱스. */
  private anticipatedPlan = new Set<number>()
  /** 지금 기대감 구간(start 보냄, end 아직)인 릴. 없으면 null. */
  private anticipatingReel: number | null = null
  /** 기대감 그림(기둥 빛·어둠·맥동·터짐). */
  private readonly anticipationFx: AnticipationFx
  /** 이번 스핀의 릴별 트리거 심볼 개수와 문턱. 기대 릴이 설 때 «터짐/꺼짐»을 고른다. 기대감이 없는 판은 null. */
  private anticipationTally: { counts: number[]; trigger: number; symbol: string } | null = null
  /** 이번 스핀의 릴별 계획(정지 시각·기대 창). */
  private reelPlans: ReelSpinPlan[] = []
  /** 정원 팩: 이번 스핀의 활성 범위(기대 기둥을 그 행에만 그린다). */
  private gardenSpinBounds: GardenBounds | null = null
  /** 대기 중인 타이머와 그 대기자. 취소할 때 깨워서 내보내려고 resolver를 함께 들고 있다. */
  private readonly timers = new Map<ReturnType<typeof setTimeout>, () => void>()
  private destroyed = false

  // ---- 코인 리스핀 (math.coinRespin 팩만 쓴다)
  /** 코인 금액 얼굴 캐시. 리스핀이 없는 팩에서도 만들어 두되 한 장도 그리지 않는다. */
  private readonly coinFaces: CoinFaceCache
  /** 동굴 무대. 코인 리스핀이 없는 팩은 null이다. */
  private readonly respinScene: RespinScene | null
  private readonly formatCoin: (amount: number) => string
  /** 릴별로 «스트립 위치 → 코인 얼굴». 이번 스핀의 서버 `coinBoard`에서 만든다. */
  private reelFaces: Map<number, Texture>[] = []
  /** 재생 중인 리스핀 토막(리스핀 1회·촉수 1줄·정산). `compress`는 STOP, `finish`는 끼어들기다. */
  private activeRespin: { finish: () => void; compress: () => void } | null = null
  /** 동굴이 열려 있는가. `spinTo`가 끝나도 `endRespin()`이 나올 때까지 true다. */
  private caveActive = false
  /** 동굴에서 나온 뒤에도 마지막 판(코인 리스핀 종료 판)을 다음 스핀까지 세워 두는 중인가. */
  private boardHeld = false
  private endRespinPromise: Promise<void> | null = null
  /** 진입 펄스·마퀴 흔들림처럼 한 번 쓰고 버리는 짧은 트윈. 끊을 때 한꺼번에 걷는다. */
  private readonly respinTweens = new Set<gsap.core.Animation>()
  /** 전환에서 완전히 덮인 채 머무는 시간을 덮어쓴다(허브 배너가 없는 전환). null이면 기본값. */
  private transitionBannerMs: number | null = null
  /** 화면이 갈리는 순간(`applyModeSwap`) 한 번 불리는 콜백. */
  private pendingSwapHook: (() => void) | null = null
  /** 전환이 끝나면(`finishModeTransition`) 부르는 대기자. */
  private transitionDone: (() => void) | null = null

  constructor(
    options: ResolvedRendererOptions,
    app: Application,
    textures: Map<SymbolId, Texture>,
    coinTexture: Texture,
    backgroundTexture: Texture | null,
    frameTexture: Texture | null,
    freeSpinsTexture: Texture | null,
    ownedTextures: TextureRegistry,
    props: PropTextures = {},
    gardenProps: GardenProps = { pot: null, seeds: [] },
    titleLogoTexture: Texture | null = null,
    assetLease: AssetLease | null = null,
    cardArt: CardArt | null = null,
  ) {
    this.assetLease = assetLease
    this.options = options
    this.strips = options.math.strips
    this.baseMath = options.math
    this.shape = shapeHeights(options.math)
    this.stopOrder =
      this.shape === null
        ? null
        : options.math.ways?.from === 'center'
          ? centerStopOrder(options.math.reels)
          : Array.from({ length: options.math.reels }, (_, reel) => [reel])
    this.formatCoin = options.formatCoin ?? ((amount: number): string => amount.toLocaleString('en-US'))
    // 시트 스프라이트 상한은 격자에서 유도한다. 한 심볼이 동시에 점등될 수 있는 최대가
    // 곧 격자 칸 수다 — 4x5 팩 실측 최대 20이 정확히 이 값이었다(2백만 스핀).
    this.sheetSprites = new SheetSpritePool(options.math.reels * options.math.rows)
    this.app = app
    this.textures = textures
    this.coinTexture = coinTexture
    this.celebration = resolveCelebrationSkin(options.theme.celebration)
    this.ownedTextures = ownedTextures
    this.confettiTexture = createSolidTexture(ownedTextures)
    this.frameSprite = frameTexture === null ? null : new Sprite(frameTexture)
    this.titleLogoSprite = titleLogoTexture === null || frameTexture === null ? null : new Sprite(titleLogoTexture)
    this.anticipationFx = new AnticipationFx(options.theme.palette.frame)
    this.geometry = this.measureGeometry()

    // 창 맞춤에서는 프레임이 컨테이너 밖으로 나가므로 잘라 줘야 한다.
    this.previousOverflow = options.container.style.overflow
    this.previousPosition = options.container.style.position
    // static이면 absolute 오버레이가 엉뚱한 조상을 기준으로 잡는다. 이미 자리를 잡고 있으면 건드리지 않는다.
    if (options.container.style.position === '') options.container.style.position = 'relative'
    options.container.style.overflow = 'hidden'

    this.sparkleTexture = options.reducedMotion ? null : createSparkleTexture(ownedTextures)
    this.stageProps =
      options.reducedMotion || options.theme.stageProp === undefined
        ? null
        : new StagePropLayer(options.theme.stageProp, ownedTextures, app.ticker, stringSeed(options.math.id))
    this.fxTextures = createFxTextures(ownedTextures)

    this.backgroundSprite = backgroundTexture === null ? null : new Sprite(backgroundTexture)
    if (this.backgroundSprite !== null) this.backgroundLayer.addChild(this.backgroundSprite)

    // 프리스핀 배경. 전용 이미지가 없으면 금빛 사각형으로 대신한다.
    this.freeSpinsSprite = new Sprite(freeSpinsTexture ?? this.confettiTexture)
    if (freeSpinsTexture === null) {
      this.freeSpinsSprite.tint = options.theme.palette.frame
      this.freeSpinsSprite.alpha = MODE_TINT_ALPHA
    }
    this.freeSpinsSprite.visible = false
    this.backgroundLayer.addChild(this.freeSpinsSprite)

    // 전환 커튼. 평소엔 투명하고 안 보인다 — 전환이 시작될 때만 캔버스 전체를 완전히 덮는다.
    this.curtain = new Sprite(this.confettiTexture)
    this.curtain.tint = MODE_CURTAIN_COLOR
    this.curtain.alpha = 0
    this.curtain.visible = false

    this.reelsLayer.mask = this.maskGraphics
    if (options.math.growBoard === undefined) {
      this.contentLayer.addChild(
        // 패널이 맨 먼저다. 릴보다 뒤에 그려져야 심볼이 그 위에 뜬다.
        this.backdropGraphics,
        this.shapeBacking,
        this.shapeVeil,
        this.reelsLayer,
        this.maskGraphics,
        this.anticipationFx.container,
        this.cascadeOutline,
        this.mutationLayer,
        this.featureGraphics,
        this.modeGraphics,
        this.winGraphics,
        this.frostLayer,
        this.fxLayer,
      )
    } else {
      // 정원 팩: 릴·연출 층을 카메라 층에 넣는다. 마스크와 창 테두리(modeGraphics)는 카메라 밖이다.
      // 마름모 판·얼림 층은 정원 팩에서 비어 있지만 함께 소멸되도록 무대에는 단다.
      this.cameraLayer.addChild(
        this.reelsLayer,
        this.anticipationFx.container,
        this.cascadeOutline,
        this.mutationLayer,
        this.featureGraphics,
        this.winGraphics,
        this.fxLayer,
      )
      this.contentLayer.addChild(
        this.backdropGraphics,
        this.shapeBacking,
        this.shapeVeil,
        this.cameraLayer,
        this.maskGraphics,
        this.modeGraphics,
        this.frostLayer,
      )
    }
    this.root.addChild(this.backgroundLayer)
    // 무대 소품: 배경 위·프레임 아래(프레임 아트와 릴 뒤 패널이 가려 판 위로는 지나가지 않는다). 전구만 프레임 위.
    const propsOverFrame = options.theme.stageProp?.preset === 'bulbs'
    if (this.stageProps !== null && !propsOverFrame) this.root.addChild(this.stageProps.container)
    // 베젤 아트가 없을 때만 반짝임이 진짜 "배경"에 놓인다.
    if (this.frameSprite === null) this.root.addChild(this.sparkleLayer)
    this.root.addChild(this.frameGraphics, this.contentLayer)
    // 베젤 아트는 릴을 살짝 덮어야 안쪽 하이라이트가 살아난다. 릴 위에 둔다.
    // 베젤이 배경을 거의 다 가리므로 반짝임은 그 위로 올려야 보인다. 브라스가 반짝이는 것처럼 읽힌다.
    if (this.frameSprite !== null) this.root.addChild(this.frameSprite, this.sparkleLayer)
    // 제목 그림은 프레임 바로 위(반짝임 아래). 정원 카메라·판 확대와 상관없는 고정 층이다.
    if (this.titleLogoSprite !== null) this.root.addChildAt(this.titleLogoSprite, this.root.getChildIndex(this.sparkleLayer))
    if (this.stageProps !== null && propsOverFrame) this.root.addChildAt(this.stageProps.container, this.root.getChildIndex(this.sparkleLayer))
    // 오로라 막대는 프레임 위, 커튼 아래다.
    this.root.addChild(this.frostTop)
    // 커튼은 프레임·베젤까지 덮어야 전환이 화면 전체를 가리는 것처럼 보인다. 맨 위에 둔다.
    this.root.addChild(this.curtain)
    this.app.stage.addChild(this.root)

    this.buildReels()
    // 릴 위, 같은 마스크 안. 창 위에서 떨어지는 리필이 창 밖에서는 보이지 않는다.
    this.reelsLayer.addChild(this.cascadeLayer)
    this.gardenScene = this.buildGardenScene(gardenProps)
    this.coinFaces = new CoinFaceCache(
      {
        coin: textures.get(options.math.coinRespin?.symbol ?? '') ?? coinTexture,
        treasure: {
          ...(props['coin-small'] === undefined ? {} : { small: props['coin-small'] }),
          ...(props['coin-medium'] === undefined ? {} : { medium: props['coin-medium'] }),
          ...(props['coin-large'] === undefined ? {} : { large: props['coin-large'] }),
        },
      },
      ownedTextures,
    )
    this.respinScene = this.buildRespinScene(props)
    this.frostScene = this.buildFrostScene()
    const reveal = options.theme.reveal
    if (reveal !== undefined) {
      const cards = new CardFaceCache(cardArt ?? { faces: {}, joker: null, back: null }, options.theme.cardFaces, reveal.back, ownedTextures)
      this.cardFaces = cards
      this.dealScene = this.buildDealScene(reveal.back, cards)
      this.contentLayer.addChildAt(this.dealScene.layer, this.contentLayer.getChildIndex(this.winGraphics))
    } else {
      this.cardFaces = null
      this.dealScene = null
    }
    this.toyBox =
      this.baseMath.cascade?.turn === undefined
        ? null
        : new ToyBoxScene({
            layer: this.reelsLayer,
            debris: this.mutationPool,
            textures: this.textures,
            spark: this.fxTextures.spark,
            getLayout: () => this.layout,
            reducedMotion: this.options.reducedMotion,
          })
    this.applyLayout()
    this.observeResize()
    this.warmTransitionClips()
  }

  /**
   * 테마가 건 전환 클립을 **미리** 받아 둔다. 전환이 시작된 뒤에 받기 시작하면 덮기 구간
   * 안에 첫 프레임이 오지 못한다(실측 320ms+ vs 덮기 380ms, 그마저 메인 스레드가 한가할 때).
   * 모션 축소에서는 어차피 틀지 않으므로 대역폭도 쓰지 않는다.
   */
  private warmTransitionClips(): void {
    for (const to of ['freeSpins', 'base'] as const) {
      const clip = transitionClipFor(this.options.theme, to)
      if (clip === undefined) continue
      // 모션 축소에서는 영상 클립을 틀지 않으니 받지도 않는다. 정지 그림은 축소에서도 보여 주므로 받는다.
      if (this.options.reducedMotion && clip.still !== true) continue
      const url = clip.src
      try {
        const handle = createTransitionClip(url, {
          container: this.options.container,
          logger: this.clipLog,
        })
        if (handle === null) {
          warnTransitionClip(this.clipLog, url)
          continue
        }
        this.transitionClips.set(to, handle)
        this.clipLog.once(`warm:${to}`, '클립 미리 받기 시작', { to, url })
      } catch (error) {
        this.clipLog.always('클립 미리 받기 실패', { to, url, error })
      }
    }
  }

  // ---------------------------------------------------------------- 레이아웃

  /** 릴 레이아웃. 좌표는 전부 `contentLayer` 지역 좌표계다. */
  private get layout(): Layout {
    return this.geometry.layout
  }

  private measureGeometry(): Geometry {
    const raw = this.measureGeometryRaw()
    // 릴 높이가 다른 판은 릴별 세로 오프셋을 레이아웃에 실어 셀 좌표 함수가 따라가게 한다. 직사각 판은 그대로다.
    return this.shape === null ? raw : { ...raw, layout: withReelOffsets(raw.layout, this.shape) }
  }

  private measureGeometryRaw(): Geometry {
    const el = this.options.container
    const containerWidth = el.clientWidth > 0 ? el.clientWidth : FALLBACK_CONTAINER_WIDTH
    const containerHeight = el.clientHeight > 0 ? el.clientHeight : 0
    const { reels, rows } = this.options.math
    const gapRatio = this.options.theme.frameLayout?.gapRatio
    const gap = gapRatio === undefined ? {} : { gapRatio }

    const frameTexture = this.frameSprite?.texture
    if (frameTexture !== undefined && frameTexture.width > 0 && frameTexture.height > 0) {
      const window = resolveFrameWindow(this.options.theme)
      // 창 맞춤은 컨테이너 높이를 알아야 성립한다. 아직 못 쟀으면 폭 맞춤으로 물러선다.
      if (this.options.fit === 'window' && containerHeight > 0) {
        const fitted = computeWindowFitLayout({
          containerWidth,
          containerHeight,
          frameWidth: frameTexture.width,
          frameHeight: frameTexture.height,
          window,
          reels,
          rows,
          overflowX: this.options.overflowX,
          ...gap,
          ...(this.options.theme.frameLayout?.verticalBleed === undefined
            ? {}
            : { verticalBleed: this.options.theme.frameLayout.verticalBleed }),
        })
        return {
          canvasWidth: fitted.canvasWidth,
          canvasHeight: fitted.canvasHeight,
          frameRect: fitted.frameRect,
          window: fitted.window,
          layout: fitted.layout,
          content: fitted.content,
          framed: true,
        }
      }

      const framed = computeFrameLayout({
        containerWidth,
        containerHeight,
        frameWidth: frameTexture.width,
        frameHeight: frameTexture.height,
        window,
        reels,
        rows,
        ...gap,
      })
      return {
        canvasWidth: framed.canvasWidth,
        canvasHeight: framed.canvasHeight,
        frameRect: { x: 0, y: 0, width: framed.canvasWidth, height: framed.canvasHeight },
        window: framed.window,
        layout: framed.layout,
        content: framed.content,
        framed: true,
      }
    }

    const layout = computeLayout({ containerWidth, containerHeight, reels, rows, ...gap })
    return {
      canvasWidth: layout.width,
      canvasHeight: layout.height,
      frameRect: null,
      window: null,
      layout,
      content: { x: 0, y: 0 },
      framed: false,
    }
  }

  private applyLayout(): void {
    const { canvasWidth, canvasHeight, content, framed, frameRect } = this.geometry
    this.app.renderer.resize(canvasWidth, canvasHeight)

    if (this.backgroundSprite !== null) {
      this.backgroundSprite.width = canvasWidth
      this.backgroundSprite.height = canvasHeight
    }
    for (const cover of [this.freeSpinsSprite, this.curtain]) {
      cover.width = canvasWidth
      cover.height = canvasHeight
    }
    if (this.frameSprite !== null && frameRect !== null) {
      this.frameSprite.position.set(frameRect.x, frameRect.y)
      this.frameSprite.width = frameRect.width
      this.frameSprite.height = frameRect.height
    }
    this.placeTitleLogo()

    this.contentLayer.position.set(content.x, content.y)
    // 프레임 아트가 베젤을 이미 갖고 있으면 벡터 베젤은 그리지 않는다.
    this.frameGraphics.visible = !framed
    if (framed) this.frameGraphics.clear()
    else this.drawFrame()
    this.drawBackdrop()
    this.drawMask()
    this.drawMode()
    this.respinScene?.layout()
    this.gardenScene?.layout()
    this.snapGardenCamera()
    this.frostScene?.layout()
    // 카드 공개 모드: 칸 픽셀 크기가 바뀌었으면 카드 텍스처를 전부 놓고 아래 다시 그리기에서 새 크기로 쥔다.
    // 천천히 열기 덧그림은 옛 크기 키로 쥐고 있으니 먼저 끝낸다(어차피 아래 layoutChanged가 공개를 압축한다).
    this.dealScene?.cutSqueeze()
    if (this.cardFaces?.setCellSize(this.layout.symbolSize, this.app.renderer.resolution) === true) this.cardHeld.clear()
    this.toyBox?.layout()

    for (let reel = 0; reel < this.reels.length; reel += 1) {
      const view = this.reels[reel]
      if (view === undefined) continue
      view.root.x = reelLeft(this.layout, reel)
      view.root.y = this.layout.reelOffsets?.[reel] ?? 0
      for (const cell of view.cells) {
        cell.view.x = this.layout.symbolSize / 2
        // 심볼 크기가 바뀌었으니 다음 렌더에서 강제로 다시 적용시킨다.
        cell.symbol = null
      }
      this.renderReel(reel)
    }
    this.dealScene?.layoutChanged()

    this.startAmbient()
    // `app.renderer.resize()`가 방금 드로잉 버퍼를 비웠다. 다음 rAF를 기다리지 않고 같은 호출 안에서
    // 다시 그린다 — 생성자의 첫 배치도 여기를 지나므로 첫 화면이 티커 첫 틱에 기대지 않는다.
    this.app.render()
  }

  private drawFrame(): void {
    const { frame, radius, border } = this.layout
    const palette = this.options.theme.palette
    this.frameGraphics.clear()
    this.frameGraphics
      .roundRect(frame.x, frame.y, frame.width, frame.height, radius)
      .fill({ color: palette.reelBg })
      .stroke({ width: border, color: palette.frame, alignment: 0.5 })
  }

  /** 제목 그림을 지금 프레임 배치 위에 놓는다. 판 배치는 건드리지 않는다. 자리가 모자라면 숨긴다. */
  private placeTitleLogo(): void {
    const sprite = this.titleLogoSprite
    if (sprite === null) return
    const { frameRect, window, canvasWidth, canvasHeight } = this.geometry
    const texture = sprite.texture
    const rect =
      frameRect === null || window === null || texture.height <= 0
        ? null
        : planTitleLogo({
            frameRect,
            windowRect: window,
            canvas: { width: canvasWidth, height: canvasHeight },
            logoAspect: texture.width / texture.height,
            ...(this.options.theme.titleLogoLayout === undefined ? {} : { layout: this.options.theme.titleLogoLayout }),
          })
    sprite.visible = rect !== null && !this.titleLogoHidden
    if (rect === null) return
    sprite.position.set(rect.x, rect.y)
    sprite.width = rect.width
    sprite.height = rect.height
  }

  /**
   * 릴 창 뒤 패널을 **레이아웃이 바뀔 때만** 다시 그린다.
   * 모양이 매 프레임 같으므로 한 번 그린 그래픽을 그대로 재사용한다.
   */
  private drawBackdrop(): void {
    if (this.shape !== null) {
      // 마름모 판: 직사각 패널 대신 칸별 받침판과 서리 막을 그린다.
      this.backdropGraphics.clear()
      this.backdropGraphics.visible = false
      drawDiamondBacking(this.shapeBacking, this.shapeVeil, this.layout, this.shape)
      return
    }
    const plan = planReelBackdrop(
      this.options.theme.reelBackdrop,
      this.layout.reelArea,
      this.layout.symbolSize,
    )
    this.backdropGraphics.clear()
    this.backdropGraphics.visible = plan.kind === 'panel'
    if (plan.kind !== 'panel') return
    this.backdropGraphics
      .roundRect(plan.rect.x, plan.rect.y, plan.rect.width, plan.rect.height, plan.radius)
      .fill({ color: plan.color, alpha: plan.alpha })
  }

  private drawMask(): void {
    const { reelArea, radius } = this.layout
    this.maskGraphics.clear()
    if (this.shape !== null) {
      // 릴마다 자기 높이만큼만 보인다(가운데 정렬로 내려앉은 창). 이웃 창과 이어 붙어 있다.
      for (const rect of reelWindowRects(this.layout, this.shape)) {
        this.maskGraphics.rect(rect.x, rect.y, rect.width, rect.height)
      }
      this.maskGraphics.fill({ color: 0xffffff })
      return
    }
    this.maskGraphics
      .roundRect(reelArea.x, reelArea.y, reelArea.width, reelArea.height, radius * 0.5)
      .fill({ color: 0xffffff })
  }

  // -------------------------------------------------------------------- 릴

  private buildReels(): void {
    const { math } = this.options
    for (let reel = 0; reel < math.reels; reel += 1) {
      const root = new Container()
      const cells: Cell[] = []
      // 위아래 오버스캔 1칸씩 포함해 rows + 2개를 만든다.
      for (let k = 0; k < math.rows + 2; k += 1) {
        const view = new Container()
        const sprite = new Sprite()
        sprite.anchor.set(0.5)
        view.addChild(sprite)
        root.addChild(view)
        cells.push({ view, sprite, symbol: null, face: null })
      }
      this.reelsLayer.addChild(root)
      const stop = this.options.initialStops[reel] ?? 0
      const strip = math.strips[reel]
      this.reels.push({
        root,
        cells,
        position: normalizePosition(stop, strip === undefined ? 1 : strip.length),
        idleOffset: 0,
        faceOn: false,
      })
    }
  }

  private setCellSymbol(cell: Cell, symbol: SymbolId, face: Texture | null = null): void {
    if (cell.symbol === symbol && cell.face === face) return
    if (this.cardFaces !== null) {
      this.setCardCell(cell, symbol)
      return
    }
    const texture = face ?? this.textures.get(symbol)
    if (texture !== undefined) cell.sprite.texture = texture
    cell.sprite.setSize(this.layout.symbolSize * SYMBOL_FILL_RATIO)
    cell.symbol = symbol
    cell.face = face
  }

  /** 카드 공개 모드: 칸에 카드 텍스처를 입힌다(칸 한 변을 그대로 채운다 — 카드 폭 0.86은 텍스처 안 여백). */
  private setCardCell(cell: Cell, symbol: SymbolId): void {
    const cards = this.cardFaces
    if (cards === null) return
    const held = this.cardHeld.get(cell)
    if (held !== symbol) {
      cell.sprite.texture = cards.acquire(symbol)
      if (held !== undefined) cards.release(held)
      this.cardHeld.set(cell, symbol)
    }
    cell.sprite.setSize(this.layout.symbolSize)
    cell.symbol = symbol
    cell.face = null
  }

  /** 릴 1개를 현재 위치로 다시 그린다. 위치의 소수부가 스크롤 오프셋이 된다. */
  private renderReel(reel: number): void {
    const view = this.reels[reel]
    const strip = this.strips[reel]
    if (view === undefined || strip === undefined) return

    const position = view.position + view.idleOffset
    const base = Math.floor(position)
    const fraction = position - base
    const pitch = cellPitch(this.layout)
    // 얹힌 띠가 화면 밖으로 빠져나갔으면 이 릴은 층을 놓는다. 놓지 않으면 한 바퀴 뒤에 다시 스친다.
    this.overlay = expireMutationOverlay(this.overlay, reel, view.position, this.overlayClearance)

    for (let k = 0; k < view.cells.length; k += 1) {
      const cell = view.cells[k]
      if (cell === undefined) continue
      const row = k - 1
      const stripIndex = wrapIndex(base + row, strip.length)
      // 변형이 앉힌 심볼이 스트립보다 우선한다. 자리는 화면 행이 아니라 스트립 인덱스로 찾는다.
      const overridden = mutationOverlaySymbolAt(this.overlay, reel, stripIndex)
      const symbol = overridden ?? strip[stripIndex]
      // 코인 금액 얼굴: 서는 자리의 코인만, 릴이 멈추러 들어온 뒤부터 단다.
      const face = view.faceOn && overridden === undefined ? (this.reelFaces[reel]?.get(stripIndex) ?? null) : null
      if (symbol !== undefined) this.setCellSymbol(cell, symbol, face)
      cell.view.y = rowTop(this.layout, row) + this.layout.symbolSize / 2 - fraction * pitch
    }
  }

  private emit(event: RendererEvent): void {
    this.options.onEvent?.(event)
  }

  // ------------------------------------------------------------------ 스핀

  spinTo(stops: number[], opts?: SpinToOptions): SpinHandle {
    const done = this.dealScene !== null && opts?.reveal !== undefined ? this.runReveal(opts.reveal) : this.runSpin(stops, opts)
    void done.catch(() => undefined)
    // runSpin은 첫 await 전에 토큰을 올린다. 그래서 여기서 이 스핀의 토큰을 붙잡을 수 있다.
    // 붙잡지 않으면 지난 스핀의 손잡이가 다음 스핀의 변형을 접어 버린다.
    const token = this.spinToken
    return {
      done,
      skip: () => this.skipSpin(token),
      then: (onFulfilled, onRejected) => done.then(onFulfilled, onRejected),
    }
  }

  /**
   * 남은 회전을 **버리고** 곧장 정지 위치로 스냅한다.
   *
   * 예전에는 남은 거리를 260ms에 몰아 지나갔다. 스트립이 길면 그 사이 심볼이 통째로 흘러
   * "다시 한 바퀴 돌다 멈춘다"로 보였다. 지금은 지금 어디에 있든 정지 위치 바로 위에 붙인 뒤
   * 아주 짧게 내려앉기만 한다. 다시 속도를 붙이는 구간이 없으므로 되도는 착시가 생기지 않는다.
   * 시작 당김 중에 눌러도 같다 — 현재 위치를 아예 보지 않기 때문이다.
   *
   * 착지는 원래 경로와 똑같이 `stops`로 확정되므로 결과가 달라지지 않는다.
   */
  private skipSpin(token: number): void {
    // 이미 지나간 스핀의 손잡이는 아무것도 접지 않는다.
    if (this.destroyed || token !== this.spinToken) return
    // 이 스핀은 접기로 했다. 아직 시작하지 않은 변형 단계는 이 표식을 보고 압축 재생한다.
    this.skipRequestedToken = token
    this.endAnticipation()
    // 변형 재생 중이면 그 단계를 곧장 끝낸다. 최종 그리드는 그대로 확정된다.
    this.activeMutation?.finish()
    // 연쇄는 끝내지 않고 압축한다. 남은 단계도 같은 길이로 재생된다.
    this.activeCascade?.compress()
    this.activeGarden?.compress()
    // 코인 리스핀도 건너뛰지 않고 압축한다. 금액·순서는 그대로다.
    this.activeRespin?.compress()
    // 카드 공개: 남은 카드를 행 물결로 당긴다(표식은 빠짐없이).
    this.dealScene?.compress()
    if (this.activeReels.size === 0) return
    const plan = buildSkipPlan(this.options.math.reels)

    for (const [reel, active] of [...this.activeReels]) {
      if (active.skipped) continue
      const settleMs = plan.reels[reel]?.durationMs ?? plan.totalMs
      active.timeline.kill()

      // 정지 위치 바로 위에서 시작한다. 남은 거리는 계산하지도 지나가지도 않는다.
      const stopPosition = normalizePosition(active.stop, active.stripLength)
      const state = { p: stopPosition + SKIP_SETTLE_SYMBOLS }
      // 스냅 착지는 남은 거리를 지나가지 않는다. 흘러 나갈 구간이 없으니 여기서 곧장 놓는다.
      this.overlay = releaseMutationOverlayReel(this.overlay, reel)
      active.view.position = state.p
      active.view.idleOffset = 0
      // 스냅 착지도 금액을 단 채로 선다. 접는 순간에 얼굴이 바뀌어 보이지 않게 지금 켠다.
      active.view.faceOn = true
      this.renderReel(reel)

      const timeline = gsap.timeline({ onComplete: active.land })
      timeline.to(state, {
        p: stopPosition,
        duration: settleMs / 1000,
        // 감속만 한다. 가속 이징을 쓰면 다시 달리는 것처럼 보인다.
        ease: 'power2.out',
        onUpdate: () => {
          active.view.position = state.p
          this.renderReel(reel)
        },
      })
      // 이미 접은 릴은 다시 접지 않는다.
      this.activeReels.set(reel, { ...active, timeline, skipped: true })
      this.spinTimelines.push(timeline)
    }
  }

  private async runSpin(stops: number[], opts?: SpinToOptions): Promise<void> {
    if (this.destroyed) return
    if (stops.length !== this.options.math.reels) {
      throw new RangeError(`stops 개수(${stops.length})가 reels(${this.options.math.reels})와 다르다`)
    }
    // 동굴이 열려 있으면(지난 리스핀 라운드) 전환 없이 곧장 기본 화면으로 돌아온다.
    this.abortRespin()
    // 지난 얼림이 남아 있으면 덮개를 걷고 재생을 끊는다. 프리스핀이면 이번 정지 위치가 가리키는 스트립으로 갈아 끼운다.
    this.abortFrost()
    this.selectStrips(opts?.frost?.freeSpin)
    // 장난감 상자 팩도 프리스핀 판은 `turnBox.freeStrips` 기준이다(옵션이 없으면 아무 일도 없다).
    this.selectStrips(opts?.turnBox?.freeSpin)
    if (this.boardHeld) this.releaseHeldBoard()
    this.clearWins()
    this.setSpinningIdle(false)
    this.killSpinTimelines()
    this.prepareReelFaces(stops, opts?.coins)
    // 지난 스핀의 변형은 여기서 걷지 않는다. 릴이 돌기 시작하면 그 심볼도 함께 흘러 나가고,
    // 화면 밖으로 빠져나간 뒤에 릴 단위로 놓인다(`expireMutationOverlay`).
    this.fadeGridOverride()
    const token = (this.spinToken += 1)
    const garden = this.options.math.growBoard === undefined ? undefined : opts?.garden
    this.spinActive = garden === undefined ? null : gardenActiveReels(garden.start)
    this.strips = this.stripsFor(opts)
    // 정원: 시작 범위·씨앗을 먼저 맞춘다. 카메라가 이 스핀의 활성 범위로 돌아오는 동안 릴이 돌기 시작한다.
    if (garden !== undefined) this.beginGardenSpin(garden)

    const spinReels = garden === undefined ? this.options.math.reels : gardenActiveReels(garden.start).count
    const planInput = {
      reels: spinReels,
      ...(opts?.durationMs === undefined ? {} : { durationMs: opts.durationMs }),
      ...(opts?.stagger === undefined ? {} : { stagger: opts.stagger }),
      ...(opts?.fast === undefined ? {} : { fast: opts.fast }),
      speed: opts?.speed ?? this.spinSpeed,
      reducedMotion: this.options.reducedMotion,
    }
    this.landedReels = new Set()
    const plan =
      this.stopOrder !== null
        ? buildOrderedSpinPlan(this.stopOrder, {
            ...planInput,
            anticipationGroups: this.shapeAnticipation(this.stopOrder, stops),
          })
        : garden !== undefined
          ? // 정원: 활성 열만 엇갈려 선다. 카메라 밖 열은 가장 가까운 활성 열과 함께 선다(보이지 않는 열 때문에 기다리지 않는다).
            this.expandGardenSpinPlan(
              buildSpinPlan({
                ...planInput,
                anticipation: gardenAnticipatedReels(
                  this.options.math,
                  gardenWindowFromStops(this.strips, stops, this.options.math.rows),
                  garden.start,
                ).map((reel) => reel - garden.start.x),
              }),
              garden.start,
            )
          : buildSpinPlan({
              ...planInput,
              anticipation: this.options.math.coinRespin
                ? coinAnticipatedReels(this.options.math, stops)
                : anticipatedReels(this.options.math, stops),
            })
    this.anticipatedPlan = new Set(plan.reels.filter((r) => r.anticipationMs > 0).map((r) => r.reel))
    this.reelPlans = plan.reels
    this.gardenSpinBounds = garden?.start ?? null
    this.anticipationTally = this.anticipatedPlan.size > 0 ? this.tallyFor(stops, garden?.start) : null

    await Promise.all(
      plan.reels.map(async (reelPlan) => {
        const stop = stops[reelPlan.reel]
        if (stop === undefined) return
        await this.spinReel(reelPlan, stop, token, plan)
      }),
    )

    // 중간에 새 스핀이나 destroy가 끼어들었으면 이 스핀의 종료를 알리지 않는다.
    if (this.destroyed || token !== this.spinToken) return
    this.spinTimelines = []
    this.spinResolvers = []
    this.activeReels.clear()

    // 변형은 착지와 승리 사이에 온다. 승리 연출은 변형이 끝난 그리드 위에서 시작해야 한다.
    const mutationPlan = this.planMutations(stops, opts)
    if (mutationPlan !== null) {
      await this.runMutationPhase(mutationPlan, token)
      if (this.destroyed || token !== this.spinToken) return
    }

    // 연쇄는 변형 뒤, spinEnd 앞이다. 승리 연출은 연쇄가 끝난 판(finalGrid) 위에서 시작한다.
    const cascadePlan = this.planCascades(stops, opts)
    if (cascadePlan !== null) {
      await this.runCascadePhase(cascadePlan, token)
      if (this.destroyed || token !== this.spinToken) return
    } else if (opts?.finalGrid !== undefined && (opts.cascades?.length ?? 0) > 0) {
      // 단계가 판과 어긋나 계획을 못 세웠다. 연출은 버려도 화면은 서버 판과 같아야 한다.
      this.applyGridOverride(opts.finalGrid)
    }

    // 정원: 착지 뒤 단계(팝 → 낙하 → 성장)와 햇살을 재생한다. 끝나면 화면은 서버 finalGrid·씨앗·범위다.
    if (garden !== undefined) {
      await this.runGardenPhase(garden, stops, opts, token)
      if (this.destroyed || token !== this.spinToken) return
    }

    // 코인 리스핀은 연쇄·변형과 같은 자리 — spinEnd 앞이다. 끝나도 화면은 동굴에 머문다(`endRespin()`).
    const respinPlan = this.planRespin(opts)
    if (respinPlan !== null) {
      await this.runRespinPhase(respinPlan, token, stops)
      if (this.destroyed || token !== this.spinToken) return
    }

    this.emit({ type: 'spinEnd' })
  }

  /**
   * 카드 공개 모드 스핀. 릴을 돌리지 않고 판을 뒷면 → 앞면으로 차례로 뒤집는다(`DealScene`).
   * 결과는 이미 서버가 정했다 — 순서·예고·표식은 표시 방식일 뿐이다. 끝나면 화면은 `reveal.grid`와 같다.
   */
  private async runReveal(reveal: RevealInput): Promise<void> {
    const scene = this.dealScene
    if (this.destroyed || scene === null) return
    this.clearWins()
    this.setSpinningIdle(false)
    this.killSpinTimelines()
    const token = (this.spinToken += 1)
    await scene.play(reveal)
    if (this.destroyed || token !== this.spinToken) return
    const end: RendererEvent = { type: 'spinEnd' }
    this.emit(end)
  }

  private buildDealScene(back: SymbolId, cards: CardFaceCache): DealScene {
    return new DealScene({
      reels: this.options.math.reels,
      rows: this.options.math.rows,
      back,
      ticker: this.app.ticker,
      layout: () => this.layout,
      cellView: (reel, row) => this.reels[reel]?.cells[row + 1]?.view ?? null,
      showGrid: (grid) => this.applyGridOverride(grid),
      emit: (event) => this.emit(event),
      gold: () => cards.goldTexture(),
      acquireFace: (id) => cards.acquire(id),
      releaseFace: (id) => cards.release(id),
      speed: () => this.spinSpeed,
      reducedMotion: this.options.reducedMotion,
    })
  }

  /**
   * 릴 1개를 반동 → 가속 → 감속 → 마무리 순으로 돌린다.
   *
   * 반동은 스핀을 **시작할 때** 모든 릴이 함께 살짝 위로 당겼다가 아래로 튕겨 나가는 구간이다.
   * 멈출 때는 튕기지 않는다. `LANDING_SETTLE_SYMBOLS`만큼만 아주 짧게 자리를 잡는다.
   *
   * 착지는 애니메이션이 도달한 값이 아니라 정확한 정지 위치로 다시 확정하므로
   * 반동과 마무리가 어떻게 움직이든 결정론이 깨지지 않는다.
   */
  private spinReel(plan: ReelSpinPlan, stop: number, token: number, spinPlan: SpinPlan): Promise<void> {
    const view = this.reels[plan.reel]
    const strip = this.options.math.strips[plan.reel]
    if (view === undefined || strip === undefined) return Promise.resolve()

    const reduced = this.options.reducedMotion
    const length = strip.length
    const start = view.position
    // 양수가 위쪽이다. 반동은 릴을 위로 끌어올린다.
    const pullUpTo = reduced ? start : start + PULL_UP_SYMBOLS
    const settle = reduced ? 0 : LANDING_SETTLE_SYMBOLS
    // 기대 릴: 감속 → 크롤 곡선. 바퀴를 더할 수는 있어도 서는 칸(stop)은 같다.
    const crawl = reduced ? null : this.crawlFor(plan, start, stop, length, pullUpTo, settle)
    const target = crawl?.target ?? spinTargetPosition(start, stop, length, plan.revolutions)
    const landing = target - settle
    const distance = pullUpTo - landing
    const accelTo = pullUpTo - distance * ACCEL_DISTANCE_RATIO

    const state = { p: start }
    const onUpdate = (): void => {
      view.position = state.p
      this.renderReel(plan.reel)
    }

    return new Promise<void>((resolve) => {
      this.spinResolvers.push(resolve)
      // 정상 종료든 스킵이든 같은 착지 절차를 쓴다. 그래야 결과가 갈리지 않는다.
      const land = (): void => {
        this.activeReels.delete(plan.reel)
        // 착지한 그리드는 이번 스핀의 결과 그대로여야 한다. 지난 변형은 여기서 확실히 놓는다.
        this.overlay = releaseMutationOverlayReel(this.overlay, plan.reel)
        view.position = normalizePosition(stop, length)
        view.idleOffset = 0
        view.faceOn = true
        this.renderReel(plan.reel)
        if (token === this.spinToken && !this.destroyed) {
          this.endAnticipation(this.skipRequestedToken === token ? undefined : this.outcomeFor(plan.reel))
          // 정원: 카메라 밖 열은 소리를 내지 않는다. 보이는 열만 0부터 센다.
          const active = this.spinActive
          if (active === null) this.emit({ type: 'reelStop', reel: plan.reel })
          else if (plan.reel >= active.from && plan.reel < active.from + active.count) {
            this.emit({ type: 'reelStop', reel: plan.reel - active.from })
          }
          const order = this.stopOrder
          if (order === null) {
            const next = plan.reel + 1
            if (this.anticipatedPlan.has(next) && this.skipRequestedToken !== token) this.beginAnticipation(next, [next])
          } else {
            // 묶음으로 서는 판: 묶음의 릴이 전부 선 뒤에 다음 묶음의 기대감이 시작된다.
            this.landedReels.add(plan.reel)
            const group = groupIndexOf(order, plan.reel)
            const first = order[group + 1]?.[0]
            if (
              first !== undefined &&
              groupDone(order, group, this.landedReels) &&
              this.anticipatedPlan.has(first) &&
              this.skipRequestedToken !== token
            ) {
              this.beginAnticipation(first, order[group + 1] ?? [first])
            }
          }
        }
        resolve()
      }
      const timeline = gsap.timeline({ onComplete: land })
      this.activeReels.set(plan.reel, {
        timeline,
        view,
        stop,
        stripLength: length,
        token,
        land,
        skipped: false,
      })

      if (spinPlan.pullUpMs > 0) {
        timeline.to(state, {
          p: pullUpTo,
          duration: spinPlan.pullUpMs / 1000,
          ease: 'power2.out',
          onUpdate,
        })
      }

      if (crawl !== null) {
        const curve = crawl.curve
        const clock = { t: 0 }
        const decelAt = curve.accelMs + curve.cruiseMs
        let facesOn = false
        let lastStep = -1
        timeline.to(clock, {
          t: curve.spinMs,
          duration: curve.spinMs / 1000,
          ease: 'none',
          onUpdate: () => {
            state.p = pullUpTo - crawlTravel(curve, clock.t)
            if (!facesOn && clock.t >= decelAt) {
              facesOn = true
              this.enableReelFaces(plan.reel)
            }
            onUpdate()
            // 크롤 한 칸이 넘어가는 순간마다 알린다(허브가 틱 소리를 낸다). 기대감이 켜진 릴만.
            const step = crawlStepAt(curve, clock.t)
            if (step > lastStep) {
              lastStep = step
              if (this.anticipatingReel === plan.reel && token === this.spinToken) {
                this.emit({ type: 'anticipationStep', reel: plan.reel, step, steps: curve.steps })
              }
            }
          },
        })
      } else {
        timeline
          .to(state, {
            p: accelTo,
            duration: (plan.spinMs * ACCEL_TIME_RATIO) / 1000,
            ease: 'power2.in',
            onUpdate,
          })
          // 감속 구간에 들어서면 서는 자리의 코인이 금액을 달고 들어온다(착지 프레임에서 바뀌어 보이지 않게).
          .call(() => this.enableReelFaces(plan.reel))
          .to(state, {
            p: landing,
            duration: (plan.spinMs * (1 - ACCEL_TIME_RATIO)) / 1000,
            ease: 'power2.out',
            onUpdate,
          })
      }

      if (plan.settleMs > 0) {
        timeline.to(state, {
          p: target,
          duration: plan.settleMs / 1000,
          ease: 'power2.out',
          onUpdate,
        })
      }

      this.spinTimelines.push(timeline)
    })
  }

  /**
   * 진행 중인 스핀을 끊는다. GSAP은 kill 시 onComplete를 부르지 않으므로
   * 대기 중인 promise를 여기서 직접 풀어 준다. 그러지 않으면 이전 `spinTo`가 영원히 매달린다.
   */
  private endAnticipation(outcome?: AnticipationOutcome): void {
    if (this.anticipatingReel === null) return
    const reel = this.anticipatingReel
    this.anticipatingReel = null
    this.anticipationFx.end(outcome)
    this.emit(outcome === undefined ? { type: 'anticipation', phase: 'end', reel } : { type: 'anticipation', phase: 'end', reel, outcome })
  }

  /** 기대감 시작: 기둥 빛·어둠·떨어진 스캐터 맥동을 켜고 허브에 창 길이를 알린다. `group`은 함께 서는 릴들. */
  private beginAnticipation(reel: number, group: readonly number[]): void {
    this.anticipatingReel = reel
    const plan = this.reelPlans.find((p) => p.reel === reel)
    const durationMs = Math.round(plan?.anticipationWindowMs ?? plan?.anticipationMs ?? 0)
    const landed = this.landedTriggerViews(plan?.endMs ?? Number.POSITIVE_INFINITY)
    this.anticipationFx.begin(
      group.map((r) => this.anticipationColumn(r)),
      landed.map((cell) => cell.view),
      durationMs,
      landed.map((cell) => cell.rect),
    )
    this.emit({ type: 'anticipation', phase: 'start', reel, durationMs })
  }

  /** 기대 릴의 감속·크롤 곡선. 기대감이 없거나 곡선을 못 세우면 null(예전 트윈으로 돈다). */
  private crawlFor(
    plan: ReelSpinPlan,
    start: number,
    stop: number,
    length: number,
    pullUpTo: number,
    settle: number,
  ): { curve: CrawlCurve; target: number } | null {
    const windowMs = plan.anticipationWindowMs ?? 0
    const steps = plan.crawlSteps ?? 0
    if (plan.anticipationMs <= 0 || windowMs <= 0 || steps <= 0) return null
    const targetFor = (extra: number): number => spinTargetPosition(start, stop, length, plan.revolutions + extra)
    const picked = planCrawl({
      distanceFor: (extra) => pullUpTo - (targetFor(extra) - settle),
      spinMs: plan.spinMs,
      baseSpinMs: Math.max(1, plan.spinMs - plan.anticipationMs),
      windowMs,
      steps,
    })
    if (!picked.curve.valid) return null
    return { curve: picked.curve, target: targetFor(picked.extraTurns) }
  }

  /** 기대 기둥 사각형(콘텐츠/카메라 지역 좌표). 모양 판은 그 릴의 창, 정원은 활성 행만. */
  private anticipationColumn(reel: number): FxRect {
    const layout = this.layout
    const pitch = cellPitch(layout)
    if (this.shape !== null) {
      const rect = reelWindowRects(layout, this.shape)[reel]
      if (rect !== undefined) return rect
    }
    const bounds = this.gardenSpinBounds
    if (bounds !== null) {
      return { x: reelLeft(layout, reel) - layout.gap / 2, y: rowTop(layout, bounds.y) - layout.gap / 2, width: pitch, height: bounds.size * pitch }
    }
    return {
      x: reelLeft(layout, reel) - layout.gap / 2,
      y: layout.reelArea.y - layout.gap / 2,
      width: pitch,
      height: layout.reelArea.height + layout.gap,
    }
  }

  /** 이 시각 전에 선 릴에서 트리거 심볼(스캐터·코인)이 앉은 칸의 뷰와 그 칸 사각형(어둠에서 뚫을 자리). */
  private landedTriggerViews(beforeMs: number): { view: Container; rect: FxRect }[] {
    const tally = this.anticipationTally
    if (tally === null) return []
    const size = this.layout.symbolSize
    const views: { view: Container; rect: FxRect }[] = []
    for (const plan of this.reelPlans) {
      if (plan.endMs >= beforeMs) continue
      const view = this.reels[plan.reel]
      if (view === undefined) continue
      for (let k = 1; k <= this.options.math.rows; k += 1) {
        const cell = view.cells[k]
        if (cell !== undefined && cell.symbol === tally.symbol) {
          views.push({
            view: cell.view,
            rect: { x: view.root.x + cell.view.x - size / 2, y: view.root.y + cell.view.y - size / 2, width: size, height: size },
          })
        }
      }
    }
    return views
  }

  /** 기대 릴이 설 때 트리거가 완성됐는지. 기대감이 없는 판이면 undefined. */
  private outcomeFor(reel: number): AnticipationOutcome | undefined {
    const tally = this.anticipationTally
    if (tally === null || this.anticipatingReel === null) return undefined
    const endMs: number[] = []
    for (const plan of this.reelPlans) endMs[plan.reel] = plan.endMs
    return anticipationOutcome(tally.counts, endMs, reel, tally.trigger)
  }

  /** 이번 스핀의 릴별 트리거 심볼 개수. 기대감 대상 함수와 같은 규칙으로 센다. */
  private tallyFor(stops: readonly number[], garden: GardenBounds | undefined): { counts: number[]; trigger: number; symbol: string } | null {
    const math = this.options.math
    if (math.coinRespin !== undefined) {
      const counts = coinCountsByReel(math, stops)
      return counts === null ? null : { counts, trigger: math.coinRespin.trigger, symbol: math.coinRespin.symbol }
    }
    const scatter = math.scatter?.symbol
    if (scatter === undefined) return null
    if (garden !== undefined) {
      const trigger = gardenTriggerCount(math)
      if (trigger === undefined) return null
      const window = gardenWindowFromStops(this.strips, stops, math.rows)
      const counts = new Array<number>(math.reels).fill(0)
      for (let reel = garden.x; reel < garden.x + garden.size; reel += 1) {
        for (let row = garden.y; row < garden.y + garden.size; row += 1) {
          if (window[row]?.[reel] === scatter) counts[reel] = (counts[reel] ?? 0) + 1
        }
      }
      return { counts, trigger, symbol: scatter }
    }
    if (this.stopOrder !== null) {
      const trigger = math.frostRespin?.freeSpins.trigger ?? featureTriggerCount(math)
      return trigger === undefined ? null : { counts: shapeScatterCounts(math, stops, scatter), trigger, symbol: scatter }
    }
    const trigger = featureTriggerCount(math)
    const counts = scatterCountsByReel(math, stops)
    return trigger === undefined || counts === null ? null : { counts, trigger, symbol: scatter }
  }

  private killSpinTimelines(): void {
    this.endAnticipation()
    this.anticipationFx.clear()
    for (const timeline of this.spinTimelines) timeline.kill()
    this.spinTimelines = []
    this.activeReels.clear()
    // 재생 중이던 변형도 함께 끊는다. 끊긴 단계는 자기 그리드를 확정하고 물러난다.
    this.activeMutation?.finish()
    this.activeCascade?.finish()
    this.activeGarden?.finish()
    this.activeRespin?.finish()
    const resolvers = this.spinResolvers
    this.spinResolvers = []
    for (const resolve of resolvers) resolve()
  }


  // ------------------------------------------------------------------ 변형

  /**
   * 화면 그리드를 갈아 끼운다. 스트립에 없는 심볼도 이 층을 통해 칸에 앉는다.
   * 다시 그릴 때마다 스트립으로 되돌아가는 것을 막는 유일한 장치다.
   */
  private applyGridOverride(source: readonly (readonly SymbolId[])[]): void {
    // 판 밖 칸(`__void__`)은 변형 층에 앉히지 않는다. 앉히면 다음 스핀에서 그 자리가 창 안으로 흘러 들어온다.
    const grid = this.shape === null ? source : this.fillVoid(source)
    this.overlay = holdMutationOverlay(
      grid,
      this.reels.map((view) => view.position),
      this.options.math.strips.map((strip) => strip.length),
    )
    for (let reel = 0; reel < this.reels.length; reel += 1) this.renderReel(reel)
  }

  /**
   * 스핀이 시작됐다. 층은 그대로 두고 릴별 시작 자리만 기억해 둔다.
   * 실제로 걷히는 것은 릴이 그 띠를 화면 밖으로 밀어낸 뒤다.
   */
  private fadeGridOverride(): void {
    this.overlay = fadeMutationOverlay(
      this.overlay,
      this.reels.map((view) => view.position),
    )
  }

  /**
   * 얹힌 띠가 화면에서 완전히 빠져나가는 거리(칸).
   * 보이는 행에 오버스캔 두 줄을 더한 만큼이면 마지막 칸까지 흘러 나간 뒤다.
   */
  private get overlayClearance(): number {
    return this.options.math.rows + 2
  }

  /**
   * 이번 스핀의 변형 계획. 재생할 것이 없으면 null이다.
   *
   * `gridBefore`를 주지 않았으면 정지 위치에서 되짚는데, 정지 위치가 스트립과 맞지 않으면
   * 여기서 예외가 난다. 그 예외로 스핀이 멎으면 spinEnd가 영영 안 나가고 허브가 멈춘다.
   * 변형은 연출이지 결과가 아니므로, 되짚기에 실패하면 변형만 건너뛰고 스핀은 정상 종료시킨다.
   */
  private planMutations(stops: number[], opts?: SpinToOptions): MutationPlan | null {
    const mutations = opts?.mutations ?? []
    if (mutations.length === 0) return null

    let gridBefore = opts?.gridBefore
    if (gridBefore === undefined) {
      try {
        gridBefore = stopsToGrid(this.options.math, stops)
      } catch {
        return null
      }
    }

    const plan = buildMutationPlan(gridBefore, mutations, {
      reducedMotion: this.options.reducedMotion,
    })
    return plan.steps.length === 0 ? null : plan
  }

  /**
   * 변형 단계를 순서대로 재생한다.
   *
   * 단계마다 `start`를 내고 연출을 끝낸 뒤 `end`를 낸다. 짝이 어긋나면 허브의 배너가
   * 걸린 채로 남는다. 스킵이 눌리면 아직 시작하지 않은 단계는 아예 열지 않는다.
   *
   * 어떻게 끝나든 마지막에 화면은 `plan.finalGrid`, 즉 엔진의 `SpinResult.grid`와 같다.
   */
  private async runMutationPhase(plan: MutationPlan, token: number): Promise<void> {
    for (const planned of plan.steps) {
      if (this.destroyed || token !== this.spinToken) return
      // 스킵해도 건너뛰지 않고 압축해 재생한다. 건너뛰면 멈춘 릴에서 심볼이 툭 바뀌어 보인다.
      const step = this.skipRequestedToken === token ? compressMutationStep(planned, SKIP_MUTATION_MS) : planned
      this.emitMutation(step, 'start')
      await this.playMutationStep(step)
      // start를 냈으면 end도 반드시 낸다. 새 스핀이나 destroy가 끼어들어도 마찬가지다.
      // 짝이 어긋나면 이 신호를 기다리는 배너가 걸린 채로 남는다.
      this.emitMutation(step, 'end')
      if (this.destroyed || token !== this.spinToken) return
    }
    if (this.destroyed || token !== this.spinToken) return
    this.applyGridOverride(plan.finalGrid)
  }

  /**
   * 변형 이벤트 하나. 배너가 "무엇으로 바뀌었는지"를 바로 읽을 수 있도록
   * 공개된 심볼(리빌 결과·와일드 id)을 이벤트 맨 위에도 함께 올린다.
   */
  private emitMutation(step: MutationStep, phase: 'start' | 'end'): void {
    const symbol = step.mutation.symbol
    this.emit({
      type: 'mutation',
      mutation: step.mutation,
      ...(symbol === undefined ? {} : { symbol }),
      phase,
    })
  }

  /** 변형 단계 하나가 끝날 때까지 기다린다. 끝나는 길은 정상 종료와 스킵 둘뿐이다. */
  private playMutationStep(step: MutationStep): Promise<void> {
    return new Promise<void>((resolve) => {
      let handle: MutationFxHandle | null = null
      let hold: ReturnType<typeof setTimeout> | null = null
      let settled = false
      // 정상 종료든 스킵이든 같은 문을 지난다. 그래야 화면이 갈리지 않는다.
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeMutation = null
        if (hold !== null) clearTimeout(hold)
        handle?.stop()
        this.applyGridOverride(step.grid)
        resolve()
      }
      this.activeMutation = { finish }

      const targets = this.mutationTargets(step)
      handle = playMutationFx(step, targets, this.mutationContext(step), {
        onCommit: () => this.applyGridOverride(step.grid),
        onComplete: finish,
      })
      // 연출이 없으면 끝을 알려 줄 타임라인도 없다. 그렇다고 0ms에 닫으면 계획이 말한
      // 길이와 화면이 갈린다. 바뀐 결과를 읽을 시간은 계획이 정한 만큼 그대로 준다.
      // 이 타이머는 clearWins가 걷어 가는 목록에 넣지 않는다. 걷히면 단계가 안 닫힌다.
      if (this.options.reducedMotion || targets.length === 0) {
        hold = setTimeout(finish, step.durationMs)
      }
    })
  }

  /** 이 단계가 실제로 건드리는 화면 칸. 격자 밖 좌표는 조용히 버린다. */
  private mutationTargets(step: MutationStep): MutationCellTarget[] {
    const targets: MutationCellTarget[] = []
    for (const change of step.cells) {
      const [reel, row] = change.position
      const cell = this.reels[reel]?.cells[row + 1]
      if (cell === undefined) continue
      targets.push({
        view: cell.view,
        sprite: cell.sprite,
        center: symbolCenter(this.layout, reel, row),
      })
    }
    return targets
  }

  private mutationContext(step: MutationStep): {
    layer: Container
    pool: MutationSpritePool
    textures: FxTextures
    color: string
    symbolSize: number
    columns: Rect[]
    reducedMotion: boolean
  } {
    return {
      layer: this.mutationLayer,
      pool: this.mutationPool,
      textures: this.fxTextures,
      color: this.options.theme.palette.frame,
      symbolSize: this.layout.symbolSize,
      columns: step.type === 'expandWild' ? this.reelColumns(mutationReels(step.mutation)) : [],
      reducedMotion: this.options.reducedMotion,
    }
  }

  /** 릴 한 줄이 차지하는 사각형(콘텐츠 좌표). 확장 와일드 기둥이 여기에 선다. */
  private reelColumns(reels: readonly number[]): Rect[] {
    const { reelArea, symbolSize } = this.layout
    return reels
      .filter((reel) => reel >= 0 && reel < this.reels.length)
      .map((reel) => ({
        x: reelLeft(this.layout, reel),
        y: reelArea.y,
        width: symbolSize,
        height: reelArea.height,
      }))
  }

  // ------------------------------------------------------------------ 정원

  /** 이 스핀이 읽을 스트립. 정원 프리스핀은 전용 스트립(`bonus.strips`)에서 착지한다. */
  private stripsFor(opts?: SpinToOptions): readonly (readonly SymbolId[])[] {
    const bonus = this.options.math.growBoard?.bonus.strips
    return opts?.garden !== undefined && opts.fast === true && bonus !== undefined ? bonus : this.options.math.strips
  }

  private buildGardenScene(props: GardenProps): GardenScene | null {
    const config = this.options.math.growBoard
    if (config === undefined) return null
    this.gardenView = gardenBounds(0)
    return new GardenScene({
      reelsLayer: this.reelsLayer,
      registry: this.ownedTextures,
      tiers: config.seedTiers,
      potTexture: props.pot,
      seedTextures: props.seeds,
      spark: this.fxTextures.spark,
      solid: this.confettiTexture,
      getLayout: () => this.layout,
      cameraHandle: { state: this.cameraState, apply: () => this.applyCamera() },
    })
  }

  private applyCamera(): void {
    const camera = this.cameraState
    this.cameraLayer.scale.set(camera.scale)
    this.cameraLayer.position.set(camera.x, camera.y)
  }

  /** 레이아웃이 바뀌면 지금 보는 범위를 새 레이아웃에서 다시 구한다. */
  private snapGardenCamera(): void {
    if (this.gardenView === null) return
    this.cameraTween?.kill()
    this.cameraTween = null
    Object.assign(this.cameraState, gardenCameraFor(this.layout, this.gardenView))
    this.applyCamera()
  }

  /** 카메라가 활성 범위를 보게 한다. `ms`가 0이거나 모션 축소면 곧장 옮긴다. */
  private setGardenCamera(bounds: GardenBounds, ms: number): void {
    if (this.gardenView === null) return
    this.cameraTween?.kill()
    this.cameraTween = null
    this.gardenView = { ...bounds }
    const target = gardenCameraFor(this.layout, bounds)
    const camera = this.cameraState
    if (camera.scale === target.scale && camera.x === target.x && camera.y === target.y) return
    if (ms <= 0 || this.options.reducedMotion) {
      Object.assign(camera, target)
      this.applyCamera()
      return
    }
    this.cameraTween = gsap.to(camera, {
      scale: target.scale,
      x: target.x,
      y: target.y,
      duration: ms / 1000,
      ease: 'power2.out',
      onUpdate: () => this.applyCamera(),
      onComplete: () => {
        this.cameraTween = null
      },
    })
  }

  /** 4×4·씨앗 없음으로 되돌린다(프리스핀 종료·새 라운드). */
  private resetGardenView(): void {
    this.gardenScene?.setSeeds([])
    this.setGardenCamera(gardenBounds(0), 0)
  }

  private beginGardenSpin(garden: GardenTrigger): void {
    this.gardenScene?.setSeeds(garden.startSeeds)
    this.setGardenCamera(garden.start, GARDEN_CAMERA_RESET_MS)
  }

  /** 허브가 복원(새로고침)·종료 때 판 크기와 씨앗을 맞춘다. `null`이면 4×4·씨앗 없음. */
  setGardenView(view: { bounds: GardenBounds; seeds: readonly GardenSeed[] } | null, immediate = false): void {
    if (this.destroyed || this.gardenScene === null) return
    if (view === null) {
      this.resetGardenView()
      return
    }
    this.gardenScene.setSeeds(view.seeds)
    this.setGardenCamera(view.bounds, immediate ? 0 : GARDEN_CAMERA_RESET_MS)
  }

  /** 활성 열만 엇갈려 서는 정지 계획. 카메라 밖 열은 가장 가까운 활성 열과 같은 시각에 선다. */
  private expandGardenSpinPlan(plan: SpinPlan, bounds: GardenBounds): SpinPlan {
    const active = gardenActiveReels(bounds)
    const reels: ReelSpinPlan[] = Array.from({ length: this.options.math.reels }, (_, reel) => {
      const base = plan.reels[gardenPlanIndexOf(reel, active)] as ReelSpinPlan
      const inside = reel >= active.from && reel < active.from + active.count
      return { ...base, reel, anticipationMs: inside ? base.anticipationMs : 0 }
    })
    return { ...plan, reels }
  }

  /** 정원 팩: 프리스핀 배경을 받는다. 이미 쥐고 있거나 받는 중이면 아무 일도 없다. 없거나 실패하면 금빛 틴트로 간다. */
  private ensureFreeSpinsBackground(): void {
    const url = this.options.theme.backgroundFreeSpins
    if (this.gardenScene === null || url === undefined || this.freeSpinsBackground !== null || this.freeSpinsBackgroundLoading) return
    this.freeSpinsBackgroundLoading = true
    void loadImageTexture(url).then((texture) => {
      this.freeSpinsBackgroundLoading = false
      if (texture === null) return
      // 기다리는 사이 프리스핀이 끝났거나 화면이 내려갔으면 곧장 놓는다.
      if (this.destroyed || (!isFreeSpinsActive(this.mode) && !this.freeSpinsVisible)) {
        void Assets.unload(url).catch(() => undefined)
        return
      }
      this.freeSpinsBackground = texture
      this.freeSpinsSprite.texture = texture
      this.freeSpinsSprite.tint = 0xffffff
      this.freeSpinsSprite.alpha = 1
      this.freeSpinsSprite.width = this.geometry.canvasWidth
      this.freeSpinsSprite.height = this.geometry.canvasHeight
    })
  }

  /** 정원 팩: 프리스핀 배경을 놓는다(텍스처 수명 = 프리스핀 동안). 스프라이트는 금빛 틴트 대체로 돌아간다. */
  private releaseFreeSpinsBackground(): void {
    const url = this.options.theme.backgroundFreeSpins
    if (this.gardenScene === null || url === undefined || this.freeSpinsBackground === null) return
    this.freeSpinsBackground = null
    this.freeSpinsSprite.texture = this.confettiTexture
    this.freeSpinsSprite.tint = this.options.theme.palette.frame
    this.freeSpinsSprite.alpha = MODE_TINT_ALPHA
    this.freeSpinsSprite.width = this.geometry.canvasWidth
    this.freeSpinsSprite.height = this.geometry.canvasHeight
    void Assets.unload(url).catch(() => undefined)
  }

  /** 서버 결과 그대로 확정한다(연출을 못 세웠거나 끼어들었을 때). */
  private settleGarden(garden: GardenTrigger): void {
    this.applyGridOverride(garden.finalGrid)
    this.setGardenCamera(garden.final, 0)
    this.gardenScene?.setSeeds(garden.seeds)
  }

  private planGarden(garden: GardenTrigger, stops: number[], opts?: SpinToOptions): GardenPlan | null {
    const config = this.options.math.growBoard
    if (config === undefined) return null
    try {
      const grid = opts?.gridBefore ?? gardenWindowFromStops(this.strips, stops, this.options.math.rows)
      const scatter = this.options.math.scatter?.symbol
      return buildGardenPlan(
        grid,
        { start: garden.start, startSeeds: garden.startSeeds, steps: garden.steps, finalGrid: garden.finalGrid },
        {
          speed: opts?.speed ?? this.spinSpeed,
          reducedMotion: this.options.reducedMotion,
          maxTier: config.seedTiers.length - 1,
          ...(scatter === undefined ? {} : { scatter: { symbol: scatter, trigger: config.bonus.trigger } }),
          ...(opts?.cascadePace === undefined ? {} : { pace: opts.cascadePace }),
        },
      )
    } catch {
      return null
    }
  }

  /**
   * 정원 단계를 순서대로 재생한다. 단계마다 `gardenStep` start/end 한 쌍을 낸다.
   * STOP은 남은 단계를 건너뛰지 않고 압축한다(캐스케이드와 같은 규칙). 어떻게 끝나든 화면은 서버 `finalGrid`다.
   */
  private async runGardenPhase(
    garden: GardenTrigger,
    stops: number[],
    opts: SpinToOptions | undefined,
    token: number,
  ): Promise<void> {
    const scene = this.gardenScene
    const config = this.options.math.growBoard
    if (scene === null || config === undefined) return
    const plan = this.planGarden(garden, stops, opts)
    if (plan === null) {
      this.settleGarden(garden)
      return
    }
    const total = plan.steps.length
    let skipStepMs: number | null = null
    const skipMsAt = (index: number): number | null => {
      if (this.skipRequestedToken !== token) return null
      if (skipStepMs === null) skipStepMs = gardenSkipStepMs(total - index)
      return skipStepMs
    }
    for (const planned of plan.steps) {
      if (this.destroyed || token !== this.spinToken) return
      const ms = skipMsAt(planned.index)
      const durations =
        ms === null
          ? planned.durations
          : compressGardenStep(ms, planned.boundsBefore.size, planned.step.removed.length > 0, planned.grow !== undefined)
      const best = planned.groups.reduce((max, group) => Math.max(max, group.seed ?? 1), 1)
      this.emit({
        type: 'gardenStep',
        index: planned.index,
        total,
        phase: 'start',
        stepWin: planned.stepWin,
        cumulativeWin: planned.cumulativeWin,
        popped: planned.popped,
        size: planned.boundsBefore.size,
        bloomed: planned.bloomed.length,
        seedMultiplier: best,
        wins: planned.groups.map((group) => ({
          symbol: group.symbol,
          count: group.positions.length,
          win: group.win,
          ...(group.seed === undefined ? {} : { seed: group.seed }),
        })),
      })
      await this.playGardenStep(planned, durations, () => skipMsAt(planned.index))
      // start를 냈으면 end도 반드시 낸다. 끼어들어도 화면은 이미 gridAfter·boundsAfter로 확정됐다.
      this.emit({
        type: 'gardenStep',
        index: planned.index,
        total,
        phase: 'end',
        stepWin: planned.stepWin,
        cumulativeWin: planned.cumulativeWin,
        popped: planned.popped,
        size: planned.boundsAfter.size,
        bloomed: planned.bloomed.length,
        seedMultiplier: best,
        wins: [],
      })
      if (this.destroyed || token !== this.spinToken) return
    }
    this.applyGridOverride(plan.finalGrid)
    this.setGardenCamera(plan.finalBounds, 0)
    scene.setSeeds(plan.seeds)

    let before = plan.seeds
    for (const sun of garden.sun ?? []) {
      if (this.destroyed || token !== this.spinToken) return
      const sunPlan = buildGardenSunPlan(before, sun, {
        speed: opts?.speed ?? this.spinSpeed,
        reducedMotion: this.options.reducedMotion,
        maxTier: config.seedTiers.length - 1,
      })
      this.emit({ type: 'gardenSun', phase: 'start', grown: sun.grown, planted: sun.planted.length })
      await this.playGardenSun(sunPlan, plan.finalBounds, () => (this.skipRequestedToken === token ? 160 : null))
      this.emit({ type: 'gardenSun', phase: 'end', grown: sun.grown, planted: sun.planted.length })
      before = sun.seeds
    }
    scene.setSeeds(garden.seeds)
  }

  private playGardenStep(
    planned: GardenPlanStep,
    durations: GardenStepDurations,
    skipMs: () => number | null,
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      const scene = this.gardenScene
      if (scene === null) {
        resolve()
        return
      }
      let handle: GardenFxHandle | null = null
      let settled = false
      let growStarted = false
      let growEnded = false
      const emitGrow = (phase: 'start' | 'end'): void => {
        const grow = planned.grow
        if (grow === undefined) return
        if (phase === 'start') growStarted = true
        else growEnded = true
        this.emit({
          type: 'gardenGrow',
          phase,
          from: grow.from,
          to: grow.to,
          size: grow.to.size,
          newCells: grow.cells.length,
          newSeeds: grow.newSeeds.length,
          grown: grow.grown,
          popped: planned.popped,
        })
      }
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeGarden = null
        this.applyGridOverride(planned.gridAfter)
        this.setGardenCamera(planned.boundsAfter, 0)
        this.setReelsVisible(true)
        handle?.release()
        // 성장이 시작됐는데 끝 신호 전에 끊겼으면 짝을 맞춘다.
        if (growStarted && !growEnded) emitGrow('end')
        resolve()
      }
      this.activeGarden = {
        finish,
        compress: () => {
          const ms = skipMs()
          if (ms !== null) handle?.compress(ms + (planned.grow === undefined ? 0 : GARDEN_SKIP_GROW_MS))
        },
      }
      this.setReelsVisible(false)
      const scatter = this.options.math.scatter?.symbol
      const trigger = this.options.math.growBoard?.bonus.trigger
      handle = scene.playStep(
        planned,
        durations,
        {
          layout: this.layout,
          symbols: this.gardenSymbols,
          debris: this.gardenDebris,
          textures: this.textures,
          reducedMotion: this.options.reducedMotion,
          ...(scatter === undefined || trigger === undefined ? {} : { scatter: { symbol: scatter, trigger } }),
          hooks: {
            bloom: () => {
              const multipliers = planned.groups
                .filter((group) => group.seed !== undefined && group.seed > 1)
                .map((group) => group.seed as number)
              if (multipliers.length > 0) this.emit({ type: 'seedBloom', count: planned.bloomed.length, multipliers })
            },
            growStart: () => emitGrow('start'),
            growEnd: () => emitGrow('end'),
          },
        },
        finish,
      )
      if (settled) handle.release()
    })
  }

  private playGardenSun(
    plan: ReturnType<typeof buildGardenSunPlan>,
    bounds: GardenBounds,
    skipMs: () => number | null,
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      const scene = this.gardenScene
      if (scene === null) {
        resolve()
        return
      }
      let handle: GardenFxHandle | null = null
      let settled = false
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeGarden = null
        handle?.release()
        resolve()
      }
      this.activeGarden = {
        finish,
        compress: () => {
          const ms = skipMs()
          if (ms !== null) handle?.compress(ms)
        },
      }
      handle = scene.playSun(plan, bounds, { layout: this.layout, reducedMotion: this.options.reducedMotion }, finish)
      if (settled) handle.release()
    })
  }

  // ------------------------------------------------------------------ 연쇄

  /**
   * 이번 스핀의 연쇄 계획. 단계가 없으면 null.
   * 시작 판은 변형까지 입힌 판(`SpinResult.grid`)이다. 단계가 판과 어긋나면 연출만 버린다.
   */
  private planCascades(stops: number[], opts?: SpinToOptions): CascadePlan | null {
    const cascades = opts?.cascades ?? []
    if (cascades.length === 0) return null
    try {
      let grid: readonly (readonly SymbolId[])[] = opts?.gridBefore ?? stopsToGrid(this.options.math, stops)
      const mutations = opts?.mutations ?? []
      if (mutations.length > 0) grid = applyMutationEventsToGrid(grid, mutations)
      return buildCascadePlan(grid, cascades, {
        speed: opts?.speed ?? this.spinSpeed,
        reducedMotion: this.options.reducedMotion,
        ...(opts?.finalGrid === undefined ? {} : { finalGrid: opts.finalGrid }),
        ...(opts?.cascadePace === undefined ? {} : { pace: opts.cascadePace }),
        ...(this.toyBox === null
          ? {}
          : {
              turnsStart: opts?.turnBox?.turnsStart ?? 0,
              under: opts?.turnBox?.under === true,
              ...(this.baseMath.scatter === undefined ? {} : { scatter: this.baseMath.scatter.symbol }),
              ...(this.baseMath.cascade?.turn?.lap === undefined ? {} : { lapEvery: this.baseMath.cascade.turn.lap.every }),
            }),
      })
    } catch {
      return null
    }
  }

  /**
   * 연쇄 단계를 순서대로 재생한다. 단계마다 `cascadeStep` start/end 한 쌍을 낸다.
   *
   * STOP은 남은 단계를 건너뛰지 않고 압축한다. 단계 길이는 STOP 순간 남은 단계 수로 한 번만 정하고
   * (`cascadeSkipStepMs`), 재생 중이던 단계는 남은 몫을 그 길이에 맞춰 빨리 돌린다.
   * 어떻게 끝나든 화면은 단계의 `gridAfter`로 확정되고, 끝까지 가면 `finalGrid`다.
   */
  private async runCascadePhase(plan: CascadePlan, token: number): Promise<void> {
    if (this.toyBox !== null && plan.steps.some((planned) => planned.turn !== undefined)) return this.runTurnBoxPhase(plan, token)
    const reels = this.options.math.reels
    let skipStepMs: number | null = null
    const skipMsAt = (index: number): number | null => {
      if (this.skipRequestedToken !== token) return null
      if (skipStepMs === null) skipStepMs = cascadeSkipStepMs(plan.steps.length - index)
      return skipStepMs
    }
    for (const planned of plan.steps) {
      if (this.destroyed || token !== this.spinToken) return
      const ms = skipMsAt(planned.index)
      const durations = ms === null ? planned.durations : compressCascadeStep(ms, reels)
      this.emitCascadeStep(planned, plan.steps.length, 'start')
      await this.playCascadeStep(planned, durations, () => skipMsAt(planned.index))
      // start를 냈으면 end도 반드시 낸다. 끼어들어도 화면은 이미 gridAfter로 확정됐다.
      this.emitCascadeStep(planned, plan.steps.length, 'end')
      if (this.destroyed || token !== this.spinToken) return
      const holdMs = this.options.cascadeHoldMs?.(planned.index, this.skipRequestedToken === token) ?? 0
      if (holdMs > 0) {
        await this.holdUnlessSkipped(holdMs, token)
        if (this.destroyed || token !== this.spinToken) return
      }
    }
    this.applyGridOverride(plan.finalGrid)
  }

  private emitCascadeStep(step: CascadePlanStep, total: number, phase: 'start' | 'end'): void {
    this.emit({
      type: 'cascadeStep',
      index: step.index,
      total,
      phase,
      stepWin: step.stepWin,
      cumulativeWin: step.cumulativeWin,
      multiplier: step.multiplier,
      removed: step.removed,
      removedSymbols: step.removedSymbols,
    })
  }

  /**
   * 단계 하나. 시작 tick에 릴을 감추고 풀 스프라이트로 같은 판을 세운다. 끝 tick에 `gridAfter`를
   * 확정하고 릴을 되살린 뒤 풀을 돌려준다. 두 교체가 각각 한 tick 안이라 깜빡임이 없다.
   */
  private playCascadeStep(
    step: CascadePlanStep,
    durations: CascadeStepDurations,
    skipMs: () => number | null,
  ): Promise<void> {
    return new Promise<void>((resolve) => {
      let handle: CascadeFxHandle | null = null
      let settled = false
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeCascade = null
        this.applyGridOverride(step.gridAfter)
        this.setReelsVisible(true)
        handle?.release()
        resolve()
      }
      this.activeCascade = {
        finish,
        compress: () => {
          const ms = skipMs()
          if (ms !== null) handle?.compress(ms)
        },
      }
      this.setReelsVisible(false)
      handle = playCascadeFx(
        step,
        durations,
        {
          symbols: this.cascadeSprites,
          debris: this.mutationPool,
          outline: this.cascadeOutline,
          textures: this.textures,
          spark: this.fxTextures.spark,
          layout: this.layout,
          color: this.options.theme.palette.frame,
          reducedMotion: this.options.reducedMotion,
        },
        finish,
      )
      if (settled) handle.release()
    })
  }

  /**
   * 회전 연쇄 단계를 순서대로 재생한다(돌아가는 장난감 상자). 단계마다 `cascadeStep` start/end 한 쌍과
   * `boxTurn` 이벤트(덜컹·기대·회전 시작/끝·뚜껑·열쇠)를 낸다.
   *
   * STOP은 남은 단계를 건너뛰지 않고 압축한다. 길이표는 STOP 순간 남은 단계로 한 번만 정하고(`turnSkipSchedule`, 합 3초 이하),
   * 재생 중이던 단계는 그 길이에 맞춰 빨리 돌린다. 어떻게 끝나든 화면은 단계의 `gridAfter`, 끝까지 가면 `finalGrid`다.
   */
  private async runTurnBoxPhase(plan: CascadePlan, token: number): Promise<void> {
    const reels = this.options.math.reels
    let skipSchedule: TurnStepDurations[] | null = null
    let skipFrom = 0
    const skipAt = (index: number): TurnStepDurations | null => {
      if (this.skipRequestedToken !== token) return null
      if (skipSchedule === null) {
        skipFrom = index
        skipSchedule = turnSkipSchedule(
          plan.steps.slice(index).map((planned) => planned.step.wildDrop !== undefined),
          reels,
        )
      }
      return skipSchedule[index - skipFrom] ?? null
    }
    for (const planned of plan.steps) {
      if (this.destroyed || token !== this.spinToken) return
      const durations = skipAt(planned.index) ?? planned.turnDurations
      this.emitCascadeStep(planned, plan.steps.length, 'start')
      if (durations === undefined) await this.playCascadeStep(planned, planned.durations, () => null)
      else await this.playTurnStep(planned, durations, () => skipAt(planned.index))
      // start를 냈으면 end도 반드시 낸다. 끼어들어도 화면은 이미 gridAfter로 확정됐다.
      this.emitCascadeStep(planned, plan.steps.length, 'end')
    }
    if (this.destroyed || token !== this.spinToken) return
    this.applyGridOverride(plan.finalGrid)
  }

  private playTurnStep(
    step: CascadePlanStep,
    durations: TurnStepDurations,
    skip: () => TurnStepDurations | null,
  ): Promise<void> {
    const scene = this.toyBox
    if (scene === null) return Promise.resolve()
    return new Promise<void>((resolve) => {
      let handle: TurnFxHandle | null = null
      let settled = false
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeCascade = null
        this.applyGridOverride(step.gridAfter)
        this.setReelsVisible(true)
        handle?.release()
        resolve()
      }
      this.activeCascade = {
        finish,
        compress: () => {
          const next = skip()
          if (next !== null) handle?.compress(next.totalMs)
        },
      }
      this.setReelsVisible(false)
      handle = scene.play(step, durations, {
        onPhase: (phase, cells) => this.emitBoxTurn(step, phase, cells),
        onComplete: finish,
      })
      if (settled) handle.release()
    })
  }

  private emitBoxTurn(step: CascadePlanStep, phase: BoxTurnPhase, cells?: readonly GridPosition[]): void {
    const turn = step.turn
    if (turn === undefined) return
    const ladder = this.baseMath.cascade?.multiplierLadder ?? [1]
    // 회전이 끝나기 전에는 아직 이 단계 배수, 끝난 뒤에는 다음 당첨 배수다.
    const turned = phase === 'end' || phase === 'lid' || phase === 'keys'
    const turns = turned ? turn.turns : turn.turns - 1
    const every = Math.max(1, this.baseMath.cascade?.turn?.lap?.every ?? 4)
    this.emit({
      type: 'boxTurn',
      index: step.index,
      phase,
      turns,
      lap: ((turns % every) + every) % every,
      multiplier: ladder[Math.min(Math.max(0, turns), ladder.length - 1)] ?? 1,
      stars: turn.stars,
      ...(cells === undefined ? {} : { cells: cells.map(([reel, row]): GridPosition => [reel, row]) }),
    })
  }

  private setReelsVisible(visible: boolean): void {
    for (const view of this.reels) view.root.visible = visible
  }

  /**
   * 모드가 릴을 감추라고 하면(`hideReels`, 무대 룰렛) 릴과 릴 뒤 패널을 함께 감춘다. 연쇄 연출이 잠깐 릴을 감추는
   * `setReelsVisible`과는 별개다 — 패널은 그쪽이 건드리지 않는다.
   */
  private applyReelsHidden(): void {
    const hidden = this.mode.hideReels === true
    // 동굴 판(리스핀 중이거나 끝나고 세워 둔 판)이 덮고 있으면 릴을 켜지 않는다. 켜면 같은 칸에 심볼이 두 개 겹친다.
    this.setReelsVisible(!hidden && !this.caveActive && !this.boardHeld)
    this.backdropGraphics.visible = !hidden
  }

  // ------------------------------------------------------------------ 승리

  /**
   * 승리 연출. 한 바퀴는 A단계(전체 동시) → B단계(라인 하나씩) 순서다.
   *
   * 첫 바퀴가 끝나면 resolve한다. 기본값 `loop: true`에서는 그 뒤로도 A→B→A로 계속 돌고,
   * `clearWins()`·다음 `spinTo()`·`destroy()`·모드 전환이 순환을 끊는다.
   * 실제 순서와 길이는 `buildPresentation`이 정한다. 여기서는 그리기와 대기만 한다.
   *
   * 코인·색종이는 첫 바퀴에서 한 번만 터진다. 매 바퀴 다시 뿌리면 화면이 금세 지저분해진다.
   *
   * `showWins()`는 항상 마지막 릴의 정착 트윈까지 끝난 뒤에만 불린다(`spinTo()`가 돌려주는
   * 약속이 모든 릴의 착지·뮤테이션까지 기다린 뒤에야 풀리므로 — `runSpin()` 참고). 여기서는 그
   * 위에 사용자 피드백("각 연출은 릴스탑이 끝나고 나올 것")을 반영해 `winStartDelayMs`만큼 눈에
   * 보이는 숨 고르기를 하나 더 얹는다 — "멈췄다"와 "터진다"가 같은 프레임 근처에서 겹쳐 보이지
   * 않게 한다. 스킵(스탑/탭/스페이스)으로 릴을 곧장 스냅시킨 경우도 같은 `showWins()`를 거치므로
   * 여백이 동일하게 적용된다.
   */
  async showWins(wins: WinLine[], opts?: ShowWinsOptions): Promise<void> {
    this.clearWins()
    if (this.destroyed) return

    const token = this.winToken
    // 라인 승리가 없어도 스캐터나 프리스핀만으로 보여줄 것이 있다.
    // 빈 목록 판정은 buildPresentation에 맡긴다.
    const steps = buildPresentation(
      wins,
      this.options.math,
      presentationOptionsFor(opts, this.options.reducedMotion, this.spinSpeed),
    )
    if (steps.length === 0) return
    // 코인 리스핀 종료 판을 세워 둔 채 라인 당첨이 왔다(트리거 판의 당첨이다): 릴을 되살려 그 판 위에 보여 준다.
    if (this.boardHeld && wins.length > 0) this.releaseHeldBoard()

    const delayMs = winStartDelayMs(this.spinSpeed, this.options.reducedMotion)
    if (delayMs > 0) {
      await this.wait(delayMs)
      // 대기하는 사이 새 스핀이 시작됐거나(clearWins가 winToken을 올린다) 렌더러가 죽었으면
      // 이제 와서 연출을 새로 시작하지 않는다 — 다음 스핀의 몫이다.
      if (this.destroyed || token !== this.winToken) return
    }

    const first = steps[0]
    const tier = first !== undefined && first.phase === 'all' ? first.tier : 'none'
    const firstAll = first !== undefined && first.phase === 'all' ? first : null
    // 멋진 당첨(5~10배): 코인 8개를 짧게. 스킨이 있으면 스킨 파티클로 같은 수를 낸다.
    if (!this.options.reducedMotion && tier === 'none' && firstAll !== null && firstAll.band === 'great') {
      const skin = this.celebration
      if (skin.custom) {
        const count = celebrationParticleCount(skin, 'none', WIN_BAND_COIN_COUNT, MAX_COIN_PARTICLES)
        const particles = planCelebrationParticles(skin, 'none', count).map((look) => ({
          texture: this.celebrationTexture(look),
        }))
        this.stopCoins = burstCelebration(this.particlePool, this.layout, particles, {
          motion: skin.particles.motion,
          size: skin.particles.size,
        })
      } else {
        this.stopCoins = burstCoins(this.particlePool, this.coinTexture, this.layout, WIN_BAND_COIN_COUNT)
      }
    }
    if (!this.options.reducedMotion && tier !== 'none') {
      const skin = this.celebration
      const level = celebrationLevelForWinTier(tier)
      if (skin.custom) {
        const count = celebrationParticleCount(skin, level, coinCountForTier(tier), MAX_COIN_PARTICLES)
        const particles = planCelebrationParticles(skin, level, count).map((look) => ({
          texture: this.celebrationTexture(look),
        }))
        this.stopCoins = burstCelebration(this.particlePool, this.layout, particles, {
          motion: skin.particles.motion,
          size: skin.particles.size,
        })
      } else {
        this.stopCoins = burstCoins(this.particlePool, this.coinTexture, this.layout, coinCountForTier(tier))
      }
      // 색종이는 최고 등급에만. 아래 등급까지 뿌리면 특별함이 사라진다.
      if (tier === 'max') {
        const colors = skin.particles.colors?.map(opaqueHex)
        this.stopConfetti = burstConfetti(this.particlePool, this.confettiTexture, this.layout, colors)
      }
    }

    const handle = runPresentation(steps, {
      render: (step, context) => this.renderStep(step, context),
      wait: (ms) => this.wait(ms),
      cancelled: () => token !== this.winToken || this.destroyed,
      // 베팅 미만(quiet)은 순환 없이 테두리만 남기고 멈춘다.
      loop: shouldLoopPresentation(opts) && firstAll?.quiet !== true,
      firstPassAfter: firstPassStepCount(steps),
    })
    this.winSkip = handle.skip
    return handle.firstPass
  }

  /**
   * 보고 있던 바퀴를 곧장 접는다. `showWins()`의 약속이 그 자리에서 resolve한다.
   *
   * 순환은 멈추지 않는다. 접은 자리에서 다음 바퀴가 A단계부터 다시 시작한다.
   * 남은 라인 스텝은 그리지도 `winLine`을 내지도 않는다 — 보지 않고 넘긴 것을 알릴 이유가 없다.
   * 배당 롤업을 접는 것은 허브의 몫이다. 여기서는 릴 위 타임라인만 접는다.
   */
  skipWins(): void {
    this.winSkip?.()
  }

  /** 연출 한 스텝을 화면에 올린다. 이전 스텝의 fx와 딤은 먼저 걷어낸다. */
  private renderStep(step: PresentationStep, context: PresentationStepContext): void {
    this.stopSymbolFx()
    this.winGraphics.clear()
    this.winGraphics.alpha = 1

    if (step.phase === 'all' && step.quiet === true) {
      // 베팅 미만: 딤·심볼 연출·파티클 없이 이긴 칸에 얇은 테두리만(알파 0.5). 숫자는 허브가 굴리지 않고 곧장 보인다.
      // 연쇄 판은 이긴 칸이 이미 터지고 새 심볼로 채워졌으므로 테두리를 그리지 않는다(엉뚱한 칸을 짚게 된다).
      this.undim()
      if (step.cascade !== true) {
        this.drawWinGlow(dedupePositions(step.wins.flatMap((win) => win.positions)))
        this.winGraphics.alpha = 0.5
      }
      this.showScatters(step.scatters)
      this.emit({ type: 'winCycle', cycle: context.cycle, totalWin: step.totalWin })
      this.emit({ type: 'winTotal', totalWin: step.totalWin, tier: step.tier, band: step.band, durationMs: 0 })
      return
    }

    if (step.phase === 'all' && step.cascade === true) {
      // 연쇄 모드: 이긴 칸은 연쇄 중에 이미 터져 끝난 판에 없다. 그 자리를 다시 짚으면
      // 엉뚱한 심볼이 이긴 것처럼 보이므로 스캐터만 밝힌다.
      if (step.scatters.length > 0) this.dimExcept(step.scatters)
      else this.undim()
      this.playFxAt(step.scatters)
      this.showScatters(step.scatters)
      this.emit({ type: 'winCycle', cycle: context.cycle, totalWin: step.totalWin })
      this.emit({
        type: 'winTotal',
        totalWin: step.totalWin,
        tier: step.tier,
        band: step.band,
        durationMs: step.rollupMs,
        ...(step.fromAmount === undefined ? {} : { fromAmount: step.fromAmount }),
      })
      return
    }

    if (step.phase === 'all') {
      // ways 게임은 여러 심볼의 승리가 같은 칸을 겹쳐 짚는다. 겹친 채로 두면 한 칸에
      // 연출을 몇 겹씩 걸었다 끄기를 반복하고 stagger 인덱스도 실제 칸 수를 넘는다.
      const positions = dedupePositions(step.wins.flatMap((win) => win.positions))
      this.dimExcept([...positions, ...step.scatters])
      // A단계에도 B단계와 **같은** 브라스 테두리를 두른다. 이게 빠져 있어서 전체 연출에서만
      // 테두리가 사라져 보였다. 페이라인 선은 여전히 A단계에서 긋지 않는다 —
      // 라인이 여러 개면 선이 서로를 덮어 무엇이 이겼는지가 오히려 흐려진다.
      this.drawWinGlow(positions)
      this.crossfadeOverlay()
      this.playFxAt(positions)
      this.showScatters(step.scatters)
      // 허브가 배당 카운터를 이 시간에 맞춰 굴릴 수 있도록 시작할 때 알린다.
      // winCycle은 몇 바퀴째인지를 함께 알려 준다. 허브가 A단계 동안 총배당을 다시 띄우는 신호다.
      this.emit({ type: 'winCycle', cycle: context.cycle, totalWin: step.totalWin })
      this.emit({
        type: 'winTotal',
        totalWin: step.totalWin,
        tier: step.tier,
        band: step.band,
        durationMs: step.rollupMs,
        // 코인 리스핀 스핀: 롤업이 0이 아니라 이미 센 리스핀 합계에서 이어진다.
        ...(step.fromAmount === undefined ? {} : { fromAmount: step.fromAmount }),
      })
      return
    }

    if (step.phase === 'roulette') {
      this.renderRouletteStep(step)
      return
    }

    if (step.phase === 'feature') {
      // 스캐터는 계속 밝게 두고, 자리마다 파티클이 가운데로 모인다.
      this.dimExcept(step.scatters)
      this.playFxAt(step.scatters)
      this.showScatters(step.scatters)
      if (!this.options.reducedMotion && step.scatters.length > 0) {
        this.stopScatterBurst = burstScatters(this.particlePool, this.coinTexture, this.layout, step.scatters)
      }
      // 인트로 배너는 허브가 띄운다. 여기서는 걸렸다는 사실만 알린다.
      this.emit({ type: 'featureTriggered', feature: step.feature })
      return
    }

    const win = step.win
    this.dimExcept([...win.positions, ...step.scatters])
    this.showScatters(step.scatters)
    this.drawWinHighlight(win)
    this.crossfadeOverlay()
    // 움직이는 빛은 없다. 이긴 자리마다 심볼 연출을 한 번 터뜨리고 고정 광채로 둘러싼다.
    this.playFxAt(win.positions)
    // 릴 위에는 글자를 찍지 않는다. 문구는 허브가 이 이벤트를 받아 릴 밖에 그린다.
    this.emit(winLineEvent(win, context))
  }

  /**
   * 무대 룰렛 진입 두 단계. 초대권 칸은 두 단계 내내 밝게 남고, 응원봉 칸은 둘째 단계에서 분홍 광채를 입는다.
   * 룰렛 화면은 허브 DOM 오버레이라 여기서는 릴 위 강조와 신호(`featureTriggered`·`rouletteCheer`)만 맡는다.
   */
  private renderRouletteStep(step: Extract<PresentationStep, { phase: 'roulette' }>): void {
    if (step.stage === 'pass') {
      this.dimExcept(step.scatters)
      this.playFxAt(step.scatters)
      this.showScatters(step.scatters)
      if (!this.options.reducedMotion && step.scatters.length > 0) {
        this.stopScatterBurst = burstScatters(this.particlePool, this.coinTexture, this.layout, step.scatters)
      }
      this.emit({ type: 'featureTriggered', feature: step.feature })
      return
    }
    this.dimExcept([...step.scatters, ...step.cheer])
    this.drawWinGlow(step.cheer, this.options.theme.palette.winLine[0])
    this.crossfadeOverlay()
    this.playFxAt(step.cheer)
    this.showScatters(step.scatters)
    this.emit({ type: 'rouletteCheer', positions: step.cheer })
  }

  /**
   * 스캐터 자리에 맥동하는 금빛 링을 그린다.
   * 페이라인은 그리지 않는다. 스캐터는 라인과 무관하게 이긴 것이라 선으로 이으면 거짓말이 된다.
   */
  private showScatters(positions: readonly GridPosition[]): void {
    this.scatterTween?.kill()
    this.scatterTween = null
    this.featureGraphics.clear()
    this.featureGraphics.alpha = 1
    if (positions.length === 0) return

    const brass = this.options.theme.palette.frame
    const radius = this.layout.symbolSize * SCATTER_RING_SCALE
    for (const [reel, row] of positions) {
      const center = symbolCenter(this.layout, reel, row)
      this.featureGraphics.circle(center.x, center.y, radius)
    }
    this.featureGraphics.stroke({ width: SCATTER_RING_STROKE_PX, color: brass, alpha: 0.95 })

    if (this.options.reducedMotion) return
    const ring = { alpha: 1 }
    this.scatterTween = gsap.to(ring, {
      alpha: 0.35,
      duration: SCATTER_RING_PULSE_MS / 2000,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
      onUpdate: () => {
        this.featureGraphics.alpha = ring.alpha
      },
    })
  }

  /** 라인이 바뀔 때 오버레이를 투명에서 끌어올려 툭 끊기지 않게 한다. */
  private crossfadeOverlay(): void {
    this.crossfadeTween?.kill()
    if (this.options.reducedMotion) {
      // 모션 축소에서는 크로스페이드를 하지 않는다. 순환 자체는 그대로 한 칸씩 넘어간다.
      this.winGraphics.alpha = 1
      return
    }
    this.winGraphics.alpha = 0
    const overlay = { value: 0 }
    this.crossfadeTween = gsap.to(overlay, {
      value: 1,
      duration: PHASE_CROSSFADE_MS / 1000,
      ease: 'sine.out',
      onUpdate: () => {
        this.winGraphics.alpha = overlay.value
      },
    })
  }

  /** 승리에 참여하지 않는 심볼을 어둡게 눌러 이긴 심볼만 도드라지게 한다. */
  private dimExcept(positions: readonly (readonly [number, number])[]): void {
    const lit = new Set(positions.map(([reel, row]) => `${reel}:${row}`))
    for (let reel = 0; reel < this.reels.length; reel += 1) {
      const view = this.reels[reel]
      if (view === undefined) continue
      for (let k = 0; k < view.cells.length; k += 1) {
        const cell = view.cells[k]
        if (cell === undefined) continue
        // 셀 인덱스 0은 위쪽 오버스캔이라 화면 행은 k - 1이다.
        const on = lit.has(`${reel}:${k - 1}`)
        // 카드 판은 알파로 낮추면 배경이 카드 위로 비친다 — 불투명하게 두고 색만 어둡게.
        if (this.dealScene !== null) cell.view.tint = on ? 0xffffff : CARD_DIM_TINT
        else cell.view.alpha = on ? 1 : DIM_ALPHA
      }
    }
  }

  private undim(): void {
    for (const view of this.reels) {
      for (const cell of view.cells) {
        cell.view.alpha = 1
        if (this.dealScene !== null) cell.view.tint = 0xffffff
      }
    }
  }

  /**
   * 좌표 목록의 심볼에 테마가 정한 연출을 건다.
   *
   * 연출은 **그 자리에 실제로 그려진 심볼**(`cell.symbol`)로 찾는다. `win.symbol`은 쓰지 않는다.
   * 그룹 배당(Any BAR 등)에서 `win.symbol`은 그룹 id라 테마에 그런 심볼이 없기 때문이다.
   * 덕분에 한 라인 안에서 BAR 1·2·3이 각자 다른 연출을 낸다.
   */
  /** 셀 하나에 걸린 연출을 모두 끈다. 같은 자리를 다시 터뜨리기 전에 부른다. */
  private stopCellFx(key: string): void {
    const handles = this.cellFx.get(key)
    if (handles === undefined) return
    for (const handle of handles) handle.stop()
    this.cellFx.delete(key)
  }

  private addCellFx(key: string, handle: SymbolFxHandle): void {
    this.fxHandles.push(handle)
    const handles = this.cellFx.get(key)
    if (handles === undefined) this.cellFx.set(key, [handle])
    else handles.push(handle)
  }

  private playFxAt(positions: readonly (readonly [number, number])[]): void {
    const token = this.fxToken
    positions.forEach(([reel, row], index) => {
      const cell = this.reels[reel]?.cells[row + 1]
      if (cell === undefined || cell.symbol === null) return
      const key = `${reel}:${row}`
      // 순환이 같은 자리를 다시 짚을 때 앞의 연출을 반드시 걷어낸다.
      this.stopCellFx(key)

      const effects = resolveSymbolFx(this.options.theme.fx, cell.symbol, this.options.reducedMotion)
      const target = {
        view: cell.view,
        sprite: cell.sprite,
        symbolSize: this.layout.symbolSize,
        index,
      }

      // 모션 축소에서는 시트를 재생하지 않는다. 반복 애니메이션도 모션이다.
      const sheetUrl = this.options.reducedMotion
        ? undefined
        : this.options.theme.sheets?.[cell.symbol]?.win
      const ready = sheetUrl === undefined ? null : this.useSheet(sheetUrl)
      const plan = planSheetFx(effects, ready !== null, this.fallbackFx())

      let procedural: SymbolFxHandle | null = null
      if (plan.procedural.length > 0) {
        procedural = playSymbolFxSet(target, plan.procedural, this.fxTextures, this.symbolFxPool)
        this.addCellFx(key, procedural)
      }

      if (plan.useSheet && ready !== null) {
        this.addCellFx(key, playSheetFx(target, ready, this.sheetSprites))
        return
      }

      if (sheetUrl === undefined) return

      // 처음 쓰는 시트는 아직 없다. 절차적 연출로 먼저 보여주고, 도착하면 갈아 끼운다.
      const sheetOnly = isSheetOnly(effects)
      void loadSheetFrames(sheetUrl).then((loaded) => {
        if (loaded === null || token !== this.fxToken || this.destroyed) return
        if (sheetOnly) procedural?.stop()
        this.useSheet(sheetUrl)
        const handle = playSheetFx(target, loaded, this.sheetSprites)
        if (token === this.fxToken) this.addCellFx(key, handle)
        else handle.stop()
      })
    })
  }

  /**
   * 시트를 쓰겠다고 알리고 준비된 것을 돌려준다.
   *
   * 붙잡는 것은 시트당 한 번뿐이다. 재생할 때마다 붙잡으면 놓는 짝을 맞추느라
   * 연출 손잡이가 텍스처 수명까지 알아야 한다. 여기서는 "이 화면이 이 시트를 쓴다"만 세고,
   * 놓는 일은 `destroy()`가 한꺼번에 한다.
   */
  private useSheet(url: string): LoadedSheet | null {
    if (this.retainedSheets.has(url)) return peekSheet(url)
    const loaded = retainSheet(url)
    if (loaded !== null) this.retainedSheets.add(url)
    return loaded
  }

  /** 시트를 못 쓸 때 돌아갈 최소 연출. 심볼이 아무 반응도 없는 상태를 막는다. */
  private fallbackFx(): ResolvedFxEffect[] {
    return BUILTIN_FX.map(resolveFxEffect)
  }

  private stopSymbolFx(): void {
    this.fxToken += 1
    for (const handle of this.fxHandles) handle.stop()
    this.fxHandles = []
    this.cellFx.clear()
    this.undim()
    for (const view of this.reels) {
      for (const cell of view.cells) {
        cell.view.scale.set(1)
        cell.view.rotation = 0
        cell.sprite.alpha = 1
        cell.sprite.y = 0
        // 시트가 숨겨 둔 채로 끝났을 수 있다. 여기서 무조건 되살린다.
        cell.sprite.visible = true
      }
    }
  }

  /**
   * 승리 심볼 둘레의 브라스 광채. 기본 경로에서는 **선을 긋지 않는다.**
   * 움직이는 것은 없다. 이 광채는 스텝이 끝날 때까지 그 자리에 그대로 머문다.
   * `paylineStyle: 'line'`일 때만 예전 폴리라인을 덧그린다(좌표 확인용).
   */
  private drawWinHighlight(win: WinLine): void {
    // ways 게임에는 페이라인이 없다(`line`은 -1). 선을 그릴 좌표 자체가 없으므로 광채만 남는다.
    const payline = this.options.math.paylines[win.line]

    if (this.options.paylineStyle === 'line' && payline !== undefined) {
      const lineColor = paylineColor(this.options.theme.palette.winLine, win.line)
      const points = paylinePoints(this.layout, payline)
      const first = points[0]
      if (first !== undefined) {
        this.winGraphics.moveTo(first.x, first.y)
        for (let i = 1; i < points.length; i += 1) {
          const point = points[i]
          if (point !== undefined) this.winGraphics.lineTo(point.x, point.y)
        }
        this.winGraphics.stroke({
          width: WIN_LINE_STROKE_PX,
          color: lineColor,
          alpha: WIN_LINE_ALPHA,
          cap: 'round',
          join: 'round',
        })
      }
    }

    this.drawWinGlow(win.positions)
  }

  /**
   * 이긴 자리마다 브라스 광채 테두리를 두른다. 굵고 흐린 선부터 겹쳐 블러 없이 번짐을 만든다.
   * A단계(전체)와 B단계(라인별)가 같은 함수를 쓴다. 두 화면의 테두리가 달라 보이면 안 된다.
   */
  private drawWinGlow(positions: readonly GridPosition[], color?: string): void {
    const brass = color ?? this.options.theme.palette.frame
    const radius = this.layout.radius * 0.5
    const rects = positionRects(this.layout, positions)
    for (const glow of WIN_GLOW_LAYERS) {
      for (const rect of rects) {
        this.winGraphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius)
      }
      this.winGraphics.stroke({ width: glow.widthPx, color: brass, alpha: glow.alpha, join: 'round' })
    }
    for (const rect of rects) {
      this.winGraphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius)
    }
    this.winGraphics.stroke({ width: WIN_HIGHLIGHT_STROKE_PX, color: brass, alpha: 0.95, join: 'round' })
  }

  clearWins(): void {
    this.winToken += 1
    this.winSkip = null
    this.winGraphics.clear()
    this.stopSymbolFx()
    this.clearTimers()
    this.scatterTween?.kill()
    this.scatterTween = null
    this.featureGraphics.clear()
    this.featureGraphics.alpha = 1
    this.stopScatterBurst?.()
    this.stopScatterBurst = null
    this.drawMode()
    this.crossfadeTween?.kill()
    this.crossfadeTween = null
    this.winGraphics.alpha = 1
    this.stopCoins?.()
    this.stopCoins = null
    this.stopConfetti?.()
    this.stopConfetti = null
  }

  /** 스킨 파티클 한 알의 텍스처. 심볼이면 그 심볼 그림, 모양이면 모양×색으로 한 번만 그린다. */
  private celebrationTexture(look: CelebrationParticleLook): Texture {
    if (look.kind.kind === 'symbol') return this.textures.get(look.kind.symbol) ?? this.coinTexture
    const key = `${look.kind.shape}|${look.color}`
    const cached = this.celebrationTextures.get(key)
    if (cached !== undefined) return cached
    const texture = createCelebrationShapeTexture(look.kind.shape, look.color, look.shade, this.ownedTextures)
    this.celebrationTextures.set(key, texture)
    return texture
  }

  /**
   * `ms`만큼 기다린다. `clearTimers()`가 걷어 가면 **곧바로** resolve한다.
   *
   * 그냥 타이머만 지우면 기다리던 약속이 영영 매달린 채 남는다. 승리 순환은 매 스텝 여기서
   * 기다리므로, 매달린 약속 하나가 그 바퀴의 클로저를 통째로 붙잡는다. 깨워서 내보내면
   * 다음 줄의 취소 검사가 순환을 정상적으로 끝낸다.
   */
  /** `ms`만큼 멈추되 STOP이 오면 바로 푼다. 50ms 간격으로 확인한다. */
  private async holdUnlessSkipped(ms: number, token: number): Promise<void> {
    let left = ms
    while (left > 0 && !this.destroyed && this.skipRequestedToken !== token) {
      const slice = Math.min(50, left)
      await this.wait(slice)
      left -= slice
    }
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

  private clearTimers(): void {
    const pending = [...this.timers]
    this.timers.clear()
    for (const [id, resolve] of pending) {
      clearTimeout(id)
      resolve()
    }
  }


  // ------------------------------------------------------------------ 코인 리스핀

  /** 서버가 정한 라운드를 재생 계획으로 푼다. 어긋나면 null — 연출은 버리고 결과(합계)만 남는다. */
  private planRespin(opts?: SpinToOptions): RespinPlan | null {
    const input = opts?.respin
    const config = this.options.math.coinRespin
    if (input === undefined || config === undefined || this.respinScene === null) return null
    try {
      const plan = buildRespinPlan(this.options.math.reels, this.options.math.rows, input, {
        speed: opts?.speed ?? this.spinSpeed,
        reducedMotion: this.options.reducedMotion,
        respins: config.respins,
      })
      return plan.mismatch ? null : plan
    } catch {
      return null
    }
  }

  /** 이번 스핀의 코인 얼굴을 릴별 «스트립 위치 → 텍스처»로 정해 둔다. 얼굴은 릴이 멈추러 들어갈 때 켠다. */
  private prepareReelFaces(stops: readonly number[], coins: readonly CoinCell[] | undefined): void {
    this.reelFaces = this.reels.map(() => new Map<number, Texture>())
    for (const view of this.reels) view.faceOn = false
    if (coins === undefined || this.options.math.coinRespin === undefined) return
    for (const coin of coins) {
      const [reel, row] = coin.pos
      const strip = this.options.math.strips[reel]
      if (strip === undefined || strip.length === 0) continue
      const index = wrapIndex((stops[reel] ?? 0) + row, strip.length)
      this.reelFaces[reel]?.set(
        index,
        this.coinFaces.get({ kind: coin.kind, tier: coin.tier, label: this.formatCoin(coin.amount) }),
      )
    }
  }

  private enableReelFaces(reel: number): void {
    const view = this.reels[reel]
    if (view === undefined || view.faceOn) return
    view.faceOn = true
    this.renderReel(reel)
  }

  private buildRespinScene(props: PropTextures): RespinScene | null {
    const config = this.options.math.coinRespin
    if (config === undefined) return null
    const wild = this.options.math.symbols.find((symbol) => symbol.wild === true)?.id
    // 도는 칸에 지나가는 심볼: 리스핀 칸 스트립에서 코인·와일드를 뺀다(코인은 결과 칸에만 선다).
    const fillers = config.respinStrips.map((strip) => strip.filter((id) => id !== config.symbol && id !== wild))
    let badge: Texture | null = null
    const multiplier = config.columnBonus.multiplier
    return new RespinScene({
      layer: this.reelsLayer,
      overlay: this.fxLayer,
      symbols: this.textures,
      fillers,
      coinSymbol: config.symbol,
      faces: this.coinFaces,
      fx: this.fxTextures,
      solid: this.confettiTexture,
      tentacleTexture: props.tentacle ?? null,
      topTexture: props['treasure-top'] ?? null,
      badge: () => {
        badge ??= createBadgeTexture(`×${multiplier}`, this.ownedTextures)
        return badge
      },
      formatCoin: this.formatCoin,
      getLayout: () => this.layout,
      reels: this.options.math.reels,
      rows: this.options.math.rows,
      ringColor: new Color(this.options.theme.palette.frame).toNumber(),
      reducedMotion: this.options.reducedMotion,
    })
  }

  /**
   * 코인 리스핀 라운드 재생. 진입 펄스 → 동굴(전환 클립) → 진입 감기 → 리스핀 → 정산.
   * 결과는 이미 서버가 정했다 — 여기서는 계획을 그대로 재생만 한다. STOP은 남은 것을 건너뛰지 않고 압축해 재생한다.
   * 끝나도 화면은 동굴에 머문다(`endRespin()`이 기본 화면으로 돌려보낸다) — 빅윈 연출이 동굴 배경 위에서 먼저 나간다.
   */
  private async runRespinPhase(plan: RespinPlan, token: number, stops: number[]): Promise<void> {
    const scene = this.respinScene
    if (scene === null) return
    const alive = (): boolean => !this.destroyed && token === this.spinToken
    const skipped = (): boolean => this.skipRequestedToken === token

    await this.respinIntro(plan, token)
    if (!alive()) return

    let grid: readonly (readonly SymbolId[])[]
    try {
      grid = stopsToGrid(this.options.math, stops)
    } catch {
      return
    }
    await this.enterCave(plan, grid)
    if (!alive()) return

    // STOP 뒤 촉수 점멸은 남은 줄 전부가 한 예산을 나눠 쓴다(줄마다 따로 붙으면 감기 많은 판이 몇 초씩 끈다).
    const totalWraps = plan.entryWraps.length + plan.steps.reduce((n, step) => n + step.wraps.length, 0)
    let wrapsDone = 0
    let skipWrapMs: number | null = null
    const wrapMsAt = (): number | null => {
      if (!skipped()) return null
      if (skipWrapMs === null) skipWrapMs = respinSkipWrapMs(totalWraps - wrapsDone)
      return skipWrapMs
    }

    // 진입 판에서 이미 다 찬 줄: 클립이 걷힌 직후 곧장 촉수가 감는다.
    for (const wrap of plan.entryWraps) {
      await this.playRespinWrap(wrap, plan, true, wrapMsAt)
      wrapsDone += 1
      if (!alive()) return
    }

    const total = plan.steps.length
    let stepMs: number | null = null
    const stepMsAt = (index: number): number | null => {
      if (!skipped()) return null
      if (stepMs === null) stepMs = respinSkipStepMs(total - index)
      return stepMs
    }
    for (const step of plan.steps) {
      if (!alive()) return
      const ms = stepMsAt(step.index)
      const durations =
        ms === null
          ? step.durations
          : compressRespinStep(ms, { newCoins: step.newCoins.length > 0, spinningCells: step.spinning.length })
      this.emitRespinStep(step, total, 'start')
      await this.playRespinStep(step, total, durations, () => stepMsAt(step.index))
      // start를 냈으면 end도 반드시 낸다. 끼어들어도 화면은 이미 이 리스핀의 끝 모습으로 확정됐다.
      this.emitRespinStep(step, total, 'end')
      if (!alive()) return
      for (const wrap of step.wraps) {
        await this.playRespinWrap(wrap, plan, false, wrapMsAt)
        wrapsDone += 1
        if (!alive()) return
      }
    }

    // 15칸을 다 채웠다: 마지막 촉수가 물러나고 «판 가득!»을 읽을 쉼을 둔 뒤 정산한다(STOP·모션 축소에서는 생략).
    if (plan.full && !skipped() && !this.options.reducedMotion) {
      await this.wait(RESPIN_FULL_HOLD_MS)
      if (!alive()) return
    }

    await this.playRespinCollect(plan, token)
    if (!alive()) return
    this.emit({ type: 'respinEnd', coinWin: plan.coinWin, topWin: plan.topWin, full: plan.full })
  }

  /** 진입 펄스: 판 위 코인이 릴 → 행 순서로 «칭». 이어서 마퀴가 한 번 흔들린다. */
  private async respinIntro(plan: RespinPlan, token: number): Promise<void> {
    const scene = this.respinScene
    if (scene === null) return
    const alive = (): boolean => !this.destroyed && token === this.spinToken
    const quick = this.skipRequestedToken === token || this.options.reducedMotion
    const gap = quick ? 0 : respinPulseGapMs(plan.entry.length)
    for (let i = 0; i < plan.entry.length; i += 1) {
      if (!alive()) return
      const coin = plan.entry[i]
      if (coin === undefined) continue
      // 압축·모션 축소에서는 코인마다 소리를 내지 않는다. 한 번이면 «시작했다»는 알림으로 충분하다.
      if (gap > 0 || i === 0) this.emit({ type: 'respinPulse', index: i, total: plan.entry.length })
      if (gap > 0) {
        scene.pulseAt(coin.pos[0], coin.pos[1])
        this.bounceCell(coin.pos[0], coin.pos[1])
        await this.wait(gap)
      }
    }
    if (!alive() || quick) return
    this.shakeFrame()
    await this.wait(RESPIN_SHAKE_MS)
  }

  private bounceCell(reel: number, row: number): void {
    const cell = this.reels[reel]?.cells[row + 1]
    if (cell === undefined) return
    const tween = gsap.fromTo(
      cell.view.scale,
      { x: 1.16, y: 1.16 },
      {
        x: 1,
        y: 1,
        duration: 0.24,
        ease: 'back.out(2.4)',
        onComplete: () => this.respinTweens.delete(tween),
      },
    )
    this.respinTweens.add(tween)
  }

  /** 마퀴(프레임)만 잠깐 떤다. 릴은 가만히 있다. */
  private shakeFrame(): void {
    const target = this.frameSprite ?? this.frameGraphics
    const baseX = this.frameSprite !== null ? (this.geometry.frameRect?.x ?? 0) : 0
    const amplitude = this.geometry.canvasWidth * RESPIN_SHAKE_AMPLITUDE
    const state = { t: 0 }
    const tween = gsap.to(state, {
      t: 1,
      duration: RESPIN_SHAKE_MS / 1000,
      ease: 'none',
      onUpdate: () => {
        target.x = baseX + Math.sin(state.t * Math.PI * 8) * amplitude * (1 - state.t)
      },
      onComplete: () => {
        target.x = baseX
        this.respinTweens.delete(tween)
      },
    })
    this.respinTweens.add(tween)
  }

  private killRespinTweens(): void {
    for (const animation of [...this.respinTweens]) animation.kill()
    this.respinTweens.clear()
    const baseX = this.frameSprite !== null ? (this.geometry.frameRect?.x ?? 0) : 0
    const target = this.frameSprite ?? this.frameGraphics
    target.x = baseX
    for (const view of this.reels) {
      for (const cell of view.cells) cell.view.scale.set(1)
    }
  }

  /** 동굴로 들어간다: 전환 클립이 덮은 순간 무대를 세우고, 클립이 걷히면 resolve한다. */
  private enterCave(plan: RespinPlan, grid: readonly (readonly SymbolId[])[]): Promise<void> {
    return this.runCaveTransition('freeSpins', () => {
      const scene = this.respinScene
      if (scene === null) return
      this.setReelsVisible(false)
      scene.show(grid, plan.entry)
      this.caveActive = true
      this.emit({
        type: 'respinStart',
        respins: plan.respins,
        coinTotal: plan.entryTotalBefore,
        empty: plan.entryEmpty,
        treasures: plan.entryTreasures,
      })
    })
  }

  /**
   * 허브 배너 없이 도는 모드 전환. 화면이 갈리는 순간 `onSwap`이 한 번 불리고, 전환이 다 끝나면 resolve한다.
   * 기존 전환(커튼·클립·`modeTransition` 이벤트)을 그대로 쓴다 — 허브 BGM 전환과 입력 잠금이 같은 길로 따라온다.
   */
  private runCaveTransition(to: ModeTarget, onSwap: () => void): Promise<void> {
    // 끝나지 않은 전환이 있으면 먼저 닫는다. 그 전환의 대기자가 우리 대기자로 오인되지 않게 한다.
    this.finishModeTransition()
    return new Promise<void>((resolve) => {
      this.transitionBannerMs = this.options.reducedMotion ? null : RESPIN_COVERED_HOLD_MS
      this.pendingSwapHook = onSwap
      this.transitionDone = resolve
      this.playModeTransition(to)
    })
  }

  private emitRespinStep(step: RespinPlanStep, total: number, phase: 'start' | 'land' | 'pin' | 'end'): void {
    this.emit({
      type: 'respinStep',
      index: step.index,
      total,
      phase,
      last: step.last,
      left: step.left,
      empty: step.empty,
      newCoins: step.newCoins,
      // 감기 반영 전 값이다. 감기는 `columnWrap`이 따로 더한다.
      coinTotal: step.coinTotalLanded,
      treasures: step.treasures,
    })
  }

  /**
   * 재생 토막 하나를 약속으로 만든다. 끝나는 길은 정상 종료와 끼어들기 둘뿐이고, 둘 다 같은 문(`finish`)을 지나
   * 화면을 그 토막의 끝 모습으로 확정한다. STOP이 이미 눌려 있으면 시작부터 압축한다.
   */
  private runRespinHandle(make: (done: () => void) => RespinHandle, compressMs: () => number | null): Promise<void> {
    return new Promise<void>((resolve) => {
      let handle: RespinHandle | null = null
      let settled = false
      const finish = (): void => {
        if (settled) return
        settled = true
        this.activeRespin = null
        handle?.settle()
        handle?.release()
        resolve()
      }
      this.activeRespin = {
        finish,
        compress: () => {
          const ms = compressMs()
          if (ms !== null) handle?.compress(ms)
        },
      }
      handle = make(finish)
      if (settled) {
        handle.settle()
        handle.release()
        return
      }
      const ms = compressMs()
      if (ms !== null) handle.compress(ms)
    })
  }

  private playRespinStep(
    step: RespinPlanStep,
    total: number,
    durations: RespinPlanStep['durations'],
    compressMs: () => number | null,
  ): Promise<void> {
    const scene = this.respinScene
    if (scene === null) return Promise.resolve()
    return this.runRespinHandle(
      (done) =>
        scene.playStep(step, durations, {
          onLand: () => this.emitRespinStep(step, total, 'land'),
          onPin: () => this.emitRespinStep(step, total, 'pin'),
          onComplete: done,
        }),
      compressMs,
    )
  }

  private async playRespinWrap(
    wrap: RespinWrapPlan,
    plan: RespinPlan,
    entry: boolean,
    skipWrapMs: () => number | null,
  ): Promise<void> {
    const scene = this.respinScene
    if (scene === null) return
    const before = wrap.cells.map((cell) => cell.before)
    const after = wrap.cells.map((cell) => cell.after)
    const skipMs = skipWrapMs()
    // 압축·모션 축소에서는 촉수 그림 없이 줄이 한 번 점멸한다(rise 0이 점멸 모드의 표식이다).
    const flash = skipMs !== null || this.options.reducedMotion
    const base = respinWrapDurations(plan.speedRow)
    const countMs = skipMs ?? base.countMs
    const durations = flash ? { riseMs: 0, coilMs: 0, countMs, totalMs: countMs } : base
    this.emit({ type: 'columnWrap', reel: wrap.reel, phase: 'start', entry, before, after })
    await this.runRespinHandle(
      (done) => scene.playWrap(wrap, durations, { onRise: () => undefined, onComplete: done }),
      skipWrapMs,
    )
    this.emit({ type: 'columnWrap', reel: wrap.reel, phase: 'end', entry, before, after })
  }

  private async playRespinCollect(plan: RespinPlan, token: number): Promise<void> {
    const scene = this.respinScene
    if (scene === null) return
    const total = plan.collect.length
    const skipped = (): boolean => this.skipRequestedToken === token
    const durations = respinCollectDurations(plan.speedRow)
    await this.runRespinHandle(
      (done) =>
        scene.playCollect(plan.collect, plan.full, durations, {
          onCoin: (index, item) => this.emit({ type: 'respinCollect', index, total, cell: item.cell, running: item.running }),
          onTopStart: () => this.emit({ type: 'respinTop', amount: plan.topWin, phase: 'start' }),
          onTopEnd: () => this.emit({ type: 'respinTop', amount: plan.topWin, phase: 'end' }),
          onComplete: done,
        }),
      () => (skipped() ? compressRespin(1).collectMs : null),
    )
  }

  /**
   * 동굴에서 기본 화면으로 돌아온다(복귀 전환 클립). 빅윈 연출이 끝난 뒤 허브가 부른다.
   * 동굴에 있지 않으면 곧장 resolve한다. 두 번 불러도 같은 약속을 돌려준다.
   */
  endRespin(): Promise<void> {
    if (!this.caveActive || this.destroyed) return Promise.resolve()
    if (this.endRespinPromise !== null) return this.endRespinPromise
    const done = this.runCaveTransition('base', () => this.leaveCave(true)).finally(() => {
      this.endRespinPromise = null
    })
    this.endRespinPromise = done
    return done
  }

  /**
   * 무대를 걷고 릴을 되살린다. 화면이 갈리는 순간(전환이 덮은 사이)이나 끼어들기에서 부른다.
   * `hold`면 방금 본 종료 판을 다음 스핀까지 그대로 세워 둔다 — 트리거 판으로 되돌아가면 13칸이 사라지고
   * 감긴 숫자도 반으로 보여 헷갈린다. 촉수 끝·트윈만 거두고, 다음 `spinTo`가 `releaseHeldBoard`로 릴을 되살린다.
   */
  private leaveCave(hold = false): void {
    this.caveActive = false
    if (hold && this.respinScene !== null) {
      this.respinScene.freeze()
      this.boardHeld = true
      return
    }
    this.releaseHeldBoard()
  }

  /** 세워 둔 종료 판을 걷고 릴을 되살린다. 세워 둔 것이 없으면 릴만 보이게 한다. */
  private releaseHeldBoard(): void {
    this.boardHeld = false
    this.respinScene?.hide()
    this.setReelsVisible(true)
  }

  /** 전환 없이 곧장 기본 화면으로 돌아온다. 새 스핀이나 destroy가 동굴 위로 끼어들 때 쓴다. */
  private abortRespin(): void {
    this.activeRespin?.finish()
    this.killRespinTweens()
    if (!this.caveActive) return
    this.finishModeTransition()
    this.leaveCave()
    // 동굴 배경(프리스핀 배경 자리)을 내린다. 기본 모드로 되돌리는 것이라 전환 이벤트는 내지 않는다.
    this.freeSpinsVisible = false
    this.freeSpinsSprite.visible = false
    this.drawMode()
    this.endRespinPromise = null
  }

  // ------------------------------------------------------------------ 얼림 / 모양 판

  private buildFrostScene(): FrostScene | null {
    const config = this.baseMath.frostRespin
    if (config === undefined) return null
    const fillers = config.respinStrips.map((strip) => [...new Set(strip)])
    return new FrostScene({
      layer: this.frostLayer,
      topLayer: this.frostTop,
      cell: (reel, row) => {
        const cell = this.reels[reel]?.cells[row + 1]
        return cell === undefined ? null : { view: cell.view, sprite: cell.sprite }
      },
      setSymbol: (reel, row, symbol) => {
        const cell = this.reels[reel]?.cells[row + 1]
        if (cell !== undefined) this.setCellSymbol(cell, symbol)
      },
      getLayout: () => this.layout,
      getCanvas: () => ({ width: this.geometry.canvasWidth, height: this.geometry.canvasHeight }),
      fillers,
      particles: this.particlePool,
      registry: this.ownedTextures,
      reducedMotion: this.options.reducedMotion,
    })
  }

  /** 프리스핀 팩 math 사본(스트립만 `freeStrips`). */
  private freeMath(): GameMath {
    const config = this.baseMath.frostRespin ?? this.baseMath.turnBox
    if (config === undefined) return this.baseMath
    this.freeMathCache ??= { ...this.baseMath, strips: config.freeStrips }
    return this.freeMathCache
  }

  /**
   * 얼림 팩의 프리스핀 판은 정지 위치가 `freeStrips` 기준이다. 스핀을 시작할 때 릴이 읽는 스트립을 그쪽으로 갈아 끼운다.
   * 바꾸는 순간 서 있던 판은 이미 지나간 결과라 곧 굴러 나간다. 얼림 팩이 아니거나 `freeSpin`이 없으면 아무 일도 없다.
   */
  private selectStrips(freeSpin: boolean | undefined): void {
    if (freeSpin === undefined || (this.baseMath.frostRespin === undefined && this.baseMath.turnBox === undefined)) return
    const next = freeSpin ? this.freeMath() : this.baseMath
    if (this.options.math === next) return
    this.options = { ...this.options, math: next }
  }

  /** 가운데부터 서는 판의 기대감 묶음. 구슬이 들 수 있는 릴에만 걸고 결과는 바꾸지 않는다. */
  private shapeAnticipation(order: readonly (readonly number[])[], stops: readonly number[]): number[] {
    const { math } = this.options
    const scatter = math.scatter?.symbol
    if (scatter === undefined) return []
    const trigger = math.frostRespin?.freeSpins.trigger ?? featureTriggerCount(math)
    const counts = shapeScatterCounts(math, stops, scatter)
    return anticipatedGroups(order, counts, trigger, (reel) => math.strips[reel]?.includes(scatter) ?? false)
  }

  /** 판 밖 칸을 현재 릴 위치의 스트립 심볼로 채운 사본. */
  private fillVoid(grid: readonly (readonly SymbolId[])[]): SymbolId[][] {
    return replaceVoidCells(grid, (reel, row) => {
      const strip = this.options.math.strips[reel]
      const view = this.reels[reel]
      if (strip === undefined || strip.length === 0 || view === undefined) return grid[0]?.[reel] ?? ''
      return strip[wrapIndex(Math.round(view.position) + row, strip.length)] ?? ''
    })
  }

  private frostSpeed(): FrostSpeed {
    return this.options.reducedMotion ? 'reduced' : this.spinSpeed
  }

  /** 진행 중인 얼림을 끊고 덮개·밝기를 걷는다. 새 스핀·해제가 부른다. */
  private abortFrost(): void {
    if (this.frostScene === null) return
    this.frostRun += 1
    this.frostActive = false
    this.frostScene.clear()
    this.winGraphics.clear()
  }

  skipFrost(): void {
    // 두 번째 탭은 무시한다(이미 압축 중이다).
    if (!this.frostActive || this.frostSkipped) return
    this.frostSkipped = true
    this.frostScene?.compress()
    // 기다리는 중인 연출 타이머도 끝낸다(압축 재생이 곧장 이어진다).
    this.clearTimers()
  }

  /**
   * 얼림을 재생한다: 대상이 «빛남 → 정적 → 얼음» → 얼지 않은 칸만 칸 단위로 다시 돌고 새로 언 칸이 «쩡» → 곱셈식 → 녹음.
   * 서버가 정한 기록을 그리기만 한다. 끝나면 화면은 서버 `finalGrid`와 같다. 중간에 새 스핀이 끼면 곧장 끊긴다.
   */
  async playFrost(input: FrostPlayInput): Promise<void> {
    const scene = this.frostScene
    if (scene === null || this.destroyed) return
    this.clearWins()
    scene.clear()
    const run = (this.frostRun += 1)
    this.frostSkipped = false
    this.frostActive = true
    const alive = (): boolean => !this.destroyed && run === this.frostRun
    let plan: FrostPlan = buildFrostPlan(input, this.frostSpeed())
    const cells: GridPosition[] = []
    plan.grid.forEach((line, row) => {
      line.forEach((symbol, reel) => {
        if (symbol !== VOID_SYMBOL) cells.push([reel, row])
      })
    })
    const pause = async (ms: number): Promise<void> => {
      if (this.frostSkipped || ms <= 0) return
      await this.wait(ms)
    }
    const startNext = input.thresholds.find((t) => t > plan.startFrozen.length) ?? null

    try {
      // ---- 대상 «빛남 → 정적 → 얼음» ----
      const startEvent = {
        type: 'frostStart',
        target: plan.target,
        tier: plan.tier,
        count: plan.startFrozen.length,
        nextThreshold: startNext,
        positions: plan.startFrozen,
      } as const
      this.emit({ ...startEvent, phase: 'start' })
      this.applyGridOverride(plan.grid)
      if (!this.frostSkipped && !this.options.reducedMotion) {
        this.drawWinGlow(plan.startFrozen, '#bfefff')
        await scene.glow(plan.startFrozen, plan.introGlowMs)
        if (!alive()) return
        this.winGraphics.clear()
        await pause(plan.introHoldMs)
        if (!alive()) return
      } else if (this.options.reducedMotion) {
        // 모션 축소: 움직임 없이 대상 칸만 보여 주고 잠깐 머문다.
        await pause(plan.introHoldMs + plan.introGlowMs)
        if (!alive()) return
      }
      const frozen = new Set<string>(plan.startFrozen.map(([reel, row]) => `${reel}:${row}`))
      scene.dimExcept(cells, frozen)
      // 숫자는 덮개가 앉는 순간부터 오른다(끝 이벤트를 얼기 전에 낸다).
      this.emit({ ...startEvent, phase: 'end' })
      await scene.freeze(plan.startFrozen, this.frostSkipped ? 0 : plan.introFreezeMs, 18)
      if (!alive()) return

      // ---- 다시 돌리기 ----
      // 겹치기: 마지막이 아닌 단계는 «쩡»이 다 끝나기 전(계획의 advanceMs)에 다음 단계 회전을 시작한다.
      // 다음 단계가 도는 칸은 방금 언 칸과 겹치지 않는다. 끝 연출 전에는 남은 «쩡»을 전부 기다린다.
      const freezing: Promise<void>[] = []
      for (let index = 0; index < plan.steps.length; index += 1) {
        if (this.frostSkipped) plan = compressFrost(plan, index)
        const step = plan.steps[index]
        if (step === undefined) continue
        const duration = step.durationMs
        const last = index === plan.steps.length - 1
        const base = {
          index,
          total: plan.steps.length,
          newlyFrozen: step.newlyFrozen,
          nextThreshold: step.nextThreshold,
        }
        this.emit({ type: 'frostStep', phase: 'start', ...base, count: step.frozenBefore, crossed: [] })
        // 칸 회전. STOP이면 회전 없이 착지만 보인다.
        const rolls = step.spinning.map(([reel, row], i) => ({ reel, row, symbol: step.symbols[i] ?? '' }))
        await scene.roll(rolls, this.frostSkipped ? 0 : step.rollMs)
        if (!alive()) return
        this.applyGridOverride(step.gridAfter)
        for (const [reel, row] of step.newlyFrozen) frozen.add(`${reel}:${row}`)
        this.emit({ type: 'frostStep', phase: 'land', ...base, count: step.frozenAfter, crossed: step.crossed })
        // 새로 언 칸 «쩡». 눌러 둔 밝기는 얼린 칸만 풀린다.
        scene.dimExcept(cells, frozen)
        const popping = scene.freeze(step.newlyFrozen, this.frostSkipped ? 0 : step.freezeMs, step.staggerMs)
        if (this.frostSkipped || last) await popping
        else {
          freezing.push(popping)
          await Promise.race([popping, pause(step.advanceMs - step.rollMs)])
        }
        if (!alive()) return
        // STOP 뒤에는 압축된 단계 길이만큼 착지를 보여 준다(칸 회전은 없다). 평소에는 마지막 단계만 짧게 숨 고른다.
        await (this.frostSkipped ? this.wait(duration) : pause(this.options.reducedMotion ? duration : step.holdMs))
        if (!alive()) return
        this.emit({ type: 'frostStep', phase: 'end', ...base, count: step.frozenAfter, crossed: step.crossed })
      }
      await Promise.all(freezing)
      if (!alive()) return

      // ---- 끝: 곱셈식 · 오로라 · 궁전 완성 · 녹음 ----
      const end = plan.end
      const endEvent = {
        type: 'frostEnd',
        count: end.count,
        bonusMultiple: end.bonusMultiple,
        auroraMultiplier: end.auroraMultiplier,
        auroraBefore: end.auroraBefore,
        auroraAfter: end.auroraAfter,
        auroraUp: end.auroraUp,
        bonus: end.bonus,
        palace: end.palace,
        quiet: end.quiet,
      } as const
      this.emit({ ...endEvent, phase: 'start' })
      const flourish = end.auroraUp && !this.frostSkipped ? scene.aurora(end.auroraMs) : Promise.resolve()
      await (this.frostSkipped ? this.wait(Math.min(end.durationMs, 400)) : pause(end.durationMs))
      if (!alive()) return
      if (end.palace && !this.frostSkipped) await scene.palace(end.palaceMs)
      await flourish
      if (!alive()) return
      await scene.melt(this.frostSkipped ? 0 : end.meltMs)
      if (!alive()) return
      // 화면을 서버 판으로 확정한다. 계획이 접은 판과 어긋나도 서버 값이 이긴다.
      this.applyGridOverride(plan.consistent ? (plan.steps.at(-1)?.gridAfter ?? plan.grid) : plan.finalGrid)
      this.emit({ ...endEvent, phase: 'end' })
    } finally {
      if (run === this.frostRun) {
        this.frostActive = false
        scene.clear()
        this.winGraphics.clear()
      }
    }
  }

  // ------------------------------------------------------------- 진행 상태

  setMode(mode: RendererMode): void {
    // 남은 횟수만 바뀐 경우에는 전환하지 않는다. 매 스핀 화면이 번쩍이면 피곤하다.
    const target = modeTransitionTarget(this.mode, mode)
    if (target !== null) {
      // 배경이 통째로 바뀌는 전환이다. 돌고 있던 승리 순환을 여기서 끊는다.
      // 끊지 않으면 전환이 끝난 화면 위에 지난 스핀의 하이라이트와 fx가 계속 되살아난다.
      // mode를 갈아 끼우기 **전에** 부른다 — clearWins가 다시 그리는 테두리는 아직 화면에
      // 있는 그대로여야 하고, 프리스핀에서 나올 때는 그 테두리가 흐려지며 사라져야 한다.
      this.clearWins()
    }
    this.mode = mode
    if (isFreeSpinsActive(mode)) this.ensureFreeSpinsBackground()

    if (target === null) {
      if (mode.immediate === true) {
        // 복원 경로(새로고침·재진입으로 이어지는 프리스핀): 커튼·클립 없이 배경까지 곧장 맞춘다.
        // 테두리만 그리면 프리스핀 전용 배경이 기본 배경으로 남았다(검수 R3·AC-07).
        this.finishModeTransition()
        this.applyModeSwap(isFreeSpinsActive(mode) ? 'freeSpins' : 'base')
        return
      }
      this.applyReelsHidden()
      this.drawMode()
      return
    }
    // 테두리/배경 교체는 커튼이 화면을 완전히 덮은 순간(applyModeSwap)에 한 번에 일어난다 —
    // 여기서 미리 그리거나 알파를 낮춰 둘 필요가 없다.
    this.playModeTransition(target)
  }

  /**
   * 프리스핀 진입/이탈 전환 — 화면 전체를 완전히 가리는 커튼 3단계.
   * (a) 덮기: 커튼이 알파 0→1로 캔버스 전체를 완전히 가린다.
   * (b) 배너: 완전히 가려진 채로 배경/테두리를 갈아 끼우고(applyModeSwap) 그 상태를 붙든다 —
   *     허브가 이 구간 위에 전체화면 배너(FREE SPINS!/COMPLETE)를 얹는다.
   * (c) 걷기: 커튼이 알파 1→0으로 걷히며 새 모드가 드러난다.
   * 되돌아올 때도 같은 3단계를 그대로 반복한다(양방향 동일).
   */
  private playModeTransition(to: ModeTarget): void {
    // 진행 중인 전환이 있으면 그 끝을 먼저 알린다. start 하나에 end 하나를 보장한다.
    this.finishModeTransition()
    // **클립 판단이 계획보다 먼저다.** 애니메이션 WebP는 탐색도 배속도 없어 클립을 전환에
    // 맞출 수 없다 — 반대로 덮기 구간을 클립이 완전히 불투명해질 때까지 늘려야 교체가 가려진다.
    const clip = this.planTransitionClipFor(to)
    const plan = buildModeTransition(to, {
      hasFreeSpinsBackground: this.options.theme.backgroundFreeSpins !== undefined,
      reducedMotion: this.options.reducedMotion,
      speed: this.spinSpeed,
      ...(this.transitionBannerMs === null ? {} : { bannerMs: this.transitionBannerMs }),
      ...(clip === null ? {} : { clipOpaqueMs: clip.opaqueMs }),
      ...(clip?.durationMs === undefined ? {} : { clipDurationMs: clip.durationMs }),
    })
    this.modeTransitionTo = to
    this.emit({ type: 'modeTransition', to, phase: 'start' })

    this.curtain.visible = true
    this.curtain.alpha = 0

    // 요소는 생성자에서 이미 받아 두었다 — 여기서는 이번 전환에 쓸 것을 골라 둘 뿐이다.
    this.prepareTransitionClip(clip, to)

    /**
     * 커튼과 클립의 불투명도를 **순수 함수가 정한다.**
     *
     * 둘은 같은 곡선을 쓰지 않는다 — 커튼은 클립이 화면을 가리면 물러나야 하고(안 그러면
     * 클립이 걷혀도 뒤에서 검정이 드러난다), 클립은 마지막 걷기 구간에서만 사라져야 한다.
     * 타이밍을 여기서 손으로 엮지 않고 `transition.ts`의 계산 한 곳에 모아 둔다.
     */
    const progress = { tMs: 0 }
    // 정지 그림은 0→1로 나타나고(교체 순간에 1), 전체 길이 동안 코드로 살짝 커지며 가장자리 빛이 숨쉰다.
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
      // 클립은 전환이 시작되는 순간부터 돈다. 그래야 `opaqueMs`에 화면을 완전히 덮는다.
      .call(() => this.startTransitionClip(), undefined, 0)
      // 시간 하나만 흘리고 불투명도는 계산이 정한다. 이징도 그쪽에 들어 있다.
      .to(progress, { tMs: plan.totalMs, duration: plan.totalMs / 1000, ease: 'none', onUpdate: applyAlpha }, 0)
      .call(
        () => {
          this.applyModeSwap(to)
        },
        undefined,
        plan.swapAtMs / 1000,
      )

    this.modeTransition = timeline
  }

  /**
   * 이번 전환에 클립을 쓸지, 쓴다면 언제 화면을 덮는지.
   *
   * **계획(길이)보다 먼저 불린다** — 덮기 구간을 클립의 불투명 시점으로 늘려야 하기 때문이다.
   * 테마에 클립이 없거나, 모션 축소이거나, 차폐 구간이 너무 짧으면(터보) null이고
   * 지금까지의 단색 커튼으로 남는다.
   */
  private planTransitionClipFor(to: ModeTarget): TransitionClipPlan | null {
    const inputs = {
      clip: transitionClipFor(this.options.theme, to),
      reducedMotion: this.options.reducedMotion,
      speed: this.spinSpeed,
      defaultOpaqueMs: MODE_COVER_IN_MS,
      bannerMs: this.transitionBannerMs ?? MODE_BANNER_MS * (MODE_TRANSITION_SPEED_SCALE[this.spinSpeed] ?? 1),
    }
    const plan = planTransitionClip(inputs)
    if (plan !== null) return plan

    // 조용한 폴백이 원인 진단을 가리지 않게, 개발 모드에서만 이유와 입력을 함께 남긴다.
    // 예상된 상태(클립 없음·터보·모션 축소)라 방향+사유 조합당 한 번만 남긴다.
    const reason = transitionClipSkipReason(inputs)
    this.clipLog.once(`skip:${to}:${reason ?? 'unknown'}`, '클립을 접었다 — 단색 커튼으로 진행한다', {
      reason,
      to,
      url: inputs.clip?.src,
      reducedMotion: inputs.reducedMotion,
      speed: this.spinSpeed,
      bannerMs: inputs.bannerMs,
      minCoveredMs: MODE_CLIP_MIN_COVERED_MS,
      hasTransitions: this.options.theme.transitions !== undefined,
    })
    return null
  }

  /** 이번 전환에 쓸 클립을 골라 둔다. 미리 받아 둔 것이 없으면 단색 커튼으로 남는다. */
  private prepareTransitionClip(plan: TransitionClipPlan | null, to: ModeTarget): void {
    if (plan === null) return
    const handle = this.transitionClips.get(to)
    if (handle === undefined) {
      this.clipLog.once(`nowarm:${to}`, '미리 받아 둔 클립이 없다', { to, url: plan.url })
      return
    }
    this.transitionClip = handle
    this.clipShowing = false
    this.clipLog.once(`prepare:${to}`, '클립 준비', { to, opaqueMs: plan.opaqueMs, state: handle.describe() })
  }

  /**
   * 클립을 튼다 — **전환이 시작되는 순간(0ms)에** 불린다.
   *
   * 클립 자체가 «화면을 덮는» 연출이라 처음부터 돌아야 `opaqueMs`에 완전히 가려진다.
   * 덮인 뒤에 시작하면 도입부(아직 투명한 대목)가 교체 순간에 나와 순서가 거꾸로 읽힌다.
   *
   * 아직 디코드가 끝나지 않았으면 **그 자리에서 포기하지 않고** 준비되는 즉시 시작한다.
   * 다만 그때 커튼이 이미 걷히기 시작했다면 새 모드 위에 겹치므로 그냥 접는다.
   */
  private startTransitionClip(): void {
    const clip = this.transitionClip
    if (clip === null) return

    const show = (): void => {
      // 클립은 스스로 덮는 그림이다. 커튼과 달리 처음부터 불투명하게 얹는다.
      // 정지 그림은 예외 — 0에서 나타나야 한다(첫 프레임이 1로 번쩍이지 않게).
      clip.setAlpha(this.transitionStill ? 0 : 1)
      clip.play()
      this.clipShowing = true
    }

    if (clip.isReady()) {
      show()
      this.clipLog.once('play', '클립 재생 시작', clip.describe())
      return
    }

    this.clipLog.once('late', '시작 시점에 첫 프레임이 없다 — 준비되는 대로 띄운다', clip.describe())
    this.cancelTransitionClipWait = clip.whenReady(() => {
      this.cancelTransitionClipWait = null
      if (this.transitionClip !== clip) return
      // 커튼이 걷히기 시작한 뒤라면 이제 와서 띄우면 새 모드 위에 겹친다.
      if (this.modeTransitionTo === null) return
      show()
    })
  }

  /**
   * 이번 전환에서 클립을 걷는다. 요소는 **살려 둔다** — 다음 전환에서 다시 쓴다.
   * 완전한 반납은 `destroy()`가 한다.
   */
  private releaseTransitionClip(): void {
    this.cancelTransitionClipWait?.()
    this.cancelTransitionClipWait = null
    const clip = this.transitionClip
    if (clip === null) return
    this.transitionClip = null
    this.clipShowing = false
    clip.reset()
  }

  /** 방향별로 받아 둔 클립을 전부 반납한다. 요소와 Blob까지 놓는다. */
  private disposeTransitionClips(): void {
    this.releaseTransitionClip()
    for (const handle of this.transitionClips.values()) handle.dispose()
    this.transitionClips.clear()
  }

  /** 커튼이 화면을 완전히 덮은 순간 배경/테두리를 갈아 끼운다. 교체 자체는 가려져 보이지 않는다. */
  private applyModeSwap(to: ModeTarget): void {
    this.freeSpinsVisible = to === 'freeSpins'
    this.freeSpinsSprite.visible = this.freeSpinsVisible
    this.modeGraphics.alpha = 1
    this.applyReelsHidden()
    this.drawMode()
    // 정원: 프리스핀이 끝나 기본 화면으로 돌아오는 순간(커튼이 덮은 동안) 판을 4×4로 되돌린다.
    if (to === 'base' && this.gardenView !== null) this.resetGardenView()
    if (to === 'base') this.releaseFreeSpinsBackground()
    else this.ensureFreeSpinsBackground()
    // 카드 판: 모드가 갈리는 순간(커튼·전환 그림이 덮은 동안) 판을 전부 뒷면으로 — 판 사이에 남는 카드는 없다.
    if (this.dealScene !== null && !this.dealScene.playing) this.dealScene.setBoard(null)
    // 화면이 갈리는 순간에 한 번만 불리는 콜백(코인 리스핀의 동굴 입장·퇴장). 멱등 호출에서 두 번 돌지 않는다.
    const hook = this.pendingSwapHook
    this.pendingSwapHook = null
    hook?.()
  }

  /**
   * 전환을 마무리한다. 정상 종료든 중간에 끊긴 것이든 여기 한 곳을 지난다.
   *
   * gsap는 `kill()` 때 `onComplete`를 부르지 않는다. 그대로 두면 `end`가 영영 안 나가고
   * 허브의 프리스핀 진입 대기가 풀리지 않는다. 그래서 끊을 때도 이 절차를 직접 탄다 — 중간에
   * 끊겨 `applyModeSwap`(걷기 전 `.call`)이 아직 안 불렸을 수도 있으니 여기서도 한 번 더
   * 불러 최종 상태를 보장한다(멱등).
   */
  private finishModeTransition(): void {
    const to = this.modeTransitionTo
    this.modeTransition?.kill()
    this.modeTransition = null
    if (to === null) {
      // 전환이 없었더라도 화면에 남아 있는 클립은 반드시 걷는다(멱등).
      this.releaseTransitionClip()
      return
    }
    this.modeTransitionTo = null

    this.applyModeSwap(to)
    this.releaseTransitionClip()
    this.curtain.visible = false
    this.curtain.alpha = 0
    this.emit({ type: 'modeTransition', to, phase: 'end' })
    this.transitionBannerMs = null
    const done = this.transitionDone
    this.transitionDone = null
    done?.()
  }

  /**
   * 프리스핀 표시. 릴 창 테두리에 금빛을 두른다.
   * 스캐터 링과 같은 Graphics를 쓰므로 링을 다시 그릴 때도 함께 불린다.
   *
   * 남은 횟수/배수 명판은 더 이상 릴 위에 그리지 않는다 — 심볼과 겹쳐 가독성을 해쳤다.
   * 그 정보는 허브가 릴 밖(컨트롤 위 스트립)에서 store의 freeSpins 상태로 직접 보여준다.
   */
  private drawMode(): void {
    // 자기 층을 먼저 비운다. 이걸 빼면 스핀마다 테두리가 겹겹이 쌓인다.
    this.modeGraphics.clear()
    const freeSpins = this.mode.freeSpins
    if (freeSpins === null || freeSpins === undefined) return

    const { reelArea, radius } = this.layout
    this.modeGraphics
      .roundRect(reelArea.x, reelArea.y, reelArea.width, reelArea.height, radius * 0.5)
      .stroke({
        width: FREE_SPINS_EDGE_STROKE_PX,
        color: this.options.theme.palette.frame,
        alpha: FREE_SPINS_EDGE_ALPHA,
      })
  }

  // ------------------------------------------------------------------ 유휴

  /**
   * 이후 모든 스핀의 속도 프로파일을 바꾼다. 돌고 있는 스핀은 건드리지 않는다.
   * 승리 연출 A단계 홀드도 이 값을 따른다. 모션 축소가 켜져 있으면 그 상한이 언제나 이긴다.
   */
  setSpinSpeed(speed: SpinSpeed): void {
    this.spinSpeed = speed
  }

  setSpinningIdle(on: boolean): void {
    for (const tween of this.idleTweens) tween.kill()
    this.idleTweens = []

    // 카드 판은 깔린 카드가 흔들리면 안 된다(유휴 모션 없음).
    if (!on || this.options.reducedMotion || this.destroyed || this.dealScene !== null) {
      for (let reel = 0; reel < this.reels.length; reel += 1) {
        const view = this.reels[reel]
        if (view === undefined) continue
        view.idleOffset = 0
        this.renderReel(reel)
      }
      return
    }

    for (let reel = 0; reel < this.reels.length; reel += 1) {
      const view = this.reels[reel]
      if (view === undefined) continue
      this.idleTweens.push(
        gsap.to(view, {
          idleOffset: IDLE_AMPLITUDE_SYMBOLS,
          duration: IDLE_CYCLE_MS / 2000,
          delay: (reel * IDLE_CYCLE_MS) / (4000 * Math.max(1, this.reels.length)),
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          onUpdate: () => this.renderReel(reel),
        }),
      )
    }
  }

  // ------------------------------------------------------------------ 은은한 연출

  private stopAmbient(): void {
    for (const effect of this.ambient) effect.stop()
    this.ambient = []
    this.sparkleLayer.removeChildren()
  }

  /**
   * 배경 반짝임을 다시 건다.
   * 배치가 캔버스 크기에 묶여 있어 레이아웃이 바뀔 때마다 새로 시작한다.
   * 모션 축소에서는 텍스처조차 만들지 않으므로 아무것도 하지 않는다.
   */
  private startAmbient(): void {
    this.stopAmbient()
    if (this.destroyed || this.options.reducedMotion) return

    const { canvasWidth, canvasHeight, frameRect } = this.geometry
    if (canvasWidth <= 0 || canvasHeight <= 0) return
    this.stageProps?.layout({ canvas: { width: canvasWidth, height: canvasHeight }, frame: frameRect, window: this.geometry.window })

    if (this.sparkleTexture !== null) {
      const area = { x: 0, y: 0, width: canvasWidth, height: canvasHeight }
      // 릴 창 위에서는 반짝이지 않는다. 심볼을 읽는 데 방해가 된다.
      const window = this.geometry.window
      this.ambient.push(
        startSparkles(this.sparkleLayer, this.sparkleTexture, area, {
          ...(window === null ? {} : { exclude: window }),
        }),
      )
    }
  }

  // -------------------------------------------------------------- 리사이즈

  private observeResize(): void {
    if (typeof ResizeObserver !== 'function') return
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.options.container)
  }

  resize(): void {
    if (this.destroyed) return
    const next = this.measureGeometry()
    if (next.canvasWidth === this.geometry.canvasWidth && next.canvasHeight === this.geometry.canvasHeight) {
      return
    }
    this.geometry = next
    // `app.renderer.resize()`(applyLayout 안에서 호출)는 캔버스의 width/height 속성을 바꾼다 —
    // 브라우저는 이 순간 드로잉 버퍼를 곧장 비운다. Pixi의 자체 티커가 다음 rAF에 다시 그릴
    // 때까지 기다리면 그 사이에 브라우저가 "방금 비워진" 캔버스를 한 프레임 그대로 페인트할 수
    // 있다 — 릴 전체가 새까맣게 한 프레임 번쩍이는 원인이었다(실측: ResizeObserver가 WinStrip
    // 레이아웃 변화로 1px 단위 지터를 감지할 때마다 재현됐다). 그래서 applyLayout이 리사이즈와
    // 재렌더를 같은 동기 호출 안에서 묶는다.
    this.applyLayout()
  }

  // ------------------------------------------------------------------ 일시정지

  /** 판 위 제목 그림을 잠깐 숨기거나 되살린다(무대 룰렛 정보 줄이 덮는 동안). 배치는 그대로다. */
  setTitleLogoHidden(hidden: boolean): void {
    if (this.destroyed || this.titleLogoHidden === hidden) return
    this.titleLogoHidden = hidden
    this.placeTitleLogo()
  }

  /**
   * 티커를 세우면 Pixi가 더 이상 그리지 않는다(GSAP 값은 계속 흐르지만 화면에 안 나간다). 다시 켜면
   * 한 번 곧장 그려 멈춘 사이 바뀐 상태를 화면에 올린다.
   */
  setPaused(paused: boolean): void {
    if (this.destroyed) return
    if (paused) {
      this.app.ticker.stop()
      return
    }
    this.app.ticker.start()
    this.app.render()
  }

  // ------------------------------------------------------------------ 해제

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    // 대기 중인 쪽이 영영 매달리지 않도록 전환의 끝을 먼저 알린다.
    this.finishModeTransition()
    // 미리 받아 둔 클립까지 여기서 전부 반납한다 — 텍스처(540x960x4 ≈ 2MB)와 디코더.
    this.disposeTransitionClips()
    this.clearWins()
    this.killSpinTimelines()
    this.killRespinTweens()
    // 동굴 무대는 앱(스테이지)이 내려가기 전에 정리한다. 앱이 먼저 지우면 풀이 이미 파괴된 스프라이트를 만진다.
    this.respinScene?.destroy()
    this.anticipationFx.destroy()
    this.cameraTween?.kill()
    this.gardenScene?.destroy()
    this.releaseFreeSpinsBackground()
    this.frostScene?.destroy()
    // 카드 판: 무대(금테 풀·천천히 열기 덧그림)를 앱보다 먼저 내리고 카드 텍스처 장부를 비운다.
    this.dealScene?.destroy()
    this.cardHeld.clear()
    this.cardFaces?.clear()
    this.toyBox?.destroy()
    this.coinFaces.clear()
    this.stopAmbient()
    this.stageProps?.destroy()
    for (const tween of this.idleTweens) tween.kill()
    this.idleTweens = []
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.options.container.style.overflow = this.previousOverflow
    // 클립 오버레이를 위해 바꿔 둔 위치 기준도 되돌린다. 남기면 허브 레이아웃이 조용히 어긋난다.
    this.options.container.style.position = this.previousPosition
    this.app.destroy({ removeView: true }, { children: true })
    // 앱을 내린 뒤에 정리한다. 스프라이트는 기본적으로 텍스처를 파괴하지 않으므로
    // 캔버스로 만든 폴백·코인 텍스처는 여기서만 해제된다.
    // Assets.load로 받은 것은 전역 캐시 소유라 여기서 파괴하지 않는다 — 빌림 장부에 «다 썼다»만 알린다.
    // 놀고 있는 그림이 상한(96MB)을 넘으면 장부가 오래된 것부터 Assets.unload한다(R1).
    this.ownedTextures.destroyAll()
    this.assetLease?.releaseAll()
    // 풀에 감춰 둔 것은 무대 밖이라 앱과 함께 내려가지 않는다. 여기서 직접 버린다.
    this.mutationPool.clear()
    this.cascadeSprites.clear()
    this.gardenSymbols.clear()
    this.gardenDebris.clear()
    this.particlePool.clear()
    this.sheetSprites.clear()
    this.symbolFxPool.clear()
    // 붙잡고 있던 시트를 전부 놓는다. 아직 다른 화면이 쓰고 있으면 그대로 살아 있고,
    // 마지막 사용자였다면 축출 후보가 되어 상한을 넘는 순간 아틀라스까지 돌아간다.
    for (const url of this.retainedSheets) releaseSheet(url)
    this.retainedSheets.clear()
  }

  // ------------------------------------------------------------------ 진단

  /** 칸 하나의 캔버스 기준 사각형(CSS px). 허브가 주문 토큰을 날릴 출발점이다. */
  getCellRect(reel: number, row: number): CellRect {
    const { math } = this.options
    const rect = cellRect(this.layout, this.geometry.content, math.reels, math.rows, reel, row)
    if (this.gardenView === null) return rect
    // 정원: 카메라 배율·위치를 통과한 사각형. 허브 토큰이 보이는 칸 위치에서 출발한다.
    const moved = gardenCellRect(this.layout, this.cameraState, reel, row)
    return { x: this.geometry.content.x + moved.x, y: this.geometry.content.y + moved.y, w: moved.w, h: moved.h }
  }

  /**
   * 풀과 텍스처 장부의 지금 상태. 순수 데이터라 그리는 쪽이 마음대로 써도 된다.
   * 화면에 무엇을 어떻게 보여줄지는 여기서 정하지 않는다.
   */
  diagnostics(): RendererDiagnostics {
    return {
      pools: {
        mutation: this.mutationPool.stats,
        sheetSprites: this.sheetSprites.stats,
        symbolFx: this.symbolFxPool.stats,
        particles: this.particlePool.stats,
      },
      sheetSpriteKeys: this.sheetSprites.keyCount,
      particleBudget: this.particlePool.budgetSnapshot,
      textures: {
        owned: this.ownedTextures.snapshot,
        sheets: sheetTextureSnapshot(),
        assets: themeAssetSnapshot(),
      },
      ...(this.respinScene === null ? {} : { respin: this.respinScene.stats }),
      ...(this.gardenScene === null ? {} : { garden: this.gardenScene.stats }),
      ...(this.frostScene === null ? {} : { frost: this.frostScene.stats }),
      ...(this.stageProps === null ? {} : { stageProp: this.stageProps.stats }),
      ...(this.titleLogoSprite === null
        ? {}
        : {
            titleLogo: {
              shown: this.titleLogoSprite.visible,
              width: Math.round(this.titleLogoSprite.width),
              height: Math.round(this.titleLogoSprite.height),
            },
          }),
      ...(this.cardFaces === null || this.dealScene === null
        ? {}
        : { cards: { ...this.cardFaces.stats, held: this.cardHeld.size, ...this.dealScene.stats } }),
      ...(this.toyBox === null ? {} : { toyBox: this.toyBox.stats }),
    }
  }
}

/** 게임 id → 결정론 난수 씨앗(무대 소품 배치가 게임마다 늘 같게). */
function stringSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * PixiJS 애플리케이션을 만들고 에셋을 모두 준비한 뒤 렌더러 코어를 돌려준다.
 * 이 모듈은 `createSlotRenderer`가 **동적 import** 하는 유일한 브라우저 전용 진입점이다.
 */
export async function createPixiRendererCore(options: ResolvedRendererOptions): Promise<RendererCore> {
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

  // 카드 판은 카드 앞면을 코드로 합성한다 — 심볼 그림이 있는 것만 받는다(53장 글자 폴백 텍스처를 만들지 않는다).
  const symbolIds = options.math.symbols
    .map((symbol) => symbol.id)
    .filter((id) => options.theme.reveal === undefined || options.theme.symbols[id] !== undefined)
  const ownedTextures = new TextureRegistry()
  // 테마 그림은 전부 이 빌림 장부로 받는다. 렌더러가 내려가면 놓고, 놀고 있는 것이 상한을 넘으면 내려간다(R1).
  const lease = new AssetLease()
  const [textures, backgroundTexture, frameTexture, freeSpinsTexture, titleLogoTexture] = await Promise.all([
    loadSymbolTextures(options.theme, symbolIds, ownedTextures, lease),
    loadBackgroundTexture(options.theme, lease),
    loadFrameTexture(options.theme.frame, ownedTextures, lease),
    // 정원 팩의 프리스핀 배경(1080×1620)은 프리스핀에 들어갈 때 받고 끝나면 놓는다(`ensureFreeSpinsBackground`).
    options.math.growBoard === undefined ? loadImageTexture(options.theme.backgroundFreeSpins, lease) : Promise.resolve(null),
    loadImageTexture(options.theme.titleLogo, lease),
  ])
  const coinTexture = createCoinTexture(options.theme, ownedTextures)
  // 보물 코인·촉수 그림. 코인 리스핀 팩만 받는다. 없거나 실패하면 코드로 그린 대체 그림으로 동작한다.
  const props: PropTextures = {}
  if (options.math.coinRespin !== undefined) {
    const loaded = await Promise.all(
      PROP_KEYS.map(async (id) => [id, await loadImageTexture(options.theme.props?.[id], lease)] as const),
    )
    for (const [id, texture] of loaded) if (texture !== null) props[id] = texture
  }

  // 정원 팩: 화분 덮개·씨앗 얼굴. 없거나 실패하면 코드로 그린 대체 그림으로 동작한다.
  const gardenProps: GardenProps = { pot: null, seeds: [] }
  if (options.math.growBoard !== undefined) {
    gardenProps.pot = await loadImageTexture(options.theme.props?.['pot'], lease)
    gardenProps.seeds = await Promise.all(
      options.math.growBoard.seedTiers.map((_, tier) => loadImageTexture(options.theme.props?.[`seed-${tier}`], lease)),
    )
  }

  // 카드 판: 인물(J·Q·K)·조커·뒷면 그림. 없거나 실패하면 코드 폴백 앞면으로 그린다.
  let cardArt: CardArt | null = null
  if (options.theme.reveal !== undefined) {
    const faces = options.theme.cardFaces
    const prop = (key: string | undefined): Promise<Texture | null> =>
      loadImageTexture(key === undefined ? undefined : options.theme.props?.[key], lease)
    const [j, q, k, joker, back] = await Promise.all([
      prop(faces?.faces?.J),
      prop(faces?.faces?.Q),
      prop(faces?.faces?.K),
      prop(faces?.joker),
      prop(faces?.back),
    ])
    cardArt = {
      faces: { ...(j === null ? {} : { J: j }), ...(q === null ? {} : { Q: q }), ...(k === null ? {} : { K: k }) },
      joker,
      back,
    }
  }

  return new PixiRenderer(
    options,
    app,
    textures,
    coinTexture,
    backgroundTexture,
    frameTexture,
    freeSpinsTexture,
    ownedTextures,
    props,
    gardenProps,
    titleLogoTexture,
    lease,
    cardArt,
  )
}

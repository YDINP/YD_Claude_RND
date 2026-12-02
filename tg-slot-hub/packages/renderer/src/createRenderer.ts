import type { RendererMode } from './features.js'
import type {
  RendererOptions,
  ShowWinsOptions,
  SlotRenderer,
  SpinHandle,
  SpinToOptions,
} from './types.js'
import type { RendererCore, ResolvedRendererOptions } from './internal.js'
import type { SpinSpeed } from './timing.js'
import type { GardenBounds, GardenSeed, WinLine } from '@tgslot/slot-engine'
import type { FrostPlayInput } from './frost.js'

type GardenView = { bounds: GardenBounds; seeds: readonly GardenSeed[] } | null
import { DEFAULT_OVERFLOW_X } from './constants.js'
import { coinFreeInitialStops } from './initialStops.js'
import { emptyDiagnostics } from './diagnostics.js'
import { resolveReducedMotion } from './motion.js'

/** 릴을 크게 보여주는 쪽이 기본이다. 프레임 가장자리는 잘려도 된다. */
const DEFAULT_FIT = 'window'
/** 선을 긋지 않고 광채로 감싸는 쪽이 기본이다. 선은 심볼을 가린다. */
const DEFAULT_PAYLINE_STYLE = 'effect'

/** promise를 thenable 손잡이로 감싼다. `await`도 되고 `skip()`도 되게 하려는 것이다. */
function makeSpinHandle(done: Promise<void>, skip: () => void): SpinHandle {
  return {
    done,
    skip,
    then: (onFulfilled, onRejected) => done.then(onFulfilled, onRejected),
  }
}

function resolveOptions(options: RendererOptions): ResolvedRendererOptions {
  const initialStops =
    options.initialStops !== undefined && options.initialStops.length === options.math.reels
      ? [...options.initialStops]
      : (coinFreeInitialStops(options.math) ?? new Array<number>(options.math.reels).fill(0))
  return {
    ...options,
    reducedMotion: resolveReducedMotion(options.reducedMotion),
    initialStops,
    fit: options.fit ?? DEFAULT_FIT,
    overflowX: options.overflowX ?? DEFAULT_OVERFLOW_X,
    paylineStyle: options.paylineStyle ?? DEFAULT_PAYLINE_STYLE,
  }
}

/**
 * 슬롯 렌더러를 만든다. 동기적으로 핸들을 돌려주고 실제 초기화는 `ready`에서 끝난다.
 * PixiJS는 여기서 **동적 import** 된다. 순수 로직 테스트가 브라우저 전용 코드를 끌어오지 않게 하려는 것이다.
 */
export function createSlotRenderer(options: RendererOptions): SlotRenderer {
  const resolved = resolveOptions(options)

  let core: RendererCore | null = null
  let destroyed = false
  let pendingMode: RendererMode | null = null
  let pendingSpeed: SpinSpeed | null = null
  let pendingTitleLogoHidden = false
  let pendingGarden: { view: GardenView; immediate: boolean } | null = null
  let pendingPegView: { lit: readonly number[] } | null | undefined

  const ready: Promise<void> = (async () => {
    // 핀 판(릴 없는 판)은 새 코어로 간다. 나머지 팩은 릴 렌더러 그대로다.
    const created =
      resolved.math.pegBoard !== undefined
        ? await (await import('./pixi/pegBoardCore.js')).createPegBoardCore(resolved)
        : await (await import('./pixi/pixiRenderer.js')).createPixiRendererCore(resolved)
    if (destroyed) {
      created.destroy()
      return
    }
    core = created
    if (pendingSpeed !== null) core.setSpinSpeed(pendingSpeed)
    if (pendingMode !== null) core.setMode(pendingMode)
    if (pendingTitleLogoHidden) core.setTitleLogoHidden?.(true)
    const restore = pendingGarden as { view: GardenView; immediate: boolean } | null
    if (restore !== null) core.setGardenView(restore.view, restore.immediate)
    if (pendingPegView !== undefined) core.setPegBoardView?.(pendingPegView)
  })()
  // ready를 구독하지 않는 호출자 때문에 unhandled rejection이 뜨지 않도록 한 번 삼킨다.
  // 실제 오류는 ready를 await 한 쪽에서 그대로 다시 던져진다.
  void ready.catch(() => undefined)

  const withCore = async <T>(fn: (c: RendererCore) => T | Promise<T>, fallback: T): Promise<T> => {
    await ready
    if (core === null || destroyed) return fallback
    return await fn(core)
  }

  return {
    ready,
    spinTo: (stops: number[], opts?: SpinToOptions): SpinHandle => {
      let coreHandle: SpinHandle | null = null
      let skipRequested = false
      const done = (async () => {
        await ready
        if (core === null || destroyed) return
        const handle = core.spinTo(stops, opts)
        coreHandle = handle
        // 초기화가 끝나기 전에 눌린 스킵도 잃지 않는다.
        if (skipRequested) handle.skip()
        await handle.done
      })()
      void done.catch(() => undefined)
      return makeSpinHandle(done, () => {
        skipRequested = true
        coreHandle?.skip()
      })
    },
    showWins: (wins: WinLine[], opts?: ShowWinsOptions) => withCore((c) => c.showWins(wins, opts), undefined),
    // 초기화 전에는 돌고 있는 연출이 없다. 기억해 둘 것도 없이 흘려보낸다.
    skipWins: () => {
      core?.skipWins()
    },
    clearWins: () => {
      core?.clearWins()
    },
    endRespin: () => withCore((c) => c.endRespin(), undefined),
    playFrost: (input: FrostPlayInput) => withCore((c) => c.playFrost(input), undefined),
    skipFrost: () => {
      core?.skipFrost()
    },
    setSpinSpeed: (speed: SpinSpeed) => {
      // 초기화 전에 불러도 잃지 않도록 기억해 뒀다가 준비되면 적용한다.
      pendingSpeed = speed
      core?.setSpinSpeed(speed)
    },
    setSpinningIdle: (on: boolean) => {
      core?.setSpinningIdle(on)
    },
    setMode: (mode: RendererMode) => {
      // 초기화 전에 불러도 잃지 않도록 기억해 뒀다가 준비되면 적용한다.
      pendingMode = mode
      core?.setMode(mode)
    },
    setPaused: (paused: boolean) => {
      // 초기화 전이면 돌고 있는 루프도 없다. 기억할 이유도 없다(허브는 준비된 뒤에만 부른다).
      core?.setPaused(paused)
    },
    setTitleLogoHidden: (hidden: boolean) => {
      // 초기화 전에 불러도 잃지 않도록 기억해 뒀다가 준비되면 적용한다.
      pendingTitleLogoHidden = hidden
      core?.setTitleLogoHidden?.(hidden)
    },
    resize: () => {
      core?.resize()
    },
    destroy: () => {
      destroyed = true
      core?.destroy()
      core = null
    },
    // 아직 없거나 이미 내려간 렌더러에는 셀 것이 없다. null 대신 빈 진단을 준다.
    diagnostics: () => core?.diagnostics() ?? emptyDiagnostics(),
    getCellRect: (reel: number, row: number) => core?.getCellRect(reel, row) ?? null,
    setGardenView: (view, immediate) => {
      // 초기화 전에 불러도 잃지 않도록 기억해 뒀다가 준비되면 적용한다(복원 경로).
      pendingGarden = { view, immediate: immediate === true }
      core?.setGardenView(view, immediate)
    },
    setPegBoardView: (view) => {
      // 초기화 전에 불러도 잃지 않도록 기억해 뒀다가 준비되면 적용한다(새로고침 복원).
      pendingPegView = view
      core?.setPegBoardView?.(view)
    },
    getFrameRect: () => core?.getFrameRect?.() ?? null,
  }
}

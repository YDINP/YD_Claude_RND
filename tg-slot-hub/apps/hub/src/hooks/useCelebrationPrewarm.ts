import { useEffect, useRef } from 'react'
import { celebrationShapeClipPath, type ResolvedCelebrationSkin } from '@tgslot/renderer'

/**
 * 큰 당첨 오버레이 첫 열림 끊김 줄이기(POLISH_SPEC R2).
 *
 * 실측(헤드리스 390, DPR 2, 브라우저를 매번 새로): 첫 오버레이 프레임 280~375ms 중 대부분이 GPU 쪽 래스터
 * (`RasterDecoderImpl::DoEndRasterCHROMIUM` 170~210ms)였다 — 광선(repeating-conic-gradient + 원형 마스크)·글자 그라데이션 같은
 * 처음 보는 그리기 종류를 처음 칠할 때 셰이더를 준비하는 값이다. 같은 브라우저에서 두 번째부터는 40ms 안팎이다.
 * 그래서 게임 화면이 한가할 때 한 번, **화면 안에서 아주 작고 거의 투명하게** 같은 종류를 2프레임 칠해 둔다.
 * (화면 밖·visibility:hidden은 칠하지 않으므로 소용이 없다.) 입자 그림 해독과 제목 글꼴(한글 대체 글꼴 찾기)도 같이 한다.
 */

/**
 * 기본 꺼 둠. 통합 QA 실측(헤드리스, 소프트웨어 래스터)에서 첫 열림은 176→146ms로 30ms만 줄었고,
 * 대신 대기 화면이 사전 준비 순간 79~181ms 끊겼다(끄면 6~16ms). 실기기(텔레그램 웹뷰)에서 다시 재기 전까지는
 * 빌드 변수 `VITE_CELEBRATION_PREWARM=true`일 때만 켠다.
 */
export const CELEBRATION_PREWARM_ENABLED = import.meta.env.VITE_CELEBRATION_PREWARM === 'true'

/** 화면이 한가해진 뒤 이만큼 기다렸다가 한다(바로 하면 직전 연출과 겹친다). */
export const CELEBRATION_PREWARM_DELAY_MS = 1500
/** 껍데기를 칠해 두는 프레임 수. */
export const CELEBRATION_PREWARM_FRAMES = 2
/** 껍데기 띠 높이(px)와 불투명도. 사람 눈에는 보이지 않을 만큼 흐리게(1%). */
export const CELEBRATION_PREWARM_BAND_PX = 140
export const CELEBRATION_PREWARM_OPACITY = 0.01

export interface CelebrationPrewarmPlan {
  /** 미리 해독할 입자 그림 URL(중복 없음). */
  images: string[]
  /** `document.fonts.load`에 넘길 글꼴 지정(중복 없음). */
  fonts: string[]
  /** 글꼴·글리프를 미리 칠할 견본 글자. */
  sample: string
}

/** 스킨에서 미리 준비할 것을 고른다(순수). */
export function planCelebrationPrewarm(skin: ResolvedCelebrationSkin, sample = '큰 당첨 1,234,567'): CelebrationPrewarmPlan {
  const images: string[] = []
  for (const kind of skin.particles.kinds) {
    if (kind.kind === 'symbol' && kind.src !== undefined && kind.src !== '' && !images.includes(kind.src)) images.push(kind.src)
  }
  const fonts: string[] = []
  for (const level of ['surge', 'blast', 'storm', 'cataclysm'] as const) {
    const title = skin.levels[level].title
    const font = `${title.weight} 48px ${title.fontFamily}`
    if (!fonts.includes(font)) fonts.push(font)
  }
  return { images, fonts, sample }
}

export interface CelebrationPrewarmInput {
  /** 이 값이 바뀌면(게임이 바뀌면) 다시 한다. null이면 아직 준비 전(테마 없음). */
  key: string | null
  /** 게임 화면이 한가한가(스핀·연출 중이 아님). */
  idle: boolean
  skin: ResolvedCelebrationSkin
  /** 모션 축소면 오버레이에 광선·입자가 없으므로 하지 않는다. */
  reducedMotion: boolean
  /** 꺼져 있으면 아무것도 하지 않는다. 기본은 `CELEBRATION_PREWARM_ENABLED`. */
  enabled?: boolean
}

/** 실제 브라우저 일(테스트에서 바꿔 끼운다). */
export interface CelebrationPrewarmEnv {
  schedule(run: () => void, delayMs: number): () => void
  run(plan: CelebrationPrewarmPlan, skin: ResolvedCelebrationSkin): () => void
}

/** 한가할 때 한 번(게임마다) 사전 준비를 한다. 언마운트·게임 변경이면 걸어 둔 일과 껍데기를 걷는다. */
export function useCelebrationPrewarm(input: CelebrationPrewarmInput, env: CelebrationPrewarmEnv = browserPrewarmEnv): void {
  const doneKey = useRef<string | null>(null)
  const { key, idle, skin, reducedMotion, enabled = CELEBRATION_PREWARM_ENABLED } = input
  useEffect(() => {
    if (!enabled || key === null || !idle || reducedMotion || doneKey.current === key) return
    let cleanup: (() => void) | null = null
    const cancel = env.schedule(() => {
      doneKey.current = key
      cleanup = env.run(planCelebrationPrewarm(skin), skin)
    }, CELEBRATION_PREWARM_DELAY_MS)
    return () => {
      cancel()
      cleanup?.()
    }
  }, [enabled, key, idle, skin, reducedMotion, env])
}

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }

/** 브라우저 구현: `setTimeout` 뒤 `requestIdleCallback`(없으면 바로)으로 미루고, 껍데기를 2프레임 칠했다 걷는다. */
export const browserPrewarmEnv: CelebrationPrewarmEnv = {
  schedule(run, delayMs) {
    const w = window as IdleWindow
    let idleId: number | null = null
    const timer = window.setTimeout(() => {
      if (typeof w.requestIdleCallback === 'function') idleId = w.requestIdleCallback(run, { timeout: 2000 })
      else run()
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
      if (idleId !== null) w.cancelIdleCallback?.(idleId)
    }
  },

  run(plan, skin) {
    for (const src of plan.images) {
      const img = new Image()
      img.decoding = 'async'
      img.src = src
      if (typeof img.decode === 'function') void img.decode().catch(() => undefined)
    }
    if (typeof document.fonts?.load === 'function') {
      for (const font of plan.fonts) void document.fonts.load(font, plan.sample).catch(() => undefined)
    }
    const shell = buildShell(plan, skin)
    document.body.appendChild(shell)
    let frames = 0
    let raf = 0
    const step = (): void => {
      frames += 1
      if (frames >= CELEBRATION_PREWARM_FRAMES) {
        shell.remove()
        return
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      shell.remove()
    }
  },
}

/**
 * 오버레이와 같은 클래스·같은 스킨 변수·같은 글자 크기로 만든 껍데기. 광선(원뿔·원형 그라데이션 + 마스크)·충격파 고리·
 * 입자(모양마다 하나)·제목·금액 글자. 화면 맨 위 띠(폭 100%, 높이 CELEBRATION_PREWARM_BAND_PX) 안에 가두고(contain: strict)
 * 불투명도 0.01로 둔다 — 칠해져야(화면 안·보이는 상태) 셰이더·글리프가 준비된다.
 * 제목·금액 글자의 금속 그라데이션·drop-shadow·반짝이는 `.hub-win-overlay` 아래 규칙이라 같은 뿌리 클래스를 쓴다.
 * 오버레이를 찾는 코드는 `[data-prewarm]`을 빼고 찾아야 한다(2프레임만 붙는다).
 */
function buildShell(plan: CelebrationPrewarmPlan, skin: ResolvedCelebrationSkin): HTMLElement {
  const shell = document.createElement('div')
  shell.className = 'hub-win-overlay'
  shell.setAttribute('aria-hidden', 'true')
  shell.dataset.prewarm = 'celebration'
  Object.assign(shell.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '100%',
    height: `${CELEBRATION_PREWARM_BAND_PX}px`,
    overflow: 'hidden',
    contain: 'strict',
    opacity: String(CELEBRATION_PREWARM_OPACITY),
    pointerEvents: 'none',
    zIndex: '2147483647',
    background: 'none',
  })
  const tier = 'blast' as const
  const level = skin.levels[tier]
  const [top, mid, bottom] = level.title.gradient
  const vars: Record<string, string> = {
    '--tier-core': level.core,
    '--tier-edge': level.edge,
    '--tier-glow': level.glow,
    '--tier-ray-opacity': String(skin.rayStyle === 'none' ? 0 : level.rays),
    '--win-font': level.title.fontFamily,
    '--win-weight': String(level.title.weight),
    '--win-stroke': `${level.title.stroke}px`,
    '--win-stroke-color': level.title.strokeColor,
    '--win-grad-top': top,
    '--win-grad-mid': mid,
    '--win-grad-bottom': bottom,
    '--win-tracking': `${level.title.tracking}em`,
  }
  for (const [name, value] of Object.entries(vars)) shell.style.setProperty(name, value)

  const fx = document.createElement('div')
  fx.className = `hub-win-fx hub-win-fx--${tier} hub-tier--${tier} hub-win-fx--rays-${skin.rayStyle} hub-win-fx--waves-${skin.waveStyle} hub-win-fx--motion-${skin.particles.motion}`
  Object.assign(fx.style, { display: 'block', position: 'absolute', inset: '0' })
  const rays = document.createElement('div')
  rays.className = 'hub-win-fx__rays'
  Object.assign(rays.style, { position: 'absolute', inset: '0', animation: 'none', zIndex: '0' })
  const waves = document.createElement('div')
  waves.className = 'hub-win-fx__waves'
  Object.assign(waves.style, { position: 'absolute', inset: '0' })
  const wave = document.createElement('span')
  wave.className = 'hub-win-fx__wave'
  Object.assign(wave.style, { animation: 'none' })
  waves.appendChild(wave)
  fx.append(rays, waves)
  // 입자: 모양마다 하나씩(그림 입자는 배경 그림, 모양 입자는 clip-path). 실제 오버레이와 같은 클래스다.
  skin.particles.kinds.slice(0, 8).forEach((kind, index) => {
    const bit = document.createElement('span')
    Object.assign(bit.style, { position: 'absolute', left: `${8 + index * 30}px`, top: '8px', animation: 'none' })
    bit.style.setProperty('--hub-coin-size', '24px')
    if (kind.kind === 'symbol') {
      bit.className = 'hub-win-fx__coin hub-win-fx__bit hub-win-fx__bit--symbol'
      if (kind.src !== undefined) bit.style.backgroundImage = `url("${kind.src}")`
    } else if (kind.shape === 'coin') {
      bit.className = 'hub-win-fx__coin'
    } else {
      bit.className = `hub-win-fx__coin hub-win-fx__bit hub-win-fx__bit--${kind.shape}`
      bit.style.setProperty('--bit-color', skin.particles.colors?.[0] ?? level.core)
      bit.style.setProperty('--bit-shade', level.edge)
      bit.style.clipPath = celebrationShapeClipPath(kind.shape)
    }
    fx.appendChild(bit)
  })
  shell.appendChild(fx)

  const stage = document.createElement('div')
  stage.className = 'hub-win-stage'
  Object.assign(stage.style, { position: 'absolute', left: '0', right: '0', top: '16px', animation: 'none' })
  const card = document.createElement('div')
  card.className = `hub-win hub-win--${tier} hub-tier--${tier}`
  Object.assign(card.style, { animation: 'none' })
  const title = document.createElement('strong')
  title.className = 'hub-win__title'
  title.textContent = plan.sample.split(' ').slice(0, 2).join(' ')
  const value = document.createElement('div')
  value.className = 'hub-win__value'
  const number = document.createElement('strong')
  number.className = 'hub-win__number'
  Object.assign(number.style, { animation: 'none' })
  number.textContent = plan.sample.split(' ').slice(2).join(' ')
  value.appendChild(number)
  card.append(title, value)
  stage.appendChild(card)
  shell.appendChild(stage)
  return shell
}

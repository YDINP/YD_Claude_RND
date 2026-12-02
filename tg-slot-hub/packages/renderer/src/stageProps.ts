import type { Rect } from './layout.js'
import type { StageProp } from './theme.js'

/**
 * 대기 화면 무대 소품 루프의 **순수 계획**(POLISH_SPEC T8). 그리기는 `pixi/stageProps.ts`가 한다.
 *
 * 규칙: 소품은 배경 위·프레임 아래 층에서 돌고(전구만 프레임 위), 릴 창(여유 4%) 안에서는 언제나 보이지 않는다.
 * 매 프레임 계산은 `stagePropFrame`이 미리 받은 출력 객체에 써 넣는다 — 프레임마다 새 객체를 만들지 않는다.
 */

/** 스프라이트 상한. 스키마의 `count` 상한과 같다. */
export const STAGE_PROP_MAX_SPRITES = 24
/** 소품 불투명도 상한. */
export const STAGE_PROP_ALPHA_MAX = 0.85
/** 창 둘레 금지 여유(창 크기 대비). */
export const STAGE_PROP_WINDOW_MARGIN = 0.04
/** 텍스처 한 칸 한 변(px). 아틀라스는 두 칸(본 모양·보조 모양)이라 64×32다. */
export const STAGE_PROP_CELL_PX = 32

export interface StagePropRects {
  canvas: { width: number; height: number }
  frame: Rect | null
  window: Rect | null
}

/** 스프라이트 하나의 고정 값(계획 때 정한다). */
export interface PropSprite {
  /** 아틀라스 칸: 본 모양 또는 보조 모양. */
  cell: 'main' | 'accent'
  /** 이 스프라이트의 움직임. 보조 모양은 프리셋마다 다르게 움직인다(회전초·빛기둥). */
  motion: 'fall' | 'rise' | 'dust' | 'roll' | 'twinkle' | 'beam' | 'cone' | 'bulb'
  x: number
  y: number
  /** 한 바퀴(ms). */
  periodMs: number
  /** 0~1 시작 위상. */
  phase: number
  /** 표시 크기(css px). 빛기둥·원뿔은 폭이다. */
  size: number
  /** 빛기둥·원뿔의 높이(css px). 그 밖에는 size와 같다. */
  length: number
  /** 좌우 흔들림 폭(px). */
  sway: number
  /** 초당 회전(rad). */
  spin: number
  alphaMax: number
  /** `colors` 안의 색 번호. */
  color: number
  /** 전구 줄의 순번(나머지는 0). */
  order: number
}

export interface StagePropPlan {
  sprites: PropSprite[]
  /** 노는 영역(css px). */
  area: Rect
  /** 금지 구역(창 + 여유). 그 안에 들어간 스프라이트는 알파 0. */
  exclude: Rect | null
  /** 전구 점멸 한 칸 간격(ms). */
  chaseMs: number
  /** 위에 둘 층인지(전구는 프레임 위). */
  overFrame: boolean
  /** 전체가 한 번 되풀이되는 길이(ms, 진단·테스트용). */
  cycleMs: number
}

/** 한 프레임의 출력. 호출 쪽이 한 번 만들어 계속 넘긴다. */
export interface PropFrame {
  x: number
  y: number
  alpha: number
  rotation: number
  /** 가로·세로 표시 크기(px). */
  width: number
  height: number
}

export function createPropFrame(): PropFrame {
  return { x: 0, y: 0, alpha: 0, rotation: 0, width: 0, height: 0 }
}

/** 결정론 난수(mulberry32). 게임마다 같은 배치가 나오게 한다. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function expand(rect: Rect, ratio: number): Rect {
  const dx = rect.width * ratio
  const dy = rect.height * ratio
  return { x: rect.x - dx, y: rect.y - dy, width: rect.width + dx * 2, height: rect.height + dy * 2 }
}

function inside(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height
}

/** 소품이 노는 영역. 창이 없는(프레임 없는) 판은 캔버스 전체다. */
export function stagePropArea(spec: Pick<StageProp, 'area' | 'points'>, rects: StagePropRects): Rect {
  const { canvas, window, frame } = rects
  const full: Rect = { x: 0, y: 0, width: canvas.width, height: canvas.height }
  const area = spec.area ?? 'full'
  if (window === null || area === 'full') return full
  if (area === 'aboveFrame') return { x: 0, y: 0, width: canvas.width, height: Math.max(0, window.y) }
  if (area === 'belowFrame') {
    const top = window.y + window.height
    return { x: 0, y: top, width: canvas.width, height: Math.max(0, canvas.height - top) }
  }
  const base = frame ?? window
  if (area === 'line' && spec.points !== undefined) {
    const [x1, y1, x2, y2] = spec.points
    const ax = base.x + x1 * base.width
    const ay = base.y + y1 * base.height
    const bx = base.x + x2 * base.width
    const by = base.y + y2 * base.height
    return { x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(bx - ax), height: Math.abs(by - ay) }
  }
  // frameTop: 마퀴 윗선(프레임 윗변에서 프레임 높이 2.5% 아래)을 따라, 좌우 10% 안쪽. 캔버스 밖·창 안으로는 가지 않는다.
  const top = Math.max(6, base.y + base.height * 0.025)
  const y = Math.min(top, window.y - 10)
  return { x: base.x + base.width * 0.1, y, width: base.width * 0.8, height: 0 }
}

/**
 * 소품 배치. 스프라이트 수는 `count`(4~24, 상한 24) 그대로이고 그중 `accent.count`개가 보조 모양이다.
 * 영역이 0이면 null(그리지 않는다).
 */
export function planStageProps(spec: StageProp, rects: StagePropRects, random: () => number): StagePropPlan | null {
  const area = stagePropArea(spec, rects)
  const isLine = spec.preset === 'bulbs'
  if (area.width <= 0 || (!isLine && area.height <= 0)) return null
  const speed = Math.min(2, Math.max(0.5, spec.speed ?? 1))
  const count = Math.min(STAGE_PROP_MAX_SPRITES, Math.max(1, Math.round(spec.count)))
  const accentCount = Math.min(count, spec.accent?.count ?? 0)
  const colors = Math.max(1, spec.colors.length)
  const sprites: PropSprite[] = []
  const between = (a: number, b: number): number => a + (b - a) * random()

  for (let i = 0; i < count; i += 1) {
    const accent = i >= count - accentCount
    const color = i % colors
    const phase = (i + random() * 0.8) / count
    const base = { cell: accent ? ('accent' as const) : ('main' as const), phase, color, order: 0, spin: 0, sway: 0 }
    switch (spec.preset) {
      case 'fall':
      case 'rise': {
        const size = between(12, 20)
        sprites.push({
          ...base,
          motion: spec.preset,
          x: area.x + between(0.04, 0.96) * area.width,
          y: area.y,
          periodMs: between(6000, 10000) / speed,
          size,
          length: size,
          sway: between(8, 22),
          spin: (random() < 0.5 ? -1 : 1) * between(0.4, 1.4),
          alphaMax: between(0.55, STAGE_PROP_ALPHA_MAX),
        })
        break
      }
      case 'drift': {
        if (accent) {
          const size = between(26, 34)
          sprites.push({ ...base, motion: 'roll', x: area.x, y: area.y + area.height * between(0.55, 0.8), periodMs: between(8000, 10000) / speed, size, length: size, alphaMax: STAGE_PROP_ALPHA_MAX })
        } else {
          const size = between(6, 12)
          sprites.push({ ...base, motion: 'dust', x: area.x, y: area.y + area.height * between(0.45, 0.9), periodMs: between(5000, 8000) / speed, size, length: size, sway: between(6, 16), alphaMax: between(0.35, 0.6) })
        }
        break
      }
      case 'twinkle': {
        if (accent) {
          const width = between(18, 26)
          const slot = (i - (count - accentCount) + 0.5) / accentCount
          sprites.push({ ...base, motion: 'beam', x: area.x + area.width * (0.18 + 0.64 * slot), y: area.y, periodMs: between(4500, 6000) / speed, size: width, length: Math.max(32, area.height), alphaMax: 0.4 })
        } else {
          const size = between(9, 16)
          sprites.push({ ...base, motion: 'twinkle', x: area.x + between(0.04, 0.96) * area.width, y: area.y + between(0.06, 0.94) * area.height, periodMs: between(1400, 2800) / speed, size, length: size, alphaMax: between(0.6, STAGE_PROP_ALPHA_MAX) })
        }
        break
      }
      case 'sweep': {
        // 조명 원뿔(본 모양)은 위에서 내려와 좌우로 천천히 흔들린다. 보조 모양은 제자리 반짝임이다.
        if (accent) {
          const size = between(9, 14)
          sprites.push({ ...base, motion: 'twinkle', x: area.x + between(0.06, 0.94) * area.width, y: area.y + between(0.1, 0.9) * area.height, periodMs: between(1400, 2600) / speed, size, length: size, alphaMax: between(0.6, STAGE_PROP_ALPHA_MAX) })
          break
        }
        const cones = Math.max(1, count - accentCount)
        const slot = (i + 0.5) / cones
        sprites.push({ ...base, motion: 'cone', x: area.x + area.width * (0.2 + 0.6 * slot), y: area.y, periodMs: between(5500, 7500) / speed, size: Math.max(60, rects.canvas.width * 0.36), length: Math.max(40, area.height * 1.05), alphaMax: 0.28 })
        break
      }
      case 'bulbs': {
        const t = count === 1 ? 0.5 : i / (count - 1)
        const size = 14
        sprites.push({ ...base, motion: 'bulb', phase: 0, order: i, x: area.x + area.width * t, y: area.y + area.height * t, periodMs: 0, size, length: size, alphaMax: STAGE_PROP_ALPHA_MAX })
        break
      }
    }
  }

  const exclude = rects.window === null ? null : expand(rects.window, STAGE_PROP_WINDOW_MARGIN)
  const chaseMs = 170 / speed
  const longest = sprites.reduce((m, s) => Math.max(m, s.periodMs), 0)
  return {
    sprites,
    area,
    exclude,
    chaseMs,
    overFrame: spec.preset === 'bulbs',
    cycleMs: spec.preset === 'bulbs' ? chaseMs * count : Math.round(longest),
  }
}

/** 0~1 진행에서 처음·끝 12%를 부드럽게 들고 낸다. */
function edgeFade(p: number): number {
  if (p < 0.12) return p / 0.12
  if (p > 0.88) return (1 - p) / 0.12
  return 1
}

const TAU = Math.PI * 2

/** 스프라이트 `index`의 `tMs` 시각 모습을 `out`에 써 넣는다(할당 없음). */
export function stagePropFrame(plan: StagePropPlan, index: number, tMs: number, out: PropFrame): PropFrame {
  const s = plan.sprites[index]
  if (s === undefined) {
    out.alpha = 0
    return out
  }
  const { area } = plan
  const p = s.periodMs > 0 ? (((tMs / s.periodMs + s.phase) % 1) + 1) % 1 : 0
  out.rotation = 0
  out.width = s.size
  out.height = s.length
  switch (s.motion) {
    case 'fall':
    case 'rise': {
      const travel = area.height + s.size * 2
      out.y = s.motion === 'fall' ? area.y - s.size + p * travel : area.y + area.height + s.size - p * travel
      out.x = s.x + s.sway * Math.sin(TAU * (p * 2 + s.phase))
      out.rotation = s.spin * (tMs / 1000)
      out.alpha = s.alphaMax * edgeFade(p)
      break
    }
    case 'dust': {
      out.x = area.x - s.size + p * (area.width + s.size * 2)
      out.y = s.y - p * 18 + s.sway * 0.3 * Math.sin(TAU * (p * 3 + s.phase))
      out.alpha = s.alphaMax * edgeFade(p)
      break
    }
    case 'roll': {
      out.x = area.x - s.size + p * (area.width + s.size * 2)
      out.y = s.y - Math.abs(Math.sin(p * Math.PI * 7)) * 7
      out.rotation = (out.x - area.x) / (s.size / 2)
      out.alpha = s.alphaMax * edgeFade(p)
      break
    }
    case 'twinkle': {
      const wave = 0.5 + 0.5 * Math.sin(TAU * p)
      out.x = s.x
      out.y = s.y
      out.alpha = s.alphaMax * (0.08 + 0.92 * wave * wave)
      const k = 0.75 + 0.35 * wave
      out.width = s.size * k
      out.height = s.size * k
      break
    }
    case 'beam': {
      out.x = s.x
      out.y = s.y
      out.alpha = s.alphaMax * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(TAU * p)))
      break
    }
    case 'cone': {
      out.x = s.x
      out.y = s.y
      out.rotation = 0.3 * Math.sin(TAU * p)
      out.alpha = s.alphaMax
      break
    }
    case 'bulb': {
      const count = plan.sprites.length
      const head = (tMs / plan.chaseMs) % count
      const d = Math.min(Math.abs(s.order - head), count - Math.abs(s.order - head))
      out.x = s.x
      out.y = s.y
      out.alpha = 0.22 + (s.alphaMax - 0.22) * Math.max(0, 1 - d / 2.2)
      break
    }
  }
  // 릴 창(여유 4%) 안에서는 보이지 않는다 — 판 위로 소품이 지나가지 않는다.
  if (plan.exclude !== null && inside(plan.exclude, out.x, out.y)) out.alpha = 0
  return out
}

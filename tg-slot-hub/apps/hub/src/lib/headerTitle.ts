/**
 * 헤더 제목 한 줄 고르기. 전체 이름을 16 → 15 → 14px로 재서 들어가면 그것, 아니면 짧은 이름(shortName)을
 * 16 → 12px로, 그래도 안 되면 짧은 이름 12px + 말줄임. 두 줄로 꺾이거나 «…»로 잘리는 일을 줄인다.
 * `pickHeaderTitle`은 순수 함수(글자 폭 재기는 `measure`로 주입)고, `useHeaderTitle`은 그걸 게임 진입·화면 폭 변화에 묶고, 그 사이에는 줄이는 쪽으로만 바꾼다.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'

export const FULL_TITLE_STEPS_PX = [16, 15, 14] as const
export const SHORT_TITLE_STEPS_PX = [16, 15, 14, 13, 12] as const

export interface HeaderTitleChoice {
  text: string
  fontPx: number
  ellipsis: boolean
}

export function pickHeaderTitle(input: {
  full: string
  short?: string
  availablePx: number
  measure: (text: string, px: number) => number
}): HeaderTitleChoice {
  const { full, short, availablePx, measure } = input
  for (const px of FULL_TITLE_STEPS_PX) {
    if (measure(full, px) <= availablePx) return { text: full, fontPx: px, ellipsis: false }
  }
  if (short !== undefined && short !== '') {
    for (const px of SHORT_TITLE_STEPS_PX) {
      if (measure(short, px) <= availablePx) return { text: short, fontPx: px, ellipsis: false }
    }
  }
  const last = SHORT_TITLE_STEPS_PX[SHORT_TITLE_STEPS_PX.length - 1] ?? 12
  return { text: short !== undefined && short !== '' ? short : full, fontPx: last, ellipsis: true }
}

let measureCanvas: HTMLCanvasElement | null = null
const widthCache = new Map<string, number>()

/** jsdom은 캔버스 2D를 구현하지 않고 부를 때마다 오류 로그를 남긴다 — 그때는 재지 않고 근사 폭을 쓴다. */
const canMeasure = typeof navigator === 'undefined' || !/jsdom/i.test(navigator.userAgent)

/** 웹폰트가 늦게 들어오면 대체 글꼴로 잰 폭이 캐시에 남는다 — 글꼴이 다 들어오면 캐시를 비운다. */
export function clearTitleWidthCache(): void {
  widthCache.clear()
}

/** 캔버스 `measureText`로 글자 폭을 잰다(`text|px|글꼴` 키로 캐시). 캔버스를 못 쓰면 글자 수 근사. */
export function measureTitleWidth(text: string, px: number, fontFamily: string): number {
  const key = `${text}|${px}|${fontFamily}`
  const cached = widthCache.get(key)
  if (cached !== undefined) return cached
  let width = text.length * px * 0.95
  if (canMeasure) {
    try {
      measureCanvas ??= document.createElement('canvas')
      const ctx = measureCanvas.getContext('2d')
      if (ctx) {
        ctx.font = `700 ${px}px ${fontFamily}`
        const measured = ctx.measureText(text).width
        if (measured > 0) width = measured
      }
    } catch {
      /* 캔버스가 없는 환경 — 근사 폭을 쓴다 */
    }
  }
  widthCache.set(key, width)
  return width
}

/**
 * 오른쪽 잭팟·잔액 숫자가 한두 자리 늘어도 제목이 바뀌지 않게 남겨 두는 여유 폭(px).
 * 제목은 게임 진입·화면 폭 변화·글꼴 로드 때 고르고, 그 사이 숫자 자릿수 때문에 폭이 줄면 «줄이는 쪽»으로만 한 번 바꾼다
 * (예전에는 잔액 9,268 ↔ 10,054에 따라 «캔디 클러스터 팝» ↔ «캔디 팝»으로 오갔다).
 */
export const HEADER_TITLE_HEADROOM_PX = 20

/** 고르는 순서(작을수록 크다): 전체 16·15·14px → 짧은 이름 16~12px → 말줄임. */
export function headerTitleRank(choice: HeaderTitleChoice, full: string): number {
  if (choice.ellipsis) return 100
  const fullIdx = (FULL_TITLE_STEPS_PX as readonly number[]).indexOf(choice.fontPx)
  if (choice.text === full && fullIdx >= 0) return fullIdx
  const shortIdx = (SHORT_TITLE_STEPS_PX as readonly number[]).indexOf(choice.fontPx)
  return FULL_TITLE_STEPS_PX.length + Math.max(0, shortIdx)
}

/** 게임 진입 때 알맞은 이름·글자 크기를 고르고, 화면 폭이 바뀌거나 글꼴이 다 들어왔을 때만 다시 고른다. */
export function useHeaderTitle(
  ref: RefObject<HTMLElement | null>,
  full: string,
  short: string | undefined,
): HeaderTitleChoice {
  const [choice, setChoice] = useState<HeaderTitleChoice>({ text: full, fontPx: 16, ellipsis: false })
  const inputRef = useRef({ full, short })
  inputRef.current = { full, short }

  useEffect(() => {
    const el = ref.current
    if (el === null) return
    let disposed = false
    /** `fresh`면 새로 고르고, 아니면(제목 칸 폭만 바뀜) 줄이는 쪽으로만 바꾼다. */
    const apply = (fresh: boolean): void => {
      if (disposed) return
      const family = getComputedStyle(el).fontFamily || 'sans-serif'
      const { full: f, short: s } = inputRef.current
      const next = pickHeaderTitle({
        full: f,
        ...(s === undefined ? {} : { short: s }),
        availablePx: Math.max(0, el.clientWidth - HEADER_TITLE_HEADROOM_PX),
        measure: (text, px) => measureTitleWidth(text, px, family),
      })
      setChoice((prev) => {
        if (prev.text === next.text && prev.fontPx === next.fontPx && prev.ellipsis === next.ellipsis) return prev
        if (!fresh && headerTitleRank(next, f) <= headerTitleRank(prev, f)) return prev
        return next
      })
    }
    apply(true)
    let lastWidth = window.innerWidth
    const onResize = (): void => {
      if (window.innerWidth === lastWidth) return
      lastWidth = window.innerWidth
      apply(true)
    }
    window.addEventListener('resize', onResize)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => apply(false))
    observer?.observe(el)
    if (document.fonts?.status === 'loading') {
      void document.fonts.ready.then(() => {
        clearTitleWidthCache()
        apply(true)
      })
    }
    return () => {
      disposed = true
      window.removeEventListener('resize', onResize)
      observer?.disconnect()
    }
  }, [ref, full, short])

  return choice
}

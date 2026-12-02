import type { Rect } from './layout.js'
import type { TitleLogoLayout } from './theme.js'

/** 제목 그림이 캔버스 위쪽 가장자리에서 띄울 최소 여백(px). */
export const TITLE_LOGO_TOP_MARGIN = 4
/** 제목 그림 폭 상한(px). 넓은 화면에서 배너가 판보다 커 보이지 않게 한다. */
export const TITLE_LOGO_MAX_WIDTH = 360
/** 제목 그림 높이 상한(px). */
export const TITLE_LOGO_MAX_HEIGHT = 120
/** 이보다 낮게 줄어야 하면 그리지 않는다(글자가 읽히지 않는다). */
export const TITLE_LOGO_MIN_HEIGHT = 32
/** `w`가 없을 때 그림 폭 = 릴 창 폭 × 이 값. */
export const TITLE_LOGO_DEFAULT_WIDTH = 0.9
/** `bottomGap`이 없을 때 창 윗변 위로 비울 높이(프레임 높이 대비). */
export const TITLE_LOGO_DEFAULT_BOTTOM_GAP = 0.02

export interface TitleLogoInput {
  /** 프레임 스프라이트 사각형(캔버스 밖으로 나갈 수 있다). */
  frameRect: Rect
  /** 릴 창 사각형. */
  windowRect: Rect
  canvas: { width: number; height: number }
  /** 그림 가로 ÷ 세로. */
  logoAspect: number
  layout?: TitleLogoLayout
}

/**
 * 릴 프레임 위에 얹을 제목 그림 자리. 순수 계산이다.
 *
 * 1. 허용 띠 = 캔버스 y 4px부터 «창 윗변 − bottomGap × 프레임 높이»까지. 그림은 이 띠를 벗어나지 않는다 —
 *    창(심볼)을 가리지 않는 것이 첫째 규칙이다.
 * 2. 폭 = min(창 폭 × w, 360). 띠보다 높으면 띠 높이로, 그리고 120px로 줄이고 폭도 비율대로 줄인다.
 * 3. 높이가 32px 미만이면 null(그리지 않는다).
 * 4. 중심 y는 `cy`가 있으면 프레임 기준 그 자리, 없으면 프레임 윗변~창 윗변의 가운데. 그다음 띠 안으로 끼운다.
 *    중심 x는 창 가운데.
 *
 * 판 배치(`computeWindowFitLayout`)는 이미 끝난 값을 받기만 한다 — 그림 때문에 판이 줄어드는 일은 없다.
 */
export function planTitleLogo(input: TitleLogoInput): Rect | null {
  const { frameRect, windowRect, canvas, logoAspect } = input
  if (!(logoAspect > 0) || !Number.isFinite(logoAspect)) return null
  const widthRatio = input.layout?.w ?? TITLE_LOGO_DEFAULT_WIDTH
  const bottomGap = input.layout?.bottomGap ?? TITLE_LOGO_DEFAULT_BOTTOM_GAP

  const bandTop = TITLE_LOGO_TOP_MARGIN
  const bandBottom = windowRect.y - bottomGap * frameRect.height
  const bandHeight = bandBottom - bandTop
  if (bandHeight < TITLE_LOGO_MIN_HEIGHT) return null

  let width = Math.min(windowRect.width * widthRatio, TITLE_LOGO_MAX_WIDTH, canvas.width)
  let height = width / logoAspect
  const maxHeight = Math.min(bandHeight, TITLE_LOGO_MAX_HEIGHT)
  if (height > maxHeight) {
    height = maxHeight
    width = height * logoAspect
  }
  if (height < TITLE_LOGO_MIN_HEIGHT) return null

  const preferredCenter =
    input.layout?.cy !== undefined
      ? frameRect.y + input.layout.cy * frameRect.height
      : (frameRect.y + windowRect.y) / 2
  const centerY = Math.min(bandBottom - height / 2, Math.max(bandTop + height / 2, preferredCenter))
  const centerX = windowRect.x + windowRect.width / 2

  return { x: centerX - width / 2, y: centerY - height / 2, width, height }
}

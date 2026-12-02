/**
 * 카드 판 화면 층 — 판(릴 캔버스) 위·아래 빈 자리(프레임 마퀴·받침)에 DOM 띠를 겹쳐 얹는다. 캔버스 크기는 건드리지 않는다.
 *
 * - 마퀴 위쪽: 제목 그림(`theme.titleLogo`, 임시 배치 — 병합 때 공통 레인 B 것으로 바꾼다).
 * - 마퀴 아래쪽: 족보 띠(`HandBand`).
 * - 받침: 안내 한 줄 / 프리 딜 덱 띠(`DeckMeter`).
 * 자리는 렌더러 칸 좌표(`getCellRect`)로 잰다 — 판 창의 위쪽 모서리 위·아래쪽 모서리 아래가 띠 자리다.
 * 공용 `GameScreen.tsx`에는 이 컴포넌트를 마운트하는 몇 줄만 둔다(여러 팀이 같이 고치는 파일이라 충돌을 줄인다).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { CardDealConfig } from '@tgslot/slot-engine'
import type { CardDealFeature, DealCarry } from '@tgslot/shared'
import { useT } from '../../i18n'
import { useSettingsStore } from '../../store/settings'
import { useTeaHouseStore } from '../../store/teahouse'
import { dealMeterView } from '../../lib/dealDirector'
import { playTeahouseDeckThin, playTeahouseLadder, playTeahouseSteam } from '../../lib/audio'
import { HandBand } from './HandBand'
import { DeckMeter } from './DeckMeter'
import { TitleLogo } from './TitleLogo'
import './TeaHouse.css'

/** 띠 자리 계산에 쓰는 렌더러 쪽 최소 모양. */
interface CellRectSource {
  getCellRect(reel: number, row: number): { x: number; y: number; w: number; h: number } | null
}

export interface BoardRegions {
  stageWidth: number
  stageHeight: number
  windowLeft: number
  windowRight: number
  windowTop: number
  windowBottom: number
}

/** 칸 좌표 → 스테이지 기준 판 창 사각형. 렌더러가 아직 없거나 칸을 못 읽으면 null. */
export function measureBoard(container: HTMLElement | null, renderer: CellRectSource | null): BoardRegions | null {
  if (container === null || renderer === null) return null
  const stage = container.parentElement
  const canvas = container.querySelector('canvas')
  if (stage === null || canvas === null) return null
  let first: { x: number; y: number; w: number; h: number } | null
  let last: { x: number; y: number; w: number; h: number } | null
  try {
    first = renderer.getCellRect(0, 0)
    last = renderer.getCellRect(4, 4)
  } catch {
    return null
  }
  if (first === null || last === null) return null
  const stageRect = stage.getBoundingClientRect()
  const canvasRect = canvas.getBoundingClientRect()
  const ox = canvasRect.left - stageRect.left
  const oy = canvasRect.top - stageRect.top
  return {
    stageWidth: stageRect.width,
    stageHeight: stageRect.height,
    windowLeft: ox + first.x,
    windowRight: ox + last.x + last.w,
    windowTop: oy + first.y,
    windowBottom: oy + last.y + last.h,
  }
}

/** 띠 배치(스테이지 기준 px). 마퀴가 좁으면 제목을 빼고 띠를 줄인다. */
export function planTeaHouseLayout(regions: BoardRegions, hasTitle: boolean): {
  band: { top: number; left: number; width: number; height: number; compact: boolean }
  title: { top: number; height: number; centerX: number } | null
  foot: { top: number; left: number; width: number; height: number }
} {
  const width = regions.windowRight - regions.windowLeft
  const above = Math.max(0, regions.windowTop)
  const compact = above < 92
  const bandHeight = compact ? Math.max(34, Math.min(44, above - 4)) : Math.min(56, Math.max(48, Math.round(above * 0.5)))
  const bandTop = Math.max(0, regions.windowTop - bandHeight - 3)
  const titleRoom = bandTop - 4
  // 제목 글자가 390 화면에서 20px 이상 되게(그림 높이의 약 37%가 글자다).
  const titleHeight = Math.min(56, Math.round(titleRoom * 0.9))
  const title =
    hasTitle && titleHeight >= 24
      ? { top: Math.max(2, bandTop - 3 - titleHeight), height: titleHeight, centerX: (regions.windowLeft + regions.windowRight) / 2 }
      : null
  const below = Math.max(0, regions.stageHeight - regions.windowBottom)
  return {
    band: { top: bandTop, left: regions.windowLeft, width, height: bandHeight, compact },
    title,
    foot: { top: regions.windowBottom + 4, left: regions.windowLeft, width, height: Math.max(0, Math.min(96, below - 8)) },
  }
}

interface TeaHouseLayerProps {
  config: CardDealConfig
  containerRef: RefObject<HTMLDivElement | null>
  renderer: CellRectSource | null
  titleLogo?: string | undefined
  /** 프리 딜 라운드가 화면에 떠 있는가(전환이 끝난 표시용 상태). */
  inFreeDeals: boolean
  carry: DealCarry | null | undefined
  /** 판 위 프리 딜(마지막으로 공개된 딜). 기본 게임 딜이면 null. */
  board: CardDealFeature | null
  /** 딜이 도는 중(응답이 아직 화면에 공개되지 않았다). */
  dealing: boolean
  /** 전환 그림이 판을 덮는 동안은 띠·제목도 숨긴다(그림 위에 DOM이 떠 보이지 않게). */
  hidden?: boolean
  /** 프리 딜 추가(금테 3장) 순간의 늘어난 딜 수 — 덱 띠에 «+2딜» 딱지. 없으면 null. */
  bonusDeals?: number | null
}

export function TeaHouseLayer({ config, containerRef, renderer, titleLogo, inFreeDeals, carry, board, dealing, hidden = false, bonusDeals = null }: TeaHouseLayerProps): ReactNode {
  const t = useT()
  const view = useTeaHouseStore((state) => state.view)
  const reducedMotion = useSettingsStore((state) => state.reducedMotion)
  const [regions, setRegions] = useState<BoardRegions | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (container === null || renderer === null) {
      setRegions(null)
      return
    }
    const measure = (): void => setRegions(measureBoard(container, renderer))
    measure()
    // 렌더러가 첫 배치를 마친 뒤 한 번 더(캔버스 크기가 확정된 다음 프레임).
    const frame = requestAnimationFrame(measure)
    if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(frame)
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [containerRef, renderer])

  const meter = inFreeDeals ? dealMeterView(config, carry, board, dealing) : null
  // 덱 띠 소리: 프리 딜 진입(주전자 김) · 숫자가 빠짐(리플 + «툭») · 사다리 한 칸 상승. 첫 마운트(새로고침 복원)는 조용히.
  const removed = meter === null ? -1 : meter.removed
  const step = meter === null || meter.pending ? -1 : meter.step
  const meterSoundRef = useRef<{ inFree: boolean; removed: number; step: number } | null>(null)
  useEffect(() => {
    const prev = meterSoundRef.current
    meterSoundRef.current = { inFree: inFreeDeals, removed, step }
    if (prev === null || !inFreeDeals) return
    if (!prev.inFree) playTeahouseSteam()
    if (prev.removed >= 0 && removed > prev.removed) playTeahouseDeckThin()
    if (step >= 1 && step > prev.step) playTeahouseLadder(step)
  }, [inFreeDeals, removed, step])

  if (regions === null) return null
  const layout = planTeaHouseLayout(regions, titleLogo !== undefined)
  const bandStyle: CSSProperties = {
    top: layout.band.top,
    left: layout.band.left,
    width: layout.band.width,
    height: layout.band.height,
  }
  const footStyle: CSSProperties = {
    top: layout.foot.top,
    left: layout.foot.left,
    width: layout.foot.width,
    maxHeight: layout.foot.height,
  }
  return (
    <div className={reducedMotion ? 'hub-teahouse hub-teahouse--still' : 'hub-teahouse'} data-hidden={hidden ? 'true' : undefined} aria-hidden={hidden || undefined}>
      {layout.title !== null && titleLogo !== undefined && (
        <TitleLogo
          src={titleLogo}
          alt={t('teahouseTitleAlt')}
          style={{ top: layout.title.top, height: layout.title.height, left: layout.title.centerX }}
        />
      )}
      <HandBand
        config={config}
        lit={view.lit}
        pop={view.pop}
        dealMultiplier={meter === null ? null : meter.multiplier}
        style={bandStyle}
        compact={layout.band.compact}
      />
      {layout.foot.height >= 22 && (
        <DeckMeter
          meter={meter}
          trigger={config.freeDeals.trigger}
          count={config.freeDeals.count}
          goldSeen={view.goldSeen}
          scatterTease={view.scatterTease}
          bonus={bonusDeals}
          style={footStyle}
        />
      )}
    </div>
  )
}

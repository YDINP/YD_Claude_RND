/**
 * 돌아가는 장난감 상자(turning-toy-box) 띠의 화면 진행. GameScreen이 렌더러 이벤트(`cascadeStep`·`boxTurn`)를 넘겨 주면
 * 배수·한 바퀴 칸·스캐터 칸을 맞춘다. 값은 표시 전용이고 정본은 서버다:
 * - 스핀 중: 렌더러가 서버 단계 그대로 내는 이벤트를 따른다.
 * - 쉬는 중: 프리스핀이면 서버 `freeSpins.carry.turnBox`(새로고침 복원 포함), 아니면 방금 끝난 판의 스캐터 수.
 * 띠 위치는 판(창) 바로 아래 선반 받침 자리다. 판 크기는 건드리지 않는다.
 */
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react'
import type { RendererEvent, SlotRenderer } from '@tgslot/renderer'
import type { FreeSpinsState, SpinResponse } from '@tgslot/shared'
import type { GameMath } from '@tgslot/slot-engine'
import { useGameStore } from '../store/game'
import { starsLanded, starsOnBoard, turnBandState } from '../lib/toyTurns'

export interface ToyBandView {
  multiplier: number
  lapFilled: number
  atMax: boolean
  stars: number
  /** 배수가 바뀔 때마다 올라 숫자를 한 번 튀게 한다. */
  pulse: number
  /** 열쇠가 막 떨어졌다(띠 열쇠 아이콘을 한 번 빛낸다). */
  keyPulse: number
}

const BASE_VIEW: ToyBandView = { multiplier: 1, lapFilled: 0, atMax: false, stars: 0, pulse: 0, keyPulse: 0 }
/** 띠와 판 아래 끝 사이 간격(px). */
const BAND_GAP_PX = 6

interface UseToyBandInput {
  math: GameMath | null
  phase: string
  freeSpins: FreeSpinsState | null
  inFreeSpins: boolean
  lastResult: SpinResponse | null
  rendererReady: boolean
  slotRendererRef: MutableRefObject<SlotRenderer | null>
  containerRef: MutableRefObject<HTMLDivElement | null>
}

export function useToyBand(input: UseToyBandInput): {
  enabled: boolean
  view: ToyBandView
  top: number | null
  handleEvent: (event: RendererEvent) => void
} {
  const { math, phase, freeSpins, inFreeSpins, lastResult, rendererReady, slotRendererRef, containerRef } = input
  const enabled = math?.turnBox !== undefined
  const ladder = math?.cascade?.multiplierLadder ?? [1]
  const scatter = math?.scatter?.symbol
  const lapEvery = math?.cascade?.turn?.lap?.every ?? 4
  const [view, setView] = useState<ToyBandView>(BASE_VIEW)
  const [top, setTop] = useState<number | null>(null)
  const wasFree = useRef(inFreeSpins)
  const freeRef = useRef(inFreeSpins)
  freeRef.current = inFreeSpins

  const carryTurns = freeSpins?.carry?.turnBox?.turns

  // 쉬는 중: 프리스핀이면 서버 이월 값, 아니면 방금 끝난 판(스캐터 칸). 스핀이 시작되면 기본 게임은 ×1로.
  const prevPhase = useRef(phase)
  useEffect(() => {
    if (!enabled) return
    const started = phase === 'spinning' && prevPhase.current !== 'spinning'
    prevPhase.current = phase
    if (phase === 'spinning') {
      // 스핀이 막 시작한 순간에만 되돌린다. 도는 도중 응답 공개(lastResult)로 다시 불려도 이벤트가 맞춰 둔 값을 건드리지 않는다.
      if (!started) return
      if (!inFreeSpins) setView((v) => ({ ...BASE_VIEW, pulse: v.pulse, keyPulse: v.keyPulse }))
      else if (carryTurns !== undefined) {
        const state = turnBandState(carryTurns, ladder, false, lapEvery)
        setView((v) => ({ ...v, ...state, stars: 0 }))
      } else setView((v) => ({ ...v, stars: 0 }))
      return
    }
    if (phase === 'showingWin' || phase === 'loading') return
    const grid = lastResult?.finalGrid ?? lastResult?.grid
    const stars = starsOnBoard(grid, scatter)
    // 라운드 끝 판이면 이월 값이 없다 — 서버 요약의 누적 회전 수로 마지막 상태를 둔다.
    const restTurns = lastResult?.freeSpinsSummary?.turnBox?.turns ?? carryTurns
    if (inFreeSpins && restTurns !== undefined) {
      const state = turnBandState(restTurns, ladder, false, lapEvery)
      setView((v) => ({ ...v, ...state, stars }))
    } else {
      // 기본 게임 대기: 배수는 스핀마다 ×1로 돌아가고 한 바퀴 칸도 비운다(스캐터 칸만 방금 판 그대로).
      setView((v) => ({ ...BASE_VIEW, stars, pulse: v.pulse, keyPulse: v.keyPulse }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 서버 상태·단계가 바뀔 때만.
  }, [enabled, phase, carryTurns, inFreeSpins, lastResult])

  // 라운드가 끝나 기본 화면으로 돌아오면 띠도 대기 상태(×1 · 빈 칸)로.
  useEffect(() => {
    if (wasFree.current && !inFreeSpins) setView((v) => ({ ...BASE_VIEW, stars: v.stars, pulse: v.pulse + 1, keyPulse: v.keyPulse }))
    wasFree.current = inFreeSpins
  }, [inFreeSpins])

  const handleEvent = useCallback(
    (event: RendererEvent): void => {
      if (!enabled) return
      if (event.type === 'reelStop') {
        // 릴이 멈출 때마다 착지한 스캐터 수만큼 칸을 채운다(서버 판 그대로).
        const stars = starsLanded(useGameStore.getState().playing?.grid, scatter, event.reel)
        setView((v) => (v.stars === stars ? v : { ...v, stars }))
        return
      }
      if (event.type === 'spinEnd') {
        const playing = useGameStore.getState().playing
        const stars = starsOnBoard(playing?.finalGrid ?? playing?.grid, scatter)
        // 기본 게임: 회전이 다 끝나면 배수·한 바퀴 칸을 바로 비운다(다음 스핀은 ×1부터라 지난 판 값이 남으면 이어진다고 오해한다).
        if (!freeRef.current) setView((v) => ({ ...BASE_VIEW, stars, pulse: v.pulse, keyPulse: v.keyPulse }))
        else setView((v) => (v.stars === stars ? v : { ...v, stars }))
        return
      }
      if (event.type === 'cascadeStep' && event.phase === 'start') {
        // 강조 구간: 지금 곱해지는 배수를 한 번 튀게 한다(프리스핀이면 이월된 배수가 이 당첨에 곱해진다는 표시).
        setView((v) => ({
          ...v,
          multiplier: event.multiplier,
          atMax: event.multiplier >= (ladder[ladder.length - 1] ?? 1),
          pulse: v.pulse + 1,
        }))
        return
      }
      if (event.type !== 'boxTurn') return
      if (event.phase === 'end') {
        const state = turnBandState(event.turns, ladder, true, lapEvery)
        setView((v) => ({ ...v, ...state, stars: event.stars, pulse: state.multiplier !== v.multiplier ? v.pulse + 1 : v.pulse }))
        return
      }
      if (event.phase === 'keys') {
        setView((v) => ({ ...v, lapFilled: 0, keyPulse: v.keyPulse + 1, stars: event.stars }))
      }
    },
    [enabled, ladder, scatter, lapEvery],
  )

  // 띠 높이: 판의 맨 아래 칸 바로 밑. 창 크기가 바뀌면 다시 잰다.
  useEffect(() => {
    const container = containerRef.current
    if (!enabled || !rendererReady || container === null) return
    const rows = math?.rows ?? 5
    const measure = (): void => {
      try {
        const cell = slotRendererRef.current?.getCellRect(0, rows - 1)
        const canvas = container.querySelector('canvas')
        const stage = container.parentElement
        if (cell && canvas && stage) {
          const offset = canvas.getBoundingClientRect().top - stage.getBoundingClientRect().top
          setTop(Math.round(offset + cell.y + cell.h + BAND_GAP_PX))
        }
      } catch {
        /* 렌더러가 아직 준비되지 않았다 — 다음 리사이즈에 다시 잰다 */
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [enabled, rendererReady, math, slotRendererRef, containerRef])

  return { enabled, view, top, handleEvent }
}

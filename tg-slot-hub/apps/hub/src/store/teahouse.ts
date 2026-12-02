/**
 * 카드 판(poker-tea-house) 표시용 진행 — 렌더러 카드 공개 이벤트(`dealFlip`·`dealMark`·`dealTease`·`dealSqueeze`)를 접은 값.
 *
 * 결과·잔액은 여기서 만들지 않는다(서버 권위). 족보 띠가 «이번 딜에 켜진 족보와 개수»를, 받침 안내가 «스캐터 몇 장 공개»를 읽는다.
 * 엎기 물결(`dealFlip cover`)이 오면 새 딜이라 비운다.
 */
import { create } from 'zustand'
import type { RendererEvent } from '@tgslot/renderer'
import type { HandRank } from '@tgslot/slot-engine'
import { parseDealMark } from '../lib/dealDirector'

export interface TeaHouseView {
  /** 이번 딜에 켜진 족보와 줄 수. */
  lit: Partial<Record<HandRank, number>>
  /** 마지막으로 켜진 족보(띠 칸 팝 애니메이션 키). */
  pop: { hand: HandRank; key: number } | null
  /** 이번 딜에 공개된 스캐터(금테) 수. */
  goldSeen: number
  scatterTease: boolean
  squeezing: boolean
}

export const EMPTY_TEAHOUSE_VIEW: TeaHouseView = { lit: {}, pop: null, goldSeen: 0, scatterTease: false, squeezing: false }

type DealEvent = Extract<RendererEvent, { type: 'dealFlip' | 'dealMark' | 'dealTease' | 'dealSqueeze' }>

export function isDealEvent(event: RendererEvent): event is DealEvent {
  return event.type === 'dealFlip' || event.type === 'dealMark' || event.type === 'dealTease' || event.type === 'dealSqueeze'
}

/** 순수 접기. 같은 이벤트 열이면 같은 결과다. */
export function reduceTeaHouse(view: TeaHouseView, event: DealEvent): TeaHouseView {
  switch (event.type) {
    case 'dealFlip':
      if (event.phase === 'cover') return { ...EMPTY_TEAHOUSE_VIEW, pop: view.pop }
      return event.gold ? { ...view, goldSeen: view.goldSeen + 1 } : view
    case 'dealMark': {
      const mark = parseDealMark(event.key)
      if (mark === null) return view
      return {
        ...view,
        lit: { ...view.lit, [mark.hand]: (view.lit[mark.hand] ?? 0) + 1 },
        pop: { hand: mark.hand, key: (view.pop?.key ?? 0) + 1 },
      }
    }
    case 'dealTease':
      return event.kind === 'scatter' ? { ...view, scatterTease: event.phase === 'start' } : view
    case 'dealSqueeze':
      return { ...view, squeezing: event.phase !== 'end' }
  }
}

interface TeaHouseStore {
  view: TeaHouseView
  apply: (event: DealEvent) => void
  reset: () => void
}

export const useTeaHouseStore = create<TeaHouseStore>((set) => ({
  view: EMPTY_TEAHOUSE_VIEW,
  apply: (event) => set((state) => ({ view: reduceTeaHouse(state.view, event) })),
  reset: () => set({ view: EMPTY_TEAHOUSE_VIEW }),
}))

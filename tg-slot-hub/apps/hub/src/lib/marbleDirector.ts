/**
 * 구슬 오락실(핀 판) 연출 디렉터 — 렌더러 이벤트를 «무슨 소리를 낼지», «당첨을 축하할지»로 옮기는 순수 함수.
 * 소리 자체는 `arcadeSfx.ts`가 낸다. 여기서는 규칙만 정한다(기획서 §7-2·§9-1).
 *
 * - 핀 틱은 전역 40ms 간격 제한(한 판 최대 30번 + 폭포 50번이 귀를 피곤하게 한다).
 * - 구슬이 여럿 날면(폭포) 선두 구슬만 핀 틱, 나머지는 황금 핀·착지만. 터보는 황금 핀·착지만.
 * - 0칸 착지는 낮은 «툭» — 딱지 붙은 구슬이 0칸에 들어도 같은 소리(헛 기대를 소리로 키우지 않는다).
 * - 본전 판(유료 판 합이 정확히 베팅 1배)은 당첨 단계 소리·롤업 없이 숫자만.
 */
import type { RendererEvent } from '@tgslot/renderer'

export type MarbleEvent = Extract<
  RendererEvent,
  { type: 'pegLight' | 'marbleLaunch' | 'marbleHit' | 'marbleSlow' | 'marbleLand' | 'marbleTease' }
>

export function isMarbleEvent(event: RendererEvent): event is MarbleEvent {
  return (
    event.type === 'pegLight' ||
    event.type === 'marbleLaunch' ||
    event.type === 'marbleHit' ||
    event.type === 'marbleSlow' ||
    event.type === 'marbleLand' ||
    event.type === 'marbleTease'
  )
}

/** 유료 판에서 합이 정확히 베팅 1배인가 — 적중의 절반이 본전이라 이것까지 축하하면 «딴 것처럼» 들린다. */
export function isBreakEvenDrop(totalWin: number, totalBet: number, paid: boolean): boolean {
  return paid && totalBet > 0 && totalWin === totalBet
}

export type MarbleCue =
  | { kind: 'pinTick'; row: number }
  | { kind: 'goldPin'; row: number; multiplier: number }
  | { kind: 'launch'; star: boolean }
  | { kind: 'pegLight'; index: number; falls: boolean }
  | { kind: 'teaseStart'; durationMs: number }
  | { kind: 'teaseEnd'; outcome: 'hit' | 'miss' | null }
  | { kind: 'land'; tier: 'zero' | 'coin' | 'medal'; index: number }
  | { kind: 'slow'; phase: 'start' | 'end' }

/** 핀 틱 사이 최소 간격(ms). */
export const PIN_TICK_GAP_MS = 40

export interface MarbleCueContext {
  speed: 'normal' | 'quick' | 'turbo'
  nowMs: number
}

/** 이벤트 하나 → 소리 신호 하나(또는 없음). 상태는 핀 틱 간격 하나뿐이라 게임마다 하나 만들어 쓴다. */
export function createMarbleCueGate(minGapMs = PIN_TICK_GAP_MS): {
  cueFor(event: MarbleEvent, context: MarbleCueContext): MarbleCue | null
  reset(): void
} {
  let lastTickAt = Number.NEGATIVE_INFINITY
  return {
    cueFor(event, context) {
      switch (event.type) {
        case 'marbleHit': {
          if (event.gold) return { kind: 'goldPin', row: event.row, multiplier: event.multiplier }
          if (context.speed === 'turbo' || !event.lead) return null
          if (context.nowMs - lastTickAt < minGapMs) return null
          lastTickAt = context.nowMs
          return { kind: 'pinTick', row: event.row }
        }
        case 'marbleLaunch':
          return { kind: 'launch', star: event.star }
        case 'pegLight':
          return { kind: 'pegLight', index: event.index, falls: event.falls }
        case 'marbleTease':
          return event.phase === 'start'
            ? { kind: 'teaseStart', durationMs: event.durationMs ?? 0 }
            : { kind: 'teaseEnd', outcome: event.outcome ?? null }
        case 'marbleLand':
          return { kind: 'land', tier: event.value <= 0 ? 'zero' : event.value >= 16 ? 'medal' : 'coin', index: event.index }
        case 'marbleSlow':
          return { kind: 'slow', phase: event.phase }
        default:
          return null
      }
    },
    reset() {
      lastTickAt = Number.NEGATIVE_INFINITY
    },
  }
}

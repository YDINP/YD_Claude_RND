/**
 * 카드 판 공개 이벤트 → 소리 신호. 음색은 `audioTeahouse.ts`(`teahouse` 프리셋)가 낸다.
 * 스캐터 감속은 기존 기대 연출 소리(상승음·심장박동·적중음)를 그대로 쓰고, 나머지는 종이·찻잔·펠트 소리다.
 * 표는 docs/PLAN_poker-tea-house.md §17-3 / §9-1(GameScreen은 이 함수 하나만 부른다).
 */
import type { RendererEvent } from '@tgslot/renderer'
import {
  playAnticipationHit,
  playTeahouseFlip,
  playTeahouseHand,
  playTeahouseLineTease,
  playTeahouseRipple,
  playTeahouseSqueeze,
  startAnticipation,
  stopAnticipation,
} from './audio'
import { teahouseHandTier } from './audioTeahouse'

type DealEvent = Extract<RendererEvent, { type: 'dealFlip' | 'dealMark' | 'dealTease' | 'dealSqueeze' }>

export function playTeahouseCue(event: DealEvent): void {
  switch (event.type) {
    case 'dealFlip':
      if (event.phase === 'cover') playTeahouseRipple()
      else playTeahouseFlip(event.cell, event.gold)
      return
    case 'dealMark': {
      const hand = event.key.split(':')[1] ?? ''
      playTeahouseHand(teahouseHandTier(hand))
      return
    }
    case 'dealSqueeze':
      playTeahouseSqueeze(event.phase)
      return
    case 'dealTease':
      if (event.kind === 'line') {
        if (event.phase === 'start') playTeahouseLineTease()
        return
      }
      if (event.phase === 'start') {
        startAnticipation(event.durationMs ?? 0)
        return
      }
      stopAnticipation(event.outcome === 'miss')
      if (event.outcome === 'hit') playAnticipationHit()
  }
}

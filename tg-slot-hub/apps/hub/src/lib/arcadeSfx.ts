/**
 * 구슬 오락실 이벤트 → 효과음. «언제 무슨 소리를»은 `marbleDirector.ts`의 신호(MarbleCue)가 정하고, 이 파일은 그 신호를 소리로 바꾼다.
 *
 * 음색은 `audioArcade.ts`의 `arcade` 프리셋(펄스파 핀 음계·메달 쏟아짐, 기획서 §9-1)이다.
 * 스캐터 지연(teaseStart/End)은 공용 기대 연출을 쓰고, 그 라이저 음색을 `arcade` 레시피가 낸다.
 */
import { createMarbleCueGate, type MarbleCue, type MarbleEvent } from './marbleDirector'
import {
  playAnticipationHit,
  playArcadeGoldPin,
  playArcadeLand,
  playArcadeLaunch,
  playArcadePegLight,
  playArcadePinTick,
  startAnticipation,
  stopAnticipation,
} from './audio'

const gate = createMarbleCueGate()

/** 게임을 나가거나 새 판이 시작될 때 핀 틱 간격 기억을 비운다. */
export function resetArcadeSfx(): void {
  gate.reset()
}

export function playMarbleCue(cue: MarbleCue): void {
  switch (cue.kind) {
    case 'pinTick':
      playArcadePinTick(cue.row)
      return
    case 'goldPin':
      playArcadeGoldPin(cue.row, cue.multiplier)
      return
    case 'launch':
      playArcadeLaunch(cue.star)
      return
    case 'pegLight':
      playArcadePegLight(cue.index, cue.falls)
      return
    case 'teaseStart':
      startAnticipation(cue.durationMs)
      return
    case 'teaseEnd':
      stopAnticipation(cue.outcome === 'miss')
      if (cue.outcome === 'hit') playAnticipationHit()
      return
    case 'land':
      playArcadeLand(cue.tier)
      return
    default:
  }
}

/** 렌더러 이벤트 하나를 소리로. 속도(터보면 핀 틱 생략)는 허브가 넘긴다. */
export function playMarbleEventSound(event: MarbleEvent, speed: 'normal' | 'quick' | 'turbo'): void {
  const cue = gate.cueFor(event, { speed, nowMs: performance.now() })
  if (cue !== null) playMarbleCue(cue)
}

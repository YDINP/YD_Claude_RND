/**
 * 장난감 상자 이벤트 → 효과음. 렌더러 `boxTurn` 이벤트 하나가 어떤 소리를 부르는지가 이 한 파일에 있다.
 * 소리 자체는 `audioToyBox.ts`가 만들고 `audio.ts`가 내보낸다. 여기서는 «언제 어느 소리를»만 정한다.
 * 당첨 강조·빠짐·낙하·배수 오름은 `cascadeStep`이 이미 `audio.ts`의 공용 연쇄 소리(toybox 분기)로 낸다.
 */
import type { RendererEvent } from '@tgslot/renderer'
import { playToyKey, playToyLap, playToyLid, playToyMax, playToyScatter, playToyTease, playToyTurn } from './audio'

/** 판 설정(math.json): 한 바퀴 회전 수(`cascade.turn.lap.every`)와 배수 사다리 끝 값. 없으면 4 · 10. */
export interface ToyBoxSfxConfig {
  lapEvery?: number | undefined
  maxMultiplier?: number | undefined
}

/** 한 바퀴 진행 칸 수: 회전 수를 `every`로 나눈 나머지(0이면 한 바퀴 완성 = `every`칸). 회전이 없으면 0. */
export function lapFilled(turns: number, every = 4): number {
  if (turns <= 0) return 0
  const size = Math.max(1, every)
  return turns % size === 0 ? size : turns % size
}

/** 열 하나(`reel`)에 착지한 스캐터 수. */
export function starsInReel(grid: readonly (readonly string[])[] | undefined, scatter: string | undefined, reel: number): number {
  if (grid === undefined || scatter === undefined) return 0
  let count = 0
  for (const line of grid) if (line[reel] === scatter) count += 1
  return count
}

/** 릴이 멈출 때: 그 열에 스캐터가 내려앉았으면 «뽀잉»을 한 번 낸다(서버 판 그대로, 꾸민 니어미스 없음). */
export function playToyBoxReelStop(grid: readonly (readonly string[])[] | undefined, scatter: string | undefined, reel: number): void {
  if (starsInReel(grid, scatter, reel) > 0) playToyScatter()
}

export function playToyBoxEventSound(event: RendererEvent, config: ToyBoxSfxConfig = {}): void {
  if (event.type !== 'boxTurn') return
  switch (event.phase) {
    case 'rattle':
    case 'tease':
      playToyTease()
      return
    case 'start':
      playToyTurn('start')
      return
    case 'end': {
      playToyTurn('end')
      const filled = lapFilled(event.turns, config.lapEvery)
      if (filled > 0) playToyLap(filled)
      if (event.multiplier >= (config.maxMultiplier ?? 10)) playToyMax()
      return
    }
    case 'lid':
      playToyLid()
      return
    case 'keys':
      playToyKey()
  }
}

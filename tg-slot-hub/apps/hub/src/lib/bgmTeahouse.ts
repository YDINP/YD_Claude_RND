/**
 * poker-tea-house 배경음(`teahouse`): 비 오는 오후 찻집의 느린 피아노 트리오 발라드.
 * D♭ 장조, 66bpm, 8분 스윙. 피아노(선율·코드) + 뜯는 콘트라베이스 + 브러시 쓸기 + 빗소리 층(잡음 + 드문 물방울).
 * 프리 딜(free)은 82bpm(×1.25), 같은 조. 브러시가 라이드로 바뀌고 높은 피아노 대선율이 얹힌다.
 * 악보 데이터만 있다. 소리는 `bgmVoices.ts`의 `TEAHOUSE_KIT`가 낸다.
 */
import type { BgmStyle } from './bgm'

type Step = BgmStyle['keys'][number][number]
type ArpStep = BgmStyle['arp'][number][number]
type BassStep = BgmStyle['bass'][number][number]
type PercStep = BgmStyle['freePerc'][number]

const s = (beat: number, dur: number, vel?: number, n?: number): Step => ({ beat, dur, vel, n })
const a = (beat: number, idx: number, dur: number, vel?: number): ArpStep => ({ beat, idx, dur, vel })
const bs = (beat: number, deg: BassStep['deg'], dur: number, vel?: number): BassStep => ({ beat, deg, dur, vel })
const p = (beat: number, role: PercStep['role'], vel: number, midi?: number): PercStep => ({ beat, role, vel, midi })
const beats = (list: readonly number[], role: PercStep['role'], vel: number): PercStep[] => list.map((b) => p(b, role, vel))

export const TEAHOUSE: BgmStyle = {
  seed: 83,
  bpm: 66,
  swing: 0.22,
  humanize: 0.02,
  strum: 0.04,
  key: 61,
  scale: [0, 2, 4, 5, 7, 9, 11],
  progression: [
    'Db:maj7', 'Bb:m7', 'Gb:maj7', 'Ab:7', 'Db:maj7', 'F:m7', 'Gb:maj7', 'Ab:7',
    'Bb:m7', 'Eb:m7', 'Ab:7', 'Db:maj7', 'Gb:maj7', 'Ab:7', 'Db:maj7', 'Db:6',
    'Gb:maj7', 'Ab:7', 'Db:maj7', 'Bb:m7', 'Eb:m7', 'Ab:7', 'Db:maj7', 'F:m7',
    'Bb:m7', 'Eb:m7', 'Gb:maj7', 'Ab:7', 'Db:maj7', 'Gb:maj7', 'Ab:7', 'Db:6',
  ],
  padLo: 49,
  keysLo: 56,
  arpLo: 61,
  bassLo: 37,
  freeArpShift: 0,
  freeTempo: 1.25,
  lead: {
    lo: 68,
    hi: 82,
    rest: 0.35,
    cells: [
      [s(0, 1.5), s(1.5, 0.5), s(2, 2)],
      [s(0.5, 1), s(1.5, 1), s(3, 1)],
      [s(0, 3)],
      [s(1, 1.5), s(2.5, 1.5)],
    ],
  },
  keys: [
    [s(0, 2, 0.34, 3), s(2.5, 1.5, 0.3, 3)],
    [s(0.5, 1.5, 0.32, 3), s(2, 2, 0.3, 3)],
    [s(0, 4, 0.3, 4)],
  ],
  arp: [
    [a(0, 0, 0.5, 0.4), a(1, 2, 0.5, 0.34), a(2, 3, 0.5, 0.38), a(3, 1, 0.5, 0.32)],
    [a(0.5, 1, 0.5, 0.36), a(1.5, 3, 0.5, 0.34), a(3, 2, 0.5, 0.32)],
    [a(0, 2, 0.5, 0.38), a(2, 4, 0.5, 0.34)],
  ],
  bass: [
    [bs(0, 'r', 1.8, 0.7), bs(2, '5', 1.8, 0.55)],
    [bs(0, 'r', 1.4, 0.7), bs(2, '3', 0.9, 0.5), bs(3, '5', 0.9, 0.52)],
    [bs(0, 'r', 3.6, 0.66)],
  ],
  perc: [
    [...beats([1, 3], 'snare', 0.14), ...beats([0, 2], 'shaker', 0.1)],
    [...beats([1, 3], 'snare', 0.18), ...beats([0, 1, 2, 3], 'shaker', 0.1), ...beats([1.7, 3.7], 'tick', 0.22)],
    [...beats([0.5, 1, 1.5, 2.5, 3, 3.5], 'snare', 0.16), ...beats([0, 1, 2, 3], 'shaker', 0.12)],
  ],
  freePerc: [
    ...beats([0, 1, 2, 3], 'hat', 0.2),
    ...beats([0.67, 1.67, 2.67, 3.67], 'hat', 0.14),
    ...beats([1, 3], 'snare', 0.12),
    ...beats([0.4, 2.4], 'tick', 0.2),
  ],
  counter: {
    lo: 76,
    patterns: [
      [a(0.5, 3, 0.5, 0.42), a(1.5, 4, 0.5, 0.36), a(3, 3, 0.5, 0.4)],
      [a(0, 4, 0.5, 0.4), a(2, 3, 0.5, 0.38), a(3.5, 4, 0.5, 0.34)],
    ],
  },
}

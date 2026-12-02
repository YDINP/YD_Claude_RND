/**
 * marble-arcade 배경음(`arcade`): 8비트 칩튠풍 오락실 루프.
 * C 장조 펜타토닉, 128bpm, 곧은 8분. 사각파(듀티 25%) 리드 + 삼각파 베이스 + 8분 사각파 아르페지오 + 짧은 노이즈 하이햇.
 * 구슬 폭포(free)는 144bpm으로 빨라지고 아르페지오가 한 옥타브 위로 올라가며 사각파 대선율(리드보다 한 옥타브 위)이 얹힌다.
 * 악보 데이터만 있다. 소리는 `bgmVoices.ts`의 `ARCADE_KIT`가 낸다.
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
/** 8분 아르페지오: 화음 구성음 인덱스 8개를 한 마디에 깐다. */
const arp8 = (idxs: readonly number[], vel = 0.4): ArpStep[] => idxs.map((idx, i) => a(i * 0.5, idx, 0.45, i % 2 === 0 ? vel + 0.12 : vel))

export const ARCADE: BgmStyle = {
  seed: 83,
  bpm: 128,
  swing: 0,
  humanize: 0.003,
  strum: 0,
  key: 60,
  scale: [0, 2, 4, 7, 9],
  progression: [
    'C', 'A:m', 'F', 'G', 'C', 'A:m', 'F', 'G',
    'C', 'E:m', 'F', 'G', 'A:m', 'F', 'G', 'C',
    'F', 'G', 'E:m', 'A:m', 'F', 'G', 'C', 'C:sus',
    'C', 'A:m', 'F', 'G', 'F', 'G', 'C', 'G',
  ],
  padLo: 55,
  keysLo: 60,
  arpLo: 67,
  bassLo: 36,
  freeArpShift: 12,
  freeTempo: 144 / 128,
  lead: {
    lo: 72,
    hi: 84,
    rest: 0.18,
    cells: [
      [s(0, 0.5), s(0.5, 0.5), s(1, 1), s(2, 0.5), s(2.5, 1.5)],
      [s(0, 0.75), s(0.75, 0.75), s(1.5, 0.5), s(2, 2)],
      [s(0.5, 0.5), s(1, 0.5), s(1.5, 0.5), s(2, 1), s(3, 1)],
      [s(0, 1), s(1, 0.5), s(1.5, 0.5), s(2.5, 0.5), s(3, 1)],
      [s(0, 0.5), s(0.5, 0.5), s(1, 0.5), s(1.5, 0.5), s(2, 2)],
    ],
  },
  keys: [
    [s(0, 0.5, 0.24, 3), s(2, 0.5, 0.22, 3)],
    [s(0.5, 0.5, 0.24, 3), s(2.5, 0.5, 0.22, 3)],
  ],
  arp: [
    arp8([0, 2, 1, 3, 2, 4, 3, 2]),
    arp8([0, 1, 2, 3, 4, 3, 2, 1]),
    arp8([3, 2, 1, 2, 3, 4, 5, 4]),
  ],
  bass: [
    [bs(0, 'r', 0.45, 0.7), bs(0.5, 'o', 0.45, 0.55), bs(1, 'r', 0.45, 0.65), bs(1.5, 'o', 0.45, 0.55), bs(2, 'r', 0.45, 0.65), bs(2.5, 'o', 0.45, 0.55), bs(3, '5', 0.45, 0.6), bs(3.5, 'o', 0.45, 0.55)],
    [bs(0, 'r', 0.45, 0.7), bs(0.5, 'r', 0.45, 0.5), bs(1, 'o', 0.45, 0.6), bs(1.5, 'r', 0.45, 0.5), bs(2, '5', 0.45, 0.65), bs(2.5, '5', 0.45, 0.5), bs(3, 'o', 0.45, 0.6), bs(3.5, 'a', 0.45, 0.5)],
  ],
  perc: [
    [...beats([0.5, 1.5, 2.5, 3.5], 'hat', 0.2)],
    [...beats([0.5, 1.5, 2.5, 3.5], 'hat', 0.22), ...beats([1, 3], 'snare', 0.2)],
    [...beats([0.5, 1.5, 2.5, 3.25, 3.75], 'hat', 0.22), ...beats([1, 3, 3.5], 'snare', 0.2)],
  ],
  freePerc: [
    ...beats([0, 2, 2.5], 'kick', 0.36),
    ...beats([1, 3], 'snare', 0.32),
    ...beats([0.25, 0.5, 0.75, 1.25, 1.5, 1.75, 2.25, 2.75, 3.25, 3.5, 3.75], 'hat', 0.2),
  ],
  counter: {
    lo: 79,
    patterns: [
      [a(0, 2, 0.25, 0.5), a(0.5, 3, 0.25, 0.45), a(1, 2, 0.25, 0.45), a(1.5, 1, 0.25, 0.4), a(2, 3, 0.25, 0.5), a(2.5, 4, 0.25, 0.45), a(3, 3, 0.25, 0.45), a(3.5, 2, 0.25, 0.4)],
      [a(0.5, 3, 0.25, 0.45), a(1, 4, 0.25, 0.45), a(1.5, 3, 0.25, 0.4), a(2.5, 2, 0.25, 0.45), a(3, 3, 0.25, 0.45), a(3.5, 4, 0.25, 0.5)],
    ],
  },
}

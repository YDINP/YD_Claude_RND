/**
 * turning-toy-box 배경음(`toybox`): 장난감 방의 왈츠.
 * 3/4박 100bpm(4분음표), B♭ 장조. 토이 피아노 선율 + 펠트 피아노 쿵짝짝 + 고무줄 저음 + 나무 블록·셰이커.
 * 시퀀서의 한 마디는 4박이라, 박 한 칸을 «점4분음표»(4분음표 1.5개)로 잡아 한 마디에 3/4박 두 마디(4분음표 6개)를 담는다.
 * 그래서 bpm은 100 × 2/3 = 66.67이고, 4분음표 위치는 0·2/3·4/3·2·8/3·10/3박이다. 흔들림은 쓰지 않는다(swing 0).
 * 프리스핀(free)은 두 반음 위(C 장조)로 올라가고 8분 래칫 리듬과 높은 토이 피아노 대선율이 얹힌다.
 * 악보 데이터만 있다. 소리는 `bgmVoices.ts`의 `TOYBOX_KIT`가 낸다.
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

/** 4분음표 한 칸(박 단위). 한 마디 = 점4분음표 4박 = 4분음표 6개 = 3/4박 두 마디. */
export const TOYBOX_Q = 2 / 3
const Q = TOYBOX_Q
const q = (n: number): number => n * Q

/** 3/4박 두 마디의 첫 4분음표(쿵) 위치와 나머지(짝) 위치. */
const DOWN = [0, 3 * Q] as const
const UP = [Q, 2 * Q, 4 * Q, 5 * Q] as const

export const TOYBOX: BgmStyle = {
  seed: 71,
  bpm: 100 * (2 / 3),
  swing: 0,
  humanize: 0.01,
  strum: 0.02,
  key: 58,
  scale: [0, 2, 4, 5, 7, 9, 11],
  progression: [
    'Bb:', 'Bb:', 'F:', 'Bb:', 'Eb:', 'Bb:', 'F:7', 'Bb:',
    'G:m', 'C:m', 'F:', 'Bb:', 'Eb:', 'F:', 'D:m', 'F:7',
    'Bb:6', 'Eb:', 'F:', 'G:m', 'C:m', 'F:7', 'Bb:', 'F:',
    'Eb:', 'Bb:', 'C:m7', 'F:7', 'D:m', 'G:m', 'F:7', 'Bb:',
  ],
  padLo: 46,
  keysLo: 58,
  arpLo: 67,
  bassLo: 34,
  freeArpShift: 12,
  freeTempo: 1.04,
  freeKeyShift: 2,
  lead: {
    lo: 79,
    hi: 91,
    rest: 0.25,
    cells: [
      [s(0, q(3)), s(q(3), q(1)), s(q(4), q(2))],
      [s(0, q(1)), s(q(1), q(1)), s(q(2), q(1)), s(q(3), q(3))],
      [s(q(1), q(2)), s(q(3), q(1)), s(q(4), q(1)), s(q(5), q(1))],
      [s(0, q(2)), s(q(2), q(1)), s(q(3), q(3))],
      [s(0, q(1)), s(q(2), q(1)), s(q(3), q(2)), s(q(5), q(1))],
    ],
  },
  // 펠트 피아노: 쿵짝짝. 4분음표 둘째·셋째에 화음을 짧게 친다.
  keys: [
    [s(UP[0], q(1) * 0.8, 0.5, 3), s(UP[1], q(1) * 0.8, 0.42, 3), s(UP[2], q(1) * 0.8, 0.5, 3), s(UP[3], q(1) * 0.8, 0.42, 3)],
    [s(UP[0], q(1) * 0.8, 0.46, 2), s(UP[1], q(1) * 0.8, 0.4, 3), s(UP[2], q(1) * 0.8, 0.46, 2), s(UP[3], q(1) * 0.8, 0.4, 3)],
  ],
  // 높은 토이 피아노 장식음.
  arp: [
    [a(q(1.5), 2, q(0.5), 0.4), a(q(2.5), 3, q(0.5), 0.34), a(q(4.5), 2, q(0.5), 0.4), a(q(5.5), 4, q(0.5), 0.34)],
    [a(q(1), 3, q(0.5), 0.4), a(q(2), 4, q(0.5), 0.34), a(q(4), 3, q(0.5), 0.4), a(q(5), 2, q(0.5), 0.34)],
    [a(q(2.5), 4, q(0.5), 0.36), a(q(5.5), 3, q(0.5), 0.34)],
  ],
  // 고무줄 저음: 쿵 자리에 근음, 두 번째 마디 쿵에 5도.
  bass: [
    [bs(DOWN[0], 'r', q(2.5), 0.7), bs(DOWN[1], '5', q(2.5), 0.6)],
    [bs(DOWN[0], 'r', q(1.5), 0.7), bs(DOWN[1], 'r', q(1.5), 0.6), bs(q(5), 'o', q(0.8), 0.45)],
  ],
  perc: [
    [...DOWN.map((b) => p(b, 'wood', 0.3)), ...UP.map((b) => p(b, 'shaker', 0.2))],
    [...DOWN.map((b) => p(b, 'wood', 0.34)), ...UP.map((b) => p(b, 'shaker', 0.24)), p(q(2.5), 'shaker', 0.14), p(q(5.5), 'shaker', 0.14)],
    [...DOWN.map((b) => p(b, 'wood', 0.36)), ...UP.map((b) => p(b, 'shaker', 0.26)), p(q(4.5), 'shaker', 0.2), p(q(5.5), 'shaker', 0.24)],
  ],
  // 프리스핀: 4분음표를 둘로 쪼갠 8분 래칫.
  freePerc: [...Array.from({ length: 12 }, (_, i) => p(q(i / 2), 'hat', i % 2 === 0 ? 0.24 : 0.16)), ...DOWN.map((b) => p(b, 'wood', 0.36))],
  counter: {
    lo: 67,
    patterns: [
      [a(q(1), 2, q(1), 0.5), a(q(2), 4, q(1), 0.46), a(q(4), 3, q(1), 0.5), a(q(5), 5, q(1), 0.46)],
      [a(q(1.5), 3, q(0.5), 0.5), a(q(2.5), 4, q(0.5), 0.46), a(q(4.5), 2, q(0.5), 0.5), a(q(5.5), 4, q(0.5), 0.46)],
    ],
  },
}

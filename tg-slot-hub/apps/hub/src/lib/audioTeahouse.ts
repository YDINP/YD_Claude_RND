/**
 * poker-tea-house 전용 효과음(`teahouse` 프리셋). 비 오는 오후의 찻집: 종이 카드·펠트·도자기 찻잔·찻주전자 김·느린 피아노.
 *
 * 얼굴 소리는 «쪼기»(마지막 카드를 천천히 여는 종이 마찰 → 틱 → 정적)와 도자기 «팅»이다.
 * 도자기 배음은 비정수(1 · 2.32 · 4.25배)라 정수 배음 종·글로켄·유리(clockwork)와 갈린다.
 * `audio.ts`가 가진 합성 재료를 `createTeahouseAudio(kit)`로 넘겨받는다(값 import 없음 → 순환 의존 없음).
 * 기본 레시피(`recipe`)는 다른 프리셋과 같은 표에 꽂히고, 카드 판 전용 소리(`cues`)는 `audio.ts`가 위임으로 내보낸다.
 */
import type { WinTier } from '@tgslot/renderer'
import type { Recipe, ToneOpts } from './audio'

interface NoiseOpts {
  at?: number
  dur: number
  vol: number
  filter: BiquadFilterType
  freq: number
  q?: number
  sweepTo?: number
}

export interface TeahouseKit {
  tone(c: AudioContext, o: ToneOpts): void
  noise(c: AudioContext, o: NoiseOpts): void
  live(): AudioContext | null
  duck(seconds: number): void
  noiseLoop(
    c: AudioContext,
    out: AudioNode,
    filter: BiquadFilterType,
    freq: number,
    q: number,
    vol: number,
  ): { src: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode } | null
}

/** D♭ 장조 펜타토닉 한 옥타브 반(D♭4~A♭5). bell(C)·western(E)·garden(F)보다 반음 낮고 따뜻하다. */
export const TEAHOUSE_SCALE = [277.18, 311.13, 349.23, 415.3, 466.16, 554.37, 622.25, 698.46, 830.61] as const

/** 족보 등급: 찻잔 «팅» 음 수가 달라진다. 트리플·원페어·투페어는 소리가 없다. */
export type TeahouseHandTier = 'quiet' | 'low' | 'high'

/** 줄 표식 키 `hand:<족보>:<줄>`에서 소리 등급을 고른다. 베팅 미만 족보(트리플 이하)는 무음. */
export function teahouseHandTier(hand: string): TeahouseHandTier {
  if (hand === 'straight' || hand === 'flush' || hand === 'fullHouse') return 'low'
  if (hand === 'quads' || hand === 'straightFlush' || hand === 'royal' || hand === 'five') return 'high'
  return 'quiet'
}

export interface TeahouseCues {
  /** 딜마다 한 번: 카드 리플 «촤르륵». */
  ripple(c: AudioContext): void
  /** 칸 하나가 앞면이 된다: 종이 «탁». 칸마다 음높이가 ±3% 고정 흔들림, 금테면 뚜껑 «딸깍» + 반짝. */
  flip(c: AudioContext, cell: number, gold: boolean): void
  /** 상이 난 줄 완성: 족보 등급별 찻잔 «팅». */
  hand(c: AudioContext, tier: TeahouseHandTier): void
  /** 세로줄·가로줄 예고: 펠트 «스윽». */
  lineTease(c: AudioContext): void
  /** 마지막 카드 쪼기: 시작 = 종이 긁힘, 무늬 = «틱», 숫자 직전 = 정적(배경음 덕킹). */
  squeeze(c: AudioContext, phase: 'start' | 'suit' | 'rank' | 'end', durationMs?: number): void
  /** 프리 딜 진입: 주전자 김 «피이—» + 패드 상승. */
  steam(c: AudioContext): void
  /** 덱 얇아짐: 짧은 리플 + «툭». */
  deckThin(c: AudioContext): void
  /** 배수 사다리 한 칸 상승(step 1..6). 높은 단계는 한 옥타브 위 + 찻잔. */
  ladder(c: AudioContext, step: number): void
  /** 재트리거: 주전자 김 짧게 + 찻잔 3음. */
  retrigger(c: AudioContext): void
}

export interface TeahouseAudio {
  recipe: Recipe
  cues: TeahouseCues
}

/** 칸 번호로 고정되는 -1..1 값(같은 칸은 늘 같은 흔들림). */
function cellJitter(cell: number): number {
  const x = Math.sin((cell + 1) * 12.9898) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}

/** 도자기 배음 비(기음, 2.32, 4.25). 정수 배음과 갈린다. */
const PORCELAIN = [
  [1, 1, 0.35],
  [2.32, 0.5, 0.22],
  [4.25, 0.2, 0.1],
] as const

export function createTeahouseAudio(kit: TeahouseKit): TeahouseAudio {
  const { tone, noise } = kit
  const S = TEAHOUSE_SCALE

  // ── 음색 ────────────────────────────────────────────────

  /** 찻잔 «팅»: 비정수 배음 사인 묶음이 빠르게 사라진다. */
  const cup = (c: AudioContext, f: number, at: number, vol: number, ring = 1): void => {
    for (const [ratio, amp, dur] of PORCELAIN) {
      const pf = f * ratio
      if (pf > 9000) continue
      tone(c, { freq: pf, at, dur: dur * ring * 2, vol: vol * amp, type: 'sine', attack: 0.001 })
    }
    noise(c, { at, dur: 0.006, vol: vol * 0.1, filter: 'bandpass', freq: 5200, q: 2 })
  }

  /** 피아노(해머 FM 흉내): 기음 + 2배음 + 짧은 해머 잡음. 빠르게 사그라든다. */
  const piano = (c: AudioContext, f: number, at: number, vol: number, dur = 0.9): void => {
    tone(c, { freq: f, at, dur, vol: vol * 0.7, type: 'triangle', attack: 0.004, lp: 3200, lpTo: 600 })
    tone(c, { freq: f * 2, at, dur: dur * 0.5, vol: vol * 0.22, type: 'sine', attack: 0.002 })
    noise(c, { at, dur: 0.012, vol: vol * 0.16, filter: 'lowpass', freq: 1800, q: 0.8 })
  }

  /** 종이 «탁»: 2.8kHz 대역 잡음 30ms + 180Hz 몸통 쿵 20ms. */
  const slap = (c: AudioContext, at: number, vol: number, pitch = 1): void => {
    noise(c, { at, dur: 0.03, vol: 0.4 * vol, filter: 'bandpass', freq: 2800 * pitch, q: 1.1 })
    tone(c, { freq: 180 * pitch, slideTo: 120 * pitch, at, dur: 0.02, vol: 0.28 * vol, type: 'sine', attack: 0.001 })
  }

  /** 카드 리플: 아주 짧은 잡음 틱 n개, 간격 12ms, 끝으로 갈수록 낮게(대역 하한 800Hz — n이 커도 주파수가 음수가 되지 않게). */
  const riffle = (c: AudioContext, at: number, vol: number, n = 12): void => {
    for (let i = 0; i < n; i += 1) {
      noise(c, { at: at + i * 0.012, dur: 0.008, vol: (0.16 - i * 0.004) * vol, filter: 'bandpass', freq: Math.max(800, 5000 - i * 220), q: 1.6 })
    }
  }

  /** 주전자 김: 사인 글라이드 900→1800Hz + 숨소리 잡음. */
  const steamWhistle = (c: AudioContext, at: number, dur: number, vol: number): void => {
    tone(c, { freq: 900, slideTo: 1800, at, dur, vol: 0.1 * vol, type: 'sine', attack: dur * 0.3 })
    noise(c, { at, dur, vol: 0.1 * vol, filter: 'bandpass', freq: 3400, sweepTo: 5600, q: 0.8 })
  }

  const swell = (c: AudioContext, freqs: readonly number[], at: number, dur: number, vol: number): void => {
    for (const f of freqs) {
      tone(c, { freq: f, at, dur, vol, type: 'triangle', attack: dur * 0.6, lp: 400, lpTo: 1800 })
      tone(c, { freq: f * 1.004, at, dur, vol: vol * 0.8, type: 'sine', attack: dur * 0.6 })
    }
  }

  /** 낮은 빗소리: 분홍 잡음 로우패스 + 드문 물방울 클릭. */
  const rain = (c: AudioContext, at: number, dur: number, vol: number): void => {
    noise(c, { at, dur, vol, filter: 'lowpass', freq: 1500, sweepTo: 2600, q: 0.6 })
    const drops = Math.round(dur * 6)
    for (let i = 0; i < drops; i += 1) {
      const when = at + ((i + 0.5) / drops) * dur
      tone(c, { freq: 1900 + ((i * 337) % 1100), slideTo: 1200, at: when, dur: 0.02, vol: vol * 0.18, type: 'sine', attack: 0.001 })
    }
  }

  // ── 기본 레시피(다른 프리셋과 같은 표) ─────────────────────

  const recipe: Recipe = {
    loop: { hz: 3400, ticks: 12, tonal: 0.1, alt: 0.08, len: 0.012, vol: 0.12 },
    riser: { wave: 'sine', from: 180, to: 560, pulseHz: 1.2, lp: 1100, vol: 0.1 },
    scale: S,
    anticipate(c, lift, bus) {
      // 낮은 빗소리가 부풀고(분홍 잡음 로우패스가 천천히 열림) 낮은 사인 드론이 받친다.
      const t = c.currentTime
      const nodes: AudioScheduledSourceNode[] = []
      const bed = kit.noiseLoop(c, bus, 'lowpass', 450 * lift, 0.7, 0.3)
      if (bed) {
        bed.f.frequency.setValueAtTime(450 * lift, t)
        bed.f.frequency.exponentialRampToValueAtTime(1700 * lift, t + 1.8)
        // 빗방울이 점점 굵어지는 듯 4Hz로 도닥이는 진폭 흔들림.
        const patter = c.createOscillator()
        patter.type = 'triangle'
        patter.frequency.value = 4.3
        const depth = c.createGain()
        depth.gain.value = 0.12
        patter.connect(depth).connect(bed.g.gain)
        patter.start(t)
        nodes.push(bed.src, patter)
      }
      // 낮은 피아노 음(D♭2 + 5도)이 느리게 부풀며 찻집의 긴장을 만든다. 사인 드론·사이렌과 갈린다.
      for (const [mul, vol] of [[1, 0.16], [1.5, 0.1]] as const) {
        const osc = c.createOscillator()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(69.3 * mul * lift, t)
        osc.frequency.exponentialRampToValueAtTime(92.5 * mul * lift, t + 1.8)
        const g = c.createGain()
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(vol, t + 0.9)
        osc.connect(g).connect(bus)
        osc.start(t)
        nodes.push(osc)
      }
      return nodes
    },
    spinStart(c) {
      riffle(c, 0, 5)
    },
    reelStop(c, lift) {
      slap(c, 0, 2.6, lift)
    },
    winSmall(c, rollup) {
      // 낮은 찻잔 «팅» 두 음 + 피아노 한 음. 높은 팅 2음 구조(유리·종)와 배음 비로 갈린다.
      // 종이 한 장 «탁» 뒤 낮은 피아노 두 음, 찻잔 한 음이 얹힌다(높은 팅 2음 구조를 피한다).
      slap(c, 0, 0.8)
      piano(c, S[0]! / 2, 0.04, 0.34, 0.8)
      piano(c, S[2]! / 2, 0.1, 0.3, 0.8)
      cup(c, S[3]!, 0.22, 0.26, 1.5)
      riffle(c, 0.34, 0.4, Math.min(6, 2 + Math.round(rollup * 2)))
    },
    winBig(c, tier: Exclude<WinTier, 'none'>, rollup) {
      // 낮은 피아노 화음이 먼저 내려앉고 찻잔 아르페지오가 상행한다. 등급이 오를수록 음이 늘어난다.
      const notes = { big: 4, mega: 5, epic: 6, max: 7 }[tier]
      swell(c, [138.59, 207.65, 277.18, 415.3], 0, 0.7, 0.08)
      const crest = 0.65
      for (const f of [S[0]! / 2, S[2]! / 2, S[3]! / 2]) piano(c, f, crest, 0.3, 1.4)
      riffle(c, 0, 0.7, 28)
      for (let i = 0; i < notes; i += 1) cup(c, S[i + 1]!, crest + 0.05 + i * 0.075, 0.3, 1.2)
      if (tier !== 'big') cup(c, S[8]!, crest + 0.5, 0.22, 1.6)
      for (let i = 0; i < Math.min(12, Math.round(rollup * 2)); i += 1) cup(c, 2000 + (i % 5) * 260, crest + 0.4 + i * 0.12, 0.04, 0.25)
    },
    feature(c) {
      steamWhistle(c, 0, 0.7, 1)
      swell(c, [138.59, 207.65, 277.18], 0, 0.9, 0.07)
      ;[S[0]!, S[2]!, S[4]!, S[7]!].forEach((f, i) => cup(c, f, 0.7 + i * 0.05, 0.28, 1.2))
    },
    mutation(c) {
      // 금테 공개: 찻주전자 뚜껑 «딸깍» + 높은 반짝 2음.
      noise(c, { dur: 0.008, vol: 0.8, filter: 'highpass', freq: 3200, q: 1 })
      tone(c, { freq: 1400, dur: 0.012, vol: 0.3, type: 'square', attack: 0.001, lp: 3000 })
      noise(c, { at: 0.07, dur: 0.012, vol: 0.4, filter: 'bandpass', freq: 2600, q: 2 })
      noise(c, { at: 0.1, dur: 0.18, vol: 0.12, filter: 'bandpass', freq: 4800, sweepTo: 7000, q: 0.8 })
      cup(c, S[8]!, 0.16, 0.16, 0.9)
    },
    tick(c, progress) {
      // 작은 찻숟가락 «팅», 높이는 진행률.
      noise(c, { dur: 0.016, vol: 0.3, filter: 'bandpass', freq: 3200 + progress * 1600, q: 0.9 })
      noise(c, { at: 0.004, dur: 0.01, vol: 0.12, filter: 'lowpass', freq: 700 })
    },
    tickEnd(c, tier) {
      const chord = tier === 'none' ? [1, 3] : [1, 3, 5]
      chord.forEach((n, i) => cup(c, S[n]!, i * 0.05, 0.22, 1))
      piano(c, S[0]! / 2, 0.02, 0.2, 0.6)
    },
    gambleToss(c) {
      riffle(c, 0, 0.8, 6)
    },
    gambleWin(c) {
      ;[3, 5, 7].forEach((n, i) => cup(c, S[n]!, i * 0.07, 0.24, 0.9))
    },
    gambleLose(c) {
      piano(c, S[0]! / 2, 0, 0.3, 0.5)
      tone(c, { freq: 160, slideTo: 80, dur: 0.25, vol: 0.2, type: 'sine', attack: 0.004 })
    },
  }

  // ── 카드 판 전용 소리 ───────────────────────────────────

  const cues: TeahouseCues = {
    ripple(c) {
      riffle(c, 0, 3, 12)
    },
    flip(c, cell, gold) {
      const pitch = 1 + cellJitter(cell) * 0.03
      slap(c, 0, 0.9, pitch)
      if (gold) {
        noise(c, { at: 0.02, dur: 0.008, vol: 0.4, filter: 'highpass', freq: 3200, q: 1 })
        tone(c, { freq: 1400, at: 0.02, dur: 0.012, vol: 0.12, type: 'square', attack: 0.001, lp: 3000 })
        cup(c, S[7]!, 0.08, 0.18, 0.8)
        cup(c, S[8]!, 0.15, 0.18, 1)
      }
    },
    hand(c, tier) {
      if (tier === 'quiet') return
      if (tier === 'low') {
        ;[2, 4, 5].forEach((n, i) => cup(c, S[n]!, i * 0.07, 0.26, 1.1))
        return
      }
      ;[1, 3, 5, 7].forEach((n, i) => cup(c, S[n]!, i * 0.065, 0.28, 1.3))
      for (const f of [S[0]! / 2, S[3]! / 2]) piano(c, f, 0.05, 0.28, 1.2)
    },
    lineTease(c) {
      noise(c, { dur: 0.12, vol: 0.7, filter: 'lowpass', freq: 800, sweepTo: 300, q: 0.7 })
    },
    squeeze(c, phase, durationMs) {
      if (phase === 'start') {
        // 천천히 긁히는 종이 마찰: 입자 잡음 0.65초, 점점 밝아진다.
        const dur = Math.min(0.9, (durationMs ?? 650) / 1000)
        noise(c, { dur, vol: 0.2, filter: 'bandpass', freq: 1400, sweepTo: 4200, q: 1.4 })
        for (let i = 0; i < 18; i += 1) {
          noise(c, { at: (i / 18) * dur, dur: 0.01, vol: 0.06 + (i / 18) * 0.08, filter: 'highpass', freq: 3000 + i * 120 })
        }
        return
      }
      if (phase === 'suit') {
        // 무늬가 드러나는 작은 «틱». 뒤따르는 0.15초는 소리를 아끼고 배경음을 낮춘다.
        tone(c, { freq: 2100, dur: 0.02, vol: 0.12, type: 'triangle', attack: 0.001 })
        noise(c, { dur: 0.01, vol: 0.14, filter: 'bandpass', freq: 3600, q: 2 })
        kit.duck(0.45)
        return
      }
      if (phase === 'rank') {
        cup(c, S[5]!, 0.02, 0.2, 0.9)
      }
    },
    steam(c) {
      steamWhistle(c, 0, 0.9, 1)
      swell(c, [138.59, 207.65, 277.18, 415.3], 0.15, 1, 0.07)
      ;[S[0]!, S[4]!].forEach((f, i) => cup(c, f, 0.9 + i * 0.07, 0.24, 1.2))
    },
    deckThin(c) {
      riffle(c, 0, 2.4, 8)
      tone(c, { freq: 110, slideTo: 80, at: 0.11, dur: 0.05, vol: 0.28, type: 'sine', attack: 0.002 })
      noise(c, { at: 0.11, dur: 0.02, vol: 0.2, filter: 'lowpass', freq: 900 })
    },
    ladder(c, step) {
      const s = Math.max(1, Math.min(7, Math.floor(step)))
      const f = (S[2]! / 2) * 2 ** ((s - 1) / 12) * (s >= 6 ? 2 : 1)
      piano(c, f, 0, 0.26, 0.6)
      piano(c, f * 1.26, 0.09, 0.26, 0.7)
      if (s >= 6) cup(c, S[5]! * 2 ** ((s - 6) / 12), 0.2, 0.24, 1.3)
    },
    retrigger(c) {
      steamWhistle(c, 0, 0.35, 0.8)
      ;[3, 5, 7].forEach((n, i) => cup(c, S[n]!, 0.3 + i * 0.08, 0.26, 1.1))
    },
  }

  return { recipe, cues }
}

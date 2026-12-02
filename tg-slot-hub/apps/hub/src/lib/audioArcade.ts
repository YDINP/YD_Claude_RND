/**
 * marble-arcade 전용 효과음(`arcade` 프리셋). 오락실 핀볼 판: 8비트 펄스파 블립·동전·스프링 «퐁»·메달 쏟아짐.
 *
 * 얼굴 소리는 «음계 낙하»다 — 구슬이 핀을 지나 내려갈수록 블립이 펜타토닉으로 한 음씩 올라간다(줄 0→9).
 * 다른 프리셋에는 줄에 따라 음이 오르는 소리가 없고, 사각파 블립이 중심이라 종·글로켄 계열과도 갈린다.
 * 고음 상한은 기본음 1,760Hz, 배음은 로우패스로 눌러 «귀 아픈 삑»을 피한다.
 * `audio.ts`가 가진 합성 재료를 `createArcadeAudio(kit)`로 넘겨받는다(값 import 없음 → 순환 의존 없음).
 */
import type { WinTier } from '@tgslot/renderer'
import type { Recipe, ToneOpts, Voice } from './audio'

interface NoiseOpts {
  at?: number
  dur: number
  vol: number
  filter: BiquadFilterType
  freq: number
  q?: number
  sweepTo?: number
}

export interface ArcadeKit {
  tone(c: AudioContext, o: ToneOpts): void
  noise(c: AudioContext, o: NoiseOpts): void
  live(): AudioContext | null
  duck(seconds: number): void
}

/** C 펜타토닉 C5~A6 한 옥타브 반(10줄에 1음씩). 기본음 상한 1,760Hz. */
export const ARCADE_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760] as const

/** 황금 핀 종소리 음높이(배수 ×2 → ×16 = 한 단계씩 위). 2.1kHz 이하. */
export const ARCADE_BELLS = [1046.5, 1318.51, 1567.98, 1760, 2093] as const

export type ArcadeLandTier = 'zero' | 'coin' | 'medal'

export interface ArcadeCues {
  /** 구슬이 핀에 닿는다: 짧은 펄스 블립. `row`(0~9)가 오를수록 한 음씩 높다. */
  pinTick(c: AudioContext, row: number): void
  /** 황금 핀: 같은 줄의 블립 + 종소리. 배수가 오를수록 한 음 위. */
  goldPin(c: AudioContext, row: number, multiplier: number): void
  /** 구슬 발사: 스프링 «퐁». `star`면 반짝 아르페지오가 붙는다. */
  launch(c: AudioContext, star: boolean): void
  /** 핀이 켜진다. 폭포(`falls`)면 «딸깍 팅», 아니면 아주 작은 클릭. */
  pegLight(c: AudioContext, index: number, falls: boolean): void
  /** 칸에 착지: 0칸 «툭» / 동전 «띵딩» / 메달 쏟아짐. */
  land(c: AudioContext, tier: ArcadeLandTier): void
  /** 구슬 폭포 시작: 상승 아르페지오 + 짧은 팡파르. */
  fallsFanfare(c: AudioContext): void
}

export interface ArcadeAudio {
  recipe: Recipe
  cues: ArcadeCues
}

const clampIndex = (n: number, max: number): number => Math.max(0, Math.min(max, Math.round(n)))

export function createArcadeAudio(kit: ArcadeKit): ArcadeAudio {
  const { tone, noise } = kit
  const S = ARCADE_SCALE

  // ── 음색 ────────────────────────────────────────────────

  /** 8비트 블립: 사각파가 로우패스를 지나 짧게 끊긴다. */
  const blip = (c: AudioContext, f: number, at: number, vol: number, dur = 0.05): void => {
    tone(c, { freq: f, at, dur, vol, type: 'square', attack: 0.002, lp: 3200, lpTo: 2200 })
  }

  /** 오락실 종소리: 삼각파 + 비정수 짝음이 짧게 울린다. */
  const bell = (c: AudioContext, f: number, at: number, vol: number, ring = 0.35): void => {
    tone(c, { freq: f, at, dur: ring, vol, type: 'triangle', attack: 0.002, lp: 4200 })
    tone(c, { freq: f * 2.76, at, dur: ring * 0.4, vol: vol * 0.25, type: 'sine', attack: 0.001 })
  }

  const chip: Voice = (c, f, at, vol) => blip(c, f, at, vol, 0.07)

  /** 동전 «띵딩»: 높은 두 음이 이어진다. */
  const coin = (c: AudioContext, at: number, vol: number): void => {
    tone(c, { freq: 1318.51, at, dur: 0.07, vol, type: 'square', attack: 0.002, lp: 3600 })
    tone(c, { freq: 1975.53, at: at + 0.06, dur: 0.28, vol: vol * 0.9, type: 'triangle', attack: 0.002, lp: 4400 })
    tone(c, { freq: 1975.53 * 2.76, at: at + 0.06, dur: 0.08, vol: vol * 0.12, type: 'sine', attack: 0.001 })
  }

  /** 메달 쏟아짐: 금속성 짧은 음 여러 개가 무작위 피치로 흩어진다. */
  const medals = (c: AudioContext, count: number, span: number, vol: number, at = 0): void => {
    for (let i = 0; i < count; i += 1) {
      const when = at + (i / count) ** 0.85 * span + Math.random() * 0.03
      const f = 1500 + Math.random() * 1900
      tone(c, { freq: f, at: when, dur: 0.12, vol: vol * (0.55 + Math.random() * 0.45), type: 'sine', attack: 0.001 })
      tone(c, { freq: f * 2.76, at: when, dur: 0.05, vol: vol * 0.28, type: 'sine', attack: 0.001 })
      noise(c, { at: when, dur: 0.012, vol: vol * 0.3, filter: 'bandpass', freq: 5200, q: 2.5 })
    }
    noise(c, { at, dur: 0.22, vol: vol * 0.45, filter: 'bandpass', freq: 3400, sweepTo: 7000, q: 0.9 })
  }

  /** 스프링 «퐁». */
  const spring = (c: AudioContext, at: number, vol: number): void => {
    tone(c, { freq: 600, slideTo: 220, at, dur: 0.09, vol, type: 'sine', attack: 0.002 })
    noise(c, { at, dur: 0.02, vol: vol * 0.35, filter: 'bandpass', freq: 1800, q: 1.2 })
  }

  const run = (c: AudioContext, voice: Voice, notes: readonly number[], step: number, vol: number, from = 0): void => {
    notes.forEach((n, i) => voice(c, S[Math.min(n, S.length - 1)]!, from + i * step, vol))
  }

  // ── 기본 레시피(다른 프리셋과 같은 표) ─────────────────────

  const recipe: Recipe = {
    loop: { hz: 1320, ticks: 8, tonal: 0.5, alt: 0.5, len: 0.012, vol: 0.1 },
    riser: { wave: 'square', from: 520, to: 1040, pulseHz: 9, lp: 3000, vol: 0.06 },
    scale: S,
    anticipate(c, lift, bus) {
      // 펄스 라이저: 사각파가 520→1040Hz로 오르며 9Hz로 깜빡인다(구슬이 꼭대기 핀 앞에서 멈칫하는 느낌).
      const t = c.currentTime
      const osc = c.createOscillator()
      osc.type = 'square'
      osc.frequency.setValueAtTime(520 * lift, t)
      osc.frequency.exponentialRampToValueAtTime(1040 * lift, t + 1.8)
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 2600
      const g = c.createGain()
      g.gain.value = 0.05
      const lfo = c.createOscillator()
      lfo.type = 'square'
      lfo.frequency.value = 9
      const depth = c.createGain()
      depth.gain.value = 0.045
      lfo.connect(depth).connect(g.gain)
      osc.connect(lp).connect(g).connect(bus)
      osc.start(t)
      lfo.start(t)
      return [osc, lfo]
    },
    spinStart(c) {
      // «떨어뜨리기»: 동전이 들어가는 «찰칵»과 스프링 «퐁».
      noise(c, { dur: 0.012, vol: 0.2, filter: 'highpass', freq: 4200 })
      blip(c, 1318.51, 0.01, 0.2, 0.05)
      blip(c, 1760, 0.07, 0.2, 0.06)
      spring(c, 0.14, 0.45)
    },
    reelStop(c, lift) {
      blip(c, S[0]! * lift, 0, 0.4, 0.04)
      tone(c, { freq: 160 * lift, slideTo: 100 * lift, dur: 0.05, vol: 0.34, type: 'sine', attack: 0.002 })
    },
    winSmall(c, rollup) {
      // 동전 «띵딩» + 오름 블립 3음.
      coin(c, 0, 0.5)
      run(c, chip, [5, 7, 9], 0.06, 0.24, 0.18)
      medals(c, Math.min(6, Math.round(rollup * 5)), Math.min(rollup, 0.8), 0.1, 0.3)
    },
    winBig(c, tier: Exclude<WinTier, 'none'>, rollup) {
      // 펜타토닉이 한 음씩 끝까지 오르고 → 마루에서 종 화음 + 메달 쏟아짐.
      const n = { big: 4, mega: 5, epic: 6, max: 7 }[tier]
      const step = 0.055
      run(c, chip, Array.from({ length: n }, (_, i) => i), step, 0.22)
      const crest = n * step + 0.05
      tone(c, { freq: 98, slideTo: 62, at: crest, dur: 0.5, vol: 0.4, type: 'sine', attack: 0.004 })
      ;[S[5]!, S[7]!, S[9]!].forEach((f, i) => blip(c, f, crest + i * 0.03, 0.2, 0.32))
      // 잭팟 사이렌: 사각파가 두 번 오르내린다(오락실 당첨 경보).
      for (let i = 0; i < 2; i += 1) {
        tone(c, { freq: 523, slideTo: 1047, at: crest + i * 0.36, dur: 0.18, vol: 0.12, type: 'square', attack: 0.004, lp: 2400 })
        tone(c, { freq: 1047, slideTo: 523, at: crest + i * 0.36 + 0.18, dur: 0.18, vol: 0.12, type: 'square', attack: 0.004, lp: 2400 })
      }
      // 동전 배출구: 짧은 «띵»이 빠르게 줄줄이 떨어진다(등급이 높을수록 오래).
      const coins = { big: 7, mega: 10, epic: 13, max: 16 }[tier]
      for (let i = 0; i < coins; i += 1) coin(c, crest + 0.12 + i * 0.085, 0.22 - i * 0.006)
      medals(c, tier === 'big' ? 10 : 16, Math.min(1.2, 0.5 + rollup * 0.25), 0.1, crest + 0.05)
    },
    feature(c) {
      // 구슬 폭포: 위에서 아래로 쏟아지는 블립 16개 + 상승 스윕 + 종 화음 팡파르.
      for (let i = 0; i < 16; i += 1) blip(c, S[(i * 3) % S.length]! * (i > 7 ? 1 : 0.5), i * 0.04, 0.14 + i * 0.005, 0.035)
      noise(c, { dur: 0.7, vol: 0.08, filter: 'bandpass', freq: 1400, sweepTo: 6000, q: 0.8 })
      tone(c, { freq: 260, slideTo: 1040, dur: 0.7, vol: 0.08, type: 'square', attack: 0.01, lp: 2800 })
      ;[S[0]! * 2, S[2]! * 2, S[3]! * 2, S[5]! * 2].forEach((f, i) => bell(c, f, 0.72 + i * 0.03, 0.2, 0.5))
      medals(c, 8, 0.5, 0.07, 0.72)
    },
    mutation(c) {
      blip(c, S[4]!, 0, 0.18, 0.05)
      blip(c, S[7]!, 0.06, 0.18, 0.06)
      bell(c, S[9]!, 0.1, 0.12, 0.3)
    },
    tick(c, progress) {
      // 범퍼 «탁»: 짧은 잡음 클릭 + 낮은 사각파 «톡»(진행률만큼 높아진다).
      noise(c, { dur: 0.01, vol: 0.12, filter: 'bandpass', freq: 2200, q: 1.4 })
      tone(c, { freq: 200 + progress * 120, slideTo: 140 + progress * 80, dur: 0.03, vol: 0.12, type: 'sine', attack: 0.001 })
    },
    tickEnd(c, tier) {
      const chord = tier === 'none' ? [3, 5] : [3, 5, 7]
      chord.forEach((n, i) => blip(c, S[n]!, i * 0.03, 0.2, 0.08))
      coin(c, 0.1, 0.26)
    },
    gambleToss(c) {
      tone(c, { freq: 440, slideTo: 1320, dur: 0.22, vol: 0.14, type: 'square', attack: 0.004, lp: 2600 })
    },
    gambleWin(c) {
      run(c, chip, [3, 5, 7, 9], 0.06, 0.16)
      coin(c, 0.25, 0.2)
    },
    gambleLose(c) {
      tone(c, { freq: 523, slideTo: 130, dur: 0.3, vol: 0.2, type: 'square', attack: 0.004, lp: 1800, lpTo: 400 })
    },
  }

  // ── 핀 판 전용 소리 ─────────────────────────────────────

  const cues: ArcadeCues = {
    pinTick(c, row) {
      blip(c, S[clampIndex(row, S.length - 1)]!, 0, 0.125, 0.025)
    },
    goldPin(c, row, multiplier) {
      const level = clampIndex(Math.log2(Math.max(2, multiplier)) - 1, ARCADE_BELLS.length - 1)
      blip(c, S[clampIndex(row, S.length - 1)]!, 0, 0.14, 0.03)
      bell(c, ARCADE_BELLS[level]!, 0.01, 0.2, 0.35)
    },
    launch(c, star) {
      spring(c, 0, 0.3)
      if (star) {
        ;[1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => bell(c, f, 0.1 + i * 0.04, 0.16, 0.25))
      }
    },
    pegLight(c, index, falls) {
      if (!falls) {
        noise(c, { dur: 0.008, vol: 0.06, filter: 'bandpass', freq: 3200, q: 2 })
        return
      }
      const step = ((Math.round(index) % 3) + 3) % 3
      noise(c, { dur: 0.01, vol: 0.14, filter: 'bandpass', freq: 3600, q: 2 })
      bell(c, S[5 + step]! * 2, 0.02, 0.15, 0.3)
    },
    land(c, tier) {
      if (tier === 'zero') {
        tone(c, { freq: 180, slideTo: 140, dur: 0.06, vol: 0.28, type: 'sine', attack: 0.002 })
        return
      }
      if (tier === 'coin') {
        coin(c, 0, 0.24)
        return
      }
      kit.duck(0.8)
      tone(c, { freq: 110, slideTo: 60, dur: 0.4, vol: 0.3, type: 'sine', attack: 0.004 })
      medals(c, 12, 1.2, 0.12, 0.03)
      ;[S[5]!, S[7]!].forEach((f, i) => bell(c, f, 0.05 + i * 0.05, 0.16, 0.5))
    },
    fallsFanfare(c) {
      kit.duck(1.2)
      run(c, chip, [0, 2, 3, 5, 7, 9], 0.05, 0.14)
      ;[S[5]!, S[7]!, S[9]!].forEach((f, i) => bell(c, f, 0.34 + i * 0.03, 0.18, 0.6))
    },
  }

  return { recipe, cues }
}

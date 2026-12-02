/**
 * turning-toy-box 전용 효과음(`toybox` 프리셋). 장난감 방: 태엽 래칫·나무 블록 «톡»·상자 «끼익–탁»·토이 피아노.
 *
 * `audio.ts`가 가진 합성 재료(tone·noise·live·덕킹)를 `createToyBoxAudio(kit)`로 넘겨받는다(`audioDeepsea.ts`와 같은 방식).
 * 이 파일은 `audio.ts`를 값으로 import 하지 않으므로(타입만) 순환 의존이 없다.
 * 째깍거림·맑은 정수 배음 차임·마림바는 피한다(clockwork·candy·fruit와 갈리게). 얼굴 소리는 «래칫 + 나무 상자 삐걱임 + 비정수 배음 토이 피아노».
 */
import type { WinTier } from '@tgslot/renderer'
import type { Recipe, Voice } from './audio'
import type { SynthKit } from './audioDeepsea'

/** B♭ 장조 펜타토닉(B♭4~F6). 맑은 C·D 펜타토닉(bell·candy)과 음높이가 겹치지 않는다. */
export const TOYBOX_SCALE = [466.16, 523.25, 587.33, 698.46, 783.99, 932.33, 1046.5, 1174.66, 1396.91] as const

/** 한 바퀴(4회전)를 알리는 토이 피아노 네 음: C–E–G–C. */
export const TOYBOX_LAP_NOTES = [523.25, 659.25, 783.99, 1046.5] as const

/** 착지 재질: 나무(블록·기차·팽이) / 펠트·고무(곰·오리) / 양철(로봇·열쇠). */
export type ToyMaterial = 'wood' | 'felt' | 'tin'

export interface ToyBoxCues {
  /** 당첨 칸 빛남. `column`(0부터)이 오를수록 한 음씩 올라간다. */
  highlight(c: AudioContext, column: number): void
  /** 당첨 칸이 빠진다: 고무 «뽁». */
  pop(c: AudioContext): void
  /** 낙하 착지. 단계당 최대 3개만 부른다. */
  land(c: AudioContext, material: ToyMaterial): void
  /** 상자 회전: `start`는 «끼익», `end`는 «탁». */
  turn(c: AudioContext, phase: 'start' | 'end'): void
  /** 한 바퀴 진행: 토이 피아노가 C–E–G–C 중 `filled`(1~4)번째 음까지 쌓인다. */
  lap(c: AudioContext, filled: number): void
  /** 뚜껑이 열린다: 경첩 «끽». */
  lid(c: AudioContext): void
  /** 열쇠가 떨어져 와일드가 된다: 놋쇠 «딸깍». */
  key(c: AudioContext): void
  /** 배수가 올랐다: 짧은 래칫 «드륵», 단계마다 반음 위. */
  multiplierUp(c: AudioContext, step: number): void
  /** 배수 ×10: 긴 래칫 + 토이 벨. */
  max(c: AudioContext): void
  /** 스캐터 착지: 스티커 «뽀잉». */
  scatter(c: AudioContext): void
  /** 기대감(스캐터 낙하 감속·뚜껑 덜컹): 용수철 «보잉~». */
  tease(c: AudioContext): void
}

export interface ToyBoxAudio {
  recipe: Recipe
  cues: ToyBoxCues
}

const semitone = (n: number): number => 2 ** (n / 12)

export function createToyBoxAudio(kit: SynthKit): ToyBoxAudio {
  const { tone, noise } = kit
  const S = TOYBOX_SCALE

  // ── 음색 ────────────────────────────────────────────────

  /** 토이 피아노: 쇠막대를 해머로 쳐서 비정수 배음(1 : 2.76 : 5.4)이 짧게 «팅» 한다. */
  const toyPiano: Voice = (c, f, at, vol) => {
    tone(c, { freq: f, at, dur: 0.5, vol, type: 'sine', attack: 0.001 })
    tone(c, { freq: f * 2.76, at, dur: 0.22, vol: vol * 0.5, type: 'sine', attack: 0.001 })
    tone(c, { freq: f * 5.4, at, dur: 0.07, vol: vol * 0.2, type: 'sine', attack: 0.001 })
    noise(c, { at, dur: 0.01, vol: vol * 0.25, filter: 'bandpass', freq: 3200, q: 1.2 })
  }

  /** 나무 블록 «톡»: 대역 잡음 + 짧은 사인. */
  const wood = (c: AudioContext, at: number, vol: number, freq = 900): void => {
    noise(c, { at, dur: 0.035, vol: vol * 0.9, filter: 'bandpass', freq: freq * 1.5, q: 2.2 })
    tone(c, { freq, slideTo: freq * 0.8, at, dur: 0.04, vol: vol * 0.7, type: 'sine', attack: 0.001 })
  }

  /** 태엽 래칫 «드르르륵»: 잡음 클릭이 빨라지며 높아진다. */
  const ratchet = (c: AudioContext, at: number, dur: number, vol: number, lo = 1800, hi = 3600): void => {
    const count = Math.max(3, Math.round(dur * 18))
    for (let i = 0; i < count; i += 1) {
      const p = i / count
      const when = at + p * dur * (1 - 0.25 * p)
      noise(c, { at: when, dur: 0.018, vol: vol * 3 * (0.7 + 0.3 * p), filter: 'bandpass', freq: lo + (hi - lo) * p, q: 1.6 })
      tone(c, { freq: (lo + (hi - lo) * p) * 0.5, at: when, dur: 0.02, vol: vol * 1.2, type: 'square', attack: 0.001, lp: 2400 })
    }
  }

  /** 고무 «뽁»: 피치가 내려가는 짧은 사인. */
  const rubberPop = (c: AudioContext, at: number, vol: number): void => {
    tone(c, { freq: 600, slideTo: 300, at, dur: 0.07, vol, type: 'sine', attack: 0.002 })
  }

  /** 토이 벨 «딩»: 비정수 배음이 길게 운다. */
  const toyBell: Voice = (c, f, at, vol) => {
    tone(c, { freq: f, at, dur: 0.9, vol, type: 'sine', attack: 0.002 })
    tone(c, { freq: f * 2.76, at, dur: 0.5, vol: vol * 0.45, type: 'sine', attack: 0.002 })
    tone(c, { freq: f * 5.4, at, dur: 0.2, vol: vol * 0.18, type: 'sine', attack: 0.002 })
  }

  /** 용수철 «보잉~»: 낮은 삼각파가 위아래로 떤다. */
  const spring = (c: AudioContext, at: number, vol: number, base = 150): void => {
    ;[0, 0.12, 0.24, 0.36].forEach((d, i) => {
      const up = i % 2 === 0
      tone(c, { freq: up ? base : base * 1.7, slideTo: up ? base * 1.7 : base * 0.95, at: at + d, dur: 0.14, vol: vol * (1 - i * 0.18), type: 'triangle', attack: 0.01, lp: 1100 })
    })
  }

  /** 놋쇠 «딸깍»: 금속 클릭 + 비정수 울림. */
  const brassClick = (c: AudioContext, at: number, vol: number): void => {
    noise(c, { at, dur: 0.012, vol: vol * 0.8, filter: 'highpass', freq: 5000 })
    tone(c, { freq: 2400, at, dur: 0.09, vol: vol * 0.5, type: 'sine', attack: 0.001 })
    tone(c, { freq: 2400 * 1.59, at, dur: 0.06, vol: vol * 0.25, type: 'sine', attack: 0.001 })
  }

  const run = (c: AudioContext, voice: Voice, notes: readonly number[], step: number, vol: number, from = 0): void => {
    notes.forEach((n, i) => voice(c, S[n]!, from + i * step, vol))
  }

  const blockRoll = (c: AudioContext, dur: number, density: number, vol: number, from = 0): void => {
    const count = Math.min(40, Math.round(dur * density))
    for (let i = 0; i < count; i += 1) wood(c, from + (i / count) * dur + Math.random() * 0.03, vol * (0.6 + Math.random() * 0.4), 700 + Math.random() * 500)
  }

  // ── 기본 레시피 ───────────────────────────────────────────

  const recipe: Recipe = {
    loop: { hz: 1300, ticks: 18, tonal: 0.3, alt: 0.3, len: 0.02, vol: 0.3 },
    riser: { wave: 'triangle', from: 140, to: 520, pulseHz: 12, lp: 1400, vol: 0.12 },
    scale: S,
    anticipate(c, lift, bus) {
      // 태엽 나무 블록 «톡»이 점점 빨라지며 높아지고, 아래에서 용수철 같은 떨림(6Hz 비브라토)이 부푼다.
      let at = 0
      let gap = 0.24
      let k = 0
      while (at < 3.4) {
        wood(c, at, 0.6 + Math.min(0.3, at * 0.09), (620 + k * 38) * lift)
        at += gap
        gap = Math.max(0.045, gap * 0.9)
        k += 1
      }
      const t0 = c.currentTime
      const hum = c.createOscillator()
      hum.type = 'triangle'
      hum.frequency.setValueAtTime(110 * lift, t0)
      hum.frequency.exponentialRampToValueAtTime(230 * lift, t0 + 3.4)
      const lfo = c.createOscillator()
      lfo.frequency.value = 6
      const depth = c.createGain()
      depth.gain.value = 14
      lfo.connect(depth).connect(hum.frequency)
      const g = c.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.32, t0 + 2.4)
      hum.connect(g).connect(bus)
      hum.start(t0)
      lfo.start(t0)
      hum.stop(t0 + 4)
      lfo.stop(t0 + 4)
      return [hum, lfo]
    },
    spinStart(c) {
      ratchet(c, 0, 0.35, 0.22)
      tone(c, { freq: 90, slideTo: 150, dur: 0.3, vol: 0.2, type: 'triangle', attack: 0.02, lp: 500 })
    },
    reelStop(c, lift) {
      wood(c, 0, 0.9, 900 * lift)
    },
    winSmall(c) {
      run(c, toyPiano, [2, 4], 0.1, 0.24)
      wood(c, 0.04, 0.2)
    },
    winBig(c, tier: Exclude<WinTier, 'none'>, rollup) {
      const notes = { big: 4, mega: 5, epic: 6, max: 7 }[tier]
      blockRoll(c, Math.min(rollup, 1.6), tier === 'big' ? 9 : 14, 0.22)
      run(c, toyPiano, [0, 2, 3, 4, 5, 6, 7, 8].slice(0, notes + 1), 0.07, 0.24, 0.1)
      const bells = tier === 'big' ? 1 : tier === 'mega' ? 2 : 3
      for (let i = 0; i < bells; i += 1) toyBell(c, S[5 + i]!, 0.1 + notes * 0.07 + i * 0.05, 0.14)
    },
    feature(c) {
      // 깜짝 상자: 용수철이 튀어나오고 래칫이 감긴 뒤 토이 피아노가 올라간다.
      spring(c, 0, 0.4, 170)
      ratchet(c, 0.2, 0.5, 0.2, 1800, 4200)
      run(c, toyPiano, [0, 2, 3, 4, 5, 6, 7, 8], 0.06, 0.24, 0.55)
      brassClick(c, 0.55, 0.3)
    },
    mutation(c) {
      brassClick(c, 0, 0.4)
      spring(c, 0.05, 0.22, 200)
    },
    tick(c, progress) {
      wood(c, 0, 0.16, 650 + progress * 450)
    },
    tickEnd(c, tier) {
      run(c, toyPiano, tier === 'none' ? [2, 4] : [3, 5, 7], 0.07, 0.22)
    },
    gambleToss(c) {
      wood(c, 0, 0.4)
      wood(c, 0.08, 0.3, 1100)
    },
    gambleWin(c) {
      run(c, toyPiano, [3, 5], 0.08, 0.24)
    },
    gambleLose(c) {
      rubberPop(c, 0, 0.35)
      tone(c, { freq: 300, slideTo: 120, at: 0.08, dur: 0.2, vol: 0.25, type: 'triangle', attack: 0.004 })
    },
  }

  // ── 판 고유 이벤트 소리 ───────────────────────────────────

  const cues: ToyBoxCues = {
    highlight(c, column) {
      const n = Math.min(Math.max(0, Math.floor(column)), S.length - 1)
      toyPiano(c, S[n]!, 0, 0.26)
    },
    pop(c) {
      rubberPop(c, 0, 0.32)
    },
    land(c, material) {
      if (material === 'wood') {
        wood(c, 0, 0.28, 800 + Math.random() * 200)
        wood(c, 0.045, 0.18, 1000)
      } else if (material === 'felt') {
        noise(c, { dur: 0.06, vol: 0.28, filter: 'lowpass', freq: 500, q: 0.7 })
        tone(c, { freq: 160, slideTo: 100, dur: 0.06, vol: 0.2, type: 'sine', attack: 0.003 })
      } else {
        noise(c, { dur: 0.05, vol: 0.22, filter: 'highpass', freq: 4500 })
        tone(c, { freq: 2100, at: 0.01, dur: 0.12, vol: 0.14, type: 'sine', attack: 0.001 })
      }
    },
    turn(c, phase) {
      if (phase === 'start') {
        noise(c, { dur: 0.4, vol: 0.9, filter: 'bandpass', freq: 300, sweepTo: 500, q: 3 })
        tone(c, { freq: 85, slideTo: 130, dur: 0.4, vol: 0.32, type: 'sawtooth', attack: 0.03, lp: 420, lpTo: 700 })
        return
      }
      tone(c, { freq: 110, slideTo: 60, dur: 0.1, vol: 0.6, type: 'sine', attack: 0.002 })
      wood(c, 0, 0.45, 760)
    },
    lap(c, filled) {
      const n = Math.min(Math.max(1, Math.floor(filled)), 4)
      for (let i = 0; i < n; i += 1) toyPiano(c, TOYBOX_LAP_NOTES[i]!, i * 0.08, 0.22)
    },
    lid(c) {
      tone(c, { freq: 1500, slideTo: 1000, dur: 0.12, vol: 0.3, type: 'sawtooth', attack: 0.004, lp: 2200 })
      brassClick(c, 0.1, 0.6)
    },
    key(c) {
      brassClick(c, 0, 0.5)
      brassClick(c, 0.07, 0.3)
      toyBell(c, S[7]!, 0.04, 0.16)
    },
    multiplierUp(c, step) {
      const n = Math.min(Math.max(0, Math.floor(step)), 9)
      ratchet(c, 0, 0.16, 0.4, 1800 * semitone(n), 2800 * semitone(n))
      tone(c, { freq: 520 * semitone(n), slideTo: 700 * semitone(n), dur: 0.12, vol: 0.16, type: 'triangle', attack: 0.004 })
    },
    max(c) {
      kit.duck(1.6)
      ratchet(c, 0, 0.6, 0.2, 1800, 4200)
      toyBell(c, S[6]!, 0.6, 0.2)
      toyBell(c, S[8]!, 0.7, 0.16)
    },
    scatter(c) {
      tone(c, { freq: 500, slideTo: 900, dur: 0.07, vol: 0.28, type: 'triangle', attack: 0.004 })
      tone(c, { freq: 900, slideTo: 560, at: 0.07, dur: 0.09, vol: 0.24, type: 'triangle', attack: 0.004 })
    },
    tease(c) {
      spring(c, 0, 0.3)
    },
  }

  return { recipe, cues }
}

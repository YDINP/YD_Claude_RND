/**
 * 배경음악 악기. `bgm.ts`의 음(BgmNote)을 받아 그 자리에서 합성한다 — 녹음 파일은 없다.
 * 역할(pad/keys/arp/...)마다 버스 하나를 만들어 두고 재사용하며, 잔향은 계산으로 만든 임펄스 하나를 모두가 나눠 쓴다.
 * 줄 튕김(기타·고토)은 Karplus-Strong 버퍼를 음높이마다 한 번 만들어 캐시한다(24kHz, 개수 상한).
 * 실시간(AudioContext)과 오프라인 렌더(OfflineAudioContext) 둘 다에서 쓴다.
 */
import type { AudioPreset, BgmNote, BgmRole } from './bgm'

export interface BgmVoices {
  readonly output: GainNode
  play(note: BgmNote, time: number, secPerBeat: number): void
  setBright(on: boolean, time: number): void
  activeVoices(time: number): number
  dispose(): void
}

export const BGM_MAX_VOICES = 32
const KS_RATE = 24000
const KS_CACHE_LIMIT = 40
const PARTIAL_CEILING = 9000
const PAN: Partial<Record<BgmRole, number>> = { keys: -0.2, arp: 0.3, lead: 0.12, hat: 0.3, shaker: -0.35, wood: -0.15, tick: 0.2, snare: 0.1, counter: -0.3 }

const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12)

type Partial3 = readonly [ratio: number, amp: number, tau: number]

interface PluckSpec {
  bright: number
  decay: number
  pick: number
  seconds: number
}

interface Tools {
  c: BaseAudioContext
  noise: AudioBuffer
  track(end: number): void
  pluckBuffer(midi: number, spec: PluckSpec): { buffer: AudioBuffer; playbackRate: number }
}

type VoiceFn = (k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode) => void

interface Kit {
  /** 프리셋끼리 음량을 맞추는 전체 배율. */
  gain: number
  /** 역할별 [버스 음량, 잔향 보냄]. */
  mix: Partial<Record<BgmRole, readonly [number, number]>>
  padCutoff: readonly [number, number]
  voices: Partial<Record<BgmRole, VoiceFn>>
  /** 변주(free)에서만 같은 역할의 악기를 갈아 끼운다(예: 해금 → 대금). 없는 역할은 `voices`를 그대로 쓴다. */
  freeVoices?: Partial<Record<BgmRole, VoiceFn>>
}

// ── 공용 재료 ─────────────────────────────────────────────

const irCache = new WeakMap<BaseAudioContext, AudioBuffer>()
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()

function roomImpulse(c: BaseAudioContext): AudioBuffer {
  const cached = irCache.get(c)
  if (cached) return cached
  const sr = c.sampleRate
  const len = Math.floor(sr * 1.8)
  const ir = c.createBuffer(2, len, sr)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < len; i++) {
      const tSec = i / sr
      lp += (0.5 - 0.38 * Math.min(1, tSec / 1.2)) * (Math.random() * 2 - 1 - lp)
      d[i] = tSec < 0.012 ? 0 : lp * Math.exp(-tSec / 0.42) * 0.5
    }
  }
  irCache.set(c, ir)
  return ir
}

function noiseBuffer(c: BaseAudioContext): AudioBuffer {
  const cached = noiseCache.get(c)
  if (cached) return cached
  const buf = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  noiseCache.set(c, buf)
  return buf
}

/** Karplus-Strong 한 음. 정수 지연으로 만들고 남은 음정 오차는 재생 속도로 맞춘다. */
export function karplusStrong(
  length: number,
  rate: number,
  freq: number,
  spec: Omit<PluckSpec, 'seconds'>,
  random: () => number = Math.random,
): { data: Float32Array; playbackRate: number } {
  const n = Math.max(2, Math.round(rate / freq))
  const data = new Float32Array(length)
  const pickAt = Math.max(1, Math.floor(n * spec.pick))
  const exc = new Float32Array(n)
  let lp = 0
  for (let i = 0; i < n; i++) {
    lp += spec.bright * (random() * 2 - 1 - lp)
    exc[i] = lp
  }
  let peak = 1e-6
  for (let i = 0; i < n; i++) {
    exc[i] = exc[i]! - (i >= pickAt ? exc[i - pickAt]! : 0)
    peak = Math.max(peak, Math.abs(exc[i]!))
  }
  for (let i = 0; i < n && i < length; i++) data[i] = exc[i]! / peak
  for (let i = n; i < length; i++) data[i] = spec.decay * 0.5 * (data[i - n]! + data[Math.max(0, i - n - 1)]!)
  const fade = Math.min(length, Math.floor(rate * 0.03))
  for (let i = 0; i < fade; i++) data[length - 1 - i] = data[length - 1 - i]! * (i / fade)
  return { data, playbackRate: freq / (rate / n) }
}

// ── 소리 재료 ─────────────────────────────────────────────

/** 사인 배음 묶음(말렛·종·오르골). 배음마다 따로 감쇠한다. `bend`는 첫 40ms 동안 위에서 내려앉는 음정 비. */
function partials(k: Tools, t: number, f: number, vel: number, out: AudioNode, list: readonly Partial3[], attack = 0.002, bend = 1): void {
  let last = t
  for (const [ratio, amp, tau] of list) {
    const pf = f * ratio
    if (pf > PARTIAL_CEILING) continue
    const o = k.c.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(pf * bend, t)
    if (bend !== 1) o.frequency.exponentialRampToValueAtTime(pf, t + 0.04)
    const g = k.c.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vel * amp, t + attack)
    g.gain.setTargetAtTime(0, t + attack, tau)
    const end = t + attack + tau * 6
    o.connect(g).connect(out)
    o.start(t)
    o.stop(end)
    last = Math.max(last, end)
  }
  k.track(last)
}

/** 2-연산자 FM. 로즈 피아노처럼 치는 순간 밝고 곧 둥글어진다. */
function fmKey(k: Tools, t: number, f: number, vel: number, dur: number, out: AudioNode, index: number, tau: number): void {
  const car = k.c.createOscillator()
  const mod = k.c.createOscillator()
  const modGain = k.c.createGain()
  car.frequency.value = f
  mod.frequency.value = f
  modGain.gain.setValueAtTime(f * index, t)
  modGain.gain.setTargetAtTime(f * index * 0.3, t, 0.25)
  mod.connect(modGain).connect(car.frequency)
  const g = k.c.createGain()
  const release = t + Math.max(0.3, dur)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.004)
  g.gain.setTargetAtTime(0, t + 0.004, tau)
  g.gain.setTargetAtTime(0, release, 0.12)
  const end = Math.min(t + tau * 6, release + 0.6)
  car.connect(g).connect(out)
  car.start(t)
  mod.start(t)
  car.stop(end)
  mod.stop(end)
  k.track(end)
}

interface PadSpec {
  types: readonly OscillatorType[]
  detune: number
  attack: number
  release: number
  octave?: number
}

/** 천천히 차오르고 빠지는 패드. 살짝 어긋난 오실레이터 둘(또는 셋). */
function pad(k: Tools, t: number, f: number, vel: number, dur: number, out: AudioNode, spec: PadSpec): void {
  const g = k.c.createGain()
  const hold = t + Math.max(spec.attack, dur)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + spec.attack)
  g.gain.setValueAtTime(vel, hold)
  g.gain.setTargetAtTime(0, hold, spec.release / 3)
  const end = hold + spec.release * 2
  g.connect(out)
  spec.types.forEach((type, i) => {
    const o = k.c.createOscillator()
    o.type = type
    o.frequency.value = f * (i === 2 ? (spec.octave ?? 2) : 1)
    o.detune.value = i === 0 ? -spec.detune : i === 1 ? spec.detune : 0
    if (i === 2) {
      const og = k.c.createGain()
      og.gain.value = 0.3
      o.connect(og).connect(g)
    } else {
      o.connect(g)
    }
    o.start(t)
    o.stop(end)
  })
  k.track(end)
}

/** 숨이 섞인 관악(휘파람·퉁소). 비브라토는 음이 자리 잡은 뒤에 들어온다. */
function breathy(k: Tools, t: number, f: number, vel: number, dur: number, out: AudioNode, breath: number, vibHz: number, attack: number): void {
  const o = k.c.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(f * 0.985, t)
  o.frequency.exponentialRampToValueAtTime(f, t + attack)
  const lfo = k.c.createOscillator()
  lfo.frequency.value = vibHz
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.linearRampToValueAtTime(0, t + Math.min(dur, 0.3))
  depth.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(dur, 0.3) + 0.4)
  lfo.connect(depth).connect(o.frequency)
  const g = k.c.createGain()
  const hold = t + Math.max(attack + 0.05, dur * 0.95)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + attack)
  g.gain.setValueAtTime(vel * 0.85, hold)
  g.gain.setTargetAtTime(0, hold, 0.08)
  const end = hold + 0.5
  o.connect(g).connect(out)
  const n = k.c.createBufferSource()
  n.buffer = k.noise
  n.loop = true
  const bp = k.c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = f * 2
  bp.Q.value = 1.5
  const ng = k.c.createGain()
  ng.gain.setValueAtTime(0, t)
  ng.gain.linearRampToValueAtTime(vel * breath, t + attack * 0.6)
  ng.gain.setTargetAtTime(vel * breath * 0.35, t + attack, 0.15)
  ng.gain.setTargetAtTime(0, hold, 0.06)
  n.connect(bp).connect(ng).connect(out)
  for (const node of [o, lfo]) {
    node.start(t)
    node.stop(end)
  }
  n.start(t, Math.random() * 0.5)
  n.stop(end)
  k.track(end)
}

/** 하모니카: 갈대 소리 — 톱니파를 대역 필터로 걸러 콧소리를 내고, 늦게 들어오는 비브라토와 숨 잡음을 얹는다. */
function harmonica(k: Tools, t: number, f: number, vel: number, dur: number, out: AudioNode): void {
  const o = k.c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(f * 0.99, t)
  o.frequency.exponentialRampToValueAtTime(f, t + 0.05)
  const lfo = k.c.createOscillator()
  lfo.frequency.value = 5.2
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.linearRampToValueAtTime(0, t + 0.25)
  depth.gain.linearRampToValueAtTime(f * 0.009, t + 0.6)
  lfo.connect(depth).connect(o.frequency)
  const bp = k.c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = Math.min(4200, f * 3)
  bp.Q.value = 1.1
  const g = k.c.createGain()
  const hold = t + Math.max(0.12, dur * 0.95)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.045)
  g.gain.setValueAtTime(vel * 0.9, hold)
  g.gain.setTargetAtTime(0, hold, 0.07)
  const end = hold + 0.45
  o.connect(bp).connect(g).connect(out)
  const n = k.c.createBufferSource()
  n.buffer = k.noise
  n.loop = true
  const nbp = k.c.createBiquadFilter()
  nbp.type = 'bandpass'
  nbp.frequency.value = f * 2
  nbp.Q.value = 2
  const ng = k.c.createGain()
  ng.gain.setValueAtTime(vel * 0.1, t)
  ng.gain.setTargetAtTime(vel * 0.04, t + 0.05, 0.2)
  ng.gain.setTargetAtTime(0, hold, 0.06)
  n.connect(nbp).connect(ng).connect(out)
  for (const node of [o, lfo]) {
    node.start(t)
    node.stop(end)
  }
  n.start(t, Math.random() * 0.5)
  n.stop(end)
  k.track(end)
}

function pluck(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode, spec: PluckSpec): void {
  const { buffer, playbackRate } = k.pluckBuffer(midi, spec)
  const src = k.c.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = playbackRate
  const g = k.c.createGain()
  const natural = t + buffer.duration / playbackRate
  const end = Math.min(natural, t + Math.max(0.25, dur) + 0.35)
  g.gain.setValueAtTime(vel, t)
  g.gain.setValueAtTime(vel, Math.max(t, end - 0.2))
  g.gain.linearRampToValueAtTime(0, end)
  src.connect(g).connect(out)
  src.start(t)
  src.stop(end + 0.01)
  k.track(end)
}

interface NoiseSpec {
  type: BiquadFilterType
  freq: number
  q: number
  attack: number
  tau: number
}

function hiss(k: Tools, t: number, vel: number, out: AudioNode, spec: NoiseSpec): void {
  const src = k.c.createBufferSource()
  src.buffer = k.noise
  src.loop = true
  const f = k.c.createBiquadFilter()
  f.type = spec.type
  f.frequency.value = spec.freq
  f.Q.value = spec.q
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + spec.attack)
  g.gain.setTargetAtTime(0, t + spec.attack, spec.tau)
  const end = t + spec.attack + spec.tau * 6
  src.connect(f).connect(g).connect(out)
  src.start(t, Math.random() * 0.8)
  src.stop(end)
  k.track(end)
}

/** 음정이 떨어지는 북(킥·콩가·목탁·태고). */
function drum(k: Tools, t: number, from: number, to: number, vel: number, out: AudioNode, tau: number, type: OscillatorType = 'sine'): void {
  const o = k.c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + tau * 1.5)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(0, t + 0.003, tau)
  const end = t + tau * 6
  o.connect(g).connect(out)
  o.start(t)
  o.stop(end)
  k.track(end)
}

// ── 프리셋별 악기 ─────────────────────────────────────────

const VIBES: readonly Partial3[] = [[1, 1, 0.9], [4, 0.25, 0.2], [3.01, 0.08, 0.4]]
const MARIMBA: readonly Partial3[] = [[1, 1, 0.2], [3.93, 0.32, 0.04], [9.2, 0.08, 0.015]]
const STEEL: readonly Partial3[] = [[1, 1, 0.45], [2, 0.42, 0.32], [3, 0.16, 0.18], [2.01, 0.12, 0.5]]
const MUSIC_BOX: readonly Partial3[] = [[1, 1, 0.75], [2.01, 0.12, 0.3], [5.4, 0.08, 0.08]]
const CELESTA: readonly Partial3[] = [[1, 1, 0.6], [2, 0.18, 0.25], [4, 0.06, 0.08]]
const SHO: PadSpec = { types: ['sine', 'sine', 'triangle'], detune: 5, attack: 1.4, release: 1.6, octave: 2 }

const GUITAR: PluckSpec = { bright: 0.55, decay: 0.997, pick: 0.18, seconds: 1.4 }
const GUITAR_BASS: PluckSpec = { bright: 0.25, decay: 0.986, pick: 0.25, seconds: 0.9 }
const BANJO: PluckSpec = { bright: 0.95, decay: 0.982, pick: 0.1, seconds: 0.5 }
const KOTO: PluckSpec = { bright: 0.85, decay: 0.993, pick: 0.11, seconds: 1.2 }
const KOTO_LOW: PluckSpec = { bright: 0.4, decay: 0.991, pick: 0.2, seconds: 1.2 }

const BRUSH: NoiseSpec = { type: 'bandpass', freq: 2600, q: 0.6, attack: 0.008, tau: 0.06 }
const RIDE: NoiseSpec = { type: 'highpass', freq: 7000, q: 0.7, attack: 0.001, tau: 0.045 }
const SHAKER: NoiseSpec = { type: 'bandpass', freq: 6200, q: 1.1, attack: 0.012, tau: 0.025 }

function marimba(k: Tools, t: number, m: number, v: number, out: AudioNode): void {
  partials(k, t, mtof(m), v, out, MARIMBA, 0.0015)
  hiss(k, t, v * 0.25, out, { type: 'bandpass', freq: 2400, q: 1.2, attack: 0.0008, tau: 0.004 })
}

const bassPartials =
  (list: readonly Partial3[]): VoiceFn =>
  (k, t, m, v, _d, out) =>
    partials(k, t, mtof(m), v, out, list, 0.008)

const BASE_KITS: Record<Exclude<AudioPreset, 'candy' | 'royal' | 'deepsea' | 'hanbok' | 'idol' | 'forge' | 'garden' | 'frost' | 'arcade' | 'teahouse' | 'toybox'>, Kit> = {
  bell: {
    gain: 1.07,
    mix: {
      pad: [0.05, 0.35],
      keys: [0.24, 0.25],
      arp: [0.15, 0.35],
      lead: [0.17, 0.35],
      bass: [0.16, 0.05],
      kick: [0.28, 0.02],
      snare: [0.08, 0.2],
      hat: [0.06, 0.15],
      shaker: [0.04, 0.1],
    },
    padCutoff: [900, 1800],
    voices: {
      pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'sawtooth'], detune: 7, attack: 0.9, release: 1.2 }),
      keys: (k, t, m, v, d, out) => fmKey(k, t, mtof(m), v, d, out, 1.6, 0.9),
      arp: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, VIBES),
      lead: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, VIBES),
      bass: bassPartials([[1, 1, 0.45], [2, 0.35, 0.15], [3, 0.1, 0.07]]),
      kick: (k, t, _m, v, _d, out) => drum(k, t, 90, 45, v, out, 0.09),
      snare: (k, t, _m, v, _d, out) => hiss(k, t, v, out, BRUSH),
      hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, RIDE),
      shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, SHAKER),
    },
  },
  fruit: {
    gain: 1.03,
    mix: {
      pad: [0.015, 0.2],
      keys: [0.16, 0.08],
      arp: [0.32, 0.08],
      lead: [0.24, 0.15],
      bass: [0.2, 0.02],
      kick: [0.32, 0.02],
      wood: [0.3, 0.06],
      hat: [0.07, 0.05],
      shaker: [0.13, 0.05],
    },
    padCutoff: [1400, 2600],
    voices: {
      pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'triangle'], detune: 9, attack: 0.6, release: 0.9 }),
      keys: (k, t, m, v, _d, out) => marimba(k, t, m, v, out),
      arp: (k, t, m, v, _d, out) => marimba(k, t, m, v, out),
      lead: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, STEEL, 0.006, 1.012),
      bass: bassPartials([[1, 1, 0.32], [2, 0.25, 0.1]]),
      kick: (k, t, _m, v, _d, out) => drum(k, t, 120, 52, v, out, 0.08),
      wood: (k, t, m, v, _d, out) => {
        const f = mtof(m) * 0.75
        drum(k, t, f * 1.35, f, v, out, 0.07)
        hiss(k, t, v * 0.25, out, { type: 'bandpass', freq: 3200, q: 1.5, attack: 0.001, tau: 0.008 })
      },
      hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, RIDE),
      shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, SHAKER),
    },
  },
  western: {
    gain: 2.3,
    mix: {
      pad: [0.03, 0.2],
      keys: [0.2, 0.15],
      arp: [0.24, 0.15],
      lead: [0.1, 0.25],
      bass: [0.2, 0.06],
      kick: [0.34, 0.03],
      snare: [0.12, 0.12],
      wood: [0.14, 0.1],
      shaker: [0.06, 0.1],
    },
    padCutoff: [1000, 1800],
    voices: {
      pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'sine'], detune: 4, attack: 1.2, release: 1.4 }),
      keys: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, GUITAR),
      arp: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, BANJO),
      lead: (k, t, m, v, d, out) => harmonica(k, t, mtof(m), v, d, out),
      bass: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, GUITAR_BASS),
      kick: (k, t, _m, v, _d, out) => drum(k, t, 80, 44, v, out, 0.1),
      snare: (k, t, _m, v, _d, out) => hiss(k, t, v, out, BRUSH),
      wood: (k, t, m, v, _d, out) => {
        drum(k, t, mtof(m) * 1.1, mtof(m), v, out, 0.025, 'triangle')
        hiss(k, t, v * 0.4, out, { type: 'bandpass', freq: 1800, q: 2, attack: 0.001, tau: 0.01 })
      },
      shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { ...SHAKER, freq: 4800, tau: 0.035 }),
    },
  },
  shrine: {
    gain: 1.5,
    mix: {
      pad: [0.05, 0.55],
      keys: [0.18, 0.4],
      arp: [0.2, 0.45],
      lead: [0.1, 0.55],
      bass: [0.15, 0.2],
      kick: [0.3, 0.15],
      wood: [0.14, 0.25],
      hat: [0.03, 0.3],
    },
    padCutoff: [1600, 3000],
    voices: {
      pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, SHO),
      keys: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, KOTO),
      arp: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, KOTO),
      lead: (k, t, m, v, d, out) => breathy(k, t, mtof(m), v, d, out, 0.3, 4.6, 0.14),
      bass: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, KOTO_LOW),
      kick: (k, t, _m, v, _d, out) => drum(k, t, 72, 50, v, out, 0.16),
      wood: (k, t, m, v, _d, out) => {
        drum(k, t, mtof(m) * 1.06, mtof(m), v, out, 0.05)
        hiss(k, t, v * 0.2, out, { type: 'bandpass', freq: 1400, q: 2.5, attack: 0.001, tau: 0.012 })
      },
      hat: (k, t, _m, v, _d, out) => {
        partials(k, t, 4200, v, out, [[1, 0.5, 0.07], [1.09, 0.4, 0.06]], 0.001)
        hiss(k, t, v * 0.5, out, { type: 'bandpass', freq: 7000, q: 3, attack: 0.002, tau: 0.04 })
      },
    },
  },
  clockwork: {
    gain: 1.2,
    mix: {
      pad: [0.04, 0.4],
      keys: [0.11, 0.35],
      arp: [0.15, 0.35],
      lead: [0.1, 0.4],
      bass: [0.12, 0.1],
      kick: [0.2, 0.05],
      tick: [0.06, 0.15],
      hat: [0.025, 0.1],
    },
    padCutoff: [1200, 2400],
    voices: {
      pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'triangle'], detune: 6, attack: 0.9, release: 1.2 }),
      keys: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, CELESTA, 0.0015),
      arp: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, MUSIC_BOX, 0.001),
      lead: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, MUSIC_BOX, 0.001),
      bass: bassPartials([[1, 1, 0.4], [2, 0.2, 0.1]]),
      kick: (k, t, _m, v, _d, out) => drum(k, t, 70, 45, v, out, 0.08),
      tick: (k, t, m, v, _d, out) => {
        partials(k, t, mtof(m), v, out, [[1, 0.6, 0.012], [2.7, 0.3, 0.006]], 0.0005)
        hiss(k, t, v * 0.5, out, { type: 'highpass', freq: 3500, q: 0.7, attack: 0.0005, tau: 0.005 })
      },
      hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 8000, q: 0.7, attack: 0.001, tau: 0.012 }),
    },
  },
}


/** 통통 튀는 신스 베이스: 톱니파가 열렸다 닫히는 짧은 옥타브 베이스. */
function bounceBass(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const o = k.c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(f, t)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 2.5
  lp.frequency.setValueAtTime(Math.min(2400, f * 14), t)
  lp.frequency.setTargetAtTime(f * 2.2, t + 0.004, 0.06)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.004)
  g.gain.setTargetAtTime(0, t + 0.004, 0.11)
  const end = t + 0.8
  o.connect(lp).connect(g).connect(out)
  o.start(t)
  o.stop(end)
  k.track(end)
}

/** 신스 팝 플럭: 톱니+사각 두 줄이 살짝 어긋나고 필터가 빠르게 닫힌다. 말렛과 다른 전자음. */
function synthPluck(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 3
  lp.frequency.setValueAtTime(Math.min(5200, f * 9), t)
  lp.frequency.setTargetAtTime(f * 1.5, t + 0.003, 0.05)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(0, t + 0.003, 0.09)
  const end = t + 0.6
  lp.connect(g).connect(out)
  for (const [type, detune] of [['sawtooth', -8], ['square', 8]] as const) {
    const o = k.c.createOscillator()
    o.type = type
    o.frequency.value = f
    o.detune.value = detune
    const og = k.c.createGain()
    og.gain.value = type === 'square' ? 0.5 : 0.8
    o.connect(og).connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 하우스 스탭: 어긋난 톱니 둘이 짧게 울리고 필터가 빠르게 닫힌다. 뒷박에 찍는 화음 한 방. */
function sawStab(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.5
  lp.frequency.setValueAtTime(Math.min(6500, f * 10), t)
  lp.frequency.setTargetAtTime(f * 1.8, t + 0.005, 0.07)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(0, t + 0.003, 0.08)
  const end = t + 0.5
  lp.connect(g).connect(out)
  for (const detune of [-12, 12]) {
    const o = k.c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.detune.value = detune
    o.connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 사각파 선율: 칩튠처럼 곧고 밝다. 음이 자리 잡은 뒤 약한 비브라토. */
function pulseLead(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const o = k.c.createOscillator()
  o.type = 'square'
  o.frequency.value = f
  const lfo = k.c.createOscillator()
  lfo.frequency.value = 6
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.linearRampToValueAtTime(0, t + 0.12)
  depth.gain.linearRampToValueAtTime(f * 0.005, t + 0.3)
  lfo.connect(depth).connect(o.frequency)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = Math.min(5200, f * 4)
  lp.Q.value = 0.8
  const g = k.c.createGain()
  const hold = t + Math.max(0.08, dur * 0.85)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.005)
  g.gain.setTargetAtTime(vel * 0.55, t + 0.005, 0.12)
  g.gain.setTargetAtTime(0, hold, 0.045)
  const end = hold + 0.3
  o.connect(lp).connect(g).connect(out)
  o.start(t)
  lfo.start(t)
  o.stop(end)
  lfo.stop(end)
  k.track(end)
}

/** 박수: 짧은 잡음 세 번이 어긋나게 겹친다. */
function clap(k: Tools, t: number, vel: number, out: AudioNode): void {
  ;[0, 0.011, 0.022].forEach((d, i) => hiss(k, t + d, vel * (i === 2 ? 1 : 0.7), out, { type: 'bandpass', freq: 1500, q: 1.1, attack: 0.001, tau: i === 2 ? 0.05 : 0.01 }))
}

/** 댄스 킥: 빠르게 떨어지는 사인 + 앞의 짧은 딱. */
function danceKick(k: Tools, t: number, vel: number, out: AudioNode): void {
  drum(k, t, 150, 46, vel, out, 0.075)
  hiss(k, t, vel * 0.3, out, { type: 'highpass', freq: 3000, q: 0.7, attack: 0.0005, tau: 0.004 })
}

/** 캔디 팝: 하우스풍 4박 킥과 박수, 뒷박 톱니 스탭, 사각파 선율, 16분 신스 플럭, 통통 베이스. */
const CANDY_KIT: Kit = {
  gain: 1.15,
  mix: {
    pad: [0.05, 0.25],
    keys: [0.2, 0.25],
    arp: [0.1, 0.2],
    lead: [0.16, 0.2],
    counter: [0.1, 0.25],
    bass: [0.34, 0.02],
    kick: [0.36, 0.02],
    snare: [0.32, 0.25],
    hat: [0.06, 0.04],
    shaker: [0.07, 0.04],
  },
  padCutoff: [1500, 2800],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'sawtooth'], detune: 11, attack: 0.3, release: 0.5 }),
    keys: (k, t, m, v, _d, out) => sawStab(k, t, m, v, out),
    arp: (k, t, m, v, _d, out) => synthPluck(k, t, m, v, out),
    lead: (k, t, m, v, d, out) => pulseLead(k, t, m, v, d, out),
    counter: (k, t, m, v, _d, out) => synthPluck(k, t, m + 12, v, out),
    bass: (k, t, m, v, _d, out) => bounceBass(k, t, m, v, out),
    kick: (k, t, _m, v, _d, out) => danceKick(k, t, v, out),
    snare: (k, t, _m, v, _d, out) => clap(k, t, v, out),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 9000, q: 0.7, attack: 0.001, tau: 0.012 }),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 7500, q: 0.7, attack: 0.002, tau: 0.05 }),
  },
}

/** 브라스 스탭: 톱니 둘이 25ms 동안 열리며 한 방 울리고 닫힌다. 빅밴드 혼 섹션의 짧은 찍기. */
function brassStab(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.2
  lp.frequency.setValueAtTime(f * 2.2, t)
  lp.frequency.linearRampToValueAtTime(Math.min(5000, f * 6), t + 0.03)
  lp.frequency.setTargetAtTime(f * 2, t + 0.05, 0.12)
  const g = k.c.createGain()
  const hold = t + Math.max(0.12, Math.min(0.35, dur * 0.7))
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.02)
  g.gain.setValueAtTime(vel * 0.85, hold)
  g.gain.setTargetAtTime(0, hold, 0.07)
  const end = hold + 0.4
  lp.connect(g).connect(out)
  for (const detune of [-7, 7]) {
    const o = k.c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.detune.value = detune
    o.connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 약음기 트럼펫: 톱니파를 좁은 대역으로 거르고 필터를 와와 흔든다. 늦게 들어오는 비브라토. */
function mutedTrumpet(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const o = k.c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(f * 0.985, t)
  o.frequency.exponentialRampToValueAtTime(f, t + 0.04)
  const lfo = k.c.createOscillator()
  lfo.frequency.value = 5.4
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.linearRampToValueAtTime(0, t + 0.2)
  depth.gain.linearRampToValueAtTime(f * 0.008, t + 0.5)
  lfo.connect(depth).connect(o.frequency)
  const bp = k.c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 3.5
  bp.frequency.setValueAtTime(Math.min(3000, f * 2), t)
  bp.frequency.linearRampToValueAtTime(Math.min(3600, f * 3.4), t + Math.max(0.1, dur * 0.4))
  const g = k.c.createGain()
  const hold = t + Math.max(0.1, dur * 0.9)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel * 1.3, t + 0.03)
  g.gain.setTargetAtTime(vel, t + 0.03, 0.15)
  g.gain.setTargetAtTime(0, hold, 0.06)
  const end = hold + 0.35
  o.connect(bp).connect(g).connect(out)
  o.start(t)
  lfo.start(t)
  o.stop(end)
  lfo.stop(end)
  k.track(end)
}

const HARP: PluckSpec = { bright: 0.7, decay: 0.995, pick: 0.15, seconds: 1.3 }
const RIDE_CYMBAL: NoiseSpec = { type: 'highpass', freq: 6500, q: 0.7, attack: 0.001, tau: 0.09 }

/** 로열: 빅밴드 혼 스탭 + 약음기 트럼펫 + 하프 + 걷는 베이스 + 라이드. */
const ROYAL_KIT: Kit = {
  gain: 1.7,
  mix: {
    pad: [0.04, 0.35],
    keys: [0.13, 0.25],
    arp: [0.2, 0.4],
    lead: [0.14, 0.3],
    bass: [0.2, 0.05],
    kick: [0.22, 0.03],
    snare: [0.08, 0.2],
    hat: [0.05, 0.2],
    shaker: [0.05, 0.15],
  },
  padCutoff: [900, 1700],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'triangle'], detune: 6, attack: 0.3, release: 0.7 }),
    keys: (k, t, m, v, d, out) => brassStab(k, t, m, v, d, out),
    arp: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, HARP),
    lead: (k, t, m, v, d, out) => mutedTrumpet(k, t, m, v, d, out),
    bass: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, GUITAR_BASS),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 85, 45, v, out, 0.09),
    snare: (k, t, _m, v, _d, out) => hiss(k, t, v, out, BRUSH),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, RIDE_CYMBAL),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { ...RIDE_CYMBAL, tau: 0.05 }),
  },
}

const KALIMBA: readonly Partial3[] = [[1, 1, 0.34], [6, 0.13, 0.05], [12.4, 0.04, 0.02]]
const WATER_BELL: readonly Partial3[] = [[1, 1, 0.9], [1.004, 0.5, 0.7], [2, 0.34, 0.5], [3.02, 0.12, 0.2]]
const ROUND_BASS: readonly Partial3[] = [[1, 1, 0.5], [2, 0.18, 0.14]]

/** 칼림바: 기음이 짧게 울고 고역 배음이 톡 튄다. 엄지가 튕기는 소리를 아주 작은 대역 잡음으로 더한다. */
function kalimba(k: Tools, t: number, m: number, v: number, out: AudioNode): void {
  partials(k, t, mtof(m), v, out, KALIMBA, 0.002)
  hiss(k, t, v * 0.12, out, { type: 'bandpass', freq: 1800, q: 1.5, attack: 0.0008, tau: 0.005 })
}

/** 소나 핑: 사인이 부드럽게 열리고 0.22초 뒤 작은 메아리가 한 번 온다. */
function sonarPing(k: Tools, t: number, m: number, v: number, out: AudioNode): void {
  partials(k, t, mtof(m), v, out, [[1, 1, 0.28]], 0.01)
  partials(k, t + 0.22, mtof(m), v * 0.4, out, [[1, 1, 0.2]], 0.01)
}

/** 물방울 «똑»: 위에서 아래로 떨어지는 짧은 사인. 타악 자리(wood)에 쓴다. */
function dropTap(k: Tools, t: number, vel: number, out: AudioNode): void {
  drum(k, t, 1500, 560, vel, out, 0.02)
}

/** 바닷속 동굴: 패드가 어둡게 깔리고 칼림바 아르페지오와 둥근 종 선율이 떠다닌다. 라운드의 대선율은 소나 핑. */
const DEEPSEA_KIT: Kit = {
  gain: 0.9,
  mix: {
    pad: [0.06, 0.35],
    keys: [0.14, 0.3],
    arp: [0.26, 0.3],
    lead: [0.26, 0.35],
    counter: [0.24, 0.3],
    bass: [0.22, 0.03],
    kick: [0.2, 0.02],
    wood: [0.18, 0.2],
    hat: [0.09, 0.1],
    shaker: [0.08, 0.15],
  },
  padCutoff: [700, 2400],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sine', 'triangle'], detune: 6, attack: 1.2, release: 1.8 }),
    keys: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, WATER_BELL, 0.006),
    arp: (k, t, m, v, _d, out) => kalimba(k, t, m, v, out),
    lead: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, WATER_BELL, 0.004),
    counter: (k, t, m, v, _d, out) => sonarPing(k, t, m, v, out),
    bass: bassPartials(ROUND_BASS),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 70, 48, v, out, 0.12),
    wood: (k, t, _m, v, _d, out) => dropTap(k, t, v, out),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'bandpass', freq: 7000, q: 0.9, attack: 0.001, tau: 0.02 }),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { ...SHAKER, freq: 4800, attack: 0.02, tau: 0.03 }),
  },
}

/** 가야금: 명주실 줄. 뜯은 직후 음이 살짝 올라가 자리 잡는다(농현). 고토보다 어둡고 부드럽다. */
const GAYAGEUM: PluckSpec = { bright: 0.5, decay: 0.9965, pick: 0.3, seconds: 1.5 }
/** 거문고: 굵은 줄을 술대로 내리쳐 어둡고 짧다. */
const GEOMUNGO: PluckSpec = { bright: 0.18, decay: 0.988, pick: 0.3, seconds: 1 }

function gayageum(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const { buffer, playbackRate } = k.pluckBuffer(midi, GAYAGEUM)
  const src = k.c.createBufferSource()
  src.buffer = buffer
  src.playbackRate.setValueAtTime(playbackRate * 1.018, t)
  src.playbackRate.exponentialRampToValueAtTime(playbackRate, t + 0.07)
  const g = k.c.createGain()
  const end = Math.min(t + buffer.duration / playbackRate, t + Math.max(0.25, dur) + 0.35)
  g.gain.setValueAtTime(vel, t)
  g.gain.setValueAtTime(vel, Math.max(t, end - 0.2))
  g.gain.linearRampToValueAtTime(0, end)
  src.connect(g).connect(out)
  src.start(t)
  src.stop(end + 0.01)
  k.track(end)
}

/** 해금: 톱니파 + 콧소리 대역통과 + 늦게 들어오는 5.5Hz 비브라토. 음은 아래에서 미끄러져 올라온다. */
function haegeum(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const o = k.c.createOscillator()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(f * 0.965, t)
  o.frequency.exponentialRampToValueAtTime(f, t + 0.07)
  const lfo = k.c.createOscillator()
  lfo.frequency.value = 5.5
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.setValueAtTime(0, t + 0.2)
  depth.gain.linearRampToValueAtTime(f * 0.011, t + 0.2 + Math.min(0.4, dur * 0.5))
  lfo.connect(depth).connect(o.frequency)
  const nasal = k.c.createBiquadFilter()
  nasal.type = 'bandpass'
  nasal.frequency.value = 1300
  nasal.Q.value = 1.1
  const body = k.c.createBiquadFilter()
  body.type = 'lowpass'
  body.frequency.value = Math.min(3600, f * 4)
  body.Q.value = 0.5
  const g = k.c.createGain()
  const hold = t + Math.max(0.15, dur * 0.92)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.07)
  g.gain.setValueAtTime(vel * 0.9, hold)
  g.gain.setTargetAtTime(0, hold, 0.1)
  const end = hold + 0.6
  o.connect(nasal).connect(g)
  const bodyGain = k.c.createGain()
  bodyGain.gain.value = 0.5
  o.connect(body).connect(bodyGain).connect(g)
  g.connect(out)
  for (const node of [o, lfo]) {
    node.start(t)
    node.stop(end)
  }
  hiss(k, t, vel * 0.12, out, { type: 'bandpass', freq: 3000, q: 1, attack: 0.01, tau: 0.05 })
  k.track(end)
}

/** 대금: 숨이 섞인 관악에 청(갈대 막)의 높은 울림 한 겹. 해금보다 맑고 빠르게 열린다. */
function daegeum(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  breathy(k, t, mtof(midi), vel, dur, out, 0.34, 5.2, 0.05)
  hiss(k, t, vel * 0.1, out, { type: 'highpass', freq: 4500, q: 0.7, attack: 0.03, tau: Math.max(0.08, dur * 0.4) })
}

/** 징: 낮게 부풀어 오르는 울림. 맥놀이하는 두 줄 + 위 배음. */
const JING: readonly Partial3[] = [[1, 1, 0.7], [1.008, 0.7, 0.65], [2.32, 0.2, 0.4], [3.12, 0.1, 0.25]]

/** 꽹과리: 놋쇠. 정수배가 아닌 배음이 한꺼번에 울고 짧게 끊긴다. */
const KKWAENG: readonly Partial3[] = [[1, 1, 0.12], [1.47, 0.65, 0.1], [2.12, 0.5, 0.08], [2.91, 0.36, 0.06], [3.76, 0.22, 0.045]]

/** 한복 야시장: 가야금 분산화음, 해금 선율(말판은 대금), 거문고, 장구(궁편·채편), 꽹과리, 징. */
const HANBOK_KIT: Kit = {
  gain: 2,
  mix: {
    keys: [0.22, 0.3],
    arp: [0.18, 0.35],
    lead: [0.16, 0.35],
    bass: [0.2, 0.08],
    kick: [0.3, 0.1],
    snare: [0.12, 0.15],
    hat: [0.03, 0.2],
    gong: [0.2, 0.3],
  },
  padCutoff: [1200, 2200],
  voices: {
    keys: (k, t, m, v, d, out) => gayageum(k, t, m, v, d, out),
    arp: (k, t, m, v, d, out) => gayageum(k, t, m, v, d, out),
    lead: (k, t, m, v, d, out) => haegeum(k, t, m, v, d, out),
    bass: (k, t, m, v, d, out) => {
      pluck(k, t, m, v, d, out, GEOMUNGO)
      hiss(k, t, v * 0.18, out, { type: 'bandpass', freq: 900, q: 1.5, attack: 0.001, tau: 0.008 })
    },
    kick: (k, t, _m, v, _d, out) => {
      drum(k, t, 105, 72, v, out, 0.12)
      hiss(k, t, v * 0.2, out, { type: 'lowpass', freq: 500, q: 0.7, attack: 0.001, tau: 0.02 })
    },
    snare: (k, t, _m, v, _d, out) => {
      hiss(k, t, v, out, { type: 'bandpass', freq: 2800, q: 2.2, attack: 0.001, tau: 0.028 })
      drum(k, t, 430, 330, v * 0.55, out, 0.03, 'triangle')
    },
    hat: (k, t, _m, v, _d, out) => {
      partials(k, t, 1180, v, out, KKWAENG, 0.001)
      hiss(k, t, v * 0.3, out, { type: 'highpass', freq: 3500, q: 0.7, attack: 0.001, tau: 0.01 })
    },
    gong: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, JING, 0.12),
  },
  freeVoices: {
    lead: (k, t, m, v, d, out) => daegeum(k, t, m, v * 0.7, d, out),
  },
}

/** 슈퍼소 스탭: 톱니 셋(−14·0·+14센트)이 한꺼번에 울리고 필터가 빠르게 닫힌다. 오프비트 코드 찌르기용. */
function superStab(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.5
  lp.frequency.setValueAtTime(Math.min(7000, f * 8), t)
  lp.frequency.setTargetAtTime(f * 1.8, t + 0.004, 0.07)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.004)
  g.gain.setTargetAtTime(0, t + 0.004, 0.09)
  const end = t + 0.55
  lp.connect(g).connect(out)
  for (const detune of [-14, 0, 14]) {
    const o = k.c.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.detune.value = detune
    o.connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 펄스 아르페지오: 사각파 둘이 살짝 어긋나고 필터가 닫히는 짧은 음. */
function pulseArp(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 2
  lp.frequency.setValueAtTime(Math.min(6500, f * 7), t)
  lp.frequency.setTargetAtTime(f * 1.6, t + 0.003, 0.045)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(0, t + 0.003, 0.06)
  const end = t + 0.4
  lp.connect(g).connect(out)
  for (const detune of [-10, 10]) {
    const o = k.c.createOscillator()
    o.type = 'square'
    o.frequency.value = f
    o.detune.value = detune
    o.connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 신스 리드: 톱니 + 사각, 비브라토는 음이 자리 잡은 뒤에 들어온다. 길이는 악보의 음 길이를 따른다. */
function synthLead(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const hold = t + Math.max(0.12, dur * 0.9)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 0.9
  lp.frequency.setValueAtTime(f * 5, t)
  lp.frequency.setTargetAtTime(f * 3, t + 0.02, 0.2)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.01)
  g.gain.setValueAtTime(vel * 0.8, hold)
  g.gain.setTargetAtTime(0, hold, 0.07)
  const end = hold + 0.45
  lp.connect(g).connect(out)
  const lfo = k.c.createOscillator()
  lfo.frequency.value = 5.6
  const depth = k.c.createGain()
  depth.gain.setValueAtTime(0, t)
  depth.gain.linearRampToValueAtTime(0, t + 0.2)
  depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.45)
  lfo.connect(depth)
  lfo.start(t)
  lfo.stop(end)
  for (const [type, level] of [['sawtooth', 0.7], ['square', 0.4]] as const) {
    const o = k.c.createOscillator()
    o.type = type
    o.frequency.value = f
    depth.connect(o.frequency)
    const og = k.c.createGain()
    og.gain.value = level
    o.connect(og).connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 하우스 베이스: 톱니 + 서브 사인, 필터는 닫아 두고 짧게 끊어 킥 사이를 채운다. */
function houseBass(k: Tools, t: number, midi: number, vel: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.8
  lp.frequency.setValueAtTime(Math.min(1800, f * 9), t)
  lp.frequency.setTargetAtTime(f * 2.4, t + 0.004, 0.08)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.005)
  g.gain.setTargetAtTime(0, t + 0.005, 0.1)
  const end = t + 0.6
  lp.connect(g).connect(out)
  const saw = k.c.createOscillator()
  saw.type = 'sawtooth'
  saw.frequency.value = f
  saw.connect(lp)
  const sub = k.c.createOscillator()
  sub.type = 'sine'
  sub.frequency.value = f
  const sg = k.c.createGain()
  sg.gain.value = 0.6
  sub.connect(sg).connect(g)
  for (const o of [saw, sub]) {
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 손뼉: 대역 잡음 세 번의 짧은 겹과 꼬리. 핑거 스냅보다 넓고 거칠다. */
function handClap(k: Tools, t: number, vel: number, out: AudioNode): void {
  const burst = { type: 'bandpass' as const, q: 1.1, attack: 0.001, tau: 0.012 }
  hiss(k, t, vel, out, { ...burst, freq: 1700 })
  hiss(k, t + 0.009, vel * 0.9, out, { ...burst, freq: 2100 })
  hiss(k, t + 0.018, vel * 0.75, out, { ...burst, freq: 1900 })
  hiss(k, t + 0.027, vel * 0.5, out, { type: 'bandpass', freq: 1500, q: 0.8, attack: 0.002, tau: 0.05 })
}

/** 아이돌: 슈퍼소 스탭·펄스 아르페지오·신스 리드·하우스 베이스·4박 킥·손뼉. */
const IDOL_KIT: Kit = {
  gain: 0.96,
  mix: {
    pad: [0.05, 0.2],
    keys: [0.16, 0.12],
    arp: [0.1, 0.2],
    lead: [0.14, 0.2],
    bass: [0.3, 0.02],
    kick: [0.3, 0.02],
    snare: [0.3, 0.1],
    hat: [0.05, 0.04],
  },
  padCutoff: [1600, 3000],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'sawtooth'], detune: 12, attack: 0.35, release: 0.6 }),
    keys: (k, t, m, v, _d, out) => superStab(k, t, m, v, out),
    arp: (k, t, m, v, _d, out) => pulseArp(k, t, m, v, out),
    lead: (k, t, m, v, d, out) => synthLead(k, t, m, v, d, out),
    bass: (k, t, m, v, _d, out) => houseBass(k, t, m, v, out),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 150, 48, v, out, 0.075),
    snare: (k, t, _m, v, _d, out) => handClap(k, t, v, out),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { ...RIDE, freq: 8000, tau: 0.018 }),
  },
}

/** 뮤트된 사각파 플럭: 필터가 빠르게 닫혀 둥근 «뽁». 선율·반주용. */
function mutedSquare(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const f = mtof(midi)
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 1.4
  lp.frequency.setValueAtTime(Math.min(3200, f * 7), t)
  lp.frequency.setTargetAtTime(f * 1.4, t + 0.004, 0.07)
  const g = k.c.createGain()
  const tau = Math.min(0.2, 0.07 + dur * 0.05)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.004)
  g.gain.setTargetAtTime(0, t + 0.004, tau)
  const end = t + 0.004 + tau * 6
  lp.connect(g).connect(out)
  for (const detune of [-6, 6]) {
    const o = k.c.createOscillator()
    o.type = 'square'
    o.frequency.value = f
    o.detune.value = detune
    const og = k.c.createGain()
    og.gain.value = 0.5
    o.connect(og).connect(lp)
    o.start(t)
    o.stop(end)
  }
  k.track(end)
}

/** 모루 핑: 비정수 배음(1 : 2.76 : 5.40)이 짧게 울린다. 타악 자리(wood)에 쓴다. */
const ANVIL_PING: readonly Partial3[] = [[1, 1, 0.16], [2.76, 0.6, 0.11], [5.4, 0.3, 0.06]]

/** 화산 대장간: 따뜻한 패드 위에 뮤트된 사각파 플럭이 뛰고, 둥근 북과 모루 핑이 박을 친다. 프리스핀은 금관풍 톱니 대선율이 얹힌다. */
const FORGE_KIT: Kit = {
  gain: 0.68,
  mix: {
    pad: [0.13, 0.3],
    keys: [0.26, 0.25],
    arp: [0.2, 0.25],
    lead: [0.34, 0.3],
    counter: [0.12, 0.3],
    bass: [0.16, 0.03],
    kick: [0.2, 0.02],
    wood: [0.5, 0.3],
    shaker: [0.14, 0.12],
  },
  padCutoff: [900, 2600],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'sine'], detune: 8, attack: 0.9, release: 1.2 }),
    keys: (k, t, m, v, d, out) => mutedSquare(k, t, m, v * 0.7, d, out),
    lead: (k, t, m, v, d, out) => pad(k, t, mtof(m), v * 0.55, Math.min(d, 1.2), out, { types: ['square', 'sawtooth'], detune: 5, attack: 0.025, release: 0.18 }),
    counter: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'sawtooth'], detune: 9, attack: 0.05, release: 0.3 }),
    bass: bassPartials([[1, 1, 0.45], [2, 0.22, 0.14], [3, 0.06, 0.07]]),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 105, 52, v, out, 0.1),
    wood: (k, t, _m, v, _d, out) => partials(k, t, 700, v, out, ANVIL_PING, 0.001),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { ...SHAKER, freq: 5400, attack: 0.01, tau: 0.03 }),
  },
}

/** 정원 칼림바: 몸통이 나무라 기음이 짧고 동그랗고, 금속 혀 배음(x5.4)이 톡 튄다. 바닷속 칼림바보다 어둡고 짧다. */

const GARDEN_KALIMBA: readonly Partial3[] = [[1, 1, 0.26], [2.003, 0.2, 0.08], [5.4, 0.07, 0.03]]

/** 대나무 윈드차임: 기음 하나가 가늘게 길게 울고 세 배음이 살짝 어긋난다. */

const BAMBOO_CHIME: readonly Partial3[] = [[1, 1, 0.22], [2.99, 0.14, 0.07]]

/** 나무 몸통 잔울림 없는 부드러운 건반(셀레스타보다 어둡다). */

const SOFT_WOOD: readonly Partial3[] = [[1, 1, 0.5], [2, 0.14, 0.18]]

/** 손으로 뜯는 낮은 줄: 어둡고 짧다(업라이트 피치카토 결). */

const GARDEN_BASS: PluckSpec = { bright: 0.1, decay: 0.988, pick: 0.32, seconds: 0.8 }



function gardenKalimba(k: Tools, t: number, m: number, v: number, out: AudioNode): void {

  partials(k, t, mtof(m), v, out, GARDEN_KALIMBA, 0.002)

  hiss(k, t, v * 0.14, out, { type: 'bandpass', freq: 1300, q: 1.4, attack: 0.0008, tau: 0.005 })

}



/** 온실: 칼림바 아르페지오 + 부드러운 피리 선율 + 브러시 셰이커. 정원 프리스핀의 대선율은 대나무 윈드차임. */

const GARDEN_KIT: Kit = {

  gain: 1.15,

  mix: {

    pad: [0.03, 0.3],

    keys: [0.12, 0.2],

    arp: [0.2, 0.25],

    lead: [0.3, 0.35],

    counter: [0.26, 0.45],

    bass: [0.26, 0.02],

    kick: [0.26, 0.02],

    wood: [0.26, 0.12],

    shaker: [0.2, 0.1],

  },

  padCutoff: [800, 2000],

  voices: {

    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sine', 'triangle'], detune: 5, attack: 1, release: 1.6 }),

    keys: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, SOFT_WOOD, 0.01),

    arp: (k, t, m, v, _d, out) => gardenKalimba(k, t, m, v, out),

    lead: (k, t, m, v, d, out) => breathy(k, t, mtof(m), v, d, out, 0.26, 4.8, 0.07),

    counter: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, BAMBOO_CHIME, 0.002),

    bass: (k, t, m, v, d, out) => pluck(k, t, m, v, d, out, GARDEN_BASS),

    kick: (k, t, _m, v, _d, out) => drum(k, t, 95, 60, v, out, 0.07),

    wood: (k, t, _m, v, _d, out) => drum(k, t, 900, 520, v, out, 0.012, 'triangle'),

    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'bandpass', freq: 5400, q: 0.9, attack: 0.02, tau: 0.04 }),

  },

}

// ── aurora-ice-palace (frost) ─────────────────────────────

/** 결정 종: 비정수 배음(1.414·2.236)이 짧게 울린다. 정수 배음 종·글로켄과 갈린다. */
const ICE_BELL: readonly Partial3[] = [[1, 1, 0.7], [1.414, 0.5, 0.45], [2.236, 0.2, 0.2], [3.7, 0.07, 0.08]]
const FROST_HARP: PluckSpec = { bright: 0.42, decay: 0.9968, pick: 0.25, seconds: 1.7 }

/** 하프: 줄을 뜯은 직후 밝고 곧 둥글어진다. 음정 휘어짐 없음. */
function harp(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const { buffer, playbackRate } = k.pluckBuffer(midi, FROST_HARP)
  const src = k.c.createBufferSource()
  src.buffer = buffer
  src.playbackRate.setValueAtTime(playbackRate, t)
  const g = k.c.createGain()
  const end = Math.min(t + buffer.duration / playbackRate, t + Math.max(0.3, dur) + 0.5)
  g.gain.setValueAtTime(vel, t)
  g.gain.setValueAtTime(vel, Math.max(t, end - 0.25))
  g.gain.linearRampToValueAtTime(0, end)
  src.connect(g).connect(out)
  src.start(t)
  src.stop(end + 0.01)
  k.track(end)
}

/** 높은 FM 대선율: 변조기를 기음의 1.414배로 잡아 얼음처럼 차갑고 비정수인 소리. */
function iceFm(k: Tools, t: number, f: number, vel: number, out: AudioNode): void {
  const car = k.c.createOscillator()
  const mod = k.c.createOscillator()
  const modGain = k.c.createGain()
  car.frequency.value = f
  mod.frequency.value = f * 1.414
  modGain.gain.setValueAtTime(f * 1.4, t)
  modGain.gain.setTargetAtTime(f * 0.25, t, 0.18)
  mod.connect(modGain).connect(car.frequency)
  const g = k.c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.01)
  g.gain.setTargetAtTime(0, t + 0.01, 0.34)
  const end = t + 1.6
  car.connect(g).connect(out)
  car.start(t)
  mod.start(t)
  car.stop(end)
  mod.stop(end)
  k.track(end)
}

/** 극야의 얼음 궁전: 디튠 톱니 오로라 패드가 깔리고 하프와 결정 종이 떠다닌다. 라운드의 대선율은 높은 FM. */
const FROST_KIT: Kit = {
  gain: 0.92,
  mix: {
    pad: [0.07, 0.4],
    keys: [0.13, 0.35],
    arp: [0.24, 0.35],
    lead: [0.22, 0.4],
    counter: [0.2, 0.35],
    bass: [0.2, 0.04],
    kick: [0.2, 0.02],
    hat: [0.08, 0.1],
    shaker: [0.1, 0.2],
  },
  padCutoff: [500, 1900],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sawtooth', 'sawtooth'], detune: 10, attack: 1.5, release: 2 }),
    keys: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, ICE_BELL, 0.012),
    arp: (k, t, m, v, d, out) => harp(k, t, m, v, d, out),
    lead: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, ICE_BELL, 0.03),
    counter: (k, t, m, v, _d, out) => iceFm(k, t, mtof(m), v, out),
    bass: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'sine'], detune: 4, attack: 0.35, release: 0.7 }),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 62, 40, v, out, 0.14),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 8800, q: 0.7, attack: 0.001, tau: 0.016 }),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'bandpass', freq: 5200, q: 0.9, attack: 0.03, tau: 0.045 }),
  },
}

// ── marble-arcade (arcade) ────────────────────────────────

const pulseWaves = new WeakMap<BaseAudioContext, Map<number, PeriodicWave>>()

/** 듀티 `duty`(0~1) 펄스파. 사각파(0.5)보다 코맹맹이고 가는 8비트 리드 소리. */
function pulseWave(c: BaseAudioContext, duty: number): PeriodicWave {
  let byDuty = pulseWaves.get(c)
  if (!byDuty) {
    byDuty = new Map()
    pulseWaves.set(c, byDuty)
  }
  const cached = byDuty.get(duty)
  if (cached) return cached
  const n = 48
  const real = new Float32Array(n + 1)
  const imag = new Float32Array(n + 1)
  for (let h = 1; h <= n; h++) {
    real[h] = (2 / (h * Math.PI)) * Math.sin(2 * Math.PI * h * duty)
    imag[h] = (2 / (h * Math.PI)) * (1 - Math.cos(2 * Math.PI * h * duty))
  }
  const wave = c.createPeriodicWave(real, imag)
  byDuty.set(duty, wave)
  return wave
}

/** 8비트 펄스 한 음: 곧게 켜졌다 끝에서 뚝 끊긴다. `hold`는 길이 비율, `tau`는 몸통 감쇠. */
function chipPulse(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode, duty: number, tau: number, cutoff = 4200): void {
  const f = mtof(midi)
  const o = k.c.createOscillator()
  o.setPeriodicWave(pulseWave(k.c, duty))
  o.frequency.value = f
  const lp = k.c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = Math.min(cutoff, f * 6)
  lp.Q.value = 0.5
  const g = k.c.createGain()
  const hold = t + Math.max(0.05, dur * 0.9)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(vel * 0.6, t + 0.003, tau)
  g.gain.setValueAtTime(vel * 0.6, hold)
  g.gain.linearRampToValueAtTime(0, hold + 0.02)
  const end = hold + 0.03
  o.connect(lp).connect(g).connect(out)
  o.start(t)
  o.stop(end)
  k.track(end)
}

/** 8비트 삼각파 베이스: 통통 튀고 짧다. */
function chipBass(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  const o = k.c.createOscillator()
  o.type = 'triangle'
  o.frequency.value = mtof(midi)
  const g = k.c.createGain()
  const hold = t + Math.max(0.06, Math.min(dur, 0.3))
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vel, t + 0.003)
  g.gain.setTargetAtTime(vel * 0.5, t + 0.003, 0.09)
  g.gain.setValueAtTime(vel * 0.5, hold)
  g.gain.linearRampToValueAtTime(0, hold + 0.02)
  const end = hold + 0.03
  o.connect(g).connect(out)
  o.start(t)
  o.stop(end)
  k.track(end)
}

/** 오락실 캐비닛 속 칩튠: 25% 펄스 리드가 아르페지오 위를 달리고 삼각파 베이스가 받친다. 구슬 폭포에서는 12.5% 대선율이 한 옥타브 위에서 얹힌다. */
const ARCADE_KIT: Kit = {
  gain: 1.6,
  mix: {
    pad: [0.03, 0.1],
    keys: [0.1, 0.1],
    arp: [0.12, 0.12],
    lead: [0.18, 0.12],
    counter: [0.12, 0.1],
    bass: [0.26, 0.02],
    kick: [0.26, 0.02],
    snare: [0.2, 0.04],
    hat: [0.07, 0.04],
  },
  padCutoff: [900, 2200],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'triangle'], detune: 4, attack: 0.25, release: 0.4 }),
    keys: (k, t, m, v, d, out) => chipPulse(k, t, m, v, Math.min(d, 0.25), out, 0.5, 0.05, 3000),
    arp: (k, t, m, v, d, out) => chipPulse(k, t, m, v, Math.min(d, 0.2), out, 0.5, 0.035, 3600),
    lead: (k, t, m, v, d, out) => chipPulse(k, t, m, v, d, out, 0.25, 0.2, 4600),
    counter: (k, t, m, v, d, out) => chipPulse(k, t, m, v, Math.min(d, 0.22), out, 0.125, 0.05, 4400),
    bass: (k, t, m, v, d, out) => chipBass(k, t, m, v, d, out),
    kick: (k, t, _m, v, _d, out) => drum(k, t, 170, 46, v, out, 0.05, 'triangle'),
    snare: (k, t, _m, v, _d, out) => {
      hiss(k, t, v, out, { type: 'bandpass', freq: 2400, q: 0.7, attack: 0.001, tau: 0.05 })
      drum(k, t, 220, 130, v * 0.5, out, 0.03, 'triangle')
    },
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 9500, q: 0.7, attack: 0.001, tau: 0.011 }),
  },
}

// ── poker-tea-house (teahouse) ────────────────────────────

/** 업라이트 피아노: 배음 6개가 제각기 사그라들고(높은 배음일수록 빨리) 해머 잡음이 «톡» 앞선다. */
const TEA_PIANO: readonly Partial3[] = [[1, 1, 0.75], [2, 0.5, 0.45], [3, 0.32, 0.28], [4, 0.2, 0.18], [5.01, 0.12, 0.11], [6.02, 0.07, 0.07]]
const TEA_BASS: PluckSpec = { bright: 0.3, decay: 0.989, pick: 0.28, seconds: 1.2 }
const TEA_HAMMER: NoiseSpec = { type: 'bandpass', freq: 2000, q: 0.8, attack: 0.001, tau: 0.012 }

function teaPiano(k: Tools, t: number, midi: number, vel: number, _dur: number, out: AudioNode): void {
  partials(k, t, mtof(midi), vel * 0.8, out, TEA_PIANO, 0.002)
  hiss(k, t, vel * 0.35, out, TEA_HAMMER)
}

/** 뜯는 콘트라베이스: 줄 뜯기 + 손가락 «쿵». */
function uprightBass(k: Tools, t: number, midi: number, vel: number, dur: number, out: AudioNode): void {
  pluck(k, t, midi, vel * 1.1, dur, out, TEA_BASS)
  drum(k, t, 150, 70, vel * 0.4, out, 0.03)
}

const TEA_RAIN: NoiseSpec = { type: 'bandpass', freq: 4200, q: 0.35, attack: 0.3, tau: 0.5 }
const TEA_BRUSH: NoiseSpec = { type: 'bandpass', freq: 3400, q: 0.5, attack: 0.05, tau: 0.09 }

/** 비 오는 오후의 피아노 트리오. 빗소리 층(잡음)과 드문 물방울 클릭이 깔린다. */
const TEAHOUSE_KIT: Kit = {
  gain: 1.4,
  mix: {
    pad: [0.04, 0.4],
    keys: [0.24, 0.25],
    arp: [0.22, 0.28],
    lead: [0.34, 0.3],
    counter: [0.18, 0.35],
    bass: [0.34, 0.03],
    snare: [0.2, 0.2],
    hat: [0.1, 0.15],
    shaker: [0.2, 0.3],
    tick: [0.09, 0.35],
  },
  padCutoff: [500, 1500],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['sine', 'triangle'], detune: 6, attack: 1.4, release: 1.8 }),
    keys: (k, t, m, v, d, out) => teaPiano(k, t, m, v, d, out),
    arp: (k, t, m, v, d, out) => teaPiano(k, t, m, v, d, out),
    lead: (k, t, m, v, d, out) => teaPiano(k, t, m, v * 1.1, d, out),
    counter: (k, t, m, v, d, out) => teaPiano(k, t, m, v, d, out),
    bass: (k, t, m, v, d, out) => uprightBass(k, t, m, v, d, out),
    snare: (k, t, _m, v, _d, out) => hiss(k, t, v, out, TEA_BRUSH),
    hat: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'highpass', freq: 7400, q: 0.8, attack: 0.001, tau: 0.07 }),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, TEA_RAIN),
    tick: (k, t, _m, v, _d, out) => drum(k, t, 2400, 1300, v, out, 0.008),
  },
}

/** 토이 피아노: 쇠막대를 해머로 쳐서 비정수 배음(1 : 2.76 : 5.4)이 짧게 «팅» 한다. */
const TOY_PIANO: readonly Partial3[] = [[1, 1, 0.16], [2.76, 0.7, 0.08], [5.4, 0.4, 0.04], [8.9, 0.15, 0.02]]
/** 펠트 피아노: 천을 씌운 해머라 둥글고 짧다. */
const FELT_PIANO: readonly Partial3[] = [[1, 1, 0.2], [2, 0.16, 0.1], [3, 0.04, 0.05]]
/** 고무줄 저음: 퉁긴 직후 음이 내려앉아 자리 잡는다. */
const RUBBER_BASS: readonly Partial3[] = [[1, 1, 0.22], [2, 0.12, 0.08]]

function toyPiano(k: Tools, t: number, m: number, v: number, out: AudioNode): void {
  partials(k, t, mtof(m), v, out, TOY_PIANO, 0.001)
  hiss(k, t, v * 0.2, out, { type: 'bandpass', freq: 3200, q: 1.2, attack: 0.0005, tau: 0.004 })
}

function feltPiano(k: Tools, t: number, m: number, v: number, out: AudioNode): void {
  partials(k, t, mtof(m), v, out, FELT_PIANO, 0.004)
  hiss(k, t, v * 0.1, out, { type: 'lowpass', freq: 900, q: 0.7, attack: 0.001, tau: 0.01 })
}

/** 나무 블록 «톡»: 대역 잡음 + 짧은 사인. */
function woodBlock(k: Tools, t: number, vel: number, out: AudioNode): void {
  hiss(k, t, vel * 0.9, out, { type: 'bandpass', freq: 1400, q: 2.2, attack: 0.0005, tau: 0.008 })
  drum(k, t, 900, 700, vel * 0.7, out, 0.012)
}

/** 래칫 «드륵»: 아주 짧은 고역 잡음. */
function ratchetTick(k: Tools, t: number, vel: number, out: AudioNode): void {
  hiss(k, t, vel, out, { type: 'bandpass', freq: 3600, q: 3, attack: 0.0004, tau: 0.006 })
}

/** 장난감 방 왈츠: 토이 피아노 선율, 펠트 피아노 쿵짝짝, 고무줄 저음, 나무 블록과 셰이커. 프리스핀의 대선율은 높은 토이 피아노. */
const TOYBOX_KIT: Kit = {
  gain: 1.6,
  mix: {
    pad: [0.025, 0.3],
    keys: [0.26, 0.15],
    arp: [0.2, 0.3],
    lead: [0.34, 0.2],
    counter: [0.24, 0.3],
    bass: [0.24, 0.03],
    wood: [0.4, 0.08],
    hat: [0.2, 0.05],
    shaker: [0.2, 0.1],
  },
  padCutoff: [600, 2000],
  voices: {
    pad: (k, t, m, v, d, out) => pad(k, t, mtof(m), v, d, out, { types: ['triangle', 'sine'], detune: 5, attack: 1.0, release: 1.6 }),
    keys: (k, t, m, v, _d, out) => feltPiano(k, t, m, v, out),
    arp: (k, t, m, v, _d, out) => toyPiano(k, t, m, v, out),
    lead: (k, t, m, v, _d, out) => toyPiano(k, t, m, v, out),
    counter: (k, t, m, v, _d, out) => toyPiano(k, t, m + 12, v, out),
    bass: (k, t, m, v, _d, out) => partials(k, t, mtof(m), v, out, RUBBER_BASS, 0.004, 1.35),
    wood: (k, t, _m, v, _d, out) => woodBlock(k, t, v, out),
    hat: (k, t, _m, v, _d, out) => ratchetTick(k, t, v, out),
    shaker: (k, t, _m, v, _d, out) => hiss(k, t, v, out, { type: 'bandpass', freq: 5200, q: 0.9, attack: 0.015, tau: 0.03 }),
  },
}

const KITS: Record<AudioPreset, Kit> = { ...BASE_KITS, candy: CANDY_KIT, royal: ROYAL_KIT, deepsea: DEEPSEA_KIT, hanbok: HANBOK_KIT, idol: IDOL_KIT, forge: FORGE_KIT, garden: GARDEN_KIT, frost: FROST_KIT, arcade: ARCADE_KIT, teahouse: TEAHOUSE_KIT, toybox: TOYBOX_KIT }

// ── 조립 ──────────────────────────────────────────────────

export function createBgmVoices(c: BaseAudioContext, preset: AudioPreset, dest: AudioNode): BgmVoices {
  const kit = KITS[preset]
  const output = c.createGain()
  const tone = c.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 9000
  tone.Q.value = 0.5
  const lowCut = c.createBiquadFilter()
  lowCut.type = 'highpass'
  lowCut.frequency.value = 35
  tone.connect(lowCut).connect(output).connect(dest)
  const reverb = c.createConvolver()
  reverb.buffer = roomImpulse(c)
  reverb.connect(tone)
  const padFilter = c.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = kit.padCutoff[0]
  padFilter.Q.value = 0.4
  padFilter.connect(tone)
  const buses = new Map<BgmRole, GainNode>()
  let bright = false
  const plucks = new Map<string, { buffer: AudioBuffer; playbackRate: number }>()
  let ends: number[] = []

  const tools: Tools = {
    c,
    noise: noiseBuffer(c),
    track(end) {
      ends.push(end)
    },
    pluckBuffer(midi, spec) {
      const key = `${spec.bright}:${spec.decay}:${spec.pick}:${midi}`
      let entry = plucks.get(key)
      if (entry) return entry
      const length = Math.floor(KS_RATE * spec.seconds)
      const { data, playbackRate } = karplusStrong(length, KS_RATE, mtof(midi), spec)
      const buffer = c.createBuffer(1, length, KS_RATE)
      buffer.getChannelData(0).set(data)
      entry = { buffer, playbackRate }
      if (plucks.size >= KS_CACHE_LIMIT) plucks.delete(plucks.keys().next().value!)
      plucks.set(key, entry)
      return entry
    },
  }

  function bus(role: BgmRole): GainNode {
    let g = buses.get(role)
    if (g) return g
    const [level, send] = kit.mix[role] ?? [0.1, 0.2]
    g = c.createGain()
    g.gain.value = level * kit.gain
    const dry = role === 'pad' ? padFilter : tone
    const pan = PAN[role]
    if (pan !== undefined && typeof c.createStereoPanner === 'function') {
      const panner = c.createStereoPanner()
      panner.pan.value = pan
      g.connect(panner).connect(dry)
    } else {
      g.connect(dry)
    }
    const sendGain = c.createGain()
    sendGain.gain.value = send
    g.connect(sendGain).connect(reverb)
    buses.set(role, g)
    return g
  }

  return {
    output,
    play(note, time, spb) {
      const voice = (bright ? kit.freeVoices?.[note.role] : undefined) ?? kit.voices[note.role]
      if (!voice) return
      ends = ends.filter((e) => e > time)
      const essential = note.role === 'pad' || note.role === 'bass' || note.role === 'kick'
      if (!essential && ends.length >= BGM_MAX_VOICES) return
      voice(tools, time, note.midi, note.vel ** 1.4, note.dur * spb, bus(note.role))
    },
    setBright(on, time) {
      bright = on
      padFilter.frequency.setTargetAtTime(kit.padCutoff[on ? 1 : 0], time, 0.6)
      tone.frequency.setTargetAtTime(on ? 12000 : 9000, time, 0.6)
    },
    activeVoices(time) {
      return ends.filter((e) => e > time).length
    },
    dispose() {
      output.disconnect()
      plucks.clear()
      buses.clear()
      ends = []
    },
  }
}

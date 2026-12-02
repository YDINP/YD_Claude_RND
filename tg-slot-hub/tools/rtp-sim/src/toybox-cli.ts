/**
 * turning-toy-box(돌아가는 장난감 상자) 수학 모델 빌더 + 빠른 튜닝 표본.
 *
 * 스트립은 개수표(릴마다 같은 구성)를 고정 시드로 섞어 만든다. 섞기 규칙: 같은 심볼 3연속 금지(원형),
 * 스캐터끼리 원형 거리 `rows` 미만 금지(한 릴 창에 2장이 동시에 보이지 않게). 결과는 시드에서 항상 같다.
 *
 * ```
 * pnpm --filter @tgslot/rtp-sim exec tsx src/toybox-cli.ts build [--params p.json] [--write]
 * pnpm --filter @tgslot/rtp-sim exec tsx src/toybox-cli.ts sim --spins 500000 --seed a [--params p.json]
 * ```
 * 정식 수치는 `run audit turning-toy-box`가 낸다. `sim`은 손잡이를 고를 때만 쓰는 근사 표본이다.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createSeededRng, parseGameMath, spinUnchecked } from '@tgslot/slot-engine'
import type { GameMath, Rng, RoundState } from '@tgslot/slot-engine'
import { gamesDir } from './paths.js'

export interface ToyBoxParams {
  /** 기본 스트립 개수표(릴마다 같다). */
  base: Record<string, number>
  /** 프리스핀 스트립 개수표. */
  free: Record<string, number>
  paytable: Record<string, Record<string, number>>
  counts: Record<string, number>
  retrigger: number
  maxTotal: number
  maxWinCap: number
  maxCascades: number
  stripSeed: string
  /** 릴별 기본 스트립 스캐터 개수(선택). 없으면 `base.star`를 모든 릴에. */
  baseStars?: number[]
  featureBuyPrice?: number
}

export const SYMBOLS: { id: string; en: string; ko: string; wild?: boolean; scatter?: boolean }[] = [
  { id: 'key', en: 'Wind-up Key', ko: '태엽 열쇠', wild: true },
  { id: 'star', en: 'Scatter', ko: '스캐터', scatter: true },
  { id: 'robot', en: 'Wind-up Robot', ko: '태엽 로봇' },
  { id: 'bear', en: 'Teddy Bear', ko: '곰 인형' },
  { id: 'train', en: 'Toy Train', ko: '장난감 기차' },
  { id: 'top', en: 'Spinning Top', ko: '팽이' },
  { id: 'duck', en: 'Rubber Duck', ko: '고무 오리' },
  { id: 'block_red', en: 'Red Cube', ko: '빨강 네모 블록' },
  { id: 'block_blue', en: 'Blue Cylinder', ko: '파랑 원통 블록' },
  { id: 'block_yellow', en: 'Yellow Triangle', ko: '노랑 세모 블록' },
  { id: 'block_teal', en: 'Teal Arch', ko: '청록 아치 블록' },
  { id: 'block_purple', en: 'Purple Half-moon', ko: '보라 반달 블록' },
  { id: 'block_orange', en: 'Orange Cross', ko: '주황 십자 블록' },
  { id: 'block_pink', en: 'Pink Heart', ko: '분홍 하트 블록' },
]

/** 정본 손잡이(2026-12-02 튜닝, docs/PLAN_turning-toy-box.md 「구현 계약」 §수치). 기획서 초안에서 바꾼 값은 그 절에 이유를 적었다. */
export const DEFAULT_PARAMS: ToyBoxParams = {
  base: {
    robot: 24, bear: 24, train: 27, top: 27, duck: 27,
    block_red: 29, block_blue: 29, block_yellow: 29, block_teal: 29, block_purple: 29, block_orange: 29, block_pink: 29,
    star: 4,
  },
  baseStars: [5, 4, 5, 4, 5],
  free: {
    robot: 21, bear: 21, train: 27, top: 27, duck: 27,
    block_red: 29, block_blue: 29, block_yellow: 29, block_teal: 29, block_purple: 29, block_orange: 29,
    star: 4,
  },
  paytable: {
    robot: { 3: 6, 4: 23, 5: 85 },
    bear: { 3: 4, 4: 14, 5: 46 },
    train: { 3: 3, 4: 9, 5: 29 },
    top: { 3: 3, 4: 7, 5: 19 },
    duck: { 3: 3, 4: 7, 5: 19 },
    block_red: { 3: 2, 4: 3, 5: 10 },
    block_blue: { 3: 2, 4: 3, 5: 10 },
    block_yellow: { 3: 1, 4: 3, 5: 8 },
    block_teal: { 3: 1, 4: 3, 5: 8 },
    block_purple: { 3: 1, 4: 2, 5: 6 },
    block_orange: { 3: 1, 4: 2, 5: 6 },
    block_pink: { 3: 1, 4: 2, 5: 5 },
  } as unknown as Record<string, Record<string, number>>,
  counts: { 3: 10, 4: 12, 5: 15 } as unknown as Record<string, number>,
  retrigger: 5,
  maxTotal: 30,
  maxWinCap: 5000,
  maxCascades: 20,
  stripSeed: 'toybox-1',
  featureBuyPrice: 81,
}

const REELS = 5
const ROWS = 5

/** 원형 스트립에서 i 위치가 같은 심볼 3연속의 가운데·끝이 되는가. */
function hasTriple(strip: string[], i: number): boolean {
  const n = strip.length
  for (let start = i - 2; start <= i; start += 1) {
    const a = strip[(start + n) % n]
    if (a === strip[(start + 1 + n) % n] && a === strip[(start + 2 + n) % n]) return true
  }
  return false
}

/** 개수표 → 섞인 스트립 하나. 스캐터는 고른 간격(지터)으로 먼저 놓고 나머지를 섞은 뒤 3연속을 맞바꿔 없앤다. */
export function shuffleStrip(table: Record<string, number>, scatter: string, rng: Rng): string[] {
  const length = Object.values(table).reduce((sum, count) => sum + count, 0)
  const stars = table[scatter] ?? 0
  const pool: string[] = []
  for (const id of Object.keys(table).sort()) {
    if (id === scatter) continue
    for (let k = 0; k < (table[id] ?? 0); k += 1) pool.push(id)
  }
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = rng.nextInt(i + 1)
    ;[pool[i], pool[j]] = [pool[j] as string, pool[i] as string]
  }
  const strip = new Array<string>(length)
  const starAt = new Set<number>()
  if (stars > 0) {
    const gap = length / stars
    const jitter = Math.max(0, Math.floor(gap) - ROWS)
    for (let k = 0; k < stars; k += 1) starAt.add(Math.floor(k * gap) + (jitter > 0 ? rng.nextInt(jitter + 1) : 0))
  }
  let next = 0
  for (let i = 0; i < length; i += 1) strip[i] = starAt.has(i) ? scatter : (pool[next++] as string)
  for (let guard = 0; guard < 100_000; guard += 1) {
    const bad = strip.findIndex((_, i) => strip[i] !== scatter && hasTriple(strip, i))
    if (bad < 0) break
    const j = rng.nextInt(length)
    if (strip[j] === scatter || starAt.has(bad)) continue
    ;[strip[bad], strip[j]] = [strip[j] as string, strip[bad] as string]
  }
  const positions = strip.flatMap((id, i) => (id === scatter ? [i] : []))
  for (let k = 0; k < positions.length; k += 1) {
    const a = positions[k] as number
    const b = positions[(k + 1) % positions.length] as number
    const distance = positions.length === 1 ? length : (b - a + length) % length
    if (distance < ROWS) throw new Error(`스캐터 간격 ${distance} < ${ROWS}`)
  }
  if (strip.some((_, i) => hasTriple(strip, i))) throw new Error('3연속을 없애지 못했다')
  return strip
}

export function buildToyBoxMath(params: ToyBoxParams): Record<string, unknown> {
  const strips = Array.from({ length: REELS }, (_, reel) =>
    shuffleStrip({ ...params.base, star: params.baseStars?.[reel] ?? params.base['star'] ?? 0 }, 'star', createSeededRng(`${params.stripSeed}:base:${reel}`)),
  )
  const freeStrips = Array.from({ length: REELS }, (_, reel) => shuffleStrip(params.free, 'star', createSeededRng(`${params.stripSeed}:free:${reel}`)))
  const math: Record<string, unknown> = {
    id: 'turning-toy-box',
    reels: REELS,
    rows: ROWS,
    symbols: SYMBOLS.map((symbol) => ({
      id: symbol.id,
      name: { en: symbol.en, ko: symbol.ko },
      ...(symbol.wild === true ? { wild: true } : {}),
      ...(symbol.scatter === true ? { scatter: true } : {}),
    })),
    strips,
    payModel: 'ways',
    ways: { base: 3125, bothWays: false, betDivisor: 50 },
    cascade: {
      enabled: true,
      maxCascades: params.maxCascades,
      refill: 'gravity',
      source: 'strip-pull',
      multiplierLadder: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      turn: { direction: 'cw', lap: { every: 4, symbol: 'key', count: 2, countFree: 3 } },
    },
    turnBox: {
      freeSpins: { trigger: 3, counts: params.counts, retrigger: params.retrigger, maxTotal: params.maxTotal },
      freeStrips,
    },
    paytable: params.paytable,
    wild: { substitutesFor: 'all', excludes: ['star'] },
    scatter: { symbol: 'star' },
    round: { maxWinCap: params.maxWinCap },
    ...(params.featureBuyPrice === undefined ? {} : { featureBuy: { price: params.featureBuyPrice, trigger: 'freeSpins' } }),
    betLevels: [50, 100, 250, 500, 1000, 2500],
    rtpTarget: 0.945,
    volatility: 'high',
  }
  parseGameMath(math)
  return math
}

/** math.json을 사람이 읽기 좋게: 스트립은 한 줄에 한 릴. */
export function formatMath(math: Record<string, unknown>): string {
  const text = JSON.stringify(math, null, 2)
  return `${text.replace(/\[\n\s+("[a-z_]+",?\n\s+)+"[a-z_]+"\n\s+\]/g, (block) => `[${block.slice(1, -1).replace(/\s+/g, ' ').trim()}]`)}\n`
}

interface SimSummary {
  spins: number
  bet: number
  base: number
  free: number
  hits: number
  ldw: number
  baseSteps: number
  firstWins: number
  maxCascadeHits: number
  lap: number
  turnsHist: number[]
  entries: number
  freeSpins: number
  retriggers: number
  roundTotals: number[]
  endAtMax: number
  maxWin: number
  sumSq: number
  stepZeroBase: number
}

export function simulateToyBox(math: GameMath, spins: number, seed: string, bet = 50): SimSummary {
  const rng = createSeededRng(seed)
  const s: SimSummary = {
    spins, bet, base: 0, free: 0, hits: 0, ldw: 0, baseSteps: 0, firstWins: 0, maxCascadeHits: 0, lap: 0,
    turnsHist: new Array<number>(6).fill(0), entries: 0, freeSpins: 0, retriggers: 0, roundTotals: [], endAtMax: 0,
    maxWin: 0, sumSq: 0, stepZeroBase: 0,
  }
  const maxCascades = math.cascade?.maxCascades ?? 20
  for (let i = 0; i < spins; i += 1) {
    const paid = spinUnchecked(math, bet, rng)
    const steps = paid.cascades ?? []
    s.base += paid.totalWin
    s.baseSteps += steps.length
    if (steps.length > 0) s.firstWins += 1
    if (steps.length >= maxCascades) s.maxCascadeHits += 1
    if (steps.length >= 4) s.lap += 1
    s.turnsHist[Math.min(5, steps.length)] = (s.turnsHist[Math.min(5, steps.length)] ?? 0) + 1
    s.stepZeroBase += steps[0]?.stepWin ?? 0
    let round = paid.totalWin
    if (paid.totalWin > 0 && paid.totalWin < bet) s.ldw += 1
    let state: RoundState | undefined = paid.nextState
    if (state !== undefined) {
      s.entries += 1
      let freeTotal = 0
      let lastTurns = 0
      while (state !== undefined) {
        const turnsBefore = state.carry?.turnBox?.turns ?? 0
        const free = spinUnchecked(math, bet, rng, state)
        s.freeSpins += 1
        freeTotal += free.totalWin
        lastTurns = turnsBefore + (free.cascades?.length ?? 0)
        if (free.features.some((f) => f.type === 'freeSpins' && f.retrigger)) s.retriggers += 1
        state = free.nextState
      }
      if (lastTurns >= 9) s.endAtMax += 1
      s.free += freeTotal
      s.roundTotals.push(freeTotal / bet)
      round += freeTotal
    }
    if (round > 0) s.hits += 1
    const m = round / bet
    s.sumSq += m * m
    if (m > s.maxWin) s.maxWin = m
  }
  return s
}

export function summarize(parts: SimSummary[]): Record<string, unknown> {
  const t = parts.reduce((a, b) => ({
    ...a,
    spins: a.spins + b.spins, base: a.base + b.base, free: a.free + b.free, hits: a.hits + b.hits, ldw: a.ldw + b.ldw,
    baseSteps: a.baseSteps + b.baseSteps, firstWins: a.firstWins + b.firstWins, maxCascadeHits: a.maxCascadeHits + b.maxCascadeHits,
    lap: a.lap + b.lap, turnsHist: a.turnsHist.map((v, k) => v + (b.turnsHist[k] ?? 0)), entries: a.entries + b.entries,
    freeSpins: a.freeSpins + b.freeSpins, retriggers: a.retriggers + b.retriggers, roundTotals: [...a.roundTotals, ...b.roundTotals],
    endAtMax: a.endAtMax + b.endAtMax, maxWin: Math.max(a.maxWin, b.maxWin), sumSq: a.sumSq + b.sumSq, stepZeroBase: a.stepZeroBase + b.stepZeroBase,
  }))
  const denom = t.spins * t.bet
  const rounds = [...t.roundTotals].sort((a, b) => a - b)
  const mean = rounds.reduce((a, b) => a + b, 0) / Math.max(1, rounds.length)
  const rtp = (t.base + t.free) / denom
  const sigma = Math.sqrt(Math.max(0, t.sumSq / t.spins - rtp * rtp))
  const q = (p: number): number => rounds[Math.min(rounds.length - 1, Math.floor(p * rounds.length))] ?? 0
  return {
    spins: t.spins,
    rtp: +(rtp * 100).toFixed(3),
    base: +((t.base / denom) * 100).toFixed(3),
    free: +((t.free / denom) * 100).toFixed(3),
    stepZero: +((t.stepZeroBase / denom) * 100).toFixed(3),
    hitRate: +((t.hits / t.spins) * 100).toFixed(2),
    ldwShare: +((t.ldw / Math.max(1, t.hits)) * 100).toFixed(1),
    continueP: +((t.baseSteps - t.firstWins) / Math.max(1, t.baseSteps)).toFixed(4),
    meanCascades: +(t.baseSteps / Math.max(1, t.firstWins)).toFixed(3),
    maxCascadeRate: t.maxCascadeHits / t.spins,
    lapRate: +((t.lap / t.spins) * 100).toFixed(2),
    turnsHist: t.turnsHist.map((v) => +((v / t.spins) * 100).toFixed(2)),
    entry: `1/${(t.spins / Math.max(1, t.entries)).toFixed(1)}`,
    featureMean: +mean.toFixed(2),
    featureMedian: +q(0.5).toFixed(2),
    featureP10: +q(0.1).toFixed(2),
    under10: +((rounds.filter((v) => v < 10).length / Math.max(1, rounds.length)) * 100).toFixed(1),
    over100: +((rounds.filter((v) => v >= 100).length / Math.max(1, rounds.length)) * 100).toFixed(1),
    endAtMax: +((t.endAtMax / Math.max(1, t.entries)) * 100).toFixed(1),
    spinsPerRound: +(t.freeSpins / Math.max(1, t.entries)).toFixed(2),
    retriggerPerSpin: +((t.retriggers / Math.max(1, t.freeSpins)) * 100).toFixed(2),
    sigma: +sigma.toFixed(3),
    maxWin: +t.maxWin.toFixed(1),
  }
}

function arg(argv: string[], name: string): string | undefined {
  const at = argv.indexOf(name)
  return at >= 0 ? argv[at + 1] : undefined
}

function loadParams(argv: string[]): ToyBoxParams {
  const path = arg(argv, '--params')
  if (path === undefined) return DEFAULT_PARAMS
  return { ...DEFAULT_PARAMS, ...(JSON.parse(readFileSync(path, 'utf8')) as Partial<ToyBoxParams>) }
}

function main(argv: string[]): void {
  const [mode] = argv
  const params = loadParams(argv)
  const raw = buildToyBoxMath(params)
  if (mode === 'build') {
    const text = formatMath(raw)
    if (argv.includes('--write')) {
      const out = join(gamesDir(), 'turning-toy-box', 'math.json')
      writeFileSync(out, text)
      console.log(`썼다: ${out}`)
    } else console.log(text)
    return
  }
  if (mode === 'sim') {
    const spins = Number(arg(argv, '--spins') ?? 200000)
    const seed = arg(argv, '--seed') ?? 'toybox-sim'
    const summary = simulateToyBox(parseGameMath(raw), spins, seed)
    if (argv.includes('--raw')) console.log(JSON.stringify(summary))
    else console.log(JSON.stringify(summarize([summary])))
    return
  }
  if (mode === 'merge') {
    const parts = argv.slice(1).filter((a) => !a.startsWith('--')).map((p) => JSON.parse(readFileSync(p, 'utf8')) as SimSummary)
    console.log(JSON.stringify(summarize(parts), null, 1))
    return
  }
  throw new Error('사용법: toybox-cli.ts build|sim|merge ...')
}

if (process.argv[1]?.endsWith('toybox-cli.ts')) main(process.argv.slice(2))

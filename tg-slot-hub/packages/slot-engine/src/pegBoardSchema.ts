import { z } from 'zod'
import { MAX_FREE_SPINS_PER_ROUND } from './limits.js'
import { pegCount } from './pegPath.js'

/** 스캐터 확률의 분모. `star.chancePer10000`이 이 단위다. */
export const MARBLE_STAR_SCALE = 10_000

/**
 * 핀 판(marble-arcade). 릴이 없다. 한 판에 구슬 `marbles`개가 핀 `rows`줄 삼각 판을 떨어져 바닥 칸 `rows + 1`개 중 하나에 든다.
 *
 * - 판마다 **황금 핀**이 먼저 켜진다(개수 표 `goldenPins.counts` → 자리 비복원 추첨). 구슬이 켜진 황금 핀에 닿을 때마다
 *   그 구슬 배수가 두 배(상한 `goldenPins.cap`).
 * - 구슬 하나 지급 = 칸 값(`values`, 총 베팅 배수) × 구슬 배수 × 총 베팅.
 * - 스캐터(별 구슬)가 한 판에 `star.trigger`개 이상이면 **구슬 폭포**(`falls`): 구슬 `falls.marbles`개씩 `falls.drops`판.
 *   진입 판의 황금 핀을 이어받고(`carryEntryPins`) 판마다 `lightPerDrop`개가 더 켜져 끝까지 남는다.
 *   폭포 중 스캐터 `trigger`개 이상이면 `retrigger`판 더(라운드 총 `maxDrops` 상한).
 */
export const PegBoardSchema = z.object({
  /** 핀 줄 수. 바닥 칸은 rows + 1개. */
  rows: z.number().int().min(2).max(16),
  /** 유료 판 구슬 수. */
  marbles: z.number().int().min(1),
  /** 기본 칸 값(총 베팅 배수). 길이 rows + 1, 좌우 대칭. */
  values: z.array(z.number().nonnegative()),
  goldenPins: z.object({
    /** { 켜지는 개수: 가중치 }. `nextInt(가중치 합)`을 개수 오름차순 누적에 대 고른다. */
    counts: z.record(z.coerce.number().int().positive(), z.number().int().positive()),
    /** 기본 판 구슬 배수 상한(2의 거듭제곱). */
    cap: z.number().int().min(1),
  }),
  star: z.object({
    /** 스캐터 심볼 id(`scatter: true`). */
    symbol: z.string().min(1),
    /** 구슬 하나가 스캐터일 확률(1/10000 단위). */
    chancePer10000: z.number().int().min(0).max(MARBLE_STAR_SCALE),
    /** 한 판 스캐터 이 개수 이상이면 구슬 폭포(폭포 중이면 리트리거). */
    trigger: z.number().int().min(1),
  }),
  falls: z.object({
    drops: z.number().int().min(1),
    marbles: z.number().int().min(1),
    /** 폭포 판마다 새로 켜는 황금 핀 수. */
    lightPerDrop: z.number().int().min(0),
    /** 진입 판에 켜져 있던 황금 핀을 폭포 첫 판으로 이어받는가. */
    carryEntryPins: z.boolean(),
    /** 폭포 구슬 배수 상한(2의 거듭제곱). */
    cap: z.number().int().min(1),
    /** 폭포 칸 값(총 베팅 배수). 길이 rows + 1, 좌우 대칭. */
    values: z.array(z.number().nonnegative()),
    /** 폭포 중 스캐터 trigger개 이상이면 더하는 판 수. 0이면 리트리거 없음. */
    retrigger: z.number().int().min(0),
    /** 라운드 총 폭포 판 수 상한. */
    maxDrops: z.number().int().min(1),
  }),
})
export type PegBoardConfig = z.infer<typeof PegBoardSchema>

/** n개 중 `trigger`개 이상이 스캐터일 확률(이항). */
export function marbleTriggerChance(marbles: number, chancePer10000: number, trigger: number): number {
  const p = chancePer10000 / MARBLE_STAR_SCALE
  let total = 0
  let choose = 1
  for (let k = 0; k <= marbles; k += 1) {
    if (k > 0) choose = (choose * (marbles - k + 1)) / k
    if (k >= trigger) total += choose * p ** k * (1 - p) ** (marbles - k)
  }
  return total
}

/** 개수 표의 가장 큰 개수. */
export function maxGoldenCount(config: PegBoardConfig): number {
  return Math.max(0, ...Object.keys(config.goldenPins.counts).map(Number))
}

/** `checkPegBoard`가 읽는 수학 모델 필드. 순환 import를 피하려고 구조만 받는다. */
interface PegBoardHost {
  reels: number
  rows: number
  symbols: { id: string; wild?: boolean | undefined; scatter?: boolean | undefined }[]
  strips: string[][]
  payModel?: string | undefined
  paytable: Record<string, unknown>
  paylines: number[][]
  betLevels: number[]
  round?: { maxWinCap: number } | undefined
  pegBoard?: PegBoardConfig | undefined
  [key: string]: unknown
}

type Issue = (message: string, path: (string | number)[]) => void

/** 핀 판 팩과 함께 둘 수 없는 설정. 릴·라인·격자 전제의 기능이라 이 판에서는 뜻이 없다. */
const FORBIDDEN_WITH_PEG_BOARD = [
  'ways',
  'cluster',
  'cascade',
  'orderRound',
  'coinRespin',
  'boardBonus',
  'stageRoulette',
  'anywhere',
  'forgeRail',
  'growBoard',
  'reelHeights',
  'frostRespin',
  'scatter',
  'wild',
  'gamble',
  'groups',
] as const

function isPowerOfTwo(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && (value & (value - 1)) === 0
}

function isWholeCoin(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-9
}

/**
 * 핀 판 팩 검사. `pegBoard` ⇔ `payModel 'pegBoard'`. 릴 칸(`reels`·`rows`·`strips`)은 다른 공용 코드가 기대하는 모양을
 * 맞추려는 자리표시다: `rows = 1`, `reels = falls.marbles`(가장 긴 판의 구슬 수), 스트립은 일반 구슬 심볼만.
 */
export function checkPegBoard(math: PegBoardHost, issue: Issue): void {
  const config = math.pegBoard
  if (config === undefined) {
    if (math.payModel === 'pegBoard') issue("payModel이 'pegBoard'면 pegBoard 설정이 필요하다", ['pegBoard'])
    return
  }
  const at = (...path: (string | number)[]): (string | number)[] => ['pegBoard', ...path]
  if (math.payModel !== 'pegBoard') issue("pegBoard 설정은 payModel이 'pegBoard'일 때만 둔다", ['payModel'])
  for (const key of FORBIDDEN_WITH_PEG_BOARD) {
    if (math[key] !== undefined) issue(`pegBoard와 ${key}는 함께 둘 수 없다`, [key])
  }
  const mutations = math['mutations']
  if (Array.isArray(mutations) && mutations.length > 0) issue('pegBoard 팩은 mutations를 둘 수 없다', ['mutations'])
  if (math.paylines.length > 0) issue('pegBoard 팩은 paylines를 두지 않는다', ['paylines'])
  if (Object.keys(math.paytable).length > 0) issue('pegBoard 팩의 paytable은 비어 있어야 한다(칸 값이 배당이다)', ['paytable'])
  if (math.round === undefined) issue('pegBoard 팩은 round.maxWinCap이 필요하다', ['round'])
  if (math.rows !== 1) issue(`pegBoard 팩의 rows는 1이어야 한다(구슬 한 줄): ${math.rows}`, ['rows'])
  if (math.reels !== config.falls.marbles) {
    issue(`pegBoard 팩의 reels(${math.reels})는 폭포 구슬 수(${config.falls.marbles})와 같아야 한다`, ['reels'])
  }
  if (config.marbles > math.reels) issue(`유료 판 구슬 수(${config.marbles})가 reels(${math.reels})보다 많다`, at('marbles'))

  // 심볼은 일반 구슬 1종 + 스캐터 1종.
  const scatters = math.symbols.filter((symbol) => symbol.scatter === true)
  const plain = math.symbols.filter((symbol) => symbol.scatter !== true)
  if (math.symbols.some((symbol) => symbol.wild === true)) issue('pegBoard 팩은 와일드를 두지 않는다', ['symbols'])
  if (scatters.length !== 1 || plain.length !== 1) issue('pegBoard 팩의 심볼은 일반 구슬 1종과 스캐터 1종이어야 한다', ['symbols'])
  if (scatters[0] !== undefined && scatters[0].id !== config.star.symbol) {
    issue(`star.symbol(${config.star.symbol})이 스캐터 심볼(${scatters[0].id})과 다르다`, at('star', 'symbol'))
  }
  math.strips.forEach((strip, reel) => {
    strip.forEach((id, index) => {
      if (id !== plain[0]?.id) issue(`pegBoard 스트립은 일반 구슬(${plain[0]?.id ?? '?'})만 둔다: ${id}`, ['strips', reel, index])
    })
  })

  const bins = config.rows + 1
  const checkValues = (values: readonly number[], name: 'values' | 'falls'): void => {
    const path = name === 'values' ? at('values') : at('falls', 'values')
    if (values.length !== bins) issue(`칸 값 길이(${values.length})가 rows + 1(${bins})과 다르다`, path)
    for (let k = 0; k < values.length; k += 1) {
      if (values[k] !== values[values.length - 1 - k]) issue(`칸 값은 좌우 대칭이어야 한다(칸 ${k})`, [...path, k])
    }
    if (!values.some((value) => value > 0)) issue('값을 주는 칸이 없다', path)
    for (const level of math.betLevels) {
      for (const value of values) {
        if (!isWholeCoin(level * value)) issue(`총 베팅액 ${level} x 칸 값 ${value} = ${level * value}로 정수가 아니다`, path)
      }
    }
  }
  checkValues(config.values, 'values')
  checkValues(config.falls.values, 'falls')

  if (!isPowerOfTwo(config.goldenPins.cap)) issue(`기본 구슬 배수 상한(${config.goldenPins.cap})이 2의 거듭제곱이 아니다`, at('goldenPins', 'cap'))
  if (!isPowerOfTwo(config.falls.cap)) issue(`폭포 구슬 배수 상한(${config.falls.cap})이 2의 거듭제곱이 아니다`, at('falls', 'cap'))

  const pegs = pegCount(config.rows)
  const countKeys = Object.keys(config.goldenPins.counts).map(Number)
  if (countKeys.length === 0) issue('황금 핀 개수 표가 비었다', at('goldenPins', 'counts'))
  for (const key of countKeys) {
    if (key > pegs) issue(`황금 핀 ${key}개가 핀 수(${pegs})보다 많다`, at('goldenPins', 'counts', key))
  }
  const most = maxGoldenCount(config)
  const longest = most + config.falls.lightPerDrop * config.falls.maxDrops
  if (longest > pegs) {
    issue(`켜질 수 있는 핀 최대(${most} + ${config.falls.lightPerDrop} x ${config.falls.maxDrops} = ${longest})가 핀 수(${pegs})보다 많다`, at('falls', 'lightPerDrop'))
  }

  const star = config.star
  if (star.trigger > config.marbles) issue(`스캐터 trigger(${star.trigger})가 유료 판 구슬 수(${config.marbles})보다 크다`, at('star', 'trigger'))
  const falls = config.falls
  if (falls.drops > falls.maxDrops) issue(`폭포 판 수(${falls.drops})가 maxDrops(${falls.maxDrops})보다 크다`, at('falls', 'drops'))
  if (falls.maxDrops > MAX_FREE_SPINS_PER_ROUND) issue(`maxDrops(${falls.maxDrops})가 상한 ${MAX_FREE_SPINS_PER_ROUND}을 넘는다`, at('falls', 'maxDrops'))
  // 판당 기대 추가 판 수가 1 이상이면 라운드가 상한까지 늘어나는 것이 보통이 된다(발산). 보수적으로 막는다.
  const growth = falls.retrigger * marbleTriggerChance(falls.marbles, star.chancePer10000, star.trigger)
  if (growth >= 1) issue(`폭포 리트리거 기대 증가(${growth.toFixed(3)})가 1 이상이라 라운드가 발산한다`, at('falls', 'retrigger'))
}

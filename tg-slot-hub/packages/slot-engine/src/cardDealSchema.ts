import { z } from 'zod'
import { CARD_BACK, CARD_CELLS, JOKER, standardDeckIds } from './cards.js'
import { MAX_FREE_SPINS_PER_ROUND } from './limits.js'

/** 지급이 있는 족보(좋은 것부터). 나머지(투페어·원페어·노페어)는 «상 없음». */
export const PAYING_HANDS = ['five', 'royal', 'straightFlush', 'quads', 'fullHouse', 'flush', 'straight', 'trips'] as const

/** 8족보 배당은 모두 양수다(상 없음은 투페어 이하뿐 — 허브·API가 배당표 없이 «트리플 이상 = 상»으로 판단한다). */
const payValue = z.number().positive()

/**
 * 카드 판 설정(poker-tea-house, `payModel: 'cardLines'`). 5×5 = 25칸에 덱에서 비복원으로 25장을 깔고
 * 가로 5·세로 5·대각 2 = 12줄이 저마다 포커 족보로 지급한다. 금테(스캐터)는 카드와 무관한 칸 속성이다.
 *
 * RNG 계약(딜 한 번 = 항상 50회): 부분 Fisher–Yates `i = 0..24: j = i + nextInt(n − i)` 25회 → 칸 c ← deck[c],
 * 이어서 금테 `c = 0..24: nextInt(gold.per) < gold.hits` 25회. 덱은 표준 순서(숫자 오름차순, 숫자 안 ♠♥♦♣, 맨 끝 조커)에서
 * 단계의 낮은 숫자를 뺀 것이다.
 */
export const CardDealSchema = z.object({
  /** 조커 카드 id. `JOKER` 고정. */
  joker: z.string().min(1),
  /** 카드 뒷면 id(장식 스트립 전용, 결과 판에는 안 나온다). `BACK` 고정. */
  back: z.string().min(1),
  /** 줄당 배당(총 베팅 배수). 8족보 모두 적는다. */
  pays: z.object({
    five: payValue,
    royal: payValue,
    straightFlush: payValue,
    quads: payValue,
    fullHouse: payValue,
    flush: payValue,
    straight: payValue,
    trips: payValue,
  }),
  /** 금테 확률 = hits / per, 칸마다 독립. */
  gold: z.object({ hits: z.number().int().min(0), per: z.number().int().min(1) }),
  freeDeals: z.object({
    /** 유료 딜 금테 이 장수 이상이면 프리 딜이 열린다. 프리 딜 안이면 리트리거. */
    trigger: z.number().int().min(1),
    count: z.number().int().min(1),
    /** 프리 딜 안 금테 `trigger`장 이상이면 더하는 딜 수. 0이면 리트리거 없음. */
    retrigger: z.number().int().min(0),
    /** 라운드 총 부여 상한. 넘는 몫은 잘라 `freeSpinsCapped`를 남긴다. */
    maxTotal: z.number().int().min(1),
    /** 프리 딜 단계. 딜 번호 d(0부터)는 단계 `min(d, 길이 − 1)`을 쓴다. 덱은 숫자 2..(lowRank − 1)을 뺀다. */
    stages: z
      .array(z.object({ lowRank: z.number().int().min(3).max(13), multiplier: z.number().int().min(1) }))
      .min(1),
  }),
  /** 표시 전용 기대 연출 문턱(허브·디버그가 `revealHints`로 쓴다). 지급·RTP와 무관하다. */
  tease: z.object({
    minRank: z.enum(PAYING_HANDS),
    minChance: z.number().gt(0).lt(1),
    minOuts: z.number().int().min(1),
  }),
})
export type CardDealConfig = z.infer<typeof CardDealSchema>

/** `checkCardDeal`이 읽는 수학 모델 필드. 순환 import를 피하려고 구조만 받는다. */
interface CardDealHost {
  reels: number
  rows: number
  payModel?: string | undefined
  symbols: { id: string; wild?: boolean | undefined; scatter?: boolean | undefined }[]
  strips: string[][]
  paytable: Record<string, unknown>
  paylines: number[][]
  betLevels: number[]
  round?: { maxWinCap: number } | undefined
  cardDeal?: CardDealConfig | undefined
  [key: string]: unknown
}

type Issue = (message: string, path: (string | number)[]) => void

function isWholeCoin(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-9
}

/** 25칸 중 금테가 `trigger`장 이상일 확률(이항, 정확). */
export function goldTriggerProbability(hits: number, per: number, trigger: number, cells = CARD_CELLS): number {
  const p = hits / per
  let below = 0
  let binom = 1
  for (let k = 0; k < trigger && k <= cells; k += 1) {
    below += binom * p ** k * (1 - p) ** (cells - k)
    binom = (binom * (cells - k)) / (k + 1)
  }
  return Math.max(0, 1 - below)
}

/** 카드 판과 함께 둘 수 없는 설정 키. */
const EXCLUSIVE_KEYS = [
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
] as const

/** 카드 판 정합성. `GameMathSchema`의 superRefine이 부른다. 카드 판이 아닌 팩은 payModel 검사만 받는다. */
export function checkCardDeal(math: CardDealHost, issue: Issue): void {
  const config = math.cardDeal
  if (config === undefined) {
    if (math.payModel === 'cardLines') issue("payModel 'cardLines'는 cardDeal 설정이 필요하다", ['cardDeal'])
    return
  }
  const at = (...path: (string | number)[]): (string | number)[] => ['cardDeal', ...path]
  if (math.payModel !== 'cardLines') issue("cardDeal 팩은 payModel이 'cardLines'여야 한다", ['payModel'])
  if (math.reels !== 5 || math.rows !== 5) issue(`카드 판은 5×5다: ${math.reels}×${math.rows}`, ['reels'])
  if (config.joker !== JOKER) issue(`joker는 ${JOKER}여야 한다`, at('joker'))
  if (config.back !== CARD_BACK) issue(`back은 ${CARD_BACK}여야 한다`, at('back'))
  for (const key of EXCLUSIVE_KEYS) {
    if (math[key] !== undefined) issue(`카드 판은 ${key}를 둘 수 없다`, [key])
  }
  if (math.paylines.length > 0) issue('카드 판은 paylines를 두지 않는다(줄 12개는 고정)', ['paylines'])
  if (Array.isArray(math['mutations']) && math['mutations'].length > 0) issue('카드 판은 mutations를 둘 수 없다', ['mutations'])
  if (Object.keys(math.paytable).length > 0) issue('카드 판의 배당은 cardDeal.pays에만 둔다. paytable은 {}', ['paytable'])
  if (math.round === undefined) issue('카드 판은 round.maxWinCap이 필요하다', ['round'])

  const expected = [...standardDeckIds(), CARD_BACK]
  const declared = math.symbols.map((symbol) => symbol.id)
  const missing = expected.filter((id) => !declared.includes(id))
  const extra = declared.filter((id) => !expected.includes(id))
  if (missing.length > 0) issue(`카드 심볼이 빠졌다: ${missing.join(', ')}`, ['symbols'])
  if (extra.length > 0) issue(`카드 판에 없는 심볼: ${extra.join(', ')}`, ['symbols'])
  math.symbols.forEach((symbol, index) => {
    if (symbol.wild === true || symbol.scatter === true) issue('카드 판 심볼은 wild·scatter 플래그를 쓰지 않는다', ['symbols', index])
  })
  math.strips.forEach((strip, reel) => {
    if (strip.some((id) => id !== CARD_BACK)) issue(`카드 판 스트립은 ${CARD_BACK}만 둔다(장식용)`, ['strips', reel])
  })

  const pays = config.pays
  for (let i = 1; i < PAYING_HANDS.length; i += 1) {
    const better = PAYING_HANDS[i - 1]
    const worse = PAYING_HANDS[i]
    if (better === undefined || worse === undefined) continue
    if (pays[better] < pays[worse]) issue(`${better} 배당(${pays[better]})이 ${worse}(${pays[worse]})보다 작다`, at('pays', better))
  }
  const multipliers = [1, ...config.freeDeals.stages.map((stage) => stage.multiplier)]
  for (const level of math.betLevels) {
    for (const hand of PAYING_HANDS) {
      for (const multiplier of multipliers) {
        const coins = pays[hand] * multiplier * level
        if (!isWholeCoin(coins)) {
          issue(`${hand}: 배당 ${pays[hand]} × 딜 배수 ${multiplier} × 베팅 ${level} = ${coins}로 정수가 아니다`, at('pays', hand))
        }
      }
    }
  }

  const deals = config.freeDeals
  let previous = 2
  deals.stages.forEach((stage, index) => {
    if (stage.lowRank <= previous) issue(`단계 lowRank는 2보다 크고 오름차순이어야 한다: ${stage.lowRank}`, at('freeDeals', 'stages', index, 'lowRank'))
    previous = stage.lowRank
    const deckSize = 53 - 4 * (stage.lowRank - 2)
    if (deckSize < CARD_CELLS) issue(`단계 덱 ${deckSize}장이 25칸보다 적다`, at('freeDeals', 'stages', index, 'lowRank'))
  })
  if (deals.trigger > CARD_CELLS) issue(`트리거 ${deals.trigger}장이 25칸보다 많다`, at('freeDeals', 'trigger'))
  if (deals.count > deals.maxTotal) issue(`count(${deals.count})가 maxTotal(${deals.maxTotal})보다 크다`, at('freeDeals', 'count'))
  if (deals.maxTotal > MAX_FREE_SPINS_PER_ROUND) issue(`maxTotal이 상한 ${MAX_FREE_SPINS_PER_ROUND}을 넘는다`, at('freeDeals', 'maxTotal'))
  if (config.gold.hits >= config.gold.per) issue('금테 확률은 1보다 작아야 한다(hits < per)', at('gold', 'hits'))
  // 리트리거 기대 증가가 딜 1번 미만이어야 라운드가 짧게 끝난다(GAME_CATALOG §4 규칙 1).
  const bound = deals.retrigger * goldTriggerProbability(config.gold.hits, config.gold.per, deals.trigger)
  if (bound >= 1) issue(`리트리거 기대 증가 ${bound.toFixed(3)}가 1 이상이라 라운드가 발산할 수 있다`, at('freeDeals', 'retrigger'))
}

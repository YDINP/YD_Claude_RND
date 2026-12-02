import { z } from 'zod'
import { MAX_FREE_SPINS_PER_ROUND } from './limits.js'

/**
 * 연쇄 회전 설정(`cascade.turn`). 당첨 칸이 빠진 뒤 판을 `direction`으로 90도 돌린다.
 * `lap`이 있으면 누적 회전 수가 `every`의 배수가 될 때마다 와일드 `symbol`을 기본 `count`개(프리스핀 `countFree`개) 떨어뜨린다.
 */
export const CascadeTurnConfigSchema = z.object({
  direction: z.enum(['cw', 'ccw']),
  lap: z
    .object({
      every: z.number().int().min(1),
      symbol: z.string().min(1),
      count: z.number().int().min(1),
      countFree: z.number().int().min(1),
    })
    .optional(),
})
export type CascadeTurnConfig = z.infer<typeof CascadeTurnConfigSchema>

/**
 * 배수 유지 프리스핀(turning-toy-box). `scatter.freeSpins` 대신 쓰는 보너스다.
 *
 * 스핀이 끝난 판(`finalGrid`)의 스캐터가 `freeSpins.trigger`개 이상이면 `counts[개수]`회 프리스핀이 열린다.
 * 프리스핀 판은 `freeStrips`로 멈추고 같은 스트립에서 끌어와 채운다. 회전 수(배수)는 스핀 사이에 이어진다.
 */
export const TurnBoxSchema = z.object({
  freeSpins: z.object({
    trigger: z.number().int().min(1),
    /** { 스캐터 개수: 프리스핀 횟수 }. 표보다 많으면 표의 가장 큰 개수를 쓴다. */
    counts: z.record(z.coerce.number().int().positive(), z.number().int().min(1)),
    /** 프리스핀 끝난 판 스캐터 `trigger`개 이상이면 더하는 횟수. 0이면 리트리거 없음. */
    retrigger: z.number().int().min(0),
    /** 라운드 총 부여 상한. 넘는 몫은 잘라 `freeSpinsCapped`를 남긴다. */
    maxTotal: z.number().int().min(1),
  }),
  /** 프리스핀 릴 스트립(릴별). 정지·끌어오기 모두 이 스트립을 쓴다. 프리스핀 응답의 `stops`는 이 스트립 인덱스다. */
  freeStrips: z.array(z.array(z.string().min(1)).min(1)).min(1),
})
export type TurnBoxConfig = z.infer<typeof TurnBoxSchema>

/** `checkTurnBox`가 읽는 수학 모델 필드. 순환 import를 피하려고 구조만 받는다. */
interface TurnBoxCheckHost {
  reels: number
  rows: number
  reelHeights?: number[] | undefined
  symbols: { id: string; wild?: boolean | undefined; scatter?: boolean | undefined }[]
  strips: string[][]
  payModel?: string | undefined
  ways?: { from?: 'left' | 'center' | undefined; bothWays?: boolean | undefined } | undefined
  scatter?: { symbol: string; freeSpins?: unknown; pays?: unknown } | undefined
  round?: { maxWinCap: number } | undefined
  cascade?: { maxCascades: number; turn?: CascadeTurnConfig | undefined } | undefined
  orderRound?: unknown
  coinRespin?: unknown
  boardBonus?: unknown
  stageRoulette?: unknown
  forgeRail?: unknown
  growBoard?: unknown
  frostRespin?: unknown
  mutations?: unknown[] | undefined
  turnBox?: TurnBoxConfig | undefined
}

type Issue = (message: string, path: (string | number)[]) => void

/**
 * 프리스핀 끝난 판 스캐터 ≥ trigger 확률의 마르코프 상한 `Σ_r rows·q_r / trigger`(착지 판 기준 근사).
 * `retrigger x 이 값 < 1`이면 리트리거 기대 증가가 1판 미만이라 라운드가 짧게 끝난다(GAME_CATALOG §4 규칙 1).
 * 연쇄 리필로 스캐터가 더 들어올 수 있어 실제 값은 감사 리포트가 잰다.
 */
export function turnBoxRetriggerBound(math: TurnBoxCheckHost, config: TurnBoxConfig): number {
  const scatter = math.scatter?.symbol
  if (scatter === undefined) return 0
  let expected = 0
  for (const strip of config.freeStrips) {
    expected += (math.rows * strip.filter((id) => id === scatter).length) / Math.max(1, strip.length)
  }
  return expected / config.freeSpins.trigger
}

/**
 * 회전 연쇄·배수 유지 프리스핀 정합성. `GameMathSchema`의 superRefine이 부른다.
 * 두 설정이 없는 팩(기존 13종)은 아무 검사도 받지 않는다.
 */
export function checkTurnBox(math: TurnBoxCheckHost, issue: Issue): void {
  const turn = math.cascade?.turn
  const config = math.turnBox
  if (turn === undefined && config === undefined) return
  const declared = new Map(math.symbols.map((symbol) => [symbol.id, symbol]))

  if (turn !== undefined) {
    const at = (...path: (string | number)[]): (string | number)[] => ['cascade', 'turn', ...path]
    if (math.rows !== math.reels) issue(`회전 연쇄는 정사각 판이어야 한다: ${math.reels}x${math.rows}`, at())
    if (math.reelHeights !== undefined) issue('회전 연쇄는 reelHeights를 둘 수 없다', at())
    if (math.payModel !== 'ways') issue("회전 연쇄는 payModel 'ways'에서만 쓴다", at())
    if (math.ways?.from === 'center' || math.ways?.bothWays === true) issue('회전 연쇄는 왼쪽부터 한 방향 ways만 쓴다', at())
    if (config === undefined) issue('회전 연쇄는 turnBox 설정과 함께 쓴다', at())
    const lap = turn.lap
    if (lap !== undefined) {
      const symbol = declared.get(lap.symbol)
      if (symbol === undefined) issue(`선언되지 않은 심볼: ${lap.symbol}`, at('lap', 'symbol'))
      else if (symbol.wild !== true) issue(`${lap.symbol}에 wild: true가 없다`, at('lap', 'symbol'))
      const strips = [...math.strips, ...(config?.freeStrips ?? [])]
      if (strips.some((strip) => strip.includes(lap.symbol))) {
        issue(`한 바퀴 와일드 ${lap.symbol}는 스트립에 두지 않는다(한 바퀴 보상으로만 생긴다)`, at('lap', 'symbol'))
      }
      const cells = math.reels * math.rows
      if (Math.max(lap.count, lap.countFree) > cells) issue('와일드 투하 개수가 판 칸 수보다 많다', at('lap'))
    }
  }

  if (config === undefined) return
  const at = (...path: (string | number)[]): (string | number)[] => ['turnBox', ...path]
  if (turn === undefined) issue('turnBox는 cascade.turn과 함께 쓴다', at())
  if (math.scatter === undefined) issue('배수 유지 프리스핀은 스캐터로 열린다. scatter 설정이 필요하다', at())
  if (math.scatter?.freeSpins !== undefined) issue('turnBox와 scatter.freeSpins는 함께 둘 수 없다', at())
  if (math.round === undefined) issue('turnBox 팩은 round.maxWinCap이 필요하다', ['round'])
  if ((math.mutations ?? []).length > 0) issue('turnBox 팩은 mutations를 둘 수 없다', at())
  for (const key of ['orderRound', 'coinRespin', 'boardBonus', 'stageRoulette', 'forgeRail', 'growBoard', 'frostRespin'] as const) {
    if (math[key] !== undefined) issue(`turnBox와 ${key}는 함께 둘 수 없다`, at())
  }

  const fs = config.freeSpins
  const cells = math.reels * math.rows
  if (fs.trigger > cells) issue(`트리거 ${fs.trigger}개가 판 칸 수(${cells})보다 많다`, at('freeSpins', 'trigger'))
  if (fs.maxTotal > MAX_FREE_SPINS_PER_ROUND) {
    issue(`maxTotal(${fs.maxTotal})이 상한 ${MAX_FREE_SPINS_PER_ROUND}을 넘는다`, at('freeSpins', 'maxTotal'))
  }
  const countKeys = Object.keys(fs.counts).map(Number).sort((a, b) => a - b)
  if (countKeys.length === 0) issue('freeSpins.counts가 비었다', at('freeSpins', 'counts'))
  if (countKeys[0] !== undefined && countKeys[0] !== fs.trigger) {
    issue(`counts의 가장 작은 개수(${countKeys[0]})는 trigger(${fs.trigger})와 같아야 한다`, at('freeSpins', 'counts'))
  }
  for (const key of countKeys) {
    if ((fs.counts[key] ?? 0) > fs.maxTotal) issue(`counts[${key}]가 maxTotal(${fs.maxTotal})보다 크다`, at('freeSpins', 'counts', key))
  }

  if (config.freeStrips.length !== math.reels) {
    issue(`freeStrips 개수(${config.freeStrips.length})가 reels(${math.reels})와 다르다`, at('freeStrips'))
  }
  config.freeStrips.forEach((strip, reel) => {
    if (strip.length < math.rows) issue(`릴 ${reel} freeStrips 길이(${strip.length})가 rows보다 짧다`, at('freeStrips', reel))
    strip.forEach((id, index) => {
      if (!declared.has(id)) issue(`선언되지 않은 심볼: ${id}`, at('freeStrips', reel, index))
    })
  })

  if (fs.retrigger > 0) {
    const bound = turnBoxRetriggerBound(math, config)
    if (fs.retrigger * bound >= 1) {
      issue(`retrigger x P상한(${(fs.retrigger * bound).toFixed(4)})이 1 이상이다. freeStrips의 스캐터를 줄일 것`, at('freeStrips'))
    }
  }
}

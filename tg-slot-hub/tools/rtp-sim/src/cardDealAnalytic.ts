import { HAND_RANKS, dealStageFor, goldTriggerProbability, handPay, rankHandCodes, stageDeckCodes } from '@tgslot/slot-engine'
import type { CardDealConfig, GameMath, HandRank } from '@tgslot/slot-engine'

/**
 * 카드 판(cardDeal) 정확 RTP. 엔진 판정기(`rankHandCodes`)로 단계 덱마다 5장 조합을 전수하고,
 * 금테 이항식과 리트리거 DP로 프리 딜 기대값을 낸다. 감사 MC와 3SE로 교차한다(판정기·셔플·금테 경로 버그 검출).
 *
 * 기대값의 선형성: 12줄이 칸을 나눠 써도 줄 하나의 다섯 장은 «덱에서 무작위 5장»과 분포가 같다(비복원 균등 셔플).
 * 그래서 딜 기대값 = 12 × Σ P(족보) × 배당 × 딜 배수. 지급 상한(2,500배)은 무시한다(도달률이 사실상 0, MC가 확인).
 */

export interface StageExact {
  /** 0 = 유료 딜, 1.. = 프리 딜 단계. */
  stage: number
  lowRank: number
  deckSize: number
  multiplier: number
  combos: number
  /** 족보별 조합 수(HAND_RANKS 순). */
  counts: number[]
  /** 줄 하나 기대 배당(배수 전). */
  lineExpectation: number
  /** 딜 기대값 = 12 × 줄 기대 × 딜 배수(총 베팅 배수). */
  dealExpectation: number
}

export interface CardDealExact {
  stages: StageExact[]
  /** 유료 딜 줄 지급 기대값(총 베팅 배수) = 기본 RTP. */
  base: number
  /** 금테 trigger장 이상 확률(이항, 정확). */
  entry: number
  /** 프리 딜 라운드 기대 지급(총 베팅 배수, 리트리거 DP 포함). */
  featureMean: number
  /** 라운드 기대 딜 수. */
  meanDeals: number
  /** 피처 RTP 몫 = entry × featureMean. */
  feature: number
  total: number
}

const LINES = 12

const stageCache = new WeakMap<CardDealConfig, Map<number, StageExact>>()

function enumerateStage(config: CardDealConfig, stage: number, lowRank: number, multiplier: number): StageExact {
  const deck = stageDeckCodes(lowRank)
  const n = deck.length
  const index = new Map<HandRank, number>(HAND_RANKS.map((rank, i) => [rank, i]))
  const counts = new Array<number>(HAND_RANKS.length).fill(0)
  const at = (i: number): number => deck[i] ?? 0
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let c = b + 1; c < n; c += 1)
        for (let d = c + 1; d < n; d += 1)
          for (let e = d + 1; e < n; e += 1) {
            const slot = index.get(rankHandCodes(at(a), at(b), at(c), at(d), at(e), lowRank)) ?? 0
            counts[slot] = (counts[slot] ?? 0) + 1
          }
  const combos = counts.reduce((sum, count) => sum + count, 0)
  const lineExpectation = HAND_RANKS.reduce((sum, rank, i) => sum + ((counts[i] ?? 0) / combos) * handPay(config, rank), 0)
  return { stage, lowRank, deckSize: n, multiplier, combos, counts, lineExpectation, dealExpectation: LINES * lineExpectation * multiplier }
}

/** 단계 하나의 정확 분포(캐시). */
export function stageExact(config: CardDealConfig, dealIndex: number | null): StageExact {
  const info = dealStageFor(config, dealIndex)
  let cache = stageCache.get(config)
  if (cache === undefined) {
    cache = new Map()
    stageCache.set(config, cache)
  }
  const key = info.stage
  const cached = cache.get(key)
  if (cached !== undefined) return cached
  const exact = enumerateStage(config, info.stage, info.lowRank, info.multiplier)
  cache.set(key, exact)
  return exact
}

export function computeCardDealExact(math: GameMath): CardDealExact {
  const config = math.cardDeal
  if (config === undefined) throw new RangeError('cardDeal 설정이 없는 게임이다')
  const fd = config.freeDeals
  const q = goldTriggerProbability(config.gold.hits, config.gold.per, fd.trigger)
  const stages = [stageExact(config, null), ...fd.stages.map((_, i) => stageExact(config, i))]
  const base = stages[0]?.dealExpectation ?? 0

  // 리트리거 DP: (끝낸 딜 수, 남은 딜, 총 부여) → (기대 지급, 기대 딜 수). 리트리거는 총 부여 < maxTotal일 때만.
  const memo = new Map<string, [number, number]>()
  const value = (dealt: number, left: number, total: number): [number, number] => {
    if (left <= 0) return [0, 0]
    const key = `${dealt}:${left}:${total}`
    const cached = memo.get(key)
    if (cached !== undefined) return cached
    const ev = stageExact(config, dealt).dealExpectation
    const granted = fd.retrigger > 0 ? Math.min(fd.retrigger, Math.max(0, fd.maxTotal - total)) : 0
    const [hitV, hitN] = value(dealt + 1, left - 1 + granted, total + granted)
    const [missV, missN] = value(dealt + 1, left - 1, total)
    const result: [number, number] = [ev + q * hitV + (1 - q) * missV, 1 + q * hitN + (1 - q) * missN]
    memo.set(key, result)
    return result
  }
  const count = Math.min(fd.count, fd.maxTotal)
  const [featureMean, meanDeals] = value(0, count, count)
  const feature = q * featureMean
  return { stages, base, entry: q, featureMean, meanDeals, feature, total: base + feature }
}

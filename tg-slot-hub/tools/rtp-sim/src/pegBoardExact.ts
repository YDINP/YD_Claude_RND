import { marbleTriggerChance, pathBin, pathCount, pathPegs, pegCount } from '@tgslot/slot-engine'
import type { GameMath, PegBoardConfig } from '@tgslot/slot-engine'

/**
 * 핀 판(pegBoard) 기본 게임 정확식. 몬테카를로가 «새 규칙을 잘못 잰다»(candy O3) 사고를 막는 교차 검증이다.
 *
 * 구슬 하나 기대 지급(총 베팅 배수, 배수 전) = Σ_k P(k)·V(k), P(k) = C(rows, k) / 2^rows.
 * 켜진 핀 L개는 핀 전체에서 고르게 고른 부분집합이고 경로는 줄마다 서로 다른 핀 rows개를 지나므로,
 * 닿는 켜진 핀 수 H ~ 초기하(N = 핀 수, K = rows, L)이며 **경로와 독립**이다. 그래서
 * `E[기본] = marbles × Σ_k P(k)V(k) × Σ_L w_L Σ_h Hyp(h; N, K, L)·min(2^h, cap)` (닫힌 식).
 *
 * 전수 쪽은 같은 값을 다른 길로 낸다: 경로 2^rows개를 하나씩 엔진 `pathPegs`로 지나는 핀 집합을 만들고,
 * 그 집합 크기로 H 분포를 세어 `V(pathBin(path))`에 곱한다(독립 가정·«줄마다 다른 핀» 가정을 쓰지 않는다).
 * 라운드 지급 상한은 기본 판 최대(구슬 수 × 최대 칸 값 × cap)가 상한보다 작을 때만 무시해도 된다(`capBinds`).
 */
export interface PegBoardExact {
  /** 기본 게임 RTP(닫힌 식). */
  base: number
  /** 기본 게임 RTP(경로 전수). `base`와 1e-12 안에서 같아야 한다. */
  baseEnumerated: number
  /** 구슬 하나 기대 칸 값(배수 전). */
  marbleValue: number
  /** 구슬 하나 기대 배수. */
  meanMultiplier: number
  /** 값 칸에 들 확률(구슬 하나). */
  valueBinChance: number
  /** 한 판 적중률 = 1 − (1 − 값 칸 확률)^구슬 수. */
  hitRate: number
  /** 유료 판 피처 진입 확률. */
  entryChance: number
  /** 기본 판 이론 최대 배수(구슬 수 × 최대 칸 값 × cap). */
  baseMax: number
  /** 기본 판 최대가 라운드 지급 상한보다 크면 true(그러면 정확식이 상한을 무시한 값이다). */
  capBinds: boolean
  /** 켜지는 개수별 구슬 하나 E[min(2^H, cap)]. */
  byCount: { count: number; weight: number; meanMultiplier: number; anyGoldChance: number }[]
}

function requireConfig(math: GameMath): PegBoardConfig {
  if (math.pegBoard === undefined) throw new RangeError('pegBoard 설정이 없는 게임이다')
  return math.pegBoard
}

/** 이항계수(작은 정수, 부동소수). */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  let result = 1
  for (let i = 1; i <= k; i += 1) result = (result * (n - k + i)) / i
  return result
}

/** 초기하 P(H = h): 모집단 N 중 성공 K, L개 뽑기. */
export function hypergeometric(h: number, population: number, successes: number, draws: number): number {
  return (choose(successes, h) * choose(population - successes, draws - h)) / choose(population, draws)
}

/** 개수 표 → [개수, 가중치/합] 오름차순. */
function countWeights(config: PegBoardConfig): [number, number][] {
  const entries = Object.entries(config.goldenPins.counts).map(([count, weight]) => [Number(count), weight] as [number, number])
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  return entries.sort((a, b) => a[0] - b[0]).map(([count, weight]) => [count, weight / total])
}

/** 켜진 핀 L개일 때 구슬 하나(지나는 핀 `onPath`개) E[min(2^H, cap)]. */
function meanMultiplierFor(pegs: number, onPath: number, lit: number, cap: number): number {
  let mean = 0
  for (let h = 0; h <= Math.min(onPath, lit); h += 1) mean += hypergeometric(h, pegs, onPath, lit) * Math.min(2 ** h, cap)
  return mean
}

export function pegBoardExact(math: GameMath): PegBoardExact {
  const config = requireConfig(math)
  const rows = config.rows
  const pegs = pegCount(rows)
  const paths = pathCount(rows)
  const cap = config.goldenPins.cap
  const weights = countWeights(config)

  let marbleValue = 0
  let valueBinChance = 0
  for (let k = 0; k <= rows; k += 1) {
    const p = choose(rows, k) / paths
    marbleValue += p * (config.values[k] ?? 0)
    if ((config.values[k] ?? 0) > 0) valueBinChance += p
  }
  const byCount = weights.map(([count, weight]) => ({
    count,
    weight,
    meanMultiplier: meanMultiplierFor(pegs, rows, count, cap),
    anyGoldChance: 1 - hypergeometric(0, pegs, rows, count),
  }))
  const meanMultiplier = byCount.reduce((sum, row) => sum + row.weight * row.meanMultiplier, 0)
  const base = config.marbles * marbleValue * meanMultiplier

  // 전수: 경로마다 실제로 지나는 핀 집합(엔진 pathPegs)의 크기로 H 분포를 센다.
  let enumerated = 0
  for (let path = 0; path < paths; path += 1) {
    const value = config.values[pathBin(path, rows)] ?? 0
    if (value === 0) continue
    const onPath = new Set(pathPegs(path, rows)).size
    let mean = 0
    for (const [count, weight] of weights) mean += weight * meanMultiplierFor(pegs, onPath, count, cap)
    enumerated += (value * mean) / paths
  }

  const baseMax = config.marbles * Math.max(...config.values) * cap
  return {
    base,
    baseEnumerated: config.marbles * enumerated,
    marbleValue,
    meanMultiplier,
    valueBinChance,
    hitRate: 1 - (1 - valueBinChance) ** config.marbles,
    entryChance: marbleTriggerChance(config.marbles, config.star.chancePer10000, config.star.trigger),
    baseMax,
    capBinds: math.round !== undefined && baseMax > math.round.maxWinCap,
    byCount,
  }
}

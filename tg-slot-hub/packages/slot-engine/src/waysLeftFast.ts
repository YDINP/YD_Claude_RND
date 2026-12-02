import type { GameMath } from './schema.js'
import { evaluateWays } from './ways.js'
import { getLineCandidates, getWildChampions, getWildIds } from './evaluate.js'
import type { EvaluateResult, GridPosition, SymbolId, WinLine } from './types.js'

/**
 * 왼쪽부터 ways 평가의 빠른 판(회전 연쇄 루프 전용). 결과는 `evaluateWays`와 **필드·순서까지 같다**(테스트가 고정).
 *
 * 판을 한 번 훑어 릴마다 심볼별 행 비트마스크를 만들고, 후보마다 마스크 OR + 비트 수로 칸 수를 센다.
 * 지급하지 않는 후보는 할당이 없다. 그룹 배당·양방향·가운데부터·31행 이상 판이면 `evaluateWays`로 넘긴다.
 */
interface FastPlan {
  index: Map<SymbolId, number>
  symbols: number
  /** 후보마다 매치 심볼 인덱스(와일드 포함)와 와일드가 아닌 매치 인덱스. */
  matches: number[][]
  nonWild: number[][]
}

const planCache = new WeakMap<GameMath, FastPlan | null>()

function planFor(math: GameMath): FastPlan | null {
  const cached = planCache.get(math)
  if (cached !== undefined) return cached
  let plan: FastPlan | null = null
  const eligible =
    math.payModel === 'ways' &&
    math.ways?.from !== 'center' &&
    math.ways?.bothWays !== true &&
    math.groups === undefined &&
    math.reelHeights === undefined &&
    math.rows <= 30
  if (eligible) {
    const index = new Map<SymbolId, number>(math.symbols.map((symbol, i) => [symbol.id, i]))
    const wildIds = getWildIds(math)
    const candidates = getLineCandidates(math)
    if (candidates.every((candidate) => candidate.group === null)) {
      plan = {
        index,
        symbols: math.symbols.length,
        matches: candidates.map((candidate) => [...candidate.matches].map((id) => index.get(id) ?? -1).filter((i) => i >= 0)),
        nonWild: candidates.map((candidate) =>
          [...candidate.matches].filter((id) => !wildIds.has(id)).map((id) => index.get(id) ?? -1).filter((i) => i >= 0),
        ),
      }
    }
  }
  planCache.set(math, plan)
  return plan
}

function bitCount(value: number): number {
  let v = value - ((value >>> 1) & 0x55555555)
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333)
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

export function evaluateWaysLeft(grid: SymbolId[][], math: GameMath, betPerWay: number): EvaluateResult {
  const plan = planFor(math)
  if (plan === null) return evaluateWays(grid, math, betPerWay)
  const reels = math.reels
  const rows = math.rows
  const masks = new Int32Array(reels * plan.symbols)
  for (let row = 0; row < rows; row += 1) {
    const line = grid[row]
    if (line === undefined) continue
    for (let reel = 0; reel < reels; reel += 1) {
      const symbol = line[reel]
      const at = symbol === undefined ? undefined : plan.index.get(symbol)
      if (at !== undefined) masks[reel * plan.symbols + at] = (masks[reel * plan.symbols + at] ?? 0) | (1 << row)
    }
  }

  const candidates = getLineCandidates(math)
  const champions = getWildChampions(math)
  const wins: WinLine[] = []
  let totalWin = 0
  const counts = new Array<number>(reels).fill(0)
  const reelMask = new Array<number>(reels).fill(0)
  const cumulative = new Array<number>(reels + 1).fill(0)

  for (let c = 0; c < candidates.length; c += 1) {
    const candidate = candidates[c]
    const matches = plan.matches[c]
    if (candidate === undefined || matches === undefined) continue
    let run = 0
    cumulative[0] = 1
    for (let reel = 0; reel < reels; reel += 1) {
      let mask = 0
      for (const at of matches) mask |= masks[reel * plan.symbols + at] as number
      if (mask === 0) break
      reelMask[reel] = mask
      counts[reel] = bitCount(mask)
      cumulative[run + 1] = (cumulative[run] as number) * (counts[reel] as number)
      run += 1
    }
    if (run === 0) continue
    const multiplier = candidate.bestPayout[run] ?? 0
    if (multiplier <= 0) continue
    const paidCount = candidate.bestCount[run] ?? run
    let wildOnlyWays = 0
    if (champions[run] !== candidate.key) {
      wildOnlyWays = 1
      const nonWild = plan.nonWild[c] ?? []
      for (let reel = 0; reel < paidCount; reel += 1) {
        let mask = 0
        for (const at of nonWild) mask |= masks[reel * plan.symbols + at] as number
        wildOnlyWays *= (counts[reel] ?? 0) - bitCount(mask)
      }
    }
    const ways = (cumulative[paidCount] ?? 0) - wildOnlyWays
    if (ways <= 0) continue
    const win = Math.round(ways * multiplier * betPerWay)
    if (win <= 0) continue
    const positions: GridPosition[] = []
    for (let reel = 0; reel < paidCount; reel += 1) {
      const mask = reelMask[reel] as number
      for (let row = 0; row < rows; row += 1) if ((mask >>> row) & 1) positions.push([reel, row])
    }
    wins.push({
      line: -1,
      symbol: candidate.key,
      count: paidCount,
      multiplier,
      win,
      positions,
      ways,
      direction: 'ltr',
    })
    totalWin += win
  }
  return { wins, totalWin }
}

import type { GameMath } from './schema.js'
import { getBetPerWay } from './ways.js'
import { evaluateWaysLeft } from './waysLeftFast.js'
import { applyTurnStep, turnedHolesPerReel, wildDropCandidates } from './cascadeTurn.js'
import type { CascadeOutcome, CascadeStep, GridPosition, Rng, SymbolId, WinLine } from './types.js'

export interface WaysCascadeOptions {
  /** 정지·끌어오기에 쓸 릴 스트립(프리스핀이면 `turnBox.freeStrips`). */
  strips: readonly (readonly SymbolId[])[]
  /** 이 스핀 시작 때 누적 회전 수. 단계 k 배수 = `ladder[min(turnsStart + k, 끝)]`. */
  turnsStart: number
  /** 프리스핀 판인가(와일드 투하 개수 `countFree`). */
  free: boolean
  /** 한 바퀴 와일드 위치 추첨. 한 바퀴가 없는 판이면 쓰지 않는다. */
  rng?: Rng | undefined
}

export interface WaysCascadeOutcome extends CascadeOutcome {
  /** 이 스핀에서 판이 돈 횟수(= 단계 수). */
  turns: number
  /** 이 스핀에서 와일드가 떨어진 횟수. */
  laps: number
}

const symbolSetCache = new WeakMap<GameMath, { wildIds: ReadonlySet<SymbolId>; excluded: ReadonlySet<SymbolId> }>()

/** 와일드 집합과 와일드 투하 제외 집합(와일드 + 스캐터). math마다 한 번만 만든다. */
function symbolSetsFor(math: GameMath): { wildIds: ReadonlySet<SymbolId>; excluded: ReadonlySet<SymbolId> } {
  const cached = symbolSetCache.get(math)
  if (cached !== undefined) return cached
  const wildIds = new Set(math.symbols.filter((s) => s.wild === true).map((s) => s.id))
  const excluded = new Set<SymbolId>([...wildIds, ...math.symbols.filter((s) => s.scatter === true).map((s) => s.id)])
  const built = { wildIds, excluded }
  symbolSetCache.set(math, built)
  return built
}

/**
 * 왼쪽부터 ways + 회전 연쇄 루프(`cascade.turn` 팩). 단계마다:
 * ways 평가 → 사다리 배수 → 지급 칸 합집합(스캐터 제외) 빠짐 → 판 회전 → 화면 아래로 중력 →
 * 돌린 뒤 화면 릴마다 그 릴 스트립에서 끌어와 채움 → (누적 회전 수가 `lap.every`의 배수면) 와일드 투하.
 *
 * 끌어오기 규칙은 `runCascades`와 같다(릴마다 포인터를 `stops[reel] − 1`에서 시작해 위로 순환, 처음 읽은 심볼이
 * 남은 칸 바로 위). 다른 점은 포인터가 **돌린 뒤 화면 릴**을 따른다는 것뿐이다.
 * RNG는 와일드 위치에만 쓴다: 후보(스캐터·와일드가 아닌 칸, 릴 0→끝·행 0→끝)에서 `nextInt(후보 수)`로 하나씩 고르고 뺀다.
 * 지급 상한(`capRemaining`)에 닿은 단계는 지급을 잘라 빠짐·회전·채움까지 입히고 와일드 없이 마지막 단계로 삼는다.
 * `maxCascades`에 닿은 뒤 남은 당첨은 지급하지 않는다.
 */
export function runWaysCascades(
  math: GameMath,
  grid: readonly (readonly SymbolId[])[],
  stops: readonly number[],
  totalBet: number,
  capRemaining: number,
  options: WaysCascadeOptions,
): WaysCascadeOutcome {
  const config = math.cascade
  const turn = config?.turn
  if (config === undefined || turn === undefined) throw new RangeError('cascade.turn 설정이 없는 게임에 runWaysCascades를 호출했다')
  const ladder = config.multiplierLadder
  const n = math.reels
  const betPerWay = getBetPerWay(math, totalBet)
  const { wildIds, excluded } = symbolSetsFor(math)
  const strips = options.strips
  const pointers = stops.map((stop, reel) => {
    const length = strips[reel]?.length ?? 1
    return (((stop - 1) % length) + length) % length
  })

  const steps: CascadeStep[] = []
  const removedBySymbol: Record<SymbolId, number> = {}
  let current: SymbolId[][] = grid.map((row) => [...row])
  let win = 0
  let laps = 0
  let maxClusterSize = 0
  let capped = false
  let hitMaxCascades = false

  for (;;) {
    const index = steps.length
    const multiplier = ladder[Math.min(options.turnsStart + index, ladder.length - 1)] as number
    const evaluated = evaluateWaysLeft(current, math, betPerWay)
    if (evaluated.wins.length === 0) break
    if (index >= config.maxCascades) {
      hitMaxCascades = true
      break
    }

    const wins: WinLine[] = evaluated.wins
    let stepWin = 0
    for (const line of wins) {
      line.win *= multiplier
      line.cascade = index
      line.ladder = multiplier
      stepWin += line.win
    }
    const room = capRemaining - win
    if (stepWin > room) {
      capped = true
      let left = Math.max(0, room)
      for (const line of wins) {
        line.win = Math.min(line.win, left)
        left -= line.win
      }
      stepWin = Math.max(0, room)
    }
    for (const line of wins) if (line.count > maxClusterSize) maxClusterSize = line.count

    const gone = new Set<number>()
    for (const line of wins) for (const [reel, row] of line.positions) gone.add(reel * n + row)
    const removed: GridPosition[] = [...gone].sort((a, b) => a - b).map((key) => [Math.floor(key / n), key % n])
    for (const [reel, row] of removed) {
      const symbol = (current[row] as SymbolId[])[reel] as SymbolId
      if (!wildIds.has(symbol)) removedBySymbol[symbol] = (removedBySymbol[symbol] ?? 0) + 1
    }

    const holes = turnedHolesPerReel(removed, n, turn.direction)
    const refill: SymbolId[][] = []
    for (let reel = 0; reel < n; reel += 1) {
      const strip = strips[reel] as readonly SymbolId[]
      const pulled: SymbolId[] = []
      for (let k = 0; k < (holes[reel] ?? 0); k += 1) {
        pulled.push(strip[pointers[reel] as number] as SymbolId)
        pointers[reel] = ((pointers[reel] as number) - 1 + strip.length) % strip.length
      }
      refill.push(pulled.reverse())
    }

    const step: CascadeStep = { index, wins, removed, refill, multiplier, stepWin, turn: turn.direction }
    let next = applyTurnStep(current, step)
    const lap = turn.lap
    const turnsAfter = options.turnsStart + index + 1
    if (!capped && lap !== undefined && turnsAfter % lap.every === 0) {
      if (options.rng === undefined) throw new RangeError('한 바퀴 와일드 투하에는 rng가 필요하다')
      const candidates = wildDropCandidates(next, excluded)
      const cells: GridPosition[] = []
      const count = options.free ? lap.countFree : lap.count
      for (let k = 0; k < count && candidates.length > 0; k += 1) {
        const [cell] = candidates.splice(options.rng.nextInt(candidates.length), 1)
        if (cell !== undefined) cells.push(cell)
      }
      if (cells.length > 0) {
        step.wildDrop = { symbol: lap.symbol, cells }
        laps += 1
        next = next.map((line) => [...line])
        for (const [reel, row] of cells) (next[row] as SymbolId[])[reel] = lap.symbol
      }
    }
    steps.push(step)
    win += stepWin
    current = next
    if (capped) break
  }
  return { steps, finalGrid: current, win, removedBySymbol, maxClusterSize, capped, hitMaxCascades, turns: steps.length, laps }
}

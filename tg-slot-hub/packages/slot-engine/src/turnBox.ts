import type { GameMath } from './schema.js'
import type { TurnBoxConfig } from './turnBoxSchema.js'
import { evaluateScatter } from './evaluate.js'
import { buildGrid } from './spin.js'
import { MAX_FREE_SPINS_PER_ROUND } from './limits.js'
import { runWaysCascades } from './waysCascade.js'
import type { FeatureTrigger, Rng, RoundState, SpinResult, SymbolId, TurnBoxCarry } from './types.js'

function requireConfig(math: GameMath): TurnBoxConfig {
  const config = math.turnBox
  if (config === undefined) throw new RangeError('turnBox 설정이 없는 게임이다')
  return config
}

/** 라운드 시작(진입 판) 때의 이월 상태. `paid`는 진입 판 지급이다. */
export function initialTurnBoxCarry(paid = 0): TurnBoxCarry {
  return { turns: 0, paid, laps: 0, bestSpin: 0 }
}

/** 회전 수 → 다음 당첨 배수(사다리 끝에서 멈춤). */
export function turnBoxMultiplier(math: GameMath, turns: number): number {
  const ladder = math.cascade?.multiplierLadder ?? [1]
  return ladder[Math.min(Math.max(0, turns), ladder.length - 1)] ?? 1
}

/** 이 판이 멈추고 끌어올 릴 스트립. 프리스핀이면 `turnBox.freeStrips`, 아니면 기본 `strips`. */
export function turnBoxReelStrips(math: GameMath, isFreeSpin: boolean): readonly (readonly SymbolId[])[] {
  return isFreeSpin && math.turnBox !== undefined ? math.turnBox.freeStrips : math.strips
}

const freeMathCache = new WeakMap<GameMath, GameMath>()

/**
 * 렌더러·허브용. 프리스핀 판의 `stops`는 `freeStrips` 인덱스라 `math.strips`로 짚으면 다른 그림이 나온다.
 * 프리스핀 동안 이 함수가 돌려준 math(스트립만 `freeStrips`로 바꾼 사본, 캐시)를 렌더러에 넘기면 된다.
 * turnBox 팩이 아니거나 유료 판이면 받은 math를 그대로 돌려준다.
 */
export function turnBoxSpinMath(math: GameMath, isFreeSpin: boolean): GameMath {
  if (!isFreeSpin || math.turnBox === undefined) return math
  const cached = freeMathCache.get(math)
  if (cached !== undefined) return cached
  const copy: GameMath = { ...math, strips: math.turnBox.freeStrips }
  freeMathCache.set(math, copy)
  return copy
}

/** 스캐터 개수 → 프리스핀 횟수. 표보다 많으면 표의 가장 큰 개수, trigger 미만이면 0. */
export function turnBoxSpinsFor(config: TurnBoxConfig, scatterCount: number): number {
  if (scatterCount < config.freeSpins.trigger) return 0
  let spins = 0
  let best = -1
  for (const [raw, value] of Object.entries(config.freeSpins.counts)) {
    const count = Number(raw)
    if (count <= scatterCount && count > best) {
      best = count
      spins = value
    }
  }
  return spins
}

/**
 * turnBox 팩의 스핀 1회. RNG 계약:
 * `릴 정지 nextInt(strips_r.length) x 릴 수 (프리스핀은 freeStrips) → 한 바퀴마다 와일드 위치 nextInt(후보 수) x 투하 개수`.
 * 회전·중력·끌어오기·스캐터·진입·상한은 RNG를 쓰지 않는다. 잭팟 판정은 API가 이 뒤에 1회 뽑는다.
 */
export function spinTurnBox(math: GameMath, totalBet: number, rng: Rng, state?: RoundState): SpinResult {
  const free = state !== undefined
  const strips = turnBoxReelStrips(math, free)
  const stops: number[] = []
  for (let reel = 0; reel < math.reels; reel += 1) {
    const strip = strips[reel]
    if (strip === undefined) throw new RangeError(`릴 ${reel}의 스트립이 없다`)
    stops.push(rng.nextInt(strip.length))
  }
  const grid = buildGrid(turnBoxSpinMath(math, free), stops)
  return resolveTurnBoxSpin(math, grid, stops, totalBet, state, rng)
}

/**
 * turnBox 팩의 정산. 회전 연쇄 → 끝난 판 스캐터 → 진입·리트리거·종료 → 상한 → carry.
 * `grid`는 호출부가 맞는 스트립(프리스핀이면 freeStrips)으로 만든 착지 판이어야 한다.
 *
 * 지급 상한(`round.maxWinCap x totalBet`): 유료 판은 판 단위, 프리스핀은 **진입 판 포함 라운드 누적**(`carry.turnBox.paid`).
 * 연쇄 지급 → 스캐터 순으로 채우고 넘치는 몫은 잘라 `winCapped`를 남긴다. 누적이 상한에 닿으면 남은 횟수와 상관없이
 * 라운드가 끝나고(`nextState` 없음), 유료 판이 상한에 닿으면 진입하지 않는다.
 */
export function resolveTurnBoxSpin(
  math: GameMath,
  grid: SymbolId[][],
  stops: number[],
  totalBet: number,
  state: RoundState | undefined,
  rng: Rng | undefined,
): SpinResult {
  const config = requireConfig(math)
  const free = state !== undefined
  const carry = free ? (state.carry?.turnBox ?? initialTurnBoxCarry()) : undefined
  const cap = math.round === undefined ? Infinity : Math.round(math.round.maxWinCap * totalBet)
  const paidBefore = carry?.paid ?? 0
  const room = Math.max(0, cap - paidBefore)

  const outcome = runWaysCascades(math, grid, stops, totalBet, room, {
    strips: turnBoxReelStrips(math, free),
    turnsStart: carry?.turns ?? 0,
    free,
    rng,
  })
  const wins = outcome.steps.flatMap((step) => step.wins)
  const lineWin = outcome.win
  const scatter = evaluateScatter(outcome.finalGrid, math, totalBet)
  const scatterWin = Math.min(scatter.win, Math.max(0, room - lineWin))
  const totalWin = lineWin + scatterWin
  const paidAfter = paidBefore + totalWin
  const roundCapped = Number.isFinite(cap) && paidAfter >= cap

  const features: FeatureTrigger[] = []
  // 스캐터는 배당이 없다. 그래도 프리스핀을 연 판이면 좌표를 실어 보낸다 — 화면이 «무엇이 보너스를 열었는지»를 이 좌표로 밝힌다.
  if (scatter.win > 0 || scatter.count >= config.freeSpins.trigger) {
    features.push({
      type: 'scatterWin',
      symbol: math.scatter?.symbol ?? '',
      count: scatter.count,
      win: scatterWin,
      positions: scatter.positions,
    })
  }

  const fs = config.freeSpins
  let nextState: RoundState | undefined
  if (!free) {
    const spins = turnBoxSpinsFor(config, scatter.count)
    if (spins > 0 && !roundCapped) {
      const granted = Math.min(spins, fs.maxTotal, MAX_FREE_SPINS_PER_ROUND)
      features.push({ type: 'freeSpins', spins: granted, multiplier: 1, retrigger: false })
      if (granted < spins) features.push({ type: 'freeSpinsCapped', requested: spins, granted, cap: fs.maxTotal })
      nextState = {
        freeSpinsLeft: granted,
        freeSpinsTotal: granted,
        multiplier: 1,
        carry: { turnBox: initialTurnBoxCarry(totalWin) },
      }
    }
  } else {
    let left = Math.max(0, state.freeSpinsLeft - 1)
    let total = state.freeSpinsTotal
    if (fs.retrigger > 0 && scatter.count >= fs.trigger && !roundCapped) {
      const granted = Math.min(fs.retrigger, Math.max(0, fs.maxTotal - total))
      if (granted > 0) {
        features.push({ type: 'freeSpins', spins: granted, multiplier: state.multiplier, retrigger: true })
        left += granted
        total += granted
      }
      if (granted < fs.retrigger) features.push({ type: 'freeSpinsCapped', requested: fs.retrigger, granted, cap: fs.maxTotal })
    }
    if (left > 0 && !roundCapped) {
      const previous = carry ?? initialTurnBoxCarry()
      nextState = {
        freeSpinsLeft: left,
        freeSpinsTotal: total,
        multiplier: state.multiplier,
        carry: {
          turnBox: {
            turns: previous.turns + outcome.turns,
            paid: paidAfter,
            laps: previous.laps + outcome.laps,
            bestSpin: Math.max(previous.bestSpin, totalWin),
          },
        },
      }
    }
  }

  const requested = lineWin + scatter.win
  if (Number.isFinite(cap) && (outcome.capped || totalWin < requested)) {
    features.push({ type: 'winCapped', requested: Math.max(requested, totalWin), granted: totalWin, cap })
  }

  const result: SpinResult = {
    stops,
    gridBefore: grid,
    grid,
    mutations: [],
    wins,
    lineWin,
    scatterWin,
    totalWin,
    features,
    cascades: outcome.steps,
    finalGrid: outcome.finalGrid,
  }
  if (nextState !== undefined) result.nextState = nextState
  return result
}

import type { GameMath } from './schema.js'
import { MARBLE_STAR_SCALE, type PegBoardConfig } from './pegBoardSchema.js'
import { pathBin, pathCount, pathPegs, pegCount } from './pegPath.js'
import type {
  FeatureTrigger,
  MarbleCarry,
  MarbleDropOutcome,
  MarbleRun,
  Rng,
  RoundState,
  SpinResult,
  SymbolId,
  WinLine,
} from './types.js'

function requireConfig(math: GameMath): PegBoardConfig {
  const config = math.pegBoard
  if (config === undefined) throw new RangeError('pegBoard 설정이 없는 게임이다')
  return config
}

/** 폭포 진입 때의 이월 상태. */
export function initialMarbleCarry(lit: readonly number[]): MarbleCarry {
  return { lit: [...lit].sort((a, b) => a - b), paid: 0, bestMarble: 0 }
}

/**
 * 황금 핀 개수 추첨. RNG 1회: `u = nextInt(가중치 합)`을 개수 **오름차순** 누적 가중에 대 고른다.
 * (marble-arcade: 1개 45 · 2개 38 · 3개 13 · 5개 4 → u 0–44:1, 45–82:2, 83–95:3, 96–99:5)
 */
export function drawGoldenCount(config: PegBoardConfig, rng: Rng): number {
  const entries = Object.entries(config.goldenPins.counts)
    .map(([count, weight]) => [Number(count), weight] as const)
    .sort((a, b) => a[0] - b[0])
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let u = rng.nextInt(total)
  for (const [count, weight] of entries) {
    if (u < weight) return count
    u -= weight
  }
  throw new RangeError('황금 핀 개수 표가 비었다')
}

/**
 * 황금 핀 자리 비복원 추첨. 새 핀마다 RNG 1회: `idx = nextInt(꺼진 핀 수)` →
 * «아직 꺼진 핀을 번호 오름차순으로 늘어놓은 목록»의 idx번째를 켠다. 돌려주는 목록은 추첨 순서 그대로다.
 */
export function lightPegs(rng: Rng, lit: readonly number[], count: number, pegs: number): number[] {
  const on = new Array<boolean>(pegs).fill(false)
  for (const peg of lit) {
    if (peg < 0 || peg >= pegs || on[peg] === true) throw new RangeError(`켜진 핀 목록이 잘못됐다: ${peg}`)
    on[peg] = true
  }
  let off = pegs - lit.length
  if (count > off) throw new RangeError(`켤 핀(${count})이 꺼진 핀(${off})보다 많다`)
  const drawn: number[] = []
  for (let i = 0; i < count; i += 1) {
    let idx = rng.nextInt(off)
    for (let peg = 0; peg < pegs; peg += 1) {
      if (on[peg] === true) continue
      if (idx === 0) {
        on[peg] = true
        drawn.push(peg)
        break
      }
      idx -= 1
    }
    off -= 1
  }
  return drawn
}

/**
 * 경로 하나의 평가(순수, RNG 없음). 닿은 켜진 핀의 줄 번호와 상한 적용 배수.
 * 렌더러·rtp-sim 정확식이 같은 함수를 쓴다.
 */
export function evaluateMarblePath(
  path: number,
  rows: number,
  lit: ReadonlySet<number>,
  cap: number,
): { bin: number; goldRows: number[]; multiplier: number } {
  const goldRows: number[] = []
  pathPegs(path, rows).forEach((peg, row) => {
    if (lit.has(peg)) goldRows.push(row)
  })
  return { bin: pathBin(path, rows), goldRows, multiplier: Math.min(2 ** goldRows.length, cap) }
}

/**
 * 구슬 `count`개 떨어뜨리기. 구슬마다 RNG 2회: 스캐터 `nextInt(10000) < chancePer10000` → 경로 `nextInt(2^rows)`.
 * `room`(남은 라운드 상한 코인)까지만 앞 구슬부터 채운다. 넘친 몫은 `requested - win`.
 */
export function dropMarbles(
  rng: Rng,
  config: PegBoardConfig,
  lit: ReadonlySet<number>,
  count: number,
  values: readonly number[],
  cap: number,
  totalBet: number,
  room: number,
): { marbles: MarbleRun[]; requested: number; win: number } {
  const marbles: MarbleRun[] = []
  const paths = pathCount(config.rows)
  let requested = 0
  let win = 0
  let left = room
  for (let m = 0; m < count; m += 1) {
    const star = rng.nextInt(MARBLE_STAR_SCALE) < config.star.chancePer10000
    const path = rng.nextInt(paths)
    const evaluated = evaluateMarblePath(path, config.rows, lit, cap)
    const raw = Math.round((values[evaluated.bin] ?? 0) * evaluated.multiplier * totalBet)
    const paid = Math.min(raw, left)
    left -= paid
    requested += raw
    win += paid
    marbles.push({ star, path, bin: evaluated.bin, goldRows: evaluated.goldRows, multiplier: evaluated.multiplier, win: paid })
  }
  return { marbles, requested, win }
}

/**
 * 핀 판 팩의 스핀 1회(유료 판 또는 구슬 폭포 한 판). RNG 계약:
 *
 * ```
 * [유료 판]  황금 핀 개수 1회 → 자리 L회 → 구슬 m마다 (스캐터 1회 → 경로 1회)
 * [폭포 판]  새 핀 lightPerDrop회 → 구슬 m마다 (스캐터 1회 → 경로 1회)
 * ```
 * 잭팟 판정은 API가 이 뒤에 1회 뽑는다. 지급 상한: 유료 판은 판 단위, 폭포는 폭포 판 누적(`carry.marble.paid`).
 * 누적이 상한에 닿으면 남은 판과 상관없이 라운드를 끝낸다(`nextState` 없음).
 */
export function spinPegBoard(math: GameMath, totalBet: number, rng: Rng, state?: RoundState): SpinResult {
  const config = requireConfig(math)
  const pegs = pegCount(config.rows)
  const falls = state !== undefined
  const carry = falls ? (state.carry?.marble ?? initialMarbleCarry([])) : undefined
  const cap = math.round === undefined ? Infinity : Math.round(math.round.maxWinCap * totalBet)

  const litBefore = carry === undefined ? [] : [...carry.lit].sort((a, b) => a - b)
  const newCount = falls ? config.falls.lightPerDrop : drawGoldenCount(config, rng)
  const litNew = lightPegs(rng, litBefore, newCount, pegs)
  const lit = new Set<number>([...litBefore, ...litNew])

  const room = Math.max(0, cap - (carry?.paid ?? 0))
  const dropped = dropMarbles(
    rng,
    config,
    lit,
    falls ? config.falls.marbles : config.marbles,
    falls ? config.falls.values : config.values,
    falls ? config.falls.cap : config.goldenPins.cap,
    totalBet,
    room,
  )
  const stars = dropped.marbles.filter((marble) => marble.star).length
  const outcome: MarbleDropOutcome = { litBefore, litNew, marbles: dropped.marbles, stars, win: dropped.win, falls }
  const features: FeatureTrigger[] = [{ type: 'marbleDrop', ...outcome }]

  const trigger = stars >= config.star.trigger
  let nextState: RoundState | undefined
  if (state === undefined) {
    if (trigger) {
      const granted = config.falls.drops
      features.push({ type: 'freeSpins', spins: granted, multiplier: 1, retrigger: false })
      nextState = {
        freeSpinsLeft: granted,
        freeSpinsTotal: granted,
        multiplier: 1,
        carry: { marble: initialMarbleCarry(config.falls.carryEntryPins ? [...lit] : []) },
      }
    }
  } else {
    let left = Math.max(0, state.freeSpinsLeft - 1)
    let total = state.freeSpinsTotal
    const extra = config.falls.retrigger
    if (trigger && extra > 0) {
      const granted = Math.min(extra, Math.max(0, config.falls.maxDrops - total))
      // 상한에 잘려 0판이면 «+N판» 피처를 싣지 않는다(늘지 않는 판을 늘었다고 보이지 않게). 잘린 사실만 남긴다.
      if (granted > 0) {
        features.push({ type: 'freeSpins', spins: granted, multiplier: state.multiplier, retrigger: true })
        left += granted
        total += granted
      }
      if (granted < extra) features.push({ type: 'freeSpinsCapped', requested: extra, granted, cap: config.falls.maxDrops })
    }
    const previous = carry ?? initialMarbleCarry([])
    const paid = previous.paid + dropped.win
    if (left > 0 && paid < cap) {
      nextState = {
        freeSpinsLeft: left,
        freeSpinsTotal: total,
        multiplier: state.multiplier,
        carry: {
          marble: {
            lit: [...lit].sort((a, b) => a - b),
            paid,
            bestMarble: Math.max(previous.bestMarble, ...dropped.marbles.map((marble) => marble.win)),
          },
        },
      }
    }
  }
  if (Number.isFinite(cap) && dropped.win < dropped.requested) {
    features.push({ type: 'winCapped', requested: dropped.requested, granted: dropped.win, cap })
  }

  // 판 = 1행 구슬 줄(길이 = 이번 판 구슬 수). 값을 받은 구슬마다 WinLine 하나(`line` = 구슬 번호, 배수 = 칸 값 × 구슬 배수).
  const values = falls ? config.falls.values : config.values
  const row: SymbolId[] = dropped.marbles.map((marble) => (marble.star ? config.star.symbol : plainMarbleId(math)))
  const wins: WinLine[] = []
  dropped.marbles.forEach((marble, index) => {
    if (marble.win <= 0) return
    wins.push({
      line: index,
      symbol: row[index] ?? '',
      count: 1,
      multiplier: (values[marble.bin] ?? 0) * marble.multiplier,
      win: marble.win,
      positions: [[index, 0]],
    })
  })

  const result: SpinResult = {
    stops: dropped.marbles.map((marble) => marble.path),
    gridBefore: [row],
    grid: [row],
    mutations: [],
    wins,
    lineWin: dropped.win,
    scatterWin: 0,
    totalWin: dropped.win,
    features,
  }
  if (nextState !== undefined) result.nextState = nextState
  return result
}

/** 스캐터가 아닌 구슬 심볼 id. 스키마가 정확히 1종을 강제한다. */
function plainMarbleId(math: GameMath): SymbolId {
  return math.symbols.find((symbol) => symbol.scatter !== true)?.id ?? 'marble'
}

/**
 * 저장된 판 기록만으로 구슬마다 닿은 핀·칸을 다시 계산해 기록과 맞는지 본다(순수, RNG 없음).
 * 허브 공정성 화면·테스트가 «경로 비트 → 칸·배수» 일치를 확인하는 데 쓴다.
 */
export function verifyMarbleDrop(math: GameMath, outcome: MarbleDropOutcome): boolean {
  const config = requireConfig(math)
  const lit = new Set<number>([...outcome.litBefore, ...outcome.litNew])
  const cap = outcome.falls ? config.falls.cap : config.goldenPins.cap
  return outcome.marbles.every((marble) => {
    const evaluated = evaluateMarblePath(marble.path, config.rows, lit, cap)
    return (
      evaluated.bin === marble.bin &&
      evaluated.multiplier === marble.multiplier &&
      evaluated.goldRows.length === marble.goldRows.length &&
      evaluated.goldRows.every((row, index) => row === marble.goldRows[index])
    )
  })
}

import type { GardenCarry, GardenTopUpTrigger, GardenTrigger } from './gardenTypes.js'

/** 심볼 식별자. math.json의 `symbols[].id`와 `strips` 항목이 이 값을 공유한다. */
export type SymbolId = string

/**
 * 심볼 묶음 식별자. "아무 BAR"처럼 여러 심볼이 섞여도 지급하는 배당을 만들 때 쓴다.
 * 페이테이블에서 심볼 id와 같은 자리에 쓰이므로 둘은 이름이 겹칠 수 없다.
 */
export type GroupId = string

export interface Bet {
  totalBet: number
}

/** [reel, row] 좌표. */
export type GridPosition = [number, number]

export interface WinLine {
  /** `math.paylines`의 인덱스. */
  line: number
  /** 심볼 지급이면 심볼 id, 그룹 지급이면 그룹 id. */
  symbol: SymbolId | GroupId
  /** 그룹 배당으로 지급된 경우에만 채워진다. 클라이언트가 "Any BAR"로 표기할 때 쓴다. */
  group?: GroupId
  count: number
  /** ways 지급일 때 경로 수. 라인 지급이면 없다. */
  ways?: number
  /** ways 지급 방향. `bothWays` 게임에서 어느 쪽으로 읽었는지. `center`는 가운데 릴부터 양쪽(`ways.from: 'center'`). */
  direction?: 'ltr' | 'rtl' | 'center'
  /** 라인 게임은 betPerLine 배수, ways 게임은 웨이당 베팅액 배수, 클러스터는 총 베팅액 배수. */
  multiplier: number
  /** 실제 지급 코인 (정수). 연쇄 게임은 사다리 배수까지 곱한 값이다. */
  win: number
  positions: GridPosition[]
  /** 지급 종류. 없으면 `line === -1`이면 ways, 아니면 line이다 (기존 팩은 싣지 않는다). `anywhere`는 위치 무관(판 전체 개수). */
  payKind?: 'line' | 'ways' | 'cluster' | 'anywhere' | 'hand'
  /** 연쇄 단계 인덱스 (0부터). 연쇄 게임만. */
  cascade?: number
  /** 이 승리에 곱해진 사다리 배수. 연쇄 게임만. */
  ladder?: number
  /** 자라는 정원(growBoard) 팩만. 이 클러스터에 곱해진 씨앗 배율(씨앗 값의 합). 씨앗이 없으면 키가 없다. */
  seed?: number
  /** 카드 판(cardDeal) 팩만. 이 당첨 줄 번호 0..11(가로 0~4 · 세로 5~9 · 대각 ↘ 10 · ↙ 11). `payKind: 'hand'`와 함께 온다. */
  cardLine?: number
}

/** 주문 카드 종류. popSymbol은 스핀 사이 누적, 나머지 둘은 한 스핀 안에서 판정한다. */
export type OrderKind = 'popSymbol' | 'clusterSize' | 'chainLength'

/**
 * 주문 카드 라운드에 깔린 카드 1장. 값은 `math.orderRound.pool`의 항목에서 온다.
 *
 * `progress`는 0..target으로 묶인다. popSymbol은 터진 개수의 누적,
 * clusterSize/chainLength는 라운드 중 가장 좋았던 한 스핀의 값이다.
 */
export interface OrderCard {
  id: string
  kind: OrderKind
  /** popSymbol 전용. 와일드와 스캐터는 올 수 없다. */
  symbol?: SymbolId
  target: number
  progress: number
  /** 상품. **총 베팅액 배수**다 (코인 아님). */
  prize: number
}

/** 주문 카드 라운드의 스핀 간 상태. */
export interface OrderRoundCarry {
  /** 왼쪽 칸부터. 더 뽑을 카드가 없으면 칸이 비어 짧아진다. */
  cards: OrderCard[]
  /** 라운드에서 지금까지 뽑은 카드 수 (진입 때 slots장 포함). */
  drawn: number
  /** 상품을 인정받은 완료 장수. `maxOrders`를 넘지 않는다. */
  completed: number
  /** 지금까지 지급한 상품 합계 코인. */
  prizeTotal: number
}

/** 스핀 사이에 이월되는 피처 상태. 게임마다 필드를 더한다. 없으면 이월할 것이 없다. */
export interface RoundCarry {
  orders?: OrderRoundCarry
  forge?: ForgeCarry
  /** 자라는 정원 프리스핀만. 판 크기·성장 막대·씨앗을 스핀 사이에 이어 간다. */
  garden?: GardenCarry
  frost?: FrostCarry
  /** 구슬 폭포(핀 판)만. 켜진 황금 핀이 판 사이에 남는다. */
  marble?: MarbleCarry
  /** 카드 판 프리 딜만. 끝낸 딜 수(→ 다음 단계)와 라운드 누적. */
  deal?: DealCarry
  /** 배수 유지 프리스핀(turning-toy-box)만. 라운드 누적 회전 수·지급을 이어 간다. */
  turnBox?: TurnBoxCarry
}

/**
 * 화로 배율 줄의 프리스핀 라운드 상태(volcano-forge). 값은 전부 정수다.
 * `paid`는 진입 스핀을 포함한 라운드 누적 지급 코인이라 라운드 지급 상한을 건다.
 */
export interface ForgeCarry {
  /** 화로 합계(배율). 0이면 아직 불씨가 없다. */
  heat: number
  /** 켜진 화로 칸 수 (0..slots-1). */
  filled: number
  /** 라운드 누적 지급 코인 (진입 스핀 포함). */
  paid: number
  /** 라운드에서 «화로 가득» 두 배가 난 횟수. */
  fulls: number
  /** 프리스핀 한 판 최고 지급 코인 (진입 스핀 제외). */
  bestSpin: number
}

/** 불씨 1개. 연쇄 단계 `step`의 리필 칸 `position`에서 솟았다. `value`는 배율(정수). */
export interface EmberDrop {
  step: number
  /** [reel, row]. 그 단계 리필이 떨어진 뒤의 칸이다(릴 위쪽). */
  position: GridPosition
  value: number
}

/** 화로 가득 사건. `afterEmber`번째(0부터) 불씨가 들어온 직후에 났다. */
export interface ForgeFullEvent {
  afterEmber: number
  heatBefore: number
  heatAfter: number
}

/**
 * 화로 배율 줄 한 스핀의 결과. 기본 게임은 불씨가 있을 때만, 프리스핀은 항상 싣는다.
 * `boostedWin`은 연쇄 지급에 배율을 곱하고 상한까지 적용한 코인이고, `totalWin = boostedWin + 스캐터 지급`이다.
 */
export interface ForgeRailTrigger {
  type: 'forgeRail'
  /** 생긴 순서(단계 → 릴 0→5 → 리필 위→아래). */
  embers: EmberDrop[]
  heatBefore: number
  filledBefore: number
  heatAfter: number
  filledAfter: number
  fulls: ForgeFullEvent[]
  /** 이번 스핀 연쇄 지급에 곱한 배율. 1이면 미적용. */
  multiplier: number
  /** 연쇄 지급 합 (배율 전). */
  baseWin: number
  /** 배율·상한 적용 후 연쇄 지급 코인. */
  boostedWin: number
}

/**
 * 프리스핀 라운드 상태. 서버가 라운드를 이어 붙일 때 `spin`의 4번째 인자로 되돌려 준다.
 * shared의 `FreeSpinsState`와 1:1로 대응한다 (left / total / multiplier).
 * 시드와 시드 해시는 여기 넣지 않는다. 그것은 API의 라운드 레코드가 소유한다.
 */
export interface RoundState {
  /** 이 스핀을 **시작하기 전** 남은 프리스핀 횟수. */
  freeSpinsLeft: number
  /** 리트리거로 늘어난 것까지 포함한 누적 총 부여 횟수. */
  freeSpinsTotal: number
  /** 프리스핀 동안 승리에 곱해지는 배수. */
  multiplier: number
  /** 스핀 간 이월 상태. 쓰는 피처가 없는 팩은 키 자체가 없다. */
  carry?: RoundCarry
}

/** 프리스핀 진입 또는 리트리거. */
export interface FreeSpinsTrigger {
  type: 'freeSpins'
  /** 이번에 새로 부여된 횟수. */
  spins: number
  multiplier: number
  /** 이미 프리스핀 중이었다면 true (리트리거). */
  retrigger: boolean
}

/** 스캐터 배당. 라인과 무관하게 화면 어디에 있든 센다. */
export interface ScatterWinTrigger {
  type: 'scatterWin'
  symbol: SymbolId
  count: number
  /** 프리스핀 배수를 **곱하기 전** 코인. `SpinResult.totalWin`이 배수를 적용한다. */
  win: number
  positions: GridPosition[]
}

/**
 * 리트리거가 라운드 상한에 걸려 잘렸다는 기록.
 * 엔진은 예외를 던지지 않고 잘라내되, 무슨 일이 있었는지는 반드시 남긴다.
 */
export interface FreeSpinsCappedTrigger {
  type: 'freeSpinsCapped'
  /** 규칙대로면 부여됐어야 할 횟수. */
  requested: number
  /** 상한에 걸려 실제로 부여된 횟수. 0일 수 있다. */
  granted: number
  /** 라운드당 프리스핀 상한 (`MAX_FREE_SPINS_PER_ROUND`). */
  cap: number
}

/** 주문 카드 라운드 진입. 처음 깔리는 카드를 왼쪽 칸부터 싣는다. */
export interface OrderRoundTrigger {
  type: 'orderRound'
  cards: OrderCard[]
}

/** 주문 카드 1장 완료. 카드마다 하나씩 남는다. */
export interface OrderCompleteTrigger {
  type: 'orderComplete'
  id: string
  /** 실제 지급한 상품 **코인** (캡에 깎였으면 깎인 값). */
  prize: number
}

/** 라운드 지급 상한(`round.maxWinCap`)에 걸려 지급이 잘렸다는 기록. 값은 전부 코인이다. */
export interface WinCappedTrigger {
  type: 'winCapped'
  /** 규칙대로면 지급됐어야 할 코인. */
  requested: number
  /** 실제로 지급한 코인. */
  granted: number
  /** 라운드 상한 코인 (`maxWinCap x totalBet`). */
  cap: number
}

/** 보물 코인 단계. 최고 보물(`top`)은 코인으로 나오지 않고 판을 다 채울 때만 지급한다. */
export type TreasureTier = 'small' | 'medium' | 'large'

/**
 * 판 위 코인 1개. 금액은 서버(엔진)가 뜰 때 정한다.
 * `value`는 **총 베팅액 배수**, `amount`는 `round(value x totalBet)` 코인이다.
 */
export interface CoinCell {
  /** [reel, row] */
  pos: GridPosition
  /** `bet`은 숫자 코인(촉수 감기 대상), `treasure`는 보물 코인(금액 고정). */
  kind: 'bet' | 'treasure'
  /** 총 베팅액 배수. 촉수 감기가 반영된 뒤의 값이다(그 시점 기준). */
  value: number
  /** `kind === 'treasure'`일 때만. */
  tier?: TreasureTier
  amount: number
}

/** 촉수 감기 1회. 세로줄(릴) 하나의 코인 금액을 행 0→2 순서로 감기 전·후로 싣는다(코인). */
export interface ColumnWrap {
  reel: number
  before: number[]
  after: number[]
}

/** 코인 리스핀 1회. */
export interface RespinStep {
  /** 0부터. */
  index: number
  /** 이 리스핀이 멈춘 판 `grid[row][reel]`. 고정된 칸은 코인 심볼이다. */
  grid: SymbolId[][]
  /** 이번에 새로 붙은 코인. 금액은 **이 리스핀의 촉수 감기 전** 값이다. 릴 → 행 순서. */
  newCoins: CoinCell[]
  /** 이번 리스핀 뒤에 감긴 줄. 왼쪽 줄부터. */
  wraps: ColumnWrap[]
  /** 이 리스핀 뒤 남은 리스핀 횟수. */
  left: number
}

/** 코인 리스핀 라운드 전체 결과. 트리거 스핀 하나가 전부 싣는다. */
export interface RespinOutcome {
  /** 진입 판 코인(진입 감기 반영 **전**). 릴 → 행 순서. */
  entry: CoinCell[]
  /** 진입 판에서 이미 다 찬 줄의 감기. 왼쪽 줄부터. */
  entryWraps: ColumnWrap[]
  steps: RespinStep[]
  /** 끝난 판의 코인 전부(감기 반영 후). 릴 → 행 순서. */
  final: CoinCell[]
  /** 판 전체가 코인으로 찼는가. 그러면 최고 보물을 더 준다. */
  full: boolean
  /** 숫자 + 보물 코인 지급 코인(캡 적용 후). */
  coinWin: number
  /** 최고 보물 지급 코인(캡 적용 후). 판을 다 채웠을 때만 0보다 크다. */
  topWin: number
  /** 리스핀 지급 합계 코인 = `coinWin + topWin`. */
  win: number
  /** 지급 상한에 걸려 잘렸는가. */
  capped: boolean
  /** 하드캡(`coinRespin.hardCap`)에 닿아 멈췄는가. 구조상 0이어야 한다. */
  hitHardCap: boolean
}

/** 기본 판에 코인이 1개 이상 떴다. 금액 얼굴을 그리는 데 쓴다. 릴 → 행 순서. */
export interface CoinBoardTrigger {
  type: 'coinBoard'
  cells: CoinCell[]
}

/** 코인 리스핀 진입. 라운드 전체를 싣는다. */
export interface CoinRespinTrigger extends RespinOutcome {
  type: 'coinRespin'
}

/** 말판 칸 종류. */
export type BoardTileKind = 'start' | 'coin' | 'mult' | 'forward' | 'again' | 'trap' | 'goal'

/**
 * 말판이 끝난 이유. 결승 도착 / 함정 `trapLimit`번 / 기회 소진.
 * 던지기 하드캡(`maxThrows`)은 불변식 `던진 수 + 기회 <= maxThrows`로 보장되므로 따로 사유가 아니다.
 */
export type BoardEnd = 'goal' | 'traps' | 'throws'

/** 말판 던지기 1회. 값은 전부 이 던지기를 처리한 **뒤**의 상태다. */
export interface BoardThrow {
  /** 1~5 = 도·개·걸·윷·모. */
  steps: number
  /** 윷·모의 «한 번 더»가 실제로 인정됐는지 (상한에 걸리면 false). */
  extraThrow: boolean
  /** 지나간 노드 id. 출발 칸 제외, 도착 칸 포함. */
  path: string[]
  /** 앞으로 칸이 더 옮긴 노드 id. 앞으로 칸에 멈췄을 때만. */
  forward?: string[]
  /** 최종으로 멈춘 칸. */
  at: string
  /** 다음 던지기에서 탈 길 id. 갈림길에 멈췄으면 바뀐 값이다. */
  route: string
  tile: BoardTileKind
  /** 칸의 값(코인·배수·앞으로·결승). 값이 없는 칸은 키가 없다. */
  value?: number
  /** 바구니 (총 베팅액 배수). */
  pot: number
  multiplier: number
  /** 꺼진 등불 수. */
  traps: number
  throwsLeft: number
}

/** 말판 보너스 전체. 트리거 스핀 하나에서 서버가 끝까지 정한다. */
export interface BoardBonusTrigger {
  type: 'boardBonus'
  throws: BoardThrow[]
  end: BoardEnd
  pot: number
  multiplier: number
  /** `max(minPayout, pot x multiplier)`. **총 베팅액 배수**다. */
  payout: number
  /** 실제 지급 코인 (캡 적용 후). `SpinResult.totalWin`에 이미 들어 있다. */
  win: number
}

/** 무대 룰렛 칸 종류. `coin` 상 · `stepUp` 한 단계 위로 · `encore` 앙코르(상 + 한 번 더) · `grand` 대상. */
export type RouletteSegmentKind = 'coin' | 'stepUp' | 'encore' | 'grand'

/** 무대 룰렛 회전 1번의 결과. 서버 RNG가 정한 칸을 그대로 싣는다. */
export interface RouletteStep {
  /** 돌린 고리 (0 바깥부터). */
  ring: number
  /** 선 칸 인덱스 (포인터 12시 = 0번, 시계 방향). */
  segment: number
  kind: RouletteSegmentKind
  /** 응원봉 불이 켜진 코인 칸이었나. 코인 칸만 true가 될 수 있다. */
  lit: boolean
  /** 이 회전 지급 코인 (캡 적용 후). */
  win: number
  /** 앙코르가 돌리기를 늘렸나 (`maxEncores` 전이면 true). 앙코르 칸이 아니면 false. */
  encoreCounted: boolean
  /** 이 회전 뒤 남은 돌리기(곡) 수. */
  songsLeft: number
}

/** 무대 룰렛 진입과 그 전체 결과. 트리거 스핀 응답 하나에서 끝까지 정산한다. */
export interface StageRouletteTrigger {
  type: 'stageRoulette'
  /** 화면의 초대권(스캐터) 수. */
  bonusCount: number
  /** 초대권 칸 [reel, row]. */
  positions: GridPosition[]
  /** 화면의 응원봉 수 (상한 전 원래 개수). */
  cheer: number
  /** 응원봉 칸 [reel, row]. 불빛 토큰 출발점. */
  cheerPositions: GridPosition[]
  /** 고리별 불 켜진 칸 인덱스 (`litOrder` 앞에서부터). */
  lit: number[][]
  /** 시작 고리. 초대권이 `startInnerAt`장 이상이면 1. */
  startRing: number
  steps: RouletteStep[]
  /** 룰렛 지급 합계 코인 (캡 적용 후). */
  total: number
  endedBy: 'songs' | 'capped'
}

export type FeatureTrigger =
  | FreeSpinsTrigger
  | ScatterWinTrigger
  | FreeSpinsCappedTrigger
  | OrderRoundTrigger
  | OrderCompleteTrigger
  | WinCappedTrigger
  | CoinBoardTrigger
  | CoinRespinTrigger
  | BoardBonusTrigger
  | StageRouletteTrigger
  | ForgeRailTrigger
  | GardenTrigger
  | GardenTopUpTrigger
  | FrostChainTrigger
  | MarbleDropTrigger
  | CardDealTrigger

/** 뮤테이션이 바꾼 칸 하나. */
export interface MutationCellChange {
  position: GridPosition
  from: SymbolId
  to: SymbolId
}

/** 뮤테이션 1단계가 실제로 무엇을 바꿨는지. 렌더러가 이걸 보고 연출한다. */
export interface MutationEvent {
  type: 'mystery' | 'expandWild' | 'upgrade' | 'randomWild'
  /** mystery면 공개된 심볼, upgrade면 승급 결과, 와일드 계열이면 와일드 id. */
  symbol?: SymbolId
  /** expandWild가 덮은 릴 인덱스. */
  reels?: number[]
  cells: MutationCellChange[]
}

export interface SpinResult {
  /** 릴별 정지 위치 (스트립 인덱스). */
  stops: number[]
  /** 뮤테이션을 적용하기 **전**, 릴이 그대로 멈춘 그리드. 리빌·확장 연출의 시작 프레임이다. */
  gridBefore: SymbolId[][]
  /** 평가에 실제로 쓰인 그리드. 뮤테이션이 없으면 `gridBefore`와 같다. */
  grid: SymbolId[][]
  /** 적용된 뮤테이션. 선언 순서대로, 실제로 무언가 바꾼 것만 담긴다. */
  mutations: MutationEvent[]
  /** 각 항목의 `win`은 프리스핀 배수를 곱하기 전 값이다. */
  wins: WinLine[]
  /** 페이라인 승리 합계. 배수 적용 전. */
  lineWin: number
  /** 스캐터 승리. 배수 적용 전. */
  scatterWin: number
  /** 실제 지급 코인. `(lineWin + scatterWin) x multiplier`. */
  totalWin: number
  features: FeatureTrigger[]
  /** 프리스핀이 남아 있을 때만 채워진다. 0이 되면 undefined. */
  nextState?: RoundState
  /** 연쇄 단계. 연쇄 팩만 싣는다. `grid`(첫 평가 그리드)에서 시작해 접는다. */
  cascades?: CascadeStep[]
  /** 연쇄가 끝난 판. `foldCascades(grid, cascades)`와 같다. 연쇄 팩만. */
  finalGrid?: SymbolId[][]
  /** 주문 카드 상품 합계 코인. `totalWin`에 이미 들어 있다. 주문 라운드 스핀만. */
  orderWin?: number
  /** 코인 리스핀 지급 합계 코인. `totalWin`에 이미 들어 있다. 리스핀 진입 스핀만. */
  respinWin?: number
  /** 말판 보너스 지급 코인 (캡 적용 후). `totalWin`에 이미 들어 있다. 말판 트리거 스핀만. */
  boardWin?: number
  /** 무대 룰렛 지급 합계 코인 (캡 적용 후). `totalWin`에 이미 들어 있다. 룰렛 트리거 스핀만. */
  rouletteWin?: number
  /** 얼음 보너스 지급 코인 (캡·오로라 반영). `totalWin`에 이미 들어 있다. 얼림이 일어난 프리스핀만. */
  frostWin?: number
}

/**
 * 연쇄 1단계. 이 단계 시작 그리드에서 승리를 평가하고, 이긴 칸을 지운 뒤 중력으로 채운다.
 *
 * `refill[reel]`은 그 릴 위에서 새로 떨어지는 심볼을 **위에서 아래 순서로** 담는다.
 * 길이는 그 릴에서 지워진 칸 수와 같다. 다음 그리드의 그 릴은 `[...refill[reel], ...남은 칸(위→아래)]`이다.
 */
export interface CascadeStep {
  /** 0부터. */
  index: number
  /** 이 단계의 승리. `win`은 사다리 배수 적용 후 값이다. */
  wins: WinLine[]
  /** 지워진 칸 [reel, row]. 중복 없이 reel, row 오름차순. */
  removed: GridPosition[]
  refill: SymbolId[][]
  /** 이 단계의 사다리 배수. */
  multiplier: number
  /** 이 단계 지급 코인 합계 (캡 적용 후). */
  stepWin: number
  /**
   * 빠짐 뒤·채움 전에 판을 돌린 방향(`cascade.turn` 팩만). 있으면 `removed`는 돌리기 전 좌표,
   * `refill`은 돌린 뒤 화면 열 기준(위→아래)이다. 없으면 기존 연쇄와 같다.
   */
  turn?: CascadeTurn
  /** 이 단계 채움이 끝난 뒤 와일드로 바뀐 칸(한 바퀴 보상). 채움이 끝난 판 기준 좌표. */
  wildDrop?: WildDrop
}

/** 연쇄 회전 방향. `cw` = 시계 방향(맨 아래 줄 → 왼쪽 열). */
export type CascadeTurn = 'cw' | 'ccw'

/** 연쇄 단계 끝에 와일드로 바뀐 칸. */
export interface WildDrop {
  symbol: SymbolId
  /** [reel, row]. 고른 순서대로. */
  cells: GridPosition[]
}

/** 배수 유지 프리스핀(turning-toy-box)의 스핀 간 상태. 값은 전부 정수다. */
export interface TurnBoxCarry {
  /** 라운드 누적 회전 수. 다음 당첨 배수 = `ladder[min(turns, 길이−1)]`. */
  turns: number
  /** 진입 판 포함 라운드 누적 지급 코인(라운드 상한용). */
  paid: number
  /** 라운드에서 한 바퀴(열쇠 투하)가 난 횟수. */
  laps: number
  /** 라운드 프리스핀 한 판 최고 지급 코인(진입 판 제외). */
  bestSpin: number
}

/** 스핀 하나의 연쇄 전체 결과. 주문 집계(`tallyOrders`)의 유일한 입력이다. */
export interface CascadeOutcome {
  steps: CascadeStep[]
  finalGrid: SymbolId[][]
  /** 연쇄 지급 합계 코인. */
  win: number
  /** 지워진 칸 중 와일드가 아닌 심볼별 개수. */
  removedBySymbol: Record<SymbolId, number>
  /** 이번 스핀에서 지급된 가장 큰 그룹 크기 (와일드 포함). 승리가 없으면 0. */
  maxClusterSize: number
  /** 지급 상한에 걸려 잘렸는지. */
  capped: boolean
  /** `maxCascades`에 닿아 멈췄는지. */
  hitMaxCascades: boolean
}

export interface EvaluateResult {
  wins: WinLine[]
  totalWin: number
}

/** 화면 전체에서 센 스캐터. */
export interface ScatterResult {
  count: number
  positions: GridPosition[]
  /** 총 베팅액 배수. */
  multiplier: number
  /** 프리스핀 배수를 곱하기 전 코인. */
  win: number
}

/** 결정론 시드 RNG와 crypto RNG가 공유하는 최소 인터페이스. */
export interface Rng {
  /** 0 이상 maxExclusive 미만의 정수를 균등하게 반환한다. */
  nextInt(maxExclusive: number): number
}

/** 얼림 다시 돌리기 1단계. */
export interface FrostStep {
  /** 이번 단계에 다시 뽑힌 칸의 새 심볼. 칸 순서 = 이 단계 시작 때 얼지 않은 칸을 릴 0→끝, 행 0→h−1로. */
  cells: SymbolId[]
  /** 이번 단계에 새로 언 칸 [reel, row]. 같은 순서. 비면 이 단계가 마지막이다. */
  frozen: GridPosition[]
}

/** 얼음 보너스 등급. */
export type FrostTier = 'high' | 'mid' | 'low'

/** 프리스핀 한 판의 얼림 전체 결과. 서버(엔진)가 끝까지 정한다. */
export interface FrostOutcome {
  /** 얼린 그림(심볼 id). 와일드만으로 된 길이 가장 컸으면 와일드 챔피언. */
  target: SymbolId
  tier: FrostTier
  /** 착지 판에서 처음 언 칸(target + 와일드 전부). 릴 → 행 순서. */
  startFrozen: GridPosition[]
  steps: FrostStep[]
  /** 얼림이 끝난 판 `grid[row][reel]`. `foldFrost(grid, outcome)`과 같다. */
  finalGrid: SymbolId[][]
  /** 얼린 칸 수(와일드 포함). */
  count: number
  /** 보너스표 값(총 베팅액 배수, 오로라 곱하기 전). 첫 눈금 미만이면 0. */
  bonusMultiple: number
  /** 이 판 시작 때 오로라 단계(0..). */
  auroraBefore: number
  /** 이 판 보너스에 쓴 오로라 단계. `count ≥ aurora.threshold`면 한 단계 위(최대 단계에서 멈춤). */
  auroraAfter: number
  /** 이 판 보너스에 곱한 오로라 배수 = `aurora.ladder[auroraAfter]`. */
  auroraMultiplier: number
  /** 실제 지급 코인(라운드 상한 반영). */
  bonus: number
  /** 하드캡(`frostRespin.hardCap`)에 닿아 멈췄는가. 구조상 false여야 한다. */
  hitHardCap: boolean
}

/** 얼림 결과를 싣는 피처. 프리스핀 판에서 당첨이 있을 때만 하나 붙는다. 오로라 상승은 `auroraAfter > auroraBefore`. */
export interface FrostChainTrigger extends FrostOutcome {
  type: 'frostChain'
}

/** 얼려 두기 프리스핀 라운드의 스핀 간 상태. 얼음은 판 사이에 안 남고 오로라 단계만 남는다. */
export interface FrostCarry {
  /** 오로라 단계 0..(ladder 길이 − 1). */
  level: number
  /** 이 라운드 프리스핀에서 지금까지 지급한 코인(진입 판 제외). 라운드 지급 상한이 이 값을 본다. */
  paid: number
  /** 이 라운드에서 한 판에 가장 많이 얼린 칸 수. */
  bestCount: number
  /** 이 라운드 얼음 보너스 지급 합계 코인. */
  bonusTotal: number
}

/** 핀 판 구슬 1개의 결과. 경로 → 칸·닿은 핀 계산은 `pegPath.ts` 하나뿐이다. */
export interface MarbleRun {
  /** 스캐터(별 구슬)인가. 지급은 일반 구슬과 같다. */
  star: boolean
  /** 10비트(rows비트) 경로. 비트 r = 줄 r 방향(1 = 오른쪽). */
  path: number
  /** 최종 칸 = popcount(path). */
  bin: number
  /** 닿은 켜진 황금 핀의 줄 번호(오름차순). 길이 = 배수 단계 수(상한 전). */
  goldRows: number[]
  /** 상한 적용 뒤 구슬 배수(1·2·4·…). */
  multiplier: number
  /** 이 구슬 지급 코인(라운드 상한 반영). */
  win: number
}

/** 핀 판 한 판(유료 판 또는 구슬 폭포 한 판)의 결과. 서버(엔진)가 판 시작 전에 전부 정한다. */
export interface MarbleDropOutcome {
  /** 판 시작 때 이미 켜져 있던 핀(폭포 이월분, 번호 오름차순). 유료 판은 []. */
  litBefore: number[]
  /** 이번 판에 새로 켠 핀(추첨 순서 그대로). */
  litNew: number[]
  marbles: MarbleRun[]
  /** 이번 판 스캐터 수. */
  stars: number
  /** 상한 반영 뒤 이 판 지급 코인 = 구슬 `win` 합. */
  win: number
  /** 구슬 폭포 판인가. */
  falls: boolean
}

/** 매 판(유료·폭포)이 하나 싣는 핀 판 기록. */
export interface MarbleDropTrigger extends MarbleDropOutcome {
  type: 'marbleDrop'
}

/** 구슬 폭포 라운드의 판 사이 상태. */
export interface MarbleCarry {
  /** 켜져 있는 황금 핀(번호 오름차순). */
  lit: number[]
  /** 이 라운드 폭포 판에서 지금까지 지급한 코인(진입 판 제외). 라운드 상한이 이 값을 본다. */
  paid: number
  /** 이 라운드 폭포 판에서 구슬 하나가 받은 가장 큰 지급 코인. */
  bestMarble: number
}

/** 포커 족보(카드 판). 좋은 것부터 five → high. `twoPair`·`pair`·`high`는 «상 없음»(지급 0). */
export type HandRank =
  | 'five'
  | 'royal'
  | 'straightFlush'
  | 'quads'
  | 'fullHouse'
  | 'flush'
  | 'straight'
  | 'trips'
  | 'twoPair'
  | 'pair'
  | 'high'

/**
 * 카드 판(poker-tea-house) 딜 한 번의 결과. 이 팩의 모든 딜(유료·프리 딜)에 하나씩 실린다.
 * 카드는 응답 `grid`(행 우선 칸 0..24)에 있고, 여기는 판정 결과와 단계 정보다.
 */
export interface CardDealTrigger {
  type: 'cardDeal'
  /** 0 = 기본 덱(유료 딜), 1..6 = 프리 딜 단계. */
  stage: number
  /** 이 딜 덱의 최저 숫자(2..8). A 낮은 스트레이트 기준. */
  lowRank: number
  /** 이 딜 덱 장수(53, 49, …, 29). */
  deckSize: number
  /** 딜 배수(유료 딜 1). 줄 지급 = 배당 × 이 값 × 총 베팅. */
  multiplier: number
  /** 프리 딜 번호(0부터, 리트리거 딜 포함). 유료 딜은 null. */
  dealIndex: number | null
  /** 금테(스캐터) 칸 [reel, row]. 칸 번호 순. */
  gold: GridPosition[]
  /** 12줄 족보(줄 번호 순, 상 없음 포함). */
  hands: HandRank[]
  /** 줄마다 조커가 대신한 카드 id. 조커가 없는 줄은 null. */
  jokerAs: (SymbolId | null)[]
  /** 이번 딜 줄 지급 합(상한 반영 코인). `totalWin`과 같다. */
  dealWin: number
}

/** 프리 딜 라운드의 딜 사이 상태. 판은 딜 사이에 안 남는다. */
export interface DealCarry {
  /** 지금까지 끝낸 프리 딜 수. 다음 딜 단계 = min(dealt, 단계 수 − 1) + 1. */
  dealt: number
  /** 프리 딜에서 지금까지 지급한 코인(진입 딜 제외). 라운드 지급 상한이 이 값을 본다. */
  paid: number
  /** 프리 딜 한 번의 최고 지급 코인. */
  bestDeal: number
  /** `bestDeal`이 나온 프리 딜 번호(0부터). 아직 지급이 없으면 null. */
  bestDealIndex: number | null
  /** 프리 딜에서 나온 가장 좋은 상 족보(지급 있는 족보만). 없으면 null. */
  bestHand: HandRank | null
  /** 프리 딜에서 상이 난 줄 수 합계. */
  paidLines: number
}

import type { CascadeStep, GambleConfig, RoundState, SpinResult, WinLine } from '@tgslot/slot-engine'
import type {
  FeatureTrigger,
  FreeSpinsState,
  GambleSide,
  GambleState,
  GambleStep,
  GameState,
  Level,
  Locale,
  MutationEvent,
} from '@tgslot/shared'
import type { TelegramUser } from '../auth/initData.js'
import type { BonusClaims, BonusGrant, BonusKind } from '../economy/bonus.js'
import type { MissionProgress } from '../economy/missions.js'
import type { DealSummary } from '../economy/freeSpins.js'

export interface AppUser {
  id: string
  telegramId: number
  firstName: string
  username?: string
  locale: Locale
  /** xp에서 파생된 저장 값. 응답에는 `xp`로 다시 계산한 값을 쓴다. */
  level: number
  /** 누적 베팅액 */
  xp: number
}

export interface AppWallet {
  coins: number
  gems: number
}

export interface UpsertResult {
  user: AppUser
  wallet: AppWallet
  /** 이번 호출에서 새로 생성됐는지 (신규 유저면 signup_bonus가 지급됨) */
  created: boolean
}

export interface UserRepo {
  /**
   * 로그인 upsert. `locale`은 **신규 생성일 때만** 그대로 반영되고,
   * 기존 유저가 `PATCH /me`로 언어를 직접 고른 뒤라면 무시된다.
   */
  upsertFromTelegram(tgUser: TelegramUser, locale: Locale): Promise<UpsertResult>
  getById(userId: string): Promise<AppUser | null>
  /** 유저가 직접 고른 언어로 바꾸고, 이후 로그인이 덮어쓰지 못하게 표시한다. */
  updateLocale(userId: string, locale: Locale): Promise<AppUser | null>
}

export interface WalletRepo {
  getWallet(userId: string): Promise<AppWallet | null>
}

/** 잔액이 베팅액보다 적을 때. 라우트가 402로 번역한다. */
export class InsufficientFundsError extends Error {
  constructor(
    readonly required: number,
    readonly available: number
  ) {
    super(`Insufficient funds: need ${required}, have ${available}`)
    this.name = 'InsufficientFundsError'
  }
}

/** 프리스핀 세션 종료 요약. 주문 카드 라운드만 뒤의 두 필드가 있다. */
export interface FreeSpinsSummaryRecord {
  total: number
  spins: number
  ordersCompleted?: number
  orderPrizeTotal?: number
  /** 화로 배율 줄 라운드만. 끝났을 때의 화로 합계 · 가득 횟수 · 프리스핀 한 판 최고 지급 */
  forgeHeat?: number
  forgeFulls?: number
  bestSpin?: number
  /** 자라는 정원 프리스핀만. 결과 팝업 행 */
  garden?: { maxSize: number; bestSeed: number; bestSpinWin: number; topUp: number }
  /** 얼려 두기 프리스핀만. */
  frost?: { bestCount: number; auroraLevel: number; bonusTotal: number }
  /** 구슬 폭포만. */
  marble?: { litCount: number; bestMarble: number; drops: number }
  /** 카드 판 프리 딜만. 최고 딜 코인 · 그 딜 번호 · 가장 좋은 상 족보 · 상 난 줄 수 */
  deal?: DealSummary
  /** 돌아가는 장난감 상자 프리스핀만. 누적 회전 수 · 도달 배수 · 한 바퀴(열쇠) 수 · 프리스핀 한 판 최고 지급 */
  turnBox?: { turns: number; multiplier: number; laps: number; bestSpin: number }
}

/** 저장된 스핀 1회. `grid`는 math.json + stops로 재구성하므로 저장하지 않는다. */
export interface RoundRecord {
  id: string
  userId: string
  gameId: string
  bet: number
  win: number
  stops: number[]
  /** 뮤테이션 적용 전 격자. 뮤테이션이 없으면 평가 격자와 같다 */
  gridBefore: string[][] | null
  /** 이 스핀에 적용된 뮤테이션 */
  mutations: MutationEvent[]
  /** 연쇄 단계. 연쇄 팩만 있고 나머지(기존 6팩·옛 라운드)는 null. 멱등 재전송이 재실행 없이 응답을 조립한다 */
  cascades: CascadeStep[] | null
  /**
   * 스핀 **직전** 라운드 상태(프리스핀 남은 횟수·배수·이월 carry). 유료 스핀이거나 이 필드가 없던
   * 옛 라운드면 null. 시드 공개로 라운드를 재현할 때 엔진에 그대로 넘기는 입력이다.
   */
  stateBefore: RoundState | null
  wins: WinLine[]
  seed: string
  seedHash: string
  nonce: number
  idempotencyKey: string
  /** 이 라운드가 터뜨린 잭팟 지급액. 멱등 재전송이 같은 응답을 만들 수 있도록 함께 저장한다. */
  jackpotWin?: number
  /** 이 라운드가 만든 레벨업. 같은 이유로 함께 저장한다. */
  levelUp?: { from: number; to: number; bonus: number }
  /** 프리스핀으로 돈 라운드인지. true면 `bet`은 계산 기준일 뿐 차감되지 않았다. */
  isFreeSpin: boolean
  /** 이 스핀이 발동한 피처 */
  features: FeatureTrigger[]
  /** 이 스핀에 적용된 승수. 기본 게임은 1 */
  multiplier: number
  /** 스핀 직후의 프리스핀 상태. 세션이 끝났으면 null */
  freeSpinsAfter: FreeSpinsState | null
  /** 이 스핀으로 세션이 끝났을 때의 요약 */
  freeSpinsSummary?: FreeSpinsSummaryRecord
  /** 피처 구매 판이면 차감한 비용. 이때 `bet`은 진입 판(과 이어지는 프리스핀)의 계산 기준 베팅이다 */
  featureBuyCost?: number
  /** 이 라운드에서 진행한 더블업 단계 기록 (provably fair 공개용) */
  gambleSteps: GambleStepRecord[]
  createdAt: Date
}

/**
 * 결과 계산 콜백이 받는 것. nonce는 지갑을 잠근 뒤에야 정해지고,
 * 프리스핀 여부와 실제 적용 베팅액은 레포가 상태 행을 읽어야 알 수 있다.
 */
export interface SpinComputeContext {
  nonce: number
  /** 이 스핀에 실제로 적용되는 베팅액. 프리스핀이면 진입 시점에 고정된 값이다. */
  totalBet: number
  /** 이 스핀 **직전**의 프리스핀 상태. 엔진에 넘길 라운드 상태를 만드는 재료다. */
  freeSpins: FreeSpinsState | null
  /** 이 스핀이 프리스핀인지 (= 차감 없이 도는지) */
  isFreeSpin: boolean
}

/** 라운드 nonce가 정해진 뒤에야 시드를 만들 수 있으므로 결과 계산을 콜백으로 받는다. */
export interface SpinComputation {
  result: SpinResult
  seed: string
  seedHash: string
  /**
   * 릴 추첨 **뒤** 같은 라운드 RNG에서 `nextInt(JACKPOT_ODDS_DENOMINATOR)`로 뽑은 잭팟 판정값.
   * 이 값이 **이번 스핀의 적립액**보다 작으면 당첨이다 (`economy/jackpot.ts`의 `isJackpotHit`).
   * 릴을 먼저 뽑는 순서를 지켜야 provably fair 재현이 성립한다.
   */
  jackpotRoll: number
  /** 응답과 저장에 쓸 피처 목록 (shared 스키마 모양으로 이미 변환된 것) */
  features: FeatureTrigger[]
  /** 회전 연쇄 팩(turning-toy-box)만: math.json 배수 사다리. 라운드 끝 요약의 «도달 배수»를 이 사다리로 정한다. */
  multiplierLadder?: readonly number[]
}

/**
 * `compute`가 베팅 규칙 위반을 알리는 방법. 라우트가 400으로 번역한다.
 * 락을 잡은 뒤 확정된 베팅액으로 검사해야 하므로 판정이 트랜잭션 **안**에서 일어난다.
 */
export class BetRuleError extends Error {
  constructor(
    readonly code: 'INVALID_BET' | 'BET_LOCKED',
    message: string
  ) {
    super(message)
    this.name = 'BetRuleError'
  }
}

/**
 * 피처 구매를 받을 수 없는 상태. 라우트가 `409 FEATURE_BUY_BLOCKED`로 번역한다.
 * 프리스핀이 이어지는 중이거나 더블업 판돈이 걸려 있으면 사지 못한다(락을 잡은 뒤 상태로 판정한다).
 */
export class FeatureBuyBlockedError extends Error {
  constructor(readonly reason: 'FREE_SPINS_ACTIVE' | 'GAMBLE_OPEN') {
    super(
      reason === 'FREE_SPINS_ACTIVE'
        ? 'Feature buy is not available while free spins are running'
        : 'Feature buy is not available while a gamble offer is open'
    )
    this.name = 'FeatureBuyBlockedError'
  }
}

/** 피처 구매 비용 코인. 스키마가 모든 베팅 단계에서 정수가 되게 강제하므로 반올림은 부동소수 오차만 지운다. */
export function featureBuyCost(price: number, totalBet: number): number {
  return Math.round(price * totalBet)
}

export interface ApplySpinInput {
  userId: string
  gameId: string
  totalBet: number
  idempotencyKey: string
  /**
   * 피처 구매 판이면 가격(총 베팅 배수). 비용 `price × totalBet`을 베팅 대신 한 번만 차감하고,
   * XP·미션·리더보드·잭팟 적립도 비용을 베팅액으로 본다. 프리스핀·더블업이 열려 있으면 `FeatureBuyBlockedError`.
   */
  featureBuy?: { price: number }
  /** 이 게임의 더블업 설정. 없으면 더블업을 열지 않는다 */
  gamble?: GambleConfig
  /** 지갑을 잠그고 잔액을 확인한 뒤, 트랜잭션 안에서 정확히 한 번 호출된다. */
  compute: (ctx: SpinComputeContext) => SpinComputation
}

export interface ApplySpinResult {
  round: RoundRecord
  /** 스핀 반영 후 지갑. 클라이언트는 이 값으로 잔액을 덮어쓴다. */
  wallet: AppWallet
  /** 같은 idempotencyKey의 기존 라운드를 그대로 돌려준 경우 true (지갑은 건드리지 않음). */
  replayed: boolean
  /** 이 스핀 반영 후 잭팟 풀 */
  jackpot: number
  /** 이 스핀이 잭팟을 터뜨렸을 때만. 지급액은 wallet에 이미 반영돼 있다. */
  jackpotWin?: number
  /** 스핀 반영 후 레벨 상태 (xp = 누적 베팅) */
  level: Level
  /** 이 스핀으로 레벨이 올랐을 때만. `bonus`는 wallet에 이미 반영돼 있다. */
  levelUp?: { from: number; to: number; bonus: number }
  /** 갱신된 오늘의 미션 진행도 */
  missions: MissionProgress[]
  /** 이 스핀이 프리스핀이었는지 */
  isFreeSpin: boolean
  /** 스핀 반영 후 프리스핀 상태. 세션이 끝났거나 없으면 null */
  freeSpins: FreeSpinsState | null
  /** 이 스핀으로 프리스핀 세션이 끝났을 때만 */
  freeSpinsSummary?: FreeSpinsSummaryRecord
  /** 이 당첨을 더블업에 걸 수 있을 때만 */
  gambleOffer?: { pendingWin: number; maxSteps: number; expiresAt: string }
}

// ---- 더블업 (Wave 1) ----

/** 더블업 한 단계의 기록. 상태와 라운드가 같은 모양을 공유한다. */
export type GambleStepRecord = GambleStep

export interface GambleDecisionContext {
  round: RoundRecord
  state: GambleState
}

export interface GambleDecision {
  side: GambleSide
  won: boolean
  seedInput: string
}

export interface ApplyGambleInput {
  userId: string
  gameId: string
  roundId: string
  pick: GambleSide
  /** 재전송 방어 키. 같은 키가 이미 처리됐으면 저장된 결과를 그대로 돌려준다 */
  idempotencyKey: string
  config: GambleConfig
  /** 트랜잭션 안에서 라운드 시드로 판정한다. 라우트가 RNG를 만들어 넣는다. */
  decide: (ctx: GambleDecisionContext) => GambleDecision
}

export interface GambleOutcome {
  outcome: 'win' | 'lose' | 'collected'
  side?: GambleSide
  pendingWin: number
  wallet: AppWallet
  stepsLeft: number
  seedInput: string
  /** 상한(단계/금액/만료)에 걸려 서버가 알아서 회수했는지 */
  autoCollected: boolean
  /** 같은 멱등키로 이미 처리한 단계를 그대로 돌려준 경우 true */
  replayed: boolean
  /** 세션이 아직 열려 있을 때의 만료 시각 (ISO 8601) */
  expiresAt?: string
}

export interface GambleRepo {
  /** 한 단계 도전. 자격이 없으면 `null` (라우트가 409로 번역한다). */
  applyGamble(input: ApplyGambleInput): Promise<GambleOutcome | null>
  /** 지금 판돈을 확정하고 세션을 닫는다. 자격이 없으면 `null`. */
  collectGamble(input: { userId: string; gameId: string; roundId: string }): Promise<GambleOutcome | null>
}

export interface GameStateRepo {
  /**
   * 게임별 진행 상태. 진행 중인 것이 없으면 빈 상태(`{ freeSpins: null }`)를 준다.
   * 만료된 프리스핀 세션은 없는 것으로 걸러서 돌려준다.
   */
  getGameState(userId: string, gameId: string): Promise<GameState>
}

// ---- 허브 기능 (Phase 3) ----

export interface BonusDecisionContext {
  lastClaim: BonusClaims[BonusKind]
  wallet: AppWallet
  now: Date
}

export interface ClaimBonusInput {
  userId: string
  kind: BonusKind
  /** 원장 사유. `LEDGER_REASONS`의 값. */
  reason: string
  /**
   * 트랜잭션 안에서 **최신** 수령 기록과 지갑으로 다시 판정한다.
   * 동시 요청 2건이 같은 보너스를 두 번 타지 못하게 하는 지점이므로,
   * 조회 시점 판정을 재사용하지 않고 반드시 여기서 다시 굴린다.
   */
  decide: (ctx: BonusDecisionContext) => BonusGrant | null
}

/** 수령 결과. 수령 불가면 레포가 `null`을 돌려주고 라우트가 409로 번역한다. */
export interface ClaimResult {
  amount: number
  wallet: AppWallet
  streakDay: number
}

export interface BonusRepo {
  getBonusClaims(userId: string): Promise<BonusClaims>
  claimBonus(input: ClaimBonusInput): Promise<ClaimResult | null>
}

export interface JackpotState {
  pool: number
  lastWin: { amount: number; at: Date; userId: string } | null
}

export interface JackpotRepo {
  getJackpot(): Promise<JackpotState>
}

export interface LeaderboardRow {
  rank: number
  userId: string
  firstName: string
  totalWin: number
  bestMultiplier: number
  spins: number
}

export interface LeaderboardSnapshot {
  entries: LeaderboardRow[]
  /** 이번 주 스핀이 없으면 null */
  me: LeaderboardRow | null
}

export interface ClaimLeaderboardRewardInput {
  userId: string
  /** 보상 대상 ISO 주차 키 (지난 주) */
  week: string
  amount: number
  /** 원장 사유. refId는 `<week>:<userId>`로 레포가 만든다. */
  reason: string
}

export interface LeaderboardRepo {
  getLeaderboard(week: string, limit: number, userId: string): Promise<LeaderboardSnapshot>
  /** 이 주 보상을 이미 받았는지. 원장 `(reason, refId)`로 판정한다. */
  getLeaderboardRewardClaimed(userId: string, week: string): Promise<boolean>
  /** 이미 받았으면 `null`. 원장 유니크가 이중 지급을 막는다. */
  claimLeaderboardReward(input: ClaimLeaderboardRewardInput): Promise<ClaimResult | null>
}

export interface ClaimMissionInput {
  userId: string
  /** UTC 일자 키 */
  day: string
  missionId: string
  target: number
  reward: number
  reason: string
}

export interface MissionRepo {
  getMissionProgress(userId: string, day: string): Promise<MissionProgress[]>
  /** 목표 미달이거나 이미 수령했으면 `null`. 판정은 트랜잭션 안에서 다시 한다. */
  claimMission(input: ClaimMissionInput): Promise<ClaimResult | null>
}

export interface RoundRepo {
  /**
   * 스핀 1회를 원자적으로 반영한다.
   * 지갑 row lock → 멱등키 확인 → 잔액 확인 → nonce 증가 → compute → 차감/적립 + 원장 + 라운드 저장.
   * 전부 한 트랜잭션이며, 실패하면 아무것도 남지 않는다.
   */
  applySpin(input: ApplySpinInput): Promise<ApplySpinResult>
  getRoundById(roundId: string): Promise<RoundRecord | null>
}

export interface Repos
  extends UserRepo,
    WalletRepo,
    RoundRepo,
    BonusRepo,
    JackpotRepo,
    LeaderboardRepo,
    MissionRepo,
    GameStateRepo,
    GambleRepo {}

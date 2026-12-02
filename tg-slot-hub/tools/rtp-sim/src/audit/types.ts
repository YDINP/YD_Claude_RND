/**
 * 검수(audit) 리포트의 자료 구조. CLI와 시뮬레이터 GUI가 같은 타입을 공유한다.
 * 이 폴더의 모든 모듈은 브라우저에서도 돌아야 하므로 node:* 를 쓰지 않는다.
 */
import type { GameMath, GridPosition, RtpBreakdown, SymbolId, WinLine } from '@tgslot/slot-engine'
import type { RouletteReport } from './rouletteStats.js'
import type { ForgeReport } from './forgeStats.js'
import type { GardenReport } from './gardenStats.js'
import type { FrostReport } from './frostStats.js'
import type { PegBoardReport } from './pegBoardStats.js'
import type { CardReport } from './cardStats.js'
import type { TurnBoxReport } from './turnBoxStats.js'

/** 심볼 또는 그룹 하나가 RTP에 기여하는 몫. */
export interface ContributionRow {
  /** 심볼 id 또는 그룹 id. */
  key: string
  /** 표시용 이름 (ko 우선). */
  label: string
  /** 전수 조사 전체에서 이 키가 지급한 코인 총합. */
  win: number
  /** 이 키가 만든 RTP (win / (조합 수 x 총 베팅액)). */
  rtp: number
  /** 전체 RTP 대비 비중 (0~1). */
  share: number
  /** 이 키로 지급된 승리 라인 개수. */
  hits: number
}

/** 페이라인 하나의 RTP 기여. */
export interface LineContributionRow {
  line: number
  /** 릴별 행 인덱스. 예: [1,1,1]. */
  pattern: number[]
  win: number
  rtp: number
  share: number
  hits: number
}

/** 매치 개수(2/3-of-a-kind)별 RTP 기여. */
export interface CountContributionRow {
  count: number
  win: number
  rtp: number
  share: number
  hits: number
}

/** ways 지급 1건이 몇 개의 경로로 지급됐는지의 분포. 라인 게임에는 없다. */
export interface WaysContributionRow {
  /** 이 지급이 커버한 경로 수 (`WinLine.ways`). */
  ways: number
  /** 방향별로 나눠 본다. bothWays가 아니면 전부 ltr이다. */
  direction: 'ltr' | 'rtl' | 'center'
  win: number
  rtp: number
  share: number
  hits: number
}

/** 뮤테이션 1종이 표본에서 얼마나 자주 발동했고 얼마를 만들었는지. */
export interface MutationStatRow {
  /** 엔진의 `MutationEvent.type`. mystery / expandWild / upgrade / randomWild. */
  type: string
  /** 이 뮤테이션이 실제로 무언가를 바꾼 스핀 수 (프리스핀 포함). */
  spins: number
  /** 관측 스핀 대비 발동 빈도. */
  frequency: number
  /** 바꾼 칸 수 합계. */
  cellsChanged: number
  /**
   * 이 뮤테이션이 발동한 스핀들이 지급한 코인의, 유료 스핀당 기대 배수.
   * 한 스핀에 여러 뮤테이션이 겹칠 수 있으므로 종류별 값의 합은 전체 RTP를 넘을 수 있다.
   */
  rtp: number
  /** 전체 RTP 대비. 위와 같은 이유로 합이 1을 넘을 수 있다. */
  share: number
}

/** 배수 분포 히스토그램의 한 칸. */
export interface HistogramRow {
  key: string
  label: string
  combos: number
  probability: number
  /** 이 구간이 RTP에 기여하는 몫. 전체 합 = rtp. */
  rtpShare: number
}

/**
 * 분포를 얻은 방법. 엔진의 `ExactRtpReport.method`와 같은 값이다.
 *
 * - `enumerate` — 모든 정지 조합을 계산. RTP가 정확값이다.
 * - `analytic` — 닫힌 식. RTP는 정확값이고 분포만 표본이다.
 * - `monte-carlo` — RTP까지 표본이다. 뮤테이션·캐스케이드처럼 릴 독립이 깨져
 *   닫힌 식이 없는 모델이 여기로 온다. 이때는 정밀도(`precision`)가 게이트의 일부다.
 */
export type DistributionMethod = 'enumerate' | 'analytic' | 'monte-carlo'

/**
 * 표본으로 낸 RTP의 정밀도. `monte-carlo` 방법일 때만 채워진다.
 * 감사 리포트는 이 넷(spins·seed·stdErr·ci95)을 반드시 기록해야 한다.
 */
export interface RtpPrecision {
  /** 유료 스핀 수. */
  spins: number
  seed: string
  /** 표준오차 = 라운드 배수의 표본표준편차 / sqrt(n). */
  stdErr: number
  /** 95% 신뢰구간 반폭 = 1.96 x stdErr. */
  ci95HalfWidth: number
  ci95Low: number
  ci95High: number
}

/** 프리스핀·스캐터 요약. 두 기능이 다 없는 게임은 null이다. */
export interface FeatureReport {
  scatterSymbol: string | null
  /** 유료 스핀 1회가 프리스핀을 열 확률. */
  triggerProbability: number
  /** 트리거 1회가 낳는 기대 프리스핀 수 (리트리거 포함). */
  spinsPerTrigger: number
  /** 프리스핀 동안 승리에 곱해지는 배수. */
  multiplier: number
  retrigger: boolean
  /** 프리스핀이 전체 RTP에서 차지하는 몫 (0~1). */
  freeSpinsShare: number
  /** 스캐터 배당이 전체 RTP에서 차지하는 몫 (0~1). */
  scatterShare: number
  /** 표본에서 관측된 트리거 비율. 표본을 돌리지 않았으면 null. */
  observedTriggerRate: number | null
  /** 프리스핀 상한에 걸린 스핀 수. 표본이 없으면 null. */
  cappedSpins: number | null
  /** 캡 때문에 날아간 프리스핀 총합. 표본이 없으면 null. */
  cappedSpinsLost: number | null
  /** 유료 스핀 1회당 실제로 돌아간 프리스핀 수. 표본이 없으면 null. */
  observedFreeSpinsPerPaidSpin: number | null
}

/**
 * RTP와 그 분해. 전수 조사(작은 모델)와 해석적 계산 + 표본(큰 모델) 양쪽이 같은 모양을 낸다.
 * `estimated`가 true면 `rtp`만 정확값이고 나머지 분포·기여도는 고정 시드 표본 추정이다.
 */
export interface DistributionReport {
  method: DistributionMethod
  estimated: boolean
  totalBet: number
  betPerLine: number
  /** 이론상 정지 조합 수. 해석 모드에서도 채운다. */
  combos: number
  /** 분포를 만든 관측 수. 전수면 조합 수, 표본이면 유료 스핀 수. */
  observations: number
  /** 표본 모드에서 쓴 시드. 전수면 null. */
  sampleSeed: string | null
  /** 프리스핀 기여까지 포함한 정확한 RTP. */
  rtp: number
  breakdown: RtpBreakdown
  /** 기여도 행들의 합. 전수 모드면 rtp와 같고, 표본 모드면 표본 추정값이다. */
  contributionTotal: number
  /** 유료 스핀이 무언가를 지급할 확률. */
  hitRate: number
  /** 관측된 최대 라운드 배수 (프리스핀 누적 포함). */
  maxWinMultiplier: number
  /** 승리가 있었던 관측 수. */
  winObservations: number
  symbols: ContributionRow[]
  /** 그룹 배당(`WinLine.group`)으로 지급된 몫. 그룹이 없는 게임은 빈 배열. */
  groups: ContributionRow[]
  lines: LineContributionRow[]
  /** ways 게임의 경로 수 분포. 라인 게임은 빈 배열. */
  ways: WaysContributionRow[]
  /** 이 게임이 ways 모델인가. 표를 라인 대신 웨이즈로 그릴지 정한다. */
  isWays: boolean
  counts: CountContributionRow[]
  histogram: HistogramRow[]
  /** 뮤테이션 종류별 발동 통계. 표본 모드에서만 채워진다. */
  mutations: MutationStatRow[]
  /** 표본에서 실제로 관측한 프리스핀 통계. 전수 모드에서는 null. */
  observedFeatures: ObservedFeatures | null
  /** RTP가 표본에서 나왔을 때의 정밀도. enumerate/analytic이면 null. */
  precision: RtpPrecision | null
  /** 연쇄 팩의 연쇄·클러스터·주문 카드 통계. 연쇄가 없거나 전수·해석 모드면 없다. */
  cascade?: CascadeReport
  /** 코인 리스핀 팩의 진입·리스핀·촉수 감기·보물 통계. 코인 리스핀이 없으면 없다. */
  coinRespin?: CoinRespinReport
  /** 말판 팩의 진입·지급·종료 사유·DP 대조. 말판이 없으면 없다. */
  board?: BoardReport
  /** 무대 룰렛 팩의 진입·고리·칸·회전 통계. 룰렛이 없으면 없다. */
  roulette?: RouletteReport
  /** 화로 배율 줄 팩의 불씨·화로 가득·프리스핀 통계. 없으면 없다. */
  forge?: ForgeReport
  /** 자라는 정원 팩의 성장·씨앗·정원 프리스핀 통계. 정원이 없으면 없다. */
  garden?: GardenReport
  /** 얼려 두기 프리스핀 팩의 진입·얼림·보너스·오로라 통계. 없으면 없다. */
  frost?: FrostReport
  /** 핀 판 팩의 정확식·칸·황금 핀·구슬 폭포 통계. 없으면 없다. */
  pegBoard?: PegBoardReport
  /** 카드 판 팩의 정확값·단계별 딜·족보·기대 연출 빈도. 없으면 없다. */
  card?: CardReport
  /** 회전 연쇄·배수 유지 프리스핀 팩(turning-toy-box)의 회전·진입·라운드 통계. 없으면 없다. */
  turnBox?: TurnBoxReport
}

/** 코인 리스핀 통계(표본). 비율의 분모는 따로 적지 않으면 리스핀 라운드 수다. */
export interface CoinRespinReport {
  paidSpins: number
  rounds: number
  /** 유료 스핀당 진입 확률. */
  entryRate: number
  /** 게이트가 보는 목표 진입 빈도(N스핀에 1회). */
  targetOdds: number
  /** 라운드 평균 지급(총 베팅액 배수, 캡 적용 후). */
  meanFeatureMultiplier: number
  featureSigma: number
  maxFeatureMultiplier: number
  meanSteps: number
  maxSteps: number
  /** `respins x (칸 수 - trigger + 1)`. 종료 척도로 증명한 상한. */
  structuralMaxSteps: number
  overSteps: number
  hardCap: number
  hardCapRounds: number
  /** `max q x 빈칸`. 1 미만이어야 한다. */
  growthBound: number
  meanFinalCoins: number
  fullRate: number
  /** 진입하자마자 감긴 라운드 비율. */
  entryWrapRate: number
  /** 리스핀 도중 한 줄 이상 감긴 라운드 비율. */
  midWrapRate: number
  wrapsPerRound: number
  /** 끝난 판에 그 보물 코인이 있었던 라운드 비율. */
  tierRates: { small: number; medium: number; large: number }
  winCappedRounds: number
  capLossRtp: number
  /** 기본 판에 코인이 1개 이상 뜬 유료 스핀 비율. */
  coinBoardRate: number
  /** 기대감(남은 릴 감속)이 걸리는 유료 스핀 비율. 계획 §7-3 목표 ≤ 3%. */
  anticipationRate: number
  finalCoins: { coins: number; rounds: number; probability: number }[]
  stepCounts: { steps: number; rounds: number; probability: number }[]
  wrapCounts: { wraps: number; rounds: number; probability: number }[]
  /** RTP 분해. `lines + respin = total`, `respin = 숫자 + 감기 보너스 + 보물 + 최고 - 캡 손실`. */
  breakdown: {
    lines: number
    respinNumeric: number
    respinWrapBonus: number
    respinTreasure: number
    respinTop: number
    capLoss: number
    respin: number
    total: number
  }
}

/** 말판 종료 사유 한 칸. `exact`는 엔진 DP(`boardExpectation`)의 정확 확률이다. */
export interface BoardEndRow {
  end: 'goal' | 'traps' | 'throws'
  count: number
  probability: number
  exact: number
}

/** 말판 보너스 통계. 확률은 말판 1회 기준, RTP는 유료 스핀 기준이다. */
export interface BoardReport {
  paidSpins: number
  boards: number
  /** 유료 스핀이 말판을 연 비율. */
  entryRate: number
  /** 관측 평균 지급(총 베팅 배수, 최소 지급 포함)과 그 표준편차·표준오차. */
  meanPayout: number
  sdPayout: number
  stdErr: number
  /** DP 정확값. */
  exactMean: number
  exactSd: number
  exactMax: number
  /** math.json `boardBonus.maxWin`. */
  maxWin: number
  /** 관측 최대 지급. */
  maxPayout: number
  /** 관측 지급이 maxWin을 넘은 말판 수 (0이어야 한다). */
  overMaxWin: number
  longestThrows: number
  maxThrows: number
  /** maxThrows를 넘긴 말판 수 (0이어야 한다). */
  overMaxThrows: number
  meanThrows: number
  exactMeanThrows: number
  ends: BoardEndRow[]
  /** 갈림길 칸에 한 번 이상 멈춘 비율. */
  forkRate: number
  exactForkRate: number
  minPayoutRate: number
  exactMinPayoutRate: number
  throws: { throws: number; count: number; probability: number; exact: number }[]
  multipliers: { multiplier: number; count: number; probability: number; exact: number }[]
  payoutBuckets: { label: string; count: number; probability: number }[]
  winCappedSpins: number
  capLossRtp: number
  breakdown: { lines: number; scatter: number; board: number }
}

/** 연쇄 깊이 한 칸. 깊이 = 그 스핀에서 지급된 연쇄 단계 수. */
export interface CascadeDepthRow {
  depth: number
  /** 유료 스핀 수. */
  base: number
  baseProbability: number
  /** 라운드(주문 카드·프리스핀) 스핀 수. */
  round: number
}

/** 사다리 단계(연쇄 index)별 지급. */
export interface LadderRow {
  index: number
  multiplier: number
  hits: number
  win: number
  rtp: number
}

export interface ClusterSizeRow {
  size: number
  hits: number
  win: number
  rtp: number
  share: number
}

/** RTP를 지급 출처로 나눈 값. 넷의 합이 표본 RTP다. */
export interface CascadeBreakdown {
  /** 유료 스핀의 클러스터 지급. */
  lines: number
  /** 유료 스핀의 스캐터 지급. */
  scatter: number
  /** 주문 카드 상품. */
  orderPrize: number
  /** 라운드 스핀의 클러스터·스캐터 지급. */
  roundClusters: number
  /** lines + scatter. */
  base: number
  /** 라운드 스핀 전체 지급을 따로 더한 값. orderPrize + roundClusters와 같아야 한다. */
  round: number
}

export interface CascadeReport {
  paidSpins: number
  roundSpins: number
  /** 유료 스핀 중 첫 클러스터가 터진 비율. */
  firstClusterRate: number
  /** 첫 클러스터가 터진 유료 스핀의 평균 연쇄 단계 수. */
  meanCascades: number
  /** 연쇄 한 단계 뒤에 다음 단계가 이어질 확률 (유료 스핀 전 단계 합산). */
  continueProbability: number
  /** 유료 스핀 중 3단계 이상 이어진 비율. */
  depth3PlusRate: number
  maxCascades: number
  /** `maxCascades`에서 끊겼는데 판에 클러스터가 남아 있던 스핀 비율 (전 스핀 기준). */
  maxCascadesHitRate: number
  maxCascadesHits: number
  /** `winCapped`가 붙은 스핀 비율 (전 스핀 기준). */
  winCappedRate: number
  winCappedSpins: number
  /** 캡이 잘라낸 지급의 RTP. 캡을 끄면 RTP가 대략 이만큼 오른다. */
  capLossRtp: number
  depth: CascadeDepthRow[]
  ladder: LadderRow[]
  clusterSizes: ClusterSizeRow[]
  breakdown: CascadeBreakdown
  orders: OrderReport | null
}

export interface OrderLengthRow {
  length: number
  rounds: number
  probability: number
}

export interface OrderCompletionRow {
  completed: number
  rounds: number
  probability: number
}

export interface OrderKindRow {
  kind: string
  dealt: number
  completed: number
  /** completed / dealt. */
  rate: number
}

export interface OrderCardRow {
  id: string
  kind: string
  target: number
  prize: number
  dealt: number
  /** 라운드당 등장 장수. */
  dealtPerRound: number
  completed: number
  rate: number
  /** 이 카드 상품이 만든 RTP. */
  prizeRtp: number
}

export interface OrderReport {
  rounds: number
  /** 유료 스핀이 라운드를 연 비율. */
  entryRate: number
  meanLength: number
  maxLength: number
  /** 스키마상 최장 라운드 (spins + extraSpinsPerOrder x maxOrders). */
  longestAllowed: number
  /** longestAllowed를 넘은 라운드 수. 0이어야 한다. */
  overLength: number
  lengths: OrderLengthRow[]
  completions: OrderCompletionRow[]
  /** 라운드당 완료 장수 평균. */
  cardsPerRound: number
  /** 전체 카드 완료율 (completed / dealt). */
  completionRate: number
  byKind: OrderKindRow[]
  byId: OrderCardRow[]
}

/** 샘플 스핀에 붙는 뮤테이션 요약. 엔진 `MutationEvent`를 화면용으로 줄인 것. */
export interface SampleMutation {
  type: string
  symbol?: string
  reels?: number[]
  /** 바뀐 칸 좌표 (`reel,row`). 전/후 격자 비교 하이라이트용. */
  cells: string[]
}

export interface ObservedFeatures {
  /** 프리스핀을 연 유료 스핀 수. */
  triggers: number
  /** 실제로 돌아간 프리스핀 수. */
  freeSpins: number
  /** 관측한 유료 스핀 수. */
  spins: number
  /**
   * 라운드당 프리스핀 상한에 걸려 부여 횟수가 잘린 스핀 수.
   * 0이 아니면 모델이 상한 근처에서 돌고 있다는 뜻이라 RTP가 캡에 눌린다.
   */
  cappedSpins: number
  /** 캡 때문에 부여되지 못한 프리스핀 총합. */
  cappedSpinsLost: number
}

/** 베팅 레벨별 전수 조사 요약. */
export interface BetLevelRow {
  totalBet: number
  betPerLine: number
  rtp: number
  /** 해석 모드에서는 베팅 레벨마다 표본을 돌리지 않으므로 null이다. */
  hitRate: number | null
  maxWinMultiplier: number | null
  /** 이 행의 RTP를 어떻게 냈는지. */
  method: DistributionMethod
  /** 표본으로 낸 행이면 95% 신뢰구간 반폭. 아니면 null. */
  ci95HalfWidth: number | null
  /** 목표 RTP와의 차이 (%p 아님, 소수). */
  delta: number
  pass: boolean
}

/** 몬테카를로 누적 지표. `simulate()` 결과를 청크 단위로 합친 것. */
export interface McAggregate {
  /** 유료 스핀 수. 프리스핀은 세지 않는다. */
  spins: number
  rtp: number
  hitRate: number
  /** 라운드 승리 배수의 표준편차. */
  stdDev: number
  maxWin: number
  /** 실제로 돌아간 프리스핀 수. */
  freeSpinsPlayed: number
  /** 유료 스핀이 프리스핀을 연 비율. */
  triggerRate: number
}

export interface ConvergencePoint {
  spins: number
  rtp: number
}

export interface MonteCarloResult extends McAggregate {
  seed: string
  totalBet: number
  elapsedMs: number
  /** 진행률 1%마다 기록한 누적 RTP. 수렴 곡선용. */
  convergence: ConvergencePoint[]
}

/** 몬테카를로와 전수 조사의 일치 판정. */
export interface AgreementVerdict {
  /** MC RTP - 전수 조사 RTP (소수). */
  diff: number
  /** 표준오차 = stdDev / sqrt(n). */
  standardError: number
  /** 95% 신뢰구간 반폭 = 1.96 x SE. */
  halfWidth95: number
  ciLow: number
  ciHigh: number
  /** 판정 임계값 = 3 x SE. */
  threshold: number
  pass: boolean
}

export interface RuinReport {
  trials: number
  spins: number
  /** 시작 잔액 = 이 값 x 총 베팅액. */
  startBalanceMultiple: number
  ruined: number
  ruinRate: number
  /** 살아남은 판의 중앙값 잔액 (총 베팅액 배수). */
  medianEndMultiple: number
  /** 파산한 판의 평균 생존 스핀 수. 파산이 없으면 null. */
  meanSpinsToRuin: number | null
}

/** manifest.json에서 스키마 밖의 선택 필드를 defensive하게 읽은 값. */
export interface ManifestExtras {
  jackpotContribution?: number
  rtpTotalTarget?: number
  /** 이 게임에 요구할 최대 배수 하한. 없으면 릴 수로 정한다. */
  maxWinTarget?: number
  /** 정식 감사 기본 스핀 수. 파일럿 σ로 낸 n*를 1천만 단위로 올림한 값이다. */
  auditSpins?: number
  nameKo?: string
  nameEn?: string
  version?: string
  status?: string
  features?: string[]
}

export interface JackpotAccounting {
  baseRtp: number
  contribution: number
  totalRtp: number
  target: number | null
  delta: number | null
  pass: boolean | null
}

export interface GateRow {
  label: string
  pass: boolean
  detail: string
}

export interface GameSummaryInfo {
  id: string
  nameKo: string | null
  nameEn: string | null
  reels: number
  rows: number
  lines: number
  /** lines / ways / cluster. */
  payModel: string
  betLevels: number[]
  stripLengths: number[]
  symbolCount: number
  rtpTarget: number
  volatility: string
  /** math.json에 그룹이 정의돼 있으면 그 목록. 없으면 빈 배열. */
  groups: GroupInfo[]
}

export interface GroupInfo {
  id: string
  label: string
  symbols: string[]
}

/** 샘플 스핀 1회. GUI의 "샘플 스핀" 탭이 쓴다. */
export interface SampleSpin {
  index: number
  /** 이 스핀이 속한 라운드 번호. 프리스핀은 자기를 연 유료 스핀과 같은 번호를 쓴다. */
  round: number
  stops: number[]
  /** grid[row][reel]. */
  grid: SymbolId[][]
  wins: WinLine[]
  totalWin: number
  /** 총 베팅액 대비 배수. */
  multiplier: number
  /** 프리스핀이면 true. */
  isFreeSpin: boolean
  /** 뮤테이션 적용 **전** 격자. 없으면 grid와 같다. */
  gridBefore: SymbolId[][]
  /** 이 스핀에서 발동한 뮤테이션. */
  mutations: SampleMutation[]
  /** 이 스핀에 곱해진 프리스핀 배수. 유료 스핀은 1. */
  winMultiplier: number
  /** 화면에 보인 스캐터 개수. */
  scatterCount: number
  /** 스캐터 배당 코인 (배수 적용 후). */
  scatterWin: number
  /** 이 스핀이 프리스핀을 열었으면 부여된 횟수. 아니면 0. */
  freeSpinsAwarded: number
  /** 승리에 쓰인 칸 좌표 (`reel,row` 문자열 집합). 하이라이트용. */
  winningCells: string[]
}

export type { GameMath, GridPosition, RtpBreakdown, SymbolId, WinLine }

/** 검수 실행 옵션. */
export interface AuditOptions {
  /** 주 리포트를 만들 총 베팅액. */
  totalBet: number
  spins: number
  seed: string
  ruinTrials?: number
  ruinSpins?: number
  ruinStartMultiple?: number
  /** 해석 모드에서 분포·기여도를 추정할 유료 스핀 수. */
  sampleSpins?: number
  /** 전수 조사를 시도할 조합 수 상한. 기본은 엔진의 MAX_ENUMERATION_COMBOS. */
  maxCombos?: number
  /** 산출 방법을 직접 지정한다. 지정하지 않으면 모델에서 판단한다. */
  forceMethod?: DistributionMethod
  /** 몬테카를로 모델에서 베팅 레벨마다 돌릴 스핀 수. */
  betLevelSpins?: number
  /** 리포트에 찍을 생성 시각. 테스트 결정성을 위해 주입 가능. */
  generatedAt?: Date
  /** 0~1 진행률. 무거운 단계 사이에 호출된다. */
  onProgress?: (phase: string, ratio: number) => void
}

export interface AuditResult {
  generatedAt: string
  game: GameSummaryInfo
  manifest: ManifestExtras | null
  options: { totalBet: number; spins: number; seed: string; shards?: number }
  distribution: DistributionReport
  /** 프리스핀·스캐터 요약. 두 기능이 다 없으면 null. */
  features: FeatureReport | null
  betLevels: BetLevelRow[]
  mc: MonteCarloResult
  agreement: AgreementVerdict
  ruin: RuinReport
  jackpot: JackpotAccounting | null
  gates: GateRow[]
}

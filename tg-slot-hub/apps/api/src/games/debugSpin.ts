import { createRoundSeed } from '../spin/provablyFair.js'
import { spinWithState } from './engineSpin.js'
import { VOID_CELL, handStrength, isFeatureBuyTriggered, maxGoldenCount, revealHints } from '@tgslot/slot-engine'
import type { CardDealTrigger, FrostChainTrigger, GameMath, MarbleDropTrigger, Rng, RoundState, SpinResult } from '@tgslot/slot-engine'
import type { SpinDebugPreset } from '@tgslot/shared'

/** 요청에 `maxTries`가 없을 때 쓰는 기본값. `SpinDebugRequestSchema`의 기본값과 같다. */
export const DEFAULT_DEBUG_MAX_TRIES = 5000

/**
 * `coinRespinFull`(15칸 채움, 약 1/26,000 스핀)만 쓰는 내부 탐색 상한. 공용 `maxTries` 상한(20,000)으로는
 * 찾을 확률이 54% 남짓이라 이 프리셋만 서버 안에서 올린다. 요청의 `maxTries`가 더 크면 그것을 쓴다.
 *
 * 운영 주의: 요청 하나가 서버 CPU를 수 초 붙든다(동기 루프). `API_ALLOW_DEBUG_SPIN`은 로컬 개발 전용이고 스테이징·운영에서
 * 켜 두지 않는다. 켜야 한다면 앞단에서 요청 빈도를 제한할 것.
 */
export const COIN_RESPIN_FULL_MAX_TRIES = 200_000

/**
 * 화로 배율 줄 프리셋(`forgeEmbers`·`forgeFull`·`forgeRetrigger`·`forgeBig`)의 내부 탐색 상한. 기본 게임 불씨 2개 판이
 * 약 1/2,500이라 공용 상한으로는 자주 못 찾는다(`coinRespinFull` 선례). 운영 주의는 위와 같다.
 */
export const FORGE_MAX_TRIES = 200_000

/** `forgeBig`: 화로 배율 이 값 이상이 곱해진 연쇄 지급이 총 베팅의 `FORGE_BIG_WIN`배 이상. */
export const FORGE_BIG_MULTIPLIER = 10
export const FORGE_BIG_WIN = 50

/** 이 프리셋은 화로 배율 줄이 있는 팩에서만 만족될 수 있다. */
export function isForgePreset(preset: SpinDebugPreset): boolean {
  return preset === 'forgeEmbers' || preset === 'forgeFull' || preset === 'forgeRetrigger' || preset === 'forgeBig'
}

/** 총 베팅의 몇 배부터 `bigWin`으로 치는지. */
const BIG_WIN_MULTIPLIER = 10

/** 말판 지급이 총 베팅의 몇 배부터 `boardBig`으로 치는지. */
export const BOARD_BIG_PAYOUT = 100
/** 룰렛 합계가 총 베팅의 몇 배부터 `rouletteBig`으로 치는지. */
const BIG_ROULETTE_MULTIPLIER = 100

/** 정원 지급이 총 베팅의 몇 배부터 `gardenBig`으로 치는지. */
export const GARDEN_BIG_MULTIPLIER = 50

/**
 * 드문 정원 프리셋(`gardenGrow8` 기본 게임 약 1/430, `gardenBig`, 프리스핀 중 `gardenSun`)의 내부 탐색 상한.
 * 공용 `maxTries` 상한(20,000)보다 크게 잡아 못 찾을 확률을 무시할 만큼 줄인다. 요청 값이 더 크면 그것을 쓴다.
 */
export const GARDEN_RARE_MAX_TRIES = 50_000

/** 이 프리셋은 자라는 정원(growBoard)이 있는 팩에서만 만족될 수 있다. */
export function isGardenPreset(preset: SpinDebugPreset): boolean {
  return (
    preset === 'gardenGrow' ||
    preset === 'gardenGrow8' ||
    preset === 'seedBloom' ||
    preset === 'gardenSun' ||
    preset === 'gardenBig' ||
    preset === 'gardenTopUp'
  )
}

/** 프리스핀 중에만 나올 수 있는 정원 프리셋(햇살·최저 보장). 유료 스핀이면 탐색 없이 실패한다. */
export function isGardenRoundOnlyPreset(preset: SpinDebugPreset): boolean {
  return preset === 'gardenSun' || preset === 'gardenTopUp'
}

/** 얼음 보너스가 총 베팅의 몇 배부터 `frostBig`으로 치는지. */
export const FROST_BIG_MULTIPLIER = 25

/** 이 프리셋은 얼려 두기 프리스핀(`frostRespin`)이 있는 팩에서만 만족될 수 있다. */
export function isFrostPreset(preset: SpinDebugPreset): boolean {
  return (
    preset === 'frostRound' ||
    preset === 'frostChain12' ||
    preset === 'auroraUp' ||
    preset === 'frostFull' ||
    preset === 'frostBig' ||
    preset === 'frostTease'
  )
}

/** `dealBig`: 딜 지급이 총 베팅의 이 배수 이상. */
export const DEAL_BIG_MULTIPLIER = 20

/**
 * 카드 판 프리셋 탐색 상한. 프리 딜 진입(약 1/175)·포카드 줄·쪼기는 공용 상한으로 충분하지만
 * 라운드 중 리트리거(금테 3장, 약 1/175)·큰 딜(얇은 덱에서도 드묾)은 넉넉히 둔다. 운영 주의는 위와 같다.
 */
export const DEAL_MAX_TRIES = 50_000

/** 이 프리셋은 카드 판(`cardDeal`) 팩에서만 만족될 수 있다. */
export function isCardDealPreset(preset: SpinDebugPreset): boolean {
  return (
    preset === 'dealRound' ||
    preset === 'dealTease' ||
    preset === 'dealSqueeze' ||
    preset === 'dealQuads' ||
    preset === 'dealJoker' ||
    preset === 'dealRetrigger' ||
    preset === 'dealBig'
  )
}

/** 라운드(프리 딜) 중에만 나올 수 있는 카드 판 프리셋. */
export function isCardDealRoundOnlyPreset(preset: SpinDebugPreset): boolean {
  return preset === 'dealRetrigger' || preset === 'dealBig'
}

/** 스핀 결과의 카드 판 딜 피처. 없으면 undefined. */
function dealOf(result: SpinResult): CardDealTrigger | undefined {
  for (const feature of result.features) if (feature.type === 'cardDeal') return feature
  return undefined
}

/** 스핀 지급이 총 베팅의 몇 배부터 «toyBig»으로 치는지(turning-toy-box). */
export const TOY_BIG_MULTIPLIER = 20

/** 장난감 상자 프리셋의 내부 탐색 상한(두 바퀴·큰 결과가 수백 판에 1번). 요청 값이 더 크면 그것을 쓴다. */
export const TOY_MAX_TRIES = 50_000

/** 이 프리셋은 회전 연쇄·배수 유지 프리스핀(turnBox)이 있는 팩에서만 만족될 수 있다. */
export function isToyPreset(preset: SpinDebugPreset): boolean {
  return preset === 'toyRound' || preset === 'toyLap' || preset === 'toyLap2' || preset === 'toyMax' || preset === 'toyBig'
}

/** 한 스핀에서 와일드(태엽 열쇠)가 떨어진 횟수. */
function toyLaps(result: SpinResult): number {
  return (result.cascades ?? []).filter((step) => step.wildDrop !== undefined).length
}

/** 스핀 결과의 얼림 피처. 없으면 undefined. */
function frostOf(result: SpinResult): FrostChainTrigger | undefined {
  for (const feature of result.features) if (feature.type === 'frostChain') return feature
  return undefined
}

/** 이 프리셋은 핀 판(`pegBoard`)이 있는 팩에서만 만족될 수 있다. */
export function isMarblePreset(preset: SpinDebugPreset): boolean {
  return (
    preset === 'marbleFalls' ||
    preset === 'marbleGold5' ||
    preset === 'marbleTopPin' ||
    preset === 'marbleEdge' ||
    preset === 'marbleRetrigger'
  )
}

/** 폭포 중에만 나오는 핀 판 프리셋(리트리거). 유료 판이면 탐색 없이 실패한다. */
export function isMarbleRoundOnlyPreset(preset: SpinDebugPreset): boolean {
  return preset === 'marbleRetrigger'
}

/** 라운드 밖(유료 판)에서만 나오는 핀 판 프리셋. 폭포 중이면 탐색 없이 실패한다. */
export function isMarblePaidOnlyPreset(preset: SpinDebugPreset): boolean {
  return preset === 'marbleFalls' || preset === 'marbleGold5'
}

/** 스핀 결과의 핀 판 피처. 없으면 undefined. */
function marbleOf(result: SpinResult): MarbleDropTrigger | undefined {
  for (const feature of result.features) if (feature.type === 'marbleDrop') return feature
  return undefined
}

/**
 * 황금 핀·맨 위 핀·바깥 칸 프리셋이 고르는 «깨끗한» 판: 폭포 진입·리트리거가 함께 나오지 않는다.
 * (섞이면 유료 판 프리셋이 뜻밖에 폭포를 열어, 다음 판이 라운드 안에서 돈다.)
 */
function marbleCleanDrop(result: SpinResult): MarbleDropTrigger | undefined {
  if (result.features.some((feature) => feature.type === 'freeSpins')) return undefined
  return marbleOf(result)
}

/** 이 프리셋은 무대 룰렛이 있는 팩에서만 만족될 수 있다. */
export function isRoulettePreset(preset: SpinDebugPreset): boolean {
  return (
    preset === 'roulette' ||
    preset === 'rouletteInner' ||
    preset === 'roulette4' ||
    preset === 'rouletteGrand' ||
    preset === 'rouletteBig'
  )
}

/**
 * `maxTries` 안에서 `preset` 조건을 만족하는 시드를 찾지 못했을 때.
 * 라우트가 `409 DEBUG_NO_MATCH`로 번역한다.
 */
export class DebugNoMatchError extends Error {
  constructor(
    readonly preset: SpinDebugPreset,
    message = `No spin matched debug preset "${preset}" within the try budget`
  ) {
    super(message)
    this.name = 'DebugNoMatchError'
  }
}

/**
 * 스핀 결과가 개발용 강제 프리셋 조건을 만족하는지 판정한다.
 *
 * `isFreeSpin`은 `gamble` 프리셋에만 쓰인다 — 더블업 제안은 **유료 스핀 당첨에만** 열리므로
 * (`economy/gamble.ts`의 `isGambleEligible`), 프리스핀 중에는 당첨이 있어도 절대 매칭시키지 않는다.
 */
export function matchesDebugPreset(
  preset: SpinDebugPreset,
  result: SpinResult,
  totalBet: number,
  isFreeSpin: boolean,
  math?: GameMath
): boolean {
  // 정원 팩은 매 스핀 `garden` 피처를 싣는다. 성장·개화·햇살이 없는 정원 피처는 «평범한 스핀»으로 친다.
  // 핀 판 팩도 매 판 `marbleDrop`을, 카드 판은 매 딜 `cardDeal`을 싣는다. 그것만 있으면 «평범한 판»이다(진입·리트리거는 freeSpins로 따로 실린다).
  const hasFeature = result.features.some(
    (feature) => !isPlainGarden(feature) && feature.type !== 'marbleDrop' && feature.type !== 'cardDeal',
  )
  switch (preset) {
    case 'win':
      return result.totalWin > 0 && !hasFeature
    case 'bigWin':
      return result.totalWin >= BIG_WIN_MULTIPLIER * totalBet
    case 'freeSpins':
      // 대표 보너스 진입 판정은 피처 구매(엔진 `isFeatureBuyTriggered`)와 같은 함수를 쓴다.
      return isFeatureBuyTriggered('freeSpins', result)
    case 'gamble':
      // 프리스핀을 여는 스핀과 베팅 미만 당첨은 더블업을 열지 않는다(isGambleEligible) — 그런 판은 맞추지 않는다.
      return !isFreeSpin && result.totalWin > 0 && result.totalWin >= totalBet && result.nextState === undefined
    case 'lose':
      return result.totalWin === 0 && !hasFeature
    case 'winUnder':
      return !hasFeature && result.totalWin > 0 && result.totalWin < totalBet
    case 'winSmall':
      return !hasFeature && result.totalWin >= totalBet && result.totalWin < 2 * totalBet
    case 'winGood':
      return !hasFeature && result.totalWin >= 2 * totalBet && result.totalWin < 5 * totalBet
    case 'winGreat':
      return !hasFeature && result.totalWin >= 5 * totalBet && result.totalWin < 10 * totalBet
    case 'cascade3':
      return (result.cascades?.length ?? 0) >= 3 || gardenPopSteps(result) >= 3
    case 'orderRound':
      return !isFreeSpin && isFeatureBuyTriggered('orderRound', result)
    case 'orderComplete':
      return result.features.some((feature) => feature.type === 'orderComplete')
    case 'coinRespin':
      return isFeatureBuyTriggered('coinRespin', result)
    case 'columnWrap':
      // 진입 감기만으로는 리스핀 중 촉수 연출 순서를 볼 수 없다. **도중** 감기가 있어야 한다.
      return result.features.some(
        (feature) => feature.type === 'coinRespin' && feature.steps.some((step) => step.wraps.length > 0),
      )
    case 'treasure':
      return result.features.some(
        (feature) => feature.type === 'coinRespin' && feature.final.some((cell) => cell.kind === 'treasure'),
      )
    case 'coinRespinFull':
      return result.features.some((feature) => feature.type === 'coinRespin' && feature.full)
    case 'boardBonus':
      return isFeatureBuyTriggered('boardBonus', result)
    case 'boardGoal':
      return boardOf(result)?.end === 'goal'
    case 'boardTraps':
      return boardOf(result)?.end === 'traps'
    case 'boardFork':
      // 갈림길 칸 목록은 math가 갖는다(math 없이 부르면 false).
      return boardOf(result)?.throws.some((row) => math?.boardBonus?.forks[row.at] !== undefined) ?? false
    case 'boardBig':
      return (boardOf(result)?.payout ?? 0) >= BOARD_BIG_PAYOUT
    case 'roulette':
    case 'rouletteInner':
    case 'roulette4':
    case 'rouletteGrand':
    case 'rouletteBig': {
      const roulette = result.features.find((feature) => feature.type === 'stageRoulette')
      if (isFreeSpin || roulette?.type !== 'stageRoulette') return false
      if (preset === 'rouletteInner') return roulette.steps.some((step) => step.ring >= 2)
      if (preset === 'roulette4') return roulette.startRing === 1
      if (preset === 'rouletteGrand') return roulette.steps.some((step) => step.kind === 'grand')
      if (preset === 'rouletteBig') return roulette.total >= BIG_ROULETTE_MULTIPLIER * totalBet
      return true
    }
    case 'forgeEmbers':
      return (forgeOf(result)?.embers.length ?? 0) >= 2
    case 'forgeFull':
      return (forgeOf(result)?.fulls.length ?? 0) >= 1
    case 'forgeRetrigger': {
      // 빈손 연장도 같은 피처(freeSpins retrigger)로 온다. 최종 판 스캐터가 추가 조건을 채운 판만 고른다.
      const scatter = math?.scatter?.symbol
      const trigger = math?.forgeRail?.retrigger?.trigger
      if (!isFreeSpin || scatter === undefined || trigger === undefined) return false
      const anvils = (result.finalGrid ?? result.grid).flat().filter((cell) => cell === scatter).length
      return anvils >= trigger && result.features.some((feature) => feature.type === 'freeSpins' && feature.retrigger)
    }
    case 'forgeBig': {
      const rail = forgeOf(result)
      return rail !== undefined && rail.multiplier >= FORGE_BIG_MULTIPLIER && rail.boostedWin >= FORGE_BIG_WIN * totalBet
    }
    case 'gardenGrow':
      return gardenOf(result)?.steps.some((step) => step.grow !== undefined) ?? false
    case 'gardenGrow8':
      return gardenOf(result)?.steps.some((step) => step.grow?.to.size === 8) ?? false
    case 'seedBloom':
      return gardenOf(result)?.steps.some((step) => step.bloomed.length > 0) ?? false
    case 'gardenSun':
      return isFreeSpin && (gardenOf(result)?.sun?.length ?? 0) > 0
    case 'gardenBig':
      return gardenOf(result) !== undefined && result.totalWin >= GARDEN_BIG_MULTIPLIER * totalBet
    case 'gardenTopUp':
      return isFreeSpin && result.features.some((feature) => feature.type === 'gardenTopUp')
    case 'frostRound':
      return !isFreeSpin && result.features.some((feature) => feature.type === 'freeSpins' && !feature.retrigger)
    case 'frostChain12':
      return (frostOf(result)?.count ?? 0) >= 12
    case 'auroraUp': {
      const chain = frostOf(result)
      return chain !== undefined && chain.auroraAfter > chain.auroraBefore
    }
    case 'frostFull': {
      const chain = frostOf(result)
      return chain !== undefined && chain.count === chain.finalGrid.flat().filter((cell) => cell !== VOID_CELL).length
    }
    case 'frostBig':
      return (frostOf(result)?.bonus ?? 0) >= FROST_BIG_MULTIPLIER * totalBet
    case 'frostTease': {
      // 바깥 두 릴을 뺀 칸(먼저 서는 가운데·안쪽 릴)에 구슬이 진입 개수 −1개, 진입은 없음 → 바깥 릴에 기대감이 걸린다.
      const scatter = math?.scatter?.symbol
      const trigger = math?.frostRespin?.freeSpins.trigger
      if (isFreeSpin || scatter === undefined || trigger === undefined) return false
      if (result.features.some((feature) => feature.type === 'freeSpins')) return false
      const last = (result.grid[0]?.length ?? 0) - 1
      let inner = 0
      for (const row of result.grid) row.forEach((cell, reel) => { if (reel > 0 && reel < last && cell === scatter) inner += 1 })
      return inner === trigger - 1
    }
    case 'marbleFalls':
      return !isFreeSpin && marbleOf(result) !== undefined && result.features.some((feature) => feature.type === 'freeSpins' && !feature.retrigger)
    case 'marbleGold5': {
      // 황금 핀 개수 표의 가장 큰 개수(marble-arcade 5개)가 켜진 유료 판.
      const drop = marbleCleanDrop(result)
      const most = math?.pegBoard === undefined ? 0 : maxGoldenCount(math.pegBoard)
      return drop !== undefined && !drop.falls && most > 0 && drop.litNew.length === most
    }
    case 'marbleTopPin': {
      // 맨 위 핀(0번)이 이 판에 새로 켜졌다 → 모든 구슬이 지나간다.
      const drop = marbleCleanDrop(result)
      return drop !== undefined && drop.litNew.includes(0)
    }
    case 'marbleEdge': {
      // 구슬 하나가 바깥 칸(0 또는 rows)에 들었다.
      const drop = marbleCleanDrop(result)
      const rows = math?.pegBoard?.rows
      return drop !== undefined && rows !== undefined && drop.marbles.some((marble) => marble.bin === 0 || marble.bin === rows)
    }
    case 'marbleRetrigger':
      return isFreeSpin && marbleOf(result) !== undefined && result.features.some((feature) => feature.type === 'freeSpins' && feature.retrigger)
    case 'dealRound':
      return !isFreeSpin && result.features.some((feature) => feature.type === 'freeSpins' && !feature.retrigger)
    case 'dealTease':
      // 금테가 정확히 2장(진입 문턱 − 1) → 남은 카드가 느려지는 스캐터 감속을 화면으로 확인한다.
      return !isFreeSpin && dealOf(result)?.gold.length === (math?.cardDeal?.freeDeals.trigger ?? 3) - 1
    case 'dealSqueeze': {
      const deal = dealOf(result)
      const tease = math?.cardDeal?.tease
      return !isFreeSpin && deal !== undefined && tease !== undefined && revealHints(result.grid, { lowRank: deal.lowRank }, tease).squeeze
    }
    case 'dealQuads':
      return !isFreeSpin && (dealOf(result)?.hands.some((hand) => handStrength(hand) >= handStrength('quads')) ?? false)
    case 'dealJoker': {
      const deal = dealOf(result)
      return !isFreeSpin && deal !== undefined && deal.jokerAs.some((card, line) => card !== null && handStrength(deal.hands[line] ?? 'high') >= handStrength('trips'))
    }
    case 'dealRetrigger':
      return isFreeSpin && dealOf(result) !== undefined && result.features.some((feature) => feature.type === 'freeSpins' && feature.retrigger)
    case 'dealBig':
      return isFreeSpin && (dealOf(result)?.dealWin ?? 0) >= DEAL_BIG_MULTIPLIER * totalBet
    case 'toyRound':
      return !isFreeSpin && math?.turnBox !== undefined && result.features.some((feature) => feature.type === 'freeSpins' && !feature.retrigger)
    case 'toyLap':
      return toyLaps(result) >= 1
    case 'toyLap2':
      return toyLaps(result) >= 2
    case 'toyMax': {
      // 프리스핀 중 이 스핀에서 배수가 ×10에 처음 닿는다: 첫 단계 배수(= 이전 회전 수 + 1) < 10, 이전 회전 수 + 단계 수 ≥ 9.
      const steps = result.cascades ?? []
      const first = steps[0]
      return isFreeSpin && first?.turn !== undefined && first.multiplier < 10 && first.multiplier - 1 + steps.length >= 9
    }
    case 'toyBig':
      return math?.turnBox !== undefined && result.totalWin >= TOY_BIG_MULTIPLIER * totalBet
    default: {
      const exhaustive: never = preset
      throw new Error(`[debugSpin] unknown preset: ${String(exhaustive)}`)
    }
  }
}

/** 스핀 결과의 화로 배율 줄 피처. 없으면 undefined. */
function forgeOf(result: SpinResult): Extract<SpinResult['features'][number], { type: 'forgeRail' }> | undefined {
  for (const feature of result.features) if (feature.type === 'forgeRail') return feature
  return undefined
}

type GardenFeature = Extract<SpinResult['features'][number], { type: 'garden' }>

/** 스핀 결과의 정원 피처. 정원 팩이 아니면 undefined. */
function gardenOf(result: SpinResult): GardenFeature | undefined {
  for (const feature of result.features) if (feature.type === 'garden') return feature
  return undefined
}

/** 당첨이 있었던 정원 단계 수(연쇄 단계에 해당). */
function gardenPopSteps(result: SpinResult): number {
  return gardenOf(result)?.steps.filter((step) => step.wins.length > 0).length ?? 0
}

/** 성장·개화·햇살이 없는 정원 피처. `win`·`lose` 프리셋이 «피처 없는 스핀»으로 본다. */
function isPlainGarden(feature: SpinResult['features'][number]): boolean {
  return (
    feature.type === 'garden' &&
    feature.sun === undefined &&
    feature.steps.every((step) => step.grow === undefined && step.bloomed.length === 0)
  )
}

/** 스핀 결과의 말판 피처. 말판이 없으면 undefined. */
function boardOf(result: SpinResult): Extract<SpinResult['features'][number], { type: 'boardBonus' }> | undefined {
  for (const feature of result.features) if (feature.type === 'boardBonus') return feature
  return undefined
}

export interface DebugSeedSearchParams {
  math: GameMath
  /** 이 스핀에 실제로 적용되는 베팅액 (프리스핀이면 세션 진입 시점에 고정된 값). */
  totalBet: number
  /** 프리스핀 중이면 라운드 상태, 아니면 `undefined`. 실제 스핀 경로와 동일하게 넘긴다. */
  state: RoundState | undefined
  /**
   * 실제로 저장될 라운드와 **같은 nonce**여야 한다. 같은 시드라도 nonce가 다르면
   * `roundSeedInput`(`${seed}:${nonce}`)이 달라져 완전히 다른 RNG 수열이 나온다.
   */
  nonce: number
  preset: SpinDebugPreset
  maxTries: number
  createRng: (seed: string, nonce: number) => Rng
}

export interface DebugSeedSearchResult {
  seed: string
  /**
   * 매칭에 쓴 RNG. 릴 정지·뮤테이션만큼 이미 소비된 상태다. 호출부는 **이 인스턴스를 이어서**
   * 잭팟 판정(`rng.nextInt(JACKPOT_ODDS_DENOMINATOR)`)을 뽑아야 실제 스핀 경로와 RNG 소비
   * 순서가 같아진다. 새 RNG를 다시 만들면 안 된다.
   */
  rng: Rng
  result: SpinResult
  triesUsed: number
}

/**
 * `preset` 조건을 만족하는 시드가 나올 때까지 실제 스핀 경로(`spinWithState`)를 반복 실행한다.
 *
 * 지갑·원장·라운드를 전혀 건드리지 않는 순수 시뮬레이션이며(dry-run), 매 시도마다
 * `node:crypto` 기반의 새 시드로 새 RNG를 만든다. 실제 스핀이 쓰는 것과 같은 엔진 함수를
 * 그대로 재사용하므로 판정 로직을 이중으로 구현하지 않는다.
 *
 * 매칭된 시도의 결과가 곧 최종 라운드 결과다 — 같은 (seed, nonce) 쌍은 항상 같은 결과를
 * 내므로, 매칭을 찾은 뒤 스핀을 다시 돌릴 필요가 없다.
 */
export function findDebugSeed(params: DebugSeedSearchParams): DebugSeedSearchResult | null {
  const { math, totalBet, state, nonce, preset, createRng } = params
  const isFreeSpin = state !== undefined
  // 햇살·최저 보장은 프리스핀에서만 나온다. 유료 스핀에서 탐색해 봐야 CPU만 쓴다.
  if (!isFreeSpin && isGardenRoundOnlyPreset(preset)) return null
  // 핀 판: 리트리거는 폭포 중에만, 진입·황금 핀 5개는 유료 판에서만 나온다.
  if (!isFreeSpin && isMarbleRoundOnlyPreset(preset)) return null
  if (isFreeSpin && isMarblePaidOnlyPreset(preset)) return null
  // 카드 판: 프리 딜 추가·큰 딜은 라운드 중에만, 나머지는 라운드 밖에서만 나온다.
  if (isCardDealPreset(preset) && isFreeSpin !== isCardDealRoundOnlyPreset(preset)) return null
  // 배수 ×10 도달은 프리스핀에서만, 진입은 유료 판에서만 나온다.
  if ((!isFreeSpin && preset === 'toyMax') || (isFreeSpin && preset === 'toyRound')) return null
  const rare = preset === 'gardenGrow8' || preset === 'gardenBig' || preset === 'gardenSun'
  const maxTries =
    preset === 'coinRespinFull'
      ? Math.max(params.maxTries, COIN_RESPIN_FULL_MAX_TRIES)
      : isForgePreset(preset)
        ? Math.max(params.maxTries, FORGE_MAX_TRIES)
        : rare
          ? Math.max(params.maxTries, GARDEN_RARE_MAX_TRIES)
          : isCardDealPreset(preset)
            ? Math.max(params.maxTries, DEAL_MAX_TRIES)
          : isToyPreset(preset)
            ? Math.max(params.maxTries, TOY_MAX_TRIES)
            : params.maxTries

  for (let tries = 1; tries <= maxTries; tries += 1) {
    const seed = createRoundSeed()
    const rng = createRng(seed, nonce)
    const result = spinWithState(math, totalBet, rng, state)
    if (matchesDebugPreset(preset, result, totalBet, isFreeSpin, math)) {
      return { seed, rng, result, triesUsed: tries }
    }
  }

  return null
}

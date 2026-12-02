import type { FeatureTrigger } from '@tgslot/shared'
import type { GridPosition } from '@tgslot/slot-engine'

export type { FeatureTrigger }

/** 프리스핀 진입 트리거만 좁힌 형태. */
export type FreeSpinsTrigger = Extract<FeatureTrigger, { type: 'freeSpins' }>
/** 스캐터 배당 트리거만 좁힌 형태. 좌표를 들고 있는 유일한 피처다. */
export type ScatterWinTrigger = Extract<FeatureTrigger, { type: 'scatterWin' }>
/** 무대 룰렛 진입 트리거만 좁힌 형태. 초대권·응원봉 좌표와 회전 결과 전체가 들어 있다. */
export type StageRouletteTrigger = Extract<FeatureTrigger, { type: 'stageRoulette' }>

export function isFreeSpinsTrigger(feature: FeatureTrigger): feature is FreeSpinsTrigger {
  return feature.type === 'freeSpins'
}

export function isStageRouletteTrigger(feature: FeatureTrigger): feature is StageRouletteTrigger {
  return feature.type === 'stageRoulette'
}

/** 목록에서 무대 룰렛 트리거 하나. 없으면 null. */
export function findStageRoulette(features: readonly FeatureTrigger[] = []): StageRouletteTrigger | null {
  return features.find(isStageRouletteTrigger) ?? null
}

export function isScatterWinTrigger(feature: FeatureTrigger): feature is ScatterWinTrigger {
  return feature.type === 'scatterWin'
}

/** 목록에서 프리스핀 트리거 하나. 없으면 null. */
export function findFreeSpins(features: readonly FeatureTrigger[] = []): FreeSpinsTrigger | null {
  return features.find(isFreeSpinsTrigger) ?? null
}

/**
 * 스캐터가 놓였던 자리 전부.
 *
 * 이 좌표는 연출 내내 **어두워지지 않는다**. 스캐터는 페이라인과 무관하게 이겼으므로
 * 라인 순환 중에도 계속 밝게 남아 있어야 근거가 읽힌다.
 */
export function scatterPositions(features: readonly FeatureTrigger[] = []): GridPosition[] {
  const positions: GridPosition[] = []
  // 카드 판: 스캐터(금테) 자리는 지급이 아니라 프리 딜을 열 때만 짚는다(금테 2장은 그냥 카드다).
  const opensFeature = features.some(isFreeSpinsTrigger)
  for (const feature of features) {
    if (feature.type === 'cardDeal') {
      if (opensFeature) for (const [reel, row] of feature.gold) positions.push([reel, row])
      continue
    }
    if (!isScatterWinTrigger(feature)) continue
    for (const [reel, row] of feature.positions) positions.push([reel, row])
  }
  return positions
}

/** 프리스핀 진행 상태. 허브가 서버 응답에서 받아 그대로 넘긴다. */
export interface FreeSpinsMode {
  left: number
  total: number
  multiplier: number
}

export interface RendererMode {
  /** 프리스핀 중이면 상태, 아니면 null. */
  freeSpins?: FreeSpinsMode | null
  /**
   * true면 모드를 전환 연출(커튼·클립) 없이 곧장 맞춘다. 서버 상태 복원(새로고침/재진입)처럼
   * 방금 진입한 게 아니라 이미 그 모드였던 경우에 쓴다. 실제 진입 판은 이 값을 주지 않는다.
   */
  immediate?: boolean
  /**
   * true면 릴과 릴 뒤 패널을 감춘다(전환이 화면을 덮은 순간). 허브가 릴 자리를 DOM 오버레이로 쓰는 보너스
   * (무대 룰렛)용이다. 모드가 바뀔 때마다 이 값으로 다시 맞춘다 — 생략하면 릴이 보인다.
   */
  hideReels?: boolean
}

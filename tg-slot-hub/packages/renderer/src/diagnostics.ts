import type { ParticleBudgetSnapshot, PoolStats } from './pool.js'
import type { TextureRegistrySnapshot } from './textureRegistry.js'
import type { ThemeAssetCacheSnapshot } from './themeAssetCache.js'

/**
 * 렌더러 내부의 재사용·수명 상태를 한 번에 뜬 사진.
 *
 * **순수 데이터다.** 여기에는 그림도, 서식도, 단위 변환도 없다. 디버그 패널이 무엇을 어떻게
 * 보여줄지는 화면 쪽이 정한다. 이 모듈이 아는 것은 "무엇을 셀 가치가 있는가"뿐이다.
 *
 * 읽는 법: `created`가 시간이 지나도 늘지 않고 `hitRate`가 1에 가까워지면 그 풀은 제 일을
 * 하고 있다. `discarded`가 계속 늘면 상한이 실제 동시 사용량보다 작다는 뜻이고,
 * `textures.sheets.evicted`가 늘면 시트 캐시가 게임 수에 비해 좁다는 뜻이다.
 */
export interface RendererDiagnostics {
  pools: {
    /** 변형 연출 파티클. */
    mutation: PoolStats
    /** 시트 애니메이션 스프라이트(프레임 묶음별 합계). */
    sheetSprites: PoolStats
    /** 절차적 심볼 연출의 덧그림(홑겹 + 띠/마스크 쌍 합계). */
    symbolFx: PoolStats
    /** 승리 파티클(코인·색종이·스캐터). */
    particles: PoolStats
  }
  /** 지금 상주 중인 시트 프레임 묶음 수. 게임 하나가 보통 3벌을 쓴다. */
  sheetSpriteKeys: number
  /** 동시에 살아 있는 승리 파티클 수와 그 상한. */
  particleBudget: ParticleBudgetSnapshot
  textures: {
    /** 이 렌더러가 직접 만든 텍스처(폴백·코인·연출). */
    owned: TextureRegistrySnapshot
    /** 여러 렌더러가 나눠 쓰는 시트 아틀라스. 참조가 끊긴 것부터 밀려난다. */
    sheets: TextureRegistrySnapshot
    /**
     * 테마 그림(`Assets` 캐시: 심볼·배경·프레임·제목 그림). 게임을 옮겨도 `idleBytes`가 상한(96MB) 아래에 머물고
     * `evicted`가 늘어야 정상이다(R1). 렌더러가 만든 진단에만 있다.
     */
    assets?: ThemeAssetCacheSnapshot
  }
  /** 대기 화면 무대 소품. 테마에 `stageProp`이 있고 모션 축소가 아닐 때만 있다. 게임을 나가면 0으로 돌아간다. */
  stageProp?: { sprites: number; textures: number }
  /** 얼림 무대의 지금 상태. 얼림 팩에만 있다. 라운드가 끝나면 `caps`·`tweens`·`shardSets`는 0으로 돌아와야 한다. */
  frost?: { caps: number; pooled: number; tweens: number; shardSets: number }
  /** 장난감 상자 무대. 회전 연쇄 팩만 있다. 스핀이 끝나면 `sprites`·`glows`·`timelines`는 0으로 돌아와야 한다. */
  toyBox?: { sprites: number; pooled: number; glows: number; timelines: number }
  /**
   * 코인 리스핀 무대의 지금 상태. 코인 리스핀이 없는 팩에는 없다.
   * 라운드를 여러 번 돌려도 `coinFaces`는 상한(64) 아래에, `tentaclesCreated`는 5 이하에 머물고 `liveTweens`는 0으로 돌아와야 한다.
   */
  /** 정원 장면의 지금 상태. 정원 팩만 있다. 스핀이 끝나면 `covers`·`glows`·`liveTweens`는 0으로 돌아와야 한다. */
  garden?: { covers: number; badges: number; glows: number; liveTweens: number; seeds: number }
  /** 프레임 위 제목 그림. 테마에 그림이 있을 때만 있다. 자리가 모자라 숨겼으면 `shown: false`. */
  titleLogo?: { shown: boolean; width: number; height: number }
  /**
   * 핀 판 장면(marble-arcade)의 지금 상태. 핀 판 팩만 있다. 판이 끝나면 `liveTweens`는 0으로 돌아오고,
   * 판을 여러 번 돌려도 `marblesCreated`·`textsCreated`는 늘지 않아야 한다(풀 재사용).
   */
  pegBoard?: {
    marblesLive: number
    marblesCreated: number
    textsLive: number
    textsCreated: number
    medalsLive: number
    liveTweens: number
    lit: number
  }
  /**
   * 카드 공개 모드의 지금 상태. 카드 판에만 있다. `size`(카드 텍스처)는 상한 `max`(32) 아래, `held`는 칸 수(35) 이하,
   * 딜이 끝나면 `ticking`·`squeeze`는 false다. 금테 덮개는 풀(`goldCreated` ≤ 25)에서 돌려 쓴다.
   */
  cards?: {
    size: number
    live: number
    created: number
    evicted: number
    max: number
    pixels: number
    held: number
    gold: number
    goldPooled: number
    goldCreated: number
    ticking: boolean
    squeeze: boolean
  }
  respin?: {
    /** 지금 캐시에 든 코인 얼굴 장수. */
    coinFaces: number
    /** 촉수 풀이 지금까지 만든 수. 최대 동시 사용량 = 상한(5). */
    tentaclesCreated: number
    tentaclesLive: number
    /** 화면에 나가 있는 광채·반짝이·날아가는 코인. */
    fxLive: number
    /** 아직 살아 있는 리스핀 타임라인·트윈. 라운드가 끝나면 0이어야 한다. */
    liveTweens: number
  }
}

const EMPTY_POOL: PoolStats = {
  free: 0,
  live: 0,
  created: 0,
  acquired: 0,
  reused: 0,
  discarded: 0,
  hitRate: 0,
}

const EMPTY_TEXTURES: TextureRegistrySnapshot = {
  owned: 0,
  cached: 0,
  live: 0,
  idle: 0,
  evicted: 0,
  capacity: 0,
}

/**
 * 아직 렌더러가 없을 때 돌려주는 빈 진단.
 * 호출 측이 null을 다루지 않게 하려는 것이다 — 초기화 전에는 "전부 0"이 사실이다.
 */
export function emptyDiagnostics(): RendererDiagnostics {
  return {
    pools: {
      mutation: { ...EMPTY_POOL },
      sheetSprites: { ...EMPTY_POOL },
      symbolFx: { ...EMPTY_POOL },
      particles: { ...EMPTY_POOL },
    },
    sheetSpriteKeys: 0,
    particleBudget: { inUse: 0, capacity: 0, free: 0 },
    textures: { owned: { ...EMPTY_TEXTURES }, sheets: { ...EMPTY_TEXTURES } },
  }
}

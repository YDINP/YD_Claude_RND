/**
 * 테마 그림(심볼·배경·프레임·프리스핀 배경·제목 그림)의 전역 캐시 수명 장부. 순수 데이터 구조다.
 *
 * 왜 필요한가: 이 그림들은 Pixi `Assets.load`의 전역 캐시가 쥐고 있어서 렌더러를 내려도 풀리지 않는다.
 * 게임을 옮길수록 해독된 그림(게임당 20~30MB)이 렌더러 프로세스에 쌓여 헤드리스 탭이 죽었다(POLISH_SPEC R1).
 *
 * 규칙: 수명은 «지금 누가 쓰는가»를 따른다.
 * - `retain(url)`: 렌더러가 그림을 쓰기 시작할 때. 같은 URL을 여러 렌더러가 잡으면 참조 수가 오른다.
 * - `release(url)`: 렌더러가 내려갈 때. 참조가 0이 되면 바로 버리지 않고 «놀고 있는» 줄 끝에 선다 —
 *   곧 같은 게임에 다시 들어오면 받지 않고 그대로 쓴다.
 * - 놀고 있는 그림의 바이트 합이 상한(기본 96MB, 대략 직전 3게임)을 넘으면 가장 오래 논 것부터 `unload`한다.
 *
 * 실제로 내리는 일(Pixi `Assets.unload`)은 밖에서 받는다. 그래서 이 모듈은 Pixi 없이 단위 테스트된다.
 */

/** 놀고 있는 그림 바이트 합의 기본 상한. */
export const THEME_ASSET_IDLE_BUDGET_BYTES = 96 * 1024 * 1024

export interface ThemeAssetCacheOptions {
  /** 놀고 있는(참조 0) 그림의 바이트 합 상한. 넘으면 오래 논 것부터 내린다. */
  idleBudgetBytes?: number
  /** 그림 하나를 실제로 내린다(Pixi `Assets.unload`). */
  unload: (url: string) => void
}

/** 진단 패널·memory-smoke가 그대로 싣는 읽기 전용 사진. */
export interface ThemeAssetCacheSnapshot {
  /** 장부에 든 URL 수(쓰는 중 + 노는 중). */
  urls: number
  /** 지금 누군가 쓰는 그림의 바이트 합. */
  liveBytes: number
  /** 놀고 있는 그림의 바이트 합(상한 아래로 유지된다). */
  idleBytes: number
  /** 지금까지 내린 누적 수. */
  evicted: number
  budget: number
}

interface Entry {
  refs: number
  bytes: number
}

export class ThemeAssetCache {
  private readonly entries = new Map<string, Entry>()
  /** 참조가 0인 URL. 삽입 순서 = 놓인 순서라 맨 앞이 가장 오래 논 것이다. */
  private readonly idle = new Set<string>()
  private readonly budget: number
  private readonly unload: (url: string) => void
  private idleBytes = 0
  private liveBytes = 0
  private evictedCount = 0

  constructor(options: ThemeAssetCacheOptions) {
    this.budget = Math.max(0, options.idleBudgetBytes ?? THEME_ASSET_IDLE_BUDGET_BYTES)
    this.unload = options.unload
  }

  /** 그림을 쓰기 시작한다. 받기 **전에** 불러 두면 받는 동안 축출되지 않는다. 바이트는 모르면 0, 나중에 `measure`. */
  retain(url: string, bytes = 0): void {
    const entry = this.entries.get(url)
    if (entry === undefined) {
      this.entries.set(url, { refs: 1, bytes })
      this.liveBytes += bytes
      return
    }
    if (entry.refs === 0) {
      this.idle.delete(url)
      this.idleBytes -= entry.bytes
      this.liveBytes += entry.bytes
    }
    entry.refs += 1
    if (bytes > entry.bytes) this.measure(url, bytes)
  }

  /** 받은 뒤에 안 크기를 적는다(해독 크기 = 가로 × 세로 × 4). */
  measure(url: string, bytes: number): void {
    const entry = this.entries.get(url)
    if (entry === undefined || bytes === entry.bytes) return
    const delta = bytes - entry.bytes
    entry.bytes = bytes
    if (entry.refs > 0) this.liveBytes += delta
    else {
      this.idleBytes += delta
      this.evictOverflow()
    }
  }

  /** 그림을 다 썼다. 모르는 URL이면 아무 일도 없다. */
  release(url: string): void {
    const entry = this.entries.get(url)
    if (entry === undefined || entry.refs === 0) return
    entry.refs -= 1
    if (entry.refs > 0) return
    this.liveBytes -= entry.bytes
    this.idleBytes += entry.bytes
    this.idle.add(url)
    this.evictOverflow()
  }

  /** 지금 참조 수. 장부에 없으면 0. */
  refCountOf(url: string): number {
    return this.entries.get(url)?.refs ?? 0
  }

  has(url: string): boolean {
    return this.entries.has(url)
  }

  get snapshot(): ThemeAssetCacheSnapshot {
    return {
      urls: this.entries.size,
      liveBytes: this.liveBytes,
      idleBytes: this.idleBytes,
      evicted: this.evictedCount,
      budget: this.budget,
    }
  }

  /** 놀고 있는 것을 전부 내린다(테스트·화면 이탈 정리). 쓰는 중인 것은 건드리지 않는다. */
  flushIdle(): void {
    for (const url of [...this.idle]) this.evict(url)
  }

  private evictOverflow(): void {
    while (this.idleBytes > this.budget) {
      const oldest = firstOf(this.idle)
      if (oldest === null) return
      this.evict(oldest)
    }
  }

  private evict(url: string): void {
    const entry = this.entries.get(url)
    if (entry === undefined || entry.refs > 0) return
    this.idle.delete(url)
    this.entries.delete(url)
    this.idleBytes -= entry.bytes
    this.evictedCount += 1
    try {
      this.unload(url)
    } catch {
      // 내리기 실패가 장부 정리를 막지 않는다.
    }
  }
}

function firstOf(set: ReadonlySet<string>): string | null {
  for (const item of set) return item
  return null
}

/**
 * 참조 수 + LRU 상한 캐시(카드 앞면 텍스처용). 그리기·해제는 주입받아 순수하게 테스트한다.
 *
 * - `acquire(key)`: 있으면 참조 +1, 없으면 그려서 참조 1. 쓰는 동안은 절대 밀려나지 않는다.
 * - `release(key)`: 참조 −1. 0이 되면 «쉬는» 목록 맨 뒤로 간다(곧 다시 쓰이면 그대로 살아난다).
 * - 전체 수가 상한을 넘으면 쉬는 것 중 가장 오래된 것부터 해제한다. 전부 쓰는 중이면 잠시 상한을 넘는다
 *   (쓰고 있는 텍스처를 파괴하느니 그쪽이 낫다).
 * - `clear()`: 리사이즈·해제 때 전부 해제하고 장부를 비운다(참조를 쥔 쪽은 다시 `acquire`해야 한다).
 */
export interface RefCountLruStats {
  /** 지금 들고 있는 장수(쓰는 중 + 쉬는 중). */
  size: number
  /** 참조가 남은 장수. */
  live: number
  created: number
  evicted: number
  max: number
}

export class RefCountLru<V> {
  private readonly entries = new Map<string, { value: V; refs: number }>()
  /** 참조가 0인 키. 삽입 순서가 곧 놓인 순서다(맨 앞이 가장 오래된 후보). */
  private readonly idle = new Set<string>()
  private created = 0
  private evicted = 0

  constructor(
    private readonly create: (key: string) => V,
    private readonly dispose: (value: V) => void,
    readonly max: number,
  ) {}

  acquire(key: string): V {
    const entry = this.entries.get(key)
    if (entry !== undefined) {
      entry.refs += 1
      this.idle.delete(key)
      return entry.value
    }
    const value = this.create(key)
    this.entries.set(key, { value, refs: 1 })
    this.created += 1
    this.evictOverflow()
    return value
  }

  /** 참조 없이 들여다본다(없으면 undefined). */
  peek(key: string): V | undefined {
    return this.entries.get(key)?.value
  }

  release(key: string): void {
    const entry = this.entries.get(key)
    if (entry === undefined || entry.refs <= 0) return
    entry.refs -= 1
    if (entry.refs === 0) {
      this.idle.delete(key)
      this.idle.add(key)
      this.evictOverflow()
    }
  }

  clear(): void {
    for (const entry of this.entries.values()) this.dispose(entry.value)
    this.entries.clear()
    this.idle.clear()
  }

  get stats(): RefCountLruStats {
    let live = 0
    for (const entry of this.entries.values()) if (entry.refs > 0) live += 1
    return { size: this.entries.size, live, created: this.created, evicted: this.evicted, max: this.max }
  }

  private evictOverflow(): void {
    while (this.entries.size > this.max) {
      const oldest = this.idle.values().next()
      if (oldest.done === true) return
      const key = oldest.value
      this.idle.delete(key)
      const entry = this.entries.get(key)
      this.entries.delete(key)
      if (entry !== undefined) this.dispose(entry.value)
      this.evicted += 1
    }
  }
}

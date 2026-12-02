import { describe, expect, it } from 'vitest'
import { RefCountLru } from './refCountLru.js'

function fakeCache(max: number): { cache: RefCountLru<{ key: string; disposed: boolean }>; disposed: string[] } {
  const disposed: string[] = []
  const cache = new RefCountLru(
    (key) => ({ key, disposed: false }),
    (value) => {
      value.disposed = true
      disposed.push(value.key)
    },
    max,
  )
  return { cache, disposed }
}

describe('RefCountLru — 카드 앞면 텍스처 수명', () => {
  it('같은 키는 한 번만 그리고 참조를 센다', () => {
    const { cache } = fakeCache(4)
    const a = cache.acquire('a')
    expect(cache.acquire('a')).toBe(a)
    expect(cache.stats).toMatchObject({ size: 1, live: 1, created: 1 })
  })

  it('쓰는 동안에는 상한을 넘어도 밀어내지 않는다', () => {
    const { cache, disposed } = fakeCache(2)
    cache.acquire('a')
    cache.acquire('b')
    cache.acquire('c')
    expect(disposed).toEqual([])
    expect(cache.stats.size).toBe(3)
  })

  it('놓인 것 중 가장 오래된 것부터 밀어낸다', () => {
    const { cache, disposed } = fakeCache(2)
    cache.acquire('a')
    cache.acquire('b')
    cache.release('a')
    cache.release('b')
    cache.acquire('c')
    expect(disposed).toEqual(['a'])
    expect(cache.stats).toMatchObject({ size: 2, evicted: 1 })
  })

  it('놓였다가 다시 쓰이면 살아난다', () => {
    const { cache, disposed } = fakeCache(2)
    const a = cache.acquire('a')
    cache.release('a')
    expect(cache.acquire('a')).toBe(a)
    expect(disposed).toEqual([])
  })

  it('판 25장 + 여유를 돌려도 상한 32 아래에서 머문다', () => {
    const { cache } = fakeCache(32)
    const held: string[] = []
    for (let deal = 0; deal < 40; deal += 1) {
      for (const key of held) cache.release(key)
      held.length = 0
      for (let cell = 0; cell < 25; cell += 1) {
        const key = `c${(deal * 7 + cell * 3) % 53}`
        cache.acquire(key)
        held.push(key)
      }
      expect(cache.stats.size).toBeLessThanOrEqual(32)
    }
    for (const key of held) cache.release(key)
    expect(cache.stats.live).toBe(0)
  })

  it('clear는 전부 해제하고 장부를 비운다', () => {
    const { cache, disposed } = fakeCache(4)
    cache.acquire('a')
    cache.acquire('b')
    cache.release('b')
    cache.clear()
    expect(disposed.sort()).toEqual(['a', 'b'])
    expect(cache.stats.size).toBe(0)
    cache.release('a')
    expect(cache.stats.size).toBe(0)
  })
})

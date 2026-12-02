import { describe, expect, it } from 'vitest'
import { THEME_ASSET_IDLE_BUDGET_BYTES, ThemeAssetCache } from './themeAssetCache.js'

const MB = 1024 * 1024

function cache(budget = 50 * MB) {
  const unloaded: string[] = []
  const c = new ThemeAssetCache({ idleBudgetBytes: budget, unload: (url) => unloaded.push(url) })
  return { c, unloaded }
}

describe('ThemeAssetCache', () => {
  it('기본 상한은 96MB', () => {
    expect(THEME_ASSET_IDLE_BUDGET_BYTES).toBe(96 * MB)
    expect(new ThemeAssetCache({ unload: () => undefined }).snapshot.budget).toBe(96 * MB)
  })

  it('참조 수를 세고, 마지막 사용자가 놓아야 놀고 있는 줄로 간다', () => {
    const { c, unloaded } = cache()
    c.retain('a', 10 * MB)
    c.retain('a', 10 * MB)
    expect(c.refCountOf('a')).toBe(2)
    c.release('a')
    expect(c.snapshot).toMatchObject({ liveBytes: 10 * MB, idleBytes: 0 })
    c.release('a')
    expect(c.snapshot).toMatchObject({ liveBytes: 0, idleBytes: 10 * MB, urls: 1 })
    expect(unloaded).toEqual([])
  })

  it('놀고 있는 바이트가 상한을 넘으면 가장 오래 논 것부터 내린다', () => {
    const { c, unloaded } = cache(25 * MB)
    for (const url of ['g1', 'g2', 'g3']) c.retain(url, 10 * MB)
    c.release('g1')
    c.release('g2')
    expect(unloaded).toEqual([])
    c.release('g3')
    expect(unloaded).toEqual(['g1'])
    expect(c.snapshot).toMatchObject({ idleBytes: 20 * MB, evicted: 1, urls: 2 })
    expect(c.has('g1')).toBe(false)
  })

  it('다시 잡으면(재진입) 받지 않고 그대로 쓴다 — 놀던 줄에서 빠지고 축출 후보가 아니다', () => {
    const { c, unloaded } = cache(15 * MB)
    c.retain('a', 10 * MB)
    c.release('a')
    c.retain('a')
    expect(c.refCountOf('a')).toBe(1)
    expect(c.snapshot).toMatchObject({ liveBytes: 10 * MB, idleBytes: 0 })
    c.retain('b', 10 * MB)
    c.release('b')
    expect(unloaded).toEqual([])
  })

  it('쓰는 중인 것은 상한을 넘어도 내리지 않는다', () => {
    const { c, unloaded } = cache(0)
    c.retain('a', 10 * MB)
    c.retain('b', 10 * MB)
    c.release('b')
    expect(unloaded).toEqual(['b'])
    expect(c.has('a')).toBe(true)
  })

  it('받기 전에 잡고(bytes 0) 받은 뒤 measure로 크기를 적는다', () => {
    const { c, unloaded } = cache(5 * MB)
    c.retain('a')
    c.measure('a', 8 * MB)
    expect(c.snapshot.liveBytes).toBe(8 * MB)
    c.release('a')
    expect(unloaded).toEqual(['a'])
  })

  it('놓인 순서가 축출 순서다(늦게 놓은 것이 오래 남는다)', () => {
    const { c, unloaded } = cache(10 * MB)
    for (const url of ['a', 'b', 'c']) c.retain(url, 6 * MB)
    c.release('b')
    c.release('a')
    expect(unloaded).toEqual(['b'])
    c.release('c')
    expect(unloaded).toEqual(['b', 'a'])
  })

  it('모르는 URL을 놓거나 두 번 놓아도 장부가 깨지지 않는다', () => {
    const { c } = cache()
    c.release('nope')
    c.retain('a', MB)
    c.release('a')
    c.release('a')
    expect(c.snapshot).toMatchObject({ liveBytes: 0, idleBytes: MB })
  })

  it('flushIdle은 놀고 있는 것만 전부 내린다', () => {
    const { c, unloaded } = cache()
    c.retain('live', MB)
    c.retain('idle', MB)
    c.release('idle')
    c.flushIdle()
    expect(unloaded).toEqual(['idle'])
    expect(c.has('live')).toBe(true)
  })
})

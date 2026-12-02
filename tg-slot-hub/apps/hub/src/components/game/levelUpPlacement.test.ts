import { describe, expect, it } from 'vitest'
import { levelUpPlacement } from './levelUpPlacement'

describe('levelUpPlacement', () => {
  it('창 윗변 위가 64px 이상 비어 있으면 창 바로 위(무대 모드)', () => {
    expect(levelUpPlacement({ windowTop: 64 })).toEqual({ mode: 'stage', top: 0 })
    expect(levelUpPlacement({ windowTop: 72 })).toEqual({ mode: 'stage', top: 8 })
    expect(levelUpPlacement({ windowTop: 209 })).toEqual({ mode: 'stage', top: 145 })
  })

  it('63px 이하면 상단바 모드', () => {
    expect(levelUpPlacement({ windowTop: 63 })).toEqual({ mode: 'bar' })
    expect(levelUpPlacement({ windowTop: 0 })).toEqual({ mode: 'bar' })
  })

  it('창 위치를 모르면 릴을 가리지 않는 상단바 모드', () => {
    expect(levelUpPlacement({ windowTop: null })).toEqual({ mode: 'bar' })
    expect(levelUpPlacement({ windowTop: Number.NaN })).toEqual({ mode: 'bar' })
  })
})

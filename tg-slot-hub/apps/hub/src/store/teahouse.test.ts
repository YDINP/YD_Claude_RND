import { describe, expect, it } from 'vitest'
import { EMPTY_TEAHOUSE_VIEW, isDealEvent, reduceTeaHouse, type TeaHouseView } from './teahouse'
import { dealMarkKey } from '../lib/dealDirector'

describe('reduceTeaHouse — 족보 띠 상태', () => {
  it('줄 완성 표식마다 그 족보 칸이 켜지고 개수가 쌓인다', () => {
    let view: TeaHouseView = EMPTY_TEAHOUSE_VIEW
    view = reduceTeaHouse(view, { type: 'dealMark', key: dealMarkKey(0, 'trips'), afterIndex: 4 })
    view = reduceTeaHouse(view, { type: 'dealMark', key: dealMarkKey(7, 'trips'), afterIndex: 22 })
    view = reduceTeaHouse(view, { type: 'dealMark', key: dealMarkKey(10, 'flush'), afterIndex: 24 })
    expect(view.lit).toEqual({ trips: 2, flush: 1 })
    expect(view.pop?.hand).toBe('flush')
  })

  it('엎기 물결(새 딜)이 오면 비운다', () => {
    let view = reduceTeaHouse(EMPTY_TEAHOUSE_VIEW, { type: 'dealMark', key: dealMarkKey(1, 'quads'), afterIndex: 9 })
    view = reduceTeaHouse(view, { type: 'dealFlip', phase: 'face', index: 3, cell: 3, gold: true })
    view = reduceTeaHouse(view, { type: 'dealFlip', phase: 'cover', index: -1, cell: -1, gold: false })
    expect(view.lit).toEqual({})
    expect(view.goldSeen).toBe(0)
  })

  it('금테 공개 수·감속·천천히 열기 상태', () => {
    let view = reduceTeaHouse(EMPTY_TEAHOUSE_VIEW, { type: 'dealFlip', phase: 'face', index: 3, cell: 3, gold: true })
    view = reduceTeaHouse(view, { type: 'dealTease', phase: 'start', kind: 'scatter', durationMs: 900 })
    expect(view).toMatchObject({ goldSeen: 1, scatterTease: true })
    view = reduceTeaHouse(view, { type: 'dealTease', phase: 'end', kind: 'scatter', outcome: 'miss' })
    view = reduceTeaHouse(view, { type: 'dealSqueeze', phase: 'start' })
    expect(view).toMatchObject({ scatterTease: false, squeezing: true })
    view = reduceTeaHouse(view, { type: 'dealSqueeze', phase: 'end' })
    expect(view.squeezing).toBe(false)
  })

  it('카드 이벤트만 받는다', () => {
    expect(isDealEvent({ type: 'spinEnd' })).toBe(false)
    expect(isDealEvent({ type: 'dealSqueeze', phase: 'suit' })).toBe(true)
  })
})

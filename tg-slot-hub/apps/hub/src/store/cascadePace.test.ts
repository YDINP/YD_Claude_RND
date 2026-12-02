import { describe, expect, it } from 'vitest'
import type { SpinResponse } from '@tgslot/shared'
import { buildSpinToOptions, cascadePaceFor, CASCADE_PACE_FREE_SPIN, CASCADE_PACE_UNDER_BET, CASCADE_PACE_UNDER_BET_MULTI } from './game'

// 공통 개선(polish) laneB · T5: 베팅 미만 연쇄 판·연쇄 프리스핀의 강조·낙하 리듬. 표시 전용이라 결과는 그대로다.
const cascadeStep = { index: 0, wins: [], removed: [[0, 0]] as [number, number][], refill: [['bar']], multiplier: 1, stepWin: 0 }

function response(overrides: Partial<SpinResponse> = {}): SpinResponse {
  return {
    roundId: 'r0',
    stops: [0, 0, 0],
    grid: [['seven', 'seven', 'seven']],
    wins: [],
    totalBet: 40,
    totalWin: 0,
    wallet: { coins: 990, gems: 0 },
    seedHash: 'hash',
    nonce: 0,
    jackpot: 0,
    isFreeSpin: false,
    features: [],
    freeSpins: null,
    mutations: [],
    ...overrides,
  }
}

describe('cascadePaceFor', () => {
  it('연쇄 단계가 없으면 undefined(옵션을 넣지 않는다)', () => {
    expect(cascadePaceFor(response({ totalWin: 24 }))).toBeUndefined()
    expect(cascadePaceFor(response({ isFreeSpin: true, totalWin: 24 }))).toBeUndefined()
  })

  it('베팅 미만 연쇄 판은 0.5', () => {
    expect(cascadePaceFor(response({ cascades: [cascadeStep], totalWin: 24 }))).toBe(CASCADE_PACE_UNDER_BET)
  })

  it('베팅 미만인데 연쇄가 두 단 이상이면 렌더러 하한 0.4', () => {
    expect(cascadePaceFor(response({ cascades: [cascadeStep, { ...cascadeStep, index: 1 }], totalWin: 24 }))).toBe(CASCADE_PACE_UNDER_BET_MULTI)
    expect(cascadePaceFor(response({ cascades: [cascadeStep, { ...cascadeStep, index: 1 }], isFreeSpin: true, totalWin: 24 }))).toBe(CASCADE_PACE_UNDER_BET_MULTI)
  })

  it('베팅 이상·꽝 연쇄 판은 그대로(undefined)', () => {
    expect(cascadePaceFor(response({ cascades: [cascadeStep], totalWin: 40 }))).toBeUndefined()
    expect(cascadePaceFor(response({ cascades: [cascadeStep], totalWin: 400 }))).toBeUndefined()
    expect(cascadePaceFor(response({ cascades: [cascadeStep], totalWin: 0 }))).toBeUndefined()
  })

  it('연쇄 프리스핀은 0.7, 프리스핀이면서 베팅 미만이면 작은 값 0.5', () => {
    expect(cascadePaceFor(response({ cascades: [cascadeStep], isFreeSpin: true, totalWin: 400 }))).toBe(CASCADE_PACE_FREE_SPIN)
    expect(cascadePaceFor(response({ cascades: [cascadeStep], isFreeSpin: true, totalWin: 0 }))).toBe(CASCADE_PACE_FREE_SPIN)
    expect(cascadePaceFor(response({ cascades: [cascadeStep], isFreeSpin: true, totalWin: 10 }))).toBe(CASCADE_PACE_UNDER_BET)
  })

  it('정원 단계(garden 피처)도 같은 규칙', () => {
    const garden = { type: 'garden' } as unknown as SpinResponse['features'][number]
    expect(cascadePaceFor(response({ features: [garden], totalWin: 24 }))).toBe(CASCADE_PACE_UNDER_BET)
  })
})

describe('buildSpinToOptions — cascadePace', () => {
  it('베팅 미만 연쇄 판에 cascadePace 0.5를 싣는다', () => {
    expect(buildSpinToOptions(response({ cascades: [cascadeStep], totalWin: 24 }))?.cascadePace).toBe(0.5)
  })

  it('보통 연쇄 판은 키가 없다(기존 옵션 모양 그대로)', () => {
    expect(buildSpinToOptions(response({ cascades: [cascadeStep], finalGrid: [['bar', 'bar', 'bar']] }))).toEqual({
      cascades: [cascadeStep],
      finalGrid: [['bar', 'bar', 'bar']],
    })
  })

  it('아무것도 없는 판은 여전히 undefined', () => {
    expect(buildSpinToOptions(response({ totalWin: 24 }))).toBeUndefined()
  })
})

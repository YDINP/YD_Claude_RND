import { describe, expect, it } from 'vitest'
import type { SpinResponse } from '@tgslot/shared'
import { buildSpinToOptions } from './game'

const drop = {
  type: 'marbleDrop' as const,
  litBefore: [3, 7],
  litNew: [12, 0, 40],
  marbles: [
    { star: false, path: 0, bin: 0, goldRows: [0], multiplier: 2, win: 960 },
    { star: true, path: 1023, bin: 10, goldRows: [], multiplier: 1, win: 480 },
  ],
  stars: 1,
  win: 1440,
  falls: true,
}

function response(features: SpinResponse['features']): SpinResponse {
  return {
    roundId: 'r1',
    stops: [0, 1023],
    grid: [['marble', 'star']],
    gridBefore: [['marble', 'star']],
    wins: [],
    totalWin: 1440,
    totalBet: 30,
    balance: 1000,
    isFreeSpin: true,
    features,
    mutations: [],
    seedHash: 'h',
    nonce: 1,
  } as unknown as SpinResponse
}

describe('핀 판 spinTo 옵션', () => {
  it('marbleDrop 피처를 그대로 pegDrop으로 넘기고 릴 옵션(gridBefore·fast)은 싣지 않는다', () => {
    const options = buildSpinToOptions(response([drop]))
    expect(options).toEqual({
      pegDrop: {
        litBefore: drop.litBefore,
        litNew: drop.litNew,
        marbles: drop.marbles,
        stars: drop.stars,
        win: drop.win,
        falls: drop.falls,
      },
    })
  })

  it('marbleDrop이 없는 응답은 기존 경로 그대로다', () => {
    const options = buildSpinToOptions({ ...response([]), isFreeSpin: false, gridBefore: undefined } as unknown as SpinResponse)
    expect(options).toBeUndefined()
  })
})

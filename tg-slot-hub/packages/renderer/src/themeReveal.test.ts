import { describe, expect, it } from 'vitest'
import { parseTheme } from './theme.js'
import { scatterPositions } from './features.js'
import { winLineEvent } from './presentation.js'
import type { FeatureTrigger } from './features.js'

const palette = { frame: '#e0a64b', reelBg: '#1f4a3a', winLine: ['#e0a64b'], text: '#f3e6cc' }
const cardMath = { symbols: [{ id: '2S' }, { id: 'JOKER' }, { id: 'BACK' }] }

describe('parseTheme — 카드 공개 모드', () => {
  it('카드 판은 카드 심볼마다 그림을 요구하지 않고 공개 모드·제목 그림을 실어 준다', () => {
    const theme = parseTheme(
      {
        symbols: {},
        palette,
        props: { 'face-j': 'props/face-j.webp' },
        reveal: { mode: 'flip', back: 'BACK' },
        cardFaces: { faces: { J: 'face-j' } },
        titleLogo: 'title-logo.webp',
      },
      '/games/poker-tea-house',
      { require: cardMath },
    )
    expect(theme.reveal).toEqual({ mode: 'flip', back: 'BACK' })
    expect(theme.cardFaces?.faces?.J).toBe('face-j')
    expect(theme.titleLogo).toBe('/games/poker-tea-house/theme/title-logo.webp')
  })

  it('공개 모드가 없으면 예전처럼 심볼 그림을 요구한다', () => {
    expect(() => parseTheme({ symbols: {}, palette }, '/games/x', { require: cardMath })).toThrow()
  })
})

describe('카드 판 피처·당첨 줄', () => {
  const deal = {
    type: 'cardDeal',
    stage: 0,
    lowRank: 2,
    deckSize: 53,
    multiplier: 1,
    dealIndex: null,
    gold: [
      [1, 0],
      [3, 2],
      [0, 4],
    ],
    hands: new Array(12).fill('pair'),
    jokerAs: new Array(12).fill(null),
    dealWin: 0,
  } as unknown as FeatureTrigger

  it('금테는 프리 딜을 열 때만 스캐터 자리로 짚는다', () => {
    expect(scatterPositions([deal])).toEqual([])
    const opened = [deal, { type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false }] as FeatureTrigger[]
    expect(scatterPositions(opened)).toEqual([
      [1, 0],
      [3, 2],
      [0, 4],
    ])
  })

  it('당첨 줄 이벤트에 줄 번호와 지급 종류를 싣는다(기존 팩은 키가 없다)', () => {
    const context = { index: 0, total: 1, cycle: 0 }
    const hand = winLineEvent(
      { line: -1, symbol: 'fullHouse', count: 5, multiplier: 2.5, win: 50, positions: [[0, 0]], payKind: 'hand', cardLine: 7 },
      context,
    )
    expect(hand).toMatchObject({ payKind: 'hand', cardLine: 7 })
    const plain = winLineEvent({ line: 0, symbol: 'bell', count: 3, multiplier: 5, win: 50, positions: [[0, 1]] }, context)
    expect('payKind' in plain).toBe(false)
    expect('cardLine' in plain).toBe(false)
  })
})

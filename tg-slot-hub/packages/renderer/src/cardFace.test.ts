import { describe, expect, it } from 'vitest'
import {
  cardLayout,
  cardTextureKey,
  coverCrop,
  DEFAULT_SUIT_COLORS,
  parseCardId,
  rankFontFor,
  suitColor,
  suitShape,
} from './cardFace.js'

describe('parseCardId', () => {
  it('숫자·무늬를 읽고 10은 «10»으로 보인다', () => {
    expect(parseCardId('7H', 'BACK')).toMatchObject({ kind: 'number', rank: '7', suit: 'H', face: null })
    expect(parseCardId('TS', 'BACK')).toMatchObject({ kind: 'number', rank: '10', suit: 'S' })
    expect(parseCardId('AC', 'BACK')).toMatchObject({ kind: 'number', rank: 'A', suit: 'C' })
  })

  it('인물·조커·뒷면을 가른다', () => {
    expect(parseCardId('QD', 'BACK')).toMatchObject({ kind: 'face', face: 'Q', suit: 'D' })
    expect(parseCardId('JOKER', 'BACK').kind).toBe('joker')
    expect(parseCardId('BACK', 'BACK').kind).toBe('back')
    expect(parseCardId('ZZZZ', 'BACK').kind).toBe('unknown')
  })

  it('52장 전부 숫자 또는 인물로 읽힌다', () => {
    let count = 0
    for (const rank of '23456789TJQKA') {
      for (const suit of 'SHDC') {
        const spec = parseCardId(`${rank}${suit}`, 'BACK')
        expect(spec.kind === 'number' || spec.kind === 'face').toBe(true)
        count += 1
      }
    }
    expect(count).toBe(52)
  })
})

describe('cardLayout — 판독 하한', () => {
  it('390px 칸(64~68px)에서 카드 폭 0.86, 숫자 ≥ 18px', () => {
    for (const cell of [64, 66, 68]) {
      const layout = cardLayout(cell)
      expect(layout.card.w).toBe(Math.round(cell * 0.86))
      expect(layout.rankFont).toBeGreaterThanOrEqual(18)
      expect(rankFontFor(layout, '10')).toBeGreaterThanOrEqual(17)
    }
    const at68 = cardLayout(68)
    expect(at68.rankFont).toBe(22)
    expect(at68.smallSuit.w).toBe(14)
    expect(at68.bigSuit.w).toBe(28)
  })

  it('카드·무늬·그림 창이 칸 안에 들어간다', () => {
    for (const cell of [64, 72, 136, 158]) {
      const layout = cardLayout(cell)
      for (const box of [layout.card, layout.smallSuit, layout.bigSuit, layout.window, layout.cornerTab]) {
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.y).toBeGreaterThanOrEqual(0)
        expect(box.x + box.w).toBeLessThanOrEqual(cell)
        expect(box.y + box.h).toBeLessThanOrEqual(cell)
      }
      // 큰 무늬는 작은 무늬와 겹치지 않는다(가로로 비켜 선다).
      expect(layout.bigSuit.x).toBeGreaterThanOrEqual(layout.smallSuit.x + layout.smallSuit.w)
    }
  })

  it('인물 카드 받침은 그림 창 왼쪽 위 귀퉁이만 덮는다(얼굴을 비운다)', () => {
    for (const cell of [64, 68, 72, 136]) {
      const { window, cornerTab, faceIndex } = cardLayout(cell)
      expect(cornerTab.w).toBeLessThanOrEqual(window.w * 0.5)
      expect(cornerTab.h).toBeLessThanOrEqual(window.h * 0.3)
      expect(faceIndex.rankFont).toBeGreaterThanOrEqual(13)
      // 숫자·작은 무늬가 받침 안에 든다.
      expect(faceIndex.smallSuit.x + faceIndex.smallSuit.w).toBeLessThanOrEqual(cornerTab.x + cornerTab.w)
      expect(faceIndex.smallSuit.y + faceIndex.smallSuit.h).toBeLessThanOrEqual(cornerTab.y + cornerTab.h)
    }
  })
})

describe('무늬·색·자르기', () => {
  it('무늬 4개 모두 단위 상자 안의 명령이다', () => {
    for (const suit of ['S', 'H', 'D', 'C'] as const) {
      const ops = suitShape(suit)
      expect(ops.length).toBeGreaterThan(2)
      for (const op of ops) {
        if (op.op === 'Z') continue
        expect(op.x).toBeGreaterThanOrEqual(0)
        expect(op.x).toBeLessThanOrEqual(1)
        expect(op.y).toBeGreaterThanOrEqual(0)
        expect(op.y).toBeLessThanOrEqual(1)
      }
    }
  })

  it('테마 색이 있으면 그 색, 없으면 기본 4색', () => {
    expect(suitColor('H', undefined)).toBe(DEFAULT_SUIT_COLORS.H)
    expect(suitColor('H', { suitColors: { H: '#ff0000' } })).toBe('#ff0000')
    expect(new Set(Object.values(DEFAULT_SUIT_COLORS)).size).toBe(4)
  })

  it('덮기 자르기는 위쪽 정렬로 창 비율을 지킨다', () => {
    const crop = coverCrop(384, 576, { w: 50, h: 60 })
    expect(crop.y).toBe(0)
    expect(crop.w / crop.h).toBeCloseTo(50 / 60)
    expect(crop.w).toBeLessThanOrEqual(384)
    expect(crop.h).toBeLessThanOrEqual(576)
  })

  it('캐시 키는 카드와 픽셀 크기로 갈린다', () => {
    expect(cardTextureKey('7H', 136)).not.toBe(cardTextureKey('7H', 144))
  })
})

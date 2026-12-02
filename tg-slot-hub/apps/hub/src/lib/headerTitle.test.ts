import { describe, expect, it } from 'vitest'
import { headerTitleRank, pickHeaderTitle } from './headerTitle'

/** 글자 하나가 px의 정확히 1배 폭인 가짜 측정기. */
const measure = (text: string, px: number): number => text.length * px

describe('pickHeaderTitle', () => {
  it('전체 이름이 16px에 들어가면 16px 전체 이름', () => {
    expect(pickHeaderTitle({ full: '클래식 777', availablePx: 200, measure })).toEqual({
      text: '클래식 777',
      fontPx: 16,
      ellipsis: false,
    })
  })

  it('전체 이름은 16 → 15 → 14px 순으로 줄여 본다', () => {
    // 7글자: 16px=112, 15px=105, 14px=98
    expect(pickHeaderTitle({ full: '클래식 777', availablePx: 105, measure }).fontPx).toBe(15)
    expect(pickHeaderTitle({ full: '클래식 777', availablePx: 98, measure }).fontPx).toBe(14)
  })

  it('전체가 14px에도 안 들어가면 짧은 이름으로 바꾼다(16 → 12px)', () => {
    const r = pickHeaderTitle({ full: '로열 다이아몬드 777', short: '로열 777', availablePx: 90, measure })
    expect(r).toEqual({ text: '로열 777', fontPx: 15, ellipsis: false })
  })

  it('짧은 이름은 들어가는 가장 큰 크기를 고른다', () => {
    // 5글자: 16=80, 15=75, 14=70, 13=65, 12=60
    expect(pickHeaderTitle({ full: '아주 긴 전체 이름이에요', short: '보안관 한', availablePx: 70, measure })).toMatchObject({
      text: '보안관 한',
      fontPx: 14,
    })
  })

  it('짧은 이름 12px에도 안 들어가면 12px 말줄임', () => {
    const r = pickHeaderTitle({ full: '아주 긴 전체 이름이에요', short: '얼음 궁전', availablePx: 20, measure })
    expect(r).toEqual({ text: '얼음 궁전', fontPx: 12, ellipsis: true })
  })

  it('짧은 이름이 없으면 전체 이름을 12px 말줄임으로', () => {
    expect(pickHeaderTitle({ full: '아주 긴 전체 이름이에요', availablePx: 20, measure })).toEqual({
      text: '아주 긴 전체 이름이에요',
      fontPx: 12,
      ellipsis: true,
    })
  })
})

describe('headerTitleRank', () => {
  it('전체 16 < 15 < 14 < 짧은 이름 < 말줄임 순으로 커진다(제목 칸이 줄 때는 큰 쪽으로만 바꾼다)', () => {
    const full = '캔디 클러스터 팝'
    const ranks = [
      { text: full, fontPx: 16, ellipsis: false },
      { text: full, fontPx: 14, ellipsis: false },
      { text: '캔디 팝', fontPx: 16, ellipsis: false },
      { text: '캔디 팝', fontPx: 12, ellipsis: false },
      { text: '캔디 팝', fontPx: 12, ellipsis: true },
    ].map((c) => headerTitleRank(c, full))
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks)
    expect(new Set(ranks).size).toBe(ranks.length)
  })
})

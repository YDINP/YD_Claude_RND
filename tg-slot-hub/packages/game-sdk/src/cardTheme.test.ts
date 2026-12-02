import { describe, expect, it } from 'vitest'
import { ThemeFileSchema, themeAssetRefs } from './theme.js'

const base = {
  symbols: {},
  palette: { frame: '#e0a64b', reelBg: '#1f4a3a', winLine: ['#e0a64b'], text: '#f3e6cc' },
}

describe('theme.json — 카드 판 선택 필드', () => {
  it('reveal·cardFaces·titleLogo를 받는다', () => {
    const parsed = ThemeFileSchema.parse({
      ...base,
      props: { 'face-j': 'props/face-j.webp', 'card-back': 'props/card-back.webp' },
      reveal: { mode: 'flip', back: 'BACK' },
      cardFaces: { faces: { J: 'face-j' }, back: 'card-back', suitColors: { H: '#c8323c' }, paper: '#fbf5e8' },
      titleLogo: 'title-logo.webp',
    })
    expect(parsed.reveal).toEqual({ mode: 'flip', back: 'BACK' })
    expect(parsed.cardFaces?.faces?.J).toBe('face-j')
    expect(themeAssetRefs(parsed).map((ref) => ref.field)).toContain('titleLogo')
  })

  it('모르는 공개 모드·잘못된 색은 거절한다', () => {
    expect(ThemeFileSchema.safeParse({ ...base, reveal: { mode: 'spin', back: 'BACK' } }).success).toBe(false)
    expect(ThemeFileSchema.safeParse({ ...base, cardFaces: { suitColors: { S: 'black' } } }).success).toBe(false)
  })

  it('필드가 없으면 기존 테마 그대로', () => {
    const parsed = ThemeFileSchema.parse(base)
    expect(parsed.reveal).toBeUndefined()
    expect(themeAssetRefs(parsed).some((ref) => ref.field === 'titleLogo')).toBe(false)
  })
})

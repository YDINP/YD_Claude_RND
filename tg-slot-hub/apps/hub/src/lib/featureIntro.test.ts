import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FEATURE_INTRO_STORAGE_KEY,
  featureIntroText,
  hasSeenFeatureIntro,
  markFeatureIntroSeen,
  recordFeatureIntroSeen,
  resetFeatureIntroSession,
  shouldShowFeatureIntro,
} from './featureIntro'

describe('featureIntro 순수 규칙', () => {
  it('사용자·게임별로 한 번만 보인다', () => {
    let seen = {}
    expect(shouldShowFeatureIntro(seen, 'u1', 'aurora')).toBe(true)
    seen = markFeatureIntroSeen(seen, 'u1', 'aurora')
    expect(shouldShowFeatureIntro(seen, 'u1', 'aurora')).toBe(false)
    expect(shouldShowFeatureIntro(seen, 'u1', 'kraken')).toBe(true)
    expect(shouldShowFeatureIntro(seen, 'u2', 'aurora')).toBe(true)
  })

  it('이미 본 게임을 다시 기록해도 같은 객체', () => {
    const seen = markFeatureIntroSeen({}, 'u1', 'g')
    expect(markFeatureIntroSeen(seen, 'u1', 'g')).toBe(seen)
  })

  it('로캘 문장과 폴백', () => {
    const summary = { featureIntro: { ko: '한 줄이에요.', en: 'One line.' } }
    expect(featureIntroText(summary, 'ko')).toBe('한 줄이에요.')
    expect(featureIntroText(summary, 'en')).toBe('One line.')
    expect(featureIntroText({ featureIntro: { ko: '한 줄', en: '' } }, 'en')).toBe('한 줄')
    expect(featureIntroText({}, 'ko')).toBeUndefined()
    expect(featureIntroText(undefined, 'ko')).toBeUndefined()
  })
})

describe('featureIntro 저장', () => {
  beforeEach(() => {
    localStorage.clear()
    resetFeatureIntroSession()
  })
  afterEach(() => vi.restoreAllMocks())

  it('기록하면 새로고침(세션 기억 초기화) 뒤에도 안 보인다', () => {
    expect(hasSeenFeatureIntro('u1', 'aurora')).toBe(false)
    recordFeatureIntroSeen('u1', 'aurora')
    resetFeatureIntroSession()
    expect(hasSeenFeatureIntro('u1', 'aurora')).toBe(true)
    expect(JSON.parse(localStorage.getItem(FEATURE_INTRO_STORAGE_KEY) ?? '{}')).toEqual({ u1: ['aurora'] })
  })

  it('저장소가 막혀 있어도 이번 세션에는 한 번만 보인다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(hasSeenFeatureIntro('u1', 'aurora')).toBe(false)
    recordFeatureIntroSeen('u1', 'aurora')
    expect(hasSeenFeatureIntro('u1', 'aurora')).toBe(true)
  })

  it('깨진 JSON은 «안 봄»으로 본다', () => {
    localStorage.setItem(FEATURE_INTRO_STORAGE_KEY, '{oops')
    expect(hasSeenFeatureIntro('u1', 'aurora')).toBe(false)
  })
})

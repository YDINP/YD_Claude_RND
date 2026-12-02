import { describe, expect, it } from 'vitest'
import { GameManifestSchema, parseGameManifest, toGameSummary } from './manifest.js'

const VALID = {
  id: 'classic-777',
  name: { en: 'Classic 777', ko: '클래식 777' },
  version: '1.0.0',
  thumbnail: '/games/classic-777/thumb.svg',
  status: 'live',
  reels: 3,
  rows: 3,
  lines: 5,
  betLevels: [10, 20, 50, 100, 200, 500],
  rtpTarget: 0.96,
  volatility: 'medium',
  features: ['wild'],
  sort: 0,
}

describe('GameManifestSchema', () => {
  it('올바른 manifest를 통과시킨다', () => {
    const manifest = parseGameManifest(VALID)
    expect(manifest.id).toBe('classic-777')
    expect(manifest.features).toEqual(['wild'])
  })

  it('features와 sort는 기본값을 채운다', () => {
    const { features, sort, ...rest } = VALID
    void features
    void sort
    const manifest = parseGameManifest(rest)
    expect(manifest.features).toEqual([])
    expect(manifest.sort).toBe(0)
  })

  it('status 값이 잘못되면 거부한다', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, status: 'beta' }).success).toBe(false)
  })

  it('volatility 값이 잘못되면 거부한다', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, volatility: 'extreme' }).success).toBe(false)
  })

  it('betLevels가 비어 있으면 거부한다', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, betLevels: [] }).success).toBe(false)
  })

  it('rtpTarget이 1을 넘으면 거부한다', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, rtpTarget: 1.2 }).success).toBe(false)
  })

  it('필수 필드가 없으면 거부한다', () => {
    expect(GameManifestSchema.safeParse({ id: 'x' }).success).toBe(false)
  })
})

describe('toGameSummary', () => {
  it('로비 카드용 요약으로 변환한다', () => {
    expect(toGameSummary(parseGameManifest(VALID))).toEqual({
      id: 'classic-777',
      name: { en: 'Classic 777', ko: '클래식 777' },
      thumbnail: '/games/classic-777/thumb.svg',
      status: 'live',
      reels: 3,
      rows: 3,
      lines: 5,
      minBet: 10,
      maxBet: 500,
      sort: 0,
    })
  })

  it('betLevels 순서가 뒤섞여 있어도 최소/최대를 찾는다', () => {
    const summary = toGameSummary(parseGameManifest({ ...VALID, betLevels: [200, 10, 500, 50] }))
    expect(summary.minBet).toBe(10)
    expect(summary.maxBet).toBe(500)
  })

  it('베팅 후보가 1개면 최소와 최대가 같다', () => {
    const summary = toGameSummary(parseGameManifest({ ...VALID, betLevels: [100] }))
    expect(summary.minBet).toBe(100)
    expect(summary.maxBet).toBe(100)
  })
})

describe('shortName · featureIntro (공통 개선 T9·T2)', () => {
  it('둘 다 없어도 통과하고 요약에는 키가 없다', () => {
    const manifest = parseGameManifest(VALID)
    expect(manifest.shortName).toBeUndefined()
    expect('shortName' in toGameSummary(manifest)).toBe(false)
    expect('featureIntro' in toGameSummary(manifest)).toBe(false)
  })

  it('있으면 요약에 그대로 싣는다', () => {
    const summary = toGameSummary(
      parseGameManifest({
        ...VALID,
        shortName: { ko: '클래식 777', en: 'Classic 777' },
        featureIntro: { ko: '한 줄이에요.', en: 'One line.' },
      }),
    )
    expect(summary.shortName).toEqual({ ko: '클래식 777', en: 'Classic 777' })
    expect(summary.featureIntro).toEqual({ ko: '한 줄이에요.', en: 'One line.' })
  })

  it('길이 상한: shortName ko 8자·en 14자, featureIntro ko 60자·en 130자', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, shortName: { ko: '가'.repeat(9), en: 'Ok' } }).success).toBe(false)
    expect(GameManifestSchema.safeParse({ ...VALID, shortName: { ko: '가나다', en: 'x'.repeat(15) } }).success).toBe(false)
    expect(GameManifestSchema.safeParse({ ...VALID, shortName: { ko: '가'.repeat(8), en: 'x'.repeat(14) } }).success).toBe(true)
    expect(GameManifestSchema.safeParse({ ...VALID, featureIntro: { ko: '가'.repeat(61), en: 'ok' } }).success).toBe(false)
    expect(GameManifestSchema.safeParse({ ...VALID, featureIntro: { ko: '가', en: 'x'.repeat(131) } }).success).toBe(false)
  })
})

describe('tagline (로비 카드 한 줄)', () => {
  it('없으면 요약에 키가 없고, 있으면 그대로 싣는다', () => {
    expect('tagline' in toGameSummary(parseGameManifest(VALID))).toBe(false)
    const summary = toGameSummary(parseGameManifest({ ...VALID, tagline: { ko: '코인 리스핀 · 보물 4단계', en: 'Coin respins · 4 treasure tiers' } }))
    expect(summary.tagline).toEqual({ ko: '코인 리스핀 · 보물 4단계', en: 'Coin respins · 4 treasure tiers' })
  })

  it('길이 상한: ko 22자·en 44자(카드에서 두 줄 안)', () => {
    expect(GameManifestSchema.safeParse({ ...VALID, tagline: { ko: '가'.repeat(22), en: 'x'.repeat(44) } }).success).toBe(true)
    expect(GameManifestSchema.safeParse({ ...VALID, tagline: { ko: '가'.repeat(23), en: 'ok' } }).success).toBe(false)
    expect(GameManifestSchema.safeParse({ ...VALID, tagline: { ko: '가', en: 'x'.repeat(45) } }).success).toBe(false)
  })
})

/**
 * 첫 피처 진입 때 보여 주는 «규칙 한 줄» — 순수 규칙 + localStorage 기록.
 * 문장은 manifest 선택 필드 `featureIntro`(데이터)고, 여기서는 «이 사용자가 이 게임에서 이미 봤나»만 다룬다.
 * 저장: `tgslot.featureIntro.v1` = `{ "<userId>": ["<gameId>", ...] }`. 저장소를 못 쓰면 이번 세션 동안만 한 번 보인다.
 */
import type { GameSummary } from '@tgslot/shared'

export const FEATURE_INTRO_STORAGE_KEY = 'tgslot.featureIntro.v1'
/** 배너(코인 리스핀·말판·룰렛)가 떠 있는 시간. */
export const FEATURE_INTRO_BANNER_MS = 3500

export type FeatureIntroSeen = Record<string, readonly string[]>

export function shouldShowFeatureIntro(seen: FeatureIntroSeen, userId: string, gameId: string): boolean {
  return !(seen[userId]?.includes(gameId) ?? false)
}

export function markFeatureIntroSeen(seen: FeatureIntroSeen, userId: string, gameId: string): FeatureIntroSeen {
  const mine = seen[userId] ?? []
  return mine.includes(gameId) ? seen : { ...seen, [userId]: [...mine, gameId] }
}

/** 로캘 문장. 해당 로캘이 비어 있으면 다른 쪽으로 폴백, 둘 다 없으면 undefined. */
export function featureIntroText(
  summary: Pick<GameSummary, 'featureIntro'> | undefined,
  locale: 'ko' | 'en',
): string | undefined {
  const intro = summary?.featureIntro
  if (intro === undefined) return undefined
  const pick = locale === 'ko' ? intro.ko : intro.en
  const other = locale === 'ko' ? intro.en : intro.ko
  return pick !== '' ? pick : other !== '' ? other : undefined
}

/** 저장소를 못 쓸 때 이번 세션에만 기억하는 «봤음». */
let sessionSeen: FeatureIntroSeen = {}

function readSeen(): FeatureIntroSeen {
  let stored: FeatureIntroSeen = {}
  try {
    const raw = localStorage.getItem(FEATURE_INTRO_STORAGE_KEY)
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        for (const [user, games] of Object.entries(parsed)) {
          if (Array.isArray(games)) stored[user] = games.filter((g): g is string => typeof g === 'string')
        }
      }
    }
  } catch {
    stored = {}
  }
  return stored
}

/** 이 사용자·게임에서 아직 못 봤나(저장소 + 세션 기억 모두 확인). */
export function hasSeenFeatureIntro(userId: string, gameId: string): boolean {
  return !shouldShowFeatureIntro(readSeen(), userId, gameId) || !shouldShowFeatureIntro(sessionSeen, userId, gameId)
}

/** 표시가 실제로 화면에 나온 순간 기록한다. 저장 실패해도 세션에는 남는다. */
export function recordFeatureIntroSeen(userId: string, gameId: string): void {
  sessionSeen = markFeatureIntroSeen(sessionSeen, userId, gameId)
  try {
    localStorage.setItem(FEATURE_INTRO_STORAGE_KEY, JSON.stringify(markFeatureIntroSeen(readSeen(), userId, gameId)))
  } catch {
    /* 저장소 접근 불가 — 세션 기억만으로 계속 */
  }
}

/** 테스트용: 세션 기억을 비운다. */
export function resetFeatureIntroSession(): void {
  sessionSeen = {}
}

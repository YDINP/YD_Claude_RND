import { z } from 'zod'
import { VolatilitySchema } from '@tgslot/shared'
import type { GameSummary } from '@tgslot/shared'

/**
 * 로비와 게임 로더가 읽는 게임 팩 메타데이터. `games/<id>/manifest.json`의 스키마다.
 * 수학 모델은 여기에 없다 (math.json이 담당). 여기 값은 **표시용 요약**이다.
 */
export const GameManifestSchema = z.object({
  id: z.string().min(1),
  name: z.object({ en: z.string().min(1), ko: z.string().min(1).optional() }),
  version: z.string().min(1),
  thumbnail: z.string().min(1),
  status: z.enum(['live', 'soon', 'hidden']),
  reels: z.number().int().min(1),
  rows: z.number().int().min(1),
  /** 릴마다 높이가 다른 판(마름모 등)의 릴별 칸 수. 있으면 math.json의 reelHeights와 같아야 한다. 로비 사양 문구가 «3·4·5·4·3»으로 바뀐다. */
  reelHeights: z.array(z.number().int().min(1)).optional(),
  /** 페이라인 수 또는 ways 수. 클러스터 게임은 0이다. */
  lines: z.number().int().min(0),
  /** 로비 표기용 배당 방식. 있으면 math.json의 payModel과 같아야 한다. */
  payModel: z.enum(['lines', 'ways', 'cluster', 'anywhere', 'pegBoard', 'cardLines']).optional(),
  betLevels: z.array(z.number().int().positive()).min(1),
  /** 기본 게임만의 목표 RTP. math.json의 rtpTarget과 같아야 한다. */
  rtpTarget: z.number().gt(0).max(1),
  /**
   * 허브 기여분까지 더한 플레이어 체감 RTP. 표시용이며 엔진은 쓰지 않는다.
   * 보통 `rtpTarget + jackpotContribution`.
   */
  rtpTotalTarget: z.number().gt(0).max(1).optional(),
  /** 잭팟 등 허브가 얹어 주는 기대 환급률. 베팅액 대비 비율. */
  jackpotContribution: z.number().min(0).max(1).optional(),
  volatility: VolatilitySchema,
  /** 'wild', 'freespins', 'jackpot' 등 로비 배지에 쓰는 자유 태그. */
  features: z.array(z.string().min(1)).default([]),
  sort: z.number().int().default(0),
  /** 정식 감사 기본 스핀 수. 파일럿 σ로 구한 n*를 1천만 단위로 올린 값. */
  auditSpins: z.number().int().positive().optional(),
  /** 헤더 한 줄용 짧은 이름. 전체 이름이 제목 칸에 안 들어갈 때만 쓴다. */
  shortName: z.object({ ko: z.string().min(1).max(8), en: z.string().min(1).max(14) }).optional(),
  /**
   * 첫 피처 진입 때 한 번 보여 주는 규칙 한 줄. 영어는 같은 뜻이 한국어보다 길어 상한을 넉넉히 둔다
   * (배너는 폭 340px에서 여러 줄로 감싼다). 신작 팀 문장(최장 122자)도 이 상한 안이다.
   */
  featureIntro: z.object({ ko: z.string().min(1).max(60), en: z.string().min(1).max(130) }).optional(),
  /**
   * 로비 카드 한 줄 — 릴 사양(«5×3 · 20라인») 대신 게임 특징이 보이는 짧은 명사형 문구.
   * 카드 글자 칸(390 폭에서 약 150px, 11px)에서 두 줄을 넘지 않는 길이가 상한이다. 없으면 사양 문구.
   */
  tagline: z.object({ ko: z.string().min(1).max(22), en: z.string().min(1).max(44) }).optional(),
})

export type GameManifest = z.infer<typeof GameManifestSchema>

export function parseGameManifest(json: unknown): GameManifest {
  return GameManifestSchema.parse(json)
}

/**
 * manifest → 로비 카드용 요약. Phase 2에서 api의 하드코딩 게임 레지스트리를
 * 이 함수로 대체해 데이터 기반으로 만든다.
 */
export function toGameSummary(manifest: GameManifest): GameSummary {
  const sorted = [...manifest.betLevels].sort((a, b) => a - b)
  const minBet = sorted[0]
  const maxBet = sorted[sorted.length - 1]
  if (minBet === undefined || maxBet === undefined) {
    throw new RangeError(`${manifest.id}: betLevels가 비어 있다`)
  }
  return {
    id: manifest.id,
    name: manifest.name,
    thumbnail: manifest.thumbnail,
    status: manifest.status,
    reels: manifest.reels,
    rows: manifest.rows,
    lines: manifest.lines,
    minBet,
    maxBet,
    sort: manifest.sort,
    ...(manifest.payModel === 'anywhere' ? { payModel: 'anywhere' as const } : {}),
    ...(manifest.payModel === 'cardLines' ? { payModel: 'cardLines' as const } : {}),
    ...(manifest.features.includes('growBoard') ? { growBoard: true } : {}),
    ...(manifest.reelHeights !== undefined ? { reelHeights: manifest.reelHeights } : {}),
    ...(manifest.shortName !== undefined ? { shortName: manifest.shortName } : {}),
    ...(manifest.featureIntro !== undefined ? { featureIntro: manifest.featureIntro } : {}),
    ...(manifest.payModel === 'pegBoard' ? { pegBoard: true } : {}),
    ...(manifest.tagline !== undefined ? { tagline: manifest.tagline } : {}),
  }
}

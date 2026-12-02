/**
 * 피처 라운드 합계 — 순수 모듈. 라운드가 끝난 뒤 당첨 패널(WinStrip)이 «라벨·금액·아래 줄» 세 줄로
 * 같은 총액을 말하게 하는 값과 문구를 만든다. 금액은 서버가 정한 종료 팝업 `totalWin`(코인 리스핀은 지급 합)이고,
 * 여기서는 고르고 이어 붙이기만 한다. 말판(«이번 판 합계»)·룰렛(«무대 룰렛 합계»)은 이미 자기 줄이 있어 다루지 않는다.
 */
import type { TranslationKey } from '../i18n/en'
import type { RoundPopup } from './roundFlow'
import { floorMultipleLabel } from '../components/game/winTiers'

export type RoundTotalKind = 'freeSpins' | 'order' | 'forge' | 'garden' | 'frost' | 'coinRespin' | 'pegBoard' | 'cardDeal'

export interface RoundTotal {
  kind: RoundTotalKind
  amount: number
  /** 라운드에서 돌린 판 수. 모르면 없다. */
  spins?: number
  /** 라운드 총액 ÷ 베팅. 베팅을 모르면 없다. */
  betMultiple?: number
}

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string

/** 수학 설정의 피처 구성에서 프리스핀류 라운드의 종류를 고른다. */
export function freeSpinsRoundKind(math: {
  orderRound?: unknown
  forgeRail?: unknown
  growBoard?: unknown
  frostRespin?: unknown
  pegBoard?: unknown
  cardDeal?: unknown
} | null | undefined): RoundTotalKind {
  if (math?.pegBoard !== undefined) return 'pegBoard'
  if (math?.cardDeal !== undefined) return 'cardDeal'
  if (math?.frostRespin !== undefined) return 'frost'
  if (math?.orderRound !== undefined) return 'order'
  if (math?.forgeRail !== undefined) return 'forge'
  if (math?.growBoard !== undefined) return 'garden'
  return 'freeSpins'
}

/** 종료 팝업이면 라운드 합계를 만든다. 진입 팝업·없음은 null. */
export function roundTotalOf(
  popup: RoundPopup | null,
  context: { kind: RoundTotalKind; spins?: number; totalBet?: number },
): RoundTotal | null {
  if (popup === null || popup.kind !== 'freeSpinsExit') return null
  return buildRoundTotal(context.kind, popup.totalWin, context.spins, context.totalBet)
}

/** 코인 리스핀처럼 팝업 없이 끝나는 라운드의 합계. */
export function buildRoundTotal(kind: RoundTotalKind, amount: number, spins?: number, totalBet?: number): RoundTotal {
  return {
    kind,
    amount,
    ...(spins !== undefined && spins > 0 ? { spins } : {}),
    ...(totalBet !== undefined && totalBet > 0 ? { betMultiple: amount / totalBet } : {}),
  }
}

export function roundTotalLabelKey(total: RoundTotal): TranslationKey {
  if (total.kind === 'pegBoard') return 'marbleFallsRoundTotal'
  if (total.kind === 'cardDeal') return 'teahouseRoundTotalLabel'
  return total.kind === 'coinRespin' ? 'coinRespinTotalLabel' : 'roundTotalLabel'
}

const NAME_KEY: Record<RoundTotalKind, TranslationKey> = {
  freeSpins: 'roundTotalNameFreeSpins',
  order: 'roundTotalNameOrder',
  forge: 'roundTotalNameFreeSpins',
  garden: 'roundTotalNameGarden',
  frost: 'roundTotalNameFrost',
  coinRespin: 'roundTotalNameCoinRespin',
  pegBoard: 'roundTotalNameMarbleFalls',
  cardDeal: 'roundTotalNameFreeDeals',
}

/** 패널 아래 줄: «{피처} n회 · 베팅의 x배». 베팅 미만이면 배수를 뺀다. */
export function roundTotalLineOf(total: RoundTotal, t: Translate): string {
  const feature = t(NAME_KEY[total.kind])
  const head =
    total.spins !== undefined
      ? t(total.kind === 'pegBoard' ? 'roundTotalDrops' : total.kind === 'cardDeal' ? 'roundTotalDeals' : 'roundTotalSpins', { feature, n: total.spins })
      : total.kind === 'coinRespin'
        ? feature
        : t('roundTotalEnded', { feature })
  if (total.betMultiple === undefined || total.betMultiple < 1) return head
  return `${head} · ${t('roundTotalBetMultiple', { x: floorMultipleLabel(total.betMultiple) })}`
}

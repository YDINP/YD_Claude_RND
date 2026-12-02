/**
 * 카드 판 받침 띠 — 기본 게임은 안내 한 줄(«✦ 스캐터 3장이면 프리 딜 6번 · 투페어·원페어는 상 없음»),
 * 프리 딜은 숫자 칩 2…A 13개(빠진 숫자는 쓸려 나가 흐려진다) + 덱 장수 + 딜 배수 사다리 ×1·×2·×3·×4·×6·×7.
 * 값은 전부 서버 상태(`carry.deal`)와 공개된 판에서 온다(`dealMeterView`). 높이는 모드와 상관없이 같다.
 */
import type { CSSProperties, ReactNode } from 'react'
import { useT } from '../../i18n'
import { RANK_CHIPS, type DealMeterView } from '../../lib/dealDirector'

interface DeckMeterProps {
  /** 프리 딜 중이면 띠 값, 기본 게임이면 null. */
  meter: DealMeterView | null
  /** 프리 딜을 여는 스캐터 장수·딜 수(안내 문구). */
  trigger: number
  count: number
  /** 이번 딜에 공개된 스캐터 수(트리거 이상이면 «스캐터 3장!»). */
  goldSeen: number
  scatterTease: boolean
  /** 프리 딜 중 금테 3장으로 딜이 늘어난 순간(늘어난 딜 수) — 덱 띠 오른쪽 위에 «+2딜» 딱지를 띄운다. */
  bonus?: number | null
  style?: CSSProperties
}

export function DeckMeter({ meter, trigger, count, goldSeen, scatterTease, bonus = null, style }: DeckMeterProps): ReactNode {
  const t = useT()
  if (meter === null) {
    const hit = goldSeen >= trigger
    return (
      <div className="hub-teahouse-foot" style={style}>
        <p className="hub-teahouse-guide" data-hit={hit ? 'true' : undefined} data-tease={scatterTease && !hit ? 'true' : undefined} aria-live="polite">
          <span className="hub-teahouse-guide__mark" aria-hidden="true">
            ✦
          </span>
          {hit ? t('teahouseGuideHit', { n: goldSeen }) : t('teahouseGuide', { trigger, count })}
        </p>
      </div>
    )
  }
  const deckSize = 53 - meter.removed * 4
  return (
    <div className="hub-teahouse-foot hub-teahouse-foot--deck" style={style}>
      {bonus !== null && bonus > 0 && (
        <span className="hub-teahouse-deck__bonus" role="status">
          {t('teahouseBonusDeals', { n: bonus })}
        </span>
      )}
      <ol className="hub-teahouse-deck__chips" aria-label={t('teahouseDeckLabel')}>
        {RANK_CHIPS.map((rank, index) => (
          <li
            key={rank}
            className="hub-teahouse-deck__chip"
            data-gone={index < meter.removed ? 'true' : undefined}
          >
            {rank}
          </li>
        ))}
      </ol>
      <div className="hub-teahouse-deck__row">
        <span className="hub-teahouse-deck__count">
          {t('teahouseDeckLabel')} <b>{t('teahouseDeckCount', { n: deckSize })}</b>
        </span>
        <ol className="hub-teahouse-deck__ladder" aria-label={t('teahouseLadderLabel')}>
          {meter.ladder.map((multiplier, index) => (
            <li
              key={index}
              className="hub-teahouse-deck__step"
              data-on={index === meter.step && !meter.pending ? 'true' : undefined}
              data-next={index === meter.step && meter.pending ? 'true' : undefined}
              data-past={index < meter.step ? 'true' : undefined}
              data-big={multiplier >= 6 ? 'true' : undefined}
            >
              ×{multiplier}
            </li>
          ))}
        </ol>
      </div>
      <span className="hub-teahouse-deck__noprize">{t('teahouseDeckNoPrize')}</span>
    </div>
  )
}

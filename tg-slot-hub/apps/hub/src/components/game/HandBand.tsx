/**
 * 카드 판 족보 띠 — 판 위(프레임 마퀴 아래쪽 절반)에 늘 떠 있는 8족보와 줄당 배당.
 * 줄이 완성될 때(`dealMark`) 상이 난 족보 칸이 켜지고 줄 수 배지 «2줄»이 붙는다(딜 배수 «×N»과 헷갈리지 않게 × 기호를 쓰지 않는다). 상 없음이면 아무 반응도 없다.
 * 트리플(베팅 미만)은 색만 바뀐다(튀지 않는다). 판 위에는 글자를 쓰지 않으므로 이 띠는 DOM이다.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CardDealConfig, HandRank } from '@tgslot/slot-engine'
import { useT } from '../../i18n'
import { BAND_ROWS, formatPay } from '../../lib/dealDirector'
import { HAND_LABEL_KEY } from './teahouseText'

interface HandBandProps {
  config: CardDealConfig
  lit: Partial<Record<HandRank, number>>
  pop: { hand: HandRank; key: number } | null
  /** 프리 딜 중이면 딜 배수(띠 오른쪽 위 칩). 기본 게임은 null. */
  dealMultiplier: number | null
  style?: CSSProperties
  /** 좁은 자리(띠 높이 < 44px)면 글자를 한 단계 줄인다. */
  compact?: boolean
}

export function HandBand({ config, lit, pop, dealMultiplier, style, compact }: HandBandProps): ReactNode {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  // 족보 이름은 줄임말 없이 쓴다 — 넘치면(영어·좁은 화면) 글자를 한 단계씩 줄여 두 줄 안에 넣는다(말줄임 금지).
  const fitKey = `${String(style?.width ?? '')}:${t('teahouseHandQuads')}:${compact === true ? 'c' : ''}`
  const [fit, setFit] = useState({ key: fitKey, scale: 1 })
  const scale = fit.key === fitKey ? fit.scale : 1
  useLayoutEffect(() => {
    const el = ref.current
    if (el === null) return
    const overflow = [...el.querySelectorAll<HTMLElement>('.hub-teahouse-band__row')].some((row) => row.scrollWidth > row.clientWidth + 1)
    if (overflow && scale > 0.74) setFit({ key: fitKey, scale: Math.round((scale - 0.06) * 100) / 100 })
    else if (fit.key !== fitKey) setFit({ key: fitKey, scale })
  }, [fitKey, scale, fit.key])
  return (
    <div
      ref={ref}
      className={compact === true ? 'hub-teahouse-band hub-teahouse-band--compact' : 'hub-teahouse-band'}
      style={{ ...style, fontSize: `${scale}em` }}
      role="group"
      aria-label={t('teahouseBandLabel')}
    >
      {BAND_ROWS.map((row, index) => (
        <div className="hub-teahouse-band__row" key={index}>
          {row.map((hand) => {
            const count = lit[hand] ?? 0
            const popping = pop !== null && pop.hand === hand && count > 0
            return (
              <span
                key={popping ? `${hand}:${pop.key}` : hand}
                className="hub-teahouse-band__cell"
                data-hand={hand}
                data-lit={count > 0 ? 'true' : undefined}
                data-pop={popping && hand !== 'trips' ? 'true' : undefined}
              >
                <span className="hub-teahouse-band__name">{t(HAND_LABEL_KEY[hand])}</span>
                <b className="hub-teahouse-band__pay">{formatPay(config.pays[hand as keyof CardDealConfig['pays']])}</b>
                {count > 1 && <span className="hub-teahouse-band__count">{t('teahouseBandLineCount', { n: count })}</span>}
              </span>
            )
          })}
        </div>
      ))}
      {dealMultiplier !== null && (
        <span className="hub-teahouse-band__deal" data-big={dealMultiplier >= 6 ? 'true' : undefined}>
          {t('teahouseBandDealChip', { m: dealMultiplier })}
        </span>
      )}
    </div>
  )
}

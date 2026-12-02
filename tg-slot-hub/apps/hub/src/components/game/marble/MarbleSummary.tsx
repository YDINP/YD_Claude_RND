/**
 * 구슬 폭포 라운드 결과 — 종료 팝업(`RoundPopupView`) 안의 요약 블록.
 * 켜진 황금 핀 수, 가장 큰 구슬(코인·베팅 배수), 폭포 판 수. 값은 전부 서버 `freeSpinsSummary.marble`에서 온다.
 * «베팅의 ×N» 줄은 팝업 공용 줄이 이미 보이므로 여기서는 쓰지 않는다. 줄 모양은 주문 카드 요약을 빌린다.
 */
import type { ReactNode } from 'react'
import { useT } from '../../../i18n'
import { formatBetMultiple } from '../FrostSummary'

export interface MarbleSummaryData {
  litCount: number
  /** 구슬 하나가 받은 가장 큰 지급(코인). */
  bestMarble: number
  drops: number
  totalBet?: number
}

export function MarbleSummary({ data }: { data: MarbleSummaryData }): ReactNode {
  const t = useT()
  const bestMultiple = data.totalBet !== undefined && data.totalBet > 0 ? data.bestMarble / data.totalBet : null
  return (
    <span className="hub-round-popup__orders">
      <span className="hub-round-popup__orders-title">{t('marbleSummaryTitle')}</span>
      <span className="hub-round-popup__orders-row">
        <span>{t('marbleSummaryLit')}</span>
        <strong>{t('marbleSummaryLitValue', { n: data.litCount })}</strong>
      </span>
      {data.bestMarble > 0 && (
        <span className="hub-round-popup__orders-row">
          <span>{t('marbleSummaryBest')}</span>
          <strong>
            {data.bestMarble.toLocaleString('en-US')}
            {bestMultiple !== null ? ` (${t('winBandMultiple', { x: formatBetMultiple(bestMultiple) })})` : ''}
          </strong>
        </span>
      )}
      <span className="hub-round-popup__orders-row">
        <span>{t('marbleSummaryDrops')}</span>
        <strong>{t('marbleSummaryDropsValue', { n: data.drops })}</strong>
      </span>
    </span>
  )
}

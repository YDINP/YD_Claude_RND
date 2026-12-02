/**
 * 프리 딜 라운드 결과 — 종료 팝업(`RoundPopupView`) 안 요약 블록(찻집 메뉴판 모양 줄).
 * 베팅의 몇 배, 가장 좋은 족보, 가장 큰 딜(«6번째 딜 ×7 · 120배»), 프리 딜 횟수, 상 난 줄 수.
 * 값은 전부 서버 응답(`freeSpinsSummary.deal`·`spins`·`totalWin`)에서 오고 그리기만 한다.
 */
import type { ReactNode } from 'react'
import type { HandRank } from '@tgslot/slot-engine'
import { useT } from '../../i18n'
import { HAND_LABEL_KEY } from './teahouseText'
import './PokerHelp.css'

export interface DealSummaryData {
  /** 라운드 총 획득 ÷ 총 베팅. */
  multipleOfBet?: number
  bestHand: HandRank | null
  /** 가장 큰 딜 지급 코인(0이면 없음). */
  bestDeal: number
  /** 그 딜 번호(0부터)와 배수. */
  bestDealIndex: number | null
  bestDealMultiplier: number
  totalBet: number
  /** 실제로 돈 프리 딜 수. */
  deals?: number
  paidLines: number
}

/** 베팅 배수 표기 — 반올림하면 247.5배가 «×248»로 부풀려 보인다. 1000배 미만은 소수 한 자리까지 내림. */
export function formatDealMultiple(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0'
  return value >= 1000 ? String(Math.floor(value)) : String(Math.floor(value * 10 + 1e-9) / 10)
}

export function DealSummary({ data }: { data: DealSummaryData }): ReactNode {
  const t = useT()
  const bestDealX = data.totalBet > 0 ? formatDealMultiple(data.bestDeal / data.totalBet) : '0'
  return (
    <span className="hub-round-popup__orders hub-deal-summary">
      <span className="hub-round-popup__orders-title">{t('teahouseSummaryTitle')}</span>
      {data.multipleOfBet !== undefined && (
        <span className="hub-deal-summary__big">{t('teahouseSummaryMultiple', { n: formatDealMultiple(data.multipleOfBet) })}</span>
      )}
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('teahouseSummaryBestHand')}</span>
        <span>{data.bestHand === null ? t('teahouseSummaryNone') : t(HAND_LABEL_KEY[data.bestHand])}</span>
      </span>
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('teahouseSummaryBestDeal')}</span>
        <span>
          {data.bestDealIndex === null || data.bestDeal <= 0
            ? t('teahouseSummaryNone')
            : t('teahouseSummaryBestDealValue', { n: data.bestDealIndex + 1, m: data.bestDealMultiplier, x: bestDealX })}
        </span>
      </span>
      {data.deals !== undefined && (
        <span className="hub-round-popup__orders-row">
          <span className="hub-round-popup__orders-name">{t('teahouseSummaryDeals')}</span>
          <span>{t('teahouseSummaryDealsValue', { n: data.deals })}</span>
        </span>
      )}
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('teahouseSummaryLines')}</span>
        <span>{data.paidLines.toLocaleString('en-US')}</span>
      </span>
    </span>
  )
}

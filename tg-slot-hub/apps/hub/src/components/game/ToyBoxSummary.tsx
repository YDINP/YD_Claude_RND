/**
 * 배수 유지 프리스핀 라운드 결과 — 종료 팝업(`RoundPopupView`) 안 요약 블록.
 * «베팅의 ×N» · 마지막 배수 · 총 회전 수 · 한 바퀴 횟수 · 가장 컸던 스핀. 값은 전부 서버 `freeSpinsSummary.turnBox`.
 * 줄 모양은 주문 카드 요약(`hub-round-popup__orders*`)을 빌려 팝업 안에서 같은 결로 읽히게 한다.
 */
import type { ReactNode } from 'react'
import { useT } from '../../i18n'
import { betMultipleText } from '../../lib/toyTurns'
import './ToyBoxSummary.css'

export interface ToyBoxSummaryData {
  turns: number
  multiplier: number
  laps: number
  bestSpin: number
  totalWin: number
  totalBet: number
  /** 라운드에서 실제로 돈 프리스핀 횟수. 모르면 생략한다. */
  spins?: number
}

export function ToyBoxSummary({ data }: { data: ToyBoxSummaryData }): ReactNode {
  const t = useT()
  return (
    <span className="hub-round-popup__orders hub-toy-summary">
      <span className="hub-round-popup__orders-title">{t('toyBoxSummaryTitle')}</span>
      {data.totalBet > 0 && (
        <span className="hub-toy-summary__big">{t('toyBoxSummaryMultiple', { n: betMultipleText(data.totalWin, data.totalBet) })}</span>
      )}
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('toyBoxSummaryFinal')}</span>
        <span className="hub-toy-summary__mult">×{data.multiplier}</span>
      </span>
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('toyBoxSummaryTurns')}</span>
        <span>{t('toyBoxTimes', { n: data.turns })}</span>
      </span>
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('toyBoxSummaryLaps')}</span>
        <span>{t('toyBoxTimes', { n: data.laps })}</span>
      </span>
      <span className="hub-round-popup__orders-row">
        <span className="hub-round-popup__orders-name">{t('toyBoxSummaryBest')}</span>
        <span>+{data.bestSpin.toLocaleString('en-US')}</span>
      </span>
      {data.spins !== undefined && data.spins > 0 && (
        <span className="hub-round-popup__orders-row hub-round-popup__orders-row--sum">{t('toyBoxSummarySpins', { n: data.spins })}</span>
      )}
    </span>
  )
}

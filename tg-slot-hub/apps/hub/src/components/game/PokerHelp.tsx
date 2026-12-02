/**
 * 카드 판 도움말 — 규칙은 판 위가 아니라 여기서만 설명한다. 카드 그림은 DOM 미니 카드(실제 판과 같은 4색·무늬 모양)로,
 * 줄 그림은 `LineGlyph`(5×5 점, 선 없음)로 그린다.
 *
 * 탭 4개: 판과 줄(`paylines`) · 족보와 배당(`paytable`) · 프리 딜(`features`) · 기타(`fairness` — 공정성 검증 도구는 GameScreen이 아래에 그대로 붙인다).
 * 값은 전부 math.json(`cardDeal`·`round.maxWinCap`·`rtpTarget`·`featureBuy`)에서 읽는다.
 */
import type { ReactNode } from 'react'
import { suitShape, DEFAULT_SUIT_COLORS, type CardSuit } from '@tgslot/renderer'
import { dealStageFor, type CardDealConfig, type GameMath, type HandRank } from '@tgslot/slot-engine'
import { useT } from '../../i18n'
import { formatPay, RANK_CHIPS } from '../../lib/dealDirector'
import { featureBuyTriggerCount } from '../../lib/featureBuy'
import { LineGlyph } from './LineGlyph'
import { HAND_LABEL_KEY } from './teahouseText'
import './PokerHelp.css'

export type PokerHelpPage = 'paylines' | 'paytable' | 'features' | 'fairness'

/** 무늬 → SVG 경로(단위 상자 0..1 → viewBox 0..10). */
function suitSvg(suit: CardSuit): ReactNode {
  let d = ''
  const circles: { x: number; y: number; r: number }[] = []
  for (const op of suitShape(suit)) {
    if (op.op === 'O') circles.push({ x: op.x * 10, y: op.y * 10, r: op.r * 10 })
    else if (op.op === 'C') d += `C${op.x1 * 10} ${op.y1 * 10} ${op.x2 * 10} ${op.y2 * 10} ${op.x * 10} ${op.y * 10}`
    else if (op.op === 'Z') d += 'Z'
    else d += `${op.op}${op.x * 10} ${op.y * 10}`
  }
  return (
    <svg className="hub-mini-card__suit" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      {d !== '' && <path d={d} />}
      {circles.map((circle, index) => (
        <circle key={index} cx={circle.x} cy={circle.y} r={circle.r} />
      ))}
    </svg>
  )
}

/** 미니 카드 한 장. id 형식은 엔진 그대로(`7H`, `TS` = 10♠, `JOKER`). `gold`면 금테(스캐터)를 두른다. */
export function MiniCard({ id, gold }: { id: string; gold?: boolean }): ReactNode {
  if (id === 'JOKER') {
    return (
      <span className="hub-mini-card hub-mini-card--joker" data-gold={gold === true ? 'true' : undefined}>
        <span className="hub-mini-card__star" aria-hidden="true">
          ★
        </span>
      </span>
    )
  }
  const rank = id[0] === 'T' ? '10' : (id[0] ?? '')
  const suit = (id[1] ?? 'S') as CardSuit
  return (
    <span
      className="hub-mini-card"
      style={{ color: DEFAULT_SUIT_COLORS[suit] }}
      data-gold={gold === true ? 'true' : undefined}
    >
      <span className="hub-mini-card__rank">{rank}</span>
      {suitSvg(suit)}
    </span>
  )
}

/** 족보 예시(실제 판과 같은 카드 id). */
const HAND_EXAMPLES: Record<HandRank, string[]> = {
  five: ['7S', '7H', '7D', '7C', 'JOKER'],
  royal: ['TH', 'JH', 'QH', 'KH', 'AH'],
  straightFlush: ['5C', '6C', '7C', '8C', '9C'],
  quads: ['QS', 'QH', 'QD', 'QC', '3D'],
  fullHouse: ['KS', 'KH', 'KC', '4D', '4S'],
  flush: ['2D', '6D', '9D', 'JD', 'KD'],
  straight: ['4H', '5S', '6D', '7C', '8H'],
  trips: ['9S', '9H', '9C', '2D', 'KS'],
  twoPair: ['5S', '5H', 'JD', 'JC', 'AS'],
  pair: ['8D', '8C', '2S', '6H', 'KD'],
  high: ['3S', '7H', '9D', 'JC', 'KS'],
}

const PAYING: readonly HandRank[] = ['five', 'royal', 'straightFlush', 'quads', 'fullHouse', 'flush', 'straight', 'trips']

function CardRow({ ids }: { ids: readonly string[] }): ReactNode {
  return (
    <span className="hub-poker-help__cards">
      {ids.map((id, index) => (
        <MiniCard key={`${id}-${index}`} id={id} />
      ))}
    </span>
  )
}

interface PokerHelpProps {
  page: PokerHelpPage
  math: GameMath
}

export function PokerHelp({ page, math }: PokerHelpProps): ReactNode {
  const config = math.cardDeal
  if (config === undefined) return null
  if (page === 'paylines') return <BoardPage />
  if (page === 'paytable') return <HandsPage config={config} />
  if (page === 'features') return <FreeDealsPage config={config} math={math} />
  return <EtcPage math={math} />
}

function BoardPage(): ReactNode {
  const t = useT()
  const groups: { title: string; lines: number[] }[] = [
    { title: t('teahouseLineRow', { n: '1~5' }), lines: [0, 1, 2, 3, 4] },
    { title: t('teahouseLineColumn', { n: '1~5' }), lines: [5, 6, 7, 8, 9] },
    { title: `${t('teahouseLineDiagDown')} · ${t('teahouseLineDiagUp')}`, lines: [10, 11] },
  ]
  return (
    <div className="hub-poker-help" data-page="board">
      <p className="hub-sheet__message">{t('teahouseHelpBoardIntro')}</p>
      <h3 className="hub-sheet__subtitle">{t('teahouseHelpLinesTitle')}</h3>
      <div className="hub-poker-help__lines">
        {groups.map((group) => (
          <div key={group.title} className="hub-poker-help__line-group">
            <span className="hub-poker-help__line-title">{group.title}</span>
            <span className="hub-poker-help__glyphs">
              {group.lines.map((line) => (
                <LineGlyph key={line} line={line} size={30} className="hub-poker-help__glyph" />
              ))}
            </span>
          </div>
        ))}
      </div>
      <ul className="hub-poker-help__list">
        <li>{t('teahouseHelpBoardOrder')}</li>
        <li>{t('teahouseHelpBoardShared')}</li>
        <li>{t('teahouseHelpBoardDeck')}</li>
        <li>{t('teahouseHelpBoardNoPick')}</li>
      </ul>
    </div>
  )
}

function HandsPage({ config }: { config: CardDealConfig }): ReactNode {
  const t = useT()
  return (
    <div className="hub-poker-help" data-page="hands">
      <p className="hub-paytable__bet-per-line">{t('teahouseHelpHandsBasis')}</p>
      <ul className="hub-poker-help__hands">
        {PAYING.map((hand) => (
          <li key={hand} className="hub-poker-help__hand">
            <span className="hub-poker-help__hand-name">{t(HAND_LABEL_KEY[hand])}</span>
            <CardRow ids={HAND_EXAMPLES[hand]} />
            <b className="hub-poker-help__hand-pay">×{formatPay(config.pays[hand as keyof CardDealConfig['pays']])}</b>
          </li>
        ))}
        {(['twoPair', 'pair'] as const).map((hand) => (
          <li key={hand} className="hub-poker-help__hand hub-poker-help__hand--none">
            <span className="hub-poker-help__hand-name">{t(HAND_LABEL_KEY[hand])}</span>
            <CardRow ids={HAND_EXAMPLES[hand]} />
            <span className="hub-poker-help__hand-pay">{t('teahouseNoPrize')}</span>
          </li>
        ))}
      </ul>
      <ul className="hub-poker-help__list">
        <li>{t('teahouseHelpHandsNoPrize')}</li>
        <li>
          <MiniCard id="JOKER" /> {t('teahouseHelpJoker')}
        </li>
        <li>{t('teahouseHelpAce')}</li>
      </ul>
    </div>
  )
}

function FreeDealsPage({ config, math }: { config: CardDealConfig; math: GameMath }): ReactNode {
  const t = useT()
  const { trigger, count, retrigger, maxTotal, stages } = config.freeDeals
  const last = dealStageFor(config, stages.length - 1)
  const buy = math.featureBuy
  return (
    <div className="hub-poker-help" data-page="free">
      <p className="hub-sheet__message hub-poker-help__scatter">
        <MiniCard id="AH" gold />
        <span>{t('teahouseHelpFreeScatter', { trigger, count })}</span>
      </p>
      <p className="hub-sheet__message">{t('teahouseHelpFreeThin')}</p>
      <table className="hub-poker-help__stages">
        <thead>
          <tr>
            <th>{t('teahouseHelpColDeal')}</th>
            <th>{t('teahouseHelpColRemoved')}</th>
            <th>{t('teahouseHelpColDeck')}</th>
            <th>{t('teahouseHelpColMult')}</th>
          </tr>
        </thead>
        <tbody>
          {stages.map((_, index) => {
            const stage = dealStageFor(config, index)
            const removed = RANK_CHIPS.slice(0, stage.lowRank - 2)
            return (
              <tr key={index} data-big={stage.multiplier >= 6 ? 'true' : undefined}>
                <td>{t(index === stages.length - 1 ? 'teahouseHelpStageLast' : 'teahouseHelpStageDeal', { n: index + 1 })}</td>
                <td>
                  <span className="hub-poker-help__chips">
                    {removed.map((rank) => (
                      <span key={rank} className="hub-poker-help__chip">
                        {rank}
                      </span>
                    ))}
                  </span>
                </td>
                <td>{t('teahouseDeckCount', { n: stage.deckSize })}</td>
                <td>
                  <b>×{stage.multiplier}</b>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <ul className="hub-poker-help__list">
        <li>{t('teahouseHelpFreeBig')}</li>
        <li>{t('teahouseHelpFreeAceLow')}</li>
        <li>{t('teahouseHelpJokerFree')}</li>
        {retrigger > 0 && <li>{t('teahouseHelpFreeRetrigger', { trigger, n: retrigger, m: last.multiplier, max: maxTotal })}</li>}
      </ul>
      {buy !== undefined && (
        <div className="hub-features__section hub-feature-buy__help" data-testid="feature-buy-help">
          <h3 className="hub-sheet__subtitle">{t('featureBuyHelpTitle')}</h3>
          <p className="hub-sheet__message">
            {t('teahouseFeatureBuyHelpRule', {
              price: buy.price.toLocaleString('en-US'),
              start: t('teahouseFeatureBuyWhat', { n: featureBuyTriggerCount(math, buy.trigger) ?? '' }),
              rtp: (math.rtpTarget * 100).toFixed(1),
            })}
          </p>
        </div>
      )}
    </div>
  )
}

function EtcPage({ math }: { math: GameMath }): ReactNode {
  const t = useT()
  const cap = math.round?.maxWinCap
  return (
    <div className="hub-poker-help" data-page="etc">
      <ul className="hub-poker-help__list">
        {cap !== undefined && <li>{t('teahouseHelpEtcMax', { cap: cap.toLocaleString('en-US') })}</li>}
        <li>{t('teahouseHelpEtcRtp', { rtp: (math.rtpTarget * 100).toFixed(1) })}</li>
        <li>{t('teahouseHelpEtcCoins')}</li>
        <li>
          <strong>{t('teahouseHelpEtcFair')}</strong>
        </li>
        <li>{t('teahouseHelpEtcSqueeze')}</li>
      </ul>
    </div>
  )
}

/** 도움말 탭 버튼 3개(판과 줄 · 족보와 배당 · 프리 딜). 네 번째 «기타»는 GameScreen의 공정성 탭 버튼이 이름만 바꿔 맡는다. */
export function PokerHelpTabs({
  page,
  onSelect,
}: {
  page: string
  onSelect: (page: 'paylines' | 'paytable' | 'features') => void
}): ReactNode {
  const t = useT()
  const tabs: { id: 'paylines' | 'paytable' | 'features'; label: string }[] = [
    { id: 'paylines', label: t('teahouseHelpTabBoard') },
    { id: 'paytable', label: t('teahouseHelpTabHands') },
    { id: 'features', label: t('teahouseHelpTabFree') },
  ]
  return (
    <>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={page === tab.id}
          className={page === tab.id ? 'hub-help-tabs__btn hub-help-tabs__btn--active' : 'hub-help-tabs__btn'}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </>
  )
}

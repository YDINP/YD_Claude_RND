/**
 * 프리스핀 진입/종료 세리머니 팝업 — 중앙 정렬 모달(`Modal`) 한 장.
 *
 * 규칙(사용자 요구사항 그대로):
 * - 진입은 받은 프리스핀 횟수를(배수는 1보다 클 때만) 알리고, 종료는 총 획득액을 알린다.
 * - **어디를 탭해도 닫힌다** — 배경(Modal의 backdrop)이든 카드 안이든. 단 숫자가 굴러가는 중의
 *   첫 탭은 "끝까지 감기"다(닫지 않는다). 얼마를 땄는지 못 보고 닫히는 게 제일 나쁘고,
 *   그다음 탭이면 바로 닫히니 급한 사람도 두 번이면 넘어간다.
 * - 자동 닫힘은 안전장치일 뿐이라 여기서 다루지 않는다(store의 ROUND_POPUP_AUTO_CLOSE_MS).
 * - 커튼은 이 팝업이 닫힌 **뒤에야** 시작한다 — 둘은 절대 겹치지 않는다(roundFlow 참고).
 *
 * 종료 팝업의 연출은 일반 스핀의 빅윈 오버레이와 **같은 물건**이다(`WinCelebration`).
 * 등급·색·길이를 여기서 따로 정하지 않는다 — 같은 배수면 어디서 터지든 같아야 한다.
 * 이 팝업이 더하는 것은 프리스핀 문맥뿐이다: 진입의 스캐터 심볼·카운트업·배수 배지,
 * 종료의 "프리스핀 8회" 요약 한 줄.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Modal } from '../Modal'
import { useT } from '../../i18n'
import { MarbleSummary, type MarbleSummaryData } from './marble/MarbleSummary'
import { useSettingsStore } from '../../store/settings'
import type { RoundPopup } from '../../game/roundFlow'
import { playCountUp, playRollupEnd, stopCountUp } from '../../lib/audio'
import { WinCelebration, WinCelebrationFx, celebrationStyle, useWinRollup } from './WinCelebration'
import {
  ENTRY_SPARKLES,
  celebrationTiming,
  countUpMs,
  type CelebrationTier,
  floorMultipleLabel,
  winBandFor,
  type WinTierLabels,
} from './winTiers'
import type { ResolvedCelebrationSkin } from '@tgslot/renderer'
import type { CompletedOrder } from '../../game/orders'
import { FrostSummary, type FrostSummaryData } from './FrostSummary'
import { DealSummary, type DealSummaryData } from './DealSummary'
import { ToyBoxSummary, type ToyBoxSummaryData } from './ToyBoxSummary'
import './RoundPopup.css'

const TITLE_ID = 'hub-round-popup-title'

interface RoundPopupViewProps {
  popup: RoundPopup
  onDismiss: () => void
  /** 이번 프리스핀에서 실제로 돌린 판 수. 종료 팝업 요약줄에만 쓰고, 없으면 요약줄을 대체한다. */
  freeSpinsPlayed?: number
  /** 진입 팝업에서 제목 위로 떨어지는 트리거(스캐터) 심볼 이미지. 없으면 심볼 없이 그린다. */
  scatterImageUrl?: string
  /** 게임팩이 `theme.json`으로 덮어쓴 등급 이름. 빠진 등급은 허브 기본값. */
  labels?: WinTierLabels
  /** 게임 스킨 — 종료 팝업의 샤워·광선·금액 글자가 그 게임의 빅윈과 같은 모양이 된다. */
  skin?: ResolvedCelebrationSkin
  /** 주문 카드 라운드 종료 요약에서 카드 한 장을 읽는 문구(심볼 이름 포함). */
  orderText?: (order: CompletedOrder) => string
  /**
   * 종료 팝업에서 «베팅의 ×N» 한 줄과 베팅 미만(under)일 때 코인 샤워를 끄는 데만 쓴다.
   * 아래 `tier`는 여전히 매기지 않는다 — 이름·색 등급은 세션 총액으로 정하지 않는다.
   */
  totalBet?: number
  /** 얼려 두기 프리스핀 라운드 결과. 종료 팝업에만 그린다. */
  frost?: FrostSummaryData
  /** 첫 진입 때 한 줄 규칙. 진입 팝업에서 카운트·배지가 다 나온 뒤(settled)에만 보인다. */
  introLine?: string
  /** `introLine`이 실제로 화면에 나온 순간 한 번 불린다(«봤음» 기록용). */
  onIntroShown?: () => void
  /** 구슬 폭포 라운드 결과. 종료 팝업에만 그린다. */
  marble?: MarbleSummaryData
  /** 핀 판 팩: 진입 팝업 제목·단위를 «구슬 폭포! N판»으로 쓴다. */
  pegBoard?: boolean
  /** 카드 판 프리 딜 라운드 결과. 종료 팝업에만 그린다. */
  deal?: DealSummaryData
  /** 카드 판이면 «프리스핀» 대신 «프리 딜» 말로 쓴다(진입·종료 둘 다). */
  cardDeals?: boolean
  /** 배수 유지 프리스핀(turning-toy-box) 라운드 결과. 종료 팝업에만 준다. */
  toyBox?: ToyBoxSummaryData
}

export function RoundPopupView({
  popup,
  onDismiss,
  freeSpinsPlayed,
  scatterImageUrl,
  labels,
  skin,
  orderText,
  totalBet,
  frost,
  introLine,
  onIntroShown,
  marble,
  pegBoard = false,
  deal,
  cardDeals = false,
  toyBox,
}: RoundPopupViewProps): ReactNode {
  const t = useT()
  // 스토어의 reducedMotion은 초기값 자체가 OS의 prefers-reduced-motion을 반영한다(store/settings.ts) —
  // 그래서 여기선 이 값 하나만 보면 두 조건을 모두 존중하는 셈이다.
  const reducedMotion = useSettingsStore((s) => s.reducedMotion)

  const entry = popup.kind === 'freeSpinsEntry'
  /** 굴러 올라갈 목표값 — 진입은 스핀 수, 종료는 총 획득액. */
  const target = popup.kind === 'freeSpinsEntry' ? popup.spins : popup.totalWin
  /**
   * **이 팝업은 등급(SURGE~CATACLYSM)을 매기지 않는다.** 진입은 아직 딴 금액이 없어서고,
   * 종료는 «세션 총액»으로 등급을 매기는 것 자체가 틀렸기 때문이다(사용자 지시:
   * "프리스핀 결과값으로 빅윈연출이 뜨는 건 x — 어차피 중간에 빅윈 이상 당첨되면 빅윈연출 나오잖음").
   *
   * 프리스핀 **도중**에 10× 이상이 터진 판은 그 자리에서 이미 빅윈 오버레이를 띄웠다. 끝날 때
   * 그 판들을 합친 총액으로 다시 등급을 매기면 같은 돈을 두 번 축하하는 셈이고, 여러 판이 쌓인
   * 총액은 거의 언제나 큰 배수라 종료 팝업이 매번 STORM/CATACLYSM으로 떠 등급이 뜻을 잃는다.
   * 그래서 총액은 그대로 보여 주되 제목은 늘 평범한 «획득»이고, 롤업·코인 같은 자기 연출은 남는다.
   *
   * 그래서 이 컴포넌트는 등급 판정의 분모(totalBet)를 **아예 받지 않는다** — 빠뜨린 게 아니라
   * 매기지 않기로 한 것이다. 다시 넘기려 하기 전에 위 문단을 먼저 읽을 것.
   */
  const tier: CelebrationTier = 'none'
  const multiplier = popup.kind === 'freeSpinsEntry' ? popup.multiplier : 1
  // 세리머니는 이미 판을 멈춰 세운 자리라 서두르지 않는다(`hurried` 없음).
  const duration = entry ? countUpMs(reducedMotion) : celebrationTiming(tier, { reducedMotion }).rollupMs

  const roll = useWinRollup(target, duration)

  // 숫자 올라가기 소리. 렌더러 winTotal 경로 밖이라 여기서 직접 깐다(틱·마감음은 오디오 시계에 미리 깔린다).
  // 감기로 끝나면 handleTap에서 끊고 마감음만 내고, 팝업이 닫히면 남은 틱을 끊는다.
  useEffect(() => {
    if (target <= 0) return
    playCountUp(duration, 'none')
    return () => stopCountUp()
  }, [target, duration])
  /**
   * 스크린리더에 한 번만 읽히는 최종 문장. 첫 렌더에서 비워 두었다가 롤업이 끝난 뒤 채우는 게
   * 요점이다 — 처음부터 값이 들어 있으면 live 영역은 "변화"가 없어 아예 읽히지 않고,
   * 매 프레임 갱신하면 중간값이 전부 읽힌다.
   */
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (roll.phase !== 'settled') return
    setAnnouncement(
      entry
        ? multiplier > 1
          ? t('freeSpinsPopupSpinsWithMultiplier', { spins: target, multiplier })
          : t(cardDeals ? 'teahousePopupDeals' : 'freeSpinsPopupSpins', { spins: target })
        : t('freeSpinsPopupTotal', { amount: target.toLocaleString('en-US') }),
    )
  }, [roll.phase, entry, multiplier, target, t, cardDeals])

  // 마운트 때 한 번 정해 둔다 — «봤음» 기록으로 prop이 사라져도 이 팝업이 떠 있는 동안은 문장이 남는다.
  const introLineRef = useRef(introLine)
  const introVisible = entry && introLineRef.current !== undefined && roll.phase === 'settled'
  useEffect(() => {
    if (introVisible) onIntroShown?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 나타나는 순간 한 번만.
  }, [introVisible])

  /** 탭 한 번의 뜻: 굴러가는 중이면 "끝까지 감기", 다 굴렀으면 "닫기". */
  const handleTap = (): void => {
    if (roll.phase === 'rolling') {
      stopCountUp()
      playRollupEnd('none')
      roll.complete()
      return
    }
    onDismiss()
  }

  // 한 푼도 못 딴 라운드(무당첨 8회 ≈ 4.6%)에 색종이와 «획득 0»은 결과와 어긋난다 — 위로 톤으로 바꾼다.
  const noWin = !entry && target === 0
  // 세션 합계가 베팅 미만이면 샤워 없이 숫자만 — 손해를 축하처럼 꾸미지 않는다.
  const band = entry || totalBet === undefined ? 'none' : winBandFor(popup.kind === 'freeSpinsExit' ? popup.totalWin : 0, totalBet)
  const showMultiple = band !== 'none'
  const multipleText = showMultiple && totalBet !== undefined ? floorMultipleLabel(target / totalBet) : ''
  const playedText =
    marble !== undefined
      ? t('marbleFallsComplete')
      : freeSpinsPlayed !== undefined && freeSpinsPlayed > 0
      ? t(
          cardDeals
            ? 'teahousePopupDeals'
            : popup.kind === 'freeSpinsExit' && popup.orders !== undefined
              ? 'orderRoundPopupSpins'
              : 'freeSpinsPopupSpins',
          { spins: freeSpinsPlayed },
        )
      : t(cardDeals ? 'teahousePopupComplete' : 'freeSpinsComplete')
  const summary = noWin ? `${t('freeSpinsEndNoWin')} · ${playedText}` : playedText

  const cardClass = [
    'hub-round-popup',
    `hub-round-popup--${entry ? 'entry' : 'exit'}`,
    // 심볼·반짝임·배지가 등급 팔레트를 쓴다 — 팔레트는 카드 **위**에 있어야 상속된다.
    `hub-tier--${tier}`,
    reducedMotion ? 'hub-round-popup--still' : '',
    // 얼림 라운드 결과는 글줄이 많아 내려오는 눈송이가 글자를 덮었다 — 카드를 파티클 위로 올린다.
    // 종료 팝업은 전부 글자가 파티클 위에 온다(샤워·눈송이가 금액·요약을 덮지 않게).
    !entry ? 'hub-round-popup--over-fx' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Modal onClose={handleTap} titleId={TITLE_ID}>
      {/* 배경 연출은 카드의 형제여야 한다(z-index/컨테이닝 블록 — WinCelebration.css 참고).
          진입에는 코인 샤워 대신 심볼 주위의 반짝임을 쓴다. */}
      <WinCelebrationFx tier={tier} reducedMotion={reducedMotion} shower={!entry && !noWin && band !== 'under'} skin={skin} showerBehind={!entry} />

      {/* 카드 전체가 하나의 탭 영역이다 — 탭/클릭은 물론 키보드(Enter/Space)로도 같은 뜻이다.
          Modal이 열릴 때 카드 안 첫 포커스 가능 요소로 포커스를 옮기므로 이게 그 대상이 된다. */}
      <button
        type="button"
        className={cardClass}
        style={skin === undefined ? undefined : celebrationStyle(skin, tier)}
        onClick={handleTap}
      >
        {/* 트리거 심볼은 이미지가 있을 때만 — 없으면 자리를 비워 두고 제목이 위로 올라온다. */}
        {entry && scatterImageUrl !== undefined && (
          <span className="hub-round-popup__symbol" aria-hidden="true">
            <img className="hub-round-popup__symbol-img" src={scatterImageUrl} alt="" />
          </span>
        )}

        {entry && !reducedMotion && (
          <span className="hub-round-popup__sparkles" aria-hidden="true">
            {ENTRY_SPARKLES.map((sparkle, i) => (
              <span
                key={i}
                className="hub-round-popup__sparkle"
                style={
                  {
                    '--hub-sparkle-angle': `${sparkle.angle}deg`,
                    '--hub-sparkle-distance': `${sparkle.distance}px`,
                    '--hub-sparkle-delay': `${sparkle.delay}ms`,
                    '--hub-sparkle-size': `${sparkle.size}px`,
                  } as CSSProperties
                }
              />
            ))}
          </span>
        )}

        <WinCelebration
          tier={tier}
          value={roll.value}
          labels={labels}
          skin={skin}
          plainTitle={
            entry
              ? pegBoard
                ? t('marbleFallsPopupTitle')
                : t(cardDeals ? 'teahousePopupTitle' : popup.kind === 'freeSpinsEntry' && popup.order ? 'orderRoundPopupTitle' : 'freeSpinsPopupTitle')
              : noWin
                ? t(cardDeals ? 'teahousePopupComplete' : 'freeSpinsComplete')
                : t('winTierPlain')
          }
          unit={entry ? t(pegBoard ? 'marbleFallsPopupUnit' : cardDeals ? 'teahousePopupUnit' : 'freeSpinsPopupCountUnit') : undefined}
          titleId={TITLE_ID}
          reducedMotion={reducedMotion}
        >
          {/* 배수 배지는 카운트업이 **끝난 뒤에야** 나온다 — 순서가 뒤집히면 배수가 스핀 수를 잡아먹는다. */}
          {entry && multiplier > 1 && roll.phase === 'settled' && (
            <span
              className="hub-round-popup__badge"
              aria-label={t('freeSpinsPopupMultiplierLabel', { multiplier })}
            >
              ×{multiplier}
            </span>
          )}

          {introVisible && <span className="hub-round-popup__intro">{introLineRef.current}</span>}

          {/* 화로·정원·얼림 요약은 자기 «베팅의 ×N» 줄을 이미 보인다 — 같은 줄을 두 번 쓰지 않는다. */}
          {!entry && showMultiple && !(popup.kind === 'freeSpinsExit' && (popup.forge !== undefined || popup.garden !== undefined)) && frost === undefined && deal === undefined && toyBox === undefined && (
            <span className="hub-round-popup__multiple">{t('winBandMultiple', { x: multipleText })}</span>
          )}

          {!entry && <span className="hub-win__summary">{summary}</span>}

          {popup.kind === 'freeSpinsExit' && popup.forge !== undefined && !noWin && (
            <span className="hub-round-popup__forge">
              <span className="hub-round-popup__forge-row hub-round-popup__forge-row--lead">
                {t('forgeExitBetMultiple', { n: floorMultipleLabel(popup.forge.betMultiple) })}
              </span>
              <span className="hub-round-popup__forge-row">
                {t('forgeExitHeat', { heat: Math.max(1, popup.forge.heat) })}
                {popup.forge.fulls > 0 && ` · ${t('forgeExitFulls', { n: popup.forge.fulls })}`}
              </span>
              <span className="hub-round-popup__forge-row">
                {t('forgeExitBest', { amount: popup.forge.bestSpin.toLocaleString('en-US') })}
              </span>
            </span>
          )}

          {popup.kind === 'freeSpinsExit' && popup.orders !== undefined && (
            <span className="hub-round-popup__orders">
              <span className="hub-round-popup__orders-title">{t('orderExitCompleted')}</span>
              {popup.orders.completed === 0 ? (
                <span className="hub-round-popup__orders-row">{t('orderExitNone')}</span>
              ) : (
                popup.orders.items.map((item, i) => (
                  <span key={i} className="hub-round-popup__orders-row">
                    <span className="hub-round-popup__orders-name">{orderText ? orderText(item) : item.id}</span>
                    <span>+{item.prize.toLocaleString('en-US')}</span>
                  </span>
                ))
              )}
              {/* 새로고침 전에 완료한 카드는 화면 기록에 없다. 서버가 센 장수로 빈자리를 채운다. */}
              {popup.orders.completed > popup.orders.items.length && (
                <span className="hub-round-popup__orders-row">
                  {t(popup.orders.items.length === 0 ? 'orderExitCount' : 'orderExitMore', {
                    n: popup.orders.completed - popup.orders.items.length,
                  })}
                </span>
              )}
              <span className="hub-round-popup__orders-row hub-round-popup__orders-row--sum">
                {t('orderExitPrizeSum', { amount: popup.orders.prizeTotal.toLocaleString('en-US') })}
              </span>
              <span className="hub-round-popup__orders-row hub-round-popup__orders-row--sum">
                {t('orderExitRoundTotal', { amount: popup.totalWin.toLocaleString('en-US') })}
              </span>
            </span>
          )}

          {popup.kind === 'freeSpinsExit' && popup.garden !== undefined && (
            <span className="hub-round-popup__orders">
              {popup.garden.betMultiple > 0 && (
                <span className="hub-round-popup__orders-row hub-round-popup__orders-row--sum">
                  {t('gardenRoundMultiple', { n: floorMultipleLabel(popup.garden.betMultiple) })}
                </span>
              )}
              <span className="hub-round-popup__orders-row">
                {t('gardenRoundMax', { size: popup.garden.maxSize })}
              </span>
              {popup.garden.bestSeed > 0 && (
                <span className="hub-round-popup__orders-row">{t('gardenRoundBestSeed', { n: popup.garden.bestSeed })}</span>
              )}
              <span className="hub-round-popup__orders-row">
                {t('gardenRoundBestSpin', { amount: popup.garden.bestSpinWin.toLocaleString('en-US') })}
              </span>
              {popup.garden.topUp > 0 && (
                <span className="hub-round-popup__orders-row">
                  {t('gardenRoundTopUp', { amount: popup.garden.topUp.toLocaleString('en-US') })}
                </span>
              )}
            </span>
          )}

          {!entry && frost !== undefined && <FrostSummary data={frost} />}
          {!entry && marble !== undefined && <MarbleSummary data={marble} />}
          {!entry && deal !== undefined && <DealSummary data={deal} />}
          {!entry && toyBox !== undefined && <ToyBoxSummary data={toyBox} />}

          {/* 탭의 뜻이 단계마다 다르니 힌트도 그대로 따라간다 — 굴러가는 중에 "닫혀요"라고
              써 두면 탭했는데 안 닫히는 화면이 된다. */}
          <span className="hub-win__hint">
            {t(roll.phase === 'rolling' ? 'popupTapToSkip' : 'popupTapToClose')}
          </span>

          {/* 중간값이 아니라 최종 문장만, 한 번만 읽힌다. */}
          <span className="hub-win__live" aria-live="polite">
            {announcement}
          </span>
        </WinCelebration>
      </button>
    </Modal>
  )
}

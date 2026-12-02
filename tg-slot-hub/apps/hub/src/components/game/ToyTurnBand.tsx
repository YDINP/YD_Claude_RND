/**
 * 돌아가는 장난감 상자 띠 — 판 아래 선반 받침 자리에 겹쳐 놓는다(마퀴는 제목 그림 몫).
 * 한 바퀴 4칸 · 다음 당첨 배수(큰 숫자) · 스캐터 칸(기본 게임) 또는 프리스핀 남은 횟수(라운드 중).
 * 규칙 문장은 쓰지 않는다(도움말 페이지 몫). 높이는 모드와 상관없이 같아 판이 흔들리지 않는다.
 */
import type { CSSProperties, ReactNode } from 'react'
import { useT } from '../../i18n'
import type { ToyBandView } from '../../hooks/useToyBand'
import './ToyTurnBand.css'

interface ToyTurnBandProps {
  view: ToyBandView
  /** 판 아래 끝 기준 띠 윗변(스테이지 좌표, px). 아직 못 쟀으면 null — 그때는 그리지 않는다. */
  top: number | null
  inFreeSpins: boolean
  freeLeft: number
  freeTotal: number
  /** 프리스핀을 여는 스캐터 개수. */
  trigger: number
  scatterSrc?: string | undefined
  keySrc?: string | undefined
  reducedMotion: boolean
  /** 피처 진입·종료 전환 그림이 화면을 덮는 동안 — 띠도 함께 가린다. */
  veiled?: boolean
  /** 한 바퀴 회전 수(math `cascade.turn.lap.every`). 칸 수가 된다. 기본 4. */
  lapEvery?: number | undefined
}

function KeyGlyph(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="7" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M11 12h10M17 12v4M20 12v3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function ToyTurnBand({
  view,
  top,
  inFreeSpins,
  freeLeft,
  freeTotal,
  trigger,
  scatterSrc,
  keySrc,
  reducedMotion,
  veiled = false,
  lapEvery = 4,
}: ToyTurnBandProps): ReactNode {
  const t = useT()
  if (top === null) return null
  const lapCells = Array.from({ length: Math.max(1, lapEvery) }, (_, i) => i)
  const style = { '--toy-band-y': `${top}px` } as CSSProperties
  return (
    <section
      className={`hub-toy-band${view.atMax ? ' hub-toy-band--max' : ''}${reducedMotion ? ' hub-toy-band--still' : ''}${veiled ? ' hub-toy-band--veiled' : ''}`}
      style={style}
      aria-label={t('toyBoxBandLabel')}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="hub-toy-band__lap" role="img" aria-label={`${t('toyBoxBandLap')} ${view.lapFilled}/${lapCells.length}`}>
        {lapCells.map((i) => (
          <span key={i} className={`hub-toy-band__quarter${i < view.lapFilled ? ' hub-toy-band__quarter--on' : ''}`} aria-hidden="true">
            <svg viewBox="0 0 20 20" width="16" height="16">
              <path d="M10 3a7 7 0 0 1 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M17 10l-3-1.2M17 10l1.6-2.6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
        ))}
      </div>

      <div className="hub-toy-band__mult" aria-label={`${t('toyBoxBandNext')} ×${view.multiplier}`}>
        <span key={view.pulse} className="hub-toy-band__x">
          ×{view.multiplier}
        </span>
        {view.atMax && <span className="hub-toy-band__badge">{t('toyBoxBandMax')}</span>}
        {inFreeSpins && (
          <span key={`k${view.keyPulse}`} className="hub-toy-band__key">
            {keySrc ? <img src={keySrc} alt="" width={26} height={26} /> : <KeyGlyph />}
          </span>
        )}
      </div>

      <div className="hub-toy-band__side">
        {inFreeSpins ? (
          <span className="hub-toy-band__free">{t('toyBoxBandFree', { n: freeLeft, total: freeTotal })}</span>
        ) : (
          <span className="hub-toy-band__stars" role="img" aria-label={t('toyBoxBandStars', { n: Math.min(view.stars, trigger), trigger })}>
            {Array.from({ length: trigger }, (_, i) => {
              const on = i < view.stars
              return scatterSrc ? (
                <img
                  key={i}
                  className={`hub-toy-band__star${on ? ' hub-toy-band__star--on' : ''}`}
                  src={scatterSrc}
                  alt=""
                  width={24}
                  height={24}
                />
              ) : (
                <span key={i} className={`hub-toy-band__star-glyph${on ? ' hub-toy-band__star-glyph--on' : ''}`} aria-hidden="true">
                  {on ? '★' : '☆'}
                </span>
              )
            })}
          </span>
        )}
      </div>
    </section>
  )
}

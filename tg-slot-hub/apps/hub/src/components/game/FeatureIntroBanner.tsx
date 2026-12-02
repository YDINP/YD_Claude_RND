/**
 * 첫 피처 진입 규칙 한 줄 배너(코인 리스핀·말판·룰렛). 3.5초 뒤 스스로 사라지고, 탭하면 바로 닫힌다.
 * 문장·«봤음» 기록은 호스트(GameScreen)가 맡고, 여기서는 나타나는 순간 `onShown`만 한 번 알린다.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FEATURE_INTRO_BANNER_MS } from '../../lib/featureIntro'
import './FeatureIntroBanner.css'

interface FeatureIntroBannerProps {
  text: string
  /** 떠 있는 시간(ms). 기본 3.5초. */
  ms?: number
  onShown?: () => void
  /** 위치 보정용 추가 클래스. */
  className?: string
}

export function FeatureIntroBanner({ text, ms = FEATURE_INTRO_BANNER_MS, onShown, className }: FeatureIntroBannerProps): ReactNode {
  const [open, setOpen] = useState(true)
  const shownRef = useRef(onShown)
  shownRef.current = onShown

  useEffect(() => {
    shownRef.current?.()
    const id = setTimeout(() => setOpen(false), ms)
    return () => clearTimeout(id)
  }, [ms])

  if (!open) return null
  return (
    <button
      type="button"
      className={['hub-feature-intro', className].filter(Boolean).join(' ')}
      style={{ '--hub-intro-ms': `${ms}ms` } as CSSProperties}
      role="status"
      onClick={(event) => {
        event.stopPropagation()
        setOpen(false)
      }}
    >
      {text}
    </button>
  )
}

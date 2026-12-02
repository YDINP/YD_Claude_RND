/**
 * 판 위쪽 제목 그림(임시) — `theme.titleLogo`가 있을 때만 프레임 마퀴 위쪽 절반에 DOM `<img>`로 얹는다.
 *
 * 공용 배치 코드는 공통 개선 레인 B 몫이다. 병합 때 레인 B 것으로 바꾸고 이 파일은 지운다(이 브랜치 화면 확인용).
 * 판(칸) 크기는 건드리지 않는다 — 캔버스 위에 겹쳐 얹을 뿐이다.
 */
import { useState, type CSSProperties, type ReactNode } from 'react'

interface TitleLogoProps {
  src: string
  alt: string
  style?: CSSProperties
}

export function TitleLogo({ src, alt, style }: TitleLogoProps): ReactNode {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return <img className="hub-teahouse-title" src={src} alt={alt} style={style} draggable={false} onError={() => setFailed(true)} />
}

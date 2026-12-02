/**
 * 카드 판 줄 그림 — 5×5 점 판에서 그 줄 칸만 켠다(선은 긋지 않는다). WinStrip·도움말이 쓴다.
 */
import type { ReactNode } from 'react'
import { CARD_LINES } from '@tgslot/slot-engine'

interface LineGlyphProps {
  /** 줄 번호 0..11(가로 0~4, 세로 5~9, ↘ 10, ↙ 11). */
  line: number
  /** 한 변 px. 기본 16. */
  size?: number
  className?: string
}

export function LineGlyph({ line, size = 16, className }: LineGlyphProps): ReactNode {
  const lit = new Set(CARD_LINES[line] ?? [])
  const step = size / 5
  const r = Math.max(1, step * 0.32)
  return (
    <svg
      className={className ?? 'hub-line-glyph'}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      focusable="false"
    >
      {Array.from({ length: 25 }, (_, cell) => (
        <circle
          key={cell}
          cx={(cell % 5) * step + step / 2}
          cy={Math.floor(cell / 5) * step + step / 2}
          r={lit.has(cell) ? r * 1.25 : r * 0.8}
          fill="currentColor"
          opacity={lit.has(cell) ? 1 : 0.28}
        />
      ))}
    </svg>
  )
}

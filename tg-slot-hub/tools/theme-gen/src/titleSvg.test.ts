import { describe, expect, it } from 'vitest'
import { buildTitleSvg } from './titleSvg.js'

describe('buildTitleSvg', () => {
  const base = { width: 1536, height: 512, top: '#fff', bottom: '#c80', stroke: '#321', strokePx: 5 }

  it('제목과 그라데이션·외곽선을 담는다', () => {
    const svg = buildTitleSvg({ ...base, text: '시바 신사' })
    expect(svg).toContain('시바 신사')
    expect(svg).toContain('linearGradient')
    expect(svg).toContain('stroke-width="5"')
  })

  it('글자가 길수록 글자 크기가 줄어 폭 86% 안에 든다', () => {
    const size = (text: string): number => Number(/font-size="([\d.]+)"/.exec(buildTitleSvg({ ...base, text }))?.[1])
    expect(size('아이돌 스테이지 라이브')).toBeLessThan(size('시바 신사'))
    expect(size('아이돌 스테이지 라이브') * 11 * 0.95).toBeLessThanOrEqual(1536 * 0.86 + 1)
  })

  it('XML 특수문자를 이스케이프한다', () => {
    expect(buildTitleSvg({ ...base, text: 'A&B' })).toContain('A&amp;B')
  })
})

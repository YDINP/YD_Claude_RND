export interface ComposeSpec {
  text: string
  width: number
  height: number
  top: string
  bottom: string
  stroke: string
  strokePx: number
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 글자 오버레이 SVG. 글자 수에 맞춰 글자 크기를 정하고(폭의 86% 안), 가운데에 둔다. 순수 함수. */
export function buildTitleSvg(spec: ComposeSpec): string {
  const chars = Math.max(1, [...spec.text].length)
  const fontSize = Math.min(spec.height * 0.56, (spec.width * 0.86) / (chars * 0.95))
  const cx = spec.width / 2
  const cy = spec.height / 2 + fontSize * 0.34
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${spec.width}" height="${spec.height}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${spec.top}"/><stop offset="1" stop-color="${spec.bottom}"/></linearGradient></defs>` +
    `<text x="${cx}" y="${cy}" text-anchor="middle" font-family="Malgun Gothic, Noto Sans CJK KR, sans-serif" font-weight="800" ` +
    `font-size="${fontSize.toFixed(1)}" fill="url(#g)" stroke="${spec.stroke}" stroke-width="${spec.strokePx}" stroke-linejoin="round" paint-order="stroke">` +
    `${escapeXml(spec.text)}</text></svg>`
  )
}


/**
 * 정지 그림 전환(`transitions` 의 src 가 움직이지 않는 webp) 검사.
 * 영상 클립 계약(360x640·3초·정지 구간)은 애니메이션 WebP 용이라, 정지 그림은 따로 본다:
 * 세로 9:16 이고, 가로 360px 이상이며, 용량이 상한 안인지만 확인한다.
 */

/** 정지 그림 가로 최소(px). */
export const STILL_TRANSITION_MIN_WIDTH = 360
/** 세로/가로 목표 비율 9:16 과의 허용 오차. */
export const STILL_TRANSITION_ASPECT_TOLERANCE = 0.01
/** 용량 상한(바이트). 진입·종료 장면이 로딩을 늦추지 않게 한다. */
export const STILL_TRANSITION_MAX_BYTES = 400 * 1024

export interface StillWebpInfo {
  width: number
  height: number
  animated: boolean
}

/** 정지·애니메이션 WebP 의 캔버스 크기를 읽는다. 읽을 수 없으면 null. */
export function readWebpSize(buffer: Buffer): StillWebpInfo | null {
  if (buffer.length < 30) return null
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null
  const kind = buffer.toString('ascii', 12, 16)
  if (kind === 'VP8X') {
    const flags = buffer.readUInt8(20)
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1, animated: (flags & 0x02) !== 0 }
  }
  if (kind === 'VP8 ') {
    // 키프레임 시작 코드 9d 01 2a 뒤에 14비트 가로·세로.
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff, animated: false }
  }
  if (kind === 'VP8L') {
    const bits = buffer.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, animated: false }
  }
  return null
}

export interface StillTransitionReport {
  info: StillWebpInfo
  bytes: number
  problems: string[]
}

export function checkStillTransition(buffer: Buffer): StillTransitionReport {
  const info = readWebpSize(buffer)
  if (!info) throw new Error('WebP 크기를 읽을 수 없다')
  const problems: string[] = []
  if (info.animated) problems.push('애니메이션 WebP 다. 정지 그림 검사 대상이 아니다')
  if (info.width < STILL_TRANSITION_MIN_WIDTH) problems.push(`가로 ${info.width}px 다. ${STILL_TRANSITION_MIN_WIDTH}px 이상이어야 한다`)
  const ratio = info.width / info.height
  const target = 9 / 16
  if (Math.abs(ratio - target) / target > STILL_TRANSITION_ASPECT_TOLERANCE) {
    problems.push(`비율이 ${info.width}x${info.height}다. 세로 9:16 이어야 한다`)
  }
  if (buffer.length > STILL_TRANSITION_MAX_BYTES) {
    problems.push(`용량이 ${Math.round(buffer.length / 1024)}KB 다. ${STILL_TRANSITION_MAX_BYTES / 1024}KB 이하여야 한다`)
  }
  return { info, bytes: buffer.length, problems }
}

export function formatStillTransitionReport(label: string, report: StillTransitionReport): string {
  const status = report.problems.length === 0 ? 'OK  ' : 'FAIL'
  return `${status} ${label} — 정지 그림 ${report.info.width}x${report.info.height}, ${Math.round(report.bytes / 1024)}KB`
}

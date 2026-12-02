import { describe, expect, it } from 'vitest'
import { checkStillTransition, readWebpSize } from './stillTransitionCheck'

/** VP8L 정지 webp 머리만 흉내 낸다(크기 읽기용). */
function vp8l(width: number, height: number, padTo = 64): Buffer {
  const buf = Buffer.alloc(padTo)
  buf.write('RIFF', 0, 'ascii')
  buf.writeUInt32LE(padTo - 8, 4)
  buf.write('WEBP', 8, 'ascii')
  buf.write('VP8L', 12, 'ascii')
  buf.writeUInt32LE(padTo - 20, 16)
  buf.writeUInt8(0x2f, 20)
  buf.writeUInt32LE((width - 1) | ((height - 1) << 14), 21)
  return buf
}

describe('checkStillTransition', () => {
  it('VP8L 크기를 읽는다', () => {
    expect(readWebpSize(vp8l(720, 1280))).toMatchObject({ width: 720, height: 1280, animated: false })
  })
  it('9:16 정지 그림은 통과한다', () => {
    expect(checkStillTransition(vp8l(720, 1280)).problems).toEqual([])
  })
  it('비율이 다르면 잡는다', () => {
    expect(checkStillTransition(vp8l(800, 1000)).problems.join()).toContain('9:16')
  })
  it('너무 작으면 잡는다', () => {
    expect(checkStillTransition(vp8l(180, 320)).problems.join()).toContain('이상')
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { safeParseGameMath } from './schema.js'
import { marbleTriggerChance } from './pegBoardSchema.js'

const RAW = JSON.parse(readFileSync(new URL('../../../games/marble-arcade/math.json', import.meta.url), 'utf8')) as Record<string, unknown>

type Json = Record<string, unknown>

function variant(change: (math: Json) => void): Json {
  const copy = JSON.parse(JSON.stringify(RAW)) as Json
  change(copy)
  return copy
}

function peg(math: Json): Json {
  return math['pegBoard'] as Json
}

function messages(json: Json): string[] {
  const parsed = safeParseGameMath(json)
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message)
}

describe('pegBoard 스키마', () => {
  it('marble-arcade math.json은 통과한다', () => {
    expect(messages(RAW)).toEqual([])
  })

  it('스캐터 2개 이상 확률 = 1/172(정확)', () => {
    const p = marbleTriggerChance(3, 447, 2)
    expect(1 / p).toBeCloseTo(172.0, 0)
    expect(marbleTriggerChance(5, 447, 2)).toBeCloseTo(0.01825, 4)
  })

  const broken: [string, (math: Json) => void, RegExp][] = [
    ['payModel 불일치', (m) => { m['payModel'] = 'lines' }, /payModel이 'pegBoard'일 때만/],
    ['pegBoard 없는 pegBoard 팩', (m) => { delete m['pegBoard'] }, /pegBoard 설정이 필요하다/],
    ['칸 값 비대칭', (m) => { (peg(m)['values'] as number[])[0] = 15 }, /좌우 대칭/],
    ['칸 값 길이', (m) => { (peg(m)['values'] as number[]).pop() }, /rows \+ 1/],
    ['배수 상한 2의 거듭제곱 아님', (m) => { (peg(m)['goldenPins'] as Json)['cap'] = 6 }, /2의 거듭제곱/],
    ['켤 핀이 모자람', (m) => { (peg(m)['falls'] as Json)['lightPerDrop'] = 5 }, /핀 수\(55\)보다 많다/],
    ['리트리거 발산', (m) => { (peg(m)['falls'] as Json)['retrigger'] = 60 }, /발산/],
    ['reels ≠ 폭포 구슬 수', (m) => { m['reels'] = 4; (m['strips'] as unknown[]).pop() }, /폭포 구슬 수/],
    ['paytable 비어야 함', (m) => { m['paytable'] = { marble: { 1: 1 } } }, /paytable은 비어 있어야/],
    ['scatter 설정 금지', (m) => { m['scatter'] = { symbol: 'star' } }, /pegBoard와 scatter/],
    ['정수 코인', (m) => { (peg(m)['falls'] as Json)['values'] = [16, 2, 1, 0.05, 0.05, 0.05, 0.05, 0.05, 1, 2, 16] }, /정수가 아니다/],
    ['스캐터 id 불일치', (m) => { (peg(m)['star'] as Json)['symbol'] = 'marble' }, /스캐터 심볼/],
    ['스트립에 스캐터', (m) => { (m['strips'] as string[][])[0] = ['star'] }, /일반 구슬/],
    ['round 필요', (m) => { delete m['round'] }, /round.maxWinCap/],
  ]
  for (const [name, change, pattern] of broken) {
    it(`거절: ${name}`, () => {
      const found = messages(variant(change))
      expect(found.some((message) => pattern.test(message)), found.join(' / ')).toBe(true)
    })
  }
})

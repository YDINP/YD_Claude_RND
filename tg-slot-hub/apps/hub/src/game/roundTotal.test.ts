import { describe, expect, it } from 'vitest'
import { t } from '../i18n'
import {
  buildRoundTotal,
  freeSpinsRoundKind,
  roundTotalLabelKey,
  roundTotalLineOf,
  roundTotalOf,
  type RoundTotalKind,
} from './roundTotal'
import { withForgePopup, withGardenPopup } from './roundFlow'
import { floorMultipleLabel } from '../components/game/winTiers'

const tk = (key: Parameters<typeof t>[1], vars?: Record<string, string | number>): string => t('ko', key, vars)
const exit = { kind: 'freeSpinsExit', totalWin: 632 } as const

describe('roundTotalOf', () => {
  it('종료 팝업만 합계가 된다', () => {
    expect(roundTotalOf(null, { kind: 'freeSpins' })).toBeNull()
    expect(roundTotalOf({ kind: 'freeSpinsEntry', spins: 8, multiplier: 1 }, { kind: 'freeSpins' })).toBeNull()
    expect(roundTotalOf(exit, { kind: 'order', spins: 10, totalBet: 40 })).toEqual({
      kind: 'order',
      amount: 632,
      spins: 10,
      betMultiple: 15.8,
    })
  })

  it('베팅·판 수를 모르면 키를 싣지 않는다', () => {
    expect(roundTotalOf(exit, { kind: 'freeSpins' })).toEqual({ kind: 'freeSpins', amount: 632 })
  })
})

describe('freeSpinsRoundKind', () => {
  it('피처 구성으로 라운드 종류를 고른다', () => {
    expect(freeSpinsRoundKind({ frostRespin: {} })).toBe('frost')
    expect(freeSpinsRoundKind({ orderRound: {} })).toBe('order')
    expect(freeSpinsRoundKind({ forgeRail: {} })).toBe('forge')
    expect(freeSpinsRoundKind({ growBoard: {} })).toBe('garden')
    expect(freeSpinsRoundKind({})).toBe('freeSpins')
    expect(freeSpinsRoundKind(null)).toBe('freeSpins')
  })
})

describe('roundTotalLineOf · 라벨', () => {
  const cases: [RoundTotalKind, string][] = [
    ['freeSpins', '프리스핀 8회 · 베팅의 15.8배'],
    ['order', '라운드 스핀 8회 · 베팅의 15.8배'],
    ['forge', '프리스핀 8회 · 베팅의 15.8배'],
    ['garden', '정원 프리스핀 8회 · 베팅의 15.8배'],
    ['frost', '프리스핀 8회 · 베팅의 15.8배'],
  ]
  it.each(cases)('%s', (kind, line) => {
    const total = buildRoundTotal(kind, 632, 8, 40)
    expect(roundTotalLabelKey(total)).toBe('roundTotalLabel')
    expect(roundTotalLineOf(total, tk)).toBe(line)
  })

  it('코인 리스핀은 자기 라벨과 «판 수 없음» 문구를 쓴다', () => {
    const total = buildRoundTotal('coinRespin', 4400, undefined, 100)
    expect(roundTotalLabelKey(total)).toBe('coinRespinTotalLabel')
    expect(roundTotalLineOf(total, tk)).toBe('코인 리스핀 · 베팅의 44.0배')
  })

  it('핀 판(구슬 폭포)은 자기 라벨과 «판» 단위를 쓴다', () => {
    expect(freeSpinsRoundKind({ pegBoard: {} })).toBe('pegBoard')
    const total = buildRoundTotal('pegBoard', 1920, 6, 40)
    expect(roundTotalLabelKey(total)).toBe('marbleFallsRoundTotal')
    expect(roundTotalLineOf(total, tk)).toBe('구슬 폭포 6판 · 베팅의 48.0배')
  })

  it('카드 판(프리 딜)은 자기 라벨과 «번» 단위를 쓴다', () => {
    expect(freeSpinsRoundKind({ cardDeal: {} })).toBe('cardDeal')
    const total = buildRoundTotal('cardDeal', 940, 6, 20)
    expect(roundTotalLabelKey(total)).toBe('teahouseRoundTotalLabel')
    expect(roundTotalLineOf(total, tk)).toBe('프리 딜 6번 · 베팅의 47.0배')
  })

  it('베팅 미만이면 배수를 뺀다', () => {
    expect(roundTotalLineOf(buildRoundTotal('freeSpins', 30, 8, 40), tk)).toBe('프리스핀 8회')
  })

  it('판 수를 모르면 «끝»', () => {
    expect(roundTotalLineOf(buildRoundTotal('freeSpins', 400, undefined, 40), tk)).toBe('프리스핀 끝 · 베팅의 10.0배')
  })

  it('영어 문구', () => {
    const en = (key: Parameters<typeof t>[1], vars?: Record<string, string | number>): string => t('en', key, vars)
    expect(roundTotalLineOf(buildRoundTotal('frost', 4055, 8, 50), en)).toBe('Free spins ×8 · 81.1× bet')
  })
})

describe('종료 팝업 배수와 라운드 합계 패널 배수', () => {
  it('화로·정원 팝업은 패널과 같은 «베팅의 N배»를 말한다(250 ÷ 100 = 2.5, 반올림해 3으로 부풀리지 않는다)', () => {
    const forge = withForgePopup(
      { to: 'base', popup: { kind: 'freeSpinsExit', totalWin: 250 } },
      { totalBet: 100, freeSpinsSummary: { total: 250, spins: 10, forgeHeat: 3, forgeFulls: 0, bestSpin: 120 } },
    ).popup
    const garden = withGardenPopup(
      { to: 'base', popup: { kind: 'freeSpinsExit', totalWin: 1269 } },
      { freeSpinsSummary: { total: 1269, spins: 8, garden: { maxSize: 6, bestSeed: 3, bestSpinWin: 400, topUp: 0 } } },
      100,
    ).popup
    if (forge.kind !== 'freeSpinsExit' || forge.forge === undefined) throw new Error('화로 요약 없음')
    if (garden.kind !== 'freeSpinsExit' || garden.garden === undefined) throw new Error('정원 요약 없음')
    const panel = (amount: number) =>
      roundTotalLineOf(buildRoundTotal('forge', amount, 10, 100), tk).split(' · ').pop()
    expect(tk('forgeExitBetMultiple', { n: floorMultipleLabel(forge.forge.betMultiple) })).toBe(panel(250))
    expect(tk('gardenRoundMultiple', { n: floorMultipleLabel(garden.garden.betMultiple) })).toBe(panel(1269))
    expect(panel(250)).toBe(tk('roundTotalBetMultiple', { x: '2.5' }))
  })
})

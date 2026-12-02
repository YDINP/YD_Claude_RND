import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSeededRng, parseGameMath, spin, type GameMath } from '@tgslot/slot-engine'
import type { SpinResponse } from '@tgslot/shared'
import { buildSpinToOptions } from '../../store/game'
import { useSettingsStore } from '../../store/settings'
import { ToyTurnBand } from './ToyTurnBand'
import { ToyBoxBoardHelp, ToyBoxFairNote, ToyBoxFreeHelp, ToyBoxTurnHelp } from './ToyBoxHelp'
import { ToyBoxSummary } from './ToyBoxSummary'

function loadMath(gameId: string): GameMath {
  const path = resolve(process.cwd(), '..', '..', 'games', gameId, 'math.json')
  return parseGameMath(JSON.parse(readFileSync(path, 'utf8')) as unknown)
}

const toy = loadMath('turning-toy-box')
const plain = loadMath('classic-777')
const view = { multiplier: 4, lapFilled: 3, atMax: false, stars: 2, pulse: 0, keyPulse: 0 }

beforeEach(() => useSettingsStore.setState({ locale: 'ko' }))
afterEach(cleanup)

describe('ToyTurnBand', () => {
  it('기본 게임: 한 바퀴 칸 · 다음 배수 · 스캐터 칸(규칙 문장 없음)', () => {
    const { container } = render(
      <ToyTurnBand view={view} top={500} inFreeSpins={false} freeLeft={0} freeTotal={0} trigger={3} reducedMotion={false} />,
    )
    expect(container.querySelectorAll('.hub-toy-band__quarter--on')).toHaveLength(3)
    expect(screen.getByText('×4')).toBeTruthy()
    expect(container.querySelectorAll('.hub-toy-band__star-glyph--on')).toHaveLength(2)
    expect(container.querySelector('.hub-toy-band__free')).toBeNull()
  })

  it('프리스핀: 스캐터 칸 대신 남은 횟수, ×10이면 «최대»', () => {
    const { container } = render(
      <ToyTurnBand view={{ ...view, multiplier: 10, atMax: true }} top={500} inFreeSpins freeLeft={7} freeTotal={10} trigger={3} reducedMotion />,
    )
    expect(screen.getByText('프리스핀 7/10')).toBeTruthy()
    expect(screen.getByText('최대')).toBeTruthy()
    expect(container.querySelector('.hub-toy-band--max')).not.toBeNull()
  })

  it('위치를 아직 못 쟀으면 그리지 않는다', () => {
    const { container } = render(
      <ToyTurnBand view={view} top={null} inFreeSpins={false} freeLeft={0} freeTotal={0} trigger={3} reducedMotion={false} />,
    )
    expect(container.firstChild).toBeNull()
  })

  it('전환 그림이 덮는 동안(veiled)에는 띠를 감춘다', () => {
    const { container, rerender } = render(
      <ToyTurnBand view={view} top={500} inFreeSpins={false} freeLeft={0} freeTotal={0} trigger={3} reducedMotion={false} />,
    )
    expect(container.querySelector('.hub-toy-band--veiled')).toBeNull()
    rerender(<ToyTurnBand view={view} top={500} inFreeSpins={false} freeLeft={0} freeTotal={0} trigger={3} reducedMotion={false} veiled />)
    expect(container.querySelector('.hub-toy-band--veiled')).not.toBeNull()
  })
})

describe('도움말·결과', () => {
  it('도움말 네 조각이 math.json 수치를 쓴다', () => {
    render(
      <>
        <ToyBoxBoardHelp math={toy} />
        <ToyBoxTurnHelp math={toy} />
        <ToyBoxFreeHelp math={toy} />
        <ToyBoxFairNote math={toy} />
      </>,
    )
    expect(screen.getByText(/총 베팅 ÷ 50/)).toBeTruthy()
    expect(screen.getByText(/태엽 열쇠 와일드 2개가 떨어져요\(프리스핀은 3개\)/)).toBeTruthy()
    expect(screen.getByText('3장 → 10회')).toBeTruthy()
    expect(screen.getByText('5장 → 15회')).toBeTruthy()
    expect(screen.getByText(/라운드 최대 30회/)).toBeTruthy()
    expect(screen.getByText(/베팅의 5,000배/)).toBeTruthy()
    expect(screen.getByText('결과는 출발 전에 서버가 정해요. 화면을 누르는 때나 속도는 결과를 바꾸지 않아요.')).toBeTruthy()
  })

  it('결과 화면: 베팅의 ×N · 마지막 배수 · 회전 · 한 바퀴 · 최고 스핀', () => {
    render(<ToyBoxSummary data={{ turns: 23, multiplier: 10, laps: 5, bestSpin: 1592, totalWin: 3493, totalBet: 50 }} />)
    expect(screen.getByText('베팅의 ×69.9')).toBeTruthy()
    expect(screen.getByText('23번')).toBeTruthy()
    expect(screen.getByText('5번')).toBeTruthy()
    expect(screen.getByText('+1,592')).toBeTruthy()
  })
})

describe('buildSpinToOptions — 장난감 상자 팩', () => {
  it('turnBox 옵션을 싣고, 다른 팩에는 없다', () => {
    const result = spin(toy, { totalBet: 50 }, createSeededRng('toy-options'))
    const response = { ...result, isFreeSpin: false, totalBet: 50, freeSpins: null } as unknown as SpinResponse
    const options = buildSpinToOptions(response, toy)
    expect(options?.turnBox).toEqual({
      freeSpin: false,
      turnsStart: 0,
      under: result.totalWin > 0 && result.totalWin < 50,
    })
    expect(buildSpinToOptions(response, plain)?.turnBox).toBeUndefined()
  })
})

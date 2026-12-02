/**
 * 공통 개선 T1 — 피처 라운드가 끝나 종료 팝업이 뜨면 당첨 패널이 «라운드 합계»(라벨·금액·아래 줄)를 말하고,
 * 다음 스핀에서 지워진다. 순수 계산은 roundTotal.test.ts, 여기서는 GameScreen 배선만 본다.
 */
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FreeSpinsState, SpinResponse } from '@tgslot/shared'

vi.mock('@tgslot/renderer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tgslot/renderer')>()),
  createSlotRenderer: vi.fn(() => ({
    ready: Promise.resolve(),
    spinTo: vi.fn().mockResolvedValue(undefined),
    showWins: vi.fn().mockResolvedValue(undefined),
    skipWins: vi.fn(),
    clearWins: vi.fn(),
    setSpinSpeed: vi.fn(),
    setSpinningIdle: vi.fn(),
    setMode: vi.fn().mockResolvedValue(undefined),
    resize: vi.fn(),
    destroy: vi.fn(),
  })),
  loadTheme: vi.fn().mockResolvedValue({
    symbols: {},
    palette: { frame: '#000000', reelBg: '#000000', winLine: ['#ffffff'], text: '#ffffff' },
  }),
}))

vi.mock('../../sdk/api', async () => {
  const actual = await vi.importActual<typeof import('../../sdk/api')>('../../sdk/api')
  return {
    ...actual,
    getGameMath: vi.fn(),
    spin: vi.fn(),
    getGameState: vi.fn(),
    getMe: vi.fn(),
    getRoundSeed: vi.fn(),
    gamble: vi.fn(),
    collectGamble: vi.fn(),
  }
})

import { getGameMath, spin as apiSpin, getGameState } from '../../sdk/api'
import { useGameStore } from '../../store/game'
import { useSessionStore } from '../../store/session'
import { useGamesStore } from '../../store/games'
import { useHubStore } from '../../store/hub'
import { useSettingsStore } from '../../store/settings'
import { GameScreen } from './GameScreen'

const rawMath = {
  id: 'classic-777',
  reels: 3,
  rows: 3,
  symbols: [
    { id: 'seven', name: { en: 'Seven' } },
    { id: 'bar', name: { en: 'Bar' } },
  ],
  strips: [
    ['seven', 'bar', 'seven'],
    ['seven', 'bar', 'seven'],
    ['seven', 'bar', 'seven'],
  ],
  paylines: [[1, 1, 1]],
  paytable: { seven: { 3: 10 }, bar: { 3: 5 } },
  betLevels: [10, 20, 50],
  rtpTarget: 0.96,
  volatility: 'medium',
}

const fsState = (left: number): FreeSpinsState => ({ gameId: 'classic-777', left, total: 8, multiplier: 1, totalBet: 40, accumulatedWin: 532 })

function response(overrides: Partial<SpinResponse>): SpinResponse {
  return {
    roundId: 'r-last',
    stops: [0, 0, 0],
    grid: [['bar', 'seven', 'bar']],
    wins: [],
    totalBet: 40,
    totalWin: 100,
    wallet: { coins: 1632, gems: 0 },
    seedHash: 'hash',
    nonce: 1,
    jackpot: 0,
    isFreeSpin: true,
    features: [],
    freeSpins: null,
    mutations: [],
    freeSpinsSummary: { total: 632, spins: 8 },
    ...overrides,
  }
}

const spinButton = (): HTMLButtonElement => {
  const btn = document.querySelector('.hub-game-screen__spin')
  if (!(btn instanceof HTMLButtonElement)) throw new Error('spin button not found')
  return btn
}

describe('GameScreen 라운드 합계 패널(T1)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    useGameStore.getState().reset()
    useSettingsStore.setState({ spinSpeed: 'normal', locale: 'en', reducedMotion: true })
    useGamesStore.setState({ status: 'ready', games: [], errorMessage: null })
    useHubStore.setState({ status: 'idle', errorMessage: null, bonusStatus: null, jackpot: null, missions: null, leaderboard: null, levelInfo: null })
    useSessionStore.setState({
      status: 'ready',
      token: 'test-token',
      user: { id: 'u1', telegramId: 1, firstName: 'Dev', locale: 'en', level: 1, xp: 0 },
      wallet: { coins: 1000, gems: 0 },
      errorMessage: null,
      refreshError: null,
    })
    vi.mocked(getGameMath).mockResolvedValue(rawMath)
    vi.mocked(getGameState).mockResolvedValue({ freeSpins: fsState(1), state: { freeSpins: fsState(1), gamble: null } })
  })

  afterEach(() => {
    useGameStore.getState().reset()
  })

  it('종료 팝업이 뜨면 라벨·금액·아래 줄이 같은 라운드 총액을 말하고, 다음 스핀에서 지워진다', async () => {
    const { container } = render(<GameScreen gameId="classic-777" />)
    await waitFor(() => expect(useGameStore.getState().freeSpins).not.toBeNull())
    await waitFor(() => expect(spinButton()).not.toBeDisabled())

    vi.mocked(apiSpin).mockResolvedValueOnce(response({}))
    await act(async () => {
      spinButton().click()
    })
    await waitFor(() => expect(container.querySelector('.hub-win-strip__label')).toHaveTextContent('Round total'))
    expect(container.querySelector('.hub-win-strip__amount')).toHaveTextContent('632')
    expect(screen.getByText('Free spins ×8 · 15.8× bet')).toBeInTheDocument()

    await act(async () => {
      useGameStore.getState().dismissRoundPopup()
      // 목 렌더러는 커튼 이벤트를 내지 않는다 — 복귀 커튼이 걷힌 것으로 알린다.
      useGameStore.getState().notifyCurtain('base', 'start')
      useGameStore.getState().notifyCurtain('base', 'end')
    })
    expect(useGameStore.getState().roundFlow.kind).toBe('idle')
    await waitFor(() => expect(spinButton()).not.toBeDisabled())
    vi.mocked(apiSpin).mockResolvedValueOnce(
      response({ roundId: 'r-next', isFreeSpin: false, totalWin: 0, wallet: { coins: 1592, gems: 0 }, freeSpinsSummary: undefined }),
    )
    await act(async () => {
      spinButton().click()
    })
    await waitFor(() => expect(vi.mocked(apiSpin)).toHaveBeenCalledTimes(2))
    expect(container.querySelector('.hub-win-strip__label')).not.toHaveTextContent('Round total')
    expect(screen.queryByText('Free spins ×8 · 15.8× bet')).not.toBeInTheDocument()
  })
})

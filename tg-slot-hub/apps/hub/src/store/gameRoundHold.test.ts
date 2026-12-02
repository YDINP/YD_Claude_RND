import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../sdk/api', async () => {
  const actual = await vi.importActual<typeof import('../sdk/api')>('../sdk/api')
  return { ...actual, getGameMath: vi.fn(), spin: vi.fn(), getMe: vi.fn(), getGameState: vi.fn() }
})

import type { FreeSpinsState, SpinResponse } from '@tgslot/shared'
import { getGameMath, spin as apiSpin, getGameState } from '../sdk/api'
import { heldWalletCoins, roundHoldAfter, roundHoldBase, useGameStore, type SpinRenderer } from './game'
import { useSessionStore } from './session'

const mockedGetGameMath = vi.mocked(getGameMath)
const mockedApiSpin = vi.mocked(apiSpin)
const mockedGetGameState = vi.mocked(getGameState)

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

function response(overrides: Partial<SpinResponse>): SpinResponse {
  return {
    roundId: 'r0',
    stops: [0, 0, 0],
    grid: [['seven', 'seven', 'seven']],
    wins: [],
    totalBet: 1000,
    totalWin: 0,
    wallet: { coins: 990, gems: 0 },
    seedHash: 'hash',
    nonce: 0,
    jackpot: 0,
    isFreeSpin: true,
    features: [],
    freeSpins: null,
    mutations: [],
    ...overrides,
  }
}

function fsState(left: number): FreeSpinsState {
  return { gameId: 'classic-777', left, total: 3, multiplier: 1, totalBet: 1000, accumulatedWin: 0 }
}

function makeRenderer(): SpinRenderer {
  return { spinTo: vi.fn().mockResolvedValue(undefined), showWins: vi.fn().mockResolvedValue(undefined), setMode: vi.fn() }
}

const walletCoins = (): number | undefined => useSessionStore.getState().wallet?.coins

describe('라운드 덜어 두기 — 순수 함수', () => {
  it('프리스핀 판은 누적하고 라운드 밖 판은 0으로 돌아간다', () => {
    expect(roundHoldAfter(0, { isFreeSpin: true, totalWin: 100 })).toBe(100)
    expect(roundHoldAfter(100, { isFreeSpin: true, totalWin: 0 })).toBe(100)
    expect(roundHoldAfter(100, { isFreeSpin: true, totalWin: 250 })).toBe(350)
    expect(roundHoldAfter(350, { isFreeSpin: false, totalWin: 40 })).toBe(0)
  })

  it('라운드 도중 표시 잔액이 이미 서버 값이면(/me 갱신) 덜어 둔 몫을 다시 빼지 않는다', () => {
    expect(roundHoldBase(100, 1000, 1100)).toBe(100)
    expect(roundHoldBase(100, 1100, 1100)).toBe(0)
    expect(roundHoldBase(0, 1100, 1100)).toBe(0)
    expect(roundHoldBase(100, null, 1100)).toBe(100)
  })

  it('표시 잔액 = 서버 − 덜어 둔 몫(음수 없음)', () => {
    expect(heldWalletCoins(1000, 350)).toBe(650)
    expect(heldWalletCoins(1000, 0)).toBe(1000)
    expect(heldWalletCoins(100, 350)).toBe(0)
  })
})

describe('라운드 덜어 두기 — 스토어', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    // 프리스핀 자동 진행 예약(실시간 타이머)이 목 응답을 먼저 가져가지 않게 시계를 멈춘다.
    localStorage.clear()
    useGameStore.getState().reset()
    mockedGetGameState.mockResolvedValue({ freeSpins: null, state: { freeSpins: null, gamble: null } })
    useSessionStore.setState({
      status: 'ready',
      token: 'test-token',
      user: { id: 'u1', telegramId: 1, firstName: 'Dev', locale: 'en', level: 1, xp: 0 },
      wallet: { coins: 1000, gems: 0 },
      errorMessage: null,
      refreshError: null,
    })
  })

  async function load(): Promise<void> {
    mockedGetGameMath.mockResolvedValue(rawMath)
    await useGameStore.getState().load('classic-777')
    useGameStore.getState().setRenderer(makeRenderer())
  }

  async function playRound(): Promise<void> {
    // 프리스핀 3판(100·0·250). 서버 지갑은 판마다 이미 오른 값이다.
    useGameStore.setState({ freeSpins: fsState(3) })
    mockedApiSpin.mockResolvedValueOnce(
      response({ roundId: 'a', totalWin: 100, wallet: { coins: 1100, gems: 0 }, freeSpins: fsState(2) }),
    )
    await useGameStore.getState().spin()
    mockedApiSpin.mockResolvedValueOnce(response({ roundId: 'b', totalWin: 0, wallet: { coins: 1100, gems: 0 }, freeSpins: fsState(1) }))
    await useGameStore.getState().spin()
    mockedApiSpin.mockResolvedValueOnce(
      response({ roundId: 'c', totalWin: 250, wallet: { coins: 1350, gems: 0 }, freeSpins: null }),
    )
    await useGameStore.getState().spin()
  }

  it('라운드 동안 표시 잔액은 그대로이고, 종료 팝업을 닫으면 서버 값이 된다', async () => {
    await load()
    await playRound()
    // 서버 1350 − 덜어 둔 350 = 1000(라운드 시작 값).
    expect(walletCoins()).toBe(1000)
    expect(useGameStore.getState().roundFlow.kind).toBe('popup')
    useGameStore.getState().dismissRoundPopup()
    expect(walletCoins()).toBe(1350)
  })

  it('종료 팝업이 뜬 채 화면을 나가면 즉시 서버 값이다', async () => {
    await load()
    await playRound()
    expect(walletCoins()).toBe(1000)
    useGameStore.getState().reset()
    expect(walletCoins()).toBe(1350)
  })

  it('프리스핀 도중 /me 갱신으로 서버 값이 된 뒤 다음 판이 와도 잔액이 내려가지 않는다', async () => {
    await load()
    useGameStore.setState({ freeSpins: fsState(3) })
    mockedApiSpin.mockResolvedValueOnce(
      response({ roundId: 'a', totalWin: 100, wallet: { coins: 1100, gems: 0 }, freeSpins: fsState(2) }),
    )
    await useGameStore.getState().spin()
    expect(walletCoins()).toBe(1000)
    useSessionStore.setState({ wallet: { coins: 1100, gems: 0 } })
    mockedApiSpin.mockResolvedValueOnce(
      response({ roundId: 'b', totalWin: 50, wallet: { coins: 1150, gems: 0 }, freeSpins: fsState(1) }),
    )
    await useGameStore.getState().spin()
    // 갱신 뒤에는 이번 판 몫(50)만 덜어 둔다: 1150 − 50 = 1100(갱신 때 보인 값 그대로).
    expect(walletCoins()).toBe(1100)
  })

  it('/me 갱신으로 이미 서버 값이면 팝업을 닫아도 더하지 않는다', async () => {
    await load()
    await playRound()
    useSessionStore.setState({ wallet: { coins: 1350, gems: 0 } })
    useGameStore.getState().dismissRoundPopup()
    expect(walletCoins()).toBe(1350)
  })
})

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GameStateResponseSchema, SpinResponseSchema } from '@tgslot/shared'
import type { DealCarry, FeatureTrigger, SpinDebugPreset, SpinResponse } from '@tgslot/shared'
import { CARD_BACK, createSeededRng, handStrength, parseGameMath, revealHints, spin, summarizeDealRound } from '@tgslot/slot-engine'
import type { CardDealTrigger, Rng } from '@tgslot/slot-engine'
import { emptyTheme, parseGameManifest, toGameSummary } from '@tgslot/game-sdk'
import { createApp } from '../app.js'
import { MemoryRepos } from '../repos/memory.js'
import { loadGamePacks } from '../games/packs.js'
import type { GamePack } from '../games/packs.js'
import { createGameRegistry } from '../games/registry.js'
import type { ApiConfig } from '../config.js'
import { JACKPOT_ODDS_DENOMINATOR } from '../economy/config.js'
import type { RoundSeedResponse } from './rounds.js'

const GAME_ID = 'poker-tea-house'
const BET = 20

/** 아트가 오기 전이라 `hidden`·썸네일 없음. 수학·manifest만으로 팩을 만들고 status만 `live`로(테스트 전용). */
function pokerPack(): GamePack {
  const read = (file: string): unknown =>
    JSON.parse(readFileSync(new URL(`../../../../games/${GAME_ID}/${file}`, import.meta.url), 'utf8'))
  const rawMath = read('math.json')
  const manifest = { ...parseGameManifest(read('manifest.json')), status: 'live' as const }
  return {
    id: GAME_ID,
    manifest,
    math: parseGameMath(rawMath),
    theme: emptyTheme(),
    hasTheme: false,
    prompts: null,
    fx: {},
    hasFxSource: false,
    rawFx: {},
    rawMath,
    summary: toGameSummary(manifest),
  }
}

const MATH = pokerPack().math
const classic = loadGamePacks().find((pack) => pack.id === 'classic-777')

function makeConfig(): ApiConfig {
  return {
    telegramBotToken: '123456:TEST-BOT-TOKEN-abcdefghijklmnopqrstuvwxyz',
    jwtSecret: 'test-secret-at-least-32-characters-long',
    databaseUrl: undefined,
    port: 8787,
    allowDevAuth: true,
    allowDebugSpin: true,
    corsOrigin: '*',
    spinLockTimeoutMs: 15_000,
  }
}

interface Harness {
  app: ReturnType<typeof createApp>
  repos: MemoryRepos
  token: string
  userId: string
  calls: Map<string, number[]>
}

async function setup(): Promise<Harness> {
  const repos = new MemoryRepos()
  const calls = new Map<string, number[]>()
  const spinRng = (seed: string, nonce: number): Rng => {
    const inner = createSeededRng(`${seed}:${nonce}`)
    const log: number[] = []
    calls.set(`${seed}:${nonce}`, log)
    return {
      nextInt: (max) => {
        log.push(max)
        return inner.nextInt(max)
      },
    }
  }
  const packs = [pokerPack(), ...(classic ? [classic] : [])]
  const app = createApp({ config: makeConfig(), repos, games: createGameRegistry(packs), spinRng })
  const res = await app.request('/auth/telegram', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ initData: 'mock:9520:TeaHouse' }),
  })
  const body = (await res.json()) as { token: string; user: { id: string } }
  return { app, repos, token: body.token, userId: body.user.id, calls }
}

async function spinRaw(h: Harness, key: string, preset?: SpinDebugPreset, gameId = GAME_ID, totalBet = BET): Promise<Response> {
  return h.app.request(`/games/${gameId}/spin`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${h.token}` },
    body: JSON.stringify({ totalBet, idempotencyKey: key, ...(preset ? { debug: { preset, maxTries: 20000 } } : {}) }),
  })
}

async function spinOk(h: Harness, key: string, preset?: SpinDebugPreset): Promise<SpinResponse> {
  const res = await spinRaw(h, key, preset)
  expect(res.status).toBe(200)
  return SpinResponseSchema.parse(await res.json())
}

function dealOf(features: FeatureTrigger[]): Extract<FeatureTrigger, { type: 'cardDeal' }> {
  const feature = features.find((candidate) => candidate.type === 'cardDeal')
  if (feature?.type !== 'cardDeal') throw new Error('cardDeal 피처가 없다')
  return feature
}

async function state(h: Harness) {
  return GameStateResponseSchema.parse(
    await (await h.app.request(`/games/${GAME_ID}/state`, { headers: { authorization: `Bearer ${h.token}` } })).json(),
  )
}

describe('poker-tea-house 카드 판 API', () => {
  it('유료 딜: 판 = 카드 25장(뒷면 없음), 모든 딜에 cardDeal, 당첨 줄 = payKind hand + cardLine', async () => {
    const h = await setup()
    for (let i = 0; i < 6; i += 1) {
      const body = await spinOk(h, `tea-paid-${String(i).padStart(4, '0')}`)
      expect(body.grid.flat()).toHaveLength(25)
      expect(new Set(body.grid.flat()).size).toBe(25)
      expect(body.grid.flat()).not.toContain(CARD_BACK)
      expect(body.stops).toEqual([0, 0, 0, 0, 0])
      const deal = dealOf(body.features)
      expect(deal.stage).toBe(0)
      expect(deal.dealWin).toBe(body.totalWin)
      expect(body.wins.reduce((sum, win) => sum + win.win, 0)).toBe(body.totalWin)
      for (const win of body.wins) {
        expect(win.payKind).toBe('hand')
        expect(win.line).toBe(-1)
        expect(win.cardLine).toBeGreaterThanOrEqual(0)
        expect(deal.hands[win.cardLine ?? -1]).toBe(win.symbol)
      }
      if (body.freeSpins !== null) break
    }
  })

  it('진입(dealRound) → 새로고침 복원 → 재전송 바이트 동일 → 시드 공개 재생(RNG 50 + 잭팟 1)', async () => {
    const h = await setup()
    const entry = await spinOk(h, 'tea-entry-0000', 'dealRound')
    expect(entry.features.find((feature) => feature.type === 'freeSpins')).toEqual({ type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false })
    expect(dealOf(entry.features).gold.length).toBeGreaterThanOrEqual(3)
    const initial = { dealt: 0, paid: 0, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 }
    expect(entry.freeSpins?.carry?.deal).toEqual(initial)
    expect((await state(h)).freeSpins?.carry?.deal).toEqual(initial)

    const free = await spinOk(h, 'tea-entry-0001')
    expect(free.isFreeSpin).toBe(true)
    const deal = dealOf(free.features)
    expect([deal.stage, deal.lowRank, deal.deckSize, deal.multiplier, deal.dealIndex]).toEqual([1, 3, 49, 1, 0])
    const restored = await state(h)
    expect(restored.freeSpins?.left).toBe(5)
    expect(restored.freeSpins?.carry?.deal?.dealt).toBe(1)
    expect(restored.freeSpins?.carry?.deal?.paid).toBe(free.totalWin)

    const second = await spinOk(h, 'tea-entry-0002')
    expect([dealOf(second.features).lowRank, dealOf(second.features).multiplier]).toEqual([4, 2])
    expect(second.grid.flat().every((id) => id === 'JOKER' || !/^[23]/.test(id))).toBe(true)

    // 같은 키 재전송: 바이트가 같고 원장은 1건(진입 딜)뿐이다.
    const again = await (await spinRaw(h, 'tea-entry-0002')).text()
    const { debug: _debug, ...rest } = second
    expect(JSON.parse(again)).toEqual(rest)
    expect(h.repos.countLedgerEntries(h.userId, 'spin_bet')).toBe(1)

    const reveal = (await (
      await h.app.request(`/rounds/${second.roundId}/seed`, { headers: { authorization: `Bearer ${h.token}` } })
    ).json()) as RoundSeedResponse
    expect(createHash('sha256').update(reveal.seed).digest('hex')).toBe(second.seedHash)
    expect(reveal.stateBefore?.carry?.deal?.dealt).toBe(1)
    const counted = { calls: 0, inner: createSeededRng(reveal.seedInput) }
    const replay = spin(MATH, { totalBet: reveal.totalBet }, { nextInt: (max) => (counted.calls++, counted.inner.nextInt(max)) }, reveal.stateBefore ?? undefined)
    expect(replay.grid).toEqual(second.grid)
    expect(replay.totalWin).toBe(second.totalWin)
    const replayed = replay.features.find((feature) => feature.type === 'cardDeal') as CardDealTrigger
    expect(replayed.hands).toEqual(dealOf(second.features).hands)
    expect(replayed.gold).toEqual(dealOf(second.features).gold)
    expect(counted.calls).toBe(50)
    const log = h.calls.get(reveal.seedInput) ?? []
    expect(log).toHaveLength(51)
    expect(log[50]).toBe(JACKPOT_ODDS_DENOMINATOR)
  }, 60_000)

  it('라운드 끝: freeSpinsSummary.deal = 이전 carry + 마지막 딜(엔진 요약)', async () => {
    const h = await setup()
    await spinOk(h, 'tea-end-000000', 'dealRound')
    let last: SpinResponse | undefined
    let carry: DealCarry = { dealt: 0, paid: 0, bestDeal: 0, bestDealIndex: null, bestHand: null, paidLines: 0 }
    let total = 0
    for (let i = 1; i <= 14; i += 1) {
      const before = (await state(h)).freeSpins?.carry?.deal
      if (before !== undefined) carry = before
      last = await spinOk(h, `tea-end-${String(i).padStart(6, '0')}`)
      total += last.totalWin
      if (last.freeSpins === null) break
    }
    expect(last?.freeSpins).toBeNull()
    const summary = last?.freeSpinsSummary
    expect(summary?.total).toBe(total)
    expect(summary?.deal).toEqual(summarizeDealRound(carry, dealOf(last?.features ?? []) as CardDealTrigger))
  }, 60_000)

  it('라운드 밖 프리셋: dealTease 금테 2장 · dealSqueeze 쪼기 · dealQuads 포카드 이상 · dealJoker 조커 낀 상', async () => {
    const h = await setup()
    const tease = await spinOk(h, 'tea-preset-0001', 'dealTease')
    expect(dealOf(tease.features).gold).toHaveLength(2)
    expect(tease.freeSpins).toBeNull()
    const squeeze = await spinOk(h, 'tea-preset-0002', 'dealSqueeze')
    expect(revealHints(squeeze.grid, { lowRank: 2 }, MATH.cardDeal!.tease).squeeze).toBe(true)
    const quads = dealOf((await spinOk(h, 'tea-preset-0003', 'dealQuads')).features)
    expect(quads.hands.some((hand) => handStrength(hand) >= handStrength('quads'))).toBe(true)
    const joker = dealOf((await spinOk(h, 'tea-preset-0004', 'dealJoker')).features)
    expect(joker.jokerAs.some((card, line) => card !== null && handStrength(joker.hands[line] ?? 'high') >= handStrength('trips'))).toBe(true)
  }, 60_000)

  it('라운드 중 프리셋: dealRetrigger +2딜 · dealBig 20배 이상', async () => {
    const h = await setup()
    await spinOk(h, 'tea-round-0000', 'dealRound')
    const retrigger = await spinOk(h, 'tea-round-0001', 'dealRetrigger')
    expect(retrigger.features.filter((feature) => feature.type === 'freeSpins')).toEqual([{ type: 'freeSpins', spins: 2, multiplier: 1, retrigger: true }])
    expect(retrigger.freeSpins?.total).toBe(8)
    const big = await spinOk(h, 'tea-round-0002', 'dealBig')
    expect(dealOf(big.features).dealWin).toBeGreaterThanOrEqual(20 * BET)
  }, 120_000)

  it('단계가 맞지 않거나 카드 판이 아닌 게임의 프리셋은 409', async () => {
    const h = await setup()
    const outside = await spinRaw(h, 'tea-409-000001', 'dealRetrigger')
    expect(outside.status).toBe(409)
    for (const preset of ['dealRound', 'dealTease', 'dealSqueeze', 'dealQuads', 'dealJoker', 'dealRetrigger', 'dealBig'] as const) {
      const res = await spinRaw(h, `classic-${preset}-01`, preset, 'classic-777', 100)
      expect(res.status).toBe(409)
      expect(((await res.json()) as { code: string }).code).toBe('DEBUG_NO_MATCH')
    }
  })

  it('공용 프리셋 win·lose는 cardDeal만 실린 딜을 평범한 딜로 본다', async () => {
    const h = await setup()
    const win = await spinOk(h, 'tea-common-0001', 'win')
    expect(win.totalWin).toBeGreaterThan(0)
    const lose = await spinOk(h, 'tea-common-0002', 'lose')
    expect(lose.totalWin).toBe(0)
    expect(lose.features.map((feature) => feature.type)).toEqual(['cardDeal'])
  })
})

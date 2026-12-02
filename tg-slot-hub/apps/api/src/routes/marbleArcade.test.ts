import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GameStateResponseSchema, SpinResponseSchema } from '@tgslot/shared'
import type { FeatureTrigger, SpinDebugPreset, SpinResponse } from '@tgslot/shared'
import { createSeededRng, parseGameMath, pathBin, spin, verifyMarbleDrop } from '@tgslot/slot-engine'
import type { MarbleDropOutcome, Rng } from '@tgslot/slot-engine'
import { emptyTheme, parseGameManifest, toGameSummary } from '@tgslot/game-sdk'
import { createApp } from '../app.js'
import { MemoryRepos } from '../repos/memory.js'
import { loadGamePacks } from '../games/packs.js'
import type { GamePack } from '../games/packs.js'
import { createGameRegistry } from '../games/registry.js'
import type { ApiConfig } from '../config.js'
import { JACKPOT_ODDS_DENOMINATOR } from '../economy/config.js'
import type { RoundSeedResponse } from './rounds.js'

const GAME_ID = 'marble-arcade'
const BET = 30

/** 아트가 오기 전이라 `hidden`·썸네일 없음. 수학·manifest만으로 팩을 만들고 status만 `live`로(테스트 전용). */
function marblePack(): GamePack {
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

const classic = loadGamePacks().find((pack) => pack.id === 'classic-777')
const MATH = marblePack().math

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
  const packs = [marblePack(), ...(classic ? [classic] : [])]
  const app = createApp({ config: makeConfig(), repos, games: createGameRegistry(packs), spinRng })
  const res = await app.request('/auth/telegram', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ initData: 'mock:9510:Marble' }),
  })
  const body = (await res.json()) as { token: string; user: { id: string } }
  return { app, repos, token: body.token, userId: body.user.id, calls }
}

async function spinRaw(
  h: Harness,
  key: string,
  options: { preset?: SpinDebugPreset; gameId?: string; buyFeature?: boolean } = {},
): Promise<Response> {
  return h.app.request(`/games/${options.gameId ?? GAME_ID}/spin`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${h.token}` },
    body: JSON.stringify({
      totalBet: BET,
      idempotencyKey: key,
      ...(options.preset ? { debug: { preset: options.preset, maxTries: 20000 } } : {}),
      ...(options.buyFeature ? { buyFeature: true } : {}),
    }),
  })
}

async function spinOk(h: Harness, key: string, preset?: SpinDebugPreset): Promise<SpinResponse> {
  const res = await spinRaw(h, key, preset === undefined ? {} : { preset })
  expect(res.status).toBe(200)
  return SpinResponseSchema.parse(await res.json())
}

function dropOf(features: FeatureTrigger[]): Extract<FeatureTrigger, { type: 'marbleDrop' }> {
  const feature = features.find((candidate) => candidate.type === 'marbleDrop')
  if (feature?.type !== 'marbleDrop') throw new Error('marbleDrop 피처가 없다')
  return feature
}

async function stateOf(h: Harness) {
  return GameStateResponseSchema.parse(
    await (await h.app.request(`/games/${GAME_ID}/state`, { headers: { authorization: `Bearer ${h.token}` } })).json(),
  )
}

describe('marble-arcade 핀 판·구슬 폭포 API', () => {
  it('유료 판: 1행 구슬 줄 3개, stops = 경로, 피처 marbleDrop, 지급 = 구슬 win 합', async () => {
    const h = await setup()
    const body = await spinOk(h, 'marble-paid-00001')
    expect(body.stops).toHaveLength(3)
    expect(body.grid).toHaveLength(1)
    expect(body.grid[0]).toHaveLength(3)
    expect(body.gridBefore).toEqual(body.grid)
    const drop = dropOf(body.features)
    expect(drop.falls).toBe(false)
    expect(drop.litBefore).toEqual([])
    expect(drop.marbles.map((marble) => marble.path)).toEqual(body.stops)
    for (const marble of drop.marbles) expect(marble.bin).toBe(pathBin(marble.path, 10))
    expect(verifyMarbleDrop(MATH, drop as MarbleDropOutcome)).toBe(true)
    expect(body.totalWin).toBe(drop.win)
    expect(body.wins.reduce((sum, win) => sum + win.win, 0)).toBe(body.totalWin)
  })

  it('진입(marbleFalls) → 새로고침 복원 → 폭포 판(핀 이월·구슬 5개) → 재전송 → 시드 공개 → 요약', async () => {
    const h = await setup()
    const entry = await spinOk(h, 'marble-falls-0000', 'marbleFalls')
    const entryDrop = dropOf(entry.features)
    expect(entryDrop.stars).toBeGreaterThanOrEqual(2)
    expect(entry.features).toContainEqual({ type: 'freeSpins', spins: 6, multiplier: 1, retrigger: false })
    expect(entry.freeSpins?.left).toBe(6)
    expect(entry.freeSpins?.carry?.marble).toEqual({ lit: [...entryDrop.litNew].sort((a, b) => a - b), paid: 0, bestMarble: 0 })
    // 새로고침: 서버 carry가 켜진 황금 핀·남은 판 수를 그대로 준다.
    const restored = await stateOf(h)
    expect(restored.freeSpins?.carry?.marble).toEqual(entry.freeSpins?.carry?.marble)
    expect(restored.freeSpins?.left).toBe(6)

    const firstText = await (await spinRaw(h, 'marble-falls-0001')).text()
    const first = SpinResponseSchema.parse(JSON.parse(firstText))
    expect(first.isFreeSpin).toBe(true)
    expect(first.stops).toHaveLength(5)
    expect(first.grid[0]).toHaveLength(5)
    const drop = dropOf(first.features)
    expect(drop.falls).toBe(true)
    expect(drop.litBefore).toEqual(entry.freeSpins?.carry?.marble?.lit)
    expect(drop.litNew).toHaveLength(3)
    expect(first.totalWin).toBe(drop.win)

    // 같은 키 재전송: 바이트가 같다(엔진 재실행 없음).
    const again = await (await spinRaw(h, 'marble-falls-0001')).text()
    expect(again).toBe(firstText)
    expect(h.repos.countLedgerEntries(h.userId, 'spin_bet')).toBe(1)

    // 시드 공개: stateBefore로 재생하면 같은 경로·핀·금액, 잭팟 판정은 구슬 뒤 마지막 1회.
    const reveal = (await (
      await h.app.request(`/rounds/${first.roundId}/seed`, { headers: { authorization: `Bearer ${h.token}` } })
    ).json()) as RoundSeedResponse
    expect(createHash('sha256').update(reveal.seed).digest('hex')).toBe(first.seedHash)
    expect(reveal.stateBefore?.carry?.marble?.lit).toEqual(drop.litBefore)
    const counted = { calls: 0, inner: createSeededRng(reveal.seedInput) }
    const replay = spin(
      MATH,
      { totalBet: reveal.totalBet },
      { nextInt: (max) => (counted.calls++, counted.inner.nextInt(max)) },
      reveal.stateBefore ?? undefined,
    )
    expect(counted.calls).toBe(13)
    expect(replay.totalWin).toBe(first.totalWin)
    expect(replay.stops).toEqual(first.stops)
    const replayed = replay.features.find((feature) => feature.type === 'marbleDrop')
    expect(replayed?.type === 'marbleDrop' ? replayed.litNew : null).toEqual(drop.litNew)
    const log = h.calls.get(reveal.seedInput) ?? []
    expect(log).toHaveLength(counted.calls + 1)
    expect(log[log.length - 1]).toBe(JACKPOT_ODDS_DENOMINATOR)

    // 끝까지: freeSpinsSummary.marble = 켜진 핀 수·가장 큰 구슬·판 수
    let best = Math.max(...drop.marbles.map((marble) => marble.win))
    let lit = drop.litBefore.length + drop.litNew.length
    let last: SpinResponse = first
    for (let i = 2; i <= 14 && last.freeSpins !== null; i += 1) {
      last = await spinOk(h, `marble-falls-${String(i).padStart(4, '0')}`)
      const next = dropOf(last.features)
      expect(next.litBefore.length).toBe(lit)
      lit = next.litBefore.length + next.litNew.length
      best = Math.max(best, ...next.marbles.map((marble) => marble.win))
    }
    expect(last.freeSpins).toBeNull()
    expect(last.freeSpinsSummary?.marble).toEqual({ litCount: lit, bestMarble: best, drops: last.freeSpinsSummary?.spins })
    expect(last.freeSpinsSummary?.spins).toBeGreaterThanOrEqual(6)
  }, 60_000)

  it('프리셋: marbleGold5·marbleTopPin·marbleEdge(유료 판), marbleRetrigger(폭포 중)', async () => {
    const h = await setup()
    const gold = dropOf((await spinOk(h, 'marble-preset-01', 'marbleGold5')).features)
    expect(gold.litNew).toHaveLength(5)
    const top = await spinOk(h, 'marble-preset-02', 'marbleTopPin')
    const topDrop = dropOf(top.features)
    expect(topDrop.litNew).toContain(0)
    expect(topDrop.marbles.every((marble) => marble.multiplier >= 2 && marble.goldRows[0] === 0)).toBe(true)
    const edge = dropOf((await spinOk(h, 'marble-preset-03', 'marbleEdge')).features)
    expect(edge.marbles.some((marble) => marble.bin === 0 || marble.bin === 10)).toBe(true)
    // 리트리거는 폭포 중에만: 유료 판이면 탐색 없이 409
    const outside = await spinRaw(h, 'marble-preset-04', { preset: 'marbleRetrigger' })
    expect(outside.status).toBe(409)
    // 진입 뒤 리트리거
    await spinOk(h, 'marble-preset-05', 'marbleFalls')
    const retrigger = await spinOk(h, 'marble-preset-06', 'marbleRetrigger')
    expect(retrigger.features).toContainEqual({ type: 'freeSpins', spins: 2, multiplier: 1, retrigger: true })
    expect(retrigger.freeSpins?.total).toBe(8)
    expect(retrigger.freeSpins?.left).toBe(7)
    // 진입 프리셋은 폭포 중이면 409
    const inside = await spinRaw(h, 'marble-preset-07', { preset: 'marbleFalls' })
    expect(inside.status).toBe(409)
    // 큰 결과(공용 bigWin): 총 베팅 10배 이상
    const h2 = await setup()
    const big = await spinOk(h2, 'marble-preset-08', 'bigWin')
    expect(big.totalWin).toBeGreaterThanOrEqual(10 * BET)
  }, 60_000)

  it('피처 구매: 55배 차감 1회, 스캐터 2개 이상 진입 판', async () => {
    const h = await setup()
    const res = await spinRaw(h, 'marble-buy-00001', { buyFeature: true })
    expect(res.status).toBe(200)
    const body = SpinResponseSchema.parse(await res.json())
    expect(body.featureBuy?.cost).toBe(55 * BET)
    expect(dropOf(body.features).stars).toBeGreaterThanOrEqual(2)
    expect(body.freeSpins?.left).toBe(6)
  }, 30_000)

  it('핀 판이 없는 게임은 핀 판 프리셋 5종 모두 409', async () => {
    const h = await setup()
    for (const preset of ['marbleFalls', 'marbleGold5', 'marbleTopPin', 'marbleEdge', 'marbleRetrigger'] as const) {
      const res = await spinRaw(h, `classic-${preset}-001`, { preset, gameId: 'classic-777' })
      expect(res.status).toBe(409)
      expect(((await res.json()) as { code: string }).code).toBe('DEBUG_NO_MATCH')
    }
  })

  it('로비 요약: pegBoard true, lines 0', () => {
    const summary = marblePack().summary
    expect(summary.pegBoard).toBe(true)
    expect(summary.lines).toBe(0)
  })
})

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GameStateResponseSchema, SpinResponseSchema } from '@tgslot/shared'
import type { SpinDebugPreset, SpinResponse } from '@tgslot/shared'
import { createSeededRng, foldCascades, parseGameMath, spin } from '@tgslot/slot-engine'
import type { CascadeStep, Rng } from '@tgslot/slot-engine'
import { emptyTheme, parseGameManifest, toGameSummary } from '@tgslot/game-sdk'
import { createApp } from '../app.js'
import { MemoryRepos } from '../repos/memory.js'
import { loadGamePacks } from '../games/packs.js'
import type { GamePack } from '../games/packs.js'
import { createGameRegistry } from '../games/registry.js'
import type { ApiConfig } from '../config.js'
import { JACKPOT_ODDS_DENOMINATOR } from '../economy/config.js'
import type { RoundSeedResponse } from './rounds.js'

const GAME_ID = 'turning-toy-box'
const BET = 50

/** 아트가 오기 전이라 `hidden`. 수학·manifest만으로 팩을 만들고 status만 `live`로(테스트 전용). */
function toyPack(): GamePack {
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
  const packs = [toyPack(), ...(classic ? [classic] : [])]
  const app = createApp({ config: makeConfig(), repos, games: createGameRegistry(packs), spinRng })
  const res = await app.request('/auth/telegram', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ initData: 'mock:9420:ToyBox' }),
  })
  const body = (await res.json()) as { token: string; user: { id: string } }
  return { app, repos, token: body.token, userId: body.user.id, calls }
}

async function spinRaw(h: Harness, key: string, preset?: SpinDebugPreset, gameId = GAME_ID): Promise<Response> {
  return h.app.request(`/games/${gameId}/spin`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${h.token}` },
    body: JSON.stringify({
      totalBet: BET,
      idempotencyKey: key,
      ...(preset ? { debug: { preset, maxTries: 20000 } } : {}),
    }),
  })
}

async function spinOk(h: Harness, key: string, preset?: SpinDebugPreset): Promise<SpinResponse> {
  const res = await spinRaw(h, key, preset)
  expect(res.status).toBe(200)
  return SpinResponseSchema.parse(await res.json())
}

async function gameState(h: Harness): Promise<ReturnType<typeof GameStateResponseSchema.parse>> {
  return GameStateResponseSchema.parse(
    await (await h.app.request(`/games/${GAME_ID}/state`, { headers: { authorization: `Bearer ${h.token}` } })).json(),
  )
}

describe('turning-toy-box 회전 연쇄·배수 유지 프리스핀 API', () => {
  it('진입(toyRound): 10·12·15회, carry.turnBox 시작값(paid = 진입 판 지급), 새로고침 복원', async () => {
    const h = await setup()
    const body = await spinOk(h, 'toy-entry-00001', 'toyRound')
    const entry = body.features.find((feature) => feature.type === 'freeSpins')
    expect(entry?.type === 'freeSpins' ? [10, 12, 15].includes(entry.spins) : false).toBe(true)
    expect(body.freeSpins?.carry?.turnBox).toEqual({ turns: 0, paid: body.totalWin, laps: 0, bestSpin: 0 })
    const stars = (body.finalGrid ?? body.grid).flat().filter((cell) => cell === 'star').length
    expect(stars).toBeGreaterThanOrEqual(3)
    expect(foldCascades(body.grid, (body.cascades ?? []) as CascadeStep[])).toEqual(body.finalGrid ?? body.grid)
    for (const step of body.cascades ?? []) expect(step.turn).toBe('cw')
    const state = await gameState(h)
    expect(state.freeSpins?.carry?.turnBox).toEqual(body.freeSpins?.carry?.turnBox)
  })

  it('한 바퀴(toyLap): wildDrop 단계, 회전 수 이어짐, 재전송 바이트 동일·원장 1건, 시드 공개 재현(잭팟 마지막 1회)', async () => {
    const h = await setup()
    await spinOk(h, 'toy-lap-000000', 'toyRound')
    const body = await spinOk(h, 'toy-lap-000001', 'toyLap')
    expect(body.isFreeSpin).toBe(true)
    const drops = (body.cascades ?? []).filter((step) => step.wildDrop !== undefined)
    expect(drops.length).toBeGreaterThanOrEqual(1)
    for (const step of drops) {
      expect(step.wildDrop?.symbol).toBe('key')
      expect(step.wildDrop?.cells).toHaveLength(3)
    }
    expect(foldCascades(body.grid, (body.cascades ?? []) as CascadeStep[])).toEqual(body.finalGrid)
    if (body.freeSpins !== null) {
      expect(body.freeSpins.carry?.turnBox?.turns).toBe(body.cascades?.length)
      expect(body.freeSpins.carry?.turnBox?.laps).toBe(drops.length)
      const state = await gameState(h)
      expect(state.freeSpins?.carry?.turnBox).toEqual(body.freeSpins.carry?.turnBox)
    }

    const again = (await (await spinRaw(h, 'toy-lap-000001', 'toyLap')).json()) as SpinResponse
    const { debug: _debug, ...withoutDebug } = (await (await spinRaw(h, 'toy-lap-000001')).json()) as SpinResponse
    expect(JSON.stringify(again)).toBe(JSON.stringify(withoutDebug))
    expect(h.repos.countLedgerEntries(h.userId, 'spin_bet')).toBe(1)

    const reveal = (await (
      await h.app.request(`/rounds/${body.roundId}/seed`, { headers: { authorization: `Bearer ${h.token}` } })
    ).json()) as RoundSeedResponse
    expect(createHash('sha256').update(reveal.seed).digest('hex')).toBe(body.seedHash)
    expect(reveal.stateBefore?.carry?.turnBox).toBeDefined()
    const counted = { calls: 0, inner: createSeededRng(reveal.seedInput) }
    const replay = spin(
      toyPack().math,
      { totalBet: reveal.totalBet },
      { nextInt: (max) => (counted.calls++, counted.inner.nextInt(max)) },
      reveal.stateBefore ?? undefined,
    )
    expect(replay.totalWin).toBe(body.totalWin)
    expect(replay.stops).toEqual(body.stops)
    // 당첨 줄은 shared 모양(payKind)이 덧붙어 있어 판 변화 필드만 비교한다.
    const shape = (steps: readonly { removed: unknown; refill: unknown; multiplier: number; stepWin: number; turn?: unknown; wildDrop?: unknown }[] | undefined) =>
      (steps ?? []).map((step) => ({ removed: step.removed, refill: step.refill, multiplier: step.multiplier, stepWin: step.stepWin, turn: step.turn, wildDrop: step.wildDrop }))
    expect(shape(replay.cascades)).toEqual(shape(body.cascades))
    const log = h.calls.get(reveal.seedInput) ?? []
    expect(log).toHaveLength(counted.calls + 1)
    expect(log[log.length - 1]).toBe(JACKPOT_ODDS_DENOMINATOR)
  }, 60_000)

  it('라운드 끝: freeSpinsSummary.turnBox = 총 회전·끝 배수·한 바퀴·최고 한 판', async () => {
    const h = await setup()
    await spinOk(h, 'toy-end-0000000', 'toyRound')
    let turns = 0
    let laps = 0
    let best = 0
    let last: SpinResponse | undefined
    for (let i = 1; i <= 31; i += 1) {
      last = await spinOk(h, `toy-end-${String(i).padStart(7, '0')}`)
      turns += last.cascades?.length ?? 0
      laps += (last.cascades ?? []).filter((step) => step.wildDrop !== undefined).length
      best = Math.max(best, last.totalWin)
      if (last.freeSpins === null) break
    }
    expect(last?.freeSpins).toBeNull()
    expect(last?.freeSpinsSummary?.turnBox).toEqual({ turns, multiplier: Math.min(1 + turns, 10), laps, bestSpin: best })
  }, 60_000)

  it('toyMax·toyBig·toyLap2 프리셋', async () => {
    const h = await setup()
    await spinOk(h, 'toy-presets-000', 'toyRound')
    const max = await spinOk(h, 'toy-presets-001', 'toyMax')
    const steps = max.cascades ?? []
    expect((steps[0]?.multiplier ?? 10) < 10).toBe(true)
    // 이 스핀의 마지막 회전으로 누적 회전 수가 9 이상 → 띠 배수가 ×10이 된다(다음 당첨부터 ×10).
    expect((steps[0]?.multiplier ?? 0) - 1 + steps.length).toBeGreaterThanOrEqual(9)
    if (max.freeSpins !== null) expect(max.freeSpins.carry?.turnBox?.turns).toBeGreaterThanOrEqual(9)
    if (max.freeSpins !== null) {
      const big = await spinOk(h, 'toy-presets-002', 'toyBig')
      expect(big.totalWin).toBeGreaterThanOrEqual(20 * BET)
    }
    const h2 = await setup()
    const lap2 = await spinOk(h2, 'toy-presets-003', 'toyLap2')
    expect((lap2.cascades ?? []).filter((step) => step.wildDrop !== undefined).length).toBeGreaterThanOrEqual(2)
  }, 120_000)

  it('turnBox가 없는 게임은 프리셋 5종 모두 409, 라운드 밖 toyMax도 409', async () => {
    const h = await setup()
    for (const preset of ['toyRound', 'toyLap', 'toyLap2', 'toyMax', 'toyBig'] as const) {
      const res = await spinRaw(h, `classic-${preset}-001`, preset, 'classic-777')
      expect(res.status).toBe(409)
      expect(((await res.json()) as { code: string }).code).toBe('DEBUG_NO_MATCH')
    }
    const res = await spinRaw(h, 'toy-max-outside-1', 'toyMax')
    expect(res.status).toBe(409)
  })
})

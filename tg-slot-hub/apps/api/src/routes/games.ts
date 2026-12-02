import { Hono } from 'hono'
import { SpinRequestSchema } from '@tgslot/shared'
import type { GameStateResponse, GamesResponse, SpinDebugPreset, SpinResponse } from '@tgslot/shared'
import { buildGrid } from '@tgslot/slot-engine'
import type { Rng } from '@tgslot/slot-engine'
import { JACKPOT_ODDS_DENOMINATOR } from '../economy/config.js'
import { toLevelState } from '../economy/level.js'
import { toMissionDtos } from '../economy/missions.js'
import {
  applyMutationsToGrid,
  rebuildFinalGrid,
  spinWithState,
  toRoundState,
  toSharedCascadeStep,
  toSharedFeatures,
  toSharedWinLine,
} from '../games/engineSpin.js'
import { FeatureBuyNoMatchError, findFeatureBuyRound } from '../games/featureBuy.js'
import { DebugNoMatchError, findDebugSeed, isCardDealPreset, isForgePreset, isFrostPreset, isGardenPreset, isMarblePreset, isRoulettePreset, isToyPreset } from '../games/debugSpin.js'
import type { ApiConfig } from '../config.js'
import type { GameRegistry } from '../games/registry.js'
import type { Repos } from '../repos/types.js'
import { BetRuleError, FeatureBuyBlockedError, InsufficientFundsError } from '../repos/types.js'
import type { JwtService } from '../auth/jwt.js'
import { authMiddleware } from '../middleware/auth.js'
import type { AuthVariables } from '../middleware/auth.js'
import { SpinLock, SpinInProgressError, SpinTimeoutError } from '../spin/lock.js'
import { createRoundRng, createRoundSeed, hashSeed } from '../spin/provablyFair.js'

/** math.json은 게임 버전이 올라갈 때만 바뀌므로 짧게 캐시한다. */
const MATH_CACHE_MAX_AGE_SEC = 300

/**
 * 디버그 시드 재추첨을 **이 빌드에 포함할지** 가르는 빌드 타임 조건.
 *
 * 아래 세 곳에서 `process.env.NODE_ENV !== 'production'`를 **인라인으로** 쓴다. 상수에 담아
 * 두면 esbuild가 (minify 없이는) 값을 분기까지 전파하지 않아 죽은 코드가 그대로 남는다.
 * 인라인이면 `tsup.config.ts`의 `define`이 리터럴로 치환해 `"production" !== "production"`
 * → `false`로 접히고, `if (false && ...)` 분기가 통째로 제거된다. 그러면
 * `findDebugSeed`(원하는 결과가 나올 때까지 시드를 다시 뽑는 루프)를 참조하는 곳이 사라져
 * 모듈째 트리셰이킹된다 — **재추첨 능력이 프로덕션 바이너리에 아예 존재하지 않는다.**
 *
 * 런타임 플래그(`config.allowDebugSpin`)는 그대로 두고 **둘 다** 요구한다. 플래그 하나에만
 * 기대면 설정 실수 한 번으로 능력이 되살아나지만, 코드가 없으면 되살릴 방법이 없다.
 * 빌드 후 `dist/index.js`에 `findDebugSeed`가 남지 않는지로 검증한다.
 */

export interface GamesRouteDeps {
  registry: GameRegistry
  repos: Repos
  jwt: JwtService
  /** `allowDebugSpin`은 `debug` 강제 프리셋 요청을 허용할지 결정한다 (개발/테스트 환경 전용). */
  config: Pick<ApiConfig, 'spinLockTimeoutMs' | 'allowDebugSpin'>
  /** 테스트에서 락을 공유하고 싶을 때 주입. 없으면 config의 타임아웃으로 새로 만든다. */
  lock?: SpinLock
  /**
   * 라운드 RNG 팩토리. 기본은 `createRoundRng`(=시드+nonce 결정론 RNG)이고,
   * 테스트가 잭팟 당첨 같은 희귀 경로를 강제할 때만 갈아끼운다.
   */
  createRng?: (seed: string, nonce: number) => Rng
}

export function createGamesRoute(deps: GamesRouteDeps): Hono<{ Variables: AuthVariables }> {
  const route = new Hono<{ Variables: AuthVariables }>()
  const lock = deps.lock ?? new SpinLock(deps.config.spinLockTimeoutMs)
  const createRng = deps.createRng ?? createRoundRng

  route.get('/', (c) => {
    const response: GamesResponse = { games: deps.registry.list() }
    return c.json(response, 200)
  })

  route.get('/:id/math', (c) => {
    const pack = deps.registry.getVisible(c.req.param('id'))
    if (!pack) return c.json({ error: 'Game not found', code: 'GAME_NOT_FOUND' }, 404)

    c.header('Cache-Control', `public, max-age=${MATH_CACHE_MAX_AGE_SEC}`)
    return c.json(pack.rawMath, 200)
  })

  route.get('/:id/state', authMiddleware(deps.jwt, deps.repos), async (c) => {
    const pack = deps.registry.getVisible(c.req.param('id'))
    if (!pack) return c.json({ error: 'Game not found', code: 'GAME_NOT_FOUND' }, 404)

    // 새로고침한 클라이언트가 진행 중인 프리스핀을 이어서 돌 수 있게 서버 상태를 그대로 준다.
    // `freeSpins.carry`(주문 카드·진행)도 그대로 실려 있어 새로고침하면 라운드가 복원된다.
    const state = await deps.repos.getGameState(c.get('auth').sub, pack.id)
    const response: GameStateResponse = { freeSpins: state.freeSpins, state }
    return c.json(response, 200)
  })

  route.post('/:id/spin', authMiddleware(deps.jwt, deps.repos), async (c) => {
    const auth = c.get('auth')
    const gameId = c.req.param('id')

    const pack = deps.registry.getVisible(gameId)
    if (!pack) return c.json({ error: 'Game not found', code: 'GAME_NOT_FOUND' }, 404)

    const body: unknown = await c.req.json().catch(() => null)
    const parsed = SpinRequestSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: 'Invalid request body', code: 'BAD_REQUEST' }, 400)
    }
    const { totalBet, idempotencyKey, debug, buyFeature } = parsed.data

    // 피처 구매는 그 게임에 대표 보너스 가격이 있을 때만 받는다. 강제 프리셋과 함께 오면 의미가 겹치므로 거절한다.
    const featureBuy = buyFeature ? pack.math.featureBuy : undefined
    if (buyFeature && debug) {
      return c.json({ error: 'buyFeature cannot be combined with debug presets', code: 'BAD_REQUEST' }, 400)
    }
    if (buyFeature && !featureBuy) {
      return c.json({ error: 'This game has no feature buy', code: 'FEATURE_BUY_UNAVAILABLE' }, 409)
    }

    // 개발 전용 강제 프리셋. 빌드에서 빠졌거나(프로덕션 번들) `allowDebugSpin`이 꺼져 있으면
    // (기본값) 요청 자체를 거부한다. 둘 중 하나라도 아니면 아래 탐색 경로에 닿지 않는다.
    if (debug && !(process.env.NODE_ENV !== 'production' && deps.config.allowDebugSpin)) {
      return c.json({ error: 'Debug spin presets are disabled', code: 'DEBUG_DISABLED' }, 400)
    }
    // gamble 프리셋은 그 게임에 더블업 설정이 없으면 애초에 만족될 수 없다. 시드 탐색을
    // 낭비하지 않고 바로 알려준다.
    if (debug?.preset === 'gamble' && !pack.math.gamble) {
      return c.json({ error: 'This game has no gamble feature, so no gamble outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    // 연쇄·주문 프리셋도 같다. 그 피처가 없는 팩은 어떤 시드로도 만족될 수 없으니 탐색 없이 거절한다.
    if (debug?.preset === 'cascade3' && !pack.math.cascade && !pack.math.growBoard) {
      return c.json({ error: 'This game has no cascade feature, so no cascade outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if ((debug?.preset === 'orderRound' || debug?.preset === 'orderComplete') && !pack.math.orderRound) {
      return c.json({ error: 'This game has no order round, so no order outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    const coinPresets: readonly SpinDebugPreset[] = ['coinRespin', 'columnWrap', 'treasure', 'coinRespinFull']
    if (debug && coinPresets.includes(debug.preset) && !pack.math.coinRespin) {
      return c.json({ error: 'This game has no coin respin, so no respin outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug?.preset.startsWith('board') && !pack.math.boardBonus) {
      return c.json({ error: 'This game has no board bonus, so no board outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isRoulettePreset(debug.preset) && !pack.math.stageRoulette) {
      return c.json({ error: 'This game has no stage roulette, so no roulette outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isForgePreset(debug.preset) && !pack.math.forgeRail) {
      return c.json({ error: 'This game has no forge rail, so no forge outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isGardenPreset(debug.preset) && !pack.math.growBoard) {
      return c.json({ error: 'This game has no growing garden, so no garden outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isFrostPreset(debug.preset) && !pack.math.frostRespin) {
      return c.json({ error: 'This game has no freeze spins, so no frost outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isMarblePreset(debug.preset) && !pack.math.pegBoard) {
      return c.json({ error: 'This game has no peg board, so no marble outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isCardDealPreset(debug.preset) && !pack.math.cardDeal) {
      return c.json({ error: 'This game has no card deal, so no deal outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }
    if (debug !== undefined && isToyPreset(debug.preset) && !pack.math.turnBox) {
      return c.json({ error: 'This game has no turning box, so no toy box outcome can be forced', code: 'DEBUG_NO_MATCH' }, 409)
    }

    // 베팅 상한은 레벨로 해금된다. 유저는 미들웨어가 이미 읽어 컨텍스트에 실어 뒀고,
    // 저장된 level 컬럼이 아니라 xp에서 다시 계산한다 (/me가 보여주는 상한과 항상 같아야 한다).
    const maxBet = toLevelState(c.get('user').xp).maxBet

    // compute()가 (재전송이 아닌) 새 라운드를 실제로 계산했을 때만 채워진다. 재전송이면
    // compute()가 아예 호출되지 않으므로 자연스럽게 undefined로 남아 응답에서 빠진다 —
    // 그래서 debug 프리셋은 멱등 재전송 시맨틱을 건드리지 않는다 (저장된 결과를 그대로 돌려줄 뿐).
    let debugUsed: { preset: SpinDebugPreset; triesUsed: number } | undefined

    try {
      const applied = await lock.run(auth.sub, idempotencyKey, () =>
        deps.repos.applySpin({
          userId: auth.sub,
          gameId: pack.id,
          totalBet,
          idempotencyKey,
          // 더블업 설정은 math.json이 갖고 있다. 없는 게임이면 제안이 열리지 않는다.
          ...(pack.math.gamble ? { gamble: pack.math.gamble } : {}),
          // 비용 차감·프리스핀/더블업 거부·XP 등 회계는 레포가 락 안에서 한다.
          ...(featureBuy ? { featureBuy: { price: featureBuy.price } } : {}),
          compute: (ctx) => {
            // 베팅 규칙은 **락을 잡은 뒤** 확정된 값으로 검사한다. 트랜잭션 밖에서 읽은
            // 상태로 판단하면 그 사이 프리스핀이 시작/종료됐을 때 잘못된 판정이 나온다.
            // 프리스핀은 코인을 걸지 않으므로 두 검사 모두 건너뛴다.
            if (!ctx.isFreeSpin) {
              if (!pack.math.betLevels.includes(ctx.totalBet)) {
                throw new BetRuleError('INVALID_BET', `Bet ${ctx.totalBet} is not an allowed bet level`)
              }
              if (ctx.totalBet > maxBet) {
                throw new BetRuleError(
                  'BET_LOCKED',
                  `Bet ${ctx.totalBet} is locked. Your level allows up to ${maxBet}`
                )
              }
            }

            const state = ctx.isFreeSpin ? toRoundState(ctx.freeSpins) : undefined
            let seed: string
            let rng: ReturnType<typeof createRng>
            let result: ReturnType<typeof spinWithState>

            if (featureBuy) {
              // 피처 구매: 보너스가 열린 유료 판이 나올 때까지 새 시드로 평범한 판을 돌려 거른다(결과는 고치지 않는다).
              // 레포가 프리스핀 중이면 이미 거부했으므로 여기 오는 판은 항상 유료 판이다(state 없음).
              const found = findFeatureBuyRound({
                math: pack.math,
                config: featureBuy,
                totalBet: ctx.totalBet,
                nonce: ctx.nonce,
                createRng,
              })
              seed = found.seed
              rng = found.rng
              result = found.result
            } else if (process.env.NODE_ENV !== 'production' && debug) {
              // 시드 탐색: 실제 스핀과 같은 rng 파생(`${seed}:${nonce}`)과 같은 엔진 경로로
              // 지갑/원장/라운드를 건드리지 않고 조건을 만족하는 시드가 나올 때까지 반복한다.
              // 매칭에 쓴 rng를 그대로 이어받아 잭팟 판정을 뽑으므로 소비 순서가 실제 경로와 같다.
              const found = findDebugSeed({
                math: pack.math,
                totalBet: ctx.totalBet,
                state,
                nonce: ctx.nonce,
                preset: debug.preset,
                maxTries: debug.maxTries,
                createRng,
              })
              if (!found) throw new DebugNoMatchError(debug.preset)
              seed = found.seed
              rng = found.rng
              result = found.result
              debugUsed = { preset: debug.preset, triesUsed: found.triesUsed }
            } else {
              seed = createRoundSeed()
              rng = createRng(seed, ctx.nonce)
              // 릴을 **먼저** 뽑고 그 다음 잭팟을 뽑는다. 이 순서가 바뀌면 공개된 시드로
              // 라운드를 재현할 수 없게 되므로 provably fair가 깨진다.
              // 베팅액과 라운드 상태는 레포가 락을 잡고 읽은 값이다 (프리스핀이면 고정 베팅).
              // 라운드 상태는 **프리스핀일 때만** 넘긴다. 유료 스핀에 넘기면 엔진이 그 스핀을
              // 프리스핀으로 취급해 남은 횟수를 깎는다.
              result = spinWithState(pack.math, ctx.totalBet, rng, state)
            }

            return {
              result,
              seed,
              seedHash: hashSeed(seed),
              jackpotRoll: rng.nextInt(JACKPOT_ODDS_DENOMINATOR),
              features: toSharedFeatures(result.features),
              ...(pack.math.turnBox && pack.math.cascade?.multiplierLadder
                ? { multiplierLadder: pack.math.cascade.multiplierLadder }
                : {}),
            }
          },
        })
      )
      const { round, wallet, replayed } = applied

      console.log(
        JSON.stringify({
          evt: 'spin',
          userId: auth.sub,
          gameId: pack.id,
          bet: round.bet,
          win: round.win,
          nonce: round.nonce,
          replayed,
          jackpotWin: applied.jackpotWin,
          levelUp: applied.levelUp?.to,
          freeSpin: applied.isFreeSpin,
          freeSpinsLeft: applied.freeSpins?.left,
          featureBuyCost: round.featureBuyCost,
        })
      )

      // 뮤테이션이 있으면 평가 격자는 stops만으로 되살릴 수 없다. 저장해 둔 것을 쓰고,
      // 뮤테이션이 없거나 이 필드가 없던 시절의 라운드면 stops로 재구성한다.
      // 핀 판 팩의 stops는 구슬 경로라 릴로 되살릴 수 없다. 저장된 gridBefore가 있으면 재구성 자체를 하지 않는다.
      const gridBefore = round.gridBefore ?? buildGrid(pack.math, round.stops)
      const grid = applyMutationsToGrid(gridBefore, round.mutations)
      // 연쇄 팩은 재실행하지 않고 저장된 단계로 조립한다. 최종 판은 첫 평가 그리드에서 접어 만든다.
      const cascades = round.cascades
      // 주문 상품은 완료 피처의 실지급 코인 합이다 (엔진의 `orderWin`과 같다). 라운드 스핀에만 싣는다.
      const orderWin = round.stateBefore?.carry?.orders
        ? round.features.reduce((sum, feature) => sum + (feature.type === 'orderComplete' ? feature.prize : 0), 0)
        : undefined

      // 코인 리스핀 지급은 저장된 리스핀 피처의 `win`이다 (엔진의 `respinWin`과 같다). 진입 스핀에만 싣는다.
      const respinFeature = round.features.find((feature) => feature.type === 'coinRespin')
      const respinWin = respinFeature?.type === 'coinRespin' ? respinFeature.win : undefined
      // 얼음 보너스는 저장된 얼림 피처의 `bonus`다 (엔진의 `frostWin`과 같다). 얼림이 일어난 프리스핀에만 싣는다.
      const frostFeature = round.features.find((feature) => feature.type === 'frostChain')
      const frostWin = frostFeature?.type === 'frostChain' ? frostFeature.bonus : undefined

      const response: SpinResponse = {
        roundId: round.id,
        stops: round.stops,
        grid,
        gridBefore,
        mutations: round.mutations,
        ...(cascades ? { cascades: cascades.map(toSharedCascadeStep), finalGrid: rebuildFinalGrid(grid, cascades) } : {}),
        ...(orderWin === undefined ? {} : { orderWin }),
        ...(respinWin === undefined ? {} : { respinWin }),
        ...(frostWin === undefined ? {} : { frostWin }),
        wins: round.wins.map(toSharedWinLine),
        totalBet: round.bet,
        totalWin: round.win,
        wallet,
        seedHash: round.seedHash,
        nonce: round.nonce,
        ...(applied.jackpotWin === undefined ? {} : { jackpotWin: applied.jackpotWin }),
        jackpot: applied.jackpot,
        ...(applied.levelUp ? { levelUp: applied.levelUp } : {}),
        missions: toMissionDtos(applied.missions),
        isFreeSpin: round.isFreeSpin,
        features: round.features,
        freeSpins: applied.freeSpins,
        ...(applied.freeSpinsSummary ? { freeSpinsSummary: applied.freeSpinsSummary } : {}),
        ...(applied.gambleOffer ? { gambleOffer: applied.gambleOffer } : {}),
        ...(round.featureBuyCost === undefined ? {} : { featureBuy: { cost: round.featureBuyCost } }),
        ...(debugUsed ? { debug: debugUsed } : {}),
      }
      return c.json(response, 200)
    } catch (error) {
      if (error instanceof SpinInProgressError) {
        return c.json({ error: 'Another spin is already in progress', code: 'SPIN_IN_PROGRESS' }, 409)
      }
      // 베팅 규칙 위반은 트랜잭션 안에서 판정하고 여기서 400으로 번역한다.
      if (error instanceof BetRuleError) {
        return c.json({ error: error.message, code: error.code }, 400)
      }
      // 시드 탐색이 maxTries 안에 프리셋을 만족하는 결과를 못 찾았을 때. 시드는 로그에 남기지 않는다.
      // 앞에 상수를 붙여 프로덕션 번들에서는 이 `instanceof`(=모듈 참조)까지 함께 지워지게 한다.
      if (process.env.NODE_ENV !== 'production' && error instanceof DebugNoMatchError) {
        return c.json({ error: error.message, code: 'DEBUG_NO_MATCH' }, 409)
      }
      if (error instanceof FeatureBuyBlockedError) {
        return c.json({ error: error.message, code: 'FEATURE_BUY_BLOCKED', reason: error.reason }, 409)
      }
      // 탐색 상한 안에서 보너스 판을 못 찾았다(설정 오류일 때만 닿는다). 아무것도 차감되지 않았다.
      if (error instanceof FeatureBuyNoMatchError) {
        console.error(`[api] feature buy search exhausted (game=${pack.id})`)
        return c.json({ error: 'Feature buy is temporarily unavailable, try again', code: 'FEATURE_BUY_SEARCH_FAILED' }, 503)
      }
      if (error instanceof InsufficientFundsError) {
        return c.json({ error: 'Not enough coins', code: 'INSUFFICIENT_FUNDS' }, 402)
      }
      // 락은 이미 풀렸다. 유저는 **같은 키로** 재시도하면 되고, 그 사이 원래 작업이 끝났다면
      // 멱등 경로를 타고 같은 결과를 받는다.
      if (error instanceof SpinTimeoutError) {
        console.error(`[api] spin timed out after ${error.timeoutMs}ms (user=${auth.sub}, game=${pack.id})`)
        return c.json({ error: 'Spin timed out, retry with the same idempotencyKey', code: 'SPIN_TIMEOUT' }, 503)
      }
      throw error
    }
  })

  return route
}

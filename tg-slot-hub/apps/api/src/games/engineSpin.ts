import { spin } from '@tgslot/slot-engine'
import type {
  FeatureTrigger as EngineFeatureTrigger,
  GameMath,
  Rng,
  RoundState,
  SpinResult,
} from '@tgslot/slot-engine'
import { foldCascades } from '@tgslot/slot-engine'
import type {
  CascadeStep as EngineCascadeStep,
  GardenTrigger as EngineGardenTrigger,
  CoinCell as EngineCoinCell,
  ColumnWrap as EngineColumnWrap,
  WinLine as EngineWinLine,
} from '@tgslot/slot-engine'
import type { CascadeStep, CoinCell, ColumnWrap, FeatureTrigger, MutationEvent, WinLine } from '@tgslot/shared'

export { toRoundState } from '../economy/freeSpins.js'

/**
 * 엔진의 WinLine과 shared의 WinLine은 모양이 같지만 소유 패키지가 다르므로 명시적으로 옮긴다.
 * 필드를 하나씩 옮기는 구조라 엔진에 필드가 늘면 여기도 같이 늘려야 한다.
 * 키 순서가 고정이라 jsonb 왕복을 거친 값이어도 응답 바이트가 같다.
 */
export function toSharedWinLine(win: EngineWinLine): WinLine {
  return {
    line: win.line,
    symbol: win.symbol,
    count: win.count,
    multiplier: win.multiplier,
    win: win.win,
    positions: win.positions.map(([reel, row]) => [reel, row] as [number, number]),
    // 심볼 그룹(Any BAR 등)으로 지급된 라인일 때만 있다. 연출이 그룹 이름을 띄우는 데 쓴다.
    ...(win.group === undefined ? {} : { group: win.group }),
    // ways 지급일 때만. 라인 게임에는 없다.
    ...(win.ways === undefined ? {} : { ways: win.ways }),
    ...(win.direction === undefined ? {} : { direction: win.direction }),
    // 연쇄·클러스터 팩만. 기존 6팩은 이 키가 생기지 않는다(응답이 그대로다).
    ...(win.payKind === undefined ? {} : { payKind: win.payKind }),
    ...(win.cascade === undefined ? {} : { cascade: win.cascade }),
    ...(win.ladder === undefined ? {} : { ladder: win.ladder }),
    // 자라는 정원만. 씨앗 배율이 붙은 클러스터에만 키가 있다.
    ...(win.seed === undefined ? {} : { seed: win.seed }),
    // 카드 판(poker-tea-house)만. 당첨 줄 번호 0..11.
    ...(win.cardLine === undefined ? {} : { cardLine: win.cardLine }),
  }
}

/**
 * 연쇄 단계 → shared. `refill`은 릴별 배열(`SymbolId[][]`)이라 칸 객체 목록보다 훨씬 작다.
 * 12단계 최악 스핀을 12KB 안에 두는 핵심이다.
 */
export function toSharedCascadeStep(step: EngineCascadeStep): CascadeStep {
  return {
    index: step.index,
    wins: step.wins.map(toSharedWinLine),
    removed: step.removed.map(([reel, row]) => [reel, row] as [number, number]),
    refill: step.refill.map((column) => [...column]),
    multiplier: step.multiplier,
    stepWin: step.stepWin,
    // 회전 연쇄(turning-toy-box)만. 값이 있을 때만 키를 싣는다(기존 팩 응답에 undefined 키가 생기지 않게).
    ...(step.turn !== undefined ? { turn: step.turn } : {}),
    ...(step.wildDrop !== undefined
      ? { wildDrop: { symbol: step.wildDrop.symbol, cells: step.wildDrop.cells.map(([reel, row]) => [reel, row] as [number, number]) } }
      : {}),
  }
}

/**
 * 저장된 `cascades`로 연쇄 후 최종 판을 되살린다. 스핀을 다시 돌리지 않는다.
 * `grid`는 뮤테이션까지 적용된 첫 평가 그리드다 (`foldCascades(grid, cascades) === finalGrid`).
 */
export function rebuildFinalGrid(grid: string[][], cascades: readonly EngineCascadeStep[]): string[][] {
  return foldCascades(grid, cascades)
}

/**
 * 라운드 상태를 실어 엔진을 돌린다. 상태가 없으면 기본 게임 스핀과 같다.
 * 베팅 레벨 검증(`assertBetLevel`)은 엔진의 `spin`이 한다.
 */
export function spinWithState(math: GameMath, totalBet: number, rng: Rng, state?: RoundState): SpinResult {
  return spin(math, { totalBet }, rng, state)
}

/**
 * 엔진 피처 → shared 피처. 두 타입은 지금 구조가 같지만 소유 패키지가 다르므로 명시적으로 옮긴다.
 * (`toSharedWinLine`과 같은 이유다. 한쪽이 바뀌면 여기서 컴파일 에러가 나야 한다.)
 */
export function toSharedFeature(feature: EngineFeatureTrigger): FeatureTrigger {
  if (feature.type === 'freeSpins') {
    return {
      type: 'freeSpins',
      spins: feature.spins,
      multiplier: feature.multiplier,
      retrigger: feature.retrigger,
    }
  }
  if (feature.type === 'freeSpinsCapped') {
    // 리트리거가 라운드 상한(MAX_FREE_SPINS_PER_ROUND)에 걸려 잘렸다는 방어적 신호.
    // 클라이언트로도 그대로 넘겨서 라운드 레코드에 잘림 사실이 남게 한다.
    return {
      type: 'freeSpinsCapped',
      requested: feature.requested,
      granted: feature.granted,
      cap: feature.cap,
    }
  }
  if (feature.type === 'orderRound') {
    return { type: 'orderRound', cards: feature.cards.map((card) => ({ ...card })) }
  }
  if (feature.type === 'orderComplete') {
    return { type: 'orderComplete', id: feature.id, prize: feature.prize }
  }
  if (feature.type === 'winCapped') {
    return { type: 'winCapped', requested: feature.requested, granted: feature.granted, cap: feature.cap }
  }
  if (feature.type === 'coinBoard') {
    return { type: 'coinBoard', cells: feature.cells.map(toSharedCoinCell) }
  }
  if (feature.type === 'coinRespin') {
    // 리스핀 라운드 전체. 엔진이 정한 결과를 그대로 싣고, 허브는 재생만 한다(서버 권위).
    return {
      type: 'coinRespin',
      entry: feature.entry.map(toSharedCoinCell),
      entryWraps: feature.entryWraps.map(toSharedColumnWrap),
      steps: feature.steps.map((step) => ({
        index: step.index,
        grid: step.grid.map((row) => [...row]),
        newCoins: step.newCoins.map(toSharedCoinCell),
        wraps: step.wraps.map(toSharedColumnWrap),
        left: step.left,
      })),
      final: feature.final.map(toSharedCoinCell),
      full: feature.full,
      coinWin: feature.coinWin,
      topWin: feature.topWin,
      win: feature.win,
      capped: feature.capped,
      hitHardCap: feature.hitHardCap,
    }
  }
  if (feature.type === 'stageRoulette') {
    // 무대 룰렛은 트리거 스핀 하나에 전체 결과가 실린다. 키 순서를 고정해 jsonb 왕복 뒤에도 응답 바이트가 같다.
    const pos = (positions: readonly (readonly [number, number])[]): [number, number][] =>
      positions.map(([reel, row]) => [reel, row] as [number, number])
    return {
      type: 'stageRoulette',
      bonusCount: feature.bonusCount,
      positions: pos(feature.positions),
      cheer: feature.cheer,
      cheerPositions: pos(feature.cheerPositions),
      lit: feature.lit.map((ring) => [...ring]),
      startRing: feature.startRing,
      steps: feature.steps.map((step) => ({
        ring: step.ring,
        segment: step.segment,
        kind: step.kind,
        lit: step.lit,
        win: step.win,
        encoreCounted: step.encoreCounted,
        songsLeft: step.songsLeft,
      })),
      total: feature.total,
      endedBy: feature.endedBy,
    }
  }
  if (feature.type === 'scatterWin') {
    return {
      type: 'scatterWin',
      symbol: feature.symbol,
      count: feature.count,
      win: feature.win,
      positions: feature.positions.map(([reel, row]) => [reel, row] as [number, number]),
    }
  }
  if (feature.type === 'frostChain') {
    // 얼림 전체(단계·끝난 판·보너스·오로라). 키 순서 고정: jsonb 왕복 뒤에도 응답 바이트가 같아야 멱등 재전송이 성립한다.
    const pos = (positions: readonly (readonly [number, number])[]): [number, number][] =>
      positions.map(([reel, row]) => [reel, row] as [number, number])
    return {
      type: 'frostChain',
      target: feature.target,
      tier: feature.tier,
      startFrozen: pos(feature.startFrozen),
      steps: feature.steps.map((step) => ({ cells: [...step.cells], frozen: pos(step.frozen) })),
      finalGrid: feature.finalGrid.map((row) => [...row]),
      count: feature.count,
      bonusMultiple: feature.bonusMultiple,
      auroraBefore: feature.auroraBefore,
      auroraAfter: feature.auroraAfter,
      auroraMultiplier: feature.auroraMultiplier,
      bonus: feature.bonus,
      hitHardCap: feature.hitHardCap,
    }
  }
  if (feature.type === 'boardBonus') {
    // 키 순서 고정: jsonb 왕복 뒤에도 응답 바이트가 같아야 멱등 재전송이 성립한다.
    return {
      type: 'boardBonus',
      throws: feature.throws.map((row) => ({
        steps: row.steps,
        extraThrow: row.extraThrow,
        path: [...row.path],
        ...(row.forward === undefined ? {} : { forward: [...row.forward] }),
        at: row.at,
        route: row.route,
        tile: row.tile,
        ...(row.value === undefined ? {} : { value: row.value }),
        pot: row.pot,
        multiplier: row.multiplier,
        traps: row.traps,
        throwsLeft: row.throwsLeft,
      })),
      end: feature.end,
      pot: feature.pot,
      multiplier: feature.multiplier,
      payout: feature.payout,
      win: feature.win,
    }
  }
  if (feature.type === 'forgeRail') {
    // 화로 배율 줄. 불씨·화로 가득·배율은 엔진이 정했고 허브는 재생만 한다. 키 순서를 고정해 jsonb 왕복 뒤에도 바이트가 같다.
    return {
      type: 'forgeRail',
      embers: feature.embers.map((ember) => ({
        step: ember.step,
        position: [ember.position[0], ember.position[1]] as [number, number],
        value: ember.value,
      })),
      heatBefore: feature.heatBefore,
      filledBefore: feature.filledBefore,
      heatAfter: feature.heatAfter,
      filledAfter: feature.filledAfter,
      fulls: feature.fulls.map((full) => ({ afterEmber: full.afterEmber, heatBefore: full.heatBefore, heatAfter: full.heatAfter })),
      multiplier: feature.multiplier,
      baseWin: feature.baseWin,
      boostedWin: feature.boostedWin,
    }
  }
  if (feature.type === 'marbleDrop') {
    // 핀 판 한 판(황금 핀·구슬 경로·배수·지급). 엔진이 정했고 허브는 재생만 한다. 키 순서 고정(jsonb 왕복 뒤에도 같은 바이트).
    return {
      type: 'marbleDrop',
      litBefore: [...feature.litBefore],
      litNew: [...feature.litNew],
      marbles: feature.marbles.map((marble) => ({
        star: marble.star,
        path: marble.path,
        bin: marble.bin,
        goldRows: [...marble.goldRows],
        multiplier: marble.multiplier,
        win: marble.win,
      })),
      stars: feature.stars,
      win: feature.win,
      falls: feature.falls,
    }
  }
  if (feature.type === 'cardDeal') {
    // 카드 판 딜 한 번. 카드는 응답 grid에 있고 여기는 엔진 판정(족보·조커·금테·단계). 키 순서 고정(jsonb 왕복 뒤에도 같은 바이트).
    return {
      type: 'cardDeal',
      stage: feature.stage,
      lowRank: feature.lowRank,
      deckSize: feature.deckSize,
      multiplier: feature.multiplier,
      dealIndex: feature.dealIndex,
      gold: feature.gold.map(([reel, row]) => [reel, row] as [number, number]),
      hands: [...feature.hands],
      jokerAs: [...feature.jokerAs],
      dealWin: feature.dealWin,
    }
  }
  if (feature.type === 'garden') return toSharedGarden(feature)
  if (feature.type === 'gardenTopUp') return { type: 'gardenTopUp', amount: feature.amount }
  const exhaustive: never = feature
  throw new Error(`[engineSpin] unknown feature: ${JSON.stringify(exhaustive)}`)
}

/**
 * 정원 피처 → shared. 스핀 하나의 정원 진행 전부(단계·성장·씨앗·햇살·라운드 집계)를 싣고 허브는 재생만 한다(서버 권위).
 * 키 순서 고정: jsonb 왕복 뒤에도 응답 바이트가 같아야 멱등 재전송이 성립한다.
 */
function toSharedGarden(feature: EngineGardenTrigger): FeatureTrigger {
  const bounds = (b: EngineGardenTrigger['start']) => ({ x: b.x, y: b.y, size: b.size })
  const seeds = (list: EngineGardenTrigger['seeds']) => list.map((seed) => ({ reel: seed.reel, row: seed.row, tier: seed.tier }))
  const pos = (list: readonly (readonly [number, number])[]): [number, number][] =>
    list.map(([reel, row]) => [reel, row] as [number, number])
  return {
    type: 'garden',
    start: bounds(feature.start),
    startSeeds: seeds(feature.startSeeds),
    startPopped: feature.startPopped,
    steps: feature.steps.map((step) => ({
      index: step.index,
      wins: step.wins.map(toSharedWinLine),
      removed: pos(step.removed),
      refill: step.refill.map((column) => [...column]),
      bloomed: pos(step.bloomed),
      ...(step.grow === undefined
        ? {}
        : {
            grow: {
              from: bounds(step.grow.from),
              to: bounds(step.grow.to),
              cells: pos(step.grow.cells),
              seeds: seeds(step.grow.seeds),
              grown: step.grow.grown,
            },
          }),
      popped: step.popped,
      stepWin: step.stepWin,
    })),
    finalGrid: feature.finalGrid.map((row) => [...row]),
    final: bounds(feature.final),
    seeds: seeds(feature.seeds),
    ...(feature.sun === undefined
      ? {}
      : { sun: feature.sun.map((sun) => ({ grown: sun.grown, planted: seeds(sun.planted), seeds: seeds(sun.seeds) })) }),
    ...(feature.round === undefined
      ? {}
      : {
          round: {
            maxSize: feature.round.maxSize,
            bestSeed: feature.round.bestSeed,
            bestSpinWin: feature.round.bestSpinWin,
            freeWin: feature.round.freeWin,
            topUp: feature.round.topUp,
          },
        }),
    capped: feature.capped,
    hitMaxCascades: feature.hitMaxCascades,
  }
}

/** 코인 1개 → shared. 키 순서를 고정해 응답 바이트가 늘 같게 한다. */
export function toSharedCoinCell(cell: EngineCoinCell): CoinCell {
  return {
    pos: [cell.pos[0], cell.pos[1]],
    kind: cell.kind,
    value: cell.value,
    ...(cell.tier === undefined ? {} : { tier: cell.tier }),
    amount: cell.amount,
  }
}

function toSharedColumnWrap(wrap: EngineColumnWrap): ColumnWrap {
  return { reel: wrap.reel, before: [...wrap.before], after: [...wrap.after] }
}

export function toSharedFeatures(features: readonly EngineFeatureTrigger[]): FeatureTrigger[] {
  return features.map(toSharedFeature)
}

/**
 * 저장된 `gridBefore`에 뮤테이션을 다시 입혀 평가 격자를 만든다.
 *
 * 뮤테이션은 RNG를 더 소모해 결정되므로 `stops`만으로는 되살릴 수 없다. 그래서 서버는
 * 시작 격자와 바뀐 칸 목록을 저장해 두고, 응답을 만들 때 여기서 다시 겹친다.
 * 멱등 재전송이 처음과 같은 격자를 돌려주게 하는 것이 목적이다.
 */
export function applyMutationsToGrid(gridBefore: string[][], mutations: readonly MutationEvent[]): string[][] {
  if (mutations.length === 0) return gridBefore.map((row) => [...row])

  const grid = gridBefore.map((row) => [...row])
  for (const mutation of mutations) {
    for (const cell of mutation.cells) {
      const [reel, row] = cell.position
      const line = grid[row]
      if (line === undefined || line[reel] === undefined) {
        // 저장된 격자와 뮤테이션이 어긋났다는 뜻이다. 조용히 건너뛰면 클라이언트에 틀린 격자가
        // 나가므로 여기서 멈춘다 (500). 데이터가 깨진 것을 감추는 것보다 낫다.
        throw new Error(`[games] 뮤테이션 좌표가 격자 밖이다: [${reel}, ${row}]`)
      }
      line[reel] = cell.to
    }
  }
  return grid
}

import type { PegDropInput, RendererEvent } from '../types.js'
import type { SpinSpeed } from '../timing.js'
import { marbleSegmentTimes, type MarbleTiming } from './marblePath.js'
import { MARBLE_SLOW_SPEED, slowFinish, starTeaseDelays } from './anticipation.js'

/**
 * 핀 판 한 판의 시각표. 순수 함수라 타이머 없이 순서·길이·이벤트를 검증한다.
 *
 * 순서: (이월 핀은 처음부터 켜져 있음) → 새 황금 핀 점등 → 구슬 발사(간격, 스캐터 지연) → 줄마다 닿음 → 착지 → 정착.
 * 결과(칸·배수·지급)는 서버 `marbleDrop` 그대로다. 시각표는 그것을 «언제» 보여 줄지만 정한다.
 */

export interface DropTimingProfile {
  /** 첫 핀이 켜지는 시각. */
  lightFirstMs: number
  /** 핀 사이 간격. 0이면 한꺼번에. */
  lightStepMs: number
  /** 마지막 핀 뒤 첫 발사까지. */
  lightTailMs: number
  launchGapMs: number
  enterMs: number
  rowMs: number
  settleMs: number
  /** 슬로모션을 쓰는가(터보·모션 축소는 끈다). */
  slow: boolean
  /** 스캐터 지연(기본 판 반복 / 폭포 판 1회). */
  teaseMs: number
  fallsTeaseMs: number
  /** 모션 축소: 구슬이 날지 않고 칸에 바로 나타난다. */
  instant: boolean
}

const NORMAL_BASE: DropTimingProfile = {
  lightFirstMs: 120,
  lightStepMs: 80,
  lightTailMs: 80,
  launchGapMs: 260,
  enterMs: 120,
  rowMs: 80,
  settleMs: 180,
  slow: true,
  teaseMs: 800,
  fallsTeaseMs: 500,
  instant: false,
}

/** 폭포 판은 새 핀 3개를 110ms 간격으로 «딸깍딸깍딸깍», 구슬 간격 200ms. */
const FALLS_OVERRIDE: Partial<DropTimingProfile> = { lightFirstMs: 80, lightStepMs: 110, lightTailMs: 110, launchGapMs: 200 }

/** 빠름은 모든 시간 ×0.55(슬로모션·지연 포함). */
export const QUICK_SCALE = 0.55

/** 속도·모션 축소·폭포 여부로 시각 프로파일을 고른다. */
export function dropTimingProfile(speed: SpinSpeed, reducedMotion: boolean, falls: boolean): DropTimingProfile {
  if (reducedMotion) {
    return {
      lightFirstMs: 0,
      lightStepMs: 0,
      lightTailMs: 0,
      launchGapMs: 60,
      enterMs: 0,
      rowMs: 0,
      settleMs: 150,
      slow: false,
      teaseMs: 0,
      fallsTeaseMs: 0,
      instant: true,
    }
  }
  const base: DropTimingProfile = falls ? { ...NORMAL_BASE, ...FALLS_OVERRIDE } : { ...NORMAL_BASE }
  if (speed === 'turbo') {
    return {
      ...base,
      lightFirstMs: 40,
      lightStepMs: 0,
      lightTailMs: 80,
      launchGapMs: 40,
      enterMs: 50,
      rowMs: 40,
      settleMs: 50,
      slow: false,
      teaseMs: 250,
      fallsTeaseMs: 150,
    }
  }
  if (speed === 'quick') {
    const scale = (ms: number): number => Math.round(ms * QUICK_SCALE)
    return {
      ...base,
      lightFirstMs: scale(base.lightFirstMs),
      lightStepMs: scale(base.lightStepMs),
      lightTailMs: scale(base.lightTailMs),
      launchGapMs: scale(base.launchGapMs),
      enterMs: scale(base.enterMs),
      rowMs: scale(base.rowMs),
      settleMs: scale(base.settleMs),
      teaseMs: scale(base.teaseMs),
      fallsTeaseMs: scale(base.fallsTeaseMs),
    }
  }
  return base
}

export interface DropPlanInput {
  drop: PegDropInput
  rows: number
  /** 이번 판 칸 값(폭포면 폭포 값). */
  values: readonly number[]
  /** 진입·리트리거 스캐터 수. */
  trigger: number
  speed: SpinSpeed
  reducedMotion: boolean
}

export interface PlannedLight {
  peg: number
  atMs: number
  index: number
  total: number
}

export interface PlannedMarble {
  index: number
  star: boolean
  path: number
  bin: number
  multiplier: number
  win: number
  value: number
  /** 닿은 황금 핀 줄(서버 `goldRows`). */
  goldRows: readonly number[]
  launchAtMs: number
  /** 발사 기준 구간 경계 [발사, 줄0..줄rows−1, 칸, 정착]. */
  timing: MarbleTiming
  landAtMs: number
  settleAtMs: number
  slow: boolean
}

export interface PlannedTease {
  startMs: number
  durationMs: number
  /** 늦춰진 구슬. */
  marble: number
  outcome: 'hit' | 'miss'
}

export type PegNoticeKind = 'gold5' | 'topPin' | 'scatter2'

export interface TimedEvent {
  atMs: number
  event: RendererEvent
}

export interface DropPlan {
  rows: number
  falls: boolean
  instant: boolean
  lights: PlannedLight[]
  lightsEndMs: number
  marbles: PlannedMarble[]
  teases: PlannedTease[]
  notices: { kind: PegNoticeKind; atMs: number }[]
  /** 시각순 이벤트(같은 시각이면 만든 순서). */
  events: TimedEvent[]
  totalMs: number
}

/** 황금 핀 5개 이상이 한꺼번에 켜진 판이면 «황금 핀 5개!» 안내. */
export const GOLD_NOTICE_COUNT = 5

export function buildDropPlan(input: DropPlanInput): DropPlan {
  const { drop, rows, values, trigger } = input
  const profile = dropTimingProfile(input.speed, input.reducedMotion, drop.falls)
  const events: TimedEvent[] = []
  const notices: DropPlan['notices'] = []

  const lights: PlannedLight[] = drop.litNew.map((peg, index) => ({
    peg,
    index,
    total: drop.litNew.length,
    atMs: profile.lightFirstMs + profile.lightStepMs * index,
  }))
  const lastLight = lights[lights.length - 1]
  const lightsEndMs = lastLight === undefined ? 0 : lastLight.atMs + profile.lightTailMs
  for (const light of lights) {
    events.push({
      atMs: light.atMs,
      event: { type: 'pegLight', peg: light.peg, index: light.index, total: light.total, falls: drop.falls },
    })
  }
  if (!drop.falls && drop.litNew.length >= GOLD_NOTICE_COUNT) notices.push({ kind: 'gold5', atMs: lightsEndMs })
  if (drop.litNew.includes(0)) notices.push({ kind: 'topPin', atMs: lightsEndMs })

  const stars = drop.marbles.map((marble) => marble.star)
  const delays = starTeaseDelays(stars, trigger, drop.falls, drop.falls ? profile.fallsTeaseMs : profile.teaseMs)
  const teases: PlannedTease[] = []
  const marbles: PlannedMarble[] = []
  let clock = lightsEndMs
  let starsSoFar = 0
  drop.marbles.forEach((marble, index) => {
    if (index > 0) clock += profile.launchGapMs
    const delay = delays[index] ?? 0
    if (delay > 0) {
      teases.push({ startMs: clock, durationMs: delay, marble: index, outcome: marble.star ? 'hit' : 'miss' })
      clock += delay
    }
    const slow = profile.slow && slowFinish(marble.path, rows, values)
    const timing: MarbleTiming = {
      enterMs: profile.enterMs,
      rowMs: profile.rowMs,
      settleMs: profile.settleMs,
      slow: slow ? 1 / MARBLE_SLOW_SPEED : 1,
    }
    const times = marbleSegmentTimes(rows, timing)
    marbles.push({
      index,
      star: marble.star,
      path: marble.path,
      bin: marble.bin,
      multiplier: marble.multiplier,
      win: marble.win,
      value: values[marble.bin] ?? 0,
      goldRows: marble.goldRows,
      launchAtMs: clock,
      timing,
      landAtMs: clock + (times[rows + 1] ?? 0),
      settleAtMs: clock + (times[rows + 2] ?? 0),
      slow,
    })
    if (marble.star) {
      starsSoFar += 1
      if (starsSoFar === trigger) notices.push({ kind: 'scatter2', atMs: clock })
    }
  })

  for (const tease of teases) {
    events.push({ atMs: tease.startMs, event: { type: 'marbleTease', phase: 'start', durationMs: tease.durationMs } })
    events.push({ atMs: tease.startMs + tease.durationMs, event: { type: 'marbleTease', phase: 'end', outcome: tease.outcome } })
  }
  const total = marbles.length
  const landOrder = [...marbles].sort((a, b) => a.landAtMs - b.landAtMs || a.index - b.index)
  for (const planned of marbles) {
    events.push({ atMs: planned.launchAtMs, event: { type: 'marbleLaunch', marble: planned.index, star: planned.star, total } })
    if (!profile.instant) {
      const times = marbleSegmentTimes(rows, planned.timing)
      let golds = 0
      for (let row = 0; row < rows; row += 1) {
        const atMs = planned.launchAtMs + (times[row + 1] ?? 0)
        const gold = planned.goldRows.includes(row)
        if (gold) golds += 1
        const lead = marbles.every((other) => other.index >= planned.index || other.landAtMs <= atMs)
        events.push({
          atMs,
          event: {
            type: 'marbleHit',
            marble: planned.index,
            row,
            gold,
            multiplier: Math.min(planned.multiplier, 2 ** golds),
            lead,
          },
        })
      }
      if (planned.slow) {
        events.push({ atMs: planned.launchAtMs + (times[rows - 1] ?? 0), event: { type: 'marbleSlow', marble: planned.index, phase: 'start' } })
        events.push({ atMs: planned.landAtMs, event: { type: 'marbleSlow', marble: planned.index, phase: 'end' } })
      }
    }
    events.push({
      atMs: planned.landAtMs,
      event: {
        type: 'marbleLand',
        marble: planned.index,
        bin: planned.bin,
        value: planned.value,
        win: planned.win,
        multiplier: planned.multiplier,
        star: planned.star,
        index: landOrder.indexOf(planned),
        total,
      },
    })
  }

  const order = new Map(events.map((entry, i) => [entry, i]))
  events.sort((a, b) => a.atMs - b.atMs || (order.get(a) ?? 0) - (order.get(b) ?? 0))
  const totalMs = Math.max(lightsEndMs, ...marbles.map((planned) => planned.settleAtMs))
  return { rows, falls: drop.falls, instant: profile.instant, lights, lightsEndMs, marbles, teases, notices, events, totalMs }
}

/** STOP 뒤 남은 연출 길이 상한(ms). 구슬이 같은 경로를 빠르게(약 25ms/줄) 지나 착지한다. */
export const DROP_SKIP_BUDGET_MS = 320

/**
 * STOP 배속. `atMs`(계획 시각) 뒤의 남은 연출을 `budgetMs` 안에 끝내려면 계획 시간을 몇 배로 흘려야 하는지.
 * 1이면 이미 예산 안이다. 렌더러는 이 배속으로 **같은 계획**을 빨리 재생한다 — 경로·순서·이벤트·결과가 그대로다.
 */
export function dropSkipRate(plan: Pick<DropPlan, 'totalMs'>, atMs: number, budgetMs = DROP_SKIP_BUDGET_MS): number {
  const remaining = plan.totalMs - atMs
  if (!(remaining > budgetMs)) return 1
  return remaining / budgetMs
}

/**
 * STOP 뒤 실제 시각표(테스트·진단용). `atMs` 뒤의 모든 시각을 `dropSkipRate`로 당긴다.
 * 칸으로 순간이동하지 않고 같은 길을 빨리 지나간다는 것을 이 사본으로 검증한다.
 */
export function compressDropPlan(plan: DropPlan, atMs: number, budgetMs = DROP_SKIP_BUDGET_MS): DropPlan {
  const rate = dropSkipRate(plan, atMs, budgetMs)
  if (rate === 1) return plan
  const map = (t: number): number => (t <= atMs ? t : atMs + (t - atMs) / rate)
  return {
    ...plan,
    lights: plan.lights.map((light) => ({ ...light, atMs: map(light.atMs) })),
    lightsEndMs: map(plan.lightsEndMs),
    marbles: plan.marbles.map((marble) => ({
      ...marble,
      launchAtMs: map(marble.launchAtMs),
      landAtMs: map(marble.landAtMs),
      settleAtMs: map(marble.settleAtMs),
    })),
    teases: plan.teases.map((tease) => {
      const startMs = map(tease.startMs)
      return { ...tease, startMs, durationMs: map(tease.startMs + tease.durationMs) - startMs }
    }),
    notices: plan.notices.map((notice) => ({ ...notice, atMs: map(notice.atMs) })),
    events: plan.events.map((entry) => ({ ...entry, atMs: map(entry.atMs) })),
    totalMs: map(plan.totalMs),
  }
}

#!/usr/bin/env node
/**
 * memory-smoke — 한 페이지에서 게임을 차례로 옮겨 다니며 큰 당첨을 반복하고 메모리를 잰다(수동 검증 세트).
 *
 * 왜: 큰 당첨 연출을 여러 게임에서 연달아 돌리면 헤드리스 탭이 죽던 문제(POLISH_SPEC R1)를 다시 재현·감시한다.
 * JS 힙만 보면 안 보인다(그림 해독본·GPU 텍스처는 힙 밖). 그래서 DOM 카운터·렌더러 진단·크롬 프로세스 메모리를 함께 적는다.
 *
 * 준비: 개발 스택(디버그 스핀 허용)을 띄운다.
 *   API  : cd apps/api && TELEGRAM_BOT_TOKEN=dev JWT_SECRET=dev-secret-dev-secret-dev-secret-123 API_ALLOW_DEV_AUTH=true API_ALLOW_DEBUG_SPIN=true API_PORT=9012 pnpm dev
 *   허브 : cd apps/hub && VITE_API_URL=http://localhost:9012 VITE_DEV_MOCK_TMA=true pnpm exec vite --port 5412 --strictPort
 * 실행: node apps/hub/scripts/memory-smoke.mjs [--base http://localhost:5412] [--loops 2] [--wins 2] [--games a,b] [--out <폴더>]
 *   PW_CORE = playwright-core `index.mjs` 경로(필수 환경 변수, 저장소에 의존성을 더하지 않는다).
 *     예: PW_CORE=<전역 npm 폴더>/node_modules/@playwright/mcp/node_modules/playwright-core/index.mjs
 *
 * 기록(게임마다): JS 힙(GC 뒤), DOM 문서·노드·리스너, Performance.getMetrics, 렌더러 진단(`window.__tgslotDiag`, 개발 빌드 + ?debug=1),
 * 살아 있는 WebGL 텍스처·맥락 수(이 스크립트가 WebGL 함수에 계수기를 단다), 크롬 프로세스별 메모리(Windows만, 읽기 전용).
 * 결과: <out>/memory-<시각>.json 과 표(stdout). 탭이 죽으면(page 'crash') 몇 번째 게임·몇 번째 큰 당첨인지 남긴다.
 * 합격선(R1): 크래시 0, 2바퀴째 끝 − 1바퀴째 끝: JS 힙 ≤ +4MB, 노드 ≤ +200, 리스너 ≤ +50.
 * 경고(합격선 밖, 감시용): 같은 구간 렌더러·브라우저 프로세스 증가가 PROCESS_WARN_MB를 넘으면 «WARN» 줄을 찍는다
 *   (힙 밖 — 그림 해독본·Blob·이미지 캐시 — 누수는 오래 하는 세션의 크래시로 이어진다).
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PW_CORE = process.env.PW_CORE
if (PW_CORE === undefined || PW_CORE === '') {
  console.error(
    'PW_CORE 환경 변수에 playwright-core index.mjs 경로를 주세요. 예:\n' +
      '  PW_CORE=<npm root -g>/@playwright/mcp/node_modules/playwright-core/index.mjs node apps/hub/scripts/memory-smoke.mjs',
  )
  process.exit(2)
}
/** 2바퀴째 프로세스 증가 경고선(MB). */
const PROCESS_WARN_MB = { renderer: 60, browser: 30 }
const { chromium } = await import(PW_CORE.startsWith('file:') ? PW_CORE : `file:///${PW_CORE.replace(/\\/g, '/')}`)

const ALL_GAMES = [
  'classic-777', 'fruit-fiesta', 'royal-diamond-777', 'sheriff-sixgun', 'shiba-shrine', 'astral-clocktower', 'candy-cluster-pop',
  'kraken-cove', 'hanbok-night-market', 'idol-stage-live', 'volcano-forge', 'greenhouse-garden', 'aurora-ice-palace',
  'marble-arcade', 'poker-tea-house', 'turning-toy-box',
]
/** 라운드(프리스핀·구슬 폭포·프리 딜) 중 스핀 버튼 글자. 그 밖이면 유료 스핀 버튼이다(«스핀»·«떨어뜨리기»·«카드 받기»). */
const ROUND_BUTTON = /^(프리스핀|구슬 폭포|프리 딜|라운드 스핀)/

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback
}
const BASE = arg('base', 'http://localhost:5412')
const LOOPS = Number(arg('loops', '2'))
const WINS = Number(arg('wins', '2'))
const GAMES = arg('games', ALL_GAMES.join(',')).split(',').filter(Boolean)
const OUT = arg('out', join(tmpdir(), 'tgslot-memory-smoke'))
const SPIN_TIMEOUT_MS = 90_000

mkdirSync(OUT, { recursive: true })
const started = new Date()
const stamp = started.toISOString().replace(/[:.]/g, '-').slice(0, 19)

/** 크롬 프로세스 메모리(작업 집합·전용 바이트). PID만 읽는다 — 종료하지 않는다. Windows가 아니면 null. */
function processMemory(pids) {
  if (process.platform !== 'win32' || pids.length === 0) return null
  try {
    const raw = execFileSync(
      'powershell',
      ['-NoProfile', '-Command', `Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Select-Object Id,WorkingSet64,PrivateMemorySize64 | ConvertTo-Json -Compress`],
      { encoding: 'utf8', timeout: 20_000 },
    )
    const rows = JSON.parse(raw || '[]')
    return Array.isArray(rows) ? rows : [rows]
  } catch {
    return null
  }
}

const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--enable-precise-memory-info'] })
const browserCdp = await browser.newBrowserCDPSession()
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ko-KR' })
const page = await context.newPage()
await page.addInitScript(() => {
  try {
    const raw = localStorage.getItem('tgslot.settings')
    const s = raw ? JSON.parse(raw) : {}
    localStorage.setItem('tgslot.settings', JSON.stringify({ ...s, locale: 'ko', spinSpeed: 'turbo' }))
  } catch {}
  // WebGL 계수기: 살아 있는 텍스처(맥락이 잃어지면 그 맥락 것은 0으로 친다)와 맥락 수.
  const stat = { textures: 0, created: 0, contexts: 0, contextsLost: 0 }
  const perContext = new Map()
  window.__glStat = stat
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue
    const create = C.prototype.createTexture
    const del = C.prototype.deleteTexture
    C.prototype.createTexture = function () {
      stat.textures += 1; stat.created += 1
      perContext.set(this, (perContext.get(this) ?? 0) + 1)
      return create.call(this)
    }
    C.prototype.deleteTexture = function (t) {
      if (t) { stat.textures -= 1; perContext.set(this, (perContext.get(this) ?? 1) - 1) }
      return del.call(this, t)
    }
  }
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = getContext.call(this, type, ...rest)
    if (ctx && (type === 'webgl' || type === 'webgl2') && !ctx.__counted) {
      ctx.__counted = true
      stat.contexts += 1
      this.addEventListener('webglcontextlost', () => {
        stat.contextsLost += 1
        stat.textures -= perContext.get(ctx) ?? 0
        perContext.delete(ctx)
      })
    }
    return ctx
  }
})

const errors = []
page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`))
page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)) })
let crashed = null
let cursor = { loop: 0, game: '', win: 0, bigWins: 0 }
page.on('crash', () => { crashed = { ...cursor, at: new Date().toISOString() } })

const cdp = await context.newCDPSession(page)
await cdp.send('Performance.enable')

async function chromePids() {
  try {
    const info = await browserCdp.send('SystemInfo.getProcessInfo')
    return info.processInfo.map((p) => ({ type: p.type, id: p.id }))
  } catch {
    return []
  }
}

async function measure(tag) {
  await cdp.send('HeapProfiler.collectGarbage')
  await page.waitForTimeout(300)
  await cdp.send('HeapProfiler.collectGarbage')
  const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const dom = await cdp.send('Memory.getDOMCounters')
  const inPage = await page.evaluate(() => ({
    heap: performance.memory?.usedJSHeapSize ?? null,
    gl: window.__glStat ? { ...window.__glStat } : null,
    diag: typeof window.__tgslotDiag === 'function' ? window.__tgslotDiag() : null,
    anims: document.getAnimations().length,
  }))
  const pids = await chromePids()
  const mem = processMemory(pids.map((p) => p.id))
  const byType = {}
  if (mem !== null) {
    for (const p of pids) {
      const row = mem.find((r) => r.Id === p.id)
      if (row === undefined) continue
      byType[p.type] = (byType[p.type] ?? 0) + row.PrivateMemorySize64
    }
  }
  const d = inPage.diag
  return {
    tag,
    heapMB: +(metrics.JSHeapUsedSize / 1048576).toFixed(2),
    nodes: dom.nodes,
    listeners: dom.jsEventListeners,
    documents: dom.documents,
    layoutCount: metrics.LayoutCount,
    anims: inPage.anims,
    glTextures: inPage.gl?.textures ?? null,
    glContexts: inPage.gl ? inPage.gl.contexts - inPage.gl.contextsLost : null,
    owned: d?.textures?.owned?.owned ?? null,
    sheets: d?.textures?.sheets ?? null,
    assets: d?.textures?.assets ?? null,
    stageProp: d?.stageProp ?? null,
    processMB: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, +(v / 1048576).toFixed(1)])),
  }
}

async function dismissAgeModal() {
  const btn = page.locator('.hub-modal-backdrop button').last()
  if (await btn.count()) await btn.click({ timeout: 2000 }).catch(() => {})
}

async function waitReady(prevDiag) {
  await page.waitForFunction(
    (prev) => {
      const fn = window.__tgslotDiag
      if (typeof fn !== 'function' || fn === prev) return false
      const btn = document.querySelector('button.hub-game-screen__spin')
      return !!btn && !btn.disabled && !!document.querySelector('canvas')
    },
    prevDiag,
    { timeout: 60_000 },
  )
  await page.waitForTimeout(800)
}

/** 프리셋을 무장한다. 직전 판이 아직 «당첨 보여 주는 중»·더블업 대기면 버튼이 잠겨 있다 — 받기를 누르거나 기다렸다 다시 한다. */
async function arm(label) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await page.getByRole('button', { name: '디버그 패널' }).first().click()
    await page.waitForTimeout(250)
    const preset = page.getByRole('button', { name: label, exact: true }).first()
    const enabled = await preset.isEnabled({ timeout: 8000 }).catch(() => false)
    if (enabled) {
      await preset.click({ timeout: 8000 })
      await page.waitForTimeout(150)
      await page.locator('.hub-sheet__close').last().click().catch(() => page.keyboard.press('Escape'))
      await page.waitForTimeout(250)
      return true
    }
    await page.locator('.hub-sheet__close').last().click().catch(() => page.keyboard.press('Escape'))
    await page.waitForTimeout(250)
    const collect = page.getByRole('button', { name: '받기', exact: true }).first()
    if (await collect.isVisible().catch(() => false)) await collect.click().catch(() => {})
    await page.waitForTimeout(2500)
  }
  return false
}

/** 스핀 버튼이 다시 눌릴 때까지 팝업을 넘긴다. 큰 당첨 오버레이는 스스로 닫히지만 오래 걸리면 탭한다. */
async function settle() {
  const start = Date.now()
  let sawCelebration = false
  let lastTap = 0
  let readySince = null
  while (Date.now() - start < SPIN_TIMEOUT_MS) {
    if (crashed) return { ms: -1, sawCelebration }
    const s = await page.evaluate((source) => {
      const round = new RegExp(source)
      const btn = document.querySelector('button.hub-game-screen__spin')
      const inRound = !!btn && round.test(btn.textContent?.trim() ?? '')
      // 도는 중(STOP)·응답 대기 모양은 아직 한가하지 않다.
      const busy = !!btn && (btn.classList.contains('hub-game-screen__spin--stop') || btn.classList.contains('hub-game-screen__spin--waiting'))
      return {
        ready: !!btn && !btn.disabled && !inRound && !busy,
        free: !!btn && !btn.disabled && inRound && !busy,
        cele: !!document.querySelector('.hub-win-overlay:not([data-prewarm])'),
        popup: !!document.querySelector('.hub-round-popup, [data-testid="roulette-summary"], .hub-modal-backdrop'),
        // 이어지는 말판·룰렛 화면(이전 실행이 남긴 라운드 복원 포함)은 스핀 버튼이 살아 있어도 아직 끝난 게 아니다.
        bonus: !!document.querySelector('.board-bonus, .hub-roulette'),
      }
    }, ROUND_BUTTON.source).catch(() => ({ ready: false, free: false, cele: false, popup: false, bonus: false }))
    if (s.cele) sawCelebration = true
    // 말판·룰렛은 커튼 뒤에 붙는다 — 한가한 상태가 1초 이어져야 끝난 것으로 본다.
    if (s.ready && !s.cele && !s.popup && !s.bonus) {
      readySince ??= Date.now()
      if (Date.now() - readySince >= 1000) return { ms: Date.now() - start, sawCelebration }
      await page.waitForTimeout(150)
      continue
    }
    readySince = null
    // 큰 당첨 판이 연 보너스 화면(말판·무대 룰렛)은 버튼을 눌러 끝까지 넘긴다(DOM 클릭이라 겹친 층에 막히지 않는다).
    const pressed = await page.evaluate(() => {
      const target = document.querySelector(
        '.board-bonus .board-summary__collect:not([disabled]), .board-bonus .board-btn--throw:not([disabled]), [data-testid="roulette-summary"], [data-testid="roulette-skip"]',
      )
      if (target instanceof HTMLElement) { target.click(); return true }
      return false
    }).catch(() => false)
    if (pressed) {
      await page.waitForTimeout(500)
      continue
    }
    // 큰 당첨 판이 프리스핀을 열었으면 라운드를 끝까지 돌린다(다음 게임에서 버튼이 «스핀»이어야 한다).
    if (s.free && !s.cele && !s.popup) {
      await page.locator('button.hub-game-screen__spin').first().click().catch(() => {})
      await page.waitForTimeout(400)
      continue
    }
    if ((s.popup || (s.cele && Date.now() - start > 6000)) && Date.now() - lastTap > 1200) {
      lastTap = Date.now()
      await page.mouse.click(195, 380).catch(() => {})
    }
    await page.waitForTimeout(150)
  }
  return { ms: -1, sawCelebration }
}

const rows = []
try {
  await page.goto(`${BASE}/#/play/${GAMES[0]}?debug=1`, { waitUntil: 'load' })
  await page.waitForSelector('canvas', { timeout: 60_000 })
  await dismissAgeModal()
  await waitReady(null)
  rows.push(await measure('start'))
  outer: for (let loop = 1; loop <= LOOPS; loop += 1) {
    for (let index = 0; index < GAMES.length; index += 1) {
      const game = GAMES[index]
      cursor = { ...cursor, loop, game, win: 0 }
      if (!(loop === 1 && index === 0)) {
        const prev = await page.evaluateHandle(() => window.__tgslotDiag ?? null)
        await page.evaluate((id) => { location.hash = `#/play/${id}?debug=1` }, game)
        await waitReady(prev)
        await prev.dispose()
      }
      for (let win = 1; win <= WINS; win += 1) {
        cursor = { ...cursor, win }
        // 이어지는 프리스핀 라운드가 남아 있으면 먼저 끝낸다(라운드 중에는 빅윈 프리셋을 걸 수 없다).
        await settle()
        if (!(await arm('빅윈'))) errors.push(`arm failed ${game} loop ${loop} win ${win}`)
        await page.locator('button.hub-game-screen__spin').first().click()
        const result = await settle()
        if (crashed) break outer
        if (result.sawCelebration) cursor.bigWins += 1
        if (result.ms < 0) errors.push(`stuck ${game} loop ${loop} win ${win}`)
      }
      const row = await measure(`L${loop} ${game}`)
      rows.push(row)
      console.log(JSON.stringify(row))
    }
    rows.push({ ...(await measure(`L${loop} end`)), loopEnd: loop })
  }
} catch (error) {
  errors.push(`script ${error?.message ?? error}`)
} finally {
  const loopEnds = rows.filter((r) => r.loopEnd !== undefined)
  const delta =
    loopEnds.length >= 2
      ? {
          heapMB: +(loopEnds[1].heapMB - loopEnds[0].heapMB).toFixed(2),
          nodes: loopEnds[1].nodes - loopEnds[0].nodes,
          listeners: loopEnds[1].listeners - loopEnds[0].listeners,
          processMB: Object.fromEntries(
            Object.keys(loopEnds[1].processMB).map((k) => [k, +((loopEnds[1].processMB[k] ?? 0) - (loopEnds[0].processMB[k] ?? 0)).toFixed(1)]),
          ),
        }
      : null
  const report = { started: started.toISOString(), base: BASE, loops: LOOPS, wins: WINS, games: GAMES, bigWins: cursor.bigWins, crashed, delta, errors: errors.slice(0, 40), rows }
  const file = `${OUT}/memory-${stamp}.json`
  writeFileSync(file, JSON.stringify(report, null, 2))
  console.log('\n| tag | heap MB | nodes | listeners | GL tex | GL ctx | owned | assets idle MB | renderer MB | gpu MB | browser MB |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|')
  for (const r of rows) {
    const idle = r.assets ? (r.assets.idleBytes / 1048576).toFixed(1) : '-'
    console.log(`| ${r.tag} | ${r.heapMB} | ${r.nodes} | ${r.listeners} | ${r.glTextures} | ${r.glContexts} | ${r.owned} | ${idle} | ${r.processMB.renderer ?? '-'} | ${r.processMB.GPU ?? r.processMB.gpu ?? '-'} | ${r.processMB.browser ?? '-'} |`)
  }
  console.log(`\nbigWins=${cursor.bigWins} crashed=${crashed ? JSON.stringify(crashed) : 'no'} delta=${JSON.stringify(delta)}`)
  for (const [kind, limit] of Object.entries(PROCESS_WARN_MB)) {
    const grown = delta?.processMB?.[kind]
    if (grown !== undefined && grown > limit) console.log(`WARN ${kind} process +${grown}MB over loop 2 (warn > ${limit}MB) — 힙 밖 누수 의심`)
  }
  console.log(`errors: ${errors.length === 0 ? 'none' : errors.slice(0, 8).join(' | ')}`)
  console.log(`saved ${file}`)
  await browser.close()
}

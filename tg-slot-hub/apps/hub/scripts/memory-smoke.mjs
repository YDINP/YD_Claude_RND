#!/usr/bin/env node
/**
 * memory-smoke — 한 페이지에서 게임을 차례로 옮겨 다니며 큰 당첨을 반복하고 메모리를 잰다(수동 검증 세트).
 *
 * 왜: 큰 당첨 연출을 여러 게임에서 연달아 돌리면 헤드리스 탭이 죽던 문제(POLISH_SPEC R1)를 다시 재현·감시한다.
 * JS 힙만 보면 안 보인다(그림 해독본·GPU 텍스처는 힙 밖). 그래서 DOM 카운터·렌더러 진단·크롬 프로세스 메모리를 함께 적는다.
 *
 * Playwright를 쓰지 않는다(R1 2차): Playwright는 페이지마다 CDP `Network.enable`을 켜 두는데, 그러면 DevTools가
 * 응답 본문(fetch·Blob — 테마 그림·전환 클립)을 브라우저·렌더러 프로세스에 계속 쥐고 있어 프로세스 메모리가 게임을
 * 옮길 때마다 받은 바이트만큼 부풀었다(같은 클립 2개 20번: Playwright 아래 브라우저 +48MB, DevTools 없는 크롬 +0.9MB).
 * 그래서 크롬을 직접 띄우고 아주 작은 CDP 클라이언트로 Page·Runtime(평가만)·Memory·Performance·HeapProfiler(GC)만 쓴다.
 * Network·콘솔 도메인은 켜지 않는다(콘솔에 찍힌 객체도 DevTools가 붙잡는다). 오류는 페이지 안에서 글자로만 모은다.
 *
 * 준비: 개발 스택(디버그 스핀 허용)을 띄운다.
 *   API  : cd apps/api && TELEGRAM_BOT_TOKEN=dev JWT_SECRET=dev-secret-dev-secret-dev-secret-123 API_ALLOW_DEV_AUTH=true API_ALLOW_DEBUG_SPIN=true API_PORT=9012 pnpm dev
 *   허브 : cd apps/hub && VITE_API_URL=http://localhost:9012 VITE_DEV_MOCK_TMA=true pnpm exec vite --port 5412 --strictPort
 * 실행: node apps/hub/scripts/memory-smoke.mjs [--base http://localhost:5412] [--loops 2] [--wins 2] [--games a,b] [--out <폴더>] [--chrome <chrome 경로>]
 *   크롬 경로: `--chrome` 또는 환경 변수 CHROME_PATH. 없으면 OS 기본 설치 경로. Node 22 이상(전역 WebSocket).
 *
 * 기록(게임마다): JS 힙(GC 뒤), DOM 문서·노드·리스너, Performance.getMetrics, 렌더러 진단(`window.__tgslotDiag`, 개발 빌드 + ?debug=1),
 * 살아 있는 WebGL 텍스처·맥락 수(이 스크립트가 WebGL 함수에 계수기를 단다), 크롬 프로세스별 메모리(Windows만, 읽기 전용).
 * 결과: <out>/memory-<시각>.json 과 표(stdout). 탭이 죽으면(Inspector.targetCrashed) 몇 번째 게임·몇 번째 큰 당첨인지 남긴다.
 * 합격선(R1): 크래시 0, 2바퀴째 끝 − 1바퀴째 끝: JS 힙 ≤ +4MB, 노드 ≤ +200, 리스너 ≤ +50.
 * 경고(합격선 밖, 감시용): 같은 구간 렌더러·브라우저 프로세스 증가가 PROCESS_WARN_MB를 넘으면 «WARN» 줄을 찍는다.
 */
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** 2바퀴째 프로세스 증가 경고선(MB). */
const PROCESS_WARN_MB = { renderer: 60, browser: 30 }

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
const DEFAULT_CHROME = {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  linux: '/usr/bin/google-chrome',
}
const CHROME = arg('chrome', process.env.CHROME_PATH ?? DEFAULT_CHROME[process.platform] ?? 'google-chrome')
if (typeof WebSocket !== 'function') {
  console.error('Node 22 이상이 필요하다(전역 WebSocket).')
  process.exit(2)
}

mkdirSync(OUT, { recursive: true })
const started = new Date()
const stamp = started.toISOString().replace(/[:.]/g, '-').slice(0, 19)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 크롬 프로세스 메모리(전용 바이트). PID만 읽는다 — 종료하지 않는다. Windows가 아니면 null. */
function processMemory(pids) {
  if (process.platform !== 'win32' || pids.length === 0) return null
  let raw = ''
  try {
    raw = execFileSync(
      'powershell',
      ['-NoProfile', '-Command', `Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Select-Object Id,WorkingSet64,PrivateMemorySize64 | ConvertTo-Json -Compress`],
      { encoding: 'utf8', timeout: 20_000 },
    )
  } catch (error) {
    // 사이에 끝난 PID가 있으면 종료 코드가 0이 아니다 — 남은 줄은 그대로 쓴다.
    raw = String(error?.stdout ?? '')
  }
  try {
    const rows = JSON.parse(raw || '[]')
    return Array.isArray(rows) ? rows : [rows]
  } catch {
    return null
  }
}

// ---- 크롬 + 최소 CDP 클라이언트 ----
const profile = mkdtempSync(join(tmpdir(), 'tgslot-memory-smoke-profile-'))
const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--disable-extensions', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' })
let spawnError
chrome.on('error', (error) => {
  spawnError = error
})
/** 이 스크립트가 띄운 크롬만 PID 트리로 끄고 임시 프로필을 지운다. */
async function stopChrome() {
  try {
    if (chrome.pid !== undefined && process.platform === 'win32') execFileSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' })
    else chrome.kill('SIGKILL')
  } catch {}
  await sleep(1000)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
}
const portFile = join(profile, 'DevToolsActivePort')
for (let i = 0; i < 200 && !existsSync(portFile) && spawnError === undefined; i += 1) await sleep(100)
if (!existsSync(portFile)) {
  console.error(`크롬을 띄우지 못했다: ${CHROME}${spawnError ? ` (${spawnError.message})` : ''}`)
  await stopChrome()
  process.exit(2)
}
const [port, wsPath] = readFileSync(portFile, 'utf8').trim().split('\n')
const socket = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`)
try {
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
} catch {
  console.error(`크롬 CDP에 붙지 못했다: ws://127.0.0.1:${port}${wsPath}`)
  await stopChrome()
  process.exit(2)
}
let nextId = 0
const waiting = new Map()
const eventHandlers = new Map()
socket.addEventListener('message', (message) => {
  const data = JSON.parse(message.data)
  if (data.id !== undefined && waiting.has(data.id)) {
    const { resolve, reject } = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.error) reject(new Error(`${data.error.message ?? 'CDP error'}`))
    else resolve(data.result)
    return
  }
  if (data.method !== undefined) eventHandlers.get(data.method)?.(data.params)
})
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    nextId += 1
    waiting.set(nextId, { resolve, reject })
    socket.send(JSON.stringify({ id: nextId, method, params, ...(sessionId === undefined ? {} : { sessionId }) }))
  })
}
const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
const cdp = (method, params) => send(method, params, sessionId)
/** 페이지에서 식을 평가해 값으로 받는다. 예외는 던진다. */
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

let crashed = null
let cursor = { loop: 0, game: '', win: 0, bigWins: 0 }
eventHandlers.set('Inspector.targetCrashed', () => {
  crashed = { ...cursor, at: new Date().toISOString() }
})
await cdp('Inspector.enable')
await cdp('Page.enable')
await cdp('Performance.enable')
await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await cdp('Page.addScriptToEvaluateOnNewDocument', {
  source: `(() => {
  try {
    const raw = localStorage.getItem('tgslot.settings')
    const s = raw ? JSON.parse(raw) : {}
    localStorage.setItem('tgslot.settings', JSON.stringify({ ...s, locale: 'ko', spinSpeed: 'turbo' }))
  } catch {}
  // 오류는 글자로만 모은다(객체를 붙잡지 않게). 404 자원 실패는 빼고 40줄까지.
  const errors = []
  window.__smokeErrors = errors
  const push = (text) => { if (errors.length < 40 && !/404|Failed to load resource/.test(text)) errors.push(String(text).slice(0, 200)) }
  addEventListener('error', (e) => push('pageerror ' + (e.message || e.type)))
  addEventListener('unhandledrejection', (e) => push('pageerror ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason))))
  const origError = console.error
  console.error = function (...args) { push(args.map((a) => (a && a.message) || String(a)).join(' ')); return origError.apply(this, args) }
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
})()`,
})

const errors = []

async function chromePids() {
  try {
    const info = await send('SystemInfo.getProcessInfo')
    return info.processInfo.map((p) => ({ type: p.type, id: p.id }))
  } catch {
    return []
  }
}

async function measure(tag) {
  await cdp('HeapProfiler.collectGarbage')
  await sleep(300)
  await cdp('HeapProfiler.collectGarbage')
  const metrics = Object.fromEntries((await cdp('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const dom = await cdp('Memory.getDOMCounters')
  const inPage = await evaluate(`({
    gl: window.__glStat ? { ...window.__glStat } : null,
    diag: typeof window.__tgslotDiag === 'function' ? window.__tgslotDiag() : null,
    anims: document.getAnimations().length,
  })`)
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

/** 조건식이 참이 될 때까지 기다린다. */
async function waitFor(expression, timeoutMs) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (crashed) return false
    if (await evaluate(expression).catch(() => false)) return true
    await sleep(200)
  }
  return false
}

/** 선택자(+정확한 글자)에 맞는 마지막 버튼을 누른다(DOM 클릭 — 겹친 층에 막히지 않는다). 눌렀으면 true. */
function click(selector, text) {
  return evaluate(`(() => {
    const all = [...document.querySelectorAll(${JSON.stringify(selector)})]
    const hits = ${text === undefined ? 'all' : `all.filter((el) => el.textContent.trim() === ${JSON.stringify(text)})`}
    const el = hits[hits.length - 1]
    if (!(el instanceof HTMLElement) || el.disabled) return false
    el.click()
    return true
  })()`).catch(() => false)
}

/** 게임 화면이 새로 섰는지(진단 함수가 바뀌었는지) — 이전 진단은 페이지 안에만 적어 둔다(핸들을 붙잡지 않게). */
async function waitReady() {
  const ok = await waitFor(
    `typeof window.__tgslotDiag === 'function' && window.__tgslotDiag !== window.__smokePrevDiag && !!document.querySelector('canvas') && (() => { const b = document.querySelector('button.hub-game-screen__spin'); return !!b && !b.disabled })()`,
    60_000,
  )
  await evaluate('window.__smokePrevDiag = undefined, 1').catch(() => undefined)
  await sleep(800)
  return ok
}

/** 프리셋을 무장한다. 직전 판이 아직 «당첨 보여 주는 중»·더블업 대기면 버튼이 잠겨 있다 — 받기를 누르거나 기다렸다 다시 한다. */
async function arm(label) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await click('button[aria-label="디버그 패널"]')
    await sleep(300)
    const armed = await click('button', label)
    await sleep(150)
    await click('.hub-sheet__close')
    await sleep(250)
    if (armed) return true
    await click('button', '받기')
    await sleep(2500)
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
    const s = await evaluate(`(() => {
      const round = new RegExp(${JSON.stringify(ROUND_BUTTON.source)})
      const btn = document.querySelector('button.hub-game-screen__spin')
      const inRound = !!btn && round.test(btn.textContent?.trim() ?? '')
      const busy = !!btn && (btn.classList.contains('hub-game-screen__spin--stop') || btn.classList.contains('hub-game-screen__spin--waiting'))
      return {
        ready: !!btn && !btn.disabled && !inRound && !busy,
        free: !!btn && !btn.disabled && inRound && !busy,
        cele: !!document.querySelector('.hub-win-overlay:not([data-prewarm])'),
        popup: !!document.querySelector('.hub-round-popup, [data-testid="roulette-summary"], .hub-modal-backdrop'),
        bonus: !!document.querySelector('.board-bonus, .hub-roulette'),
      }
    })()`).catch(() => ({ ready: false, free: false, cele: false, popup: false, bonus: false }))
    if (s.cele) sawCelebration = true
    // 말판·룰렛은 커튼 뒤에 붙는다 — 한가한 상태가 1초 이어져야 끝난 것으로 본다.
    if (s.ready && !s.cele && !s.popup && !s.bonus) {
      readySince ??= Date.now()
      if (Date.now() - readySince >= 1000) return { ms: Date.now() - start, sawCelebration }
      await sleep(150)
      continue
    }
    readySince = null
    // 큰 당첨 판이 연 보너스 화면(말판·무대 룰렛)은 버튼을 눌러 끝까지 넘긴다.
    if (await click('.board-bonus .board-summary__collect, .board-bonus .board-btn--throw, [data-testid="roulette-summary"], [data-testid="roulette-skip"]')) {
      await sleep(500)
      continue
    }
    // 큰 당첨 판이 프리스핀을 열었으면 라운드를 끝까지 돌린다(다음 게임에서 버튼이 «스핀»이어야 한다).
    if (s.free && !s.cele && !s.popup) {
      await click('button.hub-game-screen__spin')
      await sleep(400)
      continue
    }
    if ((s.popup || (s.cele && Date.now() - start > 6000)) && Date.now() - lastTap > 1200) {
      lastTap = Date.now()
      // 화면 탭과 같은 뜻: 축하 오버레이는 탭 영역, 라운드 팝업은 카드, 그 밖의 모달은 배경을 누른다.
      if (!(await click('.hub-win-overlay:not([data-prewarm]) .hub-win-overlay__tap')) && !(await click('.hub-round-popup'))) {
        await evaluate(`(() => { const b = document.querySelector('.hub-modal-backdrop'); if (b) b.click(); return 1 })()`).catch(() => undefined)
      }
    }
    await sleep(150)
  }
  return { ms: -1, sawCelebration }
}

const rows = []
try {
  await cdp('Page.navigate', { url: `${BASE}/#/play/${GAMES[0]}?debug=1` })
  await waitFor(`!!document.querySelector('canvas')`, 60_000)
  // 연령 안내 모달: 마지막 버튼이 확인이다.
  await click('.hub-modal-backdrop button')
  await waitReady()
  rows.push(await measure('start'))
  outer: for (let loop = 1; loop <= LOOPS; loop += 1) {
    for (let index = 0; index < GAMES.length; index += 1) {
      const game = GAMES[index]
      cursor = { ...cursor, loop, game, win: 0 }
      if (!(loop === 1 && index === 0)) {
        await evaluate(`window.__smokePrevDiag = window.__tgslotDiag, location.hash = ${JSON.stringify(`#/play/${game}?debug=1`)}, 1`)
        if (!(await waitReady())) errors.push(`not ready ${game} loop ${loop}`)
      }
      for (let win = 1; win <= WINS; win += 1) {
        cursor = { ...cursor, win }
        // 이어지는 프리스핀 라운드가 남아 있으면 먼저 끝낸다(라운드 중에는 빅윈 프리셋을 걸 수 없다).
        await settle()
        if (!(await arm('빅윈'))) errors.push(`arm failed ${game} loop ${loop} win ${win}`)
        await click('button.hub-game-screen__spin')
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
  errors.push(...((await evaluate('window.__smokeErrors ?? []').catch(() => [])) ?? []))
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
  socket.close()
  await stopChrome()
  // 크래시·오류(무장 실패·멈춤 포함)는 종료 코드 1. 프로세스 WARN은 흔들림이 커서 경고로만 둔다.
  setTimeout(() => process.exit(crashed || errors.length > 0 ? 1 : 0), 200)
}

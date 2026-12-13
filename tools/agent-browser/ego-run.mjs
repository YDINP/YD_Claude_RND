// ego lite 브라우저(ego-browser nodejs) 안에서 9301 CDP용 스크립트(`export default async (ctx, page) => 결과`)를 그대로 돌리는 실행기.
// 직접 부르지 말고 ego-run.sh 로 부른다: bash tools/agent-browser/ego-run.sh <script.mjs> [작업공간 이름]
// 스크립트가 쓰는 Playwright 일부(newPage·goto·evaluate·$$eval·locator().nth/first/evaluateAll·getByText·on('dialog')·
// context().waitForEvent('page')·mouse.wheel·url·close)만 ego API 위에 흉내 낸다. frames()·getByRole 은 없다.
import { pathToFileURL } from 'node:url';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let seq = 0;

// 알림·위치 등 권한 팝업이 뜨면 공간 제어가 사용자에게 넘어가므로, 시작할 때 브라우저 전체(출처 없이)에 거부를 건다.
// 출처별 거부는 리다이렉트된 도메인에서 팝업을 못 막았다(2026-12-13 TimeBucks·패널파워).
const DENY = ['notifications', 'geolocation', 'midi', 'idleDetection', 'windowManagement'];
async function denyPerms(ep) {
  const { targetInfo } = await ep.cdp('Target.getTargetInfo').catch(() => ({}));
  for (const name of DENY) await ep.cdp('Browser.setPermission', { permission: { name }, setting: 'denied', browserContextId: targetInfo?.browserContextId }).catch(() => {});
}

// 페이지 안에서 sel 로 찾은 idx 번째(또는 getByText 결과의 idx 번째) 요소에 표시를 달고 그 CSS 를 돌려준다.
const MARK = ({ kind, sel, text, re, flags, idx, tok }) => {
  let els;
  if (kind === 'css') els = [...document.querySelectorAll(sel)];
  else {
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const ok = re ? ((s) => new RegExp(re, flags).test(norm(s))) : ((s) => norm(s).toLowerCase().includes(norm(text).toLowerCase()));
    const all = [...document.querySelectorAll('body *')].filter((e) => e.offsetParent !== null || e.getClientRects().length);
    els = all.filter((e) => ok(e.innerText) && ![...e.children].some((c) => ok(c.innerText)));
  }
  if (idx === 'count') return els.length;
  const e = els[idx < 0 ? els.length + idx : idx];
  if (!e) return false;
  document.querySelectorAll('[data-ego-shim]').forEach((x) => x.removeAttribute('data-ego-shim'));
  e.setAttribute('data-ego-shim', tok);
  return true;
};

function handle(pw, q, idx) {
  const mark = async () => {
    const tok = 'm' + (++seq);
    const ok = await pw._ep.evaluate(MARK, { ...q, idx, tok });
    if (!ok) throw new Error('no element ' + JSON.stringify(q) + ' #' + idx);
    return `[data-ego-shim="${tok}"]`;
  };
  return {
    nth: (i) => handle(pw, q, i),
    first: () => handle(pw, q, 0),
    last: () => handle(pw, q, -1),
    count: async () => (idx === null ? pw._ep.evaluate(MARK, { ...q, idx: 'count' }) : (await pw._ep.evaluate(MARK, { ...q, idx: 'count' })) > (idx < 0 ? -idx - 1 : idx) ? 1 : 0),
    evaluateAll: (fn, arg) => pw._ep.evaluate(`(${fn})([...document.querySelectorAll(${JSON.stringify(q.sel)})], ${JSON.stringify(arg ?? null)})`),
    scrollIntoViewIfNeeded: async () => { const s = await mark(); await pw._ep.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), s); },
    click: async (o = {}) => { const s = await mark(); return pw._after(await pw._ep.click(s, { timeout: o.timeout ?? 5000, label: 'click ' + (q.text || q.re || q.sel || '').slice(0, 20) })); },
    innerText: async () => { const s = await mark(); return pw._ep.evaluate((s) => document.querySelector(s)?.innerText ?? '', s); },
    fill: async (v) => { const s = await mark(); return pw._ep.fill(s, v); },
  };
}

function wrapPage(task, ep, ctx) {
  const pw = {
    _ep: ep, _url: 'about:blank', _dialog: null, _closed: false,
    async _sync() { try { pw._url = await ep.url(); } catch {} },
    async _after(receipt) {
      if (receipt?.dialog && pw._dialog) await pw._dialog({ message: () => receipt.dialog.message, type: () => receipt.dialog.type, accept: (t) => ep.acceptDialog(t), dismiss: () => ep.dismissDialog() });
      await pw._sync(); return receipt;
    },
    url: () => pw._url,
    title: () => ep.title(),
    context: () => ctx,
    on(ev, fn) { if (ev === 'dialog') pw._dialog = fn; return pw; },
    async goto(url, o = {}) {
      const wu = o.waitUntil === 'networkidle' ? 'networkidle' : o.waitUntil === 'load' ? 'load' : 'domcontentloaded';
      const r = await ep.goto(url, { waitUntil: wu, timeout: o.timeout ?? 30000 });
      await pw._after(r); return r;
    },
    async waitForTimeout(ms) { await sleep(ms); await pw._sync(); },
    waitForLoadState: (s) => ep.waitForLoadState(s === 'networkidle' ? 'networkidle' : s || 'load').catch(() => {}),
    evaluate: (fn, arg) => (arg === undefined ? ep.evaluate(fn) : ep.evaluate(fn, arg)),
    $$eval: (sel, fn, arg) => ep.evaluate(`(${fn})([...document.querySelectorAll(${JSON.stringify(sel)})], ${JSON.stringify(arg ?? null)})`),
    $eval: (sel, fn, arg) => ep.evaluate(`(${fn})(document.querySelector(${JSON.stringify(sel)}), ${JSON.stringify(arg ?? null)})`),
    locator: (sel) => handle(pw, { kind: 'css', sel }, null),
    getByText: (t) => handle(pw, t instanceof RegExp ? { kind: 'text', re: t.source, flags: t.flags.replace('g', '') } : { kind: 'text', text: String(t) }, null),
    click: async (sel, o = {}) => pw._after(await ep.click(sel, { timeout: o.timeout ?? 5000 })),
    fill: (sel, v) => ep.fill(sel, v),
    screenshot: (o = {}) => ep.screenshot(o.path ? { path: o.path } : {}),
    mouse: {
      wheel: async (dx, dy) => { await ep.mouse.move(400, 400).catch(() => {}); return ep.mouse.wheel(dx, dy, { label: 'scroll page' }); },
      click: (x, y) => ep.mouse.click(x, y, { label: 'click point' }),
    },
    keyboard: { press: (k) => ep.keyboard.press(k), type: (t) => ep.keyboard.type(t) },
    async close() { if (pw._closed) return; pw._closed = true; ctx._pages.delete(pw); await ep.close().catch(() => {}); },
    isClosed: () => pw._closed,
  };
  ctx._pages.add(pw);
  return pw;
}

function makeCtx(task) {
  const ctx = {
    _pages: new Set(),
    pages: () => [...ctx._pages],
    // 첫 newPage() 는 처음부터 열려 있는 빈 p1 을 돌려준다(빈 탭이 남지 않게).
    newPage: async () => { if (ctx._spare) { const p = ctx._spare; ctx._spare = null; return p; } return wrapPage(task, await task.newPage(), ctx); },
    // 클릭으로 새 탭이 열리기를 기다린다: 부른 때의 탭 목록에 없던 탭이 생기면 그 Page 를 돌려준다.
    waitForEvent(ev, o = {}) {
      if (ev !== 'page') return Promise.reject(new Error('ego-run: only waitForEvent("page")'));
      const timeout = o.timeout ?? 30000;
      return (async () => {
        const before = new Set((await task.tabs()).map((t) => t.targetId));
        const end = Date.now() + timeout;
        while (Date.now() < end) {
          await sleep(400);
          const nt = (await task.tabs()).find((t) => !before.has(t.targetId) && t.label && t.openedBy !== 'unknown');
          if (nt) { const pw = wrapPage(task, task.page(nt.label), ctx); await pw._sync(); return pw; }
        }
        throw new Error('ego-run: waitForEvent page timeout');
      })();
    },
  };
  return ctx;
}

export async function run(script, space) {
  const task = await createTaskSpace(space);
  const ctx = makeCtx(task);
  const p1 = wrapPage(task, task.page('p1'), ctx);
  await denyPerms(p1._ep);
  ctx._spare = p1;
  const fn = (await import(pathToFileURL(script).href)).default;
  const res = await fn(ctx, p1);
  console.log(JSON.stringify(res, null, 1));
}

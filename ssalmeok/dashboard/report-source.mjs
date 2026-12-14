// 쌀먹 진행 보고의 원천: timeline.md 새 줄 · 상태 파일 · 레인 분류 · 잔액 변화 · 첨부 · 필터 · 하루 요약.
// 게시 대상(텔레그램·디스코드 등)과 무관. 대상 쪽은 send(report) 함수만 만들어 run()에 넘긴다.
//   import { run } from './report-source.mjs';
//   await run({ send: async (r) => {...}, state: 'path/state.json', loop: 120 });
// report = {
//   kind: 'lines'|'summary', title,
//   sections: [{ key, icon, name, items: [{date, time, lane, body, short, highlight, user, images}] }],
//   balances: [{ name, from, to, diff, text, pct }],   // lines: 바뀐 것만, summary: 전부(전날 대비)
//   todo: [문자열], images: [절대경로]
// }
// 첨부 규칙: timeline 줄 끝에 [img: ssalmeok/....png] (여러 개 가능). ssalmeok/ 아래 png·jpg 만 받는다.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
export const TIMELINE = path.join(HERE, 'timeline.md');
export const TARGETS = path.join(HERE, 'targets.json');
export const SNAPS = path.join(HERE, 'snapshots.json');

const LINE = /^- (?:(\d+)\/(\d+) )?(\d{1,2}:[\dx]{2})\s+(?:\*\*\[(.+?)\]\*\*\s*)?(.*)$/;
const IMG = /\[img:\s*([^\]]+?)\s*\]/gi;
const HIGHLIGHT = /[₩$]\s?\d|\d[\d,.]*\s?원|\+\d[\d,.]*\s?T|달성|도달|당첨|Lv\s?\d+|\bL\d+/;
const USER = /사용자 몫|사용자 할|사용자가 직접|직접 응답|사용자 결정 필요/;

export const SECTIONS = [
  { key: 'money', icon: '💰', name: '적립', lane: /포인트|적립|Freecash|TimeBucks|ySense|PrizeRebel|패널|설문/i },
  { key: 'tablet', icon: '🎮', name: '태블릿', lane: /태블릿|게임/, body: /태블릿|MC |머지|고블린|헌터|솔리테어|SGH|Superheroes|토이|슬라임|Lv\s?\d|스테이지/ },
  { key: 'event', icon: '📝', name: '공모/이벤트', lane: /이벤트|공모|응모/ },
  { key: 'sell', icon: '📦', name: '생산 판매처', lane: /platform|KDP|Apify|LINE|Merch|스톡|Adobe|생산|판매|출판|스티커/i },
  { key: 'etc', icon: '🔧', name: '기타', lane: /(?!)/ },
];
SECTIONS[0].body = /Freecash|TimeBucks|네이버페이|적립|출금|설문/;

export function sectionOf(lane, body) {
  return SECTIONS.find((s) => s.lane.test(lane))
    || SECTIONS.find((s) => s.body && s.body.test(body))
    || SECTIONS.at(-1);
}

export function clean(s) {
  return String(s)
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[링크]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[메일]')
    .replace(/\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b/g, '[번호]')
    .replace(/\b\d{6}[- ]?[1-4]\d{6}\b/g, '[번호]')
    .replace(/\b\d{2,6}-\d{2,6}-\d{2,8}(-\d{1,6})?\b/g, '[번호]')
    .replace(/(계좌|비밀번호|패스워드|password|token|토큰)\s*[:=]?\s*\S+/gi, '$1 [가림]');
}

const short = (s, n = 90) => (s.length > n ? s.slice(0, n - 1).replace(/[\s,·(]+$/, '') + '…' : s);

export function images(body) {
  const out = [];
  for (const m of body.matchAll(IMG)) {
    const rel = m[1].replace(/\\/g, '/');
    const abs = path.resolve(REPO, rel);
    if (!/^ssalmeok\//.test(rel) || !abs.startsWith(path.join(REPO, 'ssalmeok'))) continue;
    if (!/\.(png|jpe?g)$/i.test(abs) || !fs.existsSync(abs)) continue;
    out.push(abs);
  }
  return out;
}

export function parseLines(lines, startDate) {
  let cur = startDate || null;
  const out = [];
  for (const l of lines) {
    const m = l.match(LINE);
    if (!m) continue;
    const [, mo, dy, time, lane, raw] = m;
    if (mo) cur = `${mo.padStart(2, '0')}/${dy.padStart(2, '0')}`;
    if (!cur) continue;
    const b = clean(raw.replace(IMG, '').replace(/\*\*|`/g, '').trim());
    out.push({ date: cur, time, lane: lane || '', body: b, short: short(b), highlight: HIGHLIGHT.test(b), user: USER.test(b), images: images(raw), section: sectionOf(lane || '', b).key });
  }
  return out;
}

export function group(items) {
  return SECTIONS.map((s) => ({ ...s, items: items.filter((x) => x.section === s.key) })).filter((s) => s.items.length);
}

export const money = (v, u) => (u === '원' ? `₩${Math.round(v).toLocaleString('ko-KR')}` : u === '$' ? `$${(+v).toFixed(2)}` : `${(+v).toLocaleString('ko-KR')}${u}`);
const signed = (d, u) => (d > 0 ? '+' : '-') + money(Math.abs(d), u).replace(/^[₩$]/, '');
export const bar = (pct, n = 10) => { const k = Math.max(0, Math.min(n, Math.round((pct / 100) * n))); return '▓'.repeat(k) + '░'.repeat(n - k) + ` ${Math.round(pct)}%`; };

function balanceRows(prev, onlyChanged) {
  const t = JSON.parse(fs.readFileSync(TARGETS, 'utf8'));
  return (t.balances || []).flatMap((b) => {
    const from = prev[b.name];
    const diff = from === undefined ? 0 : +(b.now - from).toFixed(b.unit === '$' ? 2 : 0);
    if (onlyChanged && !diff) return [];
    const pct = b.goal > 0 ? (b.now / b.goal) * 100 : null;
    const text = diff ? `${money(from, b.unit)} → ${money(b.now, b.unit)} (${signed(diff, b.unit)})` : money(b.now, b.unit);
    return [{ name: b.name, from, to: b.now, diff, text, pct, goal: b.goal_label, pending: !!b.pending }];
  });
}
const currentBalances = () => Object.fromEntries((JSON.parse(fs.readFileSync(TARGETS, 'utf8')).balances || []).map((b) => [b.name, b.now]));

const readState = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const writeState = (f, s) => fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
export const mmdd = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
export const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// 새 줄만 꺼낸다. 첫 실행은 오늘 날짜 줄만, 이전 줄은 건너뜀.
export function takeNew(state, now = new Date()) {
  const all = fs.readFileSync(TIMELINE, 'utf8').split(/\r?\n/);
  let from = state.line ?? null;
  if (from !== null && (from > all.length || (state.lastText && all[from - 1] !== state.lastText))) from = null;
  let items;
  if (from === null) items = parseLines(all).filter((x) => x.date === mmdd(now));
  else items = parseLines(all.slice(from), parseLines(all.slice(0, from)).at(-1)?.date);
  let last = all.length;
  while (last > 0 && !all[last - 1].trim()) last--;
  return { items, next: { line: last, lastText: all[last - 1] ?? '' } };
}

export function linesReport(items, prevBalances, now = new Date()) {
  return {
    kind: 'lines', title: `쌀먹 보고 ${hhmm(now)}`, sections: group(items),
    balances: prevBalances ? balanceRows(prevBalances, true) : [],
    todo: items.filter((x) => x.user).map((x) => x.short),
    images: items.flatMap((x) => x.images.map((p) => ({ path: p, caption: `[${x.lane || '기타'}] ${x.short}` }))),
  };
}

// 현황판 index.html 을 헤드리스(자체 프로필)로 찍는다. 실패하면 null.
export function screenshotDashboard(out) {
  const url = 'file:///' + path.join(HERE, 'index.html').replace(/\\/g, '/');
  const cli = (...a) => execSync(['chrome-devtools', ...a].join(' '), { stdio: 'pipe', timeout: 60000 });
  try {
    cli('start', '--isolated', '--headless');
    cli('navigate_page', '1', '--type', 'url', '--url', `"${url}"`);
    cli('take_screenshot', '1', '--fullPage', '--filePath', `"${out}"`);
    return fs.existsSync(out) ? out : null;
  } catch (e) { console.error("스크린샷 실패", String(e.stderr || e.message).slice(0, 300)); return null; } finally { try { cli('stop'); } catch {} }
}

export function dailySummary(now = new Date(), { screenshot = true } = {}) {
  const t = JSON.parse(fs.readFileSync(TARGETS, 'utf8'));
  const snaps = (() => { try { return JSON.parse(fs.readFileSync(SNAPS, 'utf8')); } catch { return {}; } })();
  const prevDay = Object.keys(snaps).filter((d) => d < ymd(now)).sort().at(-1);
  const today = parseLines(fs.readFileSync(TIMELINE, 'utf8').split(/\r?\n/)).filter((x) => x.date === mmdd(now));
  const entries = today.filter((x) => x.section === 'event').reduce((s, x) => s + (+(x.body.match(/응모\s*\+?(\d+)/) || [])[1] || 0), 0);
  const games = (t.games || []).filter((g) => g.tone !== 'stop').map((g) => clean(`${g.game}(${g.tablet}) ${g.now} → ${g.next}`));
  const todo = (t.todo || []).map((x) => clean(`${x.what}${x.due ? ` (~${x.due.slice(5).replace('-', '/')})` : ''}`));
  const shot = screenshot ? screenshotDashboard(path.join(HERE, '.aris-dashboard.png')) : null;
  return {
    kind: 'summary', title: `${mmdd(now)} 쌀먹 하루 요약`,
    balances: balanceRows(prevDay ? snaps[prevDay] : {}, false),
    stats: [`오늘 응모 약 ${entries}건`, `보고 ${today.length}줄`, ...group(today).map((s) => `${s.icon} ${s.name} ${s.items.length}`)],
    highlights: today.filter((x) => x.highlight).map((x) => `[${x.lane || '기타'}] ${x.short}`).slice(-8),
    games, todo, sections: [],
    images: shot ? [{ path: shot, caption: `${mmdd(now)} 현황판` }] : [],
  };
}

// 대상 독립 루프. send 가 throw 하면 상태를 안 올려 다음 회차에 다시 보낸다.
export async function run({ send, state: stateFile, loop = 0, summaryHour = 21, dryRun = false }) {
  const tick = async () => {
    const st = readState(stateFile);
    const now = new Date();
    const { items, next } = takeNew(st, now);
    const rep = linesReport(items, st.balances, now);
    if (items.length || rep.balances.length) await send(rep);
    Object.assign(st, next, { balances: currentBalances() });
    if (!dryRun) writeState(stateFile, st);
    if (now.getHours() >= summaryHour && st.summary !== ymd(now)) {
      await send(dailySummary(now, { screenshot: !dryRun }));
      st.summary = ymd(now);
      if (!dryRun) writeState(stateFile, st);
    }
    return items.length;
  };
  if (!loop) return tick();
  for (;;) {
    try { await tick(); } catch (e) { console.error(new Date().toISOString(), e.message); }
    await new Promise((r) => setTimeout(r, loop * 1000));
  }
}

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
  { key: 'tablet', icon: '🎮', name: '태블릿', lane: /태블릿|게임/, body: /태블릿|MC |머지|Merge Camp|고블린|헌터|솔리테어|SGH|Superheroes|토이|슬라임|Lv\s?\d|스테이지/ },
  { key: 'event', icon: '📝', name: '공모/이벤트', lane: /이벤트|event|공모|응모/i, body: /응모|공모|퀴즈/ },
  { key: 'sell', icon: '📦', name: '생산 판매처', lane: /platform|KDP|Apify|LINE|Merch|스톡|Adobe|생산|판매|출판|스티커/i },
  { key: 'etc', icon: '🔧', name: '기타', lane: /(?!)/ },
];
SECTIONS[0].body = /Freecash|TimeBucks|네이버페이|적립|출금|설문/;

export function sectionOf(lane, body) {
  return SECTIONS.find((s) => s.lane.test(lane))
    || SECTIONS.find((s) => s.body && s.body.test(body))
    || SECTIONS.at(-1);
}

// 게임 소식은 마일스톤만 보낸다(사용자 12/16): timeline 줄에 ★ 가 있거나 Freecash 보상이 들어온 줄.
const GAME = /머지 ?캠프|Merge Camp|\bMC\b|페코|황무지|Wasteland|Doomsday|둠스데이|SGH|솔리테어|Solitaire|Supermarket|디즈니|Disney|고블린|헌터|슈퍼히어로|Superheroes|토이 ?삼국|슬라임|후더덕/i;
const MILESTONE = /★|Freecash\s*(₩[\d,]+)?\s*\(?\+|₩[\d,]+[^·]{0,14}(받음|인정)|^[^·—→:]{0,30}(달성|도착)(?!\s*(예상|뒤|전|시))/;
const clauses = (x) => x.body.split(' · ');
export const isGame = (x) => { const c = clauses(x)[0]; return GAME.test(c) || (sectionOf(x.lane, c).key === 'tablet' && !/응모|공모/.test(c)); };
export const reportable = (x) => !isGame(x) || MILESTONE.test(x.body);
// 다른 소식 뒤에 게임 얘기가 붙은 줄은 앞부분만 남긴다.
function trimGame(x) {
  if (isGame(x)) return x;
  const c = clauses(x);
  const k = c.findIndex((y) => GAME.test(y) && !MILESTONE.test(y));
  if (k < 1) return x;
  const body = c.slice(0, k).join(' · ');
  return { ...x, body, short: short(body), section: sectionOf(x.lane, body).key };
}
export const forReport = (items) => items.filter(reportable).map(trimGame);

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

// ── 규칙 기반 요약기: 줄 하나 → { mark, title, line, key } ─────────────────────
const JARGON = [
  /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/g, /\b(ctx|task|msg|term)_\w+/g, /\br\d{2,}\b/g, /#\d{3,}/g,
  /[\w.-]*\/[\w./-]+/g, /[^\s(),·]+\.(py|mjs|js|ts|md|json|png|jpe?g|txt|sh|ps1|svp)\b/g, /«[^»]*»/g, /\b[A-Z]{2,}\d+[A-Z\d]*\b/g,
];
const ALIAS = [[/^(MC|Merge Camp|머지)/i, '머지 캠프'], [/^고블린/, '고블린 광부'], [/^SGH|^솔리테어/i, '솔리테어'], [/^네이버페이|^네이버 ?포인트/, '네이버 포인트'], [/^헌터W?/, '헌터W']];
const TITLE_MAP = [[/추가 발굴|게이트 답|새 후보/, '이벤트 응모'], [/체크인/, '매일 출석']];
const dejargon = (s) => JARGON.reduce((a, r) => a.replace(r, ''), s).replace(/\(\s*[,·]?\s*\)/g, '').replace(/\s+([,·)])/g, '$1').replace(/\s{2,}/g, ' ').trim();
export const commas = (s) => s.replace(/(?<![\d.,:])(\d{4,})(?![\d:])/g, (m, d, i, all) => (/^(19|20)\d\d$/.test(d) && !/[원T명P]/.test(all[i + d.length] || '') ? d : (+d).toLocaleString('ko-KR')));
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/[\s,·(→-]+$/, '') + '…' : s);

export function digest(x) {
  let b = dejargon(x.body);
  let title = '', rest = '', sep = ' — ';
  let m = b.match(/^([^:：]{1,14})[:：]\s*(.+)$/);
  if (m) [title, rest] = [m[1], m[2]];
  else if ((m = b.match(/^(.{2,20}?)\s*→\s*(.+)$/))) [title, rest, sep] = [m[1], m[2], ' → '];
  else {
    const i = [...b.matchAll(/[(,]| — |(?<!\d)·(?!\d)/g)].map((q) => q.index).find((k) => k >= 3 && k <= 24);
    if (i !== undefined) [title, rest] = [b.slice(0, i), b.slice(i).replace(/^[\s,·—]+/, '')];
    else if (b.length <= 26) title = b;
    else { const sp = b.lastIndexOf(' ', 22); [title, rest] = [b.slice(0, sp > 6 ? sp : 22), b.slice(sp > 6 ? sp + 1 : 22)]; }
  }
  for (const [re, t] of TITLE_MAP) if (re.test(title)) { rest = `${title.replace(re, '').trim()} ${rest}`.trim(); title = t; }
  title = title.replace(/[()「」]/g, '').trim();
  for (const [re, t] of ALIAS) if (re.test(title)) { title = title.replace(re, t); break; }
  rest = rest.replace(/^\(([^)]*)\)\s*,?\s*/, '$1 · ').replace(/\(\s*,\s*/g, '(').replace(/\s*·\s*$/, '').trim();
  const all = `${title} ${rest.slice(0, 50)}`;
  rest = rest.replace(/\s*\(?사용자 (몫|결정)\)?\s*[,·]?\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,·]+/, '').trim();
  const mark = x.user ? '⚠️'
    : /수정|고침|보강|재시작|재가동|복구|오류|버그|막힘|끊김|실패|오탭|원인|떠오름/.test(all) ? '🔧'
    : /달성|도달|수령|완료|성공|당첨|승인|공개|응모 ?\+?\d|고용|레벨업|\+₩|\+\d+원/.test(all) ? '✅'
    : /대기|심사|제출|신청|접수|확인 중|예정|In review|Waiting|요청/.test(all) ? '⏳' : '✅';
  const key = (title.match(/^[^\s\d(]+(?:\s(?:캠프|광부|포인트|스티커|on Demand|Stock))?/) || [title])[0].toLowerCase();
  const tech = !/[가-힣]/.test(all) && !/\d/.test(all);
  return { mark, title: cut(commas(title), 26), line: cut(commas(rest), 70), sep, key, skip: tech || !title };
}

const ord = (x) => `${x.date} ${x.time.replace(/x/g, '0').padStart(5, '0')}`;
// 카테고리마다: 같은 대상은 최신 하나로 합치고(외 N건), 최대 5묶음, 넘치면 more
export function digestSections(items, max = 5) {
  return group(items.filter((x) => !digest(x).skip)).map((s) => {
    const byKey = new Map();
    for (const x of [...s.items].sort((a, c) => ord(a).localeCompare(ord(c)))) {
      const d = { ...digest(x), time: x.time, user: x.user };
      const g = byKey.get(d.key);
      if (g) { byKey.delete(d.key); byKey.set(d.key, { ...d, merged: g.merged + 1 }); }
      else byKey.set(d.key, { ...d, merged: 0 });
    }
    const rows = [...byKey.values()];
    return { ...s, rows: rows.slice(-max), more: Math.max(0, rows.length - max) + rows.slice(0, -max).reduce((a, r) => a + r.merged, 0) };
  });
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
    kind: 'lines', title: `쌀먹 보고 ${hhmm(now)}`, sections: digestSections(items), count: items.length,
    balances: prevBalances ? balanceRows(prevBalances, true) : [],
    todo: [...new Map(items.filter((x) => x.user).map((x) => { const d = digest(x); return [d.key, `${d.title}${d.sep}${d.line.length > 50 ? d.line.slice(0, 49) + '…' : d.line}`]; })).values()],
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
  const today = forReport(parseLines(fs.readFileSync(TIMELINE, 'utf8').split(/\r?\n/)).filter((x) => x.date === mmdd(now)));
  const entries = today.filter((x) => x.section === 'event').reduce((s, x) => s + (+(x.body.match(/응모\s*\+?(\d+)/) || [])[1] || 0), 0);
  const games = today.filter(isGame).map((x) => x.short);
  const todo = (t.todo || []).map((x) => clean(`${x.what}${x.due ? ` (~${x.due.slice(5).replace('-', '/')})` : ''}`));
  const shot = screenshot ? screenshotDashboard(path.join(HERE, '.aris-dashboard.png')) : null;
  return {
    kind: 'summary', title: `${mmdd(now)} 쌀먹 하루 요약`,
    balances: balanceRows(prevDay ? snaps[prevDay] : {}, false),
    stats: [`오늘 응모 약 ${entries}건`, `보고 ${today.length}줄`, ...group(today).map((s) => `${s.icon} ${s.name} ${s.items.length}`)],
    highlights: today.filter((x) => x.highlight).map((x) => `[${x.lane || '기타'}] ${x.short}`).slice(-8),
    games, todo, sections: [], contest: contestResults(ymd(now), ymd(now)),
    images: shot ? [{ path: shot, caption: `${mmdd(now)} 현황판` }] : [],
  };
}

// 대상 독립 루프. send 가 throw 하면 상태를 안 올려 다음 회차에 다시 보낸다.
export async function run({ send, state: stateFile, loop = 0, summaryHour = 21, morningHour = 9, dryRun = false }) {
  const tick = async () => {
    const st = readState(stateFile);
    const now = new Date();
    const { items: fresh, next } = takeNew(st, now);
    const items = forReport(fresh);
    const rep = linesReport(items, st.balances, now);
    if (items.length || rep.balances.length) await send(rep);
    Object.assign(st, next, { balances: currentBalances() });
    if (!dryRun) writeState(stateFile, st);
    if (now.getHours() >= morningHour && st.morning !== ymd(now)) {
      const y = ymd(new Date(now.getTime() - 86400000));
      await send(morningReport(y, { screenshot: !dryRun, commit: !dryRun }));
      st.morning = ymd(now);
      if (!dryRun) writeState(stateFile, st);
    }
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

// ── 아침 리포트: 전날(00:00~24:00) 정리 ─────────────────────────────────────
const SSAL = path.resolve(HERE, '..');
const WORK = process.env.FREECASH_WORK || 'D:/Temp/freecash-work';
const USD = 1400;
const rd = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const toWon = (v, u) => (u === '$' ? v * USD : v);
const PAID = /결제 완료|구매 완료|purchased|청구됨/i;

function mdTable(text, heading) {
  const m = text.match(new RegExp(`^##\\s*${heading}.*?$([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm'));
  if (!m) return [];
  return m[1].split(/\r?\n/).filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
}

function decisionLines(md) {
  const out = [];
  for (const t of ['t1', 't2']) {
    let cur = null;
    for (const l of rd(path.join(WORK, t, 'decision.log')).split(/\r?\n/)) {
      const m = l.match(/(?:^|\[|\s)(\d{1,2})\/(\d{1,2})\s+\d{1,2}:\d\d/);
      if (m) cur = `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}`;
      if (cur === md && l.trim()) out.push({ tablet: t === 't1' ? '태블릿1' : '태블릿2', text: l });
    }
  }
  return out;
}

export function morningReport(day /* YYYY-MM-DD */, { screenshot = true, commit = false } = {}) {
  const d = new Date(`${day}T12:00:00`);
  const md = mmdd(d);
  const next = new Date(d.getTime() + 86400000);
  const t = JSON.parse(rd(TARGETS) || '{}');
  const snaps = JSON.parse(rd(SNAPS) || '{}');
  const prevKey = Object.keys(snaps).filter((k) => k < day).sort().at(-1);
  const before = prevKey ? snaps[prevKey] : {};
  const after = snaps[day] || Object.fromEntries((t.balances || []).map((b) => [b.name, b.now]));
  const items = forReport(parseLines(rd(TIMELINE).split(/\r?\n/)).filter((x) => x.date === md));
  const secs = Object.fromEntries(digestSections(items, 6).map((s) => [s.key, s]));
  const rowText = (r) => `${r.mark} ${r.title}${r.line ? r.sep + r.line : ''}${r.merged ? ` (외 ${r.merged}건)` : ''}`;

  // ② 적립
  const money = [];
  let total = 0;
  for (const b of t.balances || []) {
    const a = before[b.name], z = after[b.name] ?? b.now;
    const diff = a === undefined ? 0 : +(z - a).toFixed(b.unit === '$' ? 3 : 0);
    if (!b.pending) total += toWon(diff, b.unit);
    const pct = b.goal > 0 ? (z / b.goal) * 100 : null;
    const left = b.goal > 0 && z < b.goal ? ` · 첫 출금까지 ${money_(b.goal - z, b.unit)}` : '';
    money.push({ name: b.name, text: `${b.name} ${diff ? `${money_(a, b.unit)} → ${money_(z, b.unit)} (${diff > 0 ? '+' : '-'}${money_(Math.abs(diff), b.unit).replace(/^[₩$]/, '')})` : `${money_(z, b.unit)} (변화 없음)`}${left}${b.pending ? ' · 확정 전(합계 제외)' : ''}`, pct });
  }
  const ledger = rd(path.join(SSAL, 'LEDGER.md')).split(/\r?\n/).filter((l) => l.startsWith(`| ${day} `)).map((l) => l.split('|').map((c) => c.trim()));
  const byLane = {};
  for (const r of ledger) { const n = +String(r[4]).replace(/[^\d]/g, '') || 0; if (n && /적립|지급/.test(r[5])) byLane[r[2]] = (byLane[r[2]] || 0) + n; }
  const ledgerLine = Object.entries(byLane).map(([k, v]) => `${k} +${v.toLocaleString('ko-KR')}원`).join(' · ');

  // ③ 태블릿
  const dec = decisionLines(md);
  const paid = dec.filter((x) => PAID.test(x.text));
  const tablet = (secs.tablet?.rows || []).map(rowText);
  if (secs.tablet?.more) tablet.push(`… 외 ${secs.tablet.more}건`);
  if (!tablet.length) tablet.push('마일스톤 없음');
  if (paid.length) tablet.push(`⚠️ 결제 의심 기록 ${paid.length}건 — 확인 필요`);

  // ⑤ 공모/이벤트
  const entered = ledger.filter((r) => /event|공모|contest/i.test(r[2])).reduce((s, r) => s + (+(r[3].match(/응모\s*(\d+)건/) || [])[1] || 0), 0);
  const won = ledger.filter((r) => /당첨/.test(r[5]));
  const sub = rd(path.join(REPO, 'reports', '공모전', '제출완료목록.md'));
  const subDay = sub.split(/\r?\n/).filter((l) => /^\|\s*\d+\s*\|/.test(l) && l.replace(/\|\s*$/, '').split('|').at(-1).trim().startsWith(`${d.getMonth() + 1}/${d.getDate()}(`)).length;
  const events = [`📝 이벤트 응모 ${entered}건 · 공모전 제출 ${subDay}건 · 당첨 ${won.length}건`, ...(secs.event?.rows || []).slice(-3).map(rowText)];

  // ⑥ 오늘 할 일
  const nd = ymd(next);
  const dday = (x) => Math.round((new Date(`${x}T12:00:00`) - new Date(`${nd}T12:00:00`)) / 86400000);
  const todayTodo = [
    ...(t.deadlines || []).filter((x) => dday(x.date) >= 0 && dday(x.date) <= 7).map((x) => `${dday(x.date) ? `D-${dday(x.date)}` : 'D-DAY'} ${x.date.slice(5).replace('-', '/')} ${x.what}${x.kind === 'user' ? ' (사용자)' : ''}`),
  ];

  // ⑦ 사용자 결정 대기
  const gates = mdTable(rd(path.join(SSAL, 'STATUS.md')), '사용자 결정 대기')
    .filter((g) => /^G/.test(g[0]) && !/결정됨|해소|착수함|결정:/.test(g.slice(2, 4).join(' ')))
    .map((g) => dejargon(`${g[2]} — ${g[3]}`.replace(/\*\*|`/g, '')).replace(/\(\s*[^)]*커밋 안 됨\)/, '').replace(/—\s*에 /, '— 로컬 답안지 파일에 ').replace(/—\s*번호로/, '— 목록 번호로').replace(/\s{2,}/g, ' '));
  const user = [...gates, ...(t.todo || []).map((x) => `${x.what}${x.due ? ` (~${x.due.slice(5).replace('-', '/')})` : ''}`)];

  const achieved = items.filter((x) => x.highlight).length;
  const headline = `적립 ${total >= 0 ? '+' : '-'}₩${Math.round(Math.abs(total)).toLocaleString('ko-KR')}(달러 ₩${USD} 환산) · 응모 ${entered + subDay}건 · 주요 진행 ${achieved}건 · 결정 대기 ${gates.length}건`;
  const shot = screenshot ? screenshotDashboard(path.join(HERE, '.aris-dashboard.png')) : null;
  const sections = [
    { icon: '💰', name: '적립 변화', lines: [...money.map((m) => m.text), ...extraBalanceLines(), `합계 ${total >= 0 ? '+' : '-'}₩${Math.round(Math.abs(total)).toLocaleString('ko-KR')}${ledgerLine ? ` · 장부 ${ledgerLine}` : ''}`], bars: money },
    { icon: '🎮', name: '태블릿', lines: tablet },
    { icon: '📦', name: '생산 판매처', lines: (secs.sell?.rows || []).map(rowText).concat(secs.sell?.more ? [`… 외 ${secs.sell.more}건`] : []) },
    { icon: '📝', name: '공모/이벤트', lines: events },
    contestResults(day, nd, { commit }),
    { icon: '📅', name: `오늘(${mmdd(next)}) 할 일`, lines: todayTodo },
    { icon: '⚠️', name: '사용자 결정 대기', lines: user },
  ].filter(Boolean).map((s) => ({ ...s, lines: s.lines.map(clean) })).filter((s) => s.lines.length);
  return { kind: 'morning', day, title: `${md} 하루 정리 (아침 리포트)`, headline, sections, images: shot ? [{ path: shot, caption: `${md} 마감 기준 현황판` }] : [] };
}
const money_ = (v, u) => money(v, u);

// survey-watch.mjs 가 3시간마다 읽어 둔 ySense·엠브레인 실잔액
function extraBalanceLines() {
  return []; // 12/22 사용자: ySense·엠브레인·패널나우 전부 제외
  let e;
  try { e = JSON.parse(fs.readFileSync(path.join(HERE, '.extra-balances.json'), 'utf8')); } catch { return []; }
  const at = (iso) => { const d = new Date(iso); return `${mmdd(d)} ${hhmm(d)}`; };
  const out = [];
  if (e.ysense) out.push(`ySense 실잔액 확정 ${money(e.ysense.available ?? 0, '$')} · 대기 ${money(e.ysense.pending ?? 0, '$')} (확인 ${at(e.ysense.at)})`);
  if (e.embrain) out.push(e.embrain.login === false ? `엠브레인 적립금 — 웹 로그아웃 상태라 조회 못 함 (확인 ${at(e.embrain.at)})` : `엠브레인 적립금 잔액 ${money(e.embrain.balance ?? 0, '원')} · 누적 ${money(e.embrain.total ?? 0, '원')} (확인 ${at(e.embrain.at)})`);
  return out;
}

export function morningMarkdown(r) {
  const out = [`# ${r.title}`, '', `> ${r.headline}`, ''];
  for (const s of r.sections) {
    out.push(`## ${s.icon} ${s.name}`, '');
    s.lines.forEach((l, i) => {
      out.push(`- ${l}`);
      const b = s.bars?.[i];
      if (b && b.pct !== null) out.push(`  - \`${bar(b.pct)}\``);
    });
    out.push('');
  }
  return out.join('\n');
}

// ── 🏆 응모 결과: reports/공모전/results.json (contests 워커가 만든다). 없으면 null → 섹션 생략 ──
export const RESULTS = process.env.ARIS_RESULTS || path.join(REPO, 'reports', '공모전', 'results.json');
const RESULTS_PREV = path.join(HERE, '.aris-results-prev.json');
const pick = (o, ...ks) => { for (const k of ks) if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]; };
const normStatus = (s) => {
  s = String(s ?? '');
  if (/입상|당첨|수상|선정|won|win|prize|award/i.test(s)) return 'won';
  if (/탈락|낙선|미선정|lost|lose|fail|reject/i.test(s)) return 'lost';
  if (/미확인|확인 필요|unknown|unchecked|unclear/i.test(s)) return 'unknown';
  return 'waiting';
};
const normDate = (v, year) => {
  if (!v) return null;
  const s = String(v);
  let m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/(\d{1,2})\/(\d{1,2})/);
  return m ? `${year}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null;
};

// day: 결과 변화를 볼 날(YYYY-MM-DD), ref: D-day 기준일. commit 이면 상태 스냅샷을 갱신(중복 알림 방지).
export function contestResults(day, ref, { commit = false } = {}) {
  let j;
  try { j = JSON.parse(fs.readFileSync(RESULTS, 'utf8')); } catch { return null; }
  const year = +day.slice(0, 4);
  const list = (Array.isArray(j) ? j : pick(j, 'items', 'entries', 'results', 'list')) || [];
  const items = list.map((x, i) => ({
    key: String(pick(x, 'id', 'no', '번호') ?? pick(x, 'name', 'title', '이름', '공모명') ?? i),
    name: clean(String(pick(x, 'name', 'title', '이름', '공모명', 'contest') ?? '이름 없음')),
    status: normStatus(pick(x, 'status', 'state', 'result', '상태', '결과')),
    prize: pick(x, 'prize', 'reward', '경품', '상금', 'award'),
    announce: normDate(pick(x, 'announce', 'announce_date', 'announceDate', 'announced_on', 'result_due', '발표', '발표일'), year),
    decided: normDate(pick(x, 'result_date', 'resultDate', 'decided', 'decided_at', 'checked', 'checked_at', 'updated', 'updated_at', '결과일'), year),
  }));
  const s = pick(j, 'summary', '요약') || {};
  const cnt = (st) => items.filter((x) => x.status === st).length;
  const n = {
    total: items.length || +pick(s, 'total', '총', '총응모') || 0,
    waiting: items.length ? cnt('waiting') : +pick(s, 'waiting', 'pending', '대기') || 0,
    won: items.length ? cnt('won') : +pick(s, 'won', 'win', '입상') || 0,
    lost: items.length ? cnt('lost') : +pick(s, 'lost', '탈락') || 0,
    unknown: items.length ? cnt('unknown') : +pick(s, 'unknown', '미확인') || 0,
  };
  const prizeTotal = pick(s, 'prize_total', 'prizeTotal', '경품합계', '경품 합계');

  // 바뀐 결과: 결과일이 그날인 것 + 지난 스냅샷 대비 상태가 바뀐 것
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(RESULTS_PREV, 'utf8')); } catch {}
  const changed = new Map();
  for (const x of items) {
    if (x.status === 'waiting' || x.status === 'unknown') continue;
    const was = prev.statuses?.[x.key];
    if (x.decided === day || (prev.statuses && was !== undefined && was !== x.status)) changed.set(x.key, x);
  }
  if (commit && prev.date !== ref) {
    fs.writeFileSync(RESULTS_PREV, JSON.stringify({ date: ref, statuses: Object.fromEntries(items.map((x) => [x.key, x.status])) }, null, 1));
  }

  const decidedN = n.won + n.lost;
  const rate = decidedN ? (n.won / decidedN) * 100 : 0;
  const dd = (d) => Math.round((new Date(`${d}T12:00:00`) - new Date(`${ref}T12:00:00`)) / 86400000);
  const soon = items.filter((x) => x.status === 'waiting' && x.announce && dd(x.announce) >= 0 && dd(x.announce) <= 7)
    .sort((a, b) => a.announce.localeCompare(b.announce)).slice(0, 5)
    .map((x) => `${dd(x.announce) ? `D-${dd(x.announce)}` : 'D-DAY'} ${x.announce.slice(5).replace('-', '/')} ${x.name}`);
  const lines = [
    `총 ${n.total}건 · 대기 ${n.waiting} · 입상 ${n.won} · 탈락 ${n.lost} · 미확인 ${n.unknown}${prizeTotal ? ` · 경품 ${prizeTotal}` : ''}`,
    `${bar(rate)} 입상률 (결과 나온 ${decidedN}건 중 ${n.won})`,
    ...[...changed.values()].sort((a, b) => (a.status === 'won' ? 0 : 1) - (b.status === 'won' ? 0 : 1)).map((x) => (x.status === 'won' ? `🎉 입상: ${x.name}${x.prize ? ` — ${x.prize}` : ''}` : `✖ 탈락: ${x.name}`)),
    ...(changed.size ? [] : ['새로 나온 결과 없음']),
    ...(soon.length ? ['📅 발표 예정', ...soon] : []),
  ].map(clean);
  return { icon: '🏆', name: '응모 결과', lines, counts: n };
}

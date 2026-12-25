// 블로그 방문자·오늘 1위 글 수집 → blog-stats.json (현황판 blogs.html 이 읽음)
//   node ssalmeok/dashboard/blog-stats.mjs [--tg [--dry]]  --tg 는 텔레그램 저녁 요약까지(--dry 는 보내지 않고 출력)
// 티스토리·네이버 통계는 열린 ego lite space 의 로그인으로 읽는다. 뭉게는 기존 집계 모듈(GA4).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'blog-stats.json');
const TMP = 'D:/Temp/ssalmeok-blog-stats';
const EGO = 'D:/park/YD_Claude_RND/tools/ego-only/ego-quiet.mjs';
const MUNGGE = 'D:/Projects/Ben_Claude/ai-revenue-blog/api/_mungge.js';
const KEEP = 14;

const TISTORY = [
  { id: 'creator26748', name: 'PC 해결 노트' },
  { id: 'gigi-pick-note', name: '기기 고르는 노트' },
  { id: 'warning-light-note', name: '집과 차 경고등 사전' },
];
const NAVER = { id: 'ydin_', name: '네이버 블로그' };

const kst = (t = Date.now()) => new Date(new Date(t).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const today = kst();
const yesterday = kst(Date.now() - 86400e3);
const oneLine = (e) => String(e?.message || e).split('\n')[0].slice(0, 160);

// ego 안에서 실행되는 부분. 바깥 변수를 못 읽으므로 값은 문자열로 심는다.
function egoScript(outFile) {
  return `
const fs = await import('node:fs');
const NAME = 'blog stats';
const T = ${JSON.stringify(today)}, Y = ${JSON.stringify(yesterday)};
const out = {};
const found = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !found ? await createTaskSpace(NAME)
  : found.ownership === 'user' ? await claimTaskSpace(NAME)
  : found.ownership === 'agentDelegatedToUser' ? await takeOverTaskSpace(NAME) : await useTaskSpace(NAME);
const page = task.page('p1');
const json = async (u) => {
  const r = await page.fetch(u, { timeout: 15000 });
  try { return typeof r.body === 'string' ? JSON.parse(r.body) : r.body; }
  catch { throw new Error('로그인 풀림 또는 응답 형식 바뀜 (HTTP ' + r.status + ')'); }
};
for (const id of ${JSON.stringify(TISTORY.map((b) => b.id))}) {
  try {
    await page.goto('https://' + id + '.tistory.com/manage/statistics/blog');
    const api = '/manage/v2/statistics/blog/';
    const count = (await json(api + 'count')).data.result;
    const trend = (await json(api + 'trend?granularity=day&metric=uv&startDate=' + T)).data;
    let topDay = T;
    let top = (await json(api + 'topEntry?metric=pv&granularity=day&startDate=' + T)).data.result;
    if (!top.length) { topDay = Y; top = (await json(api + 'topEntry?metric=pv&granularity=day&startDate=' + Y)).data.result; }
    out[id] = { count, trend, topDay, top: top.slice(0, 3).map((e) => ({ title: e.title, url: e.permalink, views: e.count })) };
  } catch (e) { out[id] = { error: String(e.message || e).split('\\n')[0].slice(0, 160) }; }
}
try {
  await page.goto('https://blog.stat.naver.com/blog/daily/daily/cv?blogId=${NAVER.id}&isIE8=false');
  const api = '/api/blog/';
  const q = (d) => '?timeDimension=DATE&exclude=&startDate=' + d;
  const uv = (await json(api + 'visit/uv' + q(T))).result.statDataList[0].data.rows;
  let topDay = T, top = [];
  for (const d of [T, Y]) {
    const list = (await json(api + 'daily/cv' + q(d))).result.statDataList;
    const rows = list.find((s) => s.dataId === 'rankCv')?.data?.rows;
    top = (rows?.title || []).map((title, i) => ({ title, url: rows.uri[i], views: Number(rows.cv[i]), date: rows.date[i] }))
      .filter((x) => x.date === d).slice(0, 3).map(({ date, ...x }) => ({ ...x, url: x.url.replace(/^http:/, 'https:') }));
    topDay = d;
    if (top.length) break;
  }
  out.naver = { uv, topDay, top };
} catch (e) { out.naver = { error: String(e.message || e).split('\\n')[0].slice(0, 160) }; }
try {
  // 뭉게 GA4 는 서버 크론이 하루 1회라, 대시보드 «지금 동기화»와 같은 호출로 먼저 당긴다(열쇠는 브라우저 밖으로 안 나옴)
  await page.goto('https://ai-revenue-blog.vercel.app/dashboard');
  out.ga4Sync = await page.evaluate(async () => {
    const key = localStorage.getItem('dash-admin-key');
    if (!key) return 'no-login';
    const r = await fetch('/api/gsc-sync?ga4=sync&days=2', { headers: { 'x-admin-key': key }, signal: AbortSignal.timeout(60000) });
    return r.ok ? 'ok' : 'HTTP ' + r.status;
  });
} catch (e) { out.ga4Sync = String(e.message || e).split('\\n')[0].slice(0, 160); }
fs.writeFileSync(${JSON.stringify(outFile)}, JSON.stringify(out));
await task.finish({ keep: [] });
`;
}

function runEgo() {
  fs.mkdirSync(TMP, { recursive: true });
  const outFile = `${TMP}/ego-${process.pid}.json`;
  const r = spawnSync(process.execPath, [EGO, 'nodejs'], { input: egoScript(outFile), encoding: 'utf8', timeout: 180000, windowsHide: true });
  try {
    const data = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    fs.rmSync(outFile, { force: true });
    return data;
  } catch {
    const why = (r.stderr || r.stdout || String(r.error || '')).split('\n').find((l) => /error/i.test(l)) || 'ego lite 실행 실패';
    throw new Error(why.trim().slice(0, 160));
  }
}

function tistory(b, d) {
  if (!d || d.error) throw new Error(d?.error || '응답 없음');
  const history = {};
  for (const r of d.trend) history[kst(r.timestamp)] = r.count;
  history[today] = d.count.uv.today;
  history[yesterday] = d.count.uv.yesterday;
  return {
    today: d.count.uv.today, yesterday: d.count.uv.yesterday, total: d.count.uv.total,
    views: d.count.pv.today, history, topDay: d.topDay === today ? 'today' : 'yesterday', top: d.top,
  };
}

async function naver(d) {
  // 오늘 방문자는 로그인 없이 열리는 공개 카운터(최근 5일)
  const xml = await (await fetch(`https://blog.naver.com/NVisitorgp4Ajax.nhn?blogId=${NAVER.id}`, { signal: AbortSignal.timeout(10000) })).text();
  const history = {};
  if (d && !d.error) d.uv.date.forEach((day, i) => { history[day] = Number(d.uv.total[i]); });
  for (const [, y, m, dd, n] of xml.matchAll(/id="(\d{4})(\d\d)(\d\d)" cnt="(\d+)"/g)) history[`${y}-${m}-${dd}`] = Number(n);
  if (history[today] == null) throw new Error('방문자 카운터 응답 없음');
  return {
    today: history[today], yesterday: history[yesterday] ?? null, history,
    topDay: d?.topDay === yesterday ? 'yesterday' : 'today', top: d?.top || [],
    error: !d || d.error ? `1위 글 못 읽음: ${d?.error || '응답 없음'}` : undefined,
  };
}

async function mungge() {
  const { loadMungge } = await import(pathToFileURL(MUNGGE).href);
  // Supabase 는 한 번에 1,000행까지만 준다 → 긴 기간은 합계(total)만, 글별(page_all)은 이틀만 따로 읽는다
  const long = await loadMungge(kst(Date.now() - (KEEP - 1) * 86400e3), today, { dims: ['total'] });
  const m = await loadMungge(yesterday, today, { dims: ['total', 'page_all'] });
  const history = {};
  for (let i = KEEP - 1; i >= 0; i--) {
    const d = kst(Date.now() - i * 86400e3);
    if (long.hasGa4(d)) history[d] = long.stats(d).users;
  }
  if (!Object.keys(history).length) throw new Error('GA4 집계 없음');
  const posts = (d) => m.topPages(d, 20).filter((p) => p.path !== '/' && !/^Oops/.test(p.title)).slice(0, 3)
    .map((p) => ({ title: p.title, url: `https://mungge.com${p.path}`, views: p.views }));
  let topDay = 'today';
  let top = m.hasGa4(today) ? posts(today) : [];
  if (!top.length) { topDay = 'yesterday'; top = posts(yesterday); }
  return {
    today: history[today] ?? null, yesterday: history[yesterday] ?? null, history, topDay, top,
    partial: true,
    note: history[today] == null ? '오늘 GA4 집계 전' : `GA4 오늘 값은 ${m.syncedLabel()} 동기화 기준`,
  };
}

async function main() {
  let prev = {};
  try { prev = Object.fromEntries(JSON.parse(fs.readFileSync(OUT, 'utf8')).blogs.map((b) => [b.id, b])); } catch {}
  let ego = {};
  let egoError = '';
  try { ego = runEgo(); } catch (e) { egoError = oneLine(e); }
  const fromEgo = (key) => ego[key] || { error: egoError || '응답 없음' };

  const jobs = [
    ...TISTORY.map((b) => ({ id: b.id, name: b.name, url: `https://${b.id}.tistory.com`, kind: '티스토리', run: () => tistory(b, fromEgo(b.id)) })),
    { id: 'naver', name: NAVER.name, url: `https://blog.naver.com/${NAVER.id}`, kind: '네이버', run: () => naver(fromEgo('naver')) },
    { id: 'mungge', name: '뭉게', url: 'https://mungge.com', kind: '워드프레스', run: mungge },
  ];
  const blogs = [];
  for (const { run, ...meta } of jobs) {
    const old = prev[meta.id] || {};
    let got;
    try { got = await run(); got.at = new Date().toISOString(); }
    catch (e) {
      // 실패하면 지난 값을 남기되 «오늘» 숫자는 오늘 수집분일 때만 인정한다
      const same = old.at && kst(old.at) === today;
      got = { ...old, today: same ? old.today : null, yesterday: same ? old.yesterday : (old.history?.[yesterday] ?? null), top: same ? old.top : [], error: oneLine(e) };
    }
    const history = Object.fromEntries(Object.entries({ ...old.history, ...got.history })
      .filter(([d]) => d > kst(Date.now() - KEEP * 86400e3)).sort());
    blogs.push({ ...meta, ...got, history });
  }
  const tmp = OUT + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ updated: new Date().toISOString(), date: today, blogs }, null, 1));
  fs.renameSync(tmp, OUT);
  for (const b of blogs) console.log(`${b.name}: 오늘 ${b.today ?? '-'} / 어제 ${b.yesterday ?? '-'} · ${b.top?.[0] ? `${b.topDay === 'today' ? '' : '(어제) '}${b.top[0].title} ${b.top[0].views}회` : '1위 글 없음'}${b.error ? ` · 오류: ${b.error}` : ''}`);
  if (process.argv.includes('--tg')) telegram(blogs);
}

function telegram(blogs) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sum = (k) => blogs.reduce((a, b) => a + (b[k] ?? 0), 0);
  const tops = blogs.filter((b) => b.top?.[0]).map((b) => ({ b, ...b.top[0] }));
  const best = (tops.filter((x) => x.b.topDay === 'today').sort((a, b) => b.views - a.views)[0]) || tops.sort((a, b) => b.views - a.views)[0];
  const lines = [
    `<b>블로그 ${today.slice(5).replace('-', '/')}</b> 방문자 합계 <b>${sum('today')}</b> (어제 ${sum('yesterday')})`,
    blogs.map((b) => `${esc(b.name)} ${b.today ?? '-'}${b.error ? '(오류)' : ''}`).join(' · '),
    best ? `1위 글${best.b.topDay === 'today' ? '' : '(어제)'}: <a href="${esc(best.url)}">${esc(best.title)}</a> ${best.views}회 · ${esc(best.b.name)}` : '1위 글 없음',
  ];
  const mg = blogs.find((b) => b.id === 'mungge');
  if (mg?.note) lines.push(`※ 뭉게 ${mg.note}`);
  fs.mkdirSync(TMP, { recursive: true });
  const file = `${TMP}/tg.html`;
  fs.writeFileSync(file, lines.join('\n'));
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tg-note.mjs'), ...(process.argv.includes('--dry') ? ['--dry'] : []), file], { encoding: 'utf8', windowsHide: true });
  console.log((r.stdout || r.stderr || '').trim());
}

await main();

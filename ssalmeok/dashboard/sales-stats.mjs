// 판매처별 상품·심사·수익 수집 → sales-stats.json (현황판 sales.html 이 읽음)
//   node ssalmeok/dashboard/sales-stats.mjs [--auto | --tg [--dry]]
//   --auto 는 작업 스케줄러용(21시 실행에서 오늘 판매가 있으면 텔레그램 한 줄)
// 판매자 화면은 열린 ego lite space 의 로그인으로 읽기만 한다. 로그인이 풀리면 «로그인 필요».
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'sales-stats.json');
const TMP = 'D:/Temp/ssalmeok-sales-stats';
const EGO = 'D:/park/YD_Claude_RND/tools/ego-only/ego-quiet.mjs';
const KEEP = 14;
const APIFY_ACTORS = ['korea-apartment-prices', 'korea-business-status', 'korea-medical-tourism', 'korea-public-holidays',
  'korea-tourism-api', 'korea-tourism-visitor-stats', 'korea-weather-forecast', 'korea-wellness-tourism'];

const kst = (t = Date.now()) => new Date(new Date(t).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const today = kst();
const oneLine = (e) => String(e?.message || e).split('\n')[0].slice(0, 160);

// ego 안에서 실행되는 부분 (바깥 변수를 못 읽는다)
const egoScript = (outFile) => `
const fs = await import('node:fs');
const T = ${JSON.stringify(today)}, ACTORS = ${JSON.stringify(APIFY_ACTORS)};
const NAME = 'sales stats';
const found = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !found ? await createTaskSpace(NAME)
  : found.ownership === 'user' ? await claimTaskSpace(NAME)
  : found.ownership === 'agentDelegatedToUser' ? await takeOverTaskSpace(NAME) : await useTaskSpace(NAME);
const page = task.page('p1');
const out = {};
const LOGIN = 'LOGIN';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 읽을 글자(ready)가 뜰 때까지 기다린 뒤 주소와 본문을 돌려준다. 로그인 화면으로 가면 LOGIN.
const open = async (url, ready) => {
  await page.goto(url, { timeout: 30000 });
  let r;
  for (let i = 0; i < 20; i++) {
    await sleep(1000);
    r = await page.evaluate(() => ({ url: location.href, text: document.body ? document.body.innerText : '' }));
    if (/access\\.line\\.me|\\/ap\\/signin|\\/sign-?in\\b|\\/log-?in\\b|auth\\.services\\.adobe|nid\\.naver|accounts\\.google/i.test(r.url)) throw new Error(LOGIN);
    if (ready.test(r.text) || ready.test(r.url)) return r;
  }
  throw new Error('화면 형식이 바뀜: ' + r.url.slice(0, 80));
};
const json = async (u) => {
  const r = await page.fetch(u, { timeout: 15000 });
  if (r.status === 401 || r.status === 403) throw new Error(LOGIN);
  try { return typeof r.body === 'string' ? JSON.parse(r.body) : r.body; }
  catch { throw new Error('응답 형식 바뀜 (HTTP ' + r.status + ')'); }
};
const num = (text, re) => { const m = text.match(re); if (!m) throw new Error('숫자를 못 찾음: ' + re.source.slice(0, 30)); return Number(m[1].replace(/,/g, '')); };
const read = async (id, fn) => {
  try { out[id] = await fn(); }
  catch (e) { const m = String(e.message || e).split('\\n')[0].slice(0, 160); out[id] = m === LOGIN ? { login: true } : { error: m }; }
};

await read('kdp', async () => {
  await open('https://kdpreports.amazon.com/dashboard', /This month/);
  const d = '?date=' + T + 'T00%3A00%3A00Z';
  const over = async (v) => (await json('/reports/dashboard/overview' + d + '&viewOption=' + v)).overviewWidget;
  const count = (w) => w.digitalOrders + w.printOrders + (w.vvabOrders || 0);
  const day = await over('TODAY'), month = await over('THIS_MONTH');
  const top = (await json('/reports/dashboard/topEarningTitles' + d + '&viewOption=THIS_MONTH')).topTitlesWidget.topTitles;
  const hist = (await json('/reports/dashboard/histogramOverview/ORDERS' + d)).histogram.data.filter((x) => x.values.Orders > 0);
  const shelf = (await open('https://kdp.amazon.com/en_US/bookshelf', /Submitted on/)).text;
  const st = [...shelf.matchAll(/\\n\\s*(Live|In review|Publishing|Draft|Blocked)[^\\n]*\\n\\s*(?:Submitted|Updated|Saved|Last)/g)].map((m) => m[1]);
  const c = (...k) => st.filter((s) => k.includes(s)).length;
  // 화면에서 통화를 고르기 전에는 인세가 0 으로만 온다 → 주문이 있는데 0 이면 «미확정»
  const rev = (w) => (count(w) && !w.totalRoyalties ? null : w.totalRoyalties);
  const last = hist.length ? { date: hist[hist.length - 1].bin.slice(0, 10), title: top[0] ? top[0].title.split(':')[0] : '책' } : null;
  return { products: st.length, approved: c('Live'), review: c('In review', 'Publishing'), rejected: c('Blocked'),
    todayCount: count(day), todayRev: rev(day), monthCount: count(month), monthRev: rev(month),
    currency: month.currency === 'N/A' ? 'USD' : month.currency, balance: null, last };
});

await read('line', async () => {
  const r = await open('https://creator.line.me/my/', /Manage Items|Sticker|스티커|スタンプ/);
  const m = r.url.match(/creator\\.line\\.me(\\/my\\/[^/?]+)/);
  if (!m) throw new Error('화면 형식이 바뀜: ' + r.url.slice(0, 80));
  const base = m[1];
  // LINE 내부 JSON 은 앞에 )]}', 가 붙어 온다
  const api = async (u) => {
    const res = await page.fetch(base + u, { timeout: 15000 });
    if (res.status === 401 || res.status === 403) throw new Error(LOGIN);
    try { return typeof res.body === 'string' ? JSON.parse(res.body.replace(/^\\)\\]\\}',?\\s*/, '')) : res.body; }
    catch { throw new Error('응답 형식 바뀜 (HTTP ' + res.status + ')'); }
  };
  const items = [];
  for (let n = 1, max = 1; n <= max; n++) {
    const l = await api('/api/v2/sticker?page=' + n);
    items.push(...l.items); max = l.pager.maxPage;
  }
  const by = (re) => items.filter((i) => re.test(i.confirmationStatus)).length;
  const updating = items.filter((i) => /review/.test(i.updateRequestStatus || '')).length;
  const q = '?granularity=daily&month=' + Number(T.slice(5, 7)) + '&year=' + T.slice(0, 4);
  const vol = await api('/api/stats/timeseries/volume' + q);
  const days = vol.timestamps.map((t, i) => ({ date: t.from, n: vol.series.reduce((a, x) => a + (x.data[i] || 0), 0) }));
  const count = days.reduce((a, d) => a + d.n, 0);
  const sold = days.filter((d) => d.n > 0).pop();
  const month = await api('/api/stats/current_month');
  let total = 0;
  for (let n = 1, more = true; more && n <= 20; n++) {
    const list = (await api('/api/stats/sticker?page=' + n + '&sortBy=release_date.desc')).products;
    total += list.reduce((a, x) => a + (x.sales || 0), 0);
    more = list.length >= 20;
  }
  const pay = (await open('https://creator.line.me' + base + '/payment_request/', /No Data|Payment history|Balance/i)).text;
  return { products: items.length, approved: by(/ready_for_sale|on_sale|approved|sales_stopped/), review: by(/review/), rejected: by(/reject/),
    monthCount: count, monthRev: month.sales, totalCount: count, totalRev: total, currency: 'JPY',
    balance: /No Data/.test(pay) ? 0 : null, last: sold ? { date: sold.date, title: sold.n + '개' } : undefined,
    note: (updating ? updating + '개는 판매 중 수정 심사 중 · ' : '') + '판매 통계 ' + month.updateDatetime.slice(5, 10).replace('-', '/') + ' 0시 기준' };
});

await read('ogq', async () => {
  const t = (await open('https://creators.ogq.me/dashboard', /정산 가능 수익금\\s*[\\d,]+/)).text;
  const review = num(t, /심사중 콘텐츠\\s*([\\d,]+)/), live = num(t, /판매중 콘텐츠\\s*([\\d,]+)/);
  return { products: review + live, approved: live, review, rejected: null,
    totalCount: num(t, /판매 수\\s*([\\d,]+)/), totalRev: num(t, /전체 수익금\\s*([\\d,]+)/),
    currency: 'KRW', balance: num(t, /정산 가능 수익금\\s*([\\d,]+)/) };
});

await read('miricanvas', async () => {
  const t = (await open('https://designhub.miricanvas.com/ko/element/manage', /총 [\\d,]+개의 콘텐츠/)).text;
  const todo = num(t, /제출 예정\\s*([\\d,]+)/), wait = num(t, /심사 대기\\s*([\\d,]+)/), fix = num(t, /수정 요청\\s*([\\d,]+)/);
  const rejected = num(t, /거부됨\\s*([\\d,]+)/), approved = num(t, /총 ([\\d,]+)개의 콘텐츠/);
  const s = (await open('https://designhub.miricanvas.com/ko/achievement/summary', /총 [\\d,]+건/)).text;
  const used = num(s, /총 ([\\d,]+)건/);
  return { products: approved + wait + fix + rejected + todo, approved, review: wait, rejected, todo, fix,
    monthCount: used, monthRev: used ? null : 0, todayRev: used ? null : 0, currency: 'KRW', balance: used ? null : 0 };
});

await read('adobe', async () => {
  const p = (await open('https://contributor.stock.adobe.com/en/portfolio', /All\\s*\\(\\d+\\)/)).text;
  const year = (await json('/en/user/statistics/overview?time_range=year')).sales;
  const month = (await json('/en/user/statistics/overview?time_range=month')).sales;
  const tab = async (name) => {
    const t = (await open('https://contributor.stock.adobe.com/en/uploads/' + name, /File types: All \\(\\d+\\)/)).text;
    return num(t, /File types: All \\((\\d+)\\)/);
  };
  const review = await tab('review'), rejected = await tab('rejected');
  const approved = num(p, /All\\s*\\((\\d+)\\)/);
  return { products: approved + review, approved, review, rejected,
    monthCount: month.downloads.month.number, monthRev: Number(month.earnings.month.amount || 0),
    totalCount: year.downloads.year.number, totalRev: Number(year.earnings.year.amount || 0),
    currency: 'USD', balance: num(p, /AVAILABLE EARNINGS\\s*\\$([\\d.,]+)/) };
});

await read('magnific', async () => {
  const r = await open('https://contributor.magnific.com/', /application|Upload|Dashboard/i);
  const wait = /under review/i.test(r.text);
  return { products: 0, approved: null, review: null, rejected: null, note: wait ? '기여자 신청 심사 중' : '신청 상태가 바뀜 — 화면 확인' };
});

await read('apify', async () => {
  const m = (await open('https://console.apify.com/actors/insights/monetization', /Monetization statistics|monetization data/i)).text;
  let pub = 0, users = 0, runs = 0;
  for (const slug of ACTORS) {
    const a = (await (await fetch('https://api.apify.com/v2/acts/kapilab~' + slug, { signal: AbortSignal.timeout(15000) })).json()).data;
    if (!a || !a.isPublic) continue;
    pub++; users += a.stats.totalUsers30Days || 0; runs += a.stats.totalRuns || 0;
  }
  const none = /no monetization data/i.test(m);
  return { products: ACTORS.length, approved: pub, review: null, rejected: null, hidden: ACTORS.length - pub,
    todayRev: none ? 0 : null, monthRev: none ? 0 : null, currency: 'USD', balance: none ? 0 : null,
    note: '공개 ' + pub + '개 · 30일 사용자 ' + users + '명 · 누적 실행 ' + runs + '회' };
});

await read('postype', async () => {
  const r = await open('https://www.postype.com/', /내 채널|로그인/);
  if (/(^|\\n)\\s*로그인\\s*(\\n|$)/.test(r.text)) throw new Error(LOGIN);
  const none = /채널 만들기/.test(r.text);
  return { products: none ? 0 : null, approved: null, review: null, rejected: null, note: none ? '채널 없음 (원고 4화는 준비됨)' : '채널 있음' };
});

await read('vecteezy', async () => {
  const t = (await open('https://contributors.vecteezy.com/portfolio/upload', /Pending Review/)).text;
  const n = (label) => { const m = t.match(new RegExp(label + '\\\\s*\\\\((\\\\d+)\\\\)')); return m ? Number(m[1]) : 0; };
  const todo = n('Add Data'), review = n('Pending Review'), rejected = n('Not Approved');
  const approved = n('(?<!Not )Approved');
  return { products: todo + review + approved + rejected, approved, review, rejected, todo };
});

await read('merch', async () => {
  const r = await open('https://merch.amazon.com/dashboard', /While you are waiting|request\\/submitted|Dashboard|Manage/i);
  const wait = /request\\/submitted/.test(r.url);
  return { products: 0, approved: null, review: null, rejected: null, note: wait ? '가입 신청 심사 중' : '승인된 듯 — 화면 확인' };
});

fs.writeFileSync(${JSON.stringify(outFile)}, JSON.stringify(out));
await task.finish({ keep: [] });
`;

// 판매처 고정 정보. min 은 그 통화의 최소 출금액(null = 모름/없음)
const SITES = [
  { id: 'kdp', name: 'KDP 책', url: 'https://kdpreports.amazon.com/dashboard', min: null, minText: '최소 금액 없음(계좌 이체) · 판매한 달 말일 약 60일 뒤 지급',
    next: () => '12/28 판단: 점잇기·봄 워드서치 낼지' },
  { id: 'line', name: 'LINE 스티커', url: 'https://creator.line.me/my/', min: 1000, currency: 'JPY', minText: '¥1,000 부터',
    next: (p) => (p.status === 'login' ? 'ego lite 에서 LINE Creators 로그인' : '새 세트 판매 지켜보기 · 태그 심사 결과 확인') },
  { id: 'ogq', name: 'OGQ 마켓', url: 'https://creators.ogq.me/dashboard', min: 30000, currency: 'KRW', minText: '30,000원부터',
    next: (p) => (p.review ? `심사 ${p.review}건 결과 대기(영업일 최대 15일)` : '심사 끝 — 결과 확인') },
  { id: 'miricanvas', name: '미리캔버스 디자인허브', url: 'https://designhub.miricanvas.com/ko/element/manage', min: null, minText: '최소 US$100 (조사 값, 원화 지급)',
    next: (p) => (p.todo ? `남은 업로드 ${p.todo}장 제출 · 하루 8개까지` : p.fix ? `수정 요청 ${p.fix}건 처리` : `심사 ${p.review ?? '-'}건 대기`) },
  { id: 'adobe', name: 'Adobe Stock', url: 'https://contributor.stock.adobe.com/en/portfolio', min: 25, currency: 'USD', minText: '$25 부터',
    next: (p) => `심사 ${p.review ?? '-'}건 대기 · 통과율 낮아 2차 업로드 보류` },
  { id: 'apify', name: 'Apify 액터', url: 'https://console.apify.com/actors/insights/monetization', min: 20, currency: 'USD', minText: '$20 부터(PayPal)',
    next: () => '결제 정보·가격 설정 전이라 수익 없음' },
  { id: 'magnific', name: 'Magnific(Freepik)', url: 'https://contributor.magnific.com/', min: null, minText: '승인 전', next: () => '신청 결과 메일 대기' },
  { id: 'vecteezy', name: 'Vecteezy', url: 'https://contributors.vecteezy.com/portfolio/upload', min: null, minText: '승인 전',
    next: () => 'AI 그림 정책 때문에 제출 보류(12/19)' },
  { id: 'merch', name: 'Merch 티셔츠', url: 'https://merch.amazon.com/dashboard', min: null, minText: '승인 전', next: () => '승인되면 티셔츠 10장 등록' },
  { id: 'postype', name: '포스타입', url: 'https://www.postype.com/', min: null, minText: '판매 시작 전', next: () => '문의문 보내고 채널 만들기(사용자)' },
];

async function rates() {
  try {
    const r = await (await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(10000) })).json();
    return { USD: r.rates.KRW, JPY: r.rates.KRW / r.rates.JPY, KRW: 1 };
  } catch { return null; }
}

function runEgo() {
  fs.mkdirSync(TMP, { recursive: true });
  const outFile = `${TMP}/ego-${process.pid}.json`;
  const r = spawnSync(process.execPath, [EGO, 'nodejs'], { input: egoScript(outFile), encoding: 'utf8', timeout: 480000, windowsHide: true });
  try {
    const data = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    fs.rmSync(outFile, { force: true });
    return data;
  } catch {
    const why = (r.stderr || r.stdout || String(r.error || '')).split('\n').find((l) => /error/i.test(l)) || 'ego lite 실행 실패';
    throw new Error(why.trim().slice(0, 160));
  }
}

async function main() {
  let old = {};
  try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch {}
  const prev = Object.fromEntries((old.platforms || []).map((p) => [p.id, p]));
  const rate = (await rates()) || old.rate || { USD: 1450, JPY: 9.3, KRW: 1 };
  let ego = {}, egoError = '';
  try { ego = runEgo(); } catch (e) { egoError = oneLine(e); }

  const platforms = SITES.map(({ next, ...site }) => {
    const was = prev[site.id] || {};
    const got = ego[site.id] || { error: egoError || '응답 없음' };
    const ok = !got.login && !got.error;
    // 실패하면 지난 값을 남기되 «오늘» 숫자는 버린다
    const data = ok ? { ...got, at: new Date().toISOString() } : { ...was, todayCount: null, todayRev: null, todayKrw: null };
    const p = { ...data, ...site, currency: data.currency || site.currency || 'KRW', status: ok ? 'ok' : got.login ? 'login' : 'error', error: got.error };
    const history = { ...was.history };
    if (ok) {
      // 누적 값만 주는 곳은 어제까지의 마지막 누적과의 차이가 오늘 판매
      const base = Object.entries(history).filter(([d]) => d < today).sort().pop()?.[1];
      if (p.todayCount === undefined && p.totalCount != null) p.todayCount = base?.totalCount != null ? p.totalCount - base.totalCount + (p.totalCount < base.totalCount ? base.totalCount : 0) : p.totalCount ? null : 0; // 달이 바뀌면 누적이 0 부터
      if (p.todayRev === undefined && p.totalRev != null) p.todayRev = base?.totalRev != null ? p.totalRev - base.totalRev : p.totalRev ? null : 0;
      if (p.monthRev === undefined && p.totalRev === 0) { p.monthRev = 0; p.monthCount = p.totalCount; }
    }
    const krw = (v) => (v == null ? null : Math.round(v * rate[p.currency]));
    p.todayKrw = krw(p.todayRev);
    p.monthKrw = krw(p.monthRev);
    p.balanceKrw = krw(p.balance);
    if (!p.last && was.last) p.last = was.last;
    if (ok && p.todayCount > 0 && !p.last) p.last = { date: today, title: `${p.todayCount}건` };
    if (ok) history[today] = { count: p.todayCount ?? null, krw: p.todayKrw, totalCount: p.totalCount ?? null, totalRev: p.totalRev ?? null };
    p.history = Object.fromEntries(Object.entries(history).filter(([d]) => d > kst(Date.now() - KEEP * 86400e3)).sort());
    p.next = next(p);
    return p;
  });

  const tmp = OUT + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ updated: new Date().toISOString(), date: today, rate, platforms }, null, 1));
  fs.renameSync(tmp, OUT);
  for (const p of platforms) console.log(`${p.name}: ${p.status === 'ok' ? '' : p.status === 'login' ? '로그인 필요 ' : `오류(${p.error}) `}상품 ${p.products ?? '-'} (승인 ${p.approved ?? '-'}/심사 ${p.review ?? '-'}/거절 ${p.rejected ?? '-'}) · 이달 ${p.monthCount ?? '-'}건 ${p.monthRev ?? '-'} ${p.currency}`);

  const hour = new Date(Date.now() + 9 * 3600e3).getUTCHours();
  if (process.argv.includes('--tg') || (process.argv.includes('--auto') && hour === 21)) telegram(platforms);
}

function telegram(platforms) {
  const sold = platforms.filter((p) => p.todayCount > 0 || p.todayKrw > 0);
  if (!sold.length) return console.log('오늘 판매 없음 — 텔레그램 안 보냄');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const line = `<b>판매 ${today.slice(5).replace('-', '/')}</b> ` + sold.map((p) => `${esc(p.name)} ${p.todayCount ?? '-'}건 ${p.todayKrw == null ? '금액 미확정' : p.todayKrw.toLocaleString('ko-KR') + '원'}`).join(' · ');
  fs.mkdirSync(TMP, { recursive: true });
  const file = `${TMP}/tg.html`;
  fs.writeFileSync(file, line);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tg-note.mjs'), ...(process.argv.includes('--dry') ? ['--dry'] : []), file], { encoding: 'utf8', windowsHide: true });
  console.log((r.stdout || r.stderr || '').trim());
}

await main();

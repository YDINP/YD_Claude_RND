// KDP 판매 0 가설 1·2·3 14일 추적 (2026-12-15 ~ 12-28). 하루 1회.
// 실행: ego-browser nodejs < 이 파일  (ego lite, amazon.com 은 robots.txt 탭에서 쿠키 없이 fetch — 로그인·검색기록 없음)
// 결과: ../track/<YYYYMMDD>.json, ../track/log.md 에 한 줄 추가.
import fs from 'fs';
const DIR = 'C:/Users/parkk/orca/workspaces/YD_Claude_RND/쌀먹/ssalmeok/research/kdp9-proto/track';
fs.mkdirSync(DIR, { recursive: true });
const BOOKS = {
  B0HBWD17BX: 'sudoku-adults (TEST $6.99)', B0HBY697PK: 'ws-bible (TEST $7.49)',
  B0HBW8YFGS: 'sudoku-seniors (ctrl $9.99)', B0HBYR6C3V: 'ws-nostalgia (ctrl $10.99)',
  B0HBXWW4ZV: 'ws-christmas (ctrl $10.99)', B0HW3213G7: 'p1vp2 couples ($8.99, 12/14 new)',
};
const QUERIES = [
  'Clear Print Puzzles',                                   // H1 series-name position
  'Large Print Sudoku for Adults 100 Large Print Puzzles Easy to Hard', // H1 own title without author token
  'large print sudoku for adults', 'large print bible word search',
  'large print sudoku for seniors', '1950s word search for seniors',
];
const ZG = { 'puzzles-games': 4402, aging: 282840, memory: 4743 }; // H2 new-release shelves
const sleep = ms => new Promise(r => setTimeout(r, ms));
const task = await useTaskSpace('kdp9 tracker').catch(() => createTaskSpace('kdp9 tracker'));
let page; try { page = task.page('p1'); await page.evaluate(() => 1); } catch (e) { page = await task.newPage(); }
try { await page.goto('https://www.amazon.com/robots.txt', { timeout: 30000 }); } catch (e) {}
await sleep(1500);
async function get(u) {
  for (let k = 0; k < 2; k++) {
    const t = await page.evaluate(async (u) => { try { const r = await fetch(u, { credentials: 'omit' }); return r.status + '\n' + await r.text(); } catch (e) { return '000\n'; } }, u).catch(() => '000\n');
    await sleep(4000 + Math.random() * 2500);
    if (t.startsWith('200') && t.length > 15000) return t.slice(4);
    await sleep(10000);
  }
  return '';
}
const num = s => s ? parseInt(String(s).replace(/[^\d]/g, ''), 10) : null;
const out = { date: new Date().toISOString(), books: {}, queries: {}, zg: {} };
for (const [a, name] of Object.entries(BOOKS)) {
  const h = await get(`https://www.amazon.com/dp/${a}?language=en_US`);
  out.books[a] = { name, ok: !!h, bsr: num((h.match(/#([\d,]+) in Books/) || [])[1]),
    reviews: num((h.match(/id="acrCustomerReviewText"[^>]*>([^<]+)</) || [])[1]) || 0,
    price_shown: ((h.match(/class="a-offscreen">([^<]{2,20})</) || [])[1] || '').trim() };
}
for (const q of QUERIES) {
  const ranks = {}; let pos = 0;
  for (const pg of [1, 2]) {
    const h = await get(`https://www.amazon.com/s?k=${encodeURIComponent(q).replace(/%20/g, '+')}&i=stripbooks&page=${pg}&language=en_US`);
    for (const b of h.split('data-component-type="s-search-result"').slice(1)) {
      if (/AdHolder|sp_atf|sp_mtf|puis-sponsored/.test(b.slice(0, 9000))) continue;
      const a = (b.match(/\/dp\/(\w{10})/) || [])[1]; if (!a) continue;
      pos++; if (BOOKS[a] && !ranks[a]) ranks[a] = pos;
    }
  }
  out.queries[q] = { organic_seen: pos, ours: ranks };
}
for (const [k, n] of Object.entries(ZG)) {
  const titles = [];
  for (const pg of [1, 2]) {
    const h = await get(`https://www.amazon.com/gp/new-releases/books/${n}/?language=en_US${pg === 2 ? '&pg=2' : ''}`);
    for (const c of h.split('id="gridItemRoot"').slice(1)) {
      const t = (c.match(/line-clamp[^"]*"[^>]*>([^<]+)</) || [])[1]; if (t) titles.push(t.replace(/&amp;/g, '&').replace(/&#x27;/g, "'"));
    }
  }
  const plain = titles.filter(t => /sudoku|word ?search|crossword/i.test(t) && !/murder|killer|mystery|nostalg|boomer|tracing|stitch|christmas|winter|bible|seek/i.test(t));
  out.zg[k] = { seen: titles.length, plain_puzzle: plain.length, plain_titles: plain.slice(0, 10) };
}
const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
fs.writeFileSync(`${DIR}/${d}.json`, JSON.stringify(out, null, 1));
const b = out.books;
const line = `| ${d} | ` + Object.keys(BOOKS).map(a => `${b[a].bsr ? '#' + b[a].bsr.toLocaleString('en-US') : '-'}/${b[a].reviews}r`).join(' | ')
  + ` | ${JSON.stringify(out.queries['Clear Print Puzzles'].ours)} | ${JSON.stringify(out.queries[QUERIES[1]].ours)} | ${Object.values(out.zg).map(z => z.plain_puzzle + '/' + z.seen).join(' ')} |\n`;
const log = `${DIR}/log.md`;
if (!fs.existsSync(log)) fs.writeFileSync(log, '| 날짜 | 스도쿠성인(시험) | 성경WS(시험) | 스도쿠시니어 | 향수WS | 크리스마스WS | P1vP2 | 시리즈명 검색 순위 | 자기 제목(저자 없이) 순위 | 신작표 일반퍼즐 수(P&G Aging Memory) |\n|---|---|---|---|---|---|---|---|---|---|\n');
fs.appendFileSync(log, line);
console.log(line);
await task.finish({ keep: [] });

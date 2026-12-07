// 핫딜 목록 수집기 (로그인·캡차·브라우저 없이 일반 HTTP 조회만)
// 사용: node tools/discord-life/collect-hotdeal.mjs [--out 파일.json]
// 결과: 사이트별 글 목록(JSON). 순위·합치기·검수는 사람이 리포트에서 한다.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;

const decode = (s) => s
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'")
  .replace(/\s+/g, ' ').trim();

// Node fetch 는 퀘이사존에서 403 이라 curl 로 조회
async function get(url) {
  const raw = execFileSync('curl', ['-s', '-A', UA, '-H', 'Accept-Language: ko-KR,ko;q=0.9', '-w', '\n__STATUS__%{http_code}', url],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const i = raw.lastIndexOf('\n__STATUS__');
  const status = +raw.slice(i + 11);
  return { status, text: status === 200 ? raw.slice(0, i) : '' };
}

const access = {};
const items = [];

// 펨코: 추천순 목록 3쪽 (원글은 열지 않음 — 몰아 열면 HTTP 430)
async function fmkorea() {
  const st = [];
  for (let p = 1; p <= 3; p++) {
    const { status, text } = await get(`https://www.fmkorea.com/index.php?mid=hotdeal&sort_index=pop&order_type=desc&page=${p}`);
    st.push(status);
    for (const li of text.split('<li class="li ').slice(1)) {
      const srl = (li.match(/document_srl=(\d+)/) || [])[1];
      if (!srl) continue;
      const pick = (label) => decode((li.match(new RegExp(label + ':\\s*<a[^>]*>([^<]*)</a>')) || [])[1] || '');
      items.push({
        site: 'fmkorea', id: srl, url: `https://www.fmkorea.com/${srl}`,
        title: decode((li.match(/class="ellipsis-target"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || ''),
        votes: +((li.match(/class="count">(\d+)</) || [])[1] || 0),
        comments: +((li.match(/class="comment_count">\[(\d+)\]/) || [])[1] || 0),
        shop: pick('쇼핑몰'), price: pick('가격'), ship: pick('배송'),
        category: decode((li.match(/class="category">([\s\S]*?)<\/span>/) || [])[1] || '').replace(/\s*\/$/, ''),
        time: decode((li.match(/class="regdate">([^<]*)/) || [])[1] || ''),
        ended: /hotdeal_var8Y/.test(li),
      });
    }
    await sleep(2500);
  }
  access.fmkorea = st.join(',');
}

// 루리웹 1020: 목록 1~4쪽
async function ruliweb() {
  const st = [];
  for (let p = 1; p <= 4; p++) {
    const { status, text } = await get(`https://bbs.ruliweb.com/market/board/1020?page=${p}`);
    st.push(status);
    for (const tr of text.split('<tr class="table_body').slice(1)) {
      if (/^\s*notice|^[^"]*(notice|daewon_ad|best)/.test(tr.slice(0, 60))) continue;
      const id = (tr.match(/board\/1020\/read\/(\d+)/) || [])[1];
      if (!id) continue;
      const subj = (tr.match(/class="subject_link[^"]*"[^>]*>([\s\S]*?)<\/a>/) || [])[1] || '';
      items.push({
        site: 'ruliweb', id, url: `https://bbs.ruliweb.com/market/board/1020/read/${id}`,
        title: decode(subj).replace(/\s*\(\d+\)$/, ''),
        votes: +decode((tr.match(/class="recomd"[^>]*>([\s\S]*?)<\/td>/) || [])[1] || '0') || 0,
        comments: +((tr.match(/class="num_reply[^"]*"[^>]*>\s*(?:<[^>]*>)*\s*\(?(\d+)/) || [])[1] || 0),
        category: decode((tr.match(/class="divsn[^"]*">([\s\S]*?)<\/td>/) || [])[1] || ''),
        time: decode((tr.match(/class="time">([\s\S]*?)<\/td>/) || [])[1] || ''),
        ended: /[\[(]\s*(종료|품절|마감)\s*[\])]/.test(decode(subj)),
      });
    }
    await sleep(2000);
  }
  access.ruliweb = st.join(',');
}

// 퀘이사존 qb_saleinfo: 목록 2쪽
async function quasarzone() {
  const st = [];
  for (let p = 1; p <= 2; p++) {
    const { status, text } = await get(`https://quasarzone.com/bbs/qb_saleinfo?page=${p}`);
    st.push(status);
    for (const row of text.split('v2-list-row--hotdeal').slice(1)) {
      const id = (row.match(/data-qc-id="(\d+)"/) || [])[1];
      if (!id) continue;
      items.push({
        site: 'quasarzone', id, url: `https://quasarzone.com/bbs/qb_saleinfo/views/${id}`,
        title: decode((row.match(/class="subject-link[^"]*">([\s\S]*?)<\/a>/) || [])[1] || ''),
        votes: +((row.match(/qc-count-good"[^>]*>([\d,]+)</) || [])[1] || '0').replace(/,/g, ''),
        comments: +((row.match(/qc-count-comment"[^>]*>(\d+)</) || [])[1] || 0),
        category: decode((row.match(/class="v2-badge">([^<]*)</) || [])[1] || ''),
        price: decode((row.match(/class="v2-list-row__price">([^<]*)</) || [])[1] || ''),
        ship: decode((row.match(/class="v2-list-row__ship">([^<]*배송[^<]*)</) || [])[1] || ''),
        time: decode((row.match(/class="v2-list-row__time">([^<]*)</) || [])[1] || ''),
        partner: /^[^>]*v2-partner-row/.test(row),
        ended: /^[^>]*is-done/.test(row),
      });
    }
    await sleep(2000);
  }
  access.quasarzone = st.join(',');
}

// 클리앙 알뜰구매 목록 1쪽
async function clien() {
  const { status, text } = await get('https://www.clien.net/service/board/jirum');
  access.clien = String(status);
  for (const row of text.split('data-role="list-row"').slice(1)) {
    const id = (row.match(/data-board-sn=(\d+)/) || [])[1];
    if (!id) continue;
    items.push({
      site: 'clien', id, url: `https://www.clien.net/service/board/jirum/${id}`,
      title: decode((row.match(/data-role="list-title-text">([\s\S]*?)<\/a>/) || [])[1] || ''),
      votes: +((row.match(/list-like-count"><em[^>]*>(\d+)</) || [])[1] || 0),
      comments: +((row.match(/data-comment-count=(\d+)/) || [])[1] || 0),
      time: (row.match(/class="timestamp">([^<]*)</) || [])[1] || '',
      ended: /sold_out/.test(row.slice(0, 400)),
    });
  }
}

// 뽐뿌 RSS (추천 값 없음)
async function ppomppu() {
  const { status, text } = await get('https://www.ppomppu.co.kr/rss.php?id=ppomppu');
  access.ppomppu = String(status);
  for (const it of text.split('<item>').slice(1)) {
    const title = decode((it.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) || [])[1] || '');
    const link = decode((it.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '');
    items.push({ site: 'ppomppu', id: (link.match(/no=(\d+)/) || [])[1] || link, url: link, title, votes: 0, comments: 0,
      time: decode((it.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''), ended: /종료|품절/.test(title) });
  }
}

// 딜바다 국내 (추천 값 없음, 접근만 기록)
async function dealbada() {
  const { status } = await get('https://www.dealbada.com/bbs/board.php?bo_table=deal_domestic');
  access.dealbada = String(status);
}

// --sites ruliweb,quasarzone 처럼 일부만 (펨코는 반복 조회하면 HTTP 430 이 걸리니 하루 한 번만)
const only = process.argv.includes('--sites') ? process.argv[process.argv.indexOf('--sites') + 1].split(',') : null;
for (const [name, fn] of Object.entries({ fmkorea, ruliweb, quasarzone, clien, ppomppu, dealbada })) {
  if (only && !only.includes(name)) continue;
  try { await fn(); } catch (e) { access[name] = `오류 ${e.message}`; }
}
const result = { at: new Date().toISOString(), access, items };
if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
const bySite = {};
for (const it of items) bySite[it.site] = (bySite[it.site] || 0) + 1;
console.log(JSON.stringify({ access, bySite }));

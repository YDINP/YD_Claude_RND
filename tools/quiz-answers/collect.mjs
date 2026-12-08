// 앱 퀴즈 정답 묶음 — 네이버 뉴스 검색(최신순) 제목·요약에서 오늘 정답만 모은다. 읽기 전용, 앱 입력은 사용자가 직접.
// node tools/quiz-answers/collect.mjs [--date 12/8] [--json]
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const now = new Date(Date.now() + 9 * 3600e3);
const [M, D] = (opt('--date') || `${now.getUTCMonth() + 1}/${now.getUTCDate()}`).split('/').map(Number);
const DAY = `${M}월 ${D}일`;
const DAY_RE = new RegExp(`${M}월\\s?${D}일`);

const APPS = [
  ['토스 행운퀴즈', '토스 행운퀴즈 정답'],
  ['캐시워크 돈버는퀴즈', '캐시워크 돈버는퀴즈 정답'],
  ['신한 슈퍼SOL 출석퀴즈', '신한 출석퀴즈 정답'],
  ['신한 쏠야구·쏠퀴즈', '신한 쏠야구 퀴즈 정답'],
  ['신한 퀴즈팡팡', '퀴즈팡팡 정답'],
  ['KB스타뱅킹 스타퀴즈', 'KB 스타퀴즈 정답'],
  ['KB Pay 오늘의 퀴즈', 'KB Pay 오늘의 퀴즈 정답'],
  ['하나원큐 퀴즈', '하나원큐 퀴즈 정답'],
  ['NH올원뱅크 디깅퀴즈', '올원뱅크 디깅퀴즈 정답'],
  ['카카오뱅크 퀴즈', '카카오뱅크 퀴즈 정답'],
  ['비트버니 오퀴즈', '비트버니 오퀴즈 정답'],
  ['캐시닥 용돈퀴즈', '캐시닥 용돈퀴즈 정답'],
  ['리브메이트 오늘의 퀴즈', '리브메이트 오늘의 퀴즈 정답'],
];

const strip = (s) => s.replace(/<\/?mark>/g, '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const ANS_RE = /정답(?:은|는|:)?\s*(?:바로\s*)?[\[‘'"“「]\s*([^\]’'"”」]{1,40}?)\s*[\]’'"”」]|정답:\s*([^\s.,]{1,30})/g;

async function search(q) {
  const url = `https://search.naver.com/search.naver?where=news&sort=1&query=${encodeURIComponent(`${q} ${DAY}`)}`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0 Safari/537.36' } });
  const html = await r.text();
  const items = [];
  const re = /<a[^>]+href="([^"]+)"[^>]*data-heatmap-target="\.(tit|body)"[^>]*>([\s\S]*?)<\/a>/g;
  let m, cur = null;
  while ((m = re.exec(html))) {
    const [, href, kind, inner] = m;
    if (kind === 'tit') { cur = { href, title: strip(inner), body: '' }; items.push(cur); }
    else if (cur && cur.href === href) cur.body = strip(inner);
  }
  return items;
}

const out = [];
for (const [name, q] of APPS) {
  const key = name.split(/\s/)[0];
  let items = [];
  try { items = await search(q); } catch (e) { out.push({ name, error: e.message }); continue; }
  const hits = items.filter((it) => DAY_RE.test(it.title + ' ' + it.body) && it.title.replace(/\s/g, '').includes(key));
  const answers = new Map();
  for (const it of hits) {
    for (const a of (it.title + ' ' + it.body).matchAll(ANS_RE)) {
      const v = (a[1] || a[2] || '').replace(/\(.*$/, '').trim();
      if (v && !/OO|○/.test(v) && !answers.has(v)) answers.set(v, it.href);
    }
  }
  out.push({ name, answers: [...answers].map(([v, href]) => ({ v, href })), sample: hits[0] ? { title: hits[0].title, href: hits[0].href } : null });
  await new Promise((r) => setTimeout(r, 700));
}

if (args.includes('--json')) { console.log(JSON.stringify({ day: DAY, out }, null, 1)); process.exit(0); }
const lines = [`📝 ${DAY} 앱 퀴즈 정답 (뉴스 기준, 사람마다 문제가 다를 수 있음 — 앱에서 직접 입력)`];
for (const o of out) {
  if (o.error) { lines.push(`· ${o.name}: 조회 실패`); continue; }
  if (o.answers.length) lines.push(`· ${o.name}: ${o.answers.slice(0, 6).map((a) => a.v).join(' / ')}  ${o.answers[0].href}`);
  else if (o.sample) lines.push(`· ${o.name}: 정답 추출 못함 → ${o.sample.title} ${o.sample.href}`);
}
console.log(lines.join('\n'));

// 키워드 점수 시험판: 검색광고 월 검색량 ÷ 블로그 문서 수 + 상위 10개의 최신성
// 사용: node kw-score.mjs [--env <automation/.env>] "키워드" ...   (읽기 조회만)
import { readFileSync } from 'fs';
import { spawnSync } from 'child_process';

const argv = process.argv.slice(2);
const at = argv.indexOf('--env');
const envPath = at >= 0 ? argv.splice(at, 2)[1] : 'D:/Projects/Ben_Claude/automation/.env';
const env = Object.fromEntries(readFileSync(envPath, 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const norm = (s) => s.replace(/[^0-9A-Za-z가-힣]/g, '').toUpperCase();

function volumes(kws) {
  const out = new Map();
  for (let i = 0; i < kws.length; i += 5) {
    const r = spawnSync('node', ['scripts/naver-keywords.mjs', ...kws.slice(i, i + 5), '--json'],
      { cwd: 'D:/Projects/Ben_Claude/ai-revenue-blog', encoding: 'utf8', timeout: 30000, env: { ...process.env, ...env } });
    if (r.status !== 0) { console.error(r.stderr.slice(0, 200)); continue; }
    for (const k of JSON.parse(r.stdout)) out.set(norm(k.input || k.keyword), Number(k.total) || 0);
  }
  return out;
}

async function blog(q) {
  const r = await fetch(`https://openapi.naver.com/v1/search/blog.json?display=10&sort=sim&query=${encodeURIComponent(q)}`,
    { headers: { 'X-Naver-Client-Id': env.NAVER_CLIENT_ID, 'X-Naver-Client-Secret': env.NAVER_CLIENT_SECRET }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`blog api ${r.status}`);
  const j = await r.json();
  const cut = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  return { total: j.total, recent: j.items.filter((x) => x.postdate >= cut).length };
}

const kws = argv;
const vol = volumes(kws);
const rows = [];
for (const k of kws) {
  const volume = vol.get(norm(k)) || 0;
  const { total, recent } = await blog(k);
  const ratio = volume ? total / volume : Infinity;
  // 등급 기준은 시작값(추정). 2주마다 유입 검색어 통계와 맞춰 고친다.
  const grade = volume < 100 ? '수요 적음' : ratio <= 5 ? 'A' : ratio <= 20 ? 'B' : 'C';
  rows.push({ keyword: k, volume, blogDocs: total, docsPerSearch: +ratio.toFixed(1), top10Recent30d: recent, grade });
}
console.table(rows);

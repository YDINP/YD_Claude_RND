// 발표일이 지난 '미확인' 응모를 Gmail(응모 계정) 제목으로 훑는다 — 읽기 전용(열기·작성·발송 없음).
// ego 로 실행: bash tools/events/results_check.sh  (sync → 이 스크립트 → 병합까지 한 번에)
// env RC_IN=확인할 항목 JSON 경로, RC_OUT=결과 JSON 경로 (results_check.sh 가 넣어 줌)
import fs from 'node:fs';

const STOP = new Set(['공모전', '공모', '아이디어', '대국민', '슬로건', '이벤트', '퀴즈', '2026', '2027', '2026년', '부문', '국민', '제안', '명칭', '혁신', '콘텐츠', '홍보', '정책', '네이밍', '포스터', '일반부', '대표', '신규', '공식', '참여', '응모', '기념']);

function keywords(name) {
  const toks = name.replace(/[「」『』'"“”‘’()\[\]·:,!?]/g, ' ').split(/\s+/).filter((t) => t.length >= 2 && !STOP.has(t) && !/^\d+$/.test(t) && !/^\d+(만|명|원)/.test(t));
  return [...new Set(toks)].sort((a, b) => b.length - a.length).slice(0, 2);
}

export default async (ctx) => {
  const items = JSON.parse(fs.readFileSync(process.env.RC_IN, 'utf8'));
  const p = await ctx.newPage();
  const out = [];
  try {
    for (const it of items) {
      const kw = keywords(it.이름);
      if (!kw.length) { out.push({ id: it.id, q: null, rows: [] }); continue; }
      const since = it.응모일 || it.마감 || '2026-09-01';
      const after = since.replace(/-/g, '/');
      const q = `(${kw.map((k) => `"${k}"`).join(' OR ')}) after:${after} -from:me`;
      await p.goto('https://mail.google.com/mail/u/0/#search/' + encodeURIComponent(q), { waitUntil: 'domcontentloaded', timeout: 45000 });
      await p.waitForTimeout(6000);
      const rows = await p.evaluate(() => [...document.querySelectorAll('tr.zA')].slice(0, 8).map((r) => {
        const who = r.querySelector('.yX .yP, .yX .zF')?.getAttribute('name') || '';
        const subj = r.querySelector('.bog')?.innerText || '';
        const date = r.querySelector('.xW span')?.getAttribute('title') || '';
        return `${date} | ${who.trim()} | ${subj.trim()}`;
      }));
      out.push({ id: it.id, q, kw, rows });
    }
  } finally { await p.close().catch(() => {}); }
  fs.writeFileSync(process.env.RC_OUT, JSON.stringify(out, null, 1));
  return `checked ${out.length}, with mail ${out.filter((o) => o.rows.length).length}`;
};

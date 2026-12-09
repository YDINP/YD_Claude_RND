// 구글폼 채우기 (여러 쪽). 제출은 GO=1 일 때만.
//   env URL, SPEC=<json>, GO=1, SHOT=<스크린샷 경로, 생략 가능>
// SPEC: { "text": [[문항 키워드, 답]], "choice": [[문항 키워드, 선택지 문구]], "pii": [[문항 키워드, "name"|"phone"|"email"]] }
// 로그에는 길이만 남긴다. 로그인 요구·마케팅·제3자 제공 문구가 보이면 멈춘다.
import fs from 'node:fs';
import { pii } from './pii.mjs';

export default async (ctx) => {
  const I = pii(); const S = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')); const log = [];
  const texts = [...(S.text || []), ...(S.pii || []).map(([k, f]) => [k, I[f], f])];
  const used = new Set();
  const p = await ctx.newPage();
  try {
    await p.goto(process.env.URL, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(3500);
    for (let page = 1; page <= 8; page++) {
      const body = await p.evaluate(() => document.body.innerText);
      if (/로그인하여 계속|Sign in to continue/.test(body)) { log.push(`STOP p${page} 로그인 요구`); return log.join('\n'); }
      if (/마케팅|광고성 정보|제3자 제공/.test(body)) { log.push(`STOP p${page} 마케팅·제3자 문구`); return log.join('\n'); }
      const items = p.locator('div[role=listitem]');
      for (let i = 0; i < await items.count(); i++) {
        const it = items.nth(i); const q = ((await it.innerText()).split('\n')[0] || '').replace(/\s+/g, ' ').trim();
        const nOpt = await it.locator('[role=radio],[role=checkbox]').count();
        if (process.env.DEBUG) log.push(`p${page} item ${i}: ${q.slice(0, 40)} options=${nOpt}`);
        const box = it.locator('input[type=text],input[type=email],input[type=tel],textarea').first();
        if (!nOpt && await box.count()) {   // 선택지 문항의 「기타」 입력칸은 글 칸으로 보지 않는다
          const hit = texts.find(([k]) => !used.has(k) && q.includes(k) && !(k === '연락처' && q.includes('추가')));
          if (hit) { await box.fill(hit[1]); used.add(hit[0]); log.push(`p${page} text ${hit[2] || hit[0].slice(0, 15)} (${hit[1].length}자)`); }
          continue;
        }
        const ch = (S.choice || []).find(([k]) => !used.has('c:' + k) && q.includes(k));
        if (ch) {
          const r = it.locator('[role=radio],[role=checkbox]').filter({ has: p.locator(`[data-value="${ch[1]}"]`) }).first();
          const rr = it.getByRole('radio', { name: ch[1], exact: true });
          const r2 = (await r.count()) ? r : (await rr.count()) ? rr : it.getByRole('checkbox', { name: ch[1], exact: true });
          await r2.click(); used.add('c:' + ch[0]); log.push(`p${page} choice ${ch[0].slice(0, 15)} = ${ch[1].slice(0, 20)}`);
        }
      }
      await p.waitForTimeout(500);
      const submit = p.getByRole('button', { name: /^(제출|Submit)$/ });
      const next = p.getByRole('button', { name: /^(다음|Next)$/ });
      if (await submit.count()) {
        const missing = [...texts.map(([k]) => k).filter((k) => !used.has(k)), ...(S.choice || []).map(([k]) => 'c:' + k).filter((k) => !used.has(k))];
        if (missing.length) log.push('MISSING ' + missing.join(', '));
        if (process.env.GO !== '1') { if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, fullPage: true }); log.push(`READY p${page} (제출 안 함)`); return log.join('\n'); }
        if (missing.length) { log.push('STOP 빠진 답이 있어 제출 안 함'); return log.join('\n'); }
        await submit.click(); await p.waitForTimeout(5000);
        log.push('SUBMITTED ' + (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').slice(0, 160));
        return log.join('\n');
      }
      if (!(await next.count())) { log.push(`STOP p${page} 다음·제출 버튼 없음`); return log.join('\n'); }
      await next.click(); await p.waitForTimeout(2500);
      const err = await p.evaluate(() => (document.body.innerText.match(/필수 질문입니다|This is a required question/g) || []).length);
      log.push(`p${page} → 다음${err ? ' (필수 미입력 ' + err + ')' : ''}`);
    }
    log.push('STOP 쪽이 너무 많음'); return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

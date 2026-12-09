// 네이버폼 글 답안 채우기 (여러 쪽 지원). 제출은 GO=1 일 때만.
//   env URL, SPEC=<json 경로>, GO=1(제출), SHOT=<스크린샷 경로, 생략 가능>
// SPEC: { "text": [[문항 키워드, 답], ...], "choice": [[문항 키워드, 선택지 문구], ...] }
// 이름·연락처·이메일 칸은 pii.mjs 에서 읽어 채우고, 로그에는 길이만 남긴다.
// 마케팅·광고성 정보·제3자 제공 문구가 보이면 멈춘다(THIRD=1 이면 제3자는 허용). 개인정보 수집·이용 동의는 「동의합니다」를 고른다.
import fs from 'node:fs';
import { pii } from './pii.mjs';

const mask = (s) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').replace(/01\d-?\d{3,4}-?\d{4}/g, '<tel>');

// 각 입력 칸의 문항 글(가장 가까운 「답변 필수」 묶음)을 붙여 둔다
async function tagFields(p) {
  return p.evaluate(() => {
    document.querySelectorAll('[data-nf]').forEach((e) => e.removeAttribute('data-nf'));
    const els = [...document.querySelectorAll('textarea,input[type=text],input[type=tel],input[type=email]')].filter((e) => e.offsetParent && e.getAttribute('placeholder'));
    return els.map((e, i) => {
      e.setAttribute('data-nf', String(i));
      let q = e; for (let k = 0; k < 10 && q; k++) { q = q.parentElement; if (q && /답변 필수/.test(q.innerText || '') && (q.innerText || '').length < 1500) break; }
      return { i, type: e.type, q: (q?.innerText || '').replace(/\s+/g, ' ').slice(0, 300) };
    });
  });
}

export default async (ctx) => {
  const I = pii(); const S = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')); const log = [];
  const used = new Set();
  const p = await ctx.newPage(); p.on('dialog', (d) => { log.push('DIALOG ' + d.message().slice(0, 100)); d.accept().catch(() => {}); });
  try {
    await p.goto(process.env.URL, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(4000);
    for (let page = 1; page <= 6; page++) {
      const body = await p.evaluate(() => document.body.innerText);
      const block = process.env.THIRD === '1' ? /마케팅|광고성 정보/ : /마케팅|광고성 정보|제 ?3 ?자 ?제공/;  // THIRD=1: 제3자 제공 동의 허용(사용자 허가 건만)
      if (block.test(body)) { log.push(`STOP p${page} 마케팅·제3자 문구 있음`); return log.join('\n'); }
      for (const f of await tagFields(p)) {
        const el = p.locator(`[data-nf="${f.i}"]`);
        const hit = (S.text || []).find(([k]) => !used.has(k) && f.q.includes(k));
        let v = null, label = '';
        if (hit) { v = hit[1]; label = hit[0]; used.add(hit[0]); }
        else if (f.type === 'tel') { v = I.phone; label = '연락처'; }
        else if (f.type === 'email') { v = I.email; label = '이메일'; }
        else if (/이름|성명|성함/.test(f.q)) { v = I.name; label = '이름'; }
        else if (/연락처|전화|휴대|핸드폰/.test(f.q)) { v = I.phone; label = '연락처'; }  // type=text 로 된 전화 칸
        else if (/주소/.test(f.q) && process.env.ADDR === '1') { v = I.address; label = '주소'; }
        if (v == null) continue;
        await el.fill(v); log.push(`p${page} text ${label.slice(0, 20)} (${v.length}자)`);
      }
      for (const [k, path] of S.file || []) {  // 사진 첨부: 문항 글 k 를 품은 가장 작은 묶음의 input[type=file]
        if (used.has('f:' + k) || !body.includes(k)) continue;
        const ok = await p.evaluate((k) => {
          document.querySelectorAll('[data-nfile]').forEach((e) => e.removeAttribute('data-nfile'));
          const boxes = [...document.querySelectorAll('div,fieldset,li')].filter((e) => (e.innerText || '').includes(k) && e.querySelector('input[type=file]'));
          boxes.sort((a, b) => a.innerText.length - b.innerText.length);
          const inp = boxes[0]?.querySelector('input[type=file]'); if (!inp) return false; inp.setAttribute('data-nfile', '1'); return true;
        }, k);
        if (!ok) continue;
        await p.locator('input[data-nfile="1"]').setInputFiles(path); await p.waitForTimeout(4000); used.add('f:' + k); log.push(`p${page} file ${k.slice(0, 15)}`);
      }
      for (const [k, opt] of S.choice || []) {
        if (used.has('c:' + k) || !body.includes(k)) continue;
        // 문항 글 k 를 품은 가장 작은 「답변 필수」 묶음 안에서 고른다 (O/X 처럼 선택지가 같은 문항이 여럿일 때)
        const scoped = await p.evaluate(([k, opt]) => {
          document.querySelectorAll('[data-nc]').forEach((e) => e.removeAttribute('data-nc'));
          const boxes = [...document.querySelectorAll('div,fieldset,li')].filter((e) => (e.innerText || '').includes(k) && e.querySelector('label'));
          boxes.sort((a, b) => a.innerText.length - b.innerText.length);
          const box = boxes[0]; if (!box) return false;
          const lab = [...box.querySelectorAll('label')].find((l) => l.innerText.trim() === opt) || [...box.querySelectorAll('label')].find((l) => l.innerText.includes(opt));
          if (!lab) return false; lab.setAttribute('data-nc', '1'); return true;
        }, [k, opt]);
        const lab = scoped ? p.locator('label[data-nc="1"]') : p.locator('label').filter({ hasText: opt }).first();
        if (await lab.count() && await lab.isVisible()) { await lab.click(); used.add('c:' + k); log.push(`p${page} choice ${k.slice(0, 15)} = ${opt}`); }
      }
      const agree = p.locator('label').filter({ hasText: /^\s*(개인정보 ?수집 ?및 ?이용에 ?)?동의합니다\.?\s*$/ });
      for (let j = 0; j < await agree.count(); j++) if (await agree.nth(j).isVisible()) { await agree.nth(j).click(); log.push(`p${page} 동의`); }
      await p.waitForTimeout(600);
      const next = p.locator('button').filter({ hasText: /^다음$/ }).first();
      const submit = p.locator('button').filter({ hasText: /^제출$/ }).first();
      if (await submit.count() && await submit.isVisible()) {
        const missing = [...(S.text || []).map(([k]) => k).filter((k) => !used.has(k))];
        if (missing.length) log.push('MISSING ' + missing.join(', '));
        if (process.env.GO !== '1') {
          if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, fullPage: true });
          if (process.env.PEEK) log.push('PAGE ' + mask((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ')).slice(0, 1500));  // 마지막 쪽 문항 확인용(입력값은 가림)
          log.push(`READY p${page} (제출 안 함)`); return log.join('\n');
        }
        if (missing.length) { log.push('STOP 빠진 답이 있어 제출 안 함'); return log.join('\n'); }
        await submit.click(); await p.waitForTimeout(5000);
        log.push('SUBMITTED ' + mask((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 200)));
        return log.join('\n');
      }
      if (!(await next.count())) { log.push(`STOP p${page} 다음·제출 버튼 없음`); return log.join('\n'); }
      await next.click(); await p.waitForTimeout(3000);
      const err = await p.evaluate(() => (document.body.innerText.match(/필수[^\n]{0,30}|입력해 ?주세요[^\n]{0,20}|\d+자 이내[^\n]{0,20}/g) || []).slice(0, 3));
      log.push(`p${page} → 다음 (${err.join(' / ').slice(0, 120)})`);
    }
    log.push('STOP 쪽이 너무 많음'); return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

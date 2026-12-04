// 제주중앙여중 교명 구글폼. 개인정보는 pii.mjs, 로그엔 길이만.  GO=1 이면 제출, 없으면 채우고 멈춘다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { pii } from '../../../tools/events/pii.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeN08m4KT2LfEyfVl1Kzh1ZXO_IB5xIb0NqlRDASOB8A2W3bw/viewform';
const NAME = '새날중학교';
const mask = (s) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').replace(/01\d-?\d{3,4}-?\d{4}/g, '<tel>');

export default async (ctx) => {
  const I = pii(); const log = []; const p = await ctx.newPage();
  const hide = (t) => mask(t).split(I.name).join('<name>');
  const items = () => p.locator('div[role=listitem]');
  const fillText = async (key, val, tag) => {
    for (let i = 0; i < await items().count(); i++) {
      const it = items().nth(i); const q = ((await it.innerText()).split('\n')[0] || '').replace(/\s+/g, ' ');
      if (!q.includes(key)) continue;
      const box = it.locator('input[type=text],input[type=email],input[type=tel],textarea').first();
      if (await box.count()) { await box.fill(val); log.push(`text ${tag || key} (${val.length}자)`); return true; }
    }
    log.push('MISSING ' + key); return false;
  };
  try {
    await p.goto(FORM, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(4000);
    const body = await p.evaluate(() => document.body.innerText);
    if (/이미 응답|already responded|더 이상 응답|no longer accepting/.test(body)) { log.push('STOP 닫힘/응답함: ' + hide(body).slice(0, 120)); return log.join('\n'); }
    await fillText('성명', I.name, 'name');
    await fillText('연락처', I.phoneDash, 'phone');
    await fillText('이름]을 작성', NAME, '명칭');
    await fillText('설명을 작성', fs.readFileSync(path.join(HERE, 'desc.txt'), 'utf8').trim(), '설명');
    await p.waitForTimeout(1000);
    if (process.env.GO !== '1') {
      for (let i = 0; i < await items().count(); i++) log.push(`item ${i}: ` + hide((await items().nth(i).innerText()).replace(/\s+/g, ' ')).slice(0, 100));
      log.push('READY (제출 안 함)'); return log.join('\n');
    }
    await p.getByRole('button', { name: /^(제출|Submit)$/ }).click(); await p.waitForTimeout(6000);
    log.push('SUBMITTED ' + hide((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ')).slice(0, 200));
    return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

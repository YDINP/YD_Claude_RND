// 경찰청 인권주간 슬로건 구글폼. 개인정보는 pii.mjs, 로그엔 길이만.
//   env ENTRY=A|B  GO=1(제출)   GO 없으면 채우고 멈춘다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { pii } from '../../../tools/events/pii.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSea2leE6vVAaG8AHJ4KemWR7GXAokYsYU7KwzaJtOAWGL8I6A/viewform';
const ENTRIES = JSON.parse(fs.readFileSync(path.join(HERE, 'entries.json'), 'utf8'));
const mask = (s) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').replace(/01\d-?\d{3,4}-?\d{4}/g, '<tel>');

export default async (ctx) => {
  const I = pii(); const E = ENTRIES[process.env.ENTRY || 'A']; const log = []; const p = await ctx.newPage();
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
    if (/이미 응답|already responded|응답을 더 이상/.test(body)) { log.push('STOP 이미 응답했거나 닫힘: ' + hide(body).slice(0, 120)); return log.join('\n'); }
    await fillText('그대로 기입', E.slogan, '슬로건');
    await fillText('슬로건 의미', E.meaning, '의미');
    await fillText('이름', I.name, 'name');
    await fillText('연락처', I.phoneDash, 'phone');
    await fillText('이메일', I.email, 'email');
    // 이미지 업로드: 구글이 임시 저장해 둔 이전 파일 먼저 지움
    const upItem = items().filter({ hasText: '슬로건(이미지)' });
    for (let k = 0; k < 5; k++) { const rm = upItem.getByRole('button', { name: /삭제|Remove/ }); if (!(await rm.count())) break; await rm.first().click(); await p.waitForTimeout(1200); }
    await upItem.getByText(/파일 추가|Add file/).first().click(); await p.waitForTimeout(5000);
    const fr = p.frameLocator('iframe').last();
    const fc = p.waitForEvent('filechooser', { timeout: 40000 });
    await fr.getByRole('button', { name: /찾아보기|Browse|기기에서 파일 선택|Select files/ }).first().click();
    await (await fc).setFiles(path.join(HERE, E.file));
    let ok = false;
    for (let t = 0; t < 60 && !ok; t++) { await p.waitForTimeout(2000); ok = (await upItem.getByText(/\.png/).count()) > 0; }
    log.push('업로드 ' + (ok ? '완료' : '확인 못 함') + ', 표시 ' + await upItem.getByText(/\.png/).count());
    { const c = p.getByRole('checkbox', { name: /^동의합니다/ }).first(); if ((await c.getAttribute('aria-checked')) !== 'true') await c.click(); log.push('개인정보 동의'); }
    await p.waitForTimeout(1200);
    if (process.env.GO !== '1') {
      for (let i = 0; i < await items().count(); i++) log.push(`item ${i}: ` + hide((await items().nth(i).innerText()).replace(/\s+/g, ' ')).slice(0, 120));
      log.push('READY (제출 안 함)'); return log.join('\n');
    }
    await p.getByRole('button', { name: /^(제출|Submit)$/ }).click(); await p.waitForTimeout(6000);
    log.push('SUBMITTED ' + hide((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ')).slice(0, 200));
    return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

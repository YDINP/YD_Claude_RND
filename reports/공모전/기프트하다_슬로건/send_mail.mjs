// 기프트하다 슬로건 메일: 9301 Gmail에서 작성. GO=1 이면 보내기, 없으면 작성만 하고 멈춤. 개인정보는 pii.mjs, 로그는 가림
import { readFileSync } from 'node:fs';
import { pii } from '../../../tools/events/pii.mjs';
const DIR = 'D:/park/YD_Claude_RND/reports/공모전/기프트하다_슬로건/';
export default async (ctx) => {
  const I = pii();
  const body = readFileSync(DIR + 'mail.txt', 'utf8').replace('{NAME}', I.name).replace('{PHONE}', I.phoneDash || I.phone);
  const subject = '[기프트하다 슬로건 공모] 응모 3건 — 박OO';
  let p = ctx.pages().find(x => x.url().includes('mail.google.com') && x.url().includes('compose'));
  if (!p) { p = await ctx.newPage(); await p.goto('https://mail.google.com/mail/u/0/#inbox?compose=new', { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(6000); }
  const acct = await p.evaluate(() => (document.querySelector('a[aria-label*="@"]')?.getAttribute('aria-label') || document.title).match(/[\w.+-]+@[\w.-]+/)?.[0] || '');
  const mask = s => s ? s.replace(/^(.)(.*)(@.*)$/, (m, a, b, c) => a + '*'.repeat(b.length) + c) : '(?)';
  const dlg = p.locator('div[role=dialog]').last();
  const to = dlg.locator('input[aria-label*="수신자"], input[aria-label*="받는사람"], input[aria-label*="To"], input[peoplekit-id]').first();
  if (!process.env.GO) {
    await to.fill('theh0302@naver.com'); await to.press('Enter');
    await dlg.locator('input[name=subjectbox]').fill(subject);
    const b = dlg.locator('div[role=textbox][contenteditable=true]').first(); await b.click(); await p.keyboard.insertText(body);
    await p.waitForTimeout(1500);
  }
  const st = await dlg.evaluate(d => ({ to: d.innerText.match(/theh0302@naver\.com/) ? 'ok' : 'missing', subj: d.querySelector('input[name=subjectbox]')?.value, bodyLen: d.querySelector('div[role=textbox][contenteditable=true]')?.innerText.length, hasName: !d.innerText.includes('{NAME}') && !d.innerText.includes('{PHONE}') }));
  if (process.env.GO) {
    if (st.to !== 'ok' || !st.hasName || st.bodyLen < 200) throw new Error('check failed ' + JSON.stringify(st));
    await dlg.locator('div[role=button][data-tooltip^="보내기"], div[role=button][data-tooltip^="Send"]').first().click();
    await p.waitForTimeout(4000);
    st.sent = await p.evaluate(() => /메일을 보냈습니다|Message sent/.test(document.body.innerText));
  }
  return { account: mask(acct), ...st };
};

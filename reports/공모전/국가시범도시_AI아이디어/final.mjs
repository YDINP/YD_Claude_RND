// 최종: 3행 출처 주소 고침 → 첨부·확인 미리보기 전체를 응모안과 대조, 개인정보 없음 확인. GO=1 이면 사실 확인 체크 후 [제출하기]
import { readFileSync } from 'node:fs';
import { pii } from '../../../tools/events/pii.mjs';
const md = readFileSync('D:/park/YD_Claude_RND/reports/공모전/국가시범도시_AI아이디어/응모안.md', 'utf8').replace(/\r/g, '');
const blocks = [...md.matchAll(/```\n([\s\S]*?)\n```/g)].map(m => m[1]);
const rows = md.split('#### 3-1 참고 사례')[1].split('글자 수:')[0].split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 사례명')).map(l => l.split('|').slice(1, -1).map(s => s.trim()));
const ai = md.split('### 7. AI 도구 활용 내역')[1].split('\n').find(l => l.startsWith('| Claude')).split('|').slice(1, -1).map(s => s.trim());
const norm = s => s.replace(/\s+/g, ' ').trim();
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr/apply/idea/form'));
  const main = () => p.evaluate(() => document.querySelector('main').innerText);
  if (!process.env.GO) {
    await p.getByRole('button', { name: '제안서 수정' }).click(); await p.waitForTimeout(1200);
    await p.getByRole('button', { name: /실현 가능성/ }).first().click(); await p.waitForTimeout(1000);
    await p.locator('main [aria-label="3행 출처 (링크 등)"]:visible').first().fill(rows[2][2]); await p.waitForTimeout(500);
    await p.getByRole('button', { name: '임시저장' }).last().click(); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: /참고 자료/ }).first().click(); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: '첨부·확인 단계로' }).click(); await p.waitForTimeout(2500);
  }
  const t = norm(await main());
  const pv = t.slice(t.indexOf('최종 미리보기'));
  const want = [...blocks, ...rows.flat(), ...ai];
  const missing = want.map(norm).filter(s => !pv.includes(s)).map(s => s.slice(0, 40));
  const I = pii();
  const leak = [I.name, I.phone, I.phoneDash, I.email].filter(Boolean).filter(v => pv.includes(v)).length;
  const r = await p.evaluate(() => [...document.querySelectorAll('main input[type=radio]')].filter(e => e.offsetParent).map(e => e.closest('label')?.innerText.trim() + '=' + e.checked));
  const res = { checked: want.length, missing, piiInPreview: leak, dupRadio: r, city: /적용 도시 부산/.test(pv), files: (t.match(/\((\d+)\/10\)/) || [])[1] };
  if (process.env.GO) {
    if (missing.length || leak || !r.includes('아니오=true') || !res.city) throw new Error('검수 실패 ' + JSON.stringify(res));
    await p.locator('main input[type=checkbox]:visible').first().check();
    await p.getByRole('button', { name: '제출하기' }).click(); await p.waitForTimeout(5000);
    res.after = { url: p.url(), text: norm(await main()).slice(0, 600) };
  }
  return res;
};

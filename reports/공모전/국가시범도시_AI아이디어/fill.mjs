// 제안서 입력: 지금 보이는 페이지의 칸을 응모안.md 본문으로 채움. NEXT=1 이면 먼저 [다음 단계]. 제출 버튼은 누르지 않음
import { readFileSync } from 'node:fs';
const md = readFileSync('D:/park/YD_Claude_RND/reports/공모전/국가시범도시_AI아이디어/응모안.md', 'utf8').replace(/\r/g, '');
const blocks = [...md.matchAll(/```\n([\s\S]*?)\n```/g)].map(m => m[1]);
const [title, name, summary, problem, overview, scenario, diff, effect] = blocks;
const MAP = [['제안 제목', title], ['아이디어 명', name], ['제안 요약', summary], ['도시문제', problem], ['아이디어 개요', overview], ['시나리오', scenario], ['차별성', diff], ['기대효과', effect]];
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr/apply/idea/form'));
  if (process.env.NEXT) { await p.getByRole('button', { name: '다음 단계' }).click(); await p.waitForTimeout(1500); }
  const fields = await p.evaluate(() => [...document.querySelectorAll('input:not([type]),input[type=text],textarea')].filter(e => e.offsetParent).map(e => ({ id: e.id, lab: (document.querySelector(`label[for="${e.id}"]`)?.innerText || e.closest('div')?.parentElement?.innerText || '').replace(/\s+/g, ' ').slice(0, 60), max: e.maxLength, len: e.value.length })));
  const done = [];
  for (const f of fields) {
    const hit = MAP.find(([k]) => f.lab.includes(k));
    if (hit && f.len === 0) { await p.locator(`[id="${f.id}"]`).fill(hit[1]); done.push(hit[0]); }
  }
  if (process.env.CITY) await p.getByLabel(process.env.CITY, { exact: true }).check();
  await p.waitForTimeout(500);
  return { done, page: await p.evaluate(() => document.body.innerText.match(/\d \/ 6 항목[^\n]*/)?.[0]),
    fields: await p.evaluate(() => [...document.querySelectorAll('input,textarea')].filter(e => e.offsetParent).map(e => `${e.type}:${e.id}:${(document.querySelector(`label[for="${e.id}"]`)?.innerText || e.closest('label')?.innerText || '').replace(/\s+/g, ' ').slice(0, 40)}:${e.type === 'radio' || e.type === 'checkbox' ? e.checked : e.value.length + '/' + e.maxLength}`)),
    counters: await p.evaluate(() => (document.querySelector('main')?.innerText || '').match(/\d+ \/ \d+자/g)) };
};

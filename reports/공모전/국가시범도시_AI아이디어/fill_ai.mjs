// 7. AI 도구 활용 내역 1행 (응모안.md 표) 입력 후 [첨부·확인 단계로] 이동, 화면 읽기. 제출 안 함
import { readFileSync } from 'node:fs';
const md = readFileSync('D:/park/YD_Claude_RND/reports/공모전/국가시범도시_AI아이디어/응모안.md', 'utf8').replace(/\r/g, '');
const row = md.split('### 7. AI 도구 활용 내역')[1].split('\n').find(l => l.startsWith('| Claude')).split('|').slice(1, -1).map(s => s.trim());
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr/apply/idea/form'));
  const L = (lab) => p.locator(`main [aria-label="${lab}"]:visible`).first();
  await L('1행 도구명').fill(row[0]); await L('1행 활용 부분').fill(row[1]); await L('1행 주요 프롬프트(요약)').fill(row[2]);
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: '첨부·확인 단계로' }).click(); await p.waitForTimeout(2500);
  return { lens: row.map(s => s.length), text: (await p.evaluate(() => document.querySelector('main')?.innerText || '')).replace(/\s+/g, ' ').slice(0, 4000),
    f: await p.evaluate(() => [...document.querySelectorAll('main input,main button')].filter(e => e.offsetParent).map(e => `${e.tagName}:${e.type}:${e.getAttribute('aria-label') || e.closest('label')?.innerText?.replace(/\s+/g,' ').slice(0,40) || e.innerText?.slice(0,30) || ''}:${e.checked ?? ''}`)) };
};

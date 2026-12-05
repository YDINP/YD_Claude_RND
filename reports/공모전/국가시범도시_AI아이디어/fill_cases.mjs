// 3-1 참고 사례 3행 (응모안.md 표) 입력
import { readFileSync } from 'node:fs';
const md = readFileSync('D:/park/YD_Claude_RND/reports/공모전/국가시범도시_AI아이디어/응모안.md', 'utf8').replace(/\r/g, '');
const sec = md.split('#### 3-1 참고 사례')[1].split('글자 수:')[0];
const rows = sec.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 사례명')).map(l => l.split('|').slice(1, -1).map(s => s.trim()));
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr/apply/idea/form'));
  const L = (lab) => p.locator(`main [aria-label="${lab}"]:visible`).first();
  const n = await p.locator('main textarea[aria-label$="행 주요 내용"]:visible').count();
  for (let i = 0; i < Math.min(n, rows.length); i++) {
    await L(`${i+1}행 사례명 (국가, 도시)`).fill(rows[i][0]); await L(`${i+1}행 주요 내용`).fill(rows[i][1]); await L(`${i+1}행 출처 (링크 등)`).fill(rows[i][2]);
  }
  return { rowsInMd: rows.length, rowsOnPage: n,
    vals: await p.evaluate(() => [...document.querySelectorAll('main [aria-label*="행 "]')].filter(e => e.offsetParent && e.tagName !== 'BUTTON').map(e => e.value.slice(0, 25) + '…(' + e.value.length + ')')) };
};

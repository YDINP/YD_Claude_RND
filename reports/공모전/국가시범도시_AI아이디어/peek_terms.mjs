// 약관 전문 읽기 (체크·제출 없음)
export default async (ctx) => {
  const p = await ctx.newPage();
  try {
    await p.goto('https://smartcity-ai.kr/apply/idea/terms', { waitUntil: 'networkidle', timeout: 45000 });
    const bs = p.getByRole('button', { name: /전문 보기/ });
    for (let i = 0; i < await bs.count(); i++) { await bs.nth(i).click(); await p.waitForTimeout(300); }
    return (await p.evaluate(() => document.querySelector('main')?.innerText || document.body.innerText)).replace(/[ \t]+/g, ' ').slice(0, 9000);
  } finally { await p.close().catch(() => {}); }
};

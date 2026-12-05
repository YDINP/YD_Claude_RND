// 국가시범도시 접수 화면 살펴보기만 (입력·제출 없음)
export default async (ctx) => {
  const p = await ctx.newPage(); const log = [];
  try {
    await p.goto('https://smartcity-ai.kr/apply', { waitUntil: 'networkidle', timeout: 45000 });
    await p.getByText('아이디어 Track 접수하기').first().click(); await p.waitForTimeout(3000);
    log.push('URL ' + p.url());
    log.push((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 2500));
    const inputs = await p.evaluate(() => [...document.querySelectorAll('input,textarea,select,button')].map(e => `${e.tagName}:${e.type||''}:${e.name||e.id||''}:${(e.placeholder||e.innerText||'').slice(0,30)}`));
    log.push(inputs.join(' | ').slice(0, 2000));
    return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

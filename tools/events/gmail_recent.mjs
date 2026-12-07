// 9301 크롬 Gmail 받은편지함 최근 메일의 보낸이·제목·날짜만 읽는다 (열기·작성·발송 없음)
// env Q=Gmail 검색어(기본 newer_than:2d)
export default async (ctx) => {
  const q = process.env.Q || 'newer_than:2d';
  const p = await ctx.newPage();
  try {
    await p.goto('https://mail.google.com/mail/u/0/#search/' + encodeURIComponent(q), { waitUntil: 'domcontentloaded', timeout: 45000 });
    await p.waitForTimeout(7000);
    return await p.evaluate(() => [...document.querySelectorAll('tr.zA')].slice(0, 40).map(r => {
      const who = r.querySelector('.yX .yP, .yX .zF')?.getAttribute('name') || r.querySelector('.yX')?.innerText || '';
      const subj = r.querySelector('.bog')?.innerText || '';
      const date = r.querySelector('.xW span')?.getAttribute('title') || r.querySelector('.xW')?.innerText || '';
      return `${date} | ${who.trim()} | ${subj.trim()}`;
    }));
  } finally { await p.close().catch(() => {}); }
};

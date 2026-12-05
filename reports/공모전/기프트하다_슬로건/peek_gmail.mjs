// 9301 크롬 Gmail 로그인 여부만 확인 (작성·발송 없음)
export default async (ctx) => {
  const p = await ctx.newPage();
  try { await p.goto('https://mail.google.com/mail/u/0/', { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(5000);
    const u = p.url(); return { loggedIn: u.includes('mail.google.com/mail'), host: new URL(u).host };
  } finally { await p.close().catch(() => {}); }
};

// 게시판 첨부를 브라우저로 내려받는다(서버가 직접 요청을 막는 경우).
//   env URL=<게시글 주소> LINK=<링크 글자 일부> OUT=<저장 경로>
export default async (ctx) => {
  const p = await ctx.newPage();
  try {
    await p.goto(process.env.URL, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(2500);
    const dl = p.waitForEvent('download', { timeout: 30000 });
    await p.locator('a, button').filter({ hasText: process.env.LINK }).first().click();  // 버튼형 첨부(onclick)도 받음
    const d = await dl; await d.saveAs(process.env.OUT);
    return 'saved ' + d.suggestedFilename();
  } finally { await p.close().catch(() => {}); }
};

// 읽기 전용: 네이버폼 각 쪽 본문을 「다음」으로 넘기며 뽑는다. 입력·제출 없음 (제출 버튼이 보이면 멈춤)
//   env URL
export default async (ctx) => {
  const out = []; const p = await ctx.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {}));
  try {
    await p.goto(process.env.URL, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(3500);
    for (let pg = 1; pg <= 8; pg++) {
      const t = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>');
      out.push(`== p${pg}: ${t.slice(0, 1800)}`);
      const submit = p.getByRole('button', { name: /^제출/ });
      if (await submit.count()) { out.push('(제출 버튼 — 여기서 멈춤)'); break; }
      const next = p.getByRole('button', { name: /^다음/ });
      if (!(await next.count())) { out.push('(다음 버튼 없음)'); break; }
      await next.first().click(); await p.waitForTimeout(2500);
    }
  } finally { await p.close().catch(() => {}); }
  return out.join('\n');
};

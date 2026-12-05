// 1단계: 약관 화면 열고 체크박스 목록만 확인 (체크 안 함). 탭은 열어 둠
export default async (ctx) => {
  const p = await ctx.newPage();
  await p.goto('https://smartcity-ai.kr/apply/idea/terms', { waitUntil: 'networkidle', timeout: 45000 });
  return await p.evaluate(() => [...document.querySelectorAll('input,button')].map(e => {
    const lab = e.closest('label')?.innerText || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.innerText || '';
    return `${e.tagName}:${e.type||''}:${e.name||e.id||''}:${e.checked??''}:${lab.replace(/\s+/g,' ').slice(0,60)}`; }));
};

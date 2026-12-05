// 3단계: 4번 분야 열고 4-4 선택 → 신청서 화면 구조 확인
const dump = (p) => p.evaluate(() => ({ url: location.href,
  text: document.body.innerText.replace(/\s+/g,' ').slice(0,3000),
  f: [...document.querySelectorAll('input,textarea,select,button')].map(e => {
    const lab = e.closest('label')?.innerText || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.placeholder || e.innerText || '';
    return `${e.tagName}:${e.type||''}:${e.name||e.id||''}:${e.maxLength>0?e.maxLength:''}:${lab.replace(/\s+/g,' ').slice(0,50)}`; }) }));
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr'));
  await p.getByRole('button', { name: /4 도시데이터/ }).click(); await p.waitForTimeout(800);
  const opt = p.getByText(/4-4/).first(); await opt.click(); await p.waitForTimeout(800);
  const sel = (await p.evaluate(() => document.body.innerText.match(/선택한 공모 분야[\s\S]{0,200}/)?.[0]))?.replace(/\s+/g,' ');
  await p.getByRole('button', { name: '이 서비스로 신청서 작성' }).click(); await p.waitForTimeout(2500);
  return { sel, ...(await dump(p)) };
};

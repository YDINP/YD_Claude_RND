// 2단계: 필수·확인 약관만 체크(A9 선택 수신동의는 비움) → 다음 화면 구조 확인
const dump = (p) => p.evaluate(() => ({ url: location.href,
  text: document.body.innerText.replace(/\s+/g,' ').slice(0,1500),
  f: [...document.querySelectorAll('input,textarea,select,button')].map(e => {
    const lab = e.closest('label')?.innerText || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.placeholder || e.innerText || '';
    return `${e.tagName}:${e.type||''}:${e.name||e.id||''}:${e.maxLength>0?e.maxLength:''}:${lab.replace(/\s+/g,' ').slice(0,50)}`; }) }));
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr'));
  for (const id of ['term-A1','term-A2','term-A3','term-A4','term-A5','term-A6']) await p.check('#' + id);
  if (await p.isChecked('#term-A9')) throw new Error('A9 checked');
  await p.getByRole('button', { name: '신청서 작성' }).click(); await p.waitForTimeout(2500);
  return await dump(p);
};

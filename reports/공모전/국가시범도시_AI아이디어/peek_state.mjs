// 현재 접수 탭 상태 확인 (입력 없음). 비밀번호는 길이만
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr'));
  if (!p) return 'no tab';
  return await p.evaluate(() => ({ url: location.href, pw: document.querySelector('#password')?.value.length ?? null,
    text: document.body.innerText.replace(/\s+/g,' ').slice(0,2500),
    f: [...document.querySelectorAll('input,textarea,select,button')].map(e => `${e.tagName}:${e.type||''}:${e.name||e.id||''}:${e.maxLength>0?e.maxLength:''}:${(e.closest('label')?.innerText||(e.id&&document.querySelector(`label[for="${e.id}"]`)?.innerText)||e.placeholder||e.innerText||'').replace(/\s+/g,' ').slice(0,40)}:${e.type==='password'?'':(e.value||'').length}`) }));
};

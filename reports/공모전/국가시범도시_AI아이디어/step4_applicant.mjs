// 4단계: 신청자 정보 중 성명·휴대전화·이메일·14세 미만(아니오)만 입력. 비밀번호 칸은 비워 둠(사용자 직접). 저장 버튼 누르지 않음
import { pii } from '../../../tools/events/pii.mjs';
export default async (ctx) => {
  const p = ctx.pages().find(x => x.url().includes('smartcity-ai.kr/apply/idea/form'));
  const d = pii();
  await p.fill('#applicantName', d.name);
  await p.fill('#phone', d.phone.replace(/\D/g, ''));
  await p.fill('#email', d.email);
  await p.getByLabel('아니오').check();
  await p.bringToFront();
  const mask = s => s ? s[0] + '*'.repeat(Math.max(0, s.length - 2)) + s.slice(-1) : '(빈칸)';
  return await p.evaluate(() => ({ n: document.querySelector('#applicantName').value, ph: document.querySelector('#phone').value, em: document.querySelector('#email').value, pw: document.querySelector('#password').value.length, u14: [...document.querySelectorAll('input[name=under14]')].map(r => r.checked) }))
    .then(v => ({ name: mask(v.n), phone: mask(v.ph), email: mask(v.em), pwLen: v.pw, under14: v.u14 }));
};

// 세종사이버대 AI 불씨 트랙1 구글 양식 채우기. 개인정보는 pii.mjs, 로그엔 길이만.
//   env ZIP=<업로드 파일> DESC=<설명 txt> GO=1(제출)   GO 없으면 2쪽까지 채우고 멈춘다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
import { pii } from '../../../../tools/events/pii.mjs';
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSeBSG94YV-UaS5uIijIwzYTQuH6gzaOYIYM-A9ZROXSVZM6ig/viewform';
const mask = (s) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '<email>').replace(/01\d-?\d{3,4}-?\d{4}/g, '<tel>');

export default async (ctx) => {
  const I = pii(); const log = []; const p = await ctx.newPage();
  const hide = (t) => mask(t).split(I.name).join('<name>');
  const items = () => p.locator('div[role=listitem]');
  const fillText = async (key, val, tag) => {
    for (let i = 0; i < await items().count(); i++) {
      const it = items().nth(i); const q = ((await it.innerText()).split('\n')[0] || '').replace(/\s+/g, ' ');
      if (!q.includes(key)) continue;
      const box = it.locator('input[type=text],input[type=email],input[type=tel],textarea').first();
      if (await box.count()) { await box.fill(val); log.push(`text ${tag || key} (${val.length}자)`); return true; }
    }
    log.push('MISSING ' + key); return false;
  };
  const dump = async (tag) => {
    for (let i = 0; i < await items().count(); i++) log.push(`${tag} item ${i}: ` + hide((await items().nth(i).innerText()).replace(/\s+/g, ' ')).slice(0, 160));
  };
  try {
    await p.goto(FORM, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(4000);
    // 맨 위 「응답에 이메일 기록」 체크
    const rec = p.getByRole('checkbox').first();
    if (await rec.count() && (await rec.getAttribute('aria-checked')) !== 'true') { await rec.click(); log.push('이메일 기록 체크'); }
    await fillText('대표 참가자 이름', I.name, 'name');
    await fillText('닉네임', '연필한자루');
    await fillText('휴대폰 번호', I.phoneDash, 'phone');
    await p.getByRole('button', { name: /^(다음|Next)$/ }).click(); await p.waitForTimeout(3000);
    const errs = await p.evaluate(() => (document.body.innerText.match(/필수 질문입니다/g) || []).length);
    if (errs) { await dump('p1err'); log.push('STOP 1쪽 필수 미입력 ' + errs); return log.join('\n'); }
    await dump('p2');
    if (process.env.PEEK_ONLY) return log.join('\n');
    // 2쪽
    const rd = (t) => fs.readFileSync(path.join(HERE, t), 'utf8').trim();
    await p.getByRole('radio', { name: /웹툰·이미지/ }).first().click(); log.push('유형 웹툰·이미지');
    await fillText('작품 제목', '내 손으로 쓸란다');
    await fillText('작품 설명', rd('desc.txt'), '설명');
    await fillText('사용한 AI 도구', rd('tools.txt'), '도구');
    await fillText('사용한 프롬프트', rd('prompts_for_form.txt'), '프롬프트');
    // 업로드 파일: 공고 파일명 규칙(트랙1_웹툰_대표자성명_작품명)대로 이름을 붙인 사본. 이름은 출력하지 않는다
    fs.mkdirSync(path.join(HERE, 'upload'), { recursive: true });
    const dst = path.join(HERE, 'upload', `트랙1_웹툰_${I.name}_내손으로쓸란다.pdf`);
    fs.copyFileSync(path.join(HERE, 'work.pdf'), dst);
    // 구글이 임시 저장해 둔 이전 업로드가 있으면 먼저 지운다
    const upItem = p.locator('div[role=listitem]').filter({ hasText: '작품 파일 업로드' });
    for (let k = 0; k < 10; k++) {
      const rm = upItem.getByRole('button', { name: /삭제|Remove|파일 삭제/ });
      if (!(await rm.count())) break; await rm.first().click(); await p.waitForTimeout(1200);
    }
    log.push('기존 업로드 정리 뒤 남은 pdf 표시 ' + await upItem.getByText(/\.pdf$/).count());
    const add = p.locator('div[role=listitem]').filter({ hasText: '작품 파일 업로드' }).getByText(/파일 추가|Add file/).first();
    await add.click(); await p.waitForTimeout(5000);
    const fr = p.frameLocator('iframe').last();
    const fc = p.waitForEvent('filechooser', { timeout: 40000 });
    await fr.getByRole('button', { name: /찾아보기|Browse|기기에서 파일 선택|Select files/ }).first().click();
    await (await fc).setFiles(dst);
    let ok = false;
    for (let t = 0; t < 90 && !ok; t++) { await p.waitForTimeout(2000); ok = (await p.locator('div[role=listitem]').filter({ hasText: /\.pdf/ }).count()) > 0; }
    log.push('업로드 ' + (ok ? '완료' : '확인 못 함') + ', 파일 표시 수 ' + await upItem.getByText(/\.pdf$/).count());
    const boxes = p.getByRole('checkbox', { name: /미발표 창작물|AI 사용 내역|홍보|개인정보 수집/ });
    for (let i = 0; i < await boxes.count(); i++) if ((await boxes.nth(i).getAttribute('aria-checked')) !== 'true') await boxes.nth(i).click();
    log.push('동의 체크 ' + await boxes.count());
    await p.waitForTimeout(1500);
    if (process.env.GO !== '1') { await dump('p2filled'); log.push('READY (제출 안 함)'); return log.join('\n'); }
    await p.getByRole('button', { name: /^(제출|Submit)$/ }).click(); await p.waitForTimeout(6000);
    log.push('SUBMITTED ' + hide((await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ')).slice(0, 200));
    return log.join('\n');
  } finally { await p.close().catch(() => {}); }
};

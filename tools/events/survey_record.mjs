// 설문 첫 회는 사용자가 직접 답하고, 질문·답을 글로 저장한다(화면 녹화 없음).
//   SURVEY_MODE=open    URL=<폼 주소>  → ego 에 폼을 열고 기록기를 심은 뒤 사용자에게 넘김
//   SURVEY_MODE=collect                → 기록을 private/answers.jsonl 에 모음 (사용자가 «끝» 이라고 한 뒤에만)
//   SURVEY_MODE=finish                 → 작업 공간 닫기
// 이름·연락처·이메일·주소·계좌·생년월일 칸은 기록하지 않는다. 제출은 사용자가 한다.
import fs from 'node:fs';
import path from 'node:path';

const SPACE = 'survey record';
const OUT = path.join(process.env.SURVEY_DIR || 'C:/Users/parkk/orca/workspaces/YD_Claude_RND/쌀먹/tools/events/private', 'answers.jsonl');

export function recorder() {
  const KEY = '__qa_rec', PRIVATE = /이름|성함|성명|연락처|휴대|전화|핸드폰|이메일|e-?mail|주소|우편번호|계좌|예금주|생년월일|주민|닉네임|아이디|비밀번호|인증번호/i;
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const block = (el) => {
    for (let e = el.closest('[role=listitem]'); e; e = e.parentElement?.closest('[role=listitem]')) if (e.querySelector('[role=heading]')) return e;
    let q = el;
    for (let i = 0; i < 14 && q.parentElement; i++) {
      if (q.matches('[role=listitem],fieldset')) return q;
      const up = q.parentElement;
      const titles = [...up.querySelectorAll('[role=heading],legend,h2,h3,h4,[class*=title],[class*=question]')].filter((e) => clean(e.innerText).length > 3);
      q = up;
      if (titles.length) return q;
    }
    return q;
  };
  const title = (b) => clean((b.querySelector('[role=heading],legend,h2,h3,h4,[class*=title],[class*=question]') || b).innerText).slice(0, 300);
  const snapNaver = () => {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const b of document.querySelectorAll('.nsv_survey_question')) {
      const q = clean(b.querySelector('[role=heading]')?.innerText).replace(/^답변 필수\s*/, '');
      if (!q || PRIVATE.test(q) || b.querySelector('input[type=tel],input[type=email]')) continue;
      const ch = [...b.querySelectorAll('input[type=checkbox],input[type=radio]')], one = (i) => clean(i.labels?.[0]?.innerText || i.getAttribute('aria-label') || i.value);
      const a = ch.length ? ch.filter((i) => i.checked).map(one) : [...b.querySelectorAll('textarea,input[type=text]')].filter((i) => i.placeholder).map((i) => clean(i.value)).filter(Boolean);
      if (a.length) all[q] = { q, kind: ch.length ? 'choice' : 'text', a, options: ch.map(one), form: document.title, url: location.origin + location.pathname, at: new Date().toISOString() };
      else delete all[q];
    }
    localStorage.setItem(KEY, JSON.stringify(all));
  };
  if (location.hostname === 'form.naver.com') {
    for (const ev of ['click', 'change', 'input']) document.addEventListener(ev, (e) => { if (ev === 'click' && /^(다음|제출|이전)$/.test(clean(e.target.innerText))) snapNaver(); else setTimeout(snapNaver, 150); }, true);
    return;
  }
  // 그 밖의 설문 사이트: 쪽마다 보이는 질문 글과 고른 답을 통째로 남긴다(문항 구조를 몰라도 나중에 짝지을 수 있게)
  if (location.hostname !== 'docs.google.com') {
    const snap = () => {
      const all = JSON.parse(localStorage.getItem(KEY) || '{}');
      const lab = (i) => clean(i.labels?.[0]?.innerText || i.closest('label,li,td,tr')?.innerText || i.getAttribute('aria-label') || i.value).slice(0, 200);
      const a = [...document.querySelectorAll('input[type=radio]:checked,input[type=checkbox]:checked,[role=radio][aria-checked=true],[role=checkbox][aria-checked=true]')].map(lab).filter(Boolean);
      const text = [...document.querySelectorAll('textarea,input[type=text]')].filter((i) => i.offsetParent && i.value && !PRIVATE.test((i.placeholder || '') + (i.name || '') + (i.closest('tr,li,div')?.innerText || '').slice(0, 120))).map((i) => clean(i.value));
      const page = clean([...document.querySelectorAll('body *')].filter((e) => !e.children.length && e.offsetParent && !/SCRIPT|STYLE|TEXTAREA|INPUT/.test(e.tagName)).map((e) => e.textContent).join(' ')).slice(0, 1500);
      if (!a.length && !text.length) return;
      const q = page.slice(0, 160);
      all[q] = { q, kind: 'page', a, text, page, form: document.title, url: location.origin + location.pathname, at: new Date().toISOString() };
      localStorage.setItem(KEY, JSON.stringify(all));
    };
    document.addEventListener('click', () => { snap(); setTimeout(snap, 150); }, true);
    document.addEventListener('change', () => setTimeout(snap, 50), true);
    window.addEventListener('pagehide', snap);
    return;
  }
  const put = (el, a, kind, on) => {
    const b = block(el), q = title(b);
    if (!q || PRIVATE.test(q) || PRIVATE.test(el.placeholder || '') || PRIVATE.test(el.getAttribute('aria-label') || '') || /tel|email|password/.test(el.type || '')) return;
    const all = JSON.parse(localStorage.getItem(KEY) || '{}'), cur = all[q] || { q, kind, a: [] };
    if (kind === 'multi') cur.a = on ? [...new Set([...cur.a, a])] : cur.a.filter((x) => x !== a); else cur.a = a ? [a] : [];
    cur.options = [...new Set([...b.querySelectorAll('label,[role=radio],[role=checkbox],option')].map((o) => clean(o.getAttribute('aria-label') || o.innerText)).filter(Boolean))].slice(0, 40);
    cur.form = document.title; cur.url = location.origin + location.pathname; cur.at = new Date().toISOString(); all[q] = cur;
    localStorage.setItem(KEY, JSON.stringify(all));
  };
  const lab = (el) => clean(el.getAttribute('aria-label') || el.dataset.value || el.closest('label')?.innerText || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.innerText) || el.value);
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.type === 'radio') put(el, lab(el), 'one'); else if (el.type === 'checkbox') put(el, lab(el), 'multi', el.checked);
    else if (el.tagName === 'SELECT') put(el, clean(el.selectedOptions[0]?.innerText), 'one'); else if (/INPUT|TEXTAREA/.test(el.tagName)) put(el, clean(el.value), 'text');
  }, true);
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('[role=radio],[role=checkbox]') || e.target.closest?.('label')?.querySelector('[role=radio],[role=checkbox]');
    if (el && el.tagName !== 'INPUT') setTimeout(() => put(el, lab(el), el.getAttribute('role') === 'radio' ? 'one' : 'multi', el.getAttribute('aria-checked') === 'true'), 80);
  }, true);
}

export async function run() {
  const mode = process.env.SURVEY_MODE;
  if (mode === 'open') {
    const t = await createTaskSpace(SPACE), p = t.page('p1');
    await p.cdp('Page.enable').catch(() => {});
    await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${recorder})()` });
    await p.goto(process.env.URL, { timeout: 30000 });
    if (process.env.SURVEY_TEST === '1') return t;
    await t.handOff();
    console.log('OPENED — 사용자가 답하고 제출');
    // 쪽이 새로 열려도 기록기가 다시 심기려면 이 연결이 살아 있어야 한다 → 백그라운드로 실행해 둘 것
    await t.waitForControl({ timeout: 3600000 }).catch(() => {});
  } else if (mode === 'collect') {
    const t = await takeOverTaskSpace(SPACE), p = t.page('p1');
    const all = Object.values(JSON.parse((await p.evaluate(() => localStorage.getItem('__qa_rec'))) || '{}'));
    if (all.length) fs.appendFileSync(OUT, all.map((x) => JSON.stringify(x)).join('\n') + '\n');
    await p.evaluate(() => localStorage.removeItem('__qa_rec'));
    console.log('saved', all.length);
  } else if (mode === 'finish') await (await useTaskSpace(SPACE)).finish({ keep: [] });
}

// 엠브레인(패널파워) 설문 초대 메일 감시 → 텔레그램 아리스 「쌀먹 보고」에 즉시 알림.
// ego lite 의 Gmail(로그인된 계정 u/0)을 읽기만 한다. 같은 설문 번호는 한 번만 알린다.
// 3시간마다 ySense 잔액·대기액, 엠브레인 적립금(로그인돼 있으면)도 읽어 .extra-balances.json 에 저장 → 아침 리포트 적립 섹션.
//   node ssalmeok/dashboard/survey-watch.mjs              1회
//   node ssalmeok/dashboard/survey-watch.mjs --loop 1200  20분마다
//   --dry-run 보내지 않음 · --test 가장 최근 초대 1건을 [시험]으로 보냄 · --balances 잔액만 지금 읽기
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VC = 'D:/park/YD_Claude_RND/tools/voice-chat/data';
const WORK = 'D:/park/YD_Claude_RND/tools/ego-scripts/survey-watch';
const STATE = path.join(HERE, '.survey-watch-state.json');
export const EXTRA = path.join(HERE, '.extra-balances.json');
const SPACE = 'survey invite watcher';
const QUERY = 'from:(panelpower.net OR panel.co.kr OR embrain.com) newer_than:7d';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const loop = args.includes('--loop') ? Number(args[args.indexOf('--loop') + 1] || 1200) : 0;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

// ── ego lite 한 라운드: 검색 목록 + 새 메일 원문(+잔액) 을 파일로 받는다 ──
function egoRound({ fetchTids = [], balances = false }) {
  fs.mkdirSync(WORK, { recursive: true });
  const out = `${WORK}/out.json`.replace(/\\/g, '/');
  try { fs.unlinkSync(out); } catch {}
  const script = `
const fs = await import("node:fs");
const NAME = ${JSON.stringify(SPACE)};
const entry = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !entry ? await createTaskSpace(NAME) : entry.ownership === "user" ? await claimTaskSpace(NAME) : entry.ownership === "agentDelegatedToUser" ? null : await useTaskSpace(NAME);
const res = { rows: [], raws: {}, balances: null, err: null };
if (!task) { res.err = "사용자가 제어 중"; fs.writeFileSync(${JSON.stringify(out)}, JSON.stringify(res)); }
else {
  const page = task.page("p1");
  try {
    await page.goto("https://mail.google.com/mail/u/0/#search/" + encodeURIComponent(${JSON.stringify(QUERY)}));
    await page.waitForFunction(() => document.querySelectorAll("tr.zA").length > 0 || /검색결과가 없|No messages matched|일치하는 메일이 없/.test(document.body.innerText), undefined, { timeout: 30000 }).catch(() => {});
    res.rows = await page.evaluate(() => [...document.querySelectorAll("div[role=main] tr.zA")].map((r) => ({
      tid: r.querySelector("[data-legacy-thread-id]")?.getAttribute("data-legacy-thread-id"),
      subj: r.querySelector(".bog")?.innerText || "",
      time: r.querySelector(".xW span")?.getAttribute("title") || "",
    })));
    const want = ${JSON.stringify(fetchTids)};
    const ik = await page.evaluate(() => (window.GLOBALS || [])[9]);
    for (const tid of want) {
      const r = await page.fetch("/mail/u/0/?ik=" + ik + "&view=om&th=" + tid, { timeout: 15000 });
      if (r.ok) res.raws[tid] = r.body;
    }
    if (${balances}) {
      const b = {};
      await page.goto("https://www.ysense.com/account-settings#account-summary");
      await page.waitForFunction(() => /Available Balance|Log ?in|Sign ?in/i.test(document.body.innerText), undefined, { timeout: 20000 }).catch(() => {});
      b.ysense = await page.evaluate(() => document.body.innerText.match(/(Lifetime Total|Pending Credits|Available Balance)\\s*\\$[\\d.,]+/g) || []);
      await page.goto("https://panel.co.kr/mypage/activity/saving");
      await page.waitForFunction(() => /잔액 적립금/.test(document.body.innerText), undefined, { timeout: 20000 }).catch(() => {});
      b.embrain = await page.evaluate(() => ({ text: (document.body.innerText.match(/(누적|지급|잔액) 적립금[^\\n]*\\n[^\\n]*\\n\\s*[-\\d,]+원/g) || []), login: /로그인 후 이용/.test(document.body.innerText) }));
      res.balances = b;
    }
  } catch (e) { res.err = String(e.message || e).slice(0, 200); }
  fs.writeFileSync(${JSON.stringify(out)}, JSON.stringify(res));
  await task.finish({ keep: [] });
}
`;
  const f = `${WORK}/round.mjs`;
  fs.writeFileSync(f, script);
  execSync(`ego-browser nodejs < "${f}"`, { stdio: 'pipe', timeout: 180000, shell: 'bash' });
  return readJson(out, { rows: [], raws: {}, err: '결과 파일 없음' });
}

// ── 메일 원문(view=om) → 본문 텍스트 ──
const unent = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
function mailText(om) {
  const pre = om.match(/<pre[^>]*>([\s\S]*?)<\/pre>/);
  const raw = unent(pre ? pre[1] : om);
  const parts = raw.split(/\r?\n--[^\r\n]+\r?\n/);
  let best = '';
  for (const p of parts) {
    const [head, ...rest] = p.split(/\r?\n\r?\n/);
    if (!/content-type:\s*text\/(html|plain)/i.test(head)) continue;
    let body = rest.join('\n\n');
    const cs = (head.match(/charset="?([\w-]+)/i) || [])[1] || 'utf-8';
    let buf;
    if (/transfer-encoding:\s*base64/i.test(head)) buf = Buffer.from(body.replace(/\s+/g, ''), 'base64');
    else if (/quoted-printable/i.test(head)) buf = Buffer.from(body.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
    else buf = Buffer.from(body, 'utf8');
    let text = new TextDecoder(/euc-kr|ks_c/i.test(cs) ? 'euc-kr' : 'utf-8').decode(buf);
    if (/html/i.test(head)) text = unent(text.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '));
    if (text.length > best.length) best = text;
  }
  return best.replace(/\s+/g, ' ');
}

const range = (a, b, u) => (a && b && a !== b ? `${a}~${b}${u}` : `${a || b}${u}`);
function parseInvite(row, text = '') {
  const s = row.subj;
  const no = (s.match(/\[(\d{4,})\]/) || [])[1];
  if (!no) return null;
  const mins = s.match(/소요시간\s*(\d+)분?(?:\s*~\s*(\d+)분)?/);
  const won = s.match(/적립금\s*([\d,]+)원?(?:\s*~\s*([\d,]+)원)?/);
  const dl = text.match(/조사 마감\s*(\d{1,2})월\s*(\d{1,2})일\s*(\(\S+\))?/);
  const off = text.match(/대상이 아닌 경우\s*([\d,]+)\s*~\s*([\d,]+)\s*원/);
  const t = row.time.match(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일.*?(오전|오후)\s*(\d{1,2}):(\d\d)/);
  let got = row.time;
  if (t) { let h = +t[5] % 12 + (t[4] === '오후' ? 12 : 0); got = `${t[2]}/${t[3]} ${String(h).padStart(2, '0')}:${t[6]}`; }
  return {
    no, tid: row.tid, got,
    mins: mins ? range(mins[1], mins[2], '분') : '?',
    won: won ? range(won[1], won[2], '원') : '?',
    deadline: dl ? `${dl[1]}/${dl[2]}${dl[3] ? `(${dl[3].replace(/[()]/g, '').slice(0, 1)})` : ''}` : null,
    deadlineDate: dl ? `${t ? t[1] : new Date().getFullYear()}-${dl[1].padStart(2, '0')}-${dl[2].padStart(2, '0')}` : null,
    offTarget: off ? `${off[1]}~${off[2]}원` : null,
    resend: /다시 보내드리|재참여/.test(text),
    kind: (s.replace(/\[\d+\]\s*/, '').match(/^(.*?)에 참여/) || [])[1] || '조사',
  };
}

function inviteHtml(x, test = false) {
  return [
    `📋 ${test ? '<b>[시험]</b> ' : ''}<b>설문 [${esc(x.no)}]</b> 소요 <b>${esc(x.mins)}</b> · 적립 <b>${esc(x.won)}</b> · 받은 <code>${esc(x.got)}</code>`,
    `${esc(x.kind)}${x.resend ? ' · 재발송(조건 변경)' : ''}${x.deadline ? ` · ⏰ 마감 <b>${esc(x.deadline)}</b>` : ''}${x.offTarget ? ` · 대상 아니어도 ${esc(x.offTarget)}` : ''}`,
    `📬 Gmail에서 <code>${esc(x.no)}</code> 검색 → 「조사 참여하기」 (링크에 개인 패널 ID가 있어 여기엔 안 붙임)`,
  ].join('\n');
}

async function tg(html) {
  if (dryRun) { console.log(html + '\n---'); return; }
  const token = readJson(path.join(VC, 'telegram.json'), {}).token;
  const topics = readJson(path.join(VC, 'telegram_topics.json'), {});
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: topics.chat_id, message_thread_id: topics.topics['쌀먹 보고'], text: html, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  const j = await res.json().catch(() => ({}));
  if (!j.ok) throw new Error(`sendMessage ${res.status} ${String(j.description || '').split(token).join('***')}`);
  console.log('보냄', j.result.message_id);
}

function saveBalances(b) {
  if (!b) return;
  const num = (s) => +(String(s).match(/[\d.,]+$/) || ['0'])[0].replace(/,/g, '');
  const ys = Object.fromEntries((b.ysense || []).map((l) => [l.startsWith('Life') ? 'lifetime' : l.startsWith('Pend') ? 'pending' : 'available', num(l)]));
  const em = b.embrain?.login ? { login: false } : { login: true, ...Object.fromEntries((b.embrain?.text || []).map((l) => [l.startsWith('누적') ? 'total' : l.startsWith('지급') ? 'paid' : 'balance', +(l.match(/([-\d,]+)원\s*$/) || [, '0'])[1].replace(/[^\d]/g, '') || 0])) };
  const prev = readJson(EXTRA, {});
  const at = new Date().toISOString();
  const outJ = { ...prev, ysense: (b.ysense || []).length ? { ...ys, at } : prev.ysense, embrain: { ...em, at } };
  if (!dryRun) fs.writeFileSync(EXTRA, JSON.stringify(outJ, null, 1) + '\n');
  console.log('잔액', JSON.stringify(outJ));
}

async function tick() {
  const st = readJson(STATE, { seen: {}, balancesAt: 0 });
  const wantBal = args.includes('--balances') || Date.now() - (st.balancesAt || 0) > 3 * 3600 * 1000;
  const first = egoRound({ balances: wantBal });
  if (first.err) console.error('ego:', first.err);
  if (wantBal && first.balances) { saveBalances(first.balances); st.balancesAt = Date.now(); }
  const rows = first.rows.filter((r) => r.tid && /\[\d{4,}\]/.test(r.subj));
  const isTest = args.includes('--test');
  const firstRun = !st.init;
  let fresh = isTest ? rows.slice(0, 1) : rows.filter((r) => !st.seen[(r.subj.match(/\[(\d+)\]/) || [])[1]]);
  if (fresh.length) {
    const got = egoRound({ fetchTids: fresh.map((r) => r.tid) });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (const r of fresh.reverse()) {
      const x = parseInvite(r, got.raws[r.tid] ? mailText(got.raws[r.tid]) : '');
      if (!x) continue;
      const expired = x.deadlineDate && new Date(`${x.deadlineDate}T23:59:59`) < today;
      // 첫 실행: 마감 안 지난 것만 알리고 나머지는 본 것으로 처리
      if (isTest || !(firstRun && expired)) await tg(inviteHtml(x, isTest));
      if (!isTest) st.seen[x.no] = x.got;
      await new Promise((res) => setTimeout(res, 1200));
    }
  }
  if (!isTest) { st.init = true; if (!dryRun) fs.writeFileSync(STATE, JSON.stringify(st, null, 1) + '\n'); }
  return fresh.length;
}

if (!loop) await tick();
else for (;;) {
  try { await tick(); } catch (e) { console.error(new Date().toISOString(), String(e.message).slice(0, 300)); }
  await new Promise((r) => setTimeout(r, loop * 1000));
}

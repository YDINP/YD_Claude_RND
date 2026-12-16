// 쌀먹 진행 보고 → 텔레그램 아리스 그룹 「쌀먹 보고」 주제방. 원천은 report-source.mjs.
// 봇 토큰·주제방은 tools/voice-chat/data 에서 읽기만(출력 금지). 봇 프로세스와 무관하게 Bot API 직접 호출.
//   node ssalmeok/dashboard/aris-telegram.mjs            1회
//   node ssalmeok/dashboard/aris-telegram.mjs --loop 120 2분마다 + 21:00 하루 요약(현황판 스크린샷 첨부)
//   --dry-run 보내지 않고 출력 · --test 오늘 줄로 보고서 1건(상태 무시) · --summary 하루 요약 즉시 1건
//   --morning [YYYY-MM-DD] 전날(기본 어제) 정리 리포트 1건 + ssalmeok/reports/daily/날짜.md 저장. --loop 안에선 매일 09:00 자동
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, parseLines, linesReport, dailySummary, morningReport, morningMarkdown, bar, TIMELINE } from './report-source.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VC = process.env.ARIS_VOICE_CHAT || 'D:/park/YD_Claude_RND/tools/voice-chat/data';
const TOKEN = JSON.parse(fs.readFileSync(path.join(VC, 'telegram.json'), 'utf8')).token;
const topics = JSON.parse(fs.readFileSync(path.join(VC, 'telegram_topics.json'), 'utf8'));
const CHAT = topics.chat_id;
const THREAD = topics.topics['쌀먹 보고'];
const STATE = path.join(HERE, '.aris-telegram-state.json');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const loop = args.includes('--loop') ? Number(args[args.indexOf('--loop') + 1] || 120) : 0;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(method, body) {
  for (let t = 0; t < 4; t++) {
    const isForm = body instanceof FormData;
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
      method: 'POST', body: isForm ? body : JSON.stringify(body), headers: isForm ? {} : { 'Content-Type': 'application/json' },
    });
    const j = await res.json().catch(() => ({}));
    if (j.ok) return j.result;
    if (res.status === 429) { await pause(((j.parameters?.retry_after ?? 3) + 1) * 1000); continue; }
    throw new Error(`${method} ${res.status} ${String(j.description || '').split(TOKEN).join('***')}`);
  }
  throw new Error('429 반복');
}

async function sendText(html) {
  if (dryRun) { console.log(html + '\n---'); return; }
  const r = await api('sendMessage', { chat_id: CHAT, message_thread_id: THREAD, text: html, parse_mode: 'HTML', disable_web_page_preview: true });
  console.log('보냄', r.message_id);
}

// 4096자 안에서 블록 단위로 나눠 보낸다(그룹 분당 20건 제한 → 1.2초 간격).
async function sendBlocks(blocks) {
  let buf = '';
  for (const b of blocks) {
    if (buf && (buf + '\n' + b).length > 3900) { await sendText(buf); await pause(1200); buf = ''; }
    buf = buf ? buf + '\n' + b : b;
  }
  if (buf) await sendText(buf);
}

async function sendImages(imgs) {
  for (let i = 0; i < imgs.length; i += 10) {
    const part = imgs.slice(i, i + 10);
    if (dryRun) { part.forEach((x) => console.log(`[사진] ${x.path} — ${x.caption}`)); continue; }
    const form = new FormData();
    form.append('chat_id', String(CHAT));
    form.append('message_thread_id', String(THREAD));
    const media = part.map((x, n) => ({ type: 'photo', media: `attach://p${n}`, caption: x.caption.slice(0, 1000) }));
    part.forEach((x, n) => form.append(`p${n}`, new Blob([fs.readFileSync(x.path)]), path.basename(x.path)));
    if (part.length === 1) {
      form.append('caption', media[0].caption);
      form.append('photo', new Blob([fs.readFileSync(part[0].path)]), path.basename(part[0].path));
      const r = await api('sendPhoto', form); console.log('사진', r.message_id);
    } else {
      form.append('media', JSON.stringify(media));
      const r = await api('sendMediaGroup', form); console.log('사진 묶음', r.length);
    }
    await pause(1500);
  }
}

const balanceLine = (b) => `${b.diff > 0 ? '📈' : b.diff < 0 ? '📉' : '·'} <b>${esc(b.name)}</b> ${b.diff ? hl(esc(b.text)) : esc(b.text)}${b.pct !== null ? `\n   <code>${bar(b.pct)}</code> ${esc(b.goal || '')}` : ''}${b.pending ? ' (확정 전)' : ''}`;
// 숫자 강조: 전→후(+차이)·증감은 굵게, 시각·ETA 는 code
const NUM = String.raw`[+~약]?[₩$]?\d[\d,.]*(?:\s?(?:원|T\/분|T|%|명|건|개|장|P)(?![가-힣]))?`;
const hl = (h) => h
  .replace(new RegExp(`(${NUM})\\s?→\\s?(${NUM})`, 'g'), '<b>$1 → $2</b>')
  .replace(new RegExp(`(?<![\\w>])([+＋]${NUM})`, 'g'), '<b>$1</b>')
  .replace(/(?<![\d:])(~?\d{1,2}:\d[\dx])(?![\d])/g, '<code>$1</code>');
const rowLine = (r) => `${r.mark} <b>${esc(r.title)}</b>${r.line ? `${r.sep}${hl(esc(r.line))}` : ''}${r.merged ? ` <i>(외 ${r.merged}건)</i>` : ''}`;

function headline(r) {
  const rows = r.sections.flatMap((s) => s.rows);
  const cnt = (m) => rows.filter((x) => x.mark === m).length;
  const parts = [`새 소식 ${r.count}건`];
  const done = cnt('✅'), wait = cnt('⏳'), fix = cnt('🔧');
  if (done) parts.push(`완료 ${done}`);
  if (wait) parts.push(`대기 ${wait}`);
  if (fix) parts.push(`손봄 ${fix}`);
  const top = [...r.balances].sort((a, c) => Math.abs(c.diff) - Math.abs(a.diff))[0];
  if (top) parts.push(`${top.name} ${top.text.match(/\(([^)]+)\)$/)?.[1] || ''}`.trim());
  if (r.todo.length) parts.push(`할 일 ${r.todo.length}`);
  return parts.join(' · ');
}

function linesBlocks(r) {
  const out = [`🗂 <b>${esc(r.title)}</b>`, `<i>한 줄 요약:</i> ${hl(esc(headline(r)))}`];
  const money = r.sections.find((s) => s.key === 'money');
  if (r.balances.length || money) {
    out.push('', '💰 <b>적립</b>', ...r.balances.map(balanceLine), ...(money ? money.rows.map(rowLine) : []));
    if (money?.more) out.push(`<i>… 외 ${money.more}건</i>`);
  }
  for (const s of r.sections.filter((s) => s.key !== 'money')) {
    out.push('', `${s.icon} <b>${esc(s.name)}</b>`, ...s.rows.map(rowLine));
    if (s.more) out.push(`<i>… 외 ${s.more}건</i>`);
  }
  if (r.todo.length) out.push('', '⚠️ <b>사용자 할 일</b>', ...r.todo.map((t) => `· ${hl(esc(t))}`));
  return out;
}

function summaryBlocks(r) {
  return [
    `📋 <b>${esc(r.title)}</b>`, esc(r.stats.join(' · ')),
    '', '💰 <b>적립 (전날 대비)</b>', ...r.balances.map(balanceLine),
    ...(r.highlights.length ? ['', '⭐ <b>오늘 주요</b>', ...r.highlights.map((h) => `· ${esc(h)}`)] : []),
    ...(r.games.length ? ['', '🎮 <b>게임 마일스톤</b>', ...r.games.map((g) => `· ${esc(g)}`)] : []),
    ...(r.contest ? ['', `🏆 <b>${esc(r.contest.name)}</b>`, ...r.contest.lines.map(contestLine)] : []),
    '', '⚠️ <b>사용자 할 일</b>', ...r.todo.map((t) => `· ${esc(t)}`),
  ];
}

const contestLine = (l) => (/^[▓░]+ \d+%/.test(l) ? l.replace(/^([▓░]+ \d+%)(.*)$/, (_, b, rest) => `<code>${b}</code>${esc(rest)}`) : /^📅 발표 예정$/.test(l) ? `<i>${esc(l)}</i>` : /^(D-|🎉|✖)/.test(l) ? hl(esc(l)).replace(/^(🎉 입상:|✖ 탈락:)/, '<b>$1</b>') : `· ${hl(esc(l))}`);

function morningBlocks(r) {
  const out = [`🌅 <b>${esc(r.title)}</b>`, `<i>한 줄 총평:</i> ${hl(esc(r.headline))}`];
  for (const sec of r.sections) {
    out.push('', `${sec.icon} <b>${esc(sec.name)}</b>`);
    if (sec.icon === '🏆') { out.push(...sec.lines.map(contestLine)); continue; }
    sec.lines.forEach((l, i) => {
      const b = sec.bars?.[i];
      const name = b?.name && l.startsWith(b.name) ? b.name : '';
      out.push(b && name ? `· <b>${esc(name)}</b> ${hl(esc(l.slice(name.length).trim()))}${b.pct !== null ? `\n   <code>${bar(b.pct)}</code>` : ''}` : `· ${hl(esc(l))}`);
    });
  }
  return out;
}

function saveMorning(r) {
  const dir = path.resolve(HERE, '..', 'reports', 'daily');
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `${r.day}.md`);
  if (!dryRun) fs.writeFileSync(f, morningMarkdown(r) + '\n');
  console.log('저장', f);
}

async function send(r) {
  if (r.kind === 'morning') saveMorning(r);
  await sendBlocks(r.kind === 'summary' ? summaryBlocks(r) : r.kind === 'morning' ? morningBlocks(r) : linesBlocks(r));
  if (r.images.length) { await pause(1200); await sendImages(r.images); }
  await pause(1200);
}

if (args.includes('--test')) {
  const items = parseLines(fs.readFileSync(TIMELINE, 'utf8').split(/\r?\n/)).filter((x) => x.date >= '12/14');
  const prev = {};
  for (const b of JSON.parse(fs.readFileSync(path.join(HERE, 'targets.json'), 'utf8')).balances) prev[b.name] = b.name === 'Freecash' ? 14666 : b.now;
  const rep = linesReport(items, prev);
  rep.title = '[시험] ' + rep.title;
  const img = args[args.indexOf('--test') + 1];
  if (img && !img.startsWith('--')) rep.images.push({ path: path.resolve(img), caption: '[시험] 첨부 확인' });
  await send(rep);
} else if (args.includes('--morning')) {
  const v = args[args.indexOf('--morning') + 1];
  const day = v && /^\d{4}-\d\d-\d\d$/.test(v) ? v : (() => { const y = new Date(Date.now() - 86400000); return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; })();
  await send(morningReport(day, { screenshot: !dryRun, commit: false }));
} else if (args.includes('--summary')) await send(dailySummary(new Date(), { screenshot: !dryRun }));
else await run({ send, state: STATE, loop, dryRun });

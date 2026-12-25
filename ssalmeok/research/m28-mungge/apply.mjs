// 뭉게 정리 적용 (research/59, 2026-12-26). 판정표 posts.csv 를 읽는다.
//   node apply.mjs                      # 무엇이 바뀌는지 목록만 (dry-run)
//   node apply.mjs noindex --apply [--limit 5]
//   node apply.mjs merge|notice|links --apply
//   node apply.mjs verify               # 공개 HTML 의 robots 메타 전수 확인
//   node apply.mjs --revert [noindex|merge|notice|links]   # 생략하면 전부 원래대로
// 원래 값은 backup.json 에 처음 한 번만 적는다. 앱 비밀번호는 Ben_Claude automation/.env 에서 읽고 출력하지 않는다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
const env = {};
for (const l of readFileSync('D:/Projects/Ben_Claude/automation/.env', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
}
const SITE = env.WP_URL.replace(/\/$/, '');
const AUTH = { Authorization: 'Basic ' + Buffer.from(`${env.WP_USER}:${env.WP_APP_PASS}`).toString('base64') };

async function api(path, body) {
  const r = await fetch(`${SITE}/wp-json/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { ...AUTH, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${r.status} ${path} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const get = (type, id) => api(`wp/v2/${type}/${id}?context=edit`);

// 메타는 글 저장 뒤에 써지므로 그 사이 만들어진 WP Super Cache 화면이 옛것일 수 있다 → 단계마다 비운다.
async function purge() {
  const name = '[m28] 캐시 비우기 (관리자 전용)';
  if (!(await api('code-snippets/v1/snippets')).some((s) => s.name === name && s.active)) {
    await api('code-snippets/v1/snippets', { name, scope: 'global', active: true, code:
      "add_action('rest_api_init', function () {\n  register_rest_route('mungge/v1', '/purge-cache', array(\n    'methods' => 'POST',\n" +
      "    'permission_callback' => function () { return current_user_can('manage_options'); },\n" +
      "    'callback' => function () { if (function_exists('wp_cache_clear_cache')) { wp_cache_clear_cache(); return array('ok' => true); } return array('ok' => false); },\n  ));\n});\n" });
  }
  console.log('캐시 비움', (await api('mungge/v1/purge-cache', {})).ok);
}

function csv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const ROWS = csv(readFileSync(join(DIR, 'posts.csv'), 'utf8').replace(/^﻿/, ''));
const row = (id) => ROWS.find((r) => +r.id === id);

// 글이 noindex 되면 빈 목록만 남는 허브 페이지
const HUB_PAGES = { 3235: 'dev', 3234: 'ai', 3240: 'career', 2862: 'series', 3233: 'guide', 2863: 'indie-roadmap' };

const NOINDEX = [
  ...ROWS.filter((r) => ['검색 제외', '비공개 후보'].includes(r['판정'])).map((r) => ({ type: 'posts', id: +r.id, label: r['제목'] })),
  ...Object.entries(HUB_PAGES).map(([id, slug]) => ({ type: 'pages', id: +id, label: `허브 ${slug}` })),
];

// 남길 글로 옮길 소제목(H2) 일부. 값은 옮길 제목에 들어 있는 낱말.
const MERGE = {
  4516: ['국감', '숫자가 뜻'],
  4611: ['수령 나이', '소득공백'],
  5037: ['주말 일자리 5가지'],
  5081: ['거르는 기준', '대응 5단계'],
  4659: ['보험료 재원'],
  4477: ['The 경기패스', '충남'],
  4490: ['개인 간 중고거래'],
  5012: ['고르는 기준 4가지'],
};

const NOTICE_TEXT = '이 글은 AI로 작성했습니다. 제도·금리·요금·일정은 바뀔 수 있으니, 결정하기 전에 본문에 링크한 공식 출처에서 꼭 확인해 주세요. ' +
  '틀린 내용은 <a href="/contact/">문의 페이지</a>로 알려 주세요.';
const NOTICE_RE = /(<p class="mg-ai-note"[^>]*>)[\s\S]*?(<\/p>)/g;
const ABOUT_ID = 3454;
const ABOUT_HOW = `<h2>글을 만드는 방식</h2>
  <p>정직하게 밝힙니다. 뭉게의 글은 <strong>AI로 작성</strong>합니다. 자동 점검으로 본문의 수치와 주장을 인용 출처·웹 검색 결과와 대조하지만,
  <strong>사람이 글마다 검토한 것은 아닙니다.</strong> 2026년 12월 26일부터 새 글은 바로 공개하지 않고 초안으로 저장합니다.</p>
  <p>글에 붙는 <code>TechFlow</code>·<code>LifeFlow</code>는 개인 기자명이 아니라 두 분야를 가르는 <strong>편집 라인 이름</strong>입니다. 모든 글의 책임은 아래 운영자에게 있습니다.</p>
  <p>틀린 내용이 남을 수 있습니다. 발견하시면 <a href="/contact/">알려 주세요</a>. 확인 후 본문을 고칩니다.</p>

  `;

// 계산기 ↔ 남길 글
const CALCS = {
  'year-end-tax-refund-calculator': ['💸 연말정산 환급금 계산기', [4466, 4940, 4591]],
  'card-deduction-calculator': ['💳 신용카드 소득공제 계산기', [4940, 5988, 4554]],
  'pension-tax-credit-calculator': ['🏦 연금저축·IRP 세액공제 계산기', [5980, 5100, 4639]],
  'unemployment-benefit-calculator': ['📄 실업급여 계산기', [4969, 4535, 5960, 4987]],
  'loan-calculator': ['🏠 대출 이자 계산기', [3997, 4541, 4100, 4695]],
  'savings-calculator': ['💰 예·적금 이자 계산기', [5045, 5480, 5952, 5070]],
  'salary-calculator': ['🧾 연봉 실수령액 계산기', [4726, 4635]],
  'subscription-score-calculator': ['🏢 청약 가점 계산기', [4502]],
  'hourly-wage-calculator': ['⏱ 시급 계산기', [4567, 5177]],
  'freelancer-tax-calculator': ['🧮 프리랜서 3.3% 세금 계산기', [5023, 5177, 5590]],
  'gift-tax-calculator': ['🎁 증여세 계산기', [4023]],
  'severance-calculator': ['📦 퇴직금 계산기', [4639, 4535]],
};
const LINK_MARK = 'mg-m28-links';

const BK = join(DIR, 'backup.json');
const backup = existsSync(BK) ? JSON.parse(readFileSync(BK, 'utf8')) : {};
const save = () => writeFileSync(BK, JSON.stringify(backup, null, 1));
// 항목·필드별로 처음 값만 남긴다
function keep(kind, type, id, fields) {
  const k = `${kind}:${type}:${id}`;
  if (!backup[k]) { backup[k] = { kind, type, id, fields }; save(); }
}

function sections(html) {
  const marks = [...html.matchAll(/<h2[^>]*>[\s\S]*?<\/h2>/g)];
  return marks.map((m, i) => {
    let end = marks[i + 1]?.index ?? html.length;
    const tail = html.slice(m.index, end).search(/<!-- mg-|<p class="mg-ai-note"/);
    if (tail > 0) end = m.index + tail;
    return { title: m[0].replace(/<[^>]+>/g, ''), start: m.index, html: html.slice(m.index, end) };
  });
}

async function noindex(apply, limit) {
  let done = 0;
  for (const t of NOINDEX) {
    if (done >= limit) break;
    if (!apply) { console.log(`noindex ${t.type} ${t.id} ${t.label}`); done++; continue; }
    const p = await get(t.type, t.id);
    const meta = p.meta.slim_seo && !Array.isArray(p.meta.slim_seo) ? p.meta.slim_seo : {};
    if (meta.noindex) continue;
    keep('noindex', t.type, t.id, { slim_seo: meta });
    const u = await api(`wp/v2/${t.type}/${t.id}`, { meta: { slim_seo: { ...meta, noindex: true } } });
    if (!u.meta.slim_seo?.noindex) throw new Error(`noindex 안 됨 ${t.id}`);
    if (u.content.raw !== p.content.raw) throw new Error(`본문이 바뀜 ${t.id} — 중단, --revert 확인`);
    done++;
    console.log(`✓ ${t.id} ${p.link}`);
  }
  console.log(`noindex ${apply ? '적용' : '예정'} ${done}건 (대상 ${NOINDEX.length})`);
}

async function merge(apply) {
  const redirects = [];
  for (const [from, words] of Object.entries(MERGE)) {
    const to = +row(+from)['합칠대상id'];
    const a = await get('posts', from);
    const b = await get('posts', to);
    const secs = sections(a.content.raw);
    const moved = words.map((w) => secs.find((s) => s.title.includes(w)));
    if (moved.some((s) => !s)) { console.log(`⚠ ${from}→${to} 소제목을 못 찾아 건너뜀`); continue; }
    console.log(`${from}→${to} 옮길 소제목: ${moved.map((s) => s.title).join(' / ')}`);
    redirects.push([new URL(a.status === 'publish' ? a.link : backup[`merge:posts:${from}`].fields.link).pathname, new URL(b.link).pathname]);
    if (!apply) continue;
    const mark = `<!-- m28-merge:${from} -->`;
    if (!b.content.raw.includes(mark)) {
      keep('merge', 'posts', to, { content: b.content.raw });
      const refs = secs.find((s) => s.title.includes('참고 자료'));
      const links = refs ? [...refs.html.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>[\s\S]*?<\/a>/g)]
        .filter((m) => !b.content.raw.includes(m[1])).map((m) => `<li>${m[0]}</li>`) : [];
      const block = `${mark}\n${moved.map((s) => s.html.trim()).join('\n')}\n` +
        (links.length ? `<p>옮겨 온 내용의 출처</p>\n<ul>${links.join('')}</ul>\n` : '') + `<!-- /m28-merge:${from} -->\n`;
      const at = sections(b.content.raw).find((s) => /결론|정리하면|참고 자료/.test(s.title))?.start ?? b.content.raw.length;
      await api(`wp/v2/posts/${to}`, { content: b.content.raw.slice(0, at) + block + b.content.raw.slice(at) });
    }
    if (a.status === 'publish') {
      keep('merge', 'posts', +from, { status: 'publish', link: a.link });
      await api(`wp/v2/posts/${from}`, { status: 'draft' });
    }
  }
  const code = `// [m28] 합친 글 301 (2026-12-26). 끄면 되돌아간다.\nadd_action('template_redirect', function () {\n  $map = array(\n` +
    redirects.map(([f, t]) => `    '${f}' => '${t}',`).join('\n') +
    `\n  );\n  $path = strtok($_SERVER['REQUEST_URI'], '?');\n  if (isset($map[$path])) { wp_redirect(home_url($map[$path]), 301); exit; }\n}, 1);\n`;
  if (!apply) { console.log(code); return; }
  const name = '[m28] 합친 글 301';
  const old = (await api('code-snippets/v1/snippets')).find((s) => s.name === name);
  const s = await api(`code-snippets/v1/snippets${old ? '/' + old.id : ''}`, { name, code, scope: 'front-end', active: true });
  keep('merge', 'snippet', s.id, {});
  console.log(`301 스니펫 #${s.id} active=${s.active}`);
}

async function notice(apply) {
  let n = 0;
  for (const r of ROWS.filter((r) => r['AI고지'] === '있음')) {
    const p = await get('posts', r.id);
    const next = p.content.raw.replace(NOTICE_RE, `$1${NOTICE_TEXT}$2`);
    if (next === p.content.raw) { if (!p.content.raw.includes(NOTICE_TEXT)) console.log(`⚠ 고지 형식이 달라 건너뜀 ${r.id}`); continue; }
    n++;
    if (!apply) continue;
    keep('notice', 'posts', p.id, { content: p.content.raw });
    await api(`wp/v2/posts/${p.id}`, { content: next });
  }
  const a = await get('pages', ABOUT_ID);
  // 소개 페이지의 «글을 만드는 방식»이 사람 확인처럼 읽히므로 사실대로 바꾼다
  const from = a.content.raw.indexOf('<h2>글을 만드는 방식</h2>');
  const to = a.content.raw.indexOf('<h2>운영</h2>');
  if (from >= 0 && to > from && !a.content.raw.includes(ABOUT_HOW)) {
    console.log(`소개 페이지 «글을 만드는 방식» ${apply ? '교체' : '교체 예정'}`);
    if (apply) {
      keep('notice', 'pages', ABOUT_ID, { content: a.content.raw });
      await api(`wp/v2/pages/${ABOUT_ID}`, { content: a.content.raw.slice(0, from) + ABOUT_HOW + a.content.raw.slice(to) });
    }
  }
  console.log(`AI 고지 ${apply ? '교체' : '예정'} ${n}편`);
}

async function links(apply) {
  const want = new Map(); // postId → [[slug, 이름]]
  for (const [slug, [name, ids]] of Object.entries(CALCS)) {
    for (const id of ids) if (row(id)?.['판정'] === '남김') want.set(id, [...(want.get(id) || []), [slug, name]]);
  }
  const box = (title, items) => `\n<!-- ${LINK_MARK} --><div class="mg-calc-links" style="margin:2.2rem 0 1rem"><p style="font-weight:800;margin:0 0 .6rem">${title}</p><ul>` +
    items.map(([href, text]) => `<li><a href="${href}">${text}</a></li>`).join('') + '</ul></div>\n';
  let n = 0;
  for (const [id, calcs] of want) {
    const p = await get('posts', id);
    const raw = p.content.raw;
    const items = calcs.filter(([slug]) => !raw.includes(`/${slug}/`)).map(([slug, name]) => [`/tools/${slug}/`, name]);
    if (!items.length || raw.includes(LINK_MARK)) continue;
    n++;
    console.log(`글 ${id} ← 계산기 ${items.map((i) => i[0]).join(' ')}`);
    if (!apply) continue;
    keep('links', 'posts', id, { content: raw });
    const at = raw.indexOf('<p class="mg-ai-note"');
    const next = at < 0 ? raw + box('🧮 이 글과 함께 쓰는 계산기', items) : raw.slice(0, at) + box('🧮 이 글과 함께 쓰는 계산기', items) + raw.slice(at);
    await api(`wp/v2/posts/${id}`, { content: next });
  }
  const pages = await api('wp/v2/pages?per_page=100&context=edit');
  for (const [slug, [, ids]] of Object.entries(CALCS)) {
    const pg = pages.find((p) => p.slug === slug);
    if (!pg || pg.content.raw.includes(LINK_MARK)) continue;
    const items = ids.filter((id) => row(id)?.['판정'] === '남김')
      .map((id) => [new URL(row(id).URL).pathname, row(id)['제목']])
      .filter(([href]) => !pg.content.raw.includes(href)).slice(0, 3);
    if (!items.length) continue;
    n++;
    console.log(`계산기 ${slug} ← 글 ${items.length}편`);
    if (!apply) continue;
    keep('links', 'pages', pg.id, { content: pg.content.raw });
    const u = await api(`wp/v2/pages/${pg.id}`, { content: pg.content.raw + box('📚 함께 읽으면 좋은 글', items) });
    if (!u.content.raw.startsWith(pg.content.raw.trimEnd())) {
      await api(`wp/v2/pages/${pg.id}`, { content: pg.content.raw });
      throw new Error(`계산기 본문이 변형돼 되돌림: ${slug}`);
    }
  }
  console.log(`내부 링크 ${apply ? '적용' : '예정'} ${n}곳`);
}

// 뒤에 적용한 것부터 되돌린다(같은 글의 본문을 여러 단계가 고친다)
async function revert(only) {
  for (const [k, b] of Object.entries(backup).reverse()) {
    if (only && b.kind !== only) continue;
    if (b.type === 'snippet') await api(`code-snippets/v1/snippets/${b.id}`, { active: false });
    else {
      const body = {};
      if (b.fields.slim_seo) body.meta = { slim_seo: { ...b.fields.slim_seo, noindex: false } };
      if (b.fields.content !== undefined) body.content = b.fields.content;
      if (b.fields.status) body.status = b.fields.status;
      await api(`wp/v2/${b.type}/${b.id}`, body);
    }
    delete backup[k];
    save();
    console.log(`↩ ${k}`);
  }
}

async function verify() {
  const targets = new Set(NOINDEX.map((t) => t.id));
  const all = [];
  for (const type of ['posts', 'pages']) {
    for (let page = 1; page <= 10; page++) {
      const list = await api(`wp/v2/${type}?per_page=100&page=${page}&status=publish&_fields=id,link,slug`).catch(() => []);
      all.push(...list.map((p) => ({ ...p, type })));
      if (list.length < 100) break;
    }
  }
  const bad = [];
  let off = 0, on = 0;
  for (let i = 0; i < all.length; i += 6) {
    await Promise.all(all.slice(i, i + 6).map(async (p) => {
      const res = await fetch(p.link);
      const html = await res.text();
      const robots = (html.match(/<meta name=['"]robots['"][^>]*>/g) || []).join(' ');
      const hidden = /noindex/.test(robots);
      hidden ? off++ : on++;
      const r = row(p.id);
      if (res.status !== 200) bad.push(`HTTP ${res.status} ${p.id} ${p.link}`);
      else if (targets.has(p.id) && !hidden) bad.push(`아직 색인 ${p.id} ${p.link}`);
      else if (hidden && !targets.has(p.id) && r && ['남김', '합침', '합침(보류)'].includes(r['판정'])) bad.push(`남길 글이 noindex ${p.id} ${p.link}`);
      else if (hidden && p.type === 'pages' && !targets.has(p.id)) bad.push(`(참고) noindex 페이지 ${p.id} ${p.slug}`);
    }));
  }
  console.log(`확인 ${all.length}쪽: noindex ${off} · index ${on} · 문제 ${bad.length}`);
  console.log(bad.join('\n'));
}

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const li = args.indexOf('--limit');
const LIMIT = li >= 0 ? +args[li + 1] : Infinity;
const cmd = args.find((a) => ['noindex', 'merge', 'notice', 'links', 'verify', 'purge'].includes(a));

if (args.includes('--revert')) { await revert(cmd); await purge(); }
else if (cmd === 'verify') await verify();
else if (cmd === 'purge') await purge();
else {
  const run = { noindex: () => noindex(APPLY, LIMIT), merge: () => merge(APPLY), notice: () => notice(APPLY), links: () => links(APPLY) };
  if (APPLY && !cmd) throw new Error('--apply 는 noindex|merge|notice|links 중 하나를 같이 적는다');
  for (const c of cmd ? [cmd] : Object.keys(run)) await run[c]();
  if (APPLY) await purge();
}

// m31-2: 첫인상 정리 (2026-12-26, research/59 A안 «생활·돈 + 계산기»). 원래 값은 backup.json «front:*».
//   node front.mjs            # 미리보기
//   node front.mjs --apply
//   node revert.mjs front     # 되돌리기 (새 메뉴는 남기고 primary 자리만 옛 메뉴 18로)
// 개인정보처리방침·문의 페이지는 건드리지 않는다.
import { api, get, keep, purge } from './wp.mjs';

const APPLY = process.argv.includes('--apply');
const CAT = { finance: 13, lifestyle: 11, education: 12, ai: 6, dev: 4 };
const FRONT_ID = 1761, ABOUT_ID = 3454, HERO_SNIPPET = 7, OLD_MENU = 18;
const TOOLS = 36; // /tools/ 에 걸린 계산기·도구 수 (12-26 실측)
const PICKS = [4940, 4535, 4959, 5070, 4726]; // 남김 판정 + 계산기와 이어진 글

const rep = (h, a, b) => { if (!h.includes(a)) throw new Error(`못 찾음: ${a.slice(0, 50)}`); return h.replace(a, b); };
const reRep = (h, re, b) => { if (!re.test(h)) throw new Error(`못 찾음: ${re}`); return h.replace(re, b); };
const log = (...a) => console.log(APPLY ? '✓' : '·', ...a);

// ① AI·Dev 카테고리 목록: 검색 제외 + 사실대로 쓴 설명
const CAT_DESC = {
  ai: 'AI 서비스 소식과 사용법을 다뤘던 예전 글 모음입니다. 뭉게는 지금 생활 속 돈 제도와 계산기를 중심으로 쓰고 있어, 이 분류에는 새 글을 거의 올리지 않습니다.',
  dev: '개발 도구와 배포에 관해 썼던 예전 글 모음입니다. 뭉게는 지금 생활 속 돈 제도와 계산기를 중심으로 쓰고 있어, 이 분류에는 새 글을 거의 올리지 않습니다.',
};
for (const slug of ['ai', 'dev']) {
  const c = await api(`wp/v2/categories/${CAT[slug]}?context=edit`);
  const meta = c.meta.slim_seo && !Array.isArray(c.meta.slim_seo) ? c.meta.slim_seo : {};
  if (meta.noindex && c.description === CAT_DESC[slug]) continue;
  log(`카테고리 ${slug} noindex + 설명`);
  if (!APPLY) continue;
  keep('front', 'categories', c.id, { description: c.description, meta: { slim_seo: c.meta.slim_seo && !Array.isArray(c.meta.slim_seo) ? c.meta.slim_seo : { noindex: false } } });
  const u = await api(`wp/v2/categories/${c.id}`, { description: CAT_DESC[slug], meta: { slim_seo: { ...meta, noindex: true } } });
  if (!u.meta.slim_seo?.noindex) throw new Error(`카테고리 noindex 안 됨 ${slug}`);
}

// ② 메뉴: 새 메뉴를 만들어 primary 자리에 건다. 옛 메뉴 18 은 그대로 둔다.
const menus = await api('wp/v2/menus?context=edit');
let menu = menus.find((m) => m.name === '생활·돈 (m31)');
if (!menu?.locations?.includes('primary')) {
  log('메뉴 «생활·돈 (m31)»을 primary 에 연결 (홈·재테크·생활·계산기·소개)');
  if (APPLY) {
    const old = menus.find((m) => m.id === OLD_MENU);
    keep('front', 'menus', OLD_MENU, { locations: old.locations });
    if (!menu) {
      menu = await api('wp/v2/menus', { name: '생활·돈 (m31)' });
      const items = [
        { title: '홈', url: 'https://mungge.com/', type: 'custom' },
        { title: '재테크', type: 'taxonomy', object: 'category', object_id: CAT.finance },
        { title: '생활', type: 'taxonomy', object: 'category', object_id: CAT.lifestyle },
        { title: '계산기', url: 'https://mungge.com/tools/', type: 'custom' },
        { title: '소개', url: 'https://mungge.com/about/', type: 'custom' },
      ];
      for (const [i, it] of items.entries()) await api('wp/v2/menu-items', { ...it, menus: menu.id, menu_order: i + 1, status: 'publish' });
    }
    await api(`wp/v2/menus/${menu.id}`, { locations: ['primary'] });
  }
}

// ③ 홈 히어로 숏코드: «오늘의 픽»을 생활·돈 글에서만, 부문 목록도 생활·돈·계산기로
const sn = await api(`code-snippets/v1/snippets/${HERO_SNIPPET}`);
if (!sn.code.includes('[m31]')) {
  let code = sn.code;
  code = rep(code, "        'no_found_rows'       => true,\n    ));", `        'no_found_rows'       => true,\n        'category__in'        => array(${CAT.finance}, ${CAT.lifestyle}, ${CAT.education}), // [m31] 생활·돈 글만\n    ));`);
  code = rep(code, '>오늘의 픽', '>새 글');
  code = rep(code, '<span>에디터 추천</span>', '<span>생활·돈</span>');
  code = reRep(code, /\$cats = array\([\s\S]*?\n    \);/, `$cats = array( // [m31] 생활·돈 + 계산기
        array('finance',   '재테크', 'https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/finance/'),
        array('lifestyle', '생활',   'https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/lifestyle/'),
        array('education', '배움',   'https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/education/'),
        array('tools',     '계산기', 'https://mungge.com/tools/'),
    );`);
  code = rep(code, '        $cnt  = $term ? intval($term->count) : 0;', `        $cnt  = $cc[0] === 'tools' ? ${TOOLS} : ($term ? intval($term->count) : 0);`);
  log('히어로 숏코드 #7 (생활·돈 글만, 부문 = 재테크·생활·배움·계산기)');
  if (APPLY) {
    keep('front', 'code-snippets/v1/snippets', HERO_SNIPPET, { code: sn.code });
    const u = await api(`code-snippets/v1/snippets/${HERO_SNIPPET}`, { code });
    if (!u.active || u.code !== code) throw new Error('히어로 스니펫 저장 확인 실패');
  }
}

// ④ 홈 본문: 인기 글 → 생활·돈 글, 기기 쿠팡 추천 빼기, 카테고리 칩, 최신 글 범위, 뉴스레터 문구
const front = await get('pages', FRONT_ID);
if (!front.content.raw.includes('m31-picks')) {
  let h = front.content.raw;
  const picks = [];
  for (const id of PICKS) {
    const p = await get('posts', id);
    if (p.status !== 'publish') throw new Error(`추천 글이 공개 상태가 아님 ${id}`);
    picks.push(`      <li class="mg-rank"><a href="${p.link}"><span class="mg-rank__n">${picks.length + 1}</span><span class="mg-rank__b"><span class="mg-rank__cat">생활·돈</span><span class="mg-rank__t">${p.title.raw}</span></span></a></li>`);
  }
  h = reRep(h, /    <h3>🔥 인기 글<\/h3>\n    <ol class="mg-ranks">[\s\S]*?<\/ol>/, `    <h3>📌 먼저 보면 좋은 글</h3><!-- m31-picks -->\n    <ol class="mg-ranks">\n${picks.join('\n')}\n    </ol>`);
  h = reRep(h, /  <div class="mg-panel mg-panel--shop">[\s\S]*?<\/div>\n    <p class="mg-partners-note">[^<]*<\/p>\n  <\/div>\n/, '');
  const chip = (href, name, n) => `<a href="${href}">${name}<span>${n}</span></a>`;
  h = reRep(h, /<h3># 카테고리<\/h3>\n    <div class="mg-chips">[\s\S]*?<\/div>/, '<h3># 분류</h3>\n    <div class="mg-chips">' + [
    chip('https://mungge.com/tools/', '계산기', TOOLS),
    chip('https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/finance/', '재테크', '·'),
    chip('https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/lifestyle/', '생활', '·'),
    chip('https://mungge.com/category/%ec%83%9d%ed%99%9c%c2%b7%ec%9e%ac%ed%85%8c%ed%81%ac/education/', '배움', '·'),
  ].join('') + '</div>');
  h = rep(h, '<!-- wp:latest-posts {"postsToShow":12,', `<!-- wp:latest-posts {"categories":[{"id":${CAT.finance},"value":"finance"},{"id":${CAT.lifestyle},"value":"lifestyle"},{"id":${CAT.education},"value":"education"}],"postsToShow":12,`);
  h = rep(h, '<h2>놓치면 손해인 정보만, 매일 아침</h2>', '<h2>생활 돈 제도가 바뀌면 알려 드립니다</h2>');
  h = rep(h, '<p>테크·개발과 생활·재테크 큐레이션을 이메일로. 광고 없이 핵심만.</p>', '<p>새 글이 공개될 때만 이메일로 보내 드립니다. 광고 없이 핵심만.</p>');
  log('홈 본문 (인기 글 → 먼저 보면 좋은 글, 기기 추천 상품 패널 제거, 분류 칩, 최신 글은 생활·돈만, 뉴스레터 문구)');
  if (APPLY) {
    keep('front', 'pages', FRONT_ID, { content: front.content.raw });
    await api(`wp/v2/pages/${FRONT_ID}`, { content: h });
  }
}

// ⑤ 소개 페이지 앞부분 (m28 이 바꾼 «글을 만드는 방식» 이하는 그대로)
const about = await get('pages', ABOUT_ID);
const INTRO_FROM = about.content.raw.indexOf('<div class="mg-about">');
const INTRO_TO = about.content.raw.indexOf('<h2>글을 만드는 방식</h2>');
const INTRO = `<div class="mg-about">
  <p>뭉게(mungge.com)는 <strong>한국 생활 속 돈 제도</strong>(연말정산·세금, 정부 지원금·수당, 대출·예금 금리, 공공요금)를 정리하고,
  <strong>직접 만든 계산기</strong>로 내 경우를 바로 따져 볼 수 있게 하는 곳입니다.
  제도가 바뀌면 <em>“그래서 나한테 얼마가 달라지나”</em>를 계산기와 함께 보여 주는 것을 목표로 합니다.</p>

  <h2>다루는 주제</h2>
  <ul>
    <li><strong>생활·돈 제도</strong> — 연말정산과 세금, 정부 지원금·수당, 대출·예금, 공공요금</li>
    <li><strong><a href="/tools/">계산기·도구</a></strong> — 연봉 실수령액·퇴직금·실업급여·전기요금 등 직접 만든 계산기·도구 ${TOOLS}종</li>
    <li><strong>지난 글</strong> — 예전에 쓴 개발·AI·게임·여행 글은 기록으로 남겨 두었습니다. 새 글은 위 두 주제로만 씁니다.</li>
  </ul>

  `;
if (INTRO_FROM >= 0 && INTRO_TO > INTRO_FROM && !about.content.raw.includes('한국 생활 속 돈 제도')) {
  log('소개 페이지 앞부분 (한 문장 소개·다루는 주제)');
  if (APPLY) {
    keep('front', 'pages', ABOUT_ID, { content: about.content.raw });
    await api(`wp/v2/pages/${ABOUT_ID}`, { content: about.content.raw.slice(0, INTRO_FROM) + INTRO + about.content.raw.slice(INTRO_TO) });
  }
}

// ⑥ 사이트 한 줄 설명(태그라인)
const st = await api('wp/v2/settings');
const TAGLINE = '생활 돈 제도와 계산기';
if (st.description !== TAGLINE) {
  log(`사이트 설명 «${st.description}» → «${TAGLINE}»`);
  if (APPLY) {
    keep('front', 'settings', 'site', { description: st.description });
    await api('wp/v2/settings', { description: TAGLINE });
  }
}

// ⑦ 홈 메타 설명(스니펫 #9)
const s9 = await api('code-snippets/v1/snippets/9');
const OLD_DESC = 'AI·게임 개발부터 지원금·절약까지, 테크와 재테크 정보를 매일 쉽게 정리합니다.';
const NEW_DESC = '연말정산·지원금·대출 같은 생활 속 돈 제도를 정리하고, 직접 만든 계산기로 내 경우를 바로 따져 봅니다.';
if (s9.code.includes(OLD_DESC)) {
  log('홈 메타 설명 스니펫 #9');
  if (APPLY) {
    keep('front', 'code-snippets/v1/snippets', 9, { code: s9.code });
    await api('code-snippets/v1/snippets/9', { code: s9.code.split(OLD_DESC).join(NEW_DESC) });
  }
}

if (APPLY) await purge();

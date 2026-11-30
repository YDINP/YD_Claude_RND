// reports/핫딜_TOP50_YYYYMMDD.md 의 표에서 상위 30개를 #핫딜 에 올린다.
// 카드는 분류별(먹거리 / 전자·게임 / 생활·뷰티 / 패션·기타)로 나누고, 분류 안에서는 순위 순.
// 사용: node post-hotdeal.mjs [YYYYMMDD] [--dry-run] [--edit]   (요약은 채널, 전체는 스레드)
//   --edit : 이미 올린 그날 글과 스레드를 지우고 새 형식으로 다시 올린다.
import fs from 'node:fs';
import path from 'node:path';
import { api, HERE, loadState, saveState } from './lib.mjs';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const edit = args.includes('--edit');
const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
const day = args.find((a) => /^\d{8}$/.test(a)) ?? kst;
const file = path.join(HERE, '..', '..', 'reports', `핫딜_TOP50_${day}.md`);
if (!fs.existsSync(file)) { console.error('없음:', file); process.exit(1); }

const md = fs.readFileSync(file, 'utf8');
const rows = md.slice(md.indexOf('## TOP 50')).split(/\r?\n/)
  .filter((l) => /^\|\s*\d+\s*\|/.test(l))
  .map((l) => {
    const c = l.split('|').slice(1, -1).map((s) => s.trim());
    return { rank: +c[0], name: c[1].replace(/\s*\((네이버멤버십|네멤)\)/, ''), price: c[2], shop: c[3], url: c[5], memo: c[6] ?? '' };
  })
  .sort((a, b) => a.rank - b.rank).slice(0, 30);
if (rows.length < 30) console.warn(`주의: ${rows.length}개만 읽힘`);

// ── 분류 ──
const GROUPS = [
  { key: 'tech', label: '🎮 전자·게임', color: 0x5b8def, re: /PS5|닌텐도|스위치|스팀|게임|아이폰|갤럭시|배터리|충전|mAh|헤드폰|이어폰|버즈|SSD|하드|모니터|노트북|키보드|마우스|TV|OLED|USB|그래픽|CPU|라이젠|인텔|AMD|라데온|RTX|GPU|완본체|스피커|태블릿|워치|캡쳐보드|캡처보드|로봇청소기|청소기|알뜰폰|요금제|팰월드|붉은사막|듀얼센스|젠하이저|소니|레이저|로지텍|카메라|액션캠|드라이기|호그와트|에어팟|멀티탭|필름|확장팩|에디션|젤다|콜 오브|스피릿|험블|피그마|PC/i },
  { key: 'living', label: '🧴 생활·뷰티', color: 0x2fb38a, re: /폼 |폼$|샴푸|린스|세제|섬유유연|휴지|물티슈|치약|칫솔|로션|크림|에센스|마스크|향수|EDT|EDP|니베아|핸드워시|바디|면도|생리대|기저귀|청소|키친타월|화장지|타월|뱀부|뷰티바|비누|도브|수세미|장갑|칼블럭|프라이팬|냄비|아이스박스|스프레이|클렌징|토닉|티슈|팸퍼스|비데|강아지|고양이|사료/ },
  { key: 'fashion', label: '👟 패션·기타', color: 0xa17bf2, re: /나이키|아디다스|리복|뉴발란스|컨버스|운동화|신발|자켓|패딩|티셔츠|바지|머플러|캐시미어|양말|삭스|가방|금액권|상품권|기프티콘|푸마|스니커즈|클로그|팬츠|슬랙스|도서|항공권|숙소|호텔/ },
];
const FOOD = { key: 'food', label: '🍜 먹거리', color: 0xf08c3a, re: /국내산|국산|\d\s*((kg|g|ml|mL|L)\b|개|팩|박스|페트|입)|캔|개입|김치|배추|과자|칩|초콜릿|주스|콜라|사이다|탄산|생수|음료|라면|볶음밥|돈까스|삼겹|한우|한돈|돼지|소고기|닭|연어|오징어|어묵|육개장|약과|토마토|떡볶이|샌드위치|찌개|국밥|치즈|배스킨|아이스크림|요맘때|커피|우유|호빵|파이|웨하스|민티아|쌈채소|메추리|동치미|애사비|비타500|매실|간식|도시락|아워홈/ };
// 먹거리 표현이 없는 것은 먹거리로 몰지 않고 패션·기타로
// 다른 분류 낱말(크림·바·5g 등)에 먼저 걸리기 쉬운 확실한 먹거리는 맨 앞에서 거른다
const SURE_FOOD = /아이스크림|버거|피자|치킨|계란|달걀|도시락김|과자|초콜릿|커피/;
const groupOf = (r) => (SURE_FOOD.test(r.name) ? FOOD : GROUPS.find((g) => g.re.test(r.name)) ?? (FOOD.re.test(r.name) ? FOOD : GROUPS[2]));

// ── 한 줄 다듬기 ──
const esc = (s) => s.replace(/([*_~`|\[\]])/g, '\\$1');
function priceParts(p) {
  const m = p.match(/^([^()]+?)\s*(?:\((.+)\))?$/);
  const amount = (m?.[1] ?? p).trim();
  const ship = (m?.[2] ?? '').trim().replace(/무배|무료/g, '무료배송').replace(/네멤/g, '네이버멤버십');
  return { amount, ship };
}
function extras(memo) {
  const out = [];
  const unit = memo.match(/(개당|캔당|병당|팩당|봉당|장당|롤당|포당)\s*약?\s*[\d,]+원/);
  if (unit) out.push(unit[0].replace(/\s*약\s*/, ' 약 '));
  if (/해외직구/.test(memo)) out.push('⚠️ 해외직구');
  if (/소비기한/.test(memo)) out.push('⚠️ 소비기한 임박');
  if (/리셀/.test(memo)) out.push('⚠️ 리셀가');
  if (/매장/.test(memo)) out.push('⚠️ 매장 행사일 수 있음');
  return out;
}
const badge = (n) => ['🥇', '🥈', '🥉'][n - 1] ?? `\`${String(n).padStart(2, '0')}\``;
function line(r) {
  const { amount, ship } = priceParts(r.price);
  const meta = [`**${esc(amount)}**`, ship && esc(ship), esc(r.shop), ...extras(r.memo)].filter(Boolean).join(' · ');
  return `${badge(r.rank)} [${esc(r.name)}](${r.url})\n　${meta}`;
}

// ── 카드 조립 ──
const d = `${+day.slice(4, 6)}월 ${+day.slice(6, 8)}일`;
const order = [FOOD, ...GROUPS];
const buckets = order.map((g) => ({ g, items: rows.filter((r) => groupOf(r).key === g.key) })).filter((b) => b.items.length);

// 채널에는 제목 한 장만 보이고(접힌 상태), 전체 30개는 스레드 안에 분류별로 펼쳐 둔다.
const counts = buckets.map(({ g, items }) => `${g.label} ${items.length}`).join('　');
const summary = {
  title: `🔥 ${d} 핫딜 TOP 30`,
  description: `📂 **아래 스레드를 누르면 전체 30개가 펼쳐집니다**\n-# ${counts}`,
  color: 0xff5a36,
};
const cards = buckets.map(({ g, items }, i) => ({
  title: `${g.label} (${items.length})`,
  description: (i === 0 ? '-# 커뮤니티(펨코·루리웹·퀘이사존 등) 추천순 · 상품명을 누르면 원글로 갑니다\n\n' : '') + items.map(line).join('\n\n'),
  color: g.color,
  footer: i === buckets.length - 1 ? { text: '가격·재고는 금방 바뀝니다. 사기 전에 원글에서 꼭 확인하세요.' } : undefined,
}));

const over = [summary, ...cards].find((e) => e.description.length > 4096);
console.log(`${day}: ${rows.length}개 · 요약 1장 + 스레드 카드 ${cards.length}장 (${counts})`);
if (over) { console.error('글자 수 초과:', over.title); process.exit(1); }
if (dry) { console.log(summary.description); process.exit(0); }

const state = loadState();
const key = `hotdeal:${day}`;
const ch = state.channels.hotdeal;
if (state.posted[key]) {
  if (!edit) { console.log('이미 올림:', key, '(다시 올리려면 --edit)'); process.exit(0); }
  // 형식이 바뀌었을 수 있으니 옛 글(과 스레드)을 지우고 새로 올린다
  await api('DELETE', `/channels/${ch}/messages/${state.posted[key]}`).catch((e) => console.warn('옛 글 삭제 실패', e.message));
  if (state.posted[`${key}:thread`]) await api('DELETE', `/channels/${state.posted[`${key}:thread`]}`).catch(() => {});
}
const msg = await api('POST', `/channels/${ch}/messages`, { embeds: [summary], allowed_mentions: { parse: [] } });
const thread = await api('POST', `/channels/${ch}/messages/${msg.id}/threads`, { name: `📂 ${+day.slice(4, 6)}/${+day.slice(6, 8)} 전체 30개 펼쳐 보기`, auto_archive_duration: 1440 });
for (const c of cards) await api('POST', `/channels/${thread.id}/messages`, { embeds: [c], allowed_mentions: { parse: [] } });
state.posted[key] = msg.id;
state.posted[`${key}:thread`] = thread.id;
saveState(state);
console.log('게시 완료', msg.id, '스레드', thread.id);

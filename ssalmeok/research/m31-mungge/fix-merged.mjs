// m31-1: m28 이 합친 글 8편 손질 (2026-12-26). 원래 본문은 backup.json 에 «merged:posts:<id>» 로 남는다.
//   node fix-merged.mjs            # 무엇이 바뀌는지 (dry-run)
//   node fix-merged.mjs --apply
//   node revert.mjs merged         # 되돌리기
import { api, get, keep, purge } from './wp.mjs';

const SRC = (href, text) => `<li><a href="${href}">${text}</a></li>`;
const dropLi = (part) => (html) => html.replace(new RegExp(`<li[^>]*><a href="[^"]*${part}[^"]*"[^>]*>[\\s\\S]*?</a></li>`, 'g'), '');
const rep = (a, b) => (html) => {
  if (!html.includes(a)) throw new Error(`못 찾음: ${a.slice(0, 60)}`);
  return html.replace(a, b);
};
// 합친 뒤 301 로 자기 자신에게 돌아오는 «함께 읽으면» 링크와, 그 때문에 빈 상자를 지운다
const dropSelfLink = (slug) => (html) => {
  let h = dropLi(slug)(html);
  h = h.replace(/<!-- mg-fix-1220:orphan --><div class="mg-orphan-links"[^>]*><p[^>]*>[^<]*<\/p><ul[^>]*><\/ul><\/div>\n?/g, '');
  return h;
};

const EDITS = {
  4666: [
    rep('The 경기패스는 K-패스를 기반으로 한 경기도 추가 환급 정책입니다.', 'The 경기패스는 K-패스(지금 이름 모두의카드)를 바탕으로 한 경기도 추가 환급 정책입니다.'),
    rep('즉 경기도민은 \'경기패스 카드\'를 따로 찾을 필요 없이 K-패스 절차만 밟으면 됩니다.', '즉 경기도민은 \'경기패스 카드\'를 따로 찾을 필요 없이 위의 모두의카드 신청 3단계만 밟으면 됩니다.'),
    rep('충남 교통비 지원 안내 기준 절차는 다음과 같습니다.', '2025년 1월 1일부터 버스 기본요금을 하루 3회까지 0원으로 결제하는 방식으로 바뀌었습니다. 충남 교통비 지원 누리집 기준 절차는 다음과 같습니다.'),
    dropLi('wis.seoul.go.kr'),
    dropLi('guro.go.kr'),
    rep(SRC('https://transport.chungnam.go.kr/intro/guide.do', '알뜰교통카드 신청'),
      SRC('https://transport.chungnam.go.kr/intro/guide.do', '충남 교통비 지원 — 어린이·청소년 이용안내') + SRC('https://transport.chungnam.go.kr/intro/new.do', '충남 교통비 지원 — 지원방식 변경(2025년 1월부터)')),
    dropSelfLink('2026-10-06-finance-transit-card-2026-k-pass'),
  ],
  4940: [
    rep('카드 결제 길이 열리면 이 지출도 카드 매출로 잡힐 수 있어 보이지만, ', '카드 결제 길이 열리면 이 지출도 카드 사용액으로 잡힐 수 있습니다. 다만 '),
    rep(' 지정 사실과 공제 반영은 별개이므로 단정하지 않는 것이 맞습니다.', ''),
    dropLi('fsc.go.kr/no010101/75101'),
    dropLi('ccrs.or.kr'),
  ],
  4959: [
    // 국감 단락이 «가장 추천하는 서비스»(맺음말) 뒤에 붙어 있어 그 앞으로 옮긴다
    (html) => {
      const s = html.indexOf('<!-- m28-merge:4516 -->');
      const endMark = '<!-- /m28-merge:4516 -->';
      const e = html.indexOf(endMark) + endMark.length;
      const at = html.indexOf('<h2>가장 추천하는 서비스</h2>');
      if (s < 0 || e < s || at < 0 || at > s) throw new Error('4959 위치 못 찾음');
      const block = html.slice(s, e).replace(/\n?$/, '\n');
      return html.slice(0, at) + block + html.slice(at, s) + html.slice(e).replace(/^\n/, '');
    },
    // 주택연금 월 지급금은 대출이라 연금 소득처럼 건보료가 바뀌는 항목이 아니다 → 틀릴 수 있는 항목을 뺀다
    (html) => html.replace(/<li><strong>다른 비용<\/strong>:[\s\S]*?<\/li>/, ''),
    rep('<h3>가입 전 체크포인트 5가지</h3>', '<h3>가입 전 체크포인트 4가지</h3>'),
  ],
  4948: [
    rep('<p>이 조항이 적용되는 사람은 ', '<p>헌법재판소는 2026년 10월 22일, 퇴직연금 지급 개시 연령을 단계적으로 늦춘 공무원연금법 부칙 조항에 대한 헌법소원을 재판관 4대4 의견으로 기각했습니다. 위헌 결정에 필요한 6명에 못 미쳐 이 조항은 그대로 유지됩니다. 이 조항이 적용되는 사람은 '),
    rep('<p>헌재 합헌 의견은 <strong>10년 이상 재직자는 감액을 감수하고 연금을 앞당겨 받는 조기퇴직연금</strong>을 쓸 수 있다는 점을 판단 근거로 들었습니다.',
      '<p>합헌 의견을 낸 재판관들은 <strong>10년 이상 재직자는 감액을 감수하고 연금을 앞당겨 받는 조기퇴직연금</strong>을 쓸 수 있다는 점을 판단 근거로 들었습니다. 같은 기사에 따르면 조기퇴직연금은 최대 5년 앞당겨 받는 대신 지급액이 최대 25%까지 줄고, 이 감액은 평생 이어집니다.'),
    (html) => html.replace(/<p>재취업을 준비한다면 공단의 은퇴 지원도 살펴볼 만합니다\.[\s\S]*?<\/p>\n?/, ''),
    dropLi('namu.wiki'),
    dropLi('mce.re.kr'),
    dropSelfLink('2026-10-27-finance-government-employees-pension'),
  ],
  4439: [
    rep(' 공공자금관리기금 차입금 7.7조 원을 고려하면 실적립금은 마이너스 6조 원입니다.', ''),
    rep('보험료 개편 논의가 나온 배경은 재정입니다.', '고용노동부는 2026년 9월 1일 «고용보험 제도개편 방안»을 발표했습니다. 아직 법을 고치기 전인 정부 계획입니다. 개편이 나온 배경은 재정입니다.'),
    dropLi('policyNewsView.do?newsId=148975325'),
    dropLi('news_seq=19560'),
    (html) => html.replace(/<li><a href="https:\/\/www\.moel\.go\.kr\/news\/enews\/report\/enewsView\.do\?news_seq=18736"[^>]*>[\s\S]*?<\/a><\/li>/,
      SRC('https://www.moel.go.kr/news/cardinfo/view.do?bbs_seq=20260900838', '고용보험 제도개편 방안 (고용노동부 카드뉴스, 2026-09)') +
      SRC('https://m.etnews.com/20260901000131', '실업급여 월 198만→170만원…고용보험료 1.8→2.0% 오른다 (전자신문, 2026-09-01)')),
  ],
  5070: [
    rep('<h2>조건 없이 이자 주는 곳, 고르는 기준 4가지</h2>', '<h2>파킹통장 고르는 기준 4가지</h2>'),
    rep(' 2026년 9월 비즈워치 기사 제목이 "얼마 넣어야 연 8% 받나"였듯, 높은 금리는 금액 조건과 묶여 있는 경우가 많습니다.', ' 높은 금리는 금액 조건과 묶여 있는 경우가 많습니다.'),
    rep(' 돈이 크다면 케이뱅크 플러스박스처럼 큰 금액 구간에 더 높은 금리를 주는 구조가 맞습니다.', ' 넣을 돈이 크다면 위 표에서 금리가 붙는 한도부터 비교하세요.'),
    rep('매일 받은 이자가 다시 원금에 더해지니 일 복리 효과도 기대할 수 있습니다.', '매일 받은 이자를 그대로 두면 다음 날 원금에 더해집니다.'),
    dropSelfLink('2026-11-29-finance-parking-account-recommendation'),
  ],
  5177: [
    rep('<p>시사캐스트 기사에서는 쿠팡 물류센터와 마켓컬리 알바를 대표적인 예로 들었습니다. 쿠팡은 지원자가 원하는 날짜와 시간을 골라 신청할 수 있어 주말에만 일하기 좋은 편입니다. 작업 종류도 물건 운반·포장·반품 처리 등으로 다양하고, 상대적으로 쉬운 작업을 고를 수도 있습니다. 마켓컬리는 모집 인원이 쿠팡보다 적다고 소개됩니다.</p>',
      '<p>2026년 10월 파이낸셜뉴스는 주말에 쿠팡 물류센터 알바를 하는 직장인 사례를 보도했습니다. 물류센터 단기 알바는 원하는 날짜를 골라 신청하는 방식이 많아 주말에만 일하기 좋습니다. 작업은 물건 운반·포장·반품 처리처럼 나뉘니 신청할 때 맡을 일을 확인하세요.</p>'),
    rep(' 한 부업 정보 블로그(세컨드라이프살롱)는 과외·강사 수입을 시급 3만~8만 원으로 소개하지만, 전공 자격증과 가르친 경험이 있다는 전제가 붙은 수치입니다.', ''),
    rep(' 시사캐스트는 청소 알바 일당이 다른 알바보다 높은 편이라고 소개합니다.', ''),
    dropLi('secondlifesalon.com'),
    dropLi('ezone.or.kr'),
    dropSelfLink('2026-12-03-education-office-worker-weekend'),
  ],
  5169: [
    rep('<h2>검증된 재택부업 사이트인지 거르는 기준</h2>', '<h2>국내에서 자주 보이는 수법</h2>'),
    rep('<p>이슈브리프의 재택부업 사기 정리 글이 제시한 기준은 한 줄로 끝납니다.</p>\n<mark>일하는 사람이 먼저 돈을 내는 구조라면 명목이 무엇이든 멈춰야 합니다.</mark>\n<p>가입 전에 아래 항목을 확인하세요.</p>',
      '<p>위 신호 가운데 «먼저 돈을 내라»가 국내에서는 아래 모양으로 자주 나타납니다. 가입 전에 확인하세요.</p>'),
    rep('<p>이슈브리프 글은 <strong>증거 정리보다 지급정지가 먼저</strong>라고 강조합니다. 돈이 빠져나가는 데 몇 분이면 충분하기 때문입니다.</p>',
      '<p><strong>증거 정리보다 지급정지가 먼저</strong>입니다. 보낸 돈은 짧은 시간 안에 다른 계좌로 빠져나갈 수 있습니다.</p>'),
    rep('<td>접수일로부터 14일 안에 관할 경찰서를 방문해야 정식 접수가 끝납니다</td>', '<td>접수 뒤 경찰 안내에 따라 관할 경찰서를 방문합니다</td>'),
    rep('<p>지급정지가 받아들여지면 <strong>3영업일 안에 피해구제 신청서를 내야</strong> 정지가 유지됩니다.</p>',
      '<p>지급정지를 요청한 뒤에는 <strong>은행이 안내하는 기한 안에 피해구제 신청 서류를 내야</strong> 정지가 유지됩니다. 기한은 은행에서 바로 확인하세요.</p>'),
    rep(' 그래서 부업 사기는 지급정지 대상에서 빠진다는 해석이 있었습니다. 다만 대법원이 2024년 10월 판결(2024도6831)에서 이 단서를 좁게 해석했습니다. 받아 간 돈과 실제 재화·용역 사이에 대가관계가 있을 때만 해당한다는 판단입니다. 부업 사기가 여기에 들어간다고 명시한 자료는 아직 확인되지 않았습니다.',
      ' 그래서 부업을 내세운 사기는 은행이 지급정지를 받아 주지 않는 경우가 있습니다.'),
    rep('<p>같은 글에 따르면 통신사기피해환급법', '<p>통신사기피해환급법'),
    dropLi('eroun.net'),
    rep(SRC('https://issuebrief.net/work-from-home-scam-guide/', '재택부업 사기 구분법과 피해 대응 총정리 (팀미션 수법) (이슈브리프)'),
      SRC('https://issuebrief.net/work-from-home-scam-guide/', '재택부업 사기 구분법과 피해 대응 총정리 (팀미션 수법) (이슈브리프)') +
      SRC('https://www.law.go.kr/법령/전기통신금융사기피해방지및피해금환급에관한특별법', '전기통신금융사기 피해 방지 및 피해금 환급에 관한 특별법 (국가법령정보센터)') +
      SRC('https://ecrm.police.go.kr/', '경찰청 사이버범죄 신고시스템(ECRM)')),
    dropSelfLink('2026-12-08-education-work-from-home-side-job-sites'),
  ],
};

const APPLY = process.argv.includes('--apply');
for (const [id, fns] of Object.entries(EDITS)) {
  const p = await get('posts', id);
  const raw = p.content.raw;
  const next = fns.reduce((h, f) => f(h), raw);
  if (next === raw) { console.log(`${id} 바뀔 것 없음`); continue; }
  console.log(`${id} ${raw.length} → ${next.length}자 ${APPLY ? '적용' : '(미리보기)'}`);
  if (!APPLY) continue;
  keep('merged', 'posts', +id, { content: raw });
  const u = await api(`wp/v2/posts/${id}`, { content: next });
  if (u.content.raw !== next) throw new Error(`저장 결과가 다름 ${id}`);
}
if (APPLY) await purge();

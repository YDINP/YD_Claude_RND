// m31-3: 초안 1차 분류 (기계 검사). 공개 여부는 이 표로 정하지 않는다 — 통과 후보만 WEEKLY.md 손 검사로 넘긴다.
//   node triage.mjs > drafts-YYMMDD.csv
import { api } from './wp.mjs';
const FIT = { 13: 'finance', 11: 'lifestyle', 12: 'education' };
const OFFICIAL = /\.go\.kr|nps\.or\.kr|nhis\.or\.kr|hf\.go\.kr|kinfa\.or\.kr|fss\.or\.kr|law\.go\.kr|korea\.kr|kdic\.or\.kr|bok\.or\.kr|kosis\.kr/;
const MANUAL = { 5998: '탈락: 공개 글 #5186(배당주)과 겹침, 공식 출처 0, 종목 추천형', 5514: '탈락: 블로그·기사 제목 출처, 서민형 기준 불완전(총급여 5천만·종합소득 3,800만 구분 없음), 2026 개편 미확인', 5490: '탈락: 공개 글 #5023·#5091과 겹침, 공식 출처 0' };
const MERGED_AWAY = [4477, 4490, 4516, 4611, 4659, 5012, 5037, 5081];
const pub = [];
for (let pg = 1; pg < 5; pg++) { const l = await api(`wp/v2/posts?status=publish&per_page=100&page=${pg}&_fields=id,title`).catch(() => []); pub.push(...l); if (l.length < 100) break; }
const words = (t) => new Set(t.replace(/<[^>]+>|&[^;]+;/g, ' ').replace(/20\d\d|총정리|방법|추천|기준|정리|비교|[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length >= 2));
const pubW = pub.map((p) => [p.id, words(p.title.rendered)]);
const drafts = [];
for (let pg = 1; pg < 5; pg++) { const l = await api(`wp/v2/posts?status=draft&per_page=100&page=${pg}&context=edit&_fields=id,date,modified,title,categories,content`).catch(() => []); drafts.push(...l); if (l.length < 100) break; }
const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
console.log('\ufeffid,날짜,제목,주제맞음,링크_공식,링크_기타,날짜지남의심,겹치는공개글,AI고지,1차판정');
for (const p of drafts) {
  if (MERGED_AWAY.includes(p.id)) continue;
  const raw = p.content.raw;
  const links = [...raw.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.includes('mungge.com'));
  const off = links.filter((u) => OFFICIAL.test(u)).length;
  const fit = p.categories.some((c) => FIT[c]);
  const stale = /마감|접수|신청 기간|\d+월 \d+일까지|\d+월판|\(\d{4}년 \d+월\)/.test(p.title.raw) || /(?:9|10|11)월 \d+일 마감/.test(raw);
  const w = words(p.title.raw);
  const dup = pubW.map(([id, pw]) => [id, [...w].filter((x) => pw.has(x)).length]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => id);
  const note = /자동 사실검증을 거쳐 발행/.test(raw) ? '옛 문구' : /mg-ai-note/.test(raw) ? '있음' : '없음';
  // 12/15 에 옛 글을 한꺼번에 초안으로 내렸다(일부는 301). 그 정리를 뒤집지 않는다.
  const pulled = p.modified.startsWith('2026-12-15');
  const verdict = pulled ? '제외: 12/15 정리로 내린 글' : !fit ? '탈락: 주제 밖' : stale ? '탈락: 날짜 지남 의심' : dup.length ? '보류: 공개 글과 겹침 확인' : off === 0 ? '보류: 공식 출처 없음' : '손 검사 후보';
  const final = MANUAL[p.id] || verdict;
  console.log([p.id, p.date.slice(0, 10), q(p.title.raw), fit ? 'O' : 'X', off, links.length - off, stale ? 'O' : '', dup.join(' '), note, q(final)].join(','));
}

// 호남권 반도체 산단 명칭 신청서+동의서 채우기. 개인정보는 pii.mjs에서 읽고 출력하지 않는다.
//   node fill.mjs <안 번호 1|2> <out 접두사> [--mask]   → <접두사>_p0.svg, _p1.svg (+ .hwp)
import fs from 'node:fs'; import { createRequire } from 'node:module'; 
import { pii } from '../../../../tools/events/pii.mjs';
const r = createRequire(import.meta.url)('D:/cache/npm-cache/_npx/d3dffeb053155d07/node_modules/k-skill-rhwp');
const [no, out, flag] = process.argv.slice(2); const mask = flag === '--mask';
const P = pii(); const m = (s) => (mask ? s.replace(/[^\s()\-.,@]/g, '○') : s);
const md = fs.readFileSync('../응모안.md', 'utf8');
const sec = md.split(`## 제출안 ${no}`)[1].split('## ')[0];
const name = sec.match(/명칭: \*\*(.+?)\*\*/)[1];
const reason = sec.match(/제안 사유[^:]*: (.+)/)[1].trim();
const doc = await r.loadDocument('form_ok.hwpx');
const set = (p, c, text) => { const L = doc.getCellParagraphLength(0, p, 0, c, 0); if (L) doc.deleteTextInCell(0, p, 0, c, 0, 0, L); doc.insertTextInCell(0, p, 0, c, 0, 0, text); };
const repl = (p, c, i, from, to) => { const L = doc.getCellParagraphLength(0, p, 0, c, i); const t = doc.getTextInCell(0, p, 0, c, i, 0, L); const x = t.indexOf(from); if (x < 0) throw new Error('없음: ' + from); doc.deleteTextInCell(0, p, 0, c, i, x, from.length); doc.insertTextInCell(0, p, 0, c, i, x, to); };
const now = new Date(); const date = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
set(1, 4, '■ 개인   □ 팀      팀명(팀 응모 시 :                )');
set(1, 7, m(P.name)); set(1, 9, `${m(P.birth)} (남)`); set(1, 11, m(P.phoneDash)); set(1, 13, m(P.email)); set(1, 15, m(P.address));
set(1, 19, name); set(1, 21, reason);
repl(1, 25, 3, '2026년    월      일', date);
repl(1, 25, 4, '응모자 성명                  ', '응모자 성명   ' + m(P.name) + '        ');
repl(3, 3, 1, '2026년    월     일', date);
repl(3, 3, 2, '응모자 성명                  ', '응모자 성명   ' + m(P.name) + '        ');
fs.writeFileSync(out + '.hwp', Buffer.from(doc.exportHwp()));
for (let pg = 0; pg < doc.pageCount(); pg++) fs.writeFileSync(`${out}_p${pg}.svg`, doc.renderPageSvg(pg));
console.log('저장', out, mask ? '(가림)' : '', name, '쪽수', doc.pageCount());

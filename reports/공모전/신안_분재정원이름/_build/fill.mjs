// 신안 분재정원 제안서 채우기. 개인정보는 pii.mjs에서 읽고 출력하지 않는다.
//   node fill.mjs <out.hwp> [--mask]   (--mask: 개인정보를 ○로 바꾸고 미리보기 svg 저장)
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { pii } from '../../../../tools/events/pii.mjs';
const r = createRequire(import.meta.url)('D:/cache/npm-cache/_npx/d3dffeb053155d07/node_modules/k-skill-rhwp');
const [out, flag] = process.argv.slice(2); const mask = flag === '--mask';
const P = pii(); const m = (s) => (mask ? s.replace(/[^\s()\-.,@]/g, '○') : s);
const md = fs.readFileSync('../응모안.md', 'utf8');
const reason = md.split('## 제안사유')[1].split('## ')[0].trim().split(/\n\s*\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => !x.startsWith('('));
const now = new Date(); const date = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
const doc = await r.loadDocument('form.hwpx');

function setCell(c, lines) {
  const n = doc.getCellParagraphCount(0, 2, 0, c);
  for (let i = n - 1; i >= 1; i--) { const L = doc.getCellParagraphLength(0, 2, 0, c, i); if (L) doc.deleteTextInCell(0, 2, 0, c, i, 0, L); doc.mergeParagraphInCell(0, 2, 0, c, i); }
  const L = doc.getCellParagraphLength(0, 2, 0, c, 0); if (L) doc.deleteTextInCell(0, 2, 0, c, 0, 0, L);
  doc.insertTextInCell(0, 2, 0, c, 0, 0, lines[0]);
  for (let i = 1; i < lines.length; i++) { doc.splitParagraphInCell(0, 2, 0, c, i - 1, doc.getCellParagraphLength(0, 2, 0, c, i - 1)); doc.insertTextInCell(0, 2, 0, c, i, 0, lines[i]); }
}
function repl(c, i, from, to) {
  const L = doc.getCellParagraphLength(0, 2, 0, c, i); const t = doc.getTextInCell(0, 2, 0, c, i, 0, L);
  const x = t.indexOf(from); if (x < 0) throw new Error('없음: ' + from);
  doc.deleteTextInCell(0, 2, 0, c, i, x, from.length); doc.insertTextInCell(0, 2, 0, c, i, x, to);
}
setCell(8, [m(P.name)]); setCell(10, [m(P.birth)]); setCell(12, [m(P.phoneDash)]); setCell(14, [m(P.email)]); setCell(16, [m(P.address)]);
setCell(18, ['국문: 바람결 분재정원', '영문: Sea Wind Bonsai Garden', '영문약자: SWBG']);
setCell(20, reason);
repl(23, 0, '□동의함', '■동의함');
repl(24, 3, '2026년     월     일', date);
repl(24, 5, '응모자 :                 ', '응모자 :   ' + m(P.name) + '        ');
fs.writeFileSync(out, Buffer.from(doc.exportHwp()));
if (mask) for (let pg = 0; pg < doc.pageCount(); pg++) fs.writeFileSync(`preview_p${pg}.svg`, doc.renderPageSvg(pg));
console.log('저장', out, mask ? '(가림)' : '', '쪽수', doc.pageCount());

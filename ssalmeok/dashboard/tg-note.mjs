// 코디네이터 중간 보고 → 텔레그램 아리스 그룹 「쌀먹 보고」 주제방 (HTML 한 건).
//   node ssalmeok/dashboard/tg-note.mjs <파일.html>     파일 내용 전송
//   node ssalmeok/dashboard/tg-note.mjs --dry <파일>   보내지 않고 출력
// 토큰·주제방은 tools/voice-chat/data 에서 읽기만(출력 금지). HTML 허용 태그: b i u s a code pre blockquote.
import fs from 'node:fs';
import path from 'node:path';

const VC = process.env.ARIS_VOICE_CHAT || 'D:/park/YD_Claude_RND/tools/voice-chat/data';
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const file = args.find((a) => !a.startsWith('--'));
if (!file) { console.error('사용법: node tg-note.mjs [--dry] <파일.html>'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8').trim();
if (dry) { console.log(text); process.exit(0); }

const TOKEN = JSON.parse(fs.readFileSync(path.join(VC, 'telegram.json'), 'utf8')).token;
const topics = JSON.parse(fs.readFileSync(path.join(VC, 'telegram_topics.json'), 'utf8'));
const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ chat_id: topics.chat_id, message_thread_id: topics.topics['쌀먹 보고'], text, parse_mode: 'HTML', disable_web_page_preview: true }),
});
const j = await r.json();
console.log(j.ok ? `sent ${j.result.message_id}` : `fail ${j.description}`);
if (!j.ok) process.exit(1);

// 예약 시각에 로컬에서 발행을 부른다. GitHub 예약 실행이 1~7시간 밀려서 대신 쓴다.
// 먼저 ai-revenue-blog.diff(발행 전 선점)를 배포할 것. 안 그러면 GH 크론과 겹쳐 두 번 올라갈 수 있다.
// 둘 곳: D:/Projects/Ben_Claude/automation/threads-publish-tick.mjs  (CRON_SECRET 은 같은 폴더 .env)
// 작업 등록(07:01·12:01·21:01):
//   foreach ($t in '07:01','12:01','21:01') { schtasks /Create /TN "BenClaude-ThreadsPublish-$($t.Replace(':',''))" /SC DAILY /ST $t /TR 'wscript.exe //nologo D:\Projects\Ben_Claude\scripts\run-hidden.vbs cmd.exe /c node D:\Projects\Ben_Claude\automation\threads-publish-tick.mjs' }
import { readFileSync, appendFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const dir = dirname(fileURLToPath(import.meta.url));
const secret = process.env.CRON_SECRET
  || (readFileSync(join(dir, '.env'), 'utf8').match(/^CRON_SECRET=(.*)$/m) || [])[1]?.replace(/["'\r]/g, '').trim();
if (!secret) { console.error('CRON_SECRET 없음'); process.exit(1); }

const r = await fetch('https://ai-revenue-blog.vercel.app/api/threads-cron?only=posts', { headers: { Authorization: `Bearer ${secret}` } });
const body = await r.text();
const logs = join(dir, '..', '.logs');
mkdirSync(logs, { recursive: true });
appendFileSync(join(logs, 'threads-publish-tick.log'), `${new Date().toISOString()} ${r.status} ${body.slice(0, 500)}\n`);
process.exit(r.ok ? 0 : 1);

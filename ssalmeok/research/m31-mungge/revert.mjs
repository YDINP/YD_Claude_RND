// m31 되돌리기: backup.json 의 원래 값으로 돌린다. 뒤에 바꾼 것부터.
//   node revert.mjs            # 전부
//   node revert.mjs merged     # 단계별: merged | front | publish
// 새로 만든 메뉴 «생활·돈 (m31)»은 지우지 않고 자리만 옛 메뉴(18)에 돌려준다.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { api, backup, purge, DIR } from './wp.mjs';

const only = process.argv[2];
for (const [k, b] of Object.entries(backup).reverse()) {
  if (only && b.kind !== only) continue;
  const body = {};
  for (const f of ['content', 'status', 'title', 'excerpt', 'meta', 'description', 'name', 'code', 'locations', 'instance']) if (b.fields[f] !== undefined) body[f] = b.fields[f];
  await api(b.type === 'settings' ? 'wp/v2/settings' : `${b.type.includes('/') ? b.type : 'wp/v2/' + b.type}/${b.id}`, body);
  delete backup[k];
  writeFileSync(join(DIR, 'backup.json'), JSON.stringify(backup, null, 1));
  console.log(`↩ ${k}`);
}
await purge();

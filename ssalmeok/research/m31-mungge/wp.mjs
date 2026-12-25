// 뭉게 WP API 공용 (m31). 앱 비밀번호는 Ben_Claude automation/.env 에서 읽고 출력하지 않는다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIR = dirname(fileURLToPath(import.meta.url));
const env = {};
for (const l of readFileSync('D:/Projects/Ben_Claude/automation/.env', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
}
export const SITE = env.WP_URL.replace(/\/$/, '');
const AUTH = { Authorization: 'Basic ' + Buffer.from(`${env.WP_USER}:${env.WP_APP_PASS}`).toString('base64') };

export async function api(path, body) {
  const r = await fetch(`${SITE}/wp-json/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { ...AUTH, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`${r.status} ${path} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
export const get = (type, id) => api(`wp/v2/${type}/${id}?context=edit`);

// 원래 값은 backup.json 에 항목별로 처음 한 번만 적는다
const BK = join(DIR, 'backup.json');
export const backup = existsSync(BK) ? JSON.parse(readFileSync(BK, 'utf8')) : {};
export function keep(kind, type, id, fields) {
  const k = `${kind}:${type}:${id}`;
  if (!backup[k]) { backup[k] = { kind, type, id, at: new Date().toISOString(), fields }; writeFileSync(BK, JSON.stringify(backup, null, 1)); }
}

// m28 이 만든 관리자 전용 캐시 비우기 경로를 쓴다
export async function purge() {
  console.log('캐시 비움', (await api('mungge/v1/purge-cache', {})).ok);
}

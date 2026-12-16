// mdbox 그림 생성. node --env-file=<MDBOX_API_KEY .env> gen.mjs <jobs.json> [이름 ...]   jobs: {이름:{prompt,size?,ref?:[파일]}} → <jobs 폴더>/<이름>.png
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
const BASE = 'https://api.mdbox.ai', auth = { authorization: `Bearer ${process.env.MDBOX_API_KEY}` }
const [file, ...names] = process.argv.slice(2), dir = path.dirname(file), jobs = JSON.parse(readFileSync(file, 'utf8'))
const up = async f => { const d = new FormData(); d.append('file', new Blob([readFileSync(path.join(dir, f))], { type: 'image/png' }), path.basename(f)); d.append('category', 'image'); const j = await (await fetch(`${BASE}/api/oss/upload`, { method: 'POST', headers: auth, body: d })).json(); const u = j.url ?? j.data?.url; if (!u) throw new Error('올리기 실패'); return u }
async function make(n) {
  const s = jobs[n], out = path.join(dir, n + '.png'); if (existsSync(out)) return console.log('있음', n)
  const refs = await Promise.all((s.ref ?? []).map(up)), body = { model: s.model ?? (refs.length ? 'gpt-image-2-i2i' : 'gpt-image-2-t2i'), prompt: s.prompt, metadata: { aspect_ratio: s.ratio ?? '1:1', resolution: s.res ?? '1K', ...(refs.length && (s.field ?? 'image_urls') !== 'images' && { [s.field ?? 'image_urls']: refs }) }, ...(s.field === 'images' && { images: refs }) }
  const job = await (await fetch(`${BASE}/v1/videos`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(), id = job.task_id ?? job.id
  if (!id) return console.error('발주 실패', n, JSON.stringify(job).slice(0, 400))
  for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 4000)); const j = await (await fetch(`${BASE}/v1/videos/${id}`, { headers: auth })).json()
    if (j.status === 'completed') { writeFileSync(out, Buffer.from(await (await fetch(j.metadata?.url ?? j.url)).arrayBuffer())); return console.log('받음', n) }
    if (/fail|error|cancel/.test(j.status)) return console.error('실패', n, JSON.stringify(j.error ?? j).slice(0, 500)) }
  console.error('시간 초과', n, id) }
await Promise.all((names.length ? names : Object.keys(jobs)).map(n => make(n).catch(e => console.error('실패', n, e.message))))

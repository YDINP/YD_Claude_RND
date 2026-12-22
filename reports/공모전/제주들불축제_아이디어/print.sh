#!/usr/bin/env bash
# _build/제안서.html → PDF (ego lite). 사용: bash print.sh <결과.pdf>
W=$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")
ego-browser nodejs <<J
const fs = await import('node:fs'); const { pathToFileURL } = await import('node:url');
const t = await createTaskSpace('ssalmeok pdf ' + Date.now());
try { const p = await t.newPage(); await p.goto(pathToFileURL('$W/_build/제안서.html').href); await new Promise(r => setTimeout(r, 1500));
  const r = await p.cdp('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync('$W/$1', Buffer.from(r.data, 'base64')); console.log('pdf', r.data.length);
} finally { await t.finish({ keep: [] }); }
J

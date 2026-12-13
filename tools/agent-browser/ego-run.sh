#!/usr/bin/env bash
# ego lite 브라우저에서 9301 CDP용 스크립트를 그대로 돌린다 (cdp-run.mjs 9301 의 ego 판).
# 사용: bash tools/agent-browser/ego-run.sh <script.mjs> [작업공간 이름]
#  - 환경변수 DLOG·Q·URL·IDS·BRAND·GO 와 EGO_PASS="A,B" 로 적은 변수만 스크립트에 넘어간다(ego 런타임은 셸 환경을 물려받지 않음).
#  - 상대 경로(DLOG 등)는 이 명령을 부른 폴더 기준.
#  - 작업 하나 = TaskSpace 하나. 끝나면 다음 라운드에서 finish({ keep: [] }). 사용자에게 넘어간 공간(로그인·로봇 확인)은 닫지 않는다.
set -u
[ $# -ge 1 ] || { echo "usage: ego-run.sh <script.mjs> [space name]" >&2; exit 2; }
EGO="${EGO_BROWSER:-$(ls -d "C:/Program Files/Citro Labs/ego lite/Application/"*/ego-browser.exe 2>/dev/null | sort -V | tail -1)}"
[ -x "$EGO" ] || { echo "ego-browser.exe not found" >&2; exit 2; }
script=$(cygpath -m "$(realpath "$1")")
here=$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")
cwd=$(cygpath -m "$PWD")
name="${2:-ssalmeok $(basename "$1" .mjs) $(date +%m%d-%H%M%S)}"
envjson=$(node -e 'const ks=["DLOG","Q","URL","IDS","BRAND","GO",...(process.env.EGO_PASS||"").split(",").filter(Boolean)];const o={};for(const k of ks)if(process.env[k]!==undefined)o[k]=process.env[k];process.stdout.write(JSON.stringify(o))')
"$EGO" nodejs <<EOF
Object.assign(process.env, $envjson);
process.chdir($(node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$cwd"));
const { run } = await import($(node -e 'process.stdout.write(JSON.stringify("file:///"+process.argv[1]+"/ego-run.mjs"))' "$here"));
await run($(node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$script"), $(node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$name"));
EOF
rc=$?
"$EGO" nodejs <<EOF >&2
const N = $(node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$name");
const e = (await listTaskSpaces()).find((s) => s.name === N);
if (!e) console.log("ego-run: space closed");
else if (e.ownership === "agentDelegatedToUser") console.log("ego-run: 사용자 손이 필요한 상태로 남김 —", N);
else if (e.ownership !== "user") await (await useTaskSpace(N)).finish({ keep: [] });
EOF
exit $rc

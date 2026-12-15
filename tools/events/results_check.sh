#!/usr/bin/env bash
# 매일 1회: 응모 결과 확인 (읽기 전용)
#  1) 제출완료목록.md → results.json 동기화 (새 응모 추가, 상태 재계산)
#  2) 발표일이 지난 '미확인' 건(최대 RC_MAX, 기본 25, 확인일 오래된 순)을 ego lite Gmail 제목으로 검색
#  3) 메일이 잡힌 건은 메모에 «Gmail 후보» 로 적고 확인일 갱신 → 사람·에이전트가 보고 results_set.py 로 입상/탈락 확정
# 사용: bash tools/events/results_check.sh        (저장소 루트에서)
set -u
cd "$(dirname "$0")/../.."
export PYTHONUTF8=1
python -X utf8 tools/events/results_sync.py >/dev/null || exit 1
TMP="${TMPDIR:-/tmp}/results_check_$$"; mkdir -p "$TMP"
IN="$TMP/in.json"; OUT="$TMP/out.json"
python -X utf8 - "$IN" "${RC_MAX:-25}" <<'EOF'
import json, sys
d = json.load(open('reports/공모전/results.json', encoding='utf-8'))
due = [e for e in d['items'] if e['상태'] == '미확인']
due.sort(key=lambda e: (e.get('확인일') or '', e['id']))
json.dump([{k: e[k] for k in ('id', '이름', '응모일', '마감')} for e in due[:int(sys.argv[2])]], open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False)
print(f"due {len(due)}, checking {min(len(due), int(sys.argv[2]))}")
EOF
RC_IN=$(cygpath -m "$IN" 2>/dev/null || echo "$IN") RC_OUT=$(cygpath -m "$OUT" 2>/dev/null || echo "$OUT") EGO_PASS=RC_IN,RC_OUT \
  bash tools/agent-browser/ego-run.sh tools/events/results_check.mjs "ssalmeok results_check $(date +%m%d-%H%M)" | grep -v '^\['
[ -s "$OUT" ] || { echo "no output (Gmail 로그인 풀림? ego 작업 공간 확인)"; exit 1; }
python -X utf8 - "$OUT" <<'EOF'
import json, sys, datetime as dt, re
res = json.load(open(sys.argv[1], encoding='utf-8'))
p = 'reports/공모전/results.json'
d = json.load(open(p, encoding='utf-8'))
by = {e['id']: e for e in d['items']}
today = dt.date.today().isoformat()
WIN = re.compile(r'당첨|당선|수상|입상|선정|축하|결과|발표|심사|경품|기프티콘|상품권')
for r in res:
    e = by.get(r['id'])
    if not e:
        continue
    e['확인일'] = today
    kw = r.get('kw') or []
    hits = [row for row in r['rows'] if WIN.search(row.split(' | ')[-1]) and any(k in row.split(' | ')[-1] for k in kw)]
    if hits:
        e['메모'] = (e.get('메모') or '').split(' / Gmail 후보:')[0] + ' / Gmail 후보: ' + hits[0][:120]
        print(f"#{e['id']} {e['이름'][:30]} → {hits[0][:100]}")
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(p, 'a', encoding='utf-8').write('\n')
EOF
python -X utf8 tools/events/results_sync.py
rm -rf "$TMP"

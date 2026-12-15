# 제출완료목록.md 의 모든 응모(공모·이벤트)를 reports/공모전/results.json 으로 맞춘다.
# 이미 있는 항목의 상태·근거·확인일은 그대로 두고, 새 번호만 추가하며 이름·마감·상금 등 원본 칸은 다시 읽는다.
# 상태 규칙: 입상/탈락은 사람이 정한 값 유지. 그 밖에는 발표일과 오늘로 다시 계산한다.
#   발표일이 미래 → 발표 전 / 발표일이 지났거나(발표일 없으면 마감+14일이 지남) 결과 없음 → 미확인 / 그 밖 → 대기
# 사용: python tools/events/results_sync.py [--today 2026-12-15]
import json, re, sys, datetime as dt
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / 'reports' / '공모전'
SRC = ROOT / '제출완료목록.md'
OUT = ROOT / 'results.json'
GRACE_DAYS = 14

today = dt.date.today()
if '--today' in sys.argv:
    today = dt.date.fromisoformat(sys.argv[sys.argv.index('--today') + 1])


def md_date(s, base_year=2026):
    if not s:
        return None
    m = re.search(r'(20\d\d)-(\d\d)-(\d\d)', s)
    if m:
        return dt.date(int(m[1]), int(m[2]), int(m[3])).isoformat()
    m = re.search(r'(?<!\d)(\d{1,2})/(\d{1,2})(?!\d)', s)
    if m:
        mo, d = int(m[1]), int(m[2])
        y = base_year + (1 if mo < 9 else 0)
        try:
            return dt.date(y, mo, d).isoformat()
        except ValueError:
            return None
    return None


def month_date(s):
    m = re.search(r'(?:(20\d\d)년\s*)?(\d{1,2})월\s*(초|중순|중|말)?', s)
    if not m:
        return None
    mo = int(m[2])
    y = int(m[1]) if m[1] else 2026 + (1 if mo < 9 else 0)
    day = {'초': 10, '중순': 20, '중': 31, '말': 31, None: 31}[m[3]]
    last = (dt.date(y + (mo == 12), mo % 12 + 1, 1) - dt.timedelta(days=1)).day
    return dt.date(y, mo, min(day, last)).isoformat()


def announce_from(text):
    """'발표 12/24', '12/7 발표', '결과 2027-02-26', '12월 말', '2027년 1월' 같은 글에서 발표일을 뽑는다."""
    if not text:
        return None
    for pat in (r'(?:발표|결과|당선작|최종|통보)\D{0,6}((?:20\d\d-\d\d-\d\d)|\d{1,2}/\d{1,2})',
                r'((?:20\d\d-\d\d-\d\d)|\d{1,2}/\d{1,2})\s*(?:\S{0,3}\s*)?(?:발표|당선|최종|까지 발표)'):
        m = re.search(pat, text)
        if m:
            return md_date(m[1])
    m = re.search(r'((?:20\d\d년\s*)?\d{1,2}월\s*(?:초|중순|중|말)?)\s*(?:발표|개별|최종|중 시상)?', text)
    if m and re.search(r'발표|결과|통보|시상|최종', text):
        return month_date(m[1])
    return None




def parse():
    t = SRC.read_text(encoding='utf-8')
    sections = {}
    for m in re.finditer(r'^## (\d+)\. .+?$(.*?)(?=^## )', t, re.S | re.M):
        sections[int(m[1])] = m[2]
    rows = {}
    for line in t.splitlines():
        m = re.match(r'^\| (\d+) \|(.*)\|\s*$', line)
        if not m:
            continue
        cells = [c.strip() for c in m[2].split('|')]
        if len(cells) < 5:
            continue
        n = int(m[1])
        if n in rows:  # 같은 번호가 두 번 나오면 뒤 것을 n+1000 으로(원본 번호 겹침 방어)
            n += 1000
        rows[n] = cells
    out = []
    for n, (deadline, name, work, route, applied) in sorted(rows.items()):
        sec = sections.get(n, '')
        flag = name[:1]
        clean = re.sub(r'^[✅📨🏆❌⏸⏭⚠️\s]+', '', name)
        clean = re.sub(r'^(우수상|장려상|최우수상|대상)\s*·\s*', '', clean)
        paren = re.findall(r'\(([^()]*)\)', clean)
        prize = None
        pm = re.search(r'\*\*상금\*\* ([^·\n]+(?:·[^·\n*]+)?)', sec)
        if pm:
            prize = pm[1].strip().rstrip('· ').strip()
        else:
            money = [x for x in paren if re.search(r'만|명|원권|상품권|기프티콘|본품|세트|커피', x) and '접수번호' not in x]
            prize = money[-1] if money else None
        ann_raw = None
        am = re.search(r'\*\*결과 발표\*\* ([^\n]+)', sec)
        if am:
            ann_raw = am[1].strip()
            if ann_raw in ('—', '-'):
                ann_raw = None
        else:
            pm2 = re.search(r'(발표[^,·)]*|결과[^,·)]*)', clean)
            ann_raw = pm2[1] if pm2 else None
        # 98번부터는 이벤트 레인이 붙인 줄이라 이벤트가 기본, 이름에 공모·명칭이 있으면 공모
        kind = '이벤트' if n >= 98 and not re.search(r'공모|명칭', clean) else '공모'
        out.append({
            'id': n, '이름': clean, '종류': kind, '응모일': md_date(applied) if '미기록' not in applied else None,
            '마감': md_date(deadline), '마감_원문': deadline,
            '발표일': announce_from(ann_raw or '') or (month_date(ann_raw) if am and ann_raw else None),
            '발표_원문': ann_raw, '상금': prize, '응모작': work, '경로': route,
            '_원본표시': flag,
        })
    return out


def status_for(e):
    if e.get('상태') in ('입상', '탈락'):
        return e['상태']
    ann = e.get('발표일')
    if ann:
        return '발표 전' if ann > today.isoformat() else '미확인'
    if e.get('마감') and (dt.date.fromisoformat(e['마감']) + dt.timedelta(days=GRACE_DAYS)) < today:
        return '미확인'
    return '대기'


def main():
    old = {}
    if OUT.exists():
        for e in json.loads(OUT.read_text(encoding='utf-8'))['items']:
            old[e['id']] = e
    items = []
    for e in parse():
        prev = old.get(e['id'], {})
        keep = {k: prev[k] for k in ('상태', '근거', '확인일', '경품액', '메모', '발표일_수동') if k in prev}
        if keep.get('발표일_수동'):
            e['발표일'] = keep['발표일_수동']
        if '상태' not in keep:
            if e['_원본표시'] == '🏆':
                keep['상태'] = '입상'
            elif e['_원본표시'] == '❌':
                keep['상태'] = '탈락'
        e.pop('_원본표시')
        e.update(keep)
        e.setdefault('근거', None)
        e.setdefault('확인일', None)
        e['상태'] = status_for(e)
        items.append(e)
    cnt = {s: sum(1 for e in items if e['상태'] == s) for s in ('대기', '발표 전', '입상', '탈락', '미확인')}
    summary = {
        '기준일': today.isoformat(), '총 응모': len(items),
        '공모': sum(e['종류'] == '공모' for e in items), '이벤트': sum(e['종류'] == '이벤트' for e in items),
        **cnt,
        '입상 경품 합계(원)': sum(int(e.get('경품액') or 0) for e in items if e['상태'] == '입상'),
        '입상 목록': [f"{e['id']} {e['이름'][:30]} — {e.get('메모') or ''}".strip(' —') for e in items if e['상태'] == '입상'],
    }
    doc = {'_설명': '공모전·이벤트 응모 결과 정본. tools/events/results_sync.py 로 제출완료목록.md 와 맞추고, '
                   'tools/events/results_check.mjs(ego) 로 발표일 지난 건의 Gmail 을 본다. 상태·근거·확인일·경품액·메모·발표일_수동 은 손으로 고친 값이 유지된다. '
                   '개인정보(이름·전화)는 쓰지 않고 명단 대조는 일치/불일치만 적는다.',
           'summary': summary, 'items': items}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == '__main__':
    main()

# results.json 의 한 항목에 결과를 적는다(사람·에이전트가 명단·메일로 확인한 뒤).
# 사용: python tools/events/results_set.py <id> <입상|탈락|미확인|대기> "<근거: URL 또는 메일 제목>" [--prize 50000] [--memo "..."] [--ann 2026-12-18]
#   --ann 만 줄 때는 상태 자리에 - 를 넣는다: results_set.py 34 - "공고문" --ann 2026-12-11
# 개인정보(이름·전화)는 적지 말고 명단 대조는 '일치'/'불일치'만.
import json, sys, datetime as dt, subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'reports' / '공모전' / 'results.json'


def main(argv):
    if len(argv) < 3:
        print(__doc__ or 'usage: results_set.py <id> <상태|-> <근거> [--prize N] [--memo s] [--ann YYYY-MM-DD]')
        return 2
    i, status, src = int(argv[0]), argv[1], argv[2]
    opt = {argv[k]: argv[k + 1] for k in range(3, len(argv) - 1, 2)}
    doc = json.loads(OUT.read_text(encoding='utf-8'))
    e = next((x for x in doc['items'] if x['id'] == i), None)
    if not e:
        print('no id', i)
        return 1
    if status != '-':
        e['상태'] = status
    e['근거'] = src
    e['확인일'] = dt.date.today().isoformat()
    if '--prize' in opt:
        e['경품액'] = int(opt['--prize'])
    if '--memo' in opt:
        e['메모'] = opt['--memo']
    if '--ann' in opt:
        e['발표일_수동'] = opt['--ann']
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    subprocess.run([sys.executable, '-X', 'utf8', str(Path(__file__).with_name('results_sync.py'))], check=True)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

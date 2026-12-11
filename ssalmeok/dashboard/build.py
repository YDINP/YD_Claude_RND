import html, json, os, re, sys, time
from datetime import datetime, timedelta

ROOT = os.path.dirname(os.path.abspath(__file__))
SSAL = os.path.dirname(ROOT)
WORK = "D:/Temp/freecash-work"
OUT = os.path.join(ROOT, "index.html")
SNAP = os.path.join(ROOT, "snapshots.json")
USD = 1400

LANE_NAMES = {
    "naver-points": "네이버 포인트", "contests": "공모전", "events": "이벤트", "life-channel": "생활 채널",
    "platforms": "리워드 플랫폼", "rewards": "리워드 플랫폼", "freecash": "Freecash",
}

CSS = """
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
:root{--bg:#f3f2ee;--panel:#fff;--line:#e2dfd7;--soft:#efede6;--ink:#1c1e1b;--ink2:#53584f;--ink3:#686c63;
--go:#22663f;--go-bg:#e2f1e7;--low:#7f560a;--low-bg:#f8eed8;--stop:#5f625b;--stop-bg:#ebeae5;--bad:#a8261e;--r:12px}
*{box-sizing:border-box}html{background:var(--bg)}
body{margin:0;font:16px/1.55 'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;color:var(--ink);font-feature-settings:'tnum' 1;-webkit-font-smoothing:antialiased}
::selection{background:#cfe6d7}
main{max-width:1180px;margin:0 auto;padding:28px 22px 70px}
header{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:20px}
h1{font-size:28px;letter-spacing:-.02em;margin:0;font-weight:760}
.stamp{color:var(--ink3);font-size:13.5px}
.live{display:flex;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 11px;border-radius:999px;background:var(--panel);border:1px solid var(--line);color:var(--ink2)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--stop)}.dot.go{background:#2e8a55}.dot.low{background:#d39a1c}.dot.bad{background:var(--bad)}
h2{font-size:18px;font-weight:720;margin:34px 0 12px;letter-spacing:-.01em}
h2 small{font-weight:500;color:var(--ink3);font-size:13.5px;margin-left:8px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.kpi{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:16px 18px}
.kpi .k{font-size:13.5px;color:var(--ink2)}
.kpi .v{font-size:30px;font-weight:760;letter-spacing:-.02em;line-height:1.25;margin-top:4px}
.kpi .d{font-size:13.5px;margin-top:2px}
.up{color:var(--go)}.down{color:var(--bad)}.flat{color:var(--ink3)}
.kpi.alert .v{color:var(--bad)}
.days{display:flex;align-items:flex-end;gap:10px;height:150px;padding:18px 18px 0}
.day{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
.day .bar{width:100%;max-width:54px;background:#cfd8cc;border-radius:6px 6px 0 0;min-height:3px}
.day.today .bar{background:#2e8a55}
.day .amt{font-size:12.5px;color:var(--ink2);margin-bottom:4px;white-space:nowrap}
.daylabels{display:flex;gap:10px;padding:6px 18px 14px;border-top:1px solid var(--soft)}
.daylabels span{flex:1;text-align:center;font-size:12.5px;color:var(--ink3)}
.daylabels span.today{color:var(--ink);font-weight:650}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:11px 16px;border-top:1px solid var(--soft);vertical-align:top;font-size:14.5px}
th{background:#f8f7f3;font-weight:600;color:var(--ink2);font-size:13px;border-top:0}
td.num,th.num{text-align:right;white-space:nowrap}
td.name{font-weight:640;white-space:nowrap}
.games{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.game{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:15px 16px;display:flex;flex-direction:column;gap:6px}
.game.stop{background:#f7f6f2}
.game .top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.game .name{font-weight:700;font-size:16.5px}
.game .meta{font-size:12.5px;color:var(--ink3)}
.game .next{font-size:15px;font-weight:620}
.game .now{font-size:14px;color:var(--ink2)}
.game.stop .name,.game.stop .next{color:var(--stop)}
.tag{white-space:nowrap;font-size:12.5px;padding:2px 10px;border-radius:999px;font-weight:560}
.tag.go{background:var(--go-bg);color:var(--go)}.tag.low{background:var(--low-bg);color:var(--low)}.tag.stop{background:var(--stop-bg);color:var(--stop)}
.bal{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:13px 16px;border-top:1px solid var(--soft)}
.bal:first-child{border-top:0}
.bal .n{font-weight:640}.bal .v{font-weight:720;text-align:right}
.bal .meter{grid-column:1/-1;height:7px;background:#ebe8e0;border-radius:4px;overflow:hidden;margin:4px 0 2px}
.bal .meter i{display:block;height:100%;background:#2e8a55}
.bal .g{font-size:13px;color:var(--ink2)}.bal .dd{font-size:13px;text-align:right}
.two{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:22px;align-items:start}
.tl{list-style:none;margin:0;padding:0}
.tl li{display:grid;grid-template-columns:58px 96px 1fr;gap:10px;padding:10px 16px;border-top:1px solid var(--soft);font-size:14.5px}
.tl li:first-child{border-top:0}
.tl .time{color:var(--ink3);font-size:13px;padding-top:1px}
.lane{align-self:start;justify-self:start;font-size:12.5px;padding:1px 8px;border-radius:6px;background:#eef0ea;color:#3d443a;white-space:nowrap}
.tl li.warn{background:#fff7f5}
.clip{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
details{margin-top:10px}details>summary{cursor:pointer;color:var(--ink2);font-size:14px;padding:6px 0}
.gate{padding:12px 16px;border-top:1px solid var(--soft)}.gate:first-child{border-top:0}
.gate .t{font-weight:620}.gate .d{font-size:13.5px;color:var(--ink2);margin-top:2px}
.mono{font-family:'Cascadia Mono',Consolas,monospace;font-size:12.5px;color:#3d423b;word-break:break-all}
@media (max-width:900px){.kpis{grid-template-columns:repeat(2,1fr)}.games{grid-template-columns:1fr}.two{grid-template-columns:minmax(0,1fr)}.tl li{grid-template-columns:52px 1fr}.tl .lane{display:none}.panel{overflow-x:auto}}
"""


def read(path):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def tail(path):
    lines = [l for l in read(path).splitlines() if l.strip()]
    return lines[-1] if lines else ""


def md_table(text, heading):
    m = re.search(r"^##\s*" + re.escape(heading) + r".*?$(.*?)(?=^## |\Z)", text, re.S | re.M)
    rows = []
    for line in (m.group(1).splitlines() if m else []):
        if line.startswith("|") and not set(line.replace("|", "").strip()) <= set("-: "):
            rows.append([c.strip() for c in line.strip().strip("|").split("|")])
    return rows[1:]


def inline(s):
    s = html.escape(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"`(.+?)`", r"<code>\1</code>", s)


def plain(s):
    return re.sub(r"\*\*|`", "", s)


def money(v, unit):
    return f"${v:,.2f}" if unit == "$" else f"₩{v:,.0f}"


def won(v, unit):
    return v * USD if unit == "$" else v


def delta(cur, prev, unit):
    if prev is None:
        return "<span class='flat'>어제 기록 없음</span>"
    d = cur - prev
    if abs(d) < (0.005 if unit == "$" else 0.5):
        return "<span class='flat'>어제와 같음</span>"
    cls = "up" if d > 0 else "down"
    sign = "+" if d > 0 else "−"
    return f"<span class='{cls}'>어제보다 {sign}{money(abs(d), unit)}</span>"


def age_min(path):
    return (time.time() - os.path.getmtime(path)) / 60 if os.path.exists(path) else None


def tone(m):
    return "bad" if m is None else ("go" if m < 6 else ("low" if m < 20 else "bad"))


def build():
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    yest = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    t = json.loads(read(os.path.join(ROOT, "targets.json")) or "{}")
    status = read(os.path.join(SSAL, "STATUS.md"))
    ledger = read(os.path.join(SSAL, "LEDGER.md"))
    lanes = md_table(status, "레인 상태")
    gates = [g for g in md_table(status, "사용자 결정 대기")
             if g and g[0].startswith("G") and not re.search(r"결정됨|해소|착수함", " ".join(g[2:4]))]

    led = [[c.strip() for c in l.strip().strip("|").split("|")] for l in ledger.splitlines() if re.match(r"^\| 20\d\d-", l)]

    def amt(r):
        d = re.sub(r"[^\d]", "", r[3]) if len(r) > 3 else ""
        return int(d) if d else 0

    days = [(now - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(6, -1, -1)]
    by_day = {d: sum(amt(r) for r in led if r[0] == d) for d in days}
    def n_entries(r):
        m = re.search(r"응모\s*(\d+)\s*건", r[2])
        return int(m.group(1)) if m else 1
    entries = {d: sum(n_entries(r) for r in led if r[0] == d and r[1] in ("events", "contests") and amt(r) == 0) for d in days}

    snaps = json.loads(read(SNAP) or "{}")
    snaps[today] = {b["name"]: b["now"] for b in t.get("balances", [])}
    with open(SNAP, "w", encoding="utf-8", newline="") as f:
        json.dump(dict(sorted(snaps.items())[-60:]), f, ensure_ascii=False, indent=1)
    prev_days = [d for d in sorted(snaps) if d < today]
    prev = snaps[prev_days[-1]] if prev_days else {}

    tl = []
    for l in read(os.path.join(ROOT, "timeline.md")).splitlines():
        m = re.match(r"^- (\d+)/(\d+) (\S+) \*\*\[(.+?)\]\*\* (.*)$", l)
        if m:
            tl.append(m.groups())
    y = now - timedelta(days=1)
    tl_today = [x for x in tl if (x[0], x[1]) == (str(now.month), str(now.day))]
    tl_yest_n = sum(1 for x in tl if (x[0], x[1]) == (str(y.month), str(y.day)))

    games = t.get("games", [])
    balances = t.get("balances", [])
    bal_total = sum(won(b["now"], b["unit"]) for b in balances)
    bal_prev = sum(won(prev[b["name"]], b["unit"]) for b in balances if b["name"] in prev)
    bal_comp = sum(won(b["now"], b["unit"]) for b in balances if b["name"] in prev)
    fc = next((b for b in balances if b["name"] == "Freecash"), None)

    h = []
    a = h.append
    a("<!DOCTYPE html><html lang='ko'><head><meta charset='utf-8'><meta http-equiv='refresh' content='60'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'><title>쌀먹 현황판</title>"
      f"<style>{CSS}</style></head><body><main>")

    a(f"<header><div><h1>쌀먹 현황판</h1><div class='stamp'>{now:%m월 %d일 %H:%M} 기준 · 1분마다 자동 새로고침</div></div><div class='live'>")
    for label, path in [("태블릿1", f"{WORK}/t1/decision.log"), ("태블릿2", f"{WORK}/t2/decision.log")]:
        m = age_min(path)
        txt = "없음" if m is None else ("방금" if m < 1 else f"{m:.0f}분 전")
        a(f"<span class='chip'><span class='dot {tone(m)}'></span>{label} 봇 {txt}</span>")
    a("</div></header>")

    d_today, d_yest = by_day[today], by_day[yest]
    a("<div class='kpis'>")
    a(f"<div class='kpi'><div class='k'>오늘 적립 (장부)</div><div class='v'>₩{d_today:,}</div><div class='d'>{delta(d_today, d_yest, '원')}</div></div>")
    dtxt = delta(bal_comp, bal_prev, "원") if prev else "<span class='flat'>어제 기록 없음</span>"
    a(f"<div class='kpi'><div class='k'>잔액 합계 (원 환산)</div><div class='v'>₩{bal_total:,.0f}</div><div class='d'>{dtxt}</div></div>")
    if fc:
        left = max(0, fc["goal"] - fc["now"])
        a(f"<div class='kpi'><div class='k'>Freecash 첫 출금까지</div><div class='v'>₩{left:,.0f}</div><div class='d'>{delta(fc['now'], prev.get('Freecash'), '원')}</div></div>")
    a(f"<div class='kpi{' alert' if gates else ''}'><div class='k'>내가 결정할 일</div><div class='v'>{len(gates)}건</div>"
      f"<div class='d flat'>응모 오늘 {entries[today]}건 · 어제 {entries[yest]}건</div></div>")
    a("</div>")

    mx = max(by_day.values()) or 1
    a("<h2>일별 적립 <small>최근 7일 · 장부 기준(원 환산)</small></h2><div class='panel'><div class='days'>")
    for d in days:
        v = by_day[d]
        a(f"<div class='day{' today' if d == today else ''}'><div class='amt'>₩{v:,}</div><div class='bar' style='height:{max(2, v / mx * 100):.0f}%'></div></div>")
    a("</div><div class='daylabels'>")
    for d in days:
        lab = "오늘" if d == today else ("어제" if d == yest else d[5:].replace("-", "/"))
        a(f"<span class='{'today' if d == today else ''}'>{lab}</span>")
    a("</div></div>")

    a("<h2>태블릿 게임 <small>다음 보상 기준</small></h2><div class='games'>")
    order = {"go": 0, "low": 1, "stop": 2}
    for g in sorted(games, key=lambda g: (order.get(g.get("tone"), 1), g["tablet"])):
        tn = g.get("tone", "go")
        a(f"<div class='game {tn}'><div class='top'><div><div class='name'>{html.escape(g['game'])}</div>"
          f"<div class='meta'>{html.escape(g['tablet'])} · {html.escape(g['wall'])}</div></div>"
          f"<span class='tag {tn}'>{html.escape(g['state'])}</span></div>"
          f"<div class='next'>다음 {html.escape(g['next'])}</div><div class='now'>지금 {html.escape(g['now'])}</div></div>")
    a("</div>")

    a("<div class='two'><div>")
    a(f"<h2>오늘 한 일 <small>{len(tl_today)}건 · 어제 {tl_yest_n}건</small></h2><div class='panel'><ul class='tl'>")
    recent = list(reversed(tl_today))
    for i, (_, _, tm, lane, body) in enumerate(recent):
        if i == 12:
            a("</ul><details style='margin:0'><summary style='padding:10px 16px'>이전 기록 " + str(len(recent) - 12) + "건 더 보기</summary><ul class='tl'>")
        warn = "warn" if "⚠" in body else ""
        a(f"<li class='{warn}'><span class='time'>{html.escape(tm)}</span><span class='lane'>{html.escape(lane)}</span>"
          f"<span class='clip' title='{html.escape(plain(body))}'>{inline(body)}</span></li>")
    if not tl_today:
        a("<li><span></span><span></span><span class='flat'>아직 기록 없음</span></li>")
    a("</ul>" + ("</details>" if len(tl_today) > 12 else "") + "</div></div><div>")

    a("<h2>잔액 · 출금 목표</h2><div class='panel'>")
    for b in balances:
        pct = min(100, b["now"] / b["goal"] * 100) if b.get("goal") else 100
        a(f"<div class='bal'><span class='n'>{html.escape(b['name'])}</span><span class='v'>{money(b['now'], b['unit'])}</span>"
          f"<div class='meter'><i style='width:{pct:.1f}%'></i></div>"
          f"<span class='g'>{html.escape(b['goal_label'])}</span><span class='dd'>{delta(b['now'], prev.get(b['name']), b['unit'])}</span></div>")
    a("</div>")

    if gates:
        a(f"<h2>내가 결정할 일 <small>{len(gates)}건</small></h2><div class='panel'>")
        for r in gates:
            r = (r + [""] * 5)[:5]
            a(f"<div class='gate'><div class='t clip'>{inline(r[2])}</div><div class='d clip'>{inline(r[3])}</div></div>")
        a("</div>")
    a("</div></div>")

    a("<h2>레인별 최근 실행</h2><div class='panel'><table><tr><th>레인</th><th>마지막</th><th>결과</th></tr>")
    for r in lanes:
        r = (r + [""] * 5)[:5]
        a(f"<tr><td class='name'>{inline(LANE_NAMES.get(r[0], r[0]))}</td><td style='white-space:nowrap'>{inline(r[2])}</td>"
          f"<td><span class='clip' title='{html.escape(plain(r[3]))}'>{inline(r[3])}</span></td></tr>")
    a("</table></div>")

    a("<details><summary>장부 최근 15줄 · 봇 원본 기록 펼치기</summary><div class='panel'><table><tr><th>날짜</th><th>내용</th><th class='num'>원</th></tr>")
    for r in sorted(led, key=lambda r: r[0], reverse=True)[:15]:
        r = (r + [""] * 5)[:5]
        a(f"<tr><td style='white-space:nowrap'>{html.escape(r[0][5:])}</td><td>{inline(r[2])}</td><td class='num'>{inline(r[3])}</td></tr>")
    a("</table></div><div class='panel' style='margin-top:12px'><table>")
    for label, path in [("태블릿1 진행", f"{WORK}/t1/progress.log"), ("태블릿1 판단", f"{WORK}/t1/decision.log"),
                        ("태블릿2 진행", os.path.join(SSAL, "rewards/tablet2/progress.log")), ("태블릿2 판단", f"{WORK}/t2/decision.log")]:
        a(f"<tr><td class='name'>{label}</td><td class='mono'>{html.escape(tail(path)[:300])}</td></tr>")
    a("</table></div></details></main></body></html>")

    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="") as f:
        f.write("".join(h))
    os.replace(tmp, OUT)


if __name__ == "__main__":
    loop = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    if not loop:
        build()
    else:
        import subprocess
        while True:
            r = subprocess.run([sys.executable, os.path.abspath(__file__)], capture_output=True, text=True)
            if r.returncode:
                print(datetime.now().strftime("%H:%M:%S"), "build error", r.stderr[-500:], flush=True)
            time.sleep(loop)

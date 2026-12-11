import html, json, os, re, sys, time
from datetime import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
SSAL = os.path.dirname(ROOT)
WORK = "D:/Temp/freecash-work"
OUT = os.path.join(ROOT, "index.html")

LANE_NAMES = {
    "naver-points": "네이버 포인트", "contests": "공모전", "events": "이벤트", "life-channel": "생활 채널",
    "platforms": "리워드 플랫폼", "rewards": "리서치",
}

CSS = """
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
:root{--bg:#f4f3ef;--panel:#fff;--line:#e3e0d8;--ink:#1d1f1c;--ink2:#5b5f57;--ink3:#6b6f66;
--go:#256b42;--go-bg:#e3f2e8;--low:#7f560a;--low-bg:#f8eed8;--stop:#62655e;--stop-bg:#ecebe6;--bad:#b3261e;--bad-bg:#fbe5e2;
--accent:#2e7d4f;--r:10px}
*{box-sizing:border-box}
html{background:var(--bg)}
body{margin:0;font:15px/1.55 'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;color:var(--ink);
font-feature-settings:'tnum' 1;-webkit-font-smoothing:antialiased}
::selection{background:#cfe6d7;color:var(--ink)}
::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:#cfccc3;border-radius:5px}
main{max-width:1320px;margin:0 auto;padding:28px 24px 64px}
header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:22px}
h1{font-size:26px;letter-spacing:-0.02em;margin:0;font-weight:750}
.stamp{color:var(--ink3);font-size:13px}
.live{display:flex;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:4px 10px;border-radius:999px;background:var(--panel);border:1px solid var(--line);color:var(--ink2)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--stop)}
.dot.go{background:var(--go)}.dot.low{background:#d39a1c}.dot.bad{background:var(--bad)}
.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;margin-bottom:28px}
.summary>div{background:var(--panel);padding:14px 18px}
.summary .k{font-size:12.5px;color:var(--ink2)}
.summary .v{font-size:26px;font-weight:750;letter-spacing:-0.02em;margin-top:2px}
.summary .s{font-size:12.5px;color:var(--ink3)}
.summary .v.alert{color:var(--bad)}
.cols{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:28px;align-items:start}
section{margin-bottom:30px}
h2{font-size:15.5px;font-weight:700;margin:0 0 10px;display:flex;align-items:baseline;gap:8px}
h2 small{font-weight:500;color:var(--ink3);font-size:12.5px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.tablet{padding:6px 16px 10px}
.tablet+.tablet{border-top:1px solid var(--line)}
.tablet h3{font-size:12.5px;color:var(--ink2);font-weight:600;margin:10px 0 4px;letter-spacing:.02em}
.game{display:grid;grid-template-columns:150px 1fr auto;gap:4px 14px;padding:10px 0;border-top:1px solid #efede7;align-items:start}
.tablet h3+.game{border-top:0}
.game .name{font-weight:650}
.game .wall{font-size:12px;color:var(--ink3)}
.game .now{font-size:13.5px;color:var(--ink2)}
.game .next{font-size:14px}
.game .next b{font-weight:650}
.game .later{font-size:12.5px;color:var(--ink3)}
.game.stop .name,.game.stop .next{color:var(--stop)}
.tag{white-space:nowrap;font-size:12px;padding:2px 9px;border-radius:999px;font-weight:550}
.tag.go{background:var(--go-bg);color:var(--go)}.tag.low{background:var(--low-bg);color:var(--low)}.tag.stop{background:var(--stop-bg);color:var(--stop)}
.bal{padding:12px 16px;border-top:1px solid #efede7}
.bal:first-child{border-top:0}
.bal .row{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.bal .n{font-weight:600}
.bal .v{font-weight:700;font-size:17px}
.bar{height:6px;background:#ebe8e0;border-radius:3px;overflow:hidden;margin:7px 0 5px}
.bar i{display:block;height:100%;background:var(--accent);border-radius:3px}
.bal .g{font-size:12.5px;color:var(--ink2)}.bal .note{font-size:12px;color:var(--ink3)}
.gate{padding:11px 16px;border-top:1px solid #efede7}
.gate:first-child{border-top:0}
.gate .t{font-size:14px}.gate .d{font-size:12.5px;color:var(--ink2);margin-top:2px}
.gate .id{font-size:11.5px;color:var(--ink3);margin-right:6px}
.tl{list-style:none;margin:0;padding:4px 0}
.tl li{display:grid;grid-template-columns:86px 112px 1fr;gap:10px;padding:7px 16px;font-size:14px;border-top:1px solid #f0eee8}
.tl li:first-child{border-top:0}
.tl .time{color:var(--ink3);font-size:12.5px;padding-top:1px}
.lane{justify-self:start;align-self:start;font-size:12px;padding:1px 8px;border-radius:6px;background:#eef0ea;color:#40463d;white-space:nowrap}
.tl li.warn{background:#fff8f6}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:9px 14px;border-top:1px solid #efede7;vertical-align:top;font-size:13.5px}
th{background:#f7f6f2;font-weight:600;color:var(--ink2);font-size:12.5px;border-top:0}
td.num{text-align:right;white-space:nowrap}
td.lane-n{white-space:nowrap;font-weight:600}
td.res{max-width:560px}
.mono{font-family:'Cascadia Mono',Consolas,monospace;font-size:12px;color:#3d423b;word-break:break-all}
.fresh{white-space:nowrap}
details summary{cursor:pointer;color:var(--ink2);font-size:13px;margin:4px 0 10px}
@media (max-width:980px){.cols{grid-template-columns:minmax(0,1fr)}.summary{grid-template-columns:repeat(2,1fr)}.game{grid-template-columns:1fr}.game .tag{justify-self:start}.tl li{grid-template-columns:1fr;gap:2px}.panel{overflow-x:auto}}
"""


def read(path):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def tail(path, n=1):
    lines = [l for l in read(path).splitlines() if l.strip()]
    return lines[-n:]


def md_table(text, heading):
    m = re.search(r"^##\s*" + re.escape(heading) + r".*?$(.*?)(?=^## |\Z)", text, re.S | re.M)
    if not m:
        return []
    rows = []
    for line in m.group(1).splitlines():
        if not line.startswith("|") or set(line.replace("|", "").strip()) <= set("-: "):
            continue
        rows.append([c.strip() for c in line.strip().strip("|").split("|")])
    return rows[1:] if rows else []


def md_inline(s):
    s = html.escape(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"`(.+?)`", r"<code>\1</code>", s)


def money(v, unit):
    return f"${v:,.2f}" if unit == "$" else f"₩{v:,.0f}"


def age_min(path):
    return (time.time() - os.path.getmtime(path)) / 60 if os.path.exists(path) else None


def tone_for_age(m):
    if m is None:
        return "bad"
    return "go" if m < 6 else ("low" if m < 20 else "bad")


def build():
    t = json.loads(read(os.path.join(ROOT, "targets.json")) or "{}")
    status = read(os.path.join(SSAL, "STATUS.md"))
    ledger = read(os.path.join(SSAL, "LEDGER.md"))
    lanes = md_table(status, "레인 상태")
    gates = md_table(status, "사용자 결정 대기")
    led = [[c.strip() for c in l.strip().strip("|").split("|")] for l in ledger.splitlines() if re.match(r"^\| 20\d\d-", l)]
    led.sort(key=lambda r: r[0], reverse=True)
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    md_today = f"{now.month}/{now.day}"

    def amt(r):
        d = re.sub(r"[^\d-]", "", r[3]) if len(r) > 3 else ""
        return int(d) if d not in ("", "-") else 0
    today_sum = sum(amt(r) for r in led if r[0] == today)

    tl = []
    for l in read(os.path.join(ROOT, "timeline.md")).splitlines():
        m = re.match(r"^- (\d+/\d+) (\S+) \*\*\[(.+?)\]\*\* (.*)$", l)
        if m:
            tl.append(m.groups())
    tl_today = [x for x in tl if x[0] == md_today] or tl[-20:]

    fc = next((b for b in t.get("balances", []) if b["name"] == "Freecash"), None)
    games = t.get("games", [])
    active = sum(1 for g in games if g.get("tone") != "stop")
    real_gates = [g for g in gates if g and g[0].startswith("G") and not re.search(r"결정됨|해소|착수함", " ".join(g[2:4]))]

    sources = [("태블릿1", f"{WORK}/t1/decision.log"), ("태블릿2", f"{WORK}/t2/decision.log"),
               ("토이 삼국", f"{WORK}/t1/toy_state.txt"), ("현황 기록", os.path.join(ROOT, "timeline.md"))]

    h = []
    a = h.append
    a("<!DOCTYPE html><html lang='ko'><head><meta charset='utf-8'><meta http-equiv='refresh' content='60'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'><title>쌀먹 현황판</title>")
    a(f"<style>{CSS}</style></head><body><main>")

    a("<header><div><h1>쌀먹 현황판</h1>"
      f"<div class='stamp'>{now:%m/%d %H:%M} 자동 갱신 · 1분마다 새로고침 · 목표·잔액 기준 {html.escape(t.get('updated',''))}</div></div><div class='live'>")
    for label, path in sources:
        m = age_min(path)
        txt = "없음" if m is None else (f"{m:.0f}분 전" if m >= 1 else "방금")
        a(f"<span class='chip'><span class='dot {tone_for_age(m)}'></span>{label} {txt}</span>")
    a("</div></header>")

    a("<div class='summary'>")
    a(f"<div><div class='k'>오늘 장부 합계</div><div class='v'>₩{today_sum:,}</div><div class='s'>LEDGER 오늘 적립·당첨</div></div>")
    if fc:
        a(f"<div><div class='k'>Freecash 첫 출금까지</div><div class='v'>{money(max(0, fc['goal']-fc['now']), '원')}</div>"
          f"<div class='s'>{money(fc['now'],'원')} / {money(fc['goal'],'원')}</div></div>")
    a(f"<div><div class='k'>돌리는 게임</div><div class='v'>{active}<span style='font-size:15px;color:var(--ink3)'> / {len(games)}</span></div><div class='s'>태블릿 2대</div></div>")
    a(f"<div><div class='k'>내 결정 대기</div><div class='v{' alert' if real_gates else ''}'>{len(real_gates)}건</div><div class='s'>아래 「결정 대기」 참고</div></div>")
    a("</div>")

    a("<div class='cols'><div>")

    a("<section><h2>태블릿 게임 오퍼 <small>다음 보상 기준</small></h2><div class='panel'>")
    for tab in sorted({g["tablet"] for g in games}):
        a(f"<div class='tablet'><h3>{html.escape(tab)}</h3>")
        for g in [g for g in games if g["tablet"] == tab]:
            tone = g.get("tone", "go")
            a(f"<div class='game {tone}'><div><div class='name'>{html.escape(g['game'])}</div><div class='wall'>{html.escape(g['wall'])}</div></div>"
              f"<div><div class='next'><b>{html.escape(g['next'])}</b></div><div class='now'>지금 {html.escape(g['now'])}</div>"
              f"<div class='later'>{html.escape(g['later'])}</div></div>"
              f"<span class='tag {tone}'>{html.escape(g['state'])}</span></div>")
        a("</div>")
    a("</div></section>")

    a(f"<section><h2>오늘 타임라인 <small>{len(tl_today)}건 · 최신이 위</small></h2><div class='panel'><ul class='tl'>")
    for d, tm, lane, body in reversed(tl_today):
        warn = " warn" if "⚠" in body else ""
        a(f"<li class='{warn.strip()}'><span class='time'>{d} {html.escape(tm)}</span><span class='lane'>{html.escape(lane)}</span><span>{md_inline(body)}</span></li>")
    a("</ul></div></section>")

    a("<section><h2>레인별 최근 실행</h2><div class='panel'><table><tr><th>레인</th><th>마지막</th><th>결과</th><th>다음</th></tr>")
    for r in lanes:
        r = (r + [""] * 5)[:5]
        name = LANE_NAMES.get(r[0], r[0])
        a(f"<tr><td class='lane-n'>{md_inline(name)}</td><td class='fresh'>{md_inline(r[2])}</td><td class='res'>{md_inline(r[3])}</td><td class='fresh'>{md_inline(r[4])}</td></tr>")
    a("</table></div></section>")

    a("</div><div>")

    a("<section><h2>잔액과 출금 목표</h2><div class='panel'>")
    for b in t.get("balances", []):
        pct = min(100, b["now"] / b["goal"] * 100) if b.get("goal") else 100
        left = f" · {money(b['goal'] - b['now'], b['unit'])} 남음" if b.get("goal") and b["goal"] > b["now"] else ""
        a(f"<div class='bal'><div class='row'><span class='n'>{html.escape(b['name'])}</span><span class='v'>{money(b['now'], b['unit'])}</span></div>"
          f"<div class='bar'><i style='width:{pct:.1f}%'></i></div><div class='g'>{html.escape(b['goal_label'])}{left}</div>"
          + (f"<div class='note'>{html.escape(b['note'])}</div>" if b.get("note") else "") + "</div>")
    a("</div></section>")

    a(f"<section><h2>내 결정 대기 <small>{len(real_gates)}건</small></h2><div class='panel'>")
    for r in real_gates:
        r = (r + [""] * 5)[:5]
        a(f"<div class='gate'><div class='t'><span class='id'>{html.escape(r[0])} · {html.escape(LANE_NAMES.get(r[1], r[1]))}</span>{md_inline(r[2])}</div><div class='d'>{md_inline(r[3])}</div></div>")
    a("</div></section>")

    a("<section><h2>최근 장부</h2><div class='panel'><table><tr><th>날짜</th><th>내용</th><th>원</th></tr>")
    for r in led[:12]:
        r = (r + [""] * 5)[:5]
        a(f"<tr><td class='fresh'>{html.escape(r[0][5:])}</td><td>{md_inline(r[2])}</td><td class='num'>{md_inline(r[3])}</td></tr>")
    a("</table></div></section>")

    a("<section><h2>봇 원본 기록 <small>마지막 줄</small></h2><div class='panel'><table>")
    for label, path in [("태블릿1 진행", f"{WORK}/t1/progress.log"), ("태블릿1 판단", f"{WORK}/t1/decision.log"),
                        ("태블릿2 진행", os.path.join(SSAL, "rewards/tablet2/progress.log")), ("태블릿2 판단", f"{WORK}/t2/decision.log")]:
        last = tail(path)
        a(f"<tr><td class='lane-n'>{label}</td><td class='mono'>{html.escape((last[0] if last else '(없음)')[:300])}</td></tr>")
    a("</table></div></section>")

    a("</div></div></main></body></html>")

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

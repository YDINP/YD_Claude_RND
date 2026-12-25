import html, json, os, re, sys, time
from datetime import datetime, timedelta

ROOT = os.path.dirname(os.path.abspath(__file__))
SSAL = os.path.dirname(ROOT)
REPO = os.path.dirname(SSAL)
WORK = "D:/Temp/freecash-work"
OUT = os.path.join(ROOT, "index.html")
SNAP = os.path.join(ROOT, "snapshots.json")
SUBMITTED = os.path.join(REPO, "reports", "공모전", "제출완료목록.md")
USD = 1400

LANE_NAMES = {
    "naver-points": "네이버 포인트", "contests": "공모전", "events": "이벤트", "life-channel": "생활 채널",
    "platforms": "플랫폼", "rewards": "리워드", "freecash": "Freecash", "포인트": "네이버 포인트",
}
STATE = {"go": "진행", "wait": "대기", "user": "사용자 할 일", "hold": "보류", "low": "느림", "stop": "중지"}
STATE_ORDER = {"user": 0, "go": 1, "wait": 2, "low": 3, "hold": 4, "stop": 5}

CSS = """
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
:root{color-scheme:dark;
--bg:#111412;--panel:#181c19;--raise:#1f241f;--line:#2a302b;--soft:#222823;
--ink:#e6eae4;--ink2:#a8b0a5;--ink3:#868e83;
--go:#6fd394;--go-bg:#1b3325;--wait:#e3b75a;--wait-bg:#372c14;--user:#8fb8ff;--user-bg:#1c2a44;
--stop:#959c92;--stop-bg:#262a26;--bad:#ff8574;--bad-bg:#3d1f1b;--bar:#2e3a31;--r:10px}
:root[data-theme=light]{color-scheme:light;
--bg:#f3f2ee;--panel:#fff;--raise:#f8f7f3;--line:#e2dfd7;--soft:#efede6;
--ink:#1c1e1b;--ink2:#4f544b;--ink3:#686c63;
--go:#22663f;--go-bg:#e2f1e7;--wait:#7f560a;--wait-bg:#f8eed8;--user:#1f4f9e;--user-bg:#e3ecfb;
--stop:#5f625b;--stop-bg:#ebeae5;--bad:#a8261e;--bad-bg:#fbe7e4;--bar:#dfe4dc}
*{box-sizing:border-box}html{background:var(--bg)}
body{margin:0;font:15px/1.55 'Pretendard Variable',Pretendard,'Malgun Gothic',sans-serif;color:var(--ink);
font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;word-break:keep-all;overflow-wrap:anywhere}
::selection{background:var(--go-bg);color:var(--ink)}
:focus-visible{outline:2px solid var(--user);outline-offset:2px;border-radius:4px}
main{max-width:1240px;margin:0 auto;padding:24px 22px 64px}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px}
h1{font-size:22px;letter-spacing:-.02em;margin:0;font-weight:760}
.stamp{color:var(--ink3);font-size:13px;margin-top:2px}
.theme{font:inherit;font-size:13px;color:var(--ink2);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:5px 12px;cursor:pointer}
.theme:hover{color:var(--ink);border-color:var(--ink3)}
a.theme{text-decoration:none;display:inline-block}
h2{font-size:15px;font-weight:700;margin:30px 0 10px;letter-spacing:-.01em;display:flex;align-items:baseline;gap:8px}
h2 small{font-weight:500;color:var(--ink3);font-size:13px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);background:var(--panel);border:1px solid var(--line);border-radius:var(--r)}
.kpi{padding:16px 20px;border-left:1px solid var(--line);min-width:0}.kpi:first-child{border-left:0}
.kpi .k{font-size:13px;color:var(--ink2)}
.kpi .v{font-size:28px;font-weight:740;letter-spacing:-.02em;line-height:1.2;margin-top:4px;white-space:nowrap}
.kpi .d{font-size:13px;margin-top:4px;color:var(--ink3)}
.kpi .meter{margin-top:8px}
.up{color:var(--go)}.down{color:var(--bad)}.flat{color:var(--ink3)}
.meter{height:6px;background:var(--bar);border-radius:3px;overflow:hidden}
.meter i{display:block;height:100%;background:var(--go);border-radius:3px}
.meter.wait i{background:var(--wait)}
.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--stop);margin-right:5px;vertical-align:1px}
.dot.go{background:var(--go)}.dot.low{background:var(--wait)}.dot.bad{background:var(--bad)}
.tag{display:inline-block;white-space:nowrap;font-size:12px;line-height:1.5;padding:1px 8px;border-radius:5px;font-weight:600}
.tag.go{background:var(--go-bg);color:var(--go)}.tag.wait,.tag.low{background:var(--wait-bg);color:var(--wait)}
.tag.user{background:var(--user-bg);color:var(--user)}.tag.stop,.tag.hold{background:var(--stop-bg);color:var(--stop)}
.tag.bad{background:var(--bad-bg);color:var(--bad)}
.duo{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:start}
.todo{border-color:color-mix(in srgb,var(--user) 45%,var(--line))}
.todo .row{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:11px 16px;border-top:1px solid var(--soft)}
.todo .row:first-child{border-top:0}
.todo .t{font-weight:640}.todo .w{grid-column:1/2;font-size:13px;color:var(--ink2)}
.todo .row .due{grid-row:1/3;grid-column:2;align-self:center}
.todo .gate .t{font-weight:560;color:var(--ink2);font-size:14px}
.dl{list-style:none;margin:0;padding:0}
.dl li{display:grid;grid-template-columns:64px 48px 1fr;gap:10px;align-items:baseline;padding:9px 16px;border-top:1px solid var(--soft);font-size:14px}
.dl li:first-child{border-top:0}
.dl .date{color:var(--ink2);font-size:13px}
.dl .dd{font-size:12.5px;font-weight:650;color:var(--ink3);text-align:right}
.dl .dd.hot{color:var(--bad)}.dl .dd.near{color:var(--wait)}
.dl .who{font-size:12px;color:var(--user);margin-left:6px}
.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--ink3);margin-left:auto;font-weight:500}
.plats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.plat{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:13px 15px;display:flex;flex-direction:column;gap:5px;min-width:0}
.plat.user{border-color:color-mix(in srgb,var(--user) 40%,var(--line))}
.plat .top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.plat .name{font-weight:700;font-size:15px}.plat .kind{font-size:12px;color:var(--ink3);margin-left:6px;font-weight:500}
.plat .amt{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:2px}
.plat .amt b{font-size:19px;font-weight:720;letter-spacing:-.01em}
.plat .amt span{font-size:12.5px;color:var(--ink3)}
.plat .now{font-size:13.5px;color:var(--ink2)}
.plat .next{font-size:13.5px;color:var(--ink)}.plat .next::before{content:'다음 ';color:var(--ink3)}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:10px 14px;border-top:1px solid var(--soft);vertical-align:top;font-size:14px}
th{background:var(--raise);font-weight:600;color:var(--ink2);font-size:12.5px;border-top:0;white-space:nowrap}
td.num,th.num{text-align:right;white-space:nowrap}
td.name{font-weight:640;white-space:nowrap}
td.sub{color:var(--ink2);font-size:13px}
.days{display:flex;align-items:flex-end;gap:10px;height:120px;padding:16px 16px 0}
.day{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
.day .bar{width:100%;max-width:46px;background:var(--bar);border-radius:4px 4px 0 0;min-height:2px}
.day.today .bar{background:var(--go)}
.day .amt{font-size:12px;color:var(--ink2);margin-bottom:4px;white-space:nowrap}
.daylabels{display:flex;gap:10px;padding:6px 16px 12px;border-top:1px solid var(--soft)}
.daylabels span{flex:1;text-align:center;font-size:12px;color:var(--ink3)}
.daylabels span.today{color:var(--ink);font-weight:650}
.tl{list-style:none;margin:0;padding:0}
.tl li{display:grid;grid-template-columns:92px 92px 1fr;gap:10px;padding:9px 16px;border-top:1px solid var(--soft);font-size:14px}
.tl li:first-child{border-top:0}
.tl .time{color:var(--ink3);font-size:12.5px;padding-top:1px;white-space:nowrap}
.lane{align-self:start;justify-self:start;font-size:12px;padding:1px 7px;border-radius:5px;background:var(--raise);color:var(--ink2);white-space:nowrap;border:1px solid var(--line)}
.tl li.warn .body::before{content:'주의 ';color:var(--bad);font-weight:650}
.clip{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
details{margin-top:10px}
details>summary{cursor:pointer;color:var(--ink2);font-size:13.5px;padding:8px 2px;list-style-position:inside}
details>summary:hover{color:var(--ink)}
details.fold>summary{padding:10px 16px;border-top:1px solid var(--soft)}
code{font-family:'Cascadia Mono',Consolas,monospace;font-size:12.5px;background:var(--raise);padding:0 4px;border-radius:4px}
.mono{font-family:'Cascadia Mono',Consolas,monospace;font-size:12px;color:var(--ink2);word-break:break-all}
.shelf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px;padding:4px 16px}
.shelf div{padding:8px 0;border-top:1px solid var(--soft);font-size:13.5px}
.shelf b{font-weight:640;margin-right:8px}.shelf span{color:var(--ink2)}
@media (max-width:980px){.plats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:820px){.kpis{grid-template-columns:repeat(2,1fr)}.kpi:nth-child(3){border-left:0}.kpi:nth-child(n+3){border-top:1px solid var(--line)}
.duo{grid-template-columns:minmax(0,1fr)}.tl li{grid-template-columns:78px 1fr}.tl .lane{display:none}.panel{overflow-x:auto}}
@media (max-width:560px){main{padding:16px 12px 48px}.kpi{padding:13px 14px}.kpi .v{font-size:22px}.plats{grid-template-columns:minmax(0,1fr)}
.shelf{grid-template-columns:minmax(0,1fr)}.games .later{display:none}th,td{padding:9px 10px}}
"""

THEME_JS = """<script>
(function(){var r=document.documentElement,k='ssalmeok-theme';var t=localStorage.getItem(k);if(t)r.dataset.theme=t;
window.toggleTheme=function(){var n=r.dataset.theme==='light'?'dark':'light';r.dataset.theme=n;localStorage.setItem(k,n);
var b=document.getElementById('themebtn');if(b)b.textContent=n==='light'?'어두운 테마':'밝은 테마'};
document.addEventListener('DOMContentLoaded',function(){var b=document.getElementById('themebtn');if(b)b.textContent=r.dataset.theme==='light'?'어두운 테마':'밝은 테마'});
var o=JSON.parse(sessionStorage.getItem('ssalmeok-open')||'{}');
document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('details[id]').forEach(function(d){if(o[d.id])d.open=true;
d.addEventListener('toggle',function(){o[d.id]=d.open;sessionStorage.setItem('ssalmeok-open',JSON.stringify(o))})})});
})();</script>"""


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


def delta(cur, prev, unit, word="어제보다 "):
    if prev is None:
        return "<span class='flat'>어제 기록 없음</span>"
    d = cur - prev
    if abs(d) < (0.005 if unit == "$" else 0.5):
        return "<span class='flat'>어제와 같음</span>"
    cls = "up" if d > 0 else "down"
    sign = "+" if d > 0 else "−"
    return f"<span class='{cls}'>{word}{sign}{money(abs(d), unit)}</span>"


def age_min(path):
    return (time.time() - os.path.getmtime(path)) / 60 if os.path.exists(path) else None


def tone(m):
    return "bad" if m is None else ("go" if m < 15 else ("low" if m < 45 else "bad"))


def ago(m):
    return "기록 없음" if m is None else ("방금" if m < 1 else (f"{m:.0f}분 전" if m < 90 else f"{m / 60:.0f}시간 전"))


def parse_md_date(s, year):
    m = re.search(r"(\d{1,2})/(\d{1,2})", s)
    if not m:
        return None
    try:
        return datetime(year, int(m.group(1)), int(m.group(2)))
    except ValueError:
        return None


def parse_timeline(now):
    out, cur = [], None
    for l in read(os.path.join(ROOT, "timeline.md")).splitlines():
        m = re.match(r"^- (?:(\d+)/(\d+) )?(\d{1,2}:\d\dx?|\d{1,2}:\dx)\s+(?:\*\*\[(.+?)\]\*\*\s*)?(.*)$", l)
        if not m:
            continue
        mo, dy, tm, lane, body = m.groups()
        if mo:
            cur = (int(mo), int(dy))
        if not cur:
            continue
        out.append((cur, tm, lane or "", body))
    out.sort(key=lambda x: (x[0], x[1].replace("x", "0")))
    return out


BLOG_CSS = """
.blogs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.blog{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:15px 17px;min-width:0}
.blog.fail{border-color:color-mix(in srgb,var(--bad) 45%,var(--line))}
.blog .top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.blog .name{font-weight:700;font-size:16px;color:var(--ink);text-decoration:none}.blog .name:hover{text-decoration:underline}
.blog .kind{font-size:12px;color:var(--ink3);white-space:nowrap}
.blog .nums{display:flex;align-items:baseline;gap:12px;margin:8px 0 2px;flex-wrap:wrap}
.blog .big{font-size:42px;font-weight:760;letter-spacing:-.03em;line-height:1.1}
.blog .sub{font-size:13px;color:var(--ink2)}
.blog .days{height:74px;padding:10px 0 0;gap:5px}.blog .day .amt{font-size:11px;margin-bottom:2px}.blog .day .bar{max-width:28px}
.blog .daylabels{gap:5px;padding:4px 0 8px}.blog .daylabels span{font-size:11px}
.blog h3{font-size:12.5px;color:var(--ink3);font-weight:600;margin:8px 0 2px}
.blog ol{list-style:none;margin:0;padding:0}
.blog li{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid var(--soft);font-size:13.5px}
.blog li a{color:var(--ink);text-decoration:none}.blog li a:hover{text-decoration:underline}
.blog li b{white-space:nowrap}
.blog .err{font-size:12.5px;color:var(--bad);margin-top:8px}
.blog .note{font-size:12.5px;color:var(--ink3);margin-top:8px}
.total{padding:18px 22px}.total .v{font-size:52px;font-weight:760;letter-spacing:-.03em;line-height:1.15}
.total .d{font-size:13.5px;color:var(--ink2)}
.trend th,.trend td{text-align:right;white-space:nowrap}.trend th:first-child,.trend td:first-child{text-align:left}
@media (max-width:980px){.blogs{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.blogs{grid-template-columns:minmax(0,1fr)}}
"""


def arrow(cur, prev):
    if cur is None or prev is None:
        return "<span class='flat'>비교 없음</span>"
    d = cur - prev
    if not d:
        return "<span class='flat'>어제와 같음</span>"
    return f"<span class='{'up' if d > 0 else 'down'}'>{'↑' if d > 0 else '↓'}{abs(d):,}</span>"


def build_blogs(now):
    data = json.loads(read(os.path.join(ROOT, "blog-stats.json")) or "{}")
    blogs = data.get("blogs", [])
    today = now.strftime("%Y-%m-%d")
    fresh = data.get("date") == today
    esc = lambda v: html.escape(str(v))
    num = lambda v: "—" if v is None else f"{v:,}"
    stamp = datetime.fromisoformat(data["updated"].replace("Z", "+00:00")).astimezone().strftime("%m월 %d일 %H:%M") if data.get("updated") else "없음"
    days = [(now - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(13, -1, -1)]
    failed = [b for b in blogs if b.get("error")]

    h = []
    a = h.append
    a("<!DOCTYPE html><html lang='ko' data-theme='dark'><head><meta charset='utf-8'><meta http-equiv='refresh' content='60'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'><meta name='color-scheme' content='dark light'>"
      f"<title>블로그 통계</title><style>{CSS}{BLOG_CSS}</style>{THEME_JS}</head><body><main>")
    a(f"<header><div><h1>블로그 통계</h1><div class='stamp'>마지막 수집 {stamp} · 1시간마다 (07~24시)"
      + (" · <span class='down'>오늘 수집 전</span>" if blogs and not fresh else "")
      + (f" · <span class='down'>실패 {esc(', '.join(b['name'] for b in failed))}</span>" if failed else "")
      + "</div></div><span class='nav'><a class='theme' href='index.html'>현황판으로</a> <a class='theme' href='sales.html'>판매</a> "
        "<button class='theme' id='themebtn' type='button' onclick='toggleTheme()'>밝은 테마</button></span></header>")

    val = lambda b, k: b.get(k) if fresh else None
    total = sum(val(b, "today") or 0 for b in blogs)
    # 오늘 값이 덜 모인 블로그(뭉게)는 증감 비교에서 뺀다
    cmp_ = [b for b in blogs if not b.get("partial") and val(b, "today") is not None and val(b, "yesterday") is not None]
    partial = [b["name"] for b in blogs if b.get("partial")]
    note = f" · 증감 비교에서 제외(오늘 값 집계 중): {', '.join(partial)}" if partial else ""
    ytotal = sum(b["history"].get(days[-2]) or 0 for b in blogs)
    a(f"<div class='panel total'><div class='d'>오늘 전체 방문자</div><div class='v'>{total:,}<span style='font-size:18px'> 명</span></div>"
      f"<div class='d'>어제 대비 {arrow(sum(b['today'] for b in cmp_), sum(b['yesterday'] for b in cmp_)) if cmp_ else arrow(None, None)}"
      f" · 어제 하루 합계 {ytotal:,}명{esc(note)}</div></div>")

    a("<h2>블로그별</h2><div class='blogs'>")
    for b in blogs:
        t, y = val(b, "today"), b["history"].get(days[-2])
        cum = f" · 누적 {b['total']:,}" if b.get("total") is not None else ""
        views = f" · 오늘 조회 {b['views']:,}" if fresh and b.get("views") is not None else ""
        a(f"<article class='blog{' fail' if b.get('error') else ''}'><div class='top'><a class='name' href='{esc(b['url'])}' target='_blank' rel='noopener'>{esc(b['name'])}</a>"
          f"<span class='kind'>{esc(b['kind'])}</span></div>"
          f"<div class='nums'><span class='big'>{num(t)}</span><span class='sub'>오늘 방문자 · "
          + ("집계 중" if b.get("partial") else arrow(t, y)) + f"</span></div><div class='sub'>어제 {num(y)}{views}{cum}</div>")
        week = days[-7:]
        mx = max([b["history"].get(d) or 0 for d in week] + [1])
        a("<div class='days'>")
        for d in week:
            v = b["history"].get(d)
            a(f"<div class='day{' today' if d == today else ''}'><div class='amt'>{num(v)}</div><div class='bar' style='height:{max(3, (v or 0) / mx * 70):.0f}%'></div></div>")
        a("</div><div class='daylabels'>" + "".join(f"<span class='{'today' if d == today else ''}'>{'오늘' if d == today else int(d[8:])}</span>" for d in week) + "</div>")
        top = b.get("top") or []
        label = "오늘" if b.get("topDay") == "today" and fresh else ("어제" if fresh else "지난")
        a(f"<h3>{label} 조회수 상위 글</h3>")
        if top:
            a("<ol>" + "".join(f"<li><a href='{esc(p['url'])}' target='_blank' rel='noopener'>{i}. {esc(p['title'])}</a><b>{p['views']:,}회</b></li>"
                               for i, p in enumerate(top, 1)) + "</ol>")
        else:
            a("<div class='sub'>아직 조회된 글 없음</div>")
        if b.get("note"):
            a(f"<div class='note'>{esc(b['note'])}</div>")
        if b.get("error"):
            a(f"<div class='err'>수집 실패: {esc(b['error'])}</div>")
        a("</article>")
    if not blogs:
        a("<div class='blog'>수집 기록 없음 · node ssalmeok/dashboard/blog-stats.mjs</div>")
    a("</div>")

    a("<h2>14일 추이 <small>방문자 · — 는 기록 없음</small></h2><div class='panel' style='overflow-x:auto'><table class='trend'><tr><th>날짜</th>"
      + "".join(f"<th>{esc(b['name'])}</th>" for b in blogs) + "<th>합계</th></tr>")
    for d in reversed(days):
        vals = [b["history"].get(d) for b in blogs]
        known = [v for v in vals if v is not None]
        a(f"<tr><td>{'오늘' if d == today else d[5:].replace('-', '/')}</td>" + "".join(f"<td>{num(v)}</td>" for v in vals)
          + f"<td><b>{num(sum(known) if known else None)}</b></td></tr>")
    a("</table></div></main></body></html>")
    path = os.path.join(ROOT, "blogs.html")
    with open(path + ".tmp", "w", encoding="utf-8", newline="") as f:
        f.write("".join(h))
    os.replace(path + ".tmp", path)


SALES_CSS = """
.sums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.sums .v{font-size:36px}
.blog .money{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.blog .money .big{font-size:30px}
.blog .gauge{height:8px;border-radius:4px;background:var(--soft);overflow:hidden;margin:4px 0}
.blog .gauge i{display:block;height:100%;background:var(--ink2)}
@media (max-width:980px){.sums{grid-template-columns:repeat(2,minmax(0,1fr))}}
"""


def build_sales(now):
    data = json.loads(read(os.path.join(ROOT, "sales-stats.json")) or "{}")
    plats = data.get("platforms", [])
    today = now.strftime("%Y-%m-%d")
    fresh = data.get("date") == today
    esc = lambda v: html.escape(str(v))
    num = lambda v: "—" if v is None else f"{v:,}"
    krw = lambda v: "—" if v is None else f"{v:,}원"
    stamp = datetime.fromisoformat(data["updated"].replace("Z", "+00:00")).astimezone().strftime("%m월 %d일 %H:%M") if data.get("updated") else "없음"
    login = [p["name"] for p in plats if p.get("status") == "login"]
    failed = [p["name"] for p in plats if p.get("status") == "error"]

    def money(v, cur):
        if v is None:
            return "미확정"
        return f"{v:,.0f}원" if cur == "KRW" else f"{'¥' if cur == 'JPY' else '$'}{v:,.2f}"

    def total(key):
        vals = [p.get(key) for p in plats if p.get(key) is not None]
        return sum(vals) if vals else None

    h = []
    a = h.append
    a("<!DOCTYPE html><html lang='ko' data-theme='dark'><head><meta charset='utf-8'><meta http-equiv='refresh' content='60'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'><meta name='color-scheme' content='dark light'>"
      f"<title>판매처</title><style>{CSS}{BLOG_CSS}{SALES_CSS}</style>{THEME_JS}</head><body><main>")
    a(f"<header><div><h1>판매처</h1><div class='stamp'>마지막 수집 {stamp} · 하루 3번 (09·15·21시)"
      + (" · <span class='down'>오늘 수집 전</span>" if plats and not fresh else "")
      + (f" · <span class='down'>로그인 필요 {esc(', '.join(login))}</span>" if login else "")
      + (f" · <span class='down'>실패 {esc(', '.join(failed))}</span>" if failed else "")
      + "</div></div><span class='nav'><a class='theme' href='index.html'>현황판으로</a> <a class='theme' href='blogs.html'>블로그 통계</a> "
        "<button class='theme' id='themebtn' type='button' onclick='toggleTheme()'>밝은 테마</button></span></header>")

    month_n = sum(p.get("monthCount") or 0 for p in plats)
    today_n = sum(p.get("todayCount") or 0 for p in plats) if fresh else None
    unknown = [p["name"] for p in plats if p.get("monthCount") and p.get("monthKrw") is None]
    wait = total("review")
    a("<div class='sums'>")
    for label, value, sub in (
            ("이번 달 판매", krw(total("monthKrw")), f"{month_n}건" + (f" · {esc(', '.join(unknown))} 금액 미확정" if unknown else "")),
            ("오늘 판매", "—" if today_n is None else f"{today_n}건", krw(total("todayKrw")) if fresh else "수집 전"),
            ("출금 가능", krw(total("balanceKrw")), "읽을 수 있는 판매처 합계"),
            ("심사 대기", "—" if wait is None else f"{wait}건", "승인 " + num(total("approved")) + " · 거절 " + num(total("rejected")))):
        a(f"<div class='panel total'><div class='d'>{label}</div><div class='v'>{value}</div><div class='d'>{sub}</div></div>")
    a("</div>")

    a("<h2>판매처별</h2><div class='blogs'>")
    for p in plats:
        status = p.get("status")
        cur = p.get("currency", "KRW")
        a(f"<article class='blog{' fail' if status != 'ok' else ''}'><div class='top'><a class='name' href='{esc(p['url'])}' target='_blank' rel='noopener'>{esc(p['name'])}</a>"
          f"<span class='kind'>{ {'ok': '수집됨', 'login': '로그인 필요', 'error': '수집 실패'}.get(status, '') }</span></div>")
        a(f"<div class='nums'><span class='big'>{num(p.get('products'))}</span><span class='sub'>상품 · 승인 {num(p.get('approved'))} · 심사 {num(p.get('review'))} · 거절 {num(p.get('rejected'))}"
          + (f" · 올릴 것 {p['todo']}" if p.get("todo") else "") + "</span></div>")
        a("<div class='money'>")
        for label, n, v, w in (("오늘", p.get("todayCount") if fresh else None, p.get("todayRev") if fresh else None, p.get("todayKrw") if fresh else None),
                               ("이번 달", p.get("monthCount"), p.get("monthRev"), p.get("monthKrw"))):
            if n is None and v is None:
                main, sub = "—", "&nbsp;"
            else:
                main = krw(w) if w is not None else "미확정"
                sub = (f"{n}건" if n is not None else "") + (f" · {money(v, cur)}" if v and cur != "KRW" else "")
            a(f"<div><div class='sub'>{label}</div><div class='big'>{main}</div><div class='sub'>{sub}</div></div>")
        a("</div>")
        bal, low = p.get("balance"), p.get("min")
        pct = min(100, (bal or 0) / low * 100) if low else 0
        a(f"<div class='sub'>출금 가능 {'—' if bal is None else money(bal, cur)} · 출금선 {esc(p.get('minText', ''))}</div>")
        if low:
            a(f"<div class='gauge'><i style='width:{pct:.0f}%'></i></div>")
        last = p.get("last")
        a("<div class='sub'>최근 판매 " + (f"{esc(last['date'][5:].replace('-', '/'))} {esc(last['title'])}" if last else "없음" if p.get("monthCount") == 0 else "—") + "</div>")
        a(f"<h3>다음 할 일</h3><div class='sub'>{esc(p.get('next', ''))}</div>")
        if p.get("note"):
            a(f"<div class='note'>{esc(p['note'])}</div>")
        if p.get("error"):
            a(f"<div class='err'>수집 실패: {esc(p['error'])}</div>")
        a("</article>")
    if not plats:
        a("<div class='blog'>수집 기록 없음 · node ssalmeok/dashboard/sales-stats.mjs</div>")
    a("</div>")

    a("<h2>14일 추이 <small>판매 건수 · — 는 기록 없음</small></h2><div class='panel' style='overflow-x:auto'><table class='trend'><tr><th>날짜</th>"
      + "".join(f"<th>{esc(p['name'])}</th>" for p in plats) + "<th>합계(원)</th></tr>")
    for i in range(14):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        rows = [p.get("history", {}).get(d, {}) for p in plats]
        won_ = [r["krw"] for r in rows if r.get("krw") is not None]
        a(f"<tr><td>{'오늘' if d == today else d[5:].replace('-', '/')}</td>" + "".join(f"<td>{num(r.get('count'))}</td>" for r in rows)
          + f"<td><b>{num(sum(won_) if won_ else None)}</b></td></tr>")
    a("</table></div></main></body></html>")
    path = os.path.join(ROOT, "sales.html")
    with open(path + ".tmp", "w", encoding="utf-8", newline="") as f:
        f.write("".join(h))
    os.replace(path + ".tmp", path)


def build():
    now = datetime.now()
    try:
        build_sales(now)
    except Exception as e:
        print("sales.html error", e, flush=True)
    try:
        build_blogs(now)
    except Exception as e:
        print("blogs.html error", e, flush=True)
    today = now.strftime("%Y-%m-%d")
    yest = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    t = json.loads(read(os.path.join(ROOT, "targets.json")) or "{}")
    status = read(os.path.join(SSAL, "STATUS.md"))
    ledger = read(os.path.join(SSAL, "LEDGER.md"))
    lanes = md_table(status, "레인 상태")
    gates = [g for g in md_table(status, "사용자 결정 대기")
             if g and g[0].startswith("G") and not re.search(r"결정됨|해소|착수함|결정:", " ".join(g[2:4]))]
    results = md_table(status, "결과 대기 중인 응모")

    led = [[c.strip() for c in l.strip().strip("|").split("|")] for l in ledger.splitlines() if re.match(r"^\| 20\d\d-", l)]

    def amt(r):
        d = re.sub(r"[^\d]", "", r[3]) if len(r) > 3 else ""
        return int(d) if d and "$" not in r[3] else 0

    days = [(now - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(6, -1, -1)]
    by_day = {d: sum(amt(r) for r in led if r[0] == d) for d in days}

    sub = read(SUBMITTED)
    nums = [int(x) for x in re.findall(r"^\|\s*(\d+)\s*\|", sub, re.M)]
    sub_total = max(nums) if nums else 0
    tag_today = f"{now.month}/{now.day}("
    sub_today = sum(1 for l in sub.splitlines() if re.match(r"^\|\s*\d+\s*\|", l) and l.rstrip().rstrip("|").strip().split("|")[-1].strip().startswith(tag_today))

    balances = t.get("balances", [])
    bal = {b["name"]: b for b in balances}
    snaps = json.loads(read(SNAP) or "{}")
    snaps[today] = {b["name"]: b["now"] for b in balances}
    with open(SNAP, "w", encoding="utf-8", newline="") as f:
        json.dump(dict(sorted(snaps.items())[-60:]), f, ensure_ascii=False, indent=1)
    prev_days = [d for d in sorted(snaps) if d < today]
    prev = snaps[prev_days[-1]] if prev_days else {}

    bal_total = sum(won(b["now"], b["unit"]) for b in balances)
    bal_prev = sum(won(prev[b["name"]], b["unit"]) for b in balances if b["name"] in prev)
    bal_comp = sum(won(b["now"], b["unit"]) for b in balances if b["name"] in prev)
    fc = bal.get("Freecash")

    games = t.get("games", [])
    active = [g for g in games if g.get("tone") != "stop"]
    stopped = [g for g in games if g.get("tone") == "stop"]
    logs = [("태블릿1", [f"{WORK}/t1/decision.log", f"{WORK}/t1/progress.log", f"{WORK}/t1/mc_state.txt"]),
            ("태블릿2", [f"{WORK}/t2/decision.log", os.path.join(SSAL, "rewards/tablet2/progress.log")])]
    log_age = {lab: min([m for m in map(age_min, ps) if m is not None], default=None) for lab, ps in logs}
    bots = [g for g in games if g.get("tone") == "go" and tone(log_age.get(g["tablet"])) != "bad"]

    h = []
    a = h.append
    a("<!DOCTYPE html><html lang='ko' data-theme='dark'><head><meta charset='utf-8'><meta http-equiv='refresh' content='60'>"
      "<meta name='viewport' content='width=device-width,initial-scale=1'><meta name='color-scheme' content='dark light'>"
      f"<title>쌀먹 현황판</title><style>{CSS}</style>{THEME_JS}</head><body><main>")

    a(f"<header><div><h1>쌀먹 현황판</h1><div class='stamp'>{now:%m월 %d일 %H:%M} 기준 · 1분마다 새로고침 · 수치 {html.escape(t.get('updated', ''))} 확인</div></div>"
      "<span class='nav'><a class='theme' href='sales.html'>판매</a> <a class='theme' href='blogs.html'>블로그 통계</a> "
      "<button class='theme' id='themebtn' type='button' onclick='toggleTheme()'>밝은 테마</button></span></header>")

    # KPI strip
    a("<section class='kpis' aria-label='핵심 숫자'>")
    dtxt = delta(bal_comp, bal_prev, "원") if prev else "<span class='flat'>어제 기록 없음</span>"
    a(f"<div class='kpi'><div class='k'>총 적립 · 잔액 합계</div><div class='v'>₩{bal_total:,.0f}</div>"
      f"<div class='d'>플랫폼 {len(balances)}곳 · 달러는 ₩{USD:,} 환산</div></div>")
    if fc:
        left = max(0, fc["goal"] - fc["now"])
        pct = min(100, fc["now"] / fc["goal"] * 100)
        a(f"<div class='kpi'><div class='k'>첫 출금까지 · Freecash</div><div class='v'>₩{left:,.0f}</div>"
          f"<div class='meter' role='img' aria-label='{pct:.0f}%'><i style='width:{pct:.1f}%'></i></div>"
          f"<div class='d'>₩{fc['now']:,.0f} / ₩{fc['goal']:,.0f} · {pct:.0f}%</div></div>")
    if prev:
        dv = bal_comp - bal_prev
        cls = "up" if dv > 0.5 else ("down" if dv < -0.5 else "flat")
        vtxt = f"<span class='{cls}'>{'+' if dv > 0.5 else ('−' if dv < -0.5 else '±')}₩{abs(dv):,.0f}</span>"
    else:
        vtxt = "<span class='flat'>—</span>"
    a(f"<div class='kpi'><div class='k'>오늘 증감 · 잔액 기준</div><div class='v'>{vtxt}</div>"
      f"<div class='d'>{prev_days[-1][5:].replace('-', '/') + ' 대비 · ' if prev_days else ''}응모 오늘 {sub_today}건</div></div>")
    if active:
        chips = " · ".join(f"<span class='dot {tone(log_age[l])}'></span>{l} {ago(log_age[l])}" for l, _ in logs)
        a(f"<div class='kpi'><div class='k'>활성 봇</div><div class='v'>{len(bots)}<span style='font-size:16px;color:var(--ink3);font-weight:600'> / {len(active)}개</span></div>"
          f"<div class='d'>{chips}</div></div>")
    a("</section>")

    # user to-do + deadlines
    todo = t.get("todo", [])
    a("<div class='duo'><div>")
    a(f"<h2>사용자 할 일 <small>{len(todo)}건 · 에이전트가 대신 못 하는 일</small></h2><div class='panel todo'>")
    for it in sorted(todo, key=lambda x: x.get("due") or "9999"):
        due = ""
        if it.get("due"):
            dd = (datetime.strptime(it["due"], "%Y-%m-%d").date() - now.date()).days
            due = f"<span class='tag {'bad' if dd <= 0 else ('wait' if dd <= 3 else 'stop')} due'>{'오늘' if dd == 0 else ('지남' if dd < 0 else f'D-{dd}')}</span>"
        a(f"<div class='row'><span class='t'>{html.escape(it['what'])}</span>{due}<span class='w'>{html.escape(it.get('why', ''))}</span></div>")
    for g in gates:
        g = (g + [""] * 5)[:5]
        a(f"<div class='row gate'><span class='t clip'>{html.escape(g[0])} · {inline(g[2])}</span><span class='w clip'>{inline(g[3])}</span></div>")
    a("</div></div><div>")

    dls = []
    for d in t.get("deadlines", []):
        dls.append((datetime.strptime(d["date"], "%Y-%m-%d"), d["what"], d.get("kind", "")))
    for r in results:
        dt = parse_md_date(r[0], now.year) if r else None
        if dt:
            dls.append((dt, f"발표 · {plain(r[1])}", "wait"))
    dls = sorted([x for x in dls if x[0].date() >= now.date()], key=lambda x: x[0])[:10]
    a(f"<h2>마감 임박 <small>{len(dls)}건 · 오늘부터</small></h2><div class='panel'><ul class='dl'>")
    for dt, what, kind in dls:
        dd = (dt.date() - now.date()).days
        cls = "hot" if dd <= 1 else ("near" if dd <= 4 else "")
        who = "<span class='who'>사용자</span>" if kind == "user" else ""
        a(f"<li><span class='date'>{dt.month}/{dt.day} ({'월화수목금토일'[dt.weekday()]})</span>"
          f"<span class='dd {cls}'>{'오늘' if dd == 0 else f'D-{dd}'}</span><span>{html.escape(what)}{who}</span></li>")
    if not dls:
        a("<li><span></span><span></span><span class='flat'>남은 마감 없음</span></li>")
    a("</ul></div></div></div>")

    # ai jobs
    jobs = t.get("aijobs")
    if jobs:
        a(f"<h2>재택 AI 알바 <small>{len(jobs['rows'])}건 · {html.escape(jobs['checked'])}</small></h2><div class='panel games'><table>"
          "<tr><th>곳</th><th>판정</th><th>글의 시급</th><th>확인한 내용</th><th>상태</th></tr>")
        for j in jobs["rows"]:
            a(f"<tr><td class='name'><a href='{html.escape(j['url'])}' target='_blank' rel='noopener' style='color:inherit'>{html.escape(j['name'])}</a></td>"
              f"<td><span class='tag {j['tag']}'>{html.escape(j['label'])}</span></td><td style='white-space:nowrap'>{html.escape(j['claim'])}</td>"
              f"<td class='sub'>{html.escape(j['real'])}</td><td class='sub'>{html.escape(j['act'])}</td></tr>")
        a(f"</table><div class='sub' style='padding:10px 16px;color:var(--ink2);font-size:13px'>{html.escape(jobs['note'])}</div></div>")

    # platforms
    plats = sorted(t.get("platforms", []), key=lambda p: STATE_ORDER.get(p.get("state"), 9))
    counts = {k: sum(1 for p in plats if p.get("state") == k) for k in ("go", "wait", "user")}
    a(f"<h2>플랫폼 <small>{len(plats)}곳</small><span class='legend'>"
      f"<span><span class='dot go'></span>진행 {counts['go']}</span><span><span class='dot low'></span>대기 {counts['wait']}</span>"
      f"<span><span class='dot' style='background:var(--user)'></span>사용자 할 일 {counts['user']}</span></span></h2><div class='plats'>")
    for p in plats:
        st = p.get("state", "wait")
        a(f"<article class='plat {st}'><div class='top'><span><span class='name'>{html.escape(p['name'])}</span>"
          f"<span class='kind'>{html.escape(p.get('kind', ''))}</span></span><span class='tag {st}'>{STATE.get(st, st)}</span></div>")
        b = bal.get(p.get("balance", ""))
        if b:
            pct = min(100, b["now"] / b["goal"] * 100) if b.get("goal") else 100
            a(f"<div class='amt'><b>{money(b['now'], b['unit'])}</b><span>{html.escape(b['goal_label'])}</span></div>"
              f"<div class='meter{' wait' if b.get('pending') else ''}'><i style='width:{pct:.1f}%'></i></div>"
              f"<div class='now'>{delta(b['now'], prev.get(b['name']), b['unit'])}</div>")
        if p.get("entries"):
            a(f"<div class='amt'><b>누계 {sub_total}건</b><span>오늘 {sub_today}건 제출</span></div>")
        a(f"<div class='now'>{html.escape(p['now'])}</div><div class='next'>{html.escape(p['next'])}</div></article>")
    a("</div>")

    # games
    if active:
        a(f"<h2>태블릿 게임 <small>돌고 있는 {len(active)}개 · 다음 보상 기준</small></h2><div class='panel games'><table>"
          "<tr><th>게임</th><th>상태</th><th>지금</th><th>다음 보상</th><th class='later'>그다음</th></tr>")
        for g in sorted(active, key=lambda g: (STATE_ORDER.get(g.get("tone"), 9), g["tablet"])):
            tn = g.get("tone", "go")
            a(f"<tr><td class='name'>{html.escape(g['game'])}<div class='sub' style='font-weight:400;color:var(--ink3);font-size:12.5px'>{html.escape(g['tablet'])} · {html.escape(g['wall'])}</div></td>"
              f"<td><span class='tag {tn}'>{STATE.get(tn, tn)}</span></td><td class='sub'>{html.escape(g['now'])}</td>"
              f"<td>{html.escape(g['next'])}</td><td class='sub later'>{html.escape(g.get('later', ''))}</td></tr>")
        a("</table></div>")

    # timeline + daily chart
    tl = parse_timeline(now)
    recent = list(reversed(tl))[:60]
    tl_today = sum(1 for x in tl if x[0] == (now.month, now.day))
    a("<div class='duo'><div>")
    a(f"<h2>최근 기록 <small>오늘 {tl_today}건 · 최신 20줄</small></h2><div class='panel'><ul class='tl'>")
    for i, ((mo, dy), tm, lane, body) in enumerate(recent):
        if i == 20:
            a(f"</ul><details class='fold' id='tl-more'><summary>이전 기록 {len(recent) - 20}줄 더 보기</summary><ul class='tl'>")
        lab = tm if (mo, dy) == (now.month, now.day) else f"{mo}/{dy} {tm}"
        warn = "warn" if "⚠" in body else ""
        body = body.replace("⚠", "").strip()
        a(f"<li class='{warn}'><span class='time'>{html.escape(lab)}</span><span class='lane'>{html.escape(LANE_NAMES.get(lane, lane) or '기록')}</span>"
          f"<span class='clip body' title='{html.escape(plain(body))}'>{inline(body)}</span></li>")
    if not recent:
        a("<li><span></span><span></span><span class='flat'>아직 기록 없음</span></li>")
    a("</ul>" + ("</details>" if len(recent) > 20 else "") + "</div></div><div>")

    mx = max(by_day.values()) or 1
    a("<h2>일별 적립 <small>최근 7일 · 장부 원화분</small></h2><div class='panel'><div class='days'>")
    for d in days:
        v = by_day[d]
        a(f"<div class='day{' today' if d == today else ''}'><div class='amt'>₩{v:,}</div><div class='bar' style='height:{max(2, v / mx * 100):.0f}%'></div></div>")
    a("</div><div class='daylabels'>")
    for d in days:
        lab = "오늘" if d == today else ("어제" if d == yest else d[5:].replace("-", "/"))
        a(f"<span class='{'today' if d == today else ''}'>{lab}</span>")
    a("</div></div>")

    a("<h2>레인별 최근 실행</h2><div class='panel'><table><tr><th>레인</th><th>마지막</th><th>결과</th></tr>")
    for r in lanes:
        r = (r + [""] * 5)[:5]
        if r[0] in ("freecash (태블릿)",) or r[0].startswith("태블릿2"):
            continue
        a(f"<tr><td class='name'>{inline(LANE_NAMES.get(r[0], r[0]))}</td><td style='white-space:nowrap' class='sub'>{inline(r[2])}</td>"
          f"<td><span class='clip' title='{html.escape(plain(r[3]))}'>{inline(r[3])}</span></td></tr>")
    a("</table></div></div></div>")

    # shelved
    shelved = t.get("shelved", [])
    a(f"<details id='shelf'><summary>보류 · 종료 {len(shelved) + len(stopped)}건</summary><div class='panel'><div class='shelf'>")
    for s in shelved:
        a(f"<div><b>{html.escape(s['name'])}</b><span>{html.escape(s['why'])}</span></div>")
    for g in stopped:
        a(f"<div><b>{html.escape(g['game'])}</b><span>{html.escape(g['tablet'])} · {html.escape(g['now'])}</span></div>")
    a("</div></div></details>")

    a("<details id='raw'><summary>장부 최근 15줄</summary><div class='panel'><table><tr><th>날짜</th><th>내용</th><th class='num'>금액</th></tr>")
    for r in sorted(led, key=lambda r: r[0], reverse=True)[:15]:
        r = (r + [""] * 5)[:5]
        a(f"<tr><td style='white-space:nowrap' class='sub'>{html.escape(r[0][5:])}</td><td>{inline(r[2])}</td><td class='num'>{inline(r[3])}</td></tr>")
    if active:
        a("</table></div><div class='panel' style='margin-top:10px'><table>")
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

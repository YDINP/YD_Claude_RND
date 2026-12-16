"""OGQ 컬러링시트 10장: 같은 선화에 색만 다른 «채색 전/후» 한 쌍. A4 2480x3508, 흰 배경.
검사: 선 화소 동일 · 색칠 칸 8개 이상 · 색 4가지 이상 · 채색 전 무채색."""
import json, math, os, random, subprocess, sys
import cv2
import numpy as np
from shapes import *

D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, "coloring"); W, H = 2480, 3508
RED, PINK, GRN, TEAL, BLUE, NAVY, YEL, ORG, CRM, BRN, PUR, LB = "#e2574c", "#f6b4b8", "#5fa777", "#4ea7a6", "#4f7fc0", "#33507f", "#f5c84c", "#ee8f4a", "#fdf1d8", "#a3714d", "#9a7bbf", "#bfe0ee"
INK = "#1c1c1c"


def imread(p): return cv2.imdecode(np.fromfile(p, np.uint8), 1)  # 한글 경로


def emit(items, line):
    o = []
    for it in items:
        if it[0] == "g": o.append(f'<g transform="{it[1]}">{emit(it[2], line)}</g>')
        else:
            d, f = it; o.append(f'<path d="{d}" fill="{f if (not line or f == INK) else "#ffffff"}"/>')
    return "".join(o)


def frame(c1, c2): return [(rect(110, 110, W - 220, H - 220), c1), (rect(190, 190, W - 380, H - 380), c2)]


def lotus_mandala():
    cx, cy = W / 2, H / 2; it = frame(TEAL, "#ffffff")
    for x, y, r in ((190, 190, 0), (W - 190, 190, 90), (W - 190, H - 190, 180), (190, H - 190, 270)):
        for k, (rr, c) in enumerate(((620, GRN), (500, YEL), (380, RED), (250, CRM))):
            a, b = math.radians(r), math.radians(r + 90); p, q = pol(rr, a, x, y), pol(rr, b, x, y)
            it.append((f"M{n(x)} {n(y)} L{n(p[0])} {n(p[1])} A{rr} {rr} 0 0 1 {n(q[0])} {n(q[1])}Z", c))
    for i in range(16):
        x, y = pol(905, 2 * PI * i / 16, cx, cy); it.append((circ(x, y, 112), BLUE if i % 2 else ORG)); it.append((circ(x, y, 56), CRM))
    it.append((circ(cx, cy, 890), LB))
    return it + tf(lotus(850, [RED, PINK, ORG, YEL, GRN, CRM]), cx, cy)


def bojagi():
    rnd = random.Random(12); cols = [RED, PINK, GRN, TEAL, BLUE, YEL, ORG, CRM, PUR, LB]; cells = []
    def split(x, y, w, h, d):
        if d == 0 or (w < 620 and h < 620 and rnd.random() < .5): cells.append((x, y, w, h)); return
        if w > h: k = rnd.choice((.36, .5, .64)); split(x, y, w * k, h, d - 1); split(x + w * k, y, w * (1 - k), h, d - 1)
        else: k = rnd.choice((.36, .5, .64)); split(x, y, w, h * k, d - 1); split(x, y + h * k, w, h * (1 - k), d - 1)
    split(190, 190, W - 380, H - 380, 5); it = frame(NAVY, "#ffffff"); last = None
    for i, (x, y, w, h) in enumerate(cells):
        c = rnd.choice([q for q in cols if q != last]); last = c; it.append((rect(x, y, w, h), c)); m = min(w, h); c2 = rnd.choice([q for q in cols if q != c])
        k = i % 4
        if m < 300: continue
        if k == 0: it += tf(ume(m * .36, [c2, YEL if c2 != YEL else RED, CRM, INK]), x + w / 2, y + h / 2)
        elif k == 1: it.append((poly([(x + w / 2, y + h / 2 - m * .36), (x + w / 2 + m * .36, y + h / 2), (x + w / 2, y + h / 2 + m * .36), (x + w / 2 - m * .36, y + h / 2)]), c2)); it.append((circ(x + w / 2, y + h / 2, m * .13), CRM))
        elif k == 2: it.append((poly([(x, y), (x + w, y), (x, y + h)]), c2))
    return it


def flower_lattice():
    it = frame(BRN, LB); x0, y0, x1, y1 = 190, 190, W - 190, H - 190; nx, ny = 3, 4; sx, sy = (x1 - x0) / nx, (y1 - y0) / ny; t = 30
    def bar(ax, ay, bx, by):
        L = math.hypot(bx - ax, by - ay); u, v = -(by - ay) / L * t, (bx - ax) / L * t
        return (poly([(ax + u, ay + v), (bx + u, by + v), (bx - u, by - v), (ax - u, ay - v)]), BRN)
    for i in range(nx):
        for j in range(ny):
            X, Y = x0 + i * sx, y0 + j * sy; mx, my = X + sx / 2, Y + sy / 2
            it += [bar(X, Y, mx, my), bar(mx, my, X + sx, Y + sy), bar(X + sx, Y, mx, my), bar(mx, my, X, Y + sy)]
    for i in range(nx):
        for j in range(ny):
            c = [[RED, PINK, YEL], [YEL, CRM, RED], [PUR, PINK, YEL]][(i + j) % 3]; X, Y = x0 + (i + .5) * sx, y0 + (j + .5) * sy
            fl = [(petal(240, 62, PI * k / 4 + PI / 8, 50), GRN) for k in range(8)] + [(petal(225, 78, PI * k / 4, 60), c[0]) for k in range(8)]
            it += tf(fl + [(petal(140, 40, PI * k / 4, 60), c[1]) for k in range(8)] + [(circ(0, 0, 78), c[2]), (circ(0, 0, 34), CRM)], X, Y)
    for i in range(1, nx):
        for j in range(1, ny): it += tf(ume(130, [CRM, YEL, RED, INK]), x0 + i * sx, y0 + j * sy)
    return it + [(f"M110 110 H{W-110} V{H-110} H110Z M190 190 V{H-190} H{W-190} V190Z", BRN)]


def fans():
    it = frame(PUR, "#ffffff")
    for x, y in ((470, 1850), (2030, 1240), (1240, 480), (440, 3100), (2030, 3040), (440, 480), (2030, 480), (1240, 3180)): it += tf(ume(150, [PINK, YEL, RED, INK]), x, y)
    for x, y, s, r, c in ((1000, 1420, 740, -12, [RED, CRM, ORG]), (1500, 2190, 740, 10, [BLUE, LB, TEAL]), (980, 2960, 740, -8, [GRN, YEL, CRM])): it += tf(fan(s, (c, BRN)), x, y, 1, r)
    return it


def irworobong():
    it = [(rect(110, 110, W - 220, H - 220), LB), (circ(560, 620, 250), RED), (circ(1920, 620, 250), CRM)]
    it += tf(cloud(1.25, [CRM, PINK]), 1190, 420) + tf(cloud(1.25, [CRM, PINK]), 640, 1130) + tf(cloud(1.25, [CRM, PINK]), 1800, 1060)
    B = 2720
    def peak(cx, w, top, cols):
        o = []
        for k, c in enumerate(cols):
            f = 1 - k / len(cols); hw, t = w * f, B - (B - top) * f
            o.append((f"M{n(cx-hw)} {B} C{n(cx-hw*.55)} {n(t+(B-t)*.35)} {n(cx-hw*.4)} {n(t)} {n(cx)} {n(t)} C{n(cx+hw*.4)} {n(t)} {n(cx+hw*.55)} {n(t+(B-t)*.35)} {n(cx+hw)} {B}Z", c))
        return o
    it += peak(1240, 620, 1150, [NAVY, BLUE, TEAL, GRN]) + peak(640, 480, 1560, [BLUE, TEAL, GRN, YEL]) + peak(1840, 480, 1560, [BLUE, TEAL, GRN, YEL])
    it += peak(300, 190, 2040, [TEAL, GRN, YEL]) + peak(2180, 190, 2040, [TEAL, GRN, YEL])
    for r in range(4): it += waves(110 + (0 if r % 2 else 188), 2850 + r * 165, 376.7, 215, 7 if r % 2 else 6, [BLUE, CRM, TEAL], 3)
    return it + [(f"M-600 -600 H{W+600} V{H+600} H-600Z M110 110 V{H-110} H{W-110} V110Z", "#ffffff")]


def moon_clouds():
    it = [(rect(110, 110, W - 220, H - 220), NAVY), (circ(1240, 1180, 720), YEL), (circ(1240, 1180, 610), CRM)]
    rnd = random.Random(3)
    for x, y in ((360, 420), (2110, 420), (330, 1420), (2180, 1950), (1240, 260), (300, 2300), (360, 3200), (1240, 3270)): it.append((poly([pol(95 if i % 2 == 0 else 42, PI * i / 5 - PI / 2, x, y) for i in range(10)]), YEL))
    for x, y, s, c in ((1500, 1580, 2.1, [CRM, PINK]), (800, 1960, 2.4, [LB, TEAL]), (1450, 2300, 2.3, [PINK, RED]), (840, 2720, 2.2, [CRM, ORG]), (1620, 2960, 2.0, [LB, BLUE])): it += tf(cloud(s, c), x, y)
    return it


def ume_branch():
    it = frame(ORG, "#ffffff") + [(circ(1640, 1000, 560), CRM)]
    br = "M330 3200 C640 2780 560 2420 900 2100 C1180 1840 1120 1500 1420 1200 C1560 1060 1640 860 1690 620 L1742 636 C1710 900 1640 1120 1500 1270 C1260 1540 1300 1900 1010 2200 C760 2470 800 2860 500 3240Z"
    tw = ["M1010 2060 C1380 1960 1640 1900 2060 2060 L2070 2012 C1640 1840 1360 1880 1060 1980Z", "M760 2360 C560 2160 480 1960 440 1660 L392 1672 C420 2000 520 2230 720 2440Z", "M1330 1380 C1060 1240 900 1060 820 760 L772 776 C840 1120 1020 1320 1290 1470Z"]
    it += [(t, BRN) for t in tw] + [(br, BRN)]
    for x, y, r, k in ((1710, 640, 210, 0), (1500, 1160, 250, 1), (820, 760, 220, 0), (1060, 1240, 170, 1), (420, 1650, 230, 1), (620, 2150, 170, 0), (980, 2080, 250, 0), (1560, 1890, 220, 1), (2060, 2030, 200, 0), (720, 2640, 210, 1), (2010, 2560, 190, 0), (1380, 2860, 210, 1), (1900, 3130, 150, 1), (440, 520, 150, 1), (1250, 480, 160, 0)): it += tf(ume(r, [[PINK, YEL, RED, INK], [RED, CRM, YEL, INK]][k]), x, y, 1, x % 70)
    return it


def pouches():
    it = frame(GRN, "#ffffff")
    for x, y, r in ((430, 480, 130), (2050, 480, 130), (1240, 1660, 140), (430, 3020, 130), (2050, 3020, 130), (1240, 420, 120), (400, 1760, 110), (2080, 1760, 110)): it += tf(ume(r, [PINK, YEL, RED, INK]), x, y)
    for x, y, s, c in ((760, 1120, 1.75, [RED, ORG, YEL, BLUE, CRM, YEL]), (1730, 1120, 1.75, [BLUE, TEAL, RED, YEL, PINK, YEL]), (760, 2420, 1.75, [GRN, YEL, PUR, RED, CRM, ORG]), (1730, 2420, 1.75, [PUR, PINK, GRN, ORG, YEL, RED])): it += tf(pouch(s, c + [INK]), x, y)
    return it


def star_mandala():
    cx, cy = W / 2, H / 2; it = frame(BLUE, "#ffffff")
    for y in (560, H - 560):
        for x in (520, 1240, 1960): it.append((poly([pol(250, PI * i / 3, x, y) for i in range(6)]), LB)); it += [(poly([(x, y), pol(250, PI * i / 3, x, y), pol(145, PI * (i + .5) / 3, x, y)]), [RED, YEL, TEAL][(i + x // 720) % 3]) for i in range(6)]
    R = 900
    for i in range(12):
        a = PI * i / 6; it.append((poly([pol(R * .72, a - PI / 12, cx, cy), pol(R, a, cx, cy), pol(R * .72, a + PI / 12, cx, cy), pol(R * .55, a, cx, cy)]), ORG if i % 2 else PUR))
    for i in range(12):
        a = PI * (i + .5) / 6; it.append((poly([(cx, cy), pol(R * .55, a - PI / 12, cx, cy), pol(R * .72, a, cx, cy), pol(R * .55, a + PI / 12, cx, cy)]), LB if i % 2 else YEL))
    for i in range(12):
        a = PI * i / 6; it.append((poly([(cx, cy), pol(R * .3, a - PI / 12, cx, cy), pol(R * .5, a, cx, cy), pol(R * .3, a + PI / 12, cx, cy)]), RED if i % 2 else TEAL))
    it += [(circ(cx, cy, 210), CRM)] + tf(ume(180, [PINK, YEL, RED, INK]), cx, cy)
    return it


def plovers():
    it = [(rect(110, 110, W - 220, H - 220), CRM), (circ(1780, 640, 330), ORG)]
    it += tf(cloud(1.5, ["#ffffff", LB]), 640, 520)
    for x, y, s, r, c in ((720, 1060, 2.0, -8, [LB, BLUE]), (1560, 1300, 2.3, 6, [PINK, RED]), (760, 1680, 2.2, -4, [YEL, ORG]), (1820, 1860, 1.8, -10, [LB, TEAL])): it += tf(chidori(s, [c[0], c[1], ORG, INK]), x, y, 1, r)
    for r in range(8): it += waves(110 + (0 if r % 2 else 226), 2360 + r * 170, 452, 262, 6 if r % 2 else 5, [BLUE, CRM, TEAL, LB], 4)
    return it + [(f"M-600 -600 H{W+600} V{H+600} H-600Z M110 110 V{H-110} H{W-110} V110Z", "#ffffff")]


SHEETS = [("01_lotus", lotus_mandala, "단청 연꽃 만다라 컬러링", "단청 무늬의 연꽃을 가운데에 크게 그린 색칠 도안이에요. 꽃잎이 겹겹이 나뉘어 있어요."),
          ("02_bojagi", bojagi, "조각보 컬러링 도안", "크고 작은 천 조각을 이어 붙인 조각보 도안이에요. 조각마다 다른 색을 골라 보세요."),
          ("03_flowerdoor", flower_lattice, "꽃살문 컬러링 도안", "절과 한옥에서 볼 수 있는 꽃살문을 그린 도안이에요. 꽃이 반복돼서 천천히 칠하기 좋아요."),
          ("04_fans", fans, "부채 세 자루와 매화 컬러링", "펼친 부채 세 자루와 매화를 그린 도안이에요. 부챗살 사이 칸을 번갈아 칠해 보세요."),
          ("05_peaks", irworobong, "해와 달과 다섯 봉우리 컬러링", "해와 달, 다섯 산봉우리, 물결이 있는 옛 병풍 느낌의 풍경 도안이에요."),
          ("06_moonclouds", moon_clouds, "보름달과 구름무늬 컬러링", "큰 보름달 앞으로 전통 구름무늬가 흘러가는 밤하늘 도안이에요."),
          ("07_umebranch", ume_branch, "보름달 아래 매화 가지 컬러링", "둥근 달을 배경으로 굽은 매화 가지를 그린 도안이에요. 꽃 열다섯 송이가 있어요."),
          ("08_pouches", pouches, "복주머니 네 개 컬러링", "매화를 수놓은 복주머니 네 개를 그린 설날 도안이에요."),
          ("09_star", star_mandala, "별무늬 기하 만다라 컬러링", "마름모와 세모로 이루어진 별 모양 만다라예요. 칸이 커서 처음 하는 분도 칠하기 쉬워요."),
          ("10_plovers", plovers, "물떼새와 물결 컬러링", "물결 위를 나는 물떼새 네 마리를 그린 도안이에요.")]


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    for k, fn, _, _ in SHEETS:
        it = fn()
        for tag, line in (("line", True), ("color", False)):
            open(os.path.join(OUT, f"{k}_{tag}.svg"), "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="#fff"/><g stroke="{INK}" stroke-width="9" stroke-linejoin="round" vector-effect="non-scaling-stroke">{emit(it, line)}</g></svg>')
    subprocess.run(["node", os.path.join(D, "render.mjs"), OUT, str(W)], check=True)
    bad, meta = [], []
    for k, _, t, desc in SHEETS:
        a, b = (imread(os.path.join(OUT, f"{k}_{x}.png")) for x in ("line", "color"))
        g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY); same = (((g < 60) ^ (cv2.cvtColor(b, cv2.COLOR_BGR2GRAY) < 45)).mean())
        num, lab, st, _ = cv2.connectedComponentsWithStats((g > 200).astype(np.uint8), connectivity=4); ar = st[1:, 4]; big = int((ar > 2500).sum()); tiny = int(((ar > 30) & (ar <= 900)).sum())
        q = b[g > 250].reshape(-1, 3); u, c = np.unique(q // 8, axis=0, return_counts=True); colors = int((c > 8000).sum()) - 1
        sat = int((a.max(2).astype(int) - a.min(2)).max()); ok = a.shape[:2] == (H, W) and big >= 8 and colors >= 4 and sat < 6 and (a[:40] > 250).all() and same < .004
        meta.append(dict(file=k, title=t, desc=desc, regions=big, tiny=tiny, colors=colors, line_diff=round(float(same), 5), ok=bool(ok))); print(meta[-1])
        if not ok: bad.append(k)
    json.dump(meta, open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for tag in ("line", "color"):
        s = np.full((2 * 560, 5 * 400, 3), 225, np.uint8)
        for i, (k, *_) in enumerate(SHEETS): s[(i // 5) * 560 + 5:(i // 5) * 560 + 555, (i % 5) * 400 + 6:(i % 5) * 400 + 395] = cv2.resize(imread(os.path.join(OUT, f"{k}_{tag}.png")), (389, 550), interpolation=cv2.INTER_AREA)
        cv2.imencode(".jpg", s, [1, 88])[1].tofile(os.path.join(D, f"coloring_{tag}.jpg"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__": main()

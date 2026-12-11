# Wood Block Jam 판 읽기: 벽 타일로 안쪽 네 모서리 → 원근 변환 → 칸 색·문 색
import cv2, numpy as np

WOOD = (5, 17)
OBST = -1   # 움직이지 않는 나무 장애물 칸


def hcls(h, s, v, vmin=100):
    if v < vmin or s < 110: return None
    if WOOD[0] <= h <= WOOD[1] and v < 200 and s < 200: return None   # 벽(S~181) vs 주황(S~217)
    return int(h)


def hd(a, b):
    d = abs(a - b) % 180
    return min(d, 180 - d)


def parse(win, dims=None, shift=True):
    return parse2(win, dims, shift) or (None if dims else parse1(win))


def parse2(win, dims=None, shift=True):   # 밝은 것(벽·문·블록) 덩어리 외곽 → 칸 수 후보마다 «칸 안 색 균일 + 벽 고리 밝음 + 바깥 어두움» 점수로 고름
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    Hh, S, V = [c.astype(int) for c in cv2.split(hsv)]
    m = ((V > 158) & (S > 90)).astype(np.uint8); m[:330] = 0; m[1075:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    n, l, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: return None
    m = l == 1 + int(np.argmax(st[1:, 4]))
    cnt = m.sum(1); ys = np.nonzero(cnt > 0.4 * cnt.max())[0]
    if len(ys) < 100: return None
    y0, y1 = int(ys[0]), int(ys[-1])
    rows = range(int(y0 + (y1 - y0) * .2), int(y1 - (y1 - y0) * .2))
    fl = np.polyfit(list(rows), [np.nonzero(m[y])[0][0] for y in rows], 1)
    fr = np.polyfit(list(rows), [np.nonzero(m[y])[0][-1] for y in rows], 1)
    q = np.float32([[np.polyval(fl, y0), y0], [np.polyval(fr, y0), y0], [np.polyval(fr, y1), y1], [np.polyval(fl, y1), y1]])
    def cls(x, y):
        x, y = int(x), int(y)
        if not (3 <= x < win.shape[1] - 3 and 3 <= y < win.shape[0] - 3): return None
        return hcls(Hh[y, x], S[y, x], V[y, x], 140)
    def evalq(C, Rn, at, ab, q):
        M = cv2.getPerspectiveTransform(np.float32([[-.5, -at], [C + .5, -at], [C + .5, Rn + ab], [-.5, Rn + ab]]), q)
        pts = []
        for r in range(Rn):
            for c in range(C):
                for oy in (-.3, 0, .3):
                    for ox in (-.3, 0, .3): pts.append((c + .5 + ox, r + .5 + oy))
        ring = [(c + .5, -.25) for c in range(C)] + [(c + .5, Rn + .25) for c in range(C)] + [(-.25, r + .5) for r in range(Rn)] + [(C + .25, r + .5) for r in range(Rn)]
        P = cv2.perspectiveTransform(np.float32([pts + ring]), M)[0]
        k, hom = 0, []
        for _ in range(Rn * C):
            v = [cls(x, y - 6) for x, y in P[k:k + 9] if not white(x, y - 6)]; k += 9   # 흰 화살표 점은 빼고
            if len(v) < 3: hom.append(1.0); continue
            ref = max(v, key=lambda a: sum((a is None) == (z is None) and (a is None or hd(a, z) <= 8) for z in v))
            hom.append(np.mean([(a is None) == (ref is None) and (a is None or hd(a, ref) <= 8) for a in v]))
        rb = np.mean([0 <= int(y) < V.shape[0] and 0 <= int(x) < V.shape[1] and V[int(y), int(x)] > 150 for x, y in P[k:]])
        return np.mean(hom) + rb, M

    def white(x, y):
        x, y = int(x), int(y)
        return 0 <= x < win.shape[1] and 0 <= y < win.shape[0] and S[y, x] < 80 and V[y, x] > 190
    cands = []
    ow = ((q[1][0] - q[0][0]) + (q[2][0] - q[3][0])) / 2; oh = y1 - y0
    Wy = lambda y: np.polyval(fr, y) - np.polyval(fl, y)
    wall = ((Hh >= 6) & (Hh <= 16) & (S > 140) & (S < 200) & (V > 150)).astype(np.uint8); wall[:300] = 0; wall[1150:] = 0
    _, _, wst, _ = cv2.connectedComponentsWithStats(wall)
    rowsd = {}
    for t in wst[1:]:
        if 25 <= t[2] <= 60 and 25 <= t[3] <= 60 and t[4] > 500: rowsd.setdefault(int(t[1]) // 12, []).append(t)
    est = None   # 벽 타일 = 반 칸 → 타일 간격으로 칸 수 추정
    for k, v in sorted(rowsd.items(), key=lambda kv: -len(kv[1])):
        xs = sorted(t[0] for t in v); d = [b2 - a2 for a2, b2 in zip(xs, xs[1:]) if 28 <= b2 - a2 <= 60]
        if len(d) >= 2:
            yk = k * 12 + 18; pk = float(np.median(d))
            est = (Wy(yk) / (2 * pk) - 1, oh / (2 * pk * Wy((y0 + y1) / 2) / Wy(yk)) - 1); break
    for C in range(3, 11):
        for Rn in range(3, 13):
            if dims and (C, Rn) != tuple(dims): continue   # 같은 판 도중엔 처음 읽은 칸 수 고정(블록이 빠지면 칸 수 추정이 흔들림)
            if not dims and not 0.8 <= (oh / (Rn + 1.2)) / (ow / (C + 1)) <= 1.25: continue
            if not dims and est and (abs(C - est[0]) > 0.8 or abs(Rn - est[1]) > 1.1): continue   # 칸은 화면에서도 대략 정사각형
            for at, ab in ((.5, .5), (.5, .7), (.4, .6), (.6, .8), (.3, .5), (.2, .4), (.3, .7)):
                sc, M = evalq(C, Rn, at, ab, q)
                cands.append((sc, C, Rn, M, at, ab))
    if not cands: return None
    top = max(c[0] for c in cands)
    G = cv2.GaussianBlur(cv2.magnitude(cv2.Sobel(V.astype(np.float32), cv2.CV_32F, 1, 0), cv2.Sobel(V.astype(np.float32), cv2.CV_32F, 0, 1)), (7, 7), 0)
    def edge(q2, ratio=False):   # 블록 경계가 격자선 위에 오는 정도(색 균일도보다 위치에 민감)
        M2 = cv2.getPerspectiveTransform(np.float32([[-.5, -at], [C + .5, -at], [C + .5, Rn + ab], [-.5, Rn + ab]]), q2)
        def lines(o):
            pts = [(c + o, r + t / 8) for c in range(0 if o else 1, C) for r in range(Rn) for t in range(1, 8)] + [(c + t / 8, r + o) for r in range(0 if o else 1, Rn) for c in range(C) for t in range(1, 8)]
            P2 = cv2.perspectiveTransform(np.float32([pts]), M2)[0]
            return np.mean([G[int(y) - 8, int(x)] for x, y in P2 if 8 <= y < G.shape[0] and 0 <= x < G.shape[1]])
        return (lines(0) / (lines(.5) + 1) if ratio else lines(0)), M2   # 격자선 위 경계 세기 ÷ 칸 한가운데 줄 — 반 칸 어긋나면 작아짐
    best = None   # 색 균일도 상위 후보 중 격자선이 블록·바닥 홈 경계에 가장 잘 맞는 칸 수
    for c in cands:
        if c[0] < top - 0.06: continue
        sc, C, Rn, M, at, ab = c
        e, _ = edge(q, True)
        if best is None or e > best[0]: best = (e, c)
    sc, C, Rn, M, at, ab = best[1]
    qq = q.copy()   # 문이 튀어나온 변은 외곽이 밖으로 밀림 → 변마다 옮겨 격자선이 블록 경계에 오게
    e0, M = edge(qq)
    bt = (sc, 0)   # 위 문 돌기가 외곽 위끝을 끌어올림 → 위 변을 아래로 0~40px 옮겨 색 균일도 최대
    for d in (range(4, 44, 4) if shift else ()):
        q2 = qq.copy(); q2[0][1] += d; q2[1][1] += d
        s2, _ = evalq(C, Rn, at, ab, q2)
        if s2 > bt[0] + 0.02: bt = (s2, d)
    qq[0][1] += bt[1]; qq[1][1] += bt[1]; e0, M = edge(qq)
    for step in (8, 4):
        for idx, ax in (((0, 3), 0), ((1, 2), 0), ((0, 1), 1), ((2, 3), 1)):
            for d in (-2 * step, -step, step, 2 * step):
                q2 = qq.copy()
                for j in idx: q2[j][ax] += d
                e2, M2 = edge(q2)
                if e2 > e0 * 1.01: e0, M, qq = e2, M2, q2
    P = lambda c, r: tuple(cv2.perspectiveTransform(np.float32([[[c, r]]]), M)[0][0])
    def samp(c, r, dy=0):
        x, y = P(c, r); x, y = int(x), int(y + dy)
        p = hsv[y - 7:y + 8, x - 7:x + 8].reshape(-1, 3)
        q = p[(p[:, 1] > 110) & (p[:, 2] > 100)]   # 흰 화살표 무늬 빼고 색만
        if len(q) == 0 or len(q) < 0.3 * len(p): return None
        return hcls(*[int(v) for v in np.median(q, 0)])
    Hc = hsv[:, :, 0].astype(int); colm = (S > 110) & (V > 100) & ~((Hc >= WOOD[0]) & (Hc <= WOOD[1]) & (V < 200) & (S < 200))
    whm = (S < 100) & (V > 160)
    wdm = (Hc >= 6) & (Hc <= 18) & (S > 120) & (V > 120)
    def csamp(c, r):   # 칸 넓이의 55% 이상이 한 색이어야 블록(윗면이 위 칸으로 삐져나온 건 무시)
        poly = np.int32([P(c + .08, r + .08), P(c + .92, r + .08), P(c + .92, r + .92), P(c + .08, r + .92)]) - [0, 8]
        x0, y0b = poly.min(0); x1, y1b = poly.max(0)
        if x0 < 0 or y0b < 0 or x1 >= win.shape[1] or y1b >= win.shape[0]: return None
        pm = np.zeros((y1b - y0b + 1, x1 - x0 + 1), np.uint8); cv2.fillConvexPoly(pm, poly - [x0, y0b], 1); pm = pm > 0
        cm = colm[y0b:y1b + 1, x0:x1 + 1] & pm; wm = whm[y0b:y1b + 1, x0:x1 + 1] & pm
        den = pm.sum() - wm.sum()
        if den <= 0: return None
        if (wdm[y0b:y1b + 1, x0:x1 + 1] & pm).sum() > 0.4 * pm.sum():   # 나무 장애물: 나무색(S≤190) — 주황 블록은 S 210+
            if ((S[y0b:y1b + 1, x0:x1 + 1] > 205) & pm).sum() < 0.2 * pm.sum() and ((V[y0b:y1b + 1, x0:x1 + 1] < 130) & pm).sum() > 0.08 * pm.sum(): return OBST   # + 가운데 구멍(어두움)
        if cm.sum() < 0.3 * den: return None
        hh = Hc[y0b:y1b + 1, x0:x1 + 1][cm]
        hist = np.bincount(hh, minlength=180); k = int(np.argmax(np.convolve(np.r_[hist[-6:], hist, hist[:6]], np.ones(13), 'valid')))
        near = sum(hist[(k + d) % 180] for d in range(-6, 7))
        if near < 0.55 * den: return None
        dd = np.minimum(np.abs(hh - k) % 180, 180 - np.abs(hh - k) % 180); sel = hh[dd <= 6]
        if k < 10 or k > 170: sel = np.where(sel > 90, sel - 180, sel)
        return int(np.median(sel)) % 180
    cell = [[csamp(c, r) for c in range(C)] for r in range(Rn)]
    g = {"T": [samp(c + .5, -.38) or samp(c + .5, -.3, -8) for c in range(C)], "B": [samp(c + .5, Rn + .3) for c in range(C)],
         "L": [samp(-.35, r + .5) for r in range(Rn)], "R": [samp(C + .35, r + .5) for r in range(Rn)]}   # 블록 윗면이 솟아 보여 벽 쪽으로 더 들어가 샘플
    return dict(C=C, R=Rn, cell=cell, gate=g, P=P, score=sc, hsv=hsv)


def parse1(win):
    hsv = cv2.cvtColor(win, cv2.COLOR_BGR2HSV)
    H, S, V = [c.astype(int) for c in cv2.split(hsv)]
    wall = ((H >= 6) & (H <= 16) & (S > 140) & (V > 150)).astype(np.uint8)
    wall[:250] = 0; wall[1150:] = 0
    _, _, st, _ = cv2.connectedComponentsWithStats(wall)
    t = [s for s in st[1:] if 25 <= s[2] <= 60 and 25 <= s[3] <= 60 and s[4] > 500]
    if len(t) < 8: return None
    ymin = min(s[1] for s in t); ymax = max(s[1] for s in t)
    top = [s for s in t if s[1] - ymin < 15]; bot = [s for s in t if ymax - s[1] < 15]
    mid = [s for s in t if s[1] - ymin >= 15 and ymax - s[1] >= 15]
    if len(top) < 2 or len(bot) < 2 or len(mid) < 2: return None
    cx = np.median([s[0] for s in t])
    L = [s for s in mid if s[0] < cx]; R = [s for s in mid if s[0] >= cx]
    if len(L) < 2 or len(R) < 2: return None
    yt = int(np.median([s[1] + s[3] for s in top])); yb = int(np.median([s[1] for s in bot]))
    fl = np.polyfit([s[1] + s[3] / 2 for s in L], [s[0] + s[2] for s in L], 1) if len({s[1] for s in L}) > 1 else None
    fr = np.polyfit([s[1] + s[3] / 2 for s in R], [s[0] for s in R], 1) if len({s[1] for s in R}) > 1 else None
    if fl is None or fr is None: return None
    q = np.float32([[np.polyval(fl, yt), yt], [np.polyval(fr, yt), yt], [np.polyval(fr, yb), yb], [np.polyval(fl, yb), yb]])
    def pitch(row):
        xs = sorted(s[0] for s in row); d = [b - a for a, b in zip(xs, xs[1:]) if 28 <= b - a <= 60]
        return np.median(d) if d else None
    pt, pb = pitch(top), pitch(bot)
    if not pt or not pb: return None
    C = max(1, round((q[1][0] - q[0][0]) / (2 * pt))); Rn = max(1, round((yb - yt) / (pt + pb)))
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [C, 0], [C, Rn], [0, Rn]]), q)
    P = lambda c, r: tuple(cv2.perspectiveTransform(np.float32([[[c, r]]]), M)[0][0])
    def samp(c, r, dy=0):
        x, y = P(c, r); x, y = int(x), int(y + dy)
        p = hsv[y - 6:y + 7, x - 6:x + 7].reshape(-1, 3)
        return hcls(*[int(v) for v in np.median(p, 0)])
    cell = [[samp(c + .5, r + .5, -8) for c in range(C)] for r in range(Rn)]
    g = {"T": [samp(c + .5, -.25) for c in range(C)], "B": [samp(c + .5, Rn + .25) for c in range(C)],
         "L": [samp(-.25, r + .5) for r in range(Rn)], "R": [samp(C + .25, r + .5) for r in range(Rn)]}
    return dict(C=C, R=Rn, cell=cell, gate=g, P=P)


def blocks(b):
    C, Rn, cell = b["C"], b["R"], b["cell"]
    seen, out = set(), []
    for r in range(Rn):
        for c in range(C):
            if cell[r][c] is None or cell[r][c] == OBST or (r, c) in seen: continue
            h0, st, cs = cell[r][c], [(r, c)], []
            seen.add((r, c))
            while st:
                y, x = st.pop(); cs.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < Rn and 0 <= xx < C and (yy, xx) not in seen and cell[yy][xx] is not None and cell[yy][xx] != OBST and hd(cell[yy][xx], h0) <= 3:
                        seen.add((yy, xx)); st.append((yy, xx))
            out.append((h0, tuple(sorted(cs))))
    return out


def gm(a, b):   # 문-블록 색 맞음: 초록·파랑 계열은 그늘 차이가 커서 넓게, 노랑·주황·빨강은 서로 가까워 좁게
    return hd(a, b) <= (10 if 35 <= b <= 130 else 4)


def axis(b, cs):   # 블록 칸 안의 흰 화살표: 세로로 길면 위아래만, 가로로 길면 좌우만, 없으면 None
    hsv = b.get("hsv")
    if hsv is None: return None
    poly = np.zeros(hsv.shape[:2], np.uint8)
    for y, x in cs:
        pts = np.int32([b["P"](x, y), b["P"](x + 1, y), b["P"](x + 1, y + 1), b["P"](x, y + 1)]) - [0, 8]
        cv2.fillConvexPoly(poly, pts, 1)
    m = ((hsv[:, :, 1] < 100) & (hsv[:, :, 2] > 160)).astype(np.uint8) & poly
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: return None
    x, y, w, h, a = st[1 + int(np.argmax(st[1:, 4]))]
    if a < 150: return None
    return "V" if h > 1.8 * w else "H" if w > 1.8 * h else None


DIRS = {"T": (-1, 0), "B": (1, 0), "L": (0, -1), "R": (0, 1)}


def solve(b, limit=60000):
    C, Rn, g = b["C"], b["R"], b["gate"]
    bl = blocks(b)
    cols = [h for h, _ in bl]; shapes = [cs for _, cs in bl]; ax = [axis(b, cs) for cs in shapes]
    start = tuple((0, 0) for _ in bl)
    def cells(i, off):
        return [(y + off[0], x + off[1]) for y, x in shapes[i]]
    obst = {(r, c) for r in range(Rn) for c in range(C) if b["cell"][r][c] == OBST}
    def occ(state, skip):
        o = set(obst)
        for j, off in enumerate(state):
            if j != skip and off is not None: o.update(cells(j, off))
        return o
    from collections import deque
    import heapq
    rem = lambda st: sum(o is not None for o in st)
    prev = {start: None}; dq = [(rem(start), 0, 0, start)]; n = 0; tie = 0
    while dq:
        _, dep, _, s = heapq.heappop(dq); n += 1
        if n > limit: return None
        if all(o is None for o in s):
            path = []
            while prev[s]: s, mv = prev[s]; path.append(mv)
            return path[::-1]
        moves, exit_mv = [], None
        for i, off in enumerate(s):
            if off is None: continue
            o = occ(s, i)
            for side, (dy, dx) in DIRS.items():
                if (ax[i] == "V" and side in "LR") or (ax[i] == "H" and side in "TB"): continue
                k, edge = 0, False
                while True:
                    nc = [(y + dy * (k + 1), x + dx * (k + 1)) for y, x in cells(i, off)]
                    if any(p in o for p in nc): break   # 다른 블록에 막힘이 먼저(일부 칸만 벽 밖이어도 못 나감)
                    if any(not (0 <= y < Rn and 0 <= x < C) for y, x in nc): edge = True; break
                    k += 1
                cur = cells(i, (off[0] + dy * k, off[1] + dx * k))
                idx = sorted({x for _, x in cur}) if side in "TB" else sorted({y for y, _ in cur})
                if edge and all(g[side][j] is not None and gm(g[side][j], cols[i]) for j in idx):
                    exit_mv = (s[:i] + (None,) + s[i + 1:], (i, side, k + 3, True)); break
                for kk in range(1, k + 1):
                    moves.append((s[:i] + ((off[0] + dy * kk, off[1] + dx * kk),) + s[i + 1:], (i, side, kk, False)))
            if exit_mv: break
        for ns, mv in ([exit_mv] if exit_mv else moves):   # 빼낼 수 있으면 무조건 먼저(빼면 자리만 늘어 손해 없음)
            if ns not in prev:
                tie += 1; prev[ns] = (s, mv); heapq.heappush(dq, (rem(ns) * 4 + dep + 1, dep + 1, tie, ns))
    return None


def plan(b):
    bl = blocks(b); path = solve(b)
    if not path: return bl, None
    i, side, k, ex = path[0]
    y, x = min(bl[i][1], key=lambda p: (p[0], p[1]))
    dy, dx = DIRS[side]
    a = b["P"](x + .5, y + .5); z = b["P"](x + .5 + dx * k, y + .5 + dy * k)
    return bl, (path, (int(a[0]), int(a[1]) - 8), (int(z[0]), int(z[1]) - 8), ex)

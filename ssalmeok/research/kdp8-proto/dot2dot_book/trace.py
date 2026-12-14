"""PhyloPic CC0/PDM 실루엣 → 점잇기 점 좌표.

1) 후보 PNG 를 받아 알파로 실루엣 마스크를 만든다.
2) 다리·더듬이처럼 가는 부분은 살짝 부풀려(팽창) 바깥 윤곽 하나만 남긴다.
3) 모서리는 꼭 점으로 남기고, 그 사이는 윤곽선을 따라 고르게 나눈다.
4) 페이지 좌표로 옮긴 뒤 점 간격을 검사해 기준 미달이면 버린다.

Usage: python trace.py <cands.json> <cache_dir> <out.json>
"""
import json
import math
import os
import sys
import time
import urllib.request

import cv2
import numpy as np

PT = 72
BOX = (0.75 * PT, 1.35 * PT, 7.0 * PT, 8.6 * PT)  # x0, y0, w, h (리포트랩 좌표, 아래가 0)
MIN_ADJ = 20.0   # 이웃 점 최소 간격(pt)
MIN_ANY = 17.0   # 이웃 아닌 점끼리 최소 간격(pt)


def fetch(url, path):
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={"User-Agent": "dot2dot-research/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r, open(path, "wb") as f:
            f.write(r.read())
        time.sleep(0.3)
    return path


def mask_of(png):
    im = cv2.imread(png, cv2.IMREAD_UNCHANGED)
    if im is None:
        return None
    a = im[:, :, 3] if im.ndim == 3 and im.shape[2] == 4 else 255 - cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    m = (a > 100).astype(np.uint8) * 255
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return None
    m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    s = 900 / max(m.shape)
    m = cv2.resize(m, (int(m.shape[1] * s) + 1, int(m.shape[0] * s) + 1), interpolation=cv2.INTER_AREA)
    m = (m > 127).astype(np.uint8) * 255
    return cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=0)


def outline(m, grow):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1, 2 * grow + 1))
    g = cv2.dilate(m, k)
    g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, k)
    cs, _ = cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not cs:
        return None, None
    c = max(cs, key=cv2.contourArea)
    return c[:, 0, :].astype(float), g


def place(pts):
    x0, y0, w, h = BOX
    xs, ys = pts[:, 0], pts[:, 1]
    s = min(w / (xs.max() - xs.min()), h / (ys.max() - ys.min()))
    ox = x0 + (w - (xs.max() - xs.min()) * s) / 2
    oy = y0 + (h - (ys.max() - ys.min()) * s) / 2
    out = np.empty_like(pts)
    out[:, 0] = ox + (xs - xs.min()) * s
    out[:, 1] = oy + (ys.max() - ys) * s  # 이미지 y 는 아래로, 페이지 y 는 위로
    return out, s


def dots_on(contour, n):
    """모서리 유지 + 윤곽선 따라 고르게 n 개."""
    per = cv2.arcLength(contour.astype(np.float32).reshape(-1, 1, 2), True)
    approx = cv2.approxPolyDP(contour.astype(np.float32).reshape(-1, 1, 2), 0.012 * per, True)[:, 0, :]
    idx = []
    for p in approx:
        idx.append(int(np.argmin(((contour - p) ** 2).sum(1))))
    idx = sorted(set(idx))
    if len(idx) > n:
        idx = idx[:: math.ceil(len(idx) / n)]
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([contour, contour[:1]]), axis=0).T))]
    total = seg[-1]
    keep = list(idx)
    spans = []
    for a, b in zip(idx, idx[1:] + [idx[0] + len(contour)]):
        la = seg[a]
        lb = seg[b] if b < len(contour) else seg[b - len(contour)] + total
        spans.append((a, la, lb))
    extra = n - len(keep)
    lens = [lb - la for _, la, lb in spans]
    alloc = [int(round(extra * l / total)) for l in lens]
    pts = []
    for (a, la, lb), k in zip(spans, alloc):
        for j in range(k + 1):
            t = la + (lb - la) * j / (k + 1)
            t = t % total
            i = int(np.searchsorted(seg, t, side="right") - 1)
            i = min(i, len(contour) - 1)
            p0, p1 = contour[i], contour[(i + 1) % len(contour)]
            u = (t - seg[i]) / max(seg[i + 1] - seg[i], 1e-9)
            pts.append(p0 + (p1 - p0) * u)
    return np.array(pts)


def gaps(p):
    d = np.hypot(*(p[:, None, :] - p[None, :, :]).transpose(2, 0, 1))
    n = len(p)
    adj = min(d[i, (i + 1) % n] for i in range(n))
    for i in range(n):
        d[i, i] = 1e9
        d[i, (i + 1) % n] = 1e9
        d[(i + 1) % n, i] = 1e9
    return adj, d.min()


def trace_one(png, n):
    m = mask_of(png)
    if m is None:
        return None
    best = None
    for grow in (6, 10, 15, 22):
        c, g = outline(m, grow)
        if c is None or len(c) < 50:
            continue
        p = dots_on(c, n)
        page, s = place(p)
        adj, anyd = gaps(page)
        area = cv2.contourArea(c.astype(np.float32))
        per = cv2.arcLength(c.astype(np.float32).reshape(-1, 1, 2), True)
        compact = 4 * math.pi * area / per ** 2
        ok = bool(adj >= MIN_ADJ and anyd >= MIN_ANY)
        cand = dict(grow=grow, adj=round(float(adj), 1), any=round(float(anyd), 1), compact=round(compact, 3), ok=ok,
                    dots=[[round(x, 1), round(y, 1)] for x, y in page],
                    outline=[[round(x, 1), round(y, 1)] for x, y in place(c[:: max(1, len(c) // 600)])[0]])
        if ok:
            return cand
        best = best or cand
    return best


def main():
    cands = json.load(open(sys.argv[1], encoding="utf-8"))
    cache = sys.argv[2]
    os.makedirs(cache, exist_ok=True)
    out = json.load(open(sys.argv[3], encoding="utf-8")) if os.path.exists(sys.argv[3]) else {}
    targets = json.load(open(os.path.join(os.path.dirname(sys.argv[3]), "targets.json"), encoding="utf-8")) \
        if os.path.exists(os.path.join(os.path.dirname(sys.argv[3]), "targets.json")) else {}
    for name, v in cands.items():
        if name in out:
            continue
        n = targets.get(name, 80)
        res = []
        for im in v.get("imgs", [])[:6]:
            try:
                png = fetch(im["raster"], os.path.join(cache, im["uuid"] + ".png"))
            except Exception as e:
                print(name, "dl fail", e)
                continue
            for nn in (120, 100, 85, 70, 58, 46):
                r = trace_one(png, nn)
                if r and r["ok"]:
                    break
            if r:
                r.update(im)
                r["n"] = len(r["dots"])
                res.append(r)
        good = [r for r in res if r["ok"]]
        pick = max(good, key=lambda r: (r["compact"] > 0.12, r["n"], r["any"])) if good else None
        out[name] = dict(sci=v.get("sci"), pick=pick, tried=len(res))
        print(name, "OK" if pick else "fail", len(res), pick and (pick["grow"], pick["adj"], pick["any"], pick["compact"]))
        json.dump(out, open(sys.argv[3], "w", encoding="utf-8"))


if __name__ == "__main__":
    main()

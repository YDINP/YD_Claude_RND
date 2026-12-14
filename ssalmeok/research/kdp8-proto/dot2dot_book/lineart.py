"""Openclipart(퍼블릭도메인) 선화 → 바깥 외곽은 점, 안쪽 선은 미리 인쇄할 회색 선 그림.

Usage: python lineart.py <oc_dir> <out_dir(data)>
결과: data/lineart/<id>_inner.png (투명 바탕 회색 선), data/traced_lineart.json (traced.json 과 같은 모양 + inner 정보)
"""
import json
import os
import sys

import cv2
import fitz
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trace import dots_on, gaps, place, MIN_ADJ, MIN_ANY  # noqa: E402

PICKS = {  # 이름: Openclipart id
    "Owl": "75271", "Horse": "178853", "Rabbit": "297149", "Pig": "245555", "Mallard Duck": "248173",
    "Sheep": "175473", "Lion": "215187", "Giraffe": "295884", "Camel": "215615", "Elephant": "214373",
    "Dog": "213981", "Deer": "240552",
}
INNER_GRAY = 150  # 점 검출 문턱(128)보다 밝게


def render(svg, px=2400):
    d = fitz.open(svg)
    p = d[0]
    z = px / max(p.rect.width, p.rect.height)
    pix = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=False)
    return np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w, pix.n)[:, :, :3].copy()


def masks(rgb):
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    ink = (rgb.min(axis=2) < 235).astype(np.uint8)  # 흰색이 아닌 모든 것
    ink = cv2.copyMakeBorder(ink, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=0)
    gray = cv2.copyMakeBorder(gray, 60, 60, 60, 60, cv2.BORDER_CONSTANT, value=255)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    closed = cv2.morphologyEx(ink * 255, cv2.MORPH_CLOSE, k)
    ff = closed.copy()
    h, w = ff.shape
    m = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, m, (0, 0), 128)
    sil = ((ff != 128) * 255).astype(np.uint8)  # 바깥이 아닌 곳 = 실루엣(구멍 메움)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sil, 8)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    sil = ((lab == big) * 255).astype(np.uint8)
    dark = (gray < 110).astype(np.uint8)
    edge = dark & (1 - cv2.erode(dark, np.ones((5, 5), np.uint8)))  # 칠한 면은 테두리만, 가는 선은 그대로
    inside = cv2.erode(sil, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))) > 0
    inner = (edge.astype(bool) & inside).astype(np.uint8) * 255
    return sil, inner


def main():
    oc, data = sys.argv[1], sys.argv[2]
    os.makedirs(os.path.join(data, "lineart"), exist_ok=True)
    out = {}
    for name, cid in PICKS.items():
        info = json.load(open(os.path.join(oc, "svg", cid + ".svg.json")))
        rgb = render(os.path.join(oc, "svg", cid + ".svg"))
        sil, inner = masks(rgb)
        best = None
        for grow in (0, 16, 28, 40, 56):
            g = sil if grow == 0 else cv2.dilate(sil, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2))
            cs, _ = cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            c = max(cs, key=cv2.contourArea)[:, 0, :].astype(float)
            for nn in (110, 95, 80, 68, 56, 46, 38):
                p = dots_on(c, nn)
                page, s = place(p)
                adj, anyd = gaps(page)
                if adj >= MIN_ADJ and anyd >= MIN_ANY:
                    best = (page, s, nn, adj, anyd)
                    break
            if best:
                break
        if not best:
            print(name, "fail")
            continue
        page, s, nn, adj, anyd = best
        from trace import BOX
        bx0, by0, bw, bh = BOX
        xmin, xmax, ymin, ymax = p[:, 0].min(), p[:, 0].max(), p[:, 1].min(), p[:, 1].max()
        sc = min(bw / (xmax - xmin), bh / (ymax - ymin))
        ox = bx0 + (bw - (xmax - xmin) * sc) / 2
        oy = by0 + (bh - (ymax - ymin) * sc) / 2

        def T(x, y):
            return ox + (x - xmin) * sc, oy + (ymax - y) * sc
        assert abs(T(*p[0])[0] - page[0][0]) < 0.01
        rr, cc = np.nonzero(inner)
        r0, r1, c0, c1 = rr.min(), rr.max(), cc.min(), cc.max()
        crop = inner[r0:r1 + 1, c0:c1 + 1]
        rgba = np.zeros(crop.shape + (4,), np.uint8)
        rgba[..., :3] = INNER_GRAY
        rgba[..., 3] = crop
        fn = os.path.join(data, "lineart", f"{cid}_inner.png")
        cv2.imwrite(fn, cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
        llx, lly = T(c0, r1 + 1)
        box = [round(llx, 2), round(lly, 2), round((c1 - c0 + 1) * sc, 2), round((r1 - r0 + 1) * sc, 2)]
        yy, xx = np.nonzero(crop[::5, ::5])
        pts = [[round(v, 1) for v in T(c0 + x * 5, r0 + y * 5)] for y, x in zip(yy, xx)]
        cs0, _ = cv2.findContours(sil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        c0_ = max(cs0, key=cv2.contourArea)[:, 0, :].astype(float)
        outl = [[round(v, 1) for v in T(x, y)] for x, y in c0_[::max(1, len(c0_) // 600)]]
        out["OC:" + cid] = dict(sci=None, pick=dict(
            dots=[[round(a, 1), round(b, 1)] for a, b in page], n=len(page), adj=round(float(adj), 1),
            any=round(float(anyd), 1), outline=outl,
            uuid=cid, title=info["slug"], contributor=info["artist"], license="Openclipart Public Domain",
            source_url=info["url"], inner_png=f"lineart/{cid}_inner.png", inner_box=box, inner_pts=pts))
        print(name, cid, "dots", len(page), "inner px", int((crop > 0).sum()))
    json.dump(out, open(os.path.join(data, "traced_lineart.json"), "w", encoding="utf-8"))


if __name__ == "__main__":
    main()

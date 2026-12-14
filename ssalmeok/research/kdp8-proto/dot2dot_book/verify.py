"""사람 대신 푸는 자동 검증 (77종 전부).

1) 내지 PDF 퍼즐 쪽을 300dpi 로 래스터화한다.
2) 점: 래스터에서 꽉 찬 원 모양 덩어리로 검출한다(PDF 좌표를 쓰지 않음).
3) 번호: easyocr(숫자만)로 읽는다. 한 번호가 정확히 한 번 읽혀야 «읽힘».
4) 사람 흉내: 읽힌 번호 상자 중심에서 가장 가까운 점을 그 번호의 점으로 본다.
   - 틀린 점이면 «오대응», 두 번째로 가까운 점과의 거리 비가 1.25 미만이면 «모호».
5) 1→N 순서로 이은 다각형을 (a) 의도한 점 다각형 (b) 원본 실루엣 외곽과 비교: IoU, Chamfer(%).
6) PDF 의 번호 상자끼리 최소 거리·겹침, 번호-자기 점 거리 재검사.

Usage: python verify.py <interior.pdf> <traced.json> <order.json> <out_dir> [--pages a,b]
결과: out_dir/verify.json, out_dir/verify_*.png
"""
import json
import math
import os
import sys

import cv2
import fitz
import numpy as np
from shapely.geometry import Polygon
from shapely.validation import make_valid

DPI = 300
S = DPI / 72.0
RATIO_AMBIG = 1.25


def poly(pts):
    p = Polygon(pts)
    if not p.is_valid:
        p = make_valid(p)
    return p.buffer(0)


def iou(a, b):
    pa, pb = poly(a), poly(b)
    u = pa.union(pb).area
    return pa.intersection(pb).area / u if u else 0


def sample_ring(pts, n=600):
    pts = np.asarray(pts, float)
    ring = np.vstack([pts, pts[:1]])
    seg = np.hypot(*np.diff(ring, axis=0).T)
    cum = np.r_[0, np.cumsum(seg)]
    ts = np.linspace(0, cum[-1], n, endpoint=False)
    out = []
    for t in ts:
        i = min(np.searchsorted(cum, t, side="right") - 1, len(seg) - 1)
        u = (t - cum[i]) / (seg[i] or 1)
        out.append(ring[i] + (ring[i + 1] - ring[i]) * u)
    return np.array(out)


def chamfer(a, b):
    A, B = sample_ring(a), sample_ring(b)
    d = np.hypot(*(A[:, None, :] - B[None, :, :]).transpose(2, 0, 1))
    diag = math.hypot(*(np.ptp(np.vstack([A, B]), axis=0)))
    return 100 * (d.min(1).mean() + d.min(0).mean()) / 2 / diag


def detect_dots(gray):
    bw = (gray < 128).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(bw, 8)
    dots = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if not (250 <= a <= 4000):
            continue
        if not (0.75 <= w / h <= 1.33):
            continue
        if a / (w * h) < 0.68:
            continue
        dots.append((cen[i][0], cen[i][1], a))
    return dots


def main():
    pdf, traced_p, order_p, out = sys.argv[1:5]
    only = None
    if "--pages" in sys.argv:
        only = {int(x) for x in sys.argv[sys.argv.index("--pages") + 1].split(",")}
    os.makedirs(out, exist_ok=True)
    traced = json.load(open(traced_p, encoding="utf-8"))
    la = os.path.join(os.path.dirname(traced_p), "traced_lineart.json")
    if os.path.exists(la):
        traced.update(json.load(open(la, encoding="utf-8")))
    meta = json.load(open(os.path.join(os.path.dirname(pdf), "puzzles.json"), encoding="utf-8"))
    import easyocr
    reader = easyocr.Reader(["en"], gpu=False, verbose=False)
    doc = fitz.open(pdf)
    cache_p = os.path.join(out, "ocr_cache.json")
    cache = json.load(open(cache_p)) if os.path.exists(cache_p) else {}
    results = []
    for m in meta:
        k = m["k"]
        if only and k not in only:
            continue
        page = doc[m["page_index"]]
        H = page.rect.height
        pix = page.get_pixmap(dpi=DPI, colorspace=fitz.csGRAY)
        gray = np.frombuffer(pix.samples, np.uint8).reshape(pix.h, pix.w)
        top, bot = int(0.8 * 72 * S), int((H - 0.75 * 72) * S)
        area = gray[top:bot]
        # 점
        raw = detect_dots(area)
        true = [((x + m["dx"]) * S, (H - y) * S - top) for x, y in m["dots"]]
        idx_of = []
        for tx, ty in true:
            j = min(range(len(raw)), key=lambda i: (raw[i][0] - tx) ** 2 + (raw[i][1] - ty) ** 2)
            idx_of.append(j if math.hypot(raw[j][0] - tx, raw[j][1] - ty) < 8 else None)
        dots_ok = sum(i is not None for i in idx_of)
        extra_dots = len(raw) - dots_ok
        # 번호 OCR
        key = f"{k}:{m['name']}"
        if key not in cache:
            res = reader.readtext(area, allowlist="0123456789", text_threshold=0.5, low_text=0.3,
                                  width_ths=0.1, mag_ratio=1.0)
            cache[key] = [[[[float(a), float(b)] for a, b in box], t, float(c)] for box, t, c in res]
            json.dump(cache, open(cache_p, "w"))
        ocr = cache[key]
        n = len(true)
        hits = {}
        for box, t, c in ocr:
            if not t.isdigit() or c < 0.5:
                continue
            hpt = (max(p[1] for p in box) - min(p[1] for p in box)) / S
            if not (8 <= hpt <= 20):
                continue
            v = int(t)
            xs_ = [p[0] for p in box]
            ys_ = [p[1] for p in box]
            hits.setdefault(v, []).append((min(xs_), min(ys_), max(xs_), max(ys_)))
        hits = {v: hs for v, hs in hits.items() if 1 <= v <= len(true)}
        # 2차: 사람처럼 «바로 앞 점 근처»에서 다음 번호를 찾는다.
        #   전역 판독이 하나뿐이고 앞 점에서 90pt 안이면 그대로, 아니면 앞 점 주변 ±70pt 를 2배로 키워 다시 읽는다.
        local = 0
        for v in range(1, n + 1):
            ax, ay = true[v - 2] if v > 1 else true[0]
            hs = hits.get(v, [])
            if len(hs) == 1:
                b = hs[0]
                if math.hypot(max(b[0] - ax, 0, ax - b[2]), max(b[1] - ay, 0, ay - b[3])) <= 90 * S:
                    continue
            lk = f"{key}:P{v}"
            R = 70 * S
            r0 = int(max(0, ay - R)); r1 = int(min(area.shape[0], ay + R))
            c0 = int(max(0, ax - R)); c1 = int(min(area.shape[1], ax + R))
            if lk not in cache:
                crop = cv2.resize(area[r0:r1, c0:c1], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
                res = reader.readtext(crop, allowlist="0123456789", width_ths=0.1)
                cache[lk] = [[[[float(a) / 2 + c0, float(b) / 2 + r0] for a, b in box], t, float(c)] for box, t, c in res]
                json.dump(cache, open(cache_p, "w"))
            cands = [b for b, t, c in cache[lk] if t == str(v) and c >= 0.3]
            hits[v] = [(min(p[0] for p in b), min(p[1] for p in b), max(p[0] for p in b), max(p[1] for p in b))
                       for b in cands]
            local += len(cands) == 1
        read, wrong, ambig, unread = {}, [], [], []
        for v in range(1, n + 1):
            if len(hits.get(v, [])) != 1:
                unread.append(v)
                continue
            bx0, by0, bx1, by1 = hits[v][0]
            ds = sorted((math.hypot(max(bx0 - rx, 0, rx - bx1), max(by0 - ry, 0, ry - by1)), i)
                        for i, (rx, ry, _) in enumerate(raw))
            (d1, i1), (d2, _) = ds[0], ds[1]
            mine = idx_of[v - 1]
            read[v] = i1
            if i1 != mine:
                wrong.append(v)
            elif d2 / max(d1, 1e-6) < RATIO_AMBIG:
                ambig.append(v)
        # PDF 글자 위치로 같은 사람 모델(교차 확인): 인쇄된 번호 상자 가장자리에서 가장 가까운 점
        pdf_wrong, pdf_ambig, pdf_pick = [], [], {}
        for v in range(1, n + 1):
            bx0, by0, bx1, by1 = m["label_boxes"][v - 1]
            x0, x1 = (bx0 + m["dx"]) * S, (bx1 + m["dx"]) * S
            y0, y1 = (H - by1) * S - top, (H - by0) * S - top
            ds = sorted((math.hypot(max(x0 - rx, 0, rx - x1), max(y0 - ry, 0, ry - y1)), i)
                        for i, (rx, ry, _) in enumerate(raw))
            (d1, i1), (d2, _) = ds[0], ds[1]
            pdf_pick[v] = i1
            if i1 != idx_of[v - 1]:
                pdf_wrong.append(v)
            elif d2 / max(d1, 1e-6) < RATIO_AMBIG:
                pdf_ambig.append(v)
        ocr_misread = [v for v in wrong if v not in pdf_wrong]
        # 사람이 이은 다각형: 읽힌 번호는 자기가 고른 점, 못 읽은 번호는 건너뜀
        inv = {i: t for t, i in enumerate(idx_of) if i is not None}
        solved = []
        for v in range(1, n + 1):
            if v in read and read[v] in inv:
                solved.append(m["dots"][inv[read[v]]])
        corrected = []
        for v in range(1, n + 1):
            i_ = read.get(v) if v in read and v not in ocr_misread else pdf_pick.get(v)
            if i_ in inv:
                corrected.append(m["dots"][inv[i_]])
        intended = m["dots"]
        outline = traced[m["key"]]["pick"]["outline"]
        r = dict(k=k, name=m["name"], dots=n, dots_detected=dots_ok, extra_blobs=extra_dots,
                 ocr_read=len(read), ocr_local=local, ocr_unread=len(unread), unread=unread[:12], wrong=wrong, ambiguous=ambig,
                 iou_solved_vs_intended=round(iou(solved, intended), 4) if len(solved) >= 3 else 0,
                 iou_intended_vs_original=round(iou(intended, outline), 4),
                 chamfer_intended_vs_original=round(chamfer(intended, outline), 3),
                 iou_solved_vs_original=round(iou(solved, outline), 4) if len(solved) >= 3 else 0,
                 chamfer_solved_vs_original=round(chamfer(solved, outline), 3) if len(solved) >= 3 else 99,
                 label_min_gap=m["label_min_gap"], label_overlaps=m["label_overlaps"],
                 pdf_wrong=pdf_wrong, pdf_ambiguous=pdf_ambig, ocr_misread=ocr_misread,
                 iou_corrected_vs_intended=round(iou(corrected, intended), 4) if len(corrected) >= 3 else 0,
                 label_dot_max=m["label_dot_max"], solved=[list(p) for p in solved])
        results.append(r)
        print(k, m["name"], f"read {len(read)}/{n} wrong {len(wrong)} ambig {len(ambig)} "
              f"IoU {r['iou_solved_vs_original']} ch {r['chamfer_solved_vs_original']}", flush=True)
        json.dump(results, open(os.path.join(out, "verify.json"), "w", encoding="utf-8"), indent=1)


if __name__ == "__main__":
    main()

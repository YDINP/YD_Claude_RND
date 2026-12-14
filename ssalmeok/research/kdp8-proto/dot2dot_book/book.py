"""Large Print Dot-to-Dot for Seniors — 내지 + 표지 PDF (로컬 전용, KDP 업로드 안 함).

입력: traced.json (trace.py 결과)
출력: out/interior.pdf, out/cover.pdf, out/meta.json, out/credits.json, out/contact_*.png
Usage: python book.py <traced.json> <out_dir> [font_dir] [ofl_cover_font_dir]
"""
import json
import math
import os
import sys

import fitz
from reportlab.lib.colors import HexColor, white
from reportlab.lib.units import inch
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

TRACED, OUT = sys.argv[1], sys.argv[2]
FD = sys.argv[3] if len(sys.argv) > 3 else "D:/Temp/kdp8/fonts"
CFD = sys.argv[4] if len(sys.argv) > 4 else \
    "C:/Users/parkk/orca/workspaces/Ben_Claude/aris/ventures/kdp-puzzles/engine/fonts_ofl"
os.makedirs(OUT, exist_ok=True)
for n, f in [("And", "Andika-Regular.ttf"), ("AndB", "Andika-Bold.ttf")]:
    pdfmetrics.registerFont(TTFont(n, os.path.join(FD, f)))
for n, f in [("Alfa", "AlfaSlabOne-Regular.ttf"), ("Oswald", "Oswald-SemiBold.ttf"),
             ("Lobster", "Lobster-Regular.ttf")]:
    pdfmetrics.registerFont(TTFont(n, os.path.join(CFD, f)))

W, H = 8.5 * inch, 11 * inch
INK = HexColor("#111111")
SOFT = HexColor("#555555")
LIGHT = HexColor("#9a9a9a")
NUM_PT = 16
DOT_R = 3.6
AUTHOR = "Ben Whitaker"
SERIES = "Clear Print Puzzles"
TITLE = "Large Print Dot-to-Dot for Seniors"
INSIDE, OUTSIDE = 0.625 * inch, 0.5 * inch   # 151~300쪽 KDP 안쪽 여백 최소 0.5in
LEVELS = [("Easy", 0.34), ("Medium", 0.67), ("Challenging", 1.01)]


# ---------------------------------------------------------------- 번호 배치
def _seg_hits_box(p, q, b):
    x0, y0, x1, y1 = b
    # 박스 네 변과 선분 교차 또는 끝점 포함
    if x0 <= p[0] <= x1 and y0 <= p[1] <= y1:
        return True
    if x0 <= q[0] <= x1 and y0 <= q[1] <= y1:
        return True

    def cross(a, b2, c, d):
        def o(u, v, w):
            return (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])
        return o(a, b2, c) * o(a, b2, d) < 0 and o(c, d, a) * o(c, d, b2) < 0
    corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return any(cross(p, q, corners[k], corners[(k + 1) % 4]) for k in range(4))


def place_labels(dots, area):
    n = len(dots)
    cx = sum(d[0] for d in dots) / n
    cy = sum(d[1] for d in dots) / n
    segs = [(dots[i], dots[(i + 1) % n]) for i in range(n)]
    boxes, out, fails = [], [], 0
    ax0, ay0, ax1, ay1 = area
    for i, (x, y) in enumerate(dots):
        label = str(i + 1)
        tw = stringWidth(label, "AndB" if i == 0 else "And", NUM_PT)
        th = NUM_PT * 0.72
        px, py = dots[i - 1]
        nx, ny = dots[(i + 1) % n]
        tx, ty = nx - px, ny - py
        ox, oy = ty, -tx
        if ox * (x - cx) + oy * (y - cy) < 0:
            ox, oy = -ox, -oy
        base = math.atan2(oy, ox)
        placed = None
        for r in (11, 15, 20, 26, 33):
            for da in (0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 125, -125, 150, -150, 180):
                a = base + math.radians(da)
                lx = x + math.cos(a) * (r + tw / 2) - tw / 2
                ly = y + math.sin(a) * (r + th / 2) - th / 2
                b = (lx - 1, ly - 1, lx + tw + 1, ly + th + 1)
                if b[0] < ax0 or b[2] > ax1 or b[1] < ay0 or b[3] > ay1:
                    continue
                if any(b[0] - DOT_R - 1 < d[0] < b[2] + DOT_R + 1 and b[1] - DOT_R - 1 < d[1] < b[3] + DOT_R + 1
                       for d in dots):
                    continue
                if any(not (b[2] < o[0] or b[0] > o[2] or b[3] < o[1] or b[1] > o[3]) for o in boxes):
                    continue
                if any(_seg_hits_box(p, q, b) for p, q in segs):
                    continue
                placed = (lx, ly, b)
                break
            if placed:
                break
        if not placed:
            fails += 1
            a = base
            lx = x + math.cos(a) * 14 - tw / 2
            ly = y + math.sin(a) * 14 - th / 2
            placed = (lx, ly, (lx, ly, lx + tw, ly + th))
        boxes.append(placed[2])
        out.append((placed[0], placed[1], label))
    return out, fails


# ---------------------------------------------------------------- 쪽 그리기
def margins(page_no):
    odd = page_no % 2 == 1
    return (INSIDE, OUTSIDE) if odd else (OUTSIDE, INSIDE)


def foot(c, page_no):
    c.setFont("And", 10)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, 0.42 * inch, str(page_no))


def shift_x(pts, page_no):
    left, right = margins(page_no)
    dx = (left - right) / 2
    return [(x + dx, y) for x, y in pts]


def puzzle_page(c, page_no, k, item, level):
    dots = shift_x(item["dots"], page_no)
    left, right = margins(page_no)
    c.setFillColor(INK)
    c.setFont("AndB", 18)
    c.drawString(left, H - 0.62 * inch, f"Puzzle {k}")
    c.setFont("And", 13)
    c.setFillColor(SOFT)
    c.drawRightString(W - right, H - 0.62 * inch, f"{len(dots)} dots  •  {level}")
    c.setStrokeColor(LIGHT)
    c.setLineWidth(0.8)
    c.line(left, H - 0.72 * inch, W - right, H - 0.72 * inch)
    labels = item["labels"]
    for i, (x, y) in enumerate(dots):
        c.setFillColor(INK)
        if i == 0:
            c.circle(x, y, DOT_R + 2.4, stroke=0, fill=1)
        else:
            c.circle(x, y, DOT_R, stroke=0, fill=1)
    for i, (lx, ly, t) in enumerate(labels):
        c.setFont("AndB" if i == 0 else "And", NUM_PT)
        c.drawString(lx + (left - right) / 2, ly, t)
    c.setFont("And", 11)
    c.setFillColor(SOFT)
    c.drawString(left, 0.62 * inch, "Start at the big dot 1. Finish by joining the last dot back to 1.")
    foot(c, page_no)


def draw_finished(c, dots, box, lw=2.2, fill=None):
    xs = [d[0] for d in dots]
    ys = [d[1] for d in dots]
    bx, by, bw, bh = box
    s = min(bw / (max(xs) - min(xs)), bh / (max(ys) - min(ys)))
    ox = bx + (bw - (max(xs) - min(xs)) * s) / 2
    oy = by + (bh - (max(ys) - min(ys)) * s) / 2
    p = c.beginPath()
    pts = [(ox + (x - min(xs)) * s, oy + (y - min(ys)) * s) for x, y in dots]
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close()
    c.setLineWidth(lw)
    c.setLineJoin(1)
    if fill is not None:
        c.setFillColor(fill)
        c.drawPath(p, stroke=1, fill=1)
    else:
        c.drawPath(p, stroke=1, fill=0)
    return pts


def answer_page(c, page_no, k, item):
    left, right = margins(page_no)
    c.setFillColor(INK)
    c.setFont("And", 13)
    c.drawString(left, H - 0.62 * inch, f"Puzzle {k}: the finished picture")
    c.setFont("AndB", 40)
    c.drawCentredString(W / 2 + (left - right) / 2, H - 1.55 * inch, item["name"])
    c.setStrokeColor(INK)
    draw_finished(c, item["dots"], (left + 0.6 * inch, 3.0 * inch, W - left - right - 1.2 * inch, 5.6 * inch))
    c.setFont("And", 12)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2 + (left - right) / 2, 2.2 * inch,
                        "Did yours come out the same? Color it in if you like!")
    foot(c, page_no)


def text_page(c, page_no, title, lines, size=15, lead=24, top=2.0):
    left, right = margins(page_no)
    c.setFillColor(INK)
    if title:
        c.setFont("AndB", 26)
        c.drawString(left, H - top * inch, title)
    y = H - top * inch - 0.6 * inch
    for ln in lines:
        bold = ln.startswith("**")
        ln = ln.strip("*")
        c.setFont("AndB" if bold else "And", size)
        c.drawString(left, y, ln)
        y -= lead
    foot(c, page_no)


def wrap(text, font, size, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if stringWidth(t, font, size) > width and cur:
            lines.append(cur)
            cur = w
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


# ---------------------------------------------------------------- 본문 조립
def build_interior(items):
    path = os.path.join(OUT, "interior.pdf")
    c = canvas.Canvas(path, pagesize=(W, H), initialFontName="And")
    c.setTitle(TITLE)
    c.setAuthor(AUTHOR)
    n = len(items)
    pg = 1
    # 1 제목
    c.setFillColor(INK)
    c.setFont("AndB", 34)
    c.drawCentredString(W / 2, H * 0.66, "Large Print Dot-to-Dot")
    c.setFont("And", 20)
    c.drawCentredString(W / 2, H * 0.66 - 36, f"{n} Animal Pictures for Seniors")
    c.setFont("And", 14)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, H * 0.66 - 64, "From Easy to Challenging  •  Big 16-Point Numbers")
    c.setStrokeColor(INK)
    draw_finished(c, items[0]["dots"], (W / 2 - 1.6 * inch, H * 0.22, 3.2 * inch, 2.6 * inch), lw=2.4)
    c.setFont("And", 14)
    c.setFillColor(INK)
    c.drawCentredString(W / 2, 1.2 * inch, AUTHOR)
    c.setFont("And", 11)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, 0.95 * inch, SERIES)
    c.showPage()
    pg += 1
    # 2 저작권
    left, right = margins(pg)
    lines = [
        f"{TITLE}",
        f"Copyright © 2026 {AUTHOR}. All rights reserved.",
        "",
        "No part of this book may be reproduced without permission, except that",
        "you may copy pages for your own personal, non-commercial use.",
        "",
        "Picture outlines are adapted from public-domain animal silhouettes",
        "shared on PhyloPic (phylopic.org) under CC0 1.0 or the Public Domain",
        "Mark. A full list of the original images and their makers is at the",
        "back of this book.",
        "",
        "This is an activity book for fun and relaxation. It is not a medical",
        "or therapy product.",
    ]
    y = 3.6 * inch
    c.setFont("And", 11)
    c.setFillColor(INK)
    for ln in lines:
        c.drawString(left, y, ln)
        y -= 16
    foot(c, pg)
    c.showPage()
    pg += 1
    # 3 선물·소유
    left, right = margins(pg)
    c.setFillColor(INK)
    c.setFont("AndB", 28)
    c.drawCentredString(W / 2 + (left - right) / 2, H - 2.2 * inch, "This Book Belongs To")
    c.setStrokeColor(INK)
    c.setLineWidth(1)
    c.line(left + 1 * inch, H - 3.1 * inch, W - right - 1 * inch, H - 3.1 * inch)
    y = H - 4.6 * inch
    for lab in ("A gift from", "Occasion", "Date"):
        c.setFont("And", 16)
        c.drawString(left + 0.6 * inch, y, lab)
        c.line(left + 2.3 * inch, y - 2, W - right - 0.6 * inch, y - 2)
        y -= 0.75 * inch
    foot(c, pg)
    c.showPage()
    pg += 1
    # 4 방법
    lv = []
    lo = 1
    for name, frac in LEVELS:
        hi = min(n, int(round(n * frac)))
        ks = [it["dots_n"] for it in items[lo - 1:hi]]
        if ks:
            lv.append(f"   {name}: puzzles {lo}-{hi}  ({min(ks)} to {max(ks)} dots)")
        lo = hi + 1
    text_page(c, pg, "How to Play", [
        "1.  Find the big dot marked 1.",
        "2.  Draw a line to dot 2, then 3, and keep going in order.",
        "3.  After the last dot, join it back to dot 1.",
        "4.  Turn the page to see the finished picture and its name.",
        "",
        "**What makes this book easy on the eyes",
        "   •  Every number is printed in 16-point type.",
        "   •  Numbers never sit on top of a dot or on the line you draw.",
        "   •  One puzzle per page, printed on one side only.",
        "",
        "**Three levels",
    ] + lv + [
        "",
        "Tip: a felt-tip pen or a soft pencil makes the smoothest lines.",
    ])
    c.showPage()
    pg += 1
    # 퍼즐: 홀수 쪽(오른쪽)에 퍼즐, 뒷면에 완성 그림
    if pg % 2 == 0:
        text_page(c, pg, "", [])
        c.showPage()
        pg += 1
    lo = 1
    for k, it in enumerate(items, 1):
        level = next(name for name, frac in LEVELS if k <= max(1, round(n * frac)))
        puzzle_page(c, pg, k, it, level)
        c.showPage()
        pg += 1
        answer_page(c, pg, k, it)
        c.showPage()
        pg += 1
    # 크레딧
    rows = [f"{k}. {it['name']} — after \"{it['title']}\" by {it['contributor'] or 'unknown'}, "
            f"{'CC0 1.0' if 'zero' in it['license'] else 'Public Domain Mark'}, phylopic.org/images/{it['uuid'][:8]}"
            for k, it in enumerate(items, 1)]
    per = 34
    for s in range(0, len(rows), per):
        left, right = margins(pg)
        c.setFillColor(INK)
        c.setFont("AndB", 18)
        c.drawString(left, H - 0.9 * inch, "Picture Credits" + (" (continued)" if s else ""))
        c.setFont("And", 9)
        y = H - 1.3 * inch
        for r in rows[s:s + per]:
            for ln in wrap(r, "And", 9, W - left - right):
                c.drawString(left, y, ln)
                y -= 11.5
            y -= 2
        foot(c, pg)
        c.showPage()
        pg += 1
    if (pg - 1) % 2 == 1:
        foot(c, pg)
        c.showPage()
        pg += 1
    c.save()
    return path, pg - 1


# ---------------------------------------------------------------- 표지
def build_cover(items, pages, interior):
    BLEED = 0.125 * inch
    spine = pages * 0.002252 * inch
    SAFE = 0.375 * inch
    fw, fh = 2 * BLEED + 2 * W + spine, 2 * BLEED + H
    path = os.path.join(OUT, "cover.pdf")
    c = canvas.Canvas(path, pagesize=(fw, fh), initialFontName="And")
    c.setTitle(TITLE + " — cover")
    bg, ink, acc, band, gold, teal = (HexColor(h) for h in
                                      ("#f6ead2", "#1d2b4f", "#c8202f", "#1d2b4f", "#f2c14e", "#2a7f7a"))
    light = HexColor("#fbf3e2")
    back_x0, spine_x0 = BLEED, BLEED + W
    front_x0 = spine_x0 + spine
    top = BLEED + H
    c.setFillColor(bg)
    c.rect(0, 0, fw, fh, stroke=0, fill=1)

    def centered(t, font, size, cx, y, maxw, color):
        while stringWidth(t, font, size) > maxw and size > 8:
            size -= 1
        c.setFont(font, size)
        c.setFillColor(color)
        c.drawCentredString(cx, y, t)

    cx = front_x0 + W / 2
    maxw = W - 2 * SAFE
    # 상단: 키커·제목·스크립트 (기존 시리즈 표지와 같은 짜임)
    kw = stringWidth("LARGE PRINT", "Oswald", 30) + 0.6 * inch
    c.setFillColor(acc)
    c.roundRect(cx - kw / 2, top - 1.02 * inch, kw, 0.6 * inch, 0.12 * inch, stroke=0, fill=1)
    centered("LARGE PRINT", "Oswald", 30, cx, top - 0.86 * inch, maxw, white)
    s = 92
    while stringWidth("DOT-TO-DOT", "Alfa", s) > maxw:
        s -= 2
    c.setFont("Alfa", s)
    c.setFillColor(ink)
    c.drawCentredString(cx + 3, top - 2.08 * inch - 3, "DOT-TO-DOT")
    c.setFillColor(acc)
    c.drawCentredString(cx, top - 2.08 * inch, "DOT-TO-DOT")
    centered("for Seniors", "Lobster", 60, cx, top - 3.0 * inch, maxw, ink)
    # 그림 영역: 청록 바탕 + 완성 그림 3 + 반쯤 이은 그림 1(점·번호 보이게)
    art_top, art_h = 3.45 * inch, 5.55 * inch
    art_y = top - art_top - art_h
    c.setFillColor(teal)
    c.rect(front_x0, art_y, fw - front_x0, art_h, stroke=0, fill=1)
    byname = {it["name"]: it for it in items}
    picks = [byname.get(nm, items[i]) for i, nm in enumerate(("Lion", "Rabbit", "Penguin"))]
    slots = [(front_x0 + 0.45 * inch, art_y + 3.05 * inch, 2.5 * inch, 2.1 * inch),
             (front_x0 + 0.45 * inch, art_y + 0.45 * inch, 2.5 * inch, 2.2 * inch),
             (front_x0 + 3.1 * inch, art_y + 0.35 * inch, 2.3 * inch, 1.9 * inch)]
    c.setStrokeColor(light)
    for it, box in zip(picks, slots):
        draw_finished(c, it["dots"], box, lw=3, fill=HexColor("#3d9a93"))
    # 큰 «진행 중» 그림: 흰 종이 카드 위에 점·번호, 앞쪽 절반만 선
    card = (front_x0 + 3.05 * inch, art_y + 2.45 * inch, 4.9 * inch, 2.85 * inch)
    c.setFillColor(white)
    c.setStrokeColor(ink)
    c.setLineWidth(2)
    c.roundRect(*card, 0.12 * inch, stroke=1, fill=1)
    hero = byname.get("Elephant", items[min(len(items) - 1, 3)])
    xs = [d[0] for d in hero["dots"]]
    ys = [d[1] for d in hero["dots"]]
    bx, by, bw, bh = card[0] + 0.35 * inch, card[1] + 0.3 * inch, card[2] - 0.7 * inch, card[3] - 0.6 * inch
    sc = min(bw / (max(xs) - min(xs)), bh / (max(ys) - min(ys)))
    ox = bx + (bw - (max(xs) - min(xs)) * sc) / 2
    oy = by + (bh - (max(ys) - min(ys)) * sc) / 2
    hp = [(ox + (x - min(xs)) * sc, oy + (y - min(ys)) * sc) for x, y in hero["dots"]]
    half = len(hp) // 2
    c.setStrokeColor(acc)
    c.setLineWidth(2.4)
    p = c.beginPath()
    p.moveTo(*hp[0])
    for q in hp[1:half + 1]:
        p.lineTo(*q)
    c.drawPath(p)
    c.setFillColor(ink)
    step = max(1, len(hp) // 14)
    for i, (x, y) in enumerate(hp):
        c.circle(x, y, 2.6, stroke=0, fill=1)
        if i % step == 0 and i > half - 2:
            c.setFont("Oswald", 11)
            c.drawString(x + 4, y + 3, str(i + 1))
    # 배지
    r = 0.78 * inch
    sx, sy = front_x0 + W - SAFE - r, top - art_top - 0.25 * inch - r
    sy = min(sy, card[1] - r - 0.15 * inch)
    sx, sy = front_x0 + 3.1 * inch + 2.3 * inch + 0.25 * inch + r, art_y + 0.35 * inch + r
    c.setFillColor(gold)
    c.setStrokeColor(band)
    c.setLineWidth(3)
    c.circle(sx, sy, r, stroke=1, fill=1)
    centered(str(len(items)), "Oswald", 38, sx, sy + 0.02 * inch, r * 1.7, band)
    centered("ANIMALS", "Oswald", 17, sx, sy - 0.3 * inch, r * 1.6, band)
    # 하단 띠
    c.setFillColor(band)
    c.rect(front_x0, 0, fw - front_x0, art_y, stroke=0, fill=1)
    c.setFillColor(acc)
    c.rect(front_x0, art_y - 0.07 * inch, fw - front_x0, 0.07 * inch, stroke=0, fill=1)
    centered(f"{len(items)} ANIMAL PICTURES TO CONNECT", "Oswald", 32, cx, art_y - 0.62 * inch, maxw, light)
    centered("Big 16-Point Numbers  •  Easy to Challenging  •  One Side per Page", "Oswald", 19, cx,
             art_y - 1.0 * inch, maxw, gold)
    centered("FINISHED PICTURE ON THE BACK OF EVERY PUZZLE  •  " + AUTHOR.upper(), "Oswald", 13, cx,
             BLEED + SAFE + 0.02 * inch, maxw, light)
    # 책등
    c.setFillColor(band)
    c.rect(spine_x0, 0, spine, fh, stroke=0, fill=1)
    c.saveState()
    c.translate(spine_x0 + spine / 2, BLEED + H / 2)
    c.rotate(90)
    t = "LARGE PRINT DOT-TO-DOT FOR SENIORS   •   " + AUTHOR.upper()
    fs = min((spine - 0.125 * inch) / 0.72, 14)
    while stringWidth(t, "Oswald", fs) > H - 1.0 * inch:
        fs -= 0.5
    c.setFont("Oswald", fs)
    c.setFillColor(light)
    c.drawCentredString(0, -fs * 0.36, t)
    c.restoreState()
    # 뒤표지
    c.setFillColor(band)
    c.rect(0, 0, spine_x0, fh, stroke=0, fill=1)
    bx0 = back_x0 + SAFE
    bw0 = W - 2 * SAFE
    y = top - SAFE - 0.35 * inch
    centered("Watch the Animals Appear, One Dot at a Time", "Oswald", 28, back_x0 + W / 2, y, bw0, gold)
    y -= 0.5 * inch
    blurb = (f"{len(items)} large print dot-to-dot puzzles, each one a real animal: farm favorites, "
             "backyard birds, ocean life, African wildlife and even a few dinosaurs. The numbers are "
             "big and never crowd the dots, every puzzle has its own page, and when you are done you "
             "just turn the page to see the finished picture and its name. A relaxing, screen-free "
             "gift for parents and grandparents.")
    c.setFont("And", 14)
    c.setFillColor(light)
    for ln in wrap(blurb, "And", 14, bw0):
        c.drawString(bx0, y, ln)
        y -= 20
    smp = os.path.join(OUT, "sample_puzzle.png")
    fitz.open(interior)[4].get_pixmap(dpi=200).save(smp)
    sw = 2.7 * inch
    sh = sw * 11 / 8.5
    sxp = back_x0 + W - SAFE - sw
    syp = y - 0.3 * inch - sh
    c.drawImage(ImageReader(smp), sxp, syp, sw, sh)
    c.setStrokeColor(gold)
    c.setLineWidth(1.5)
    c.rect(sxp, syp, sw, sh, stroke=1, fill=0)
    fy = y - 0.55 * inch
    lo_n = min(it["dots_n"] for it in items)
    hi_n = max(it["dots_n"] for it in items)
    for f in [f"{len(items)} animals, {lo_n} to {hi_n} dots", "Extra-large 16-point numbers",
              "Numbers never overlap dots or lines", "One puzzle per page, single-sided",
              "Finished picture on the back"]:
        c.setFillColor(gold)
        c.circle(bx0 + 7, fy + 5, 6, stroke=0, fill=1)
        c.setFont("Oswald", 17)
        c.setFillColor(light)
        for k, ln in enumerate(wrap(f, "Oswald", 17, sxp - bx0 - 0.55 * inch)):
            c.drawString(bx0 + 0.32 * inch, fy - k * 21, ln)
        fy -= 21 * len(wrap(f, "Oswald", 17, sxp - bx0 - 0.55 * inch)) + 16
    c.setFont("Oswald", 15)
    c.setFillColor(light)
    c.drawString(bx0, BLEED + 1.05 * inch, f"Part of the {SERIES} collection")
    c.setFont("And", 12)
    c.drawString(bx0, BLEED + 0.75 * inch, "Large print puzzle books for adults and seniors.")
    # 바코드 자리(오른쪽 아래 2 x 1.2in + 여백) 비움 — 아무것도 그리지 않는다
    c.save()
    return path, dict(spine_in=round(spine / inch, 4), full_w_in=round(fw / inch, 4), full_h_in=round(fh / inch, 4))


def main():
    traced = json.load(open(TRACED, encoding="utf-8"))
    order = json.load(open(os.path.join(os.path.dirname(TRACED), "order.json"), encoding="utf-8"))
    items, bad = [], []
    area = (0.5 * inch, 0.85 * inch, W - 0.5 * inch, H - 0.85 * inch)
    for key, name in order:
        p = traced.get(key, {}).get("pick")
        if not p:
            continue
        labels, fails = place_labels([tuple(d) for d in p["dots"]], area)
        if fails:
            bad.append((name, fails))
            continue
        items.append(dict(name=name, dots=[tuple(d) for d in p["dots"]], dots_n=len(p["dots"]), labels=labels,
                          uuid=p["uuid"], title=p["title"], contributor=p["contributor"], license=p["license"]))
    print("usable", len(items), "label-fail", bad)
    interior, pages = build_interior(items)
    cover, spec = build_cover(items, pages, interior)
    spec["pages"] = pages
    json.dump(dict(title=TITLE, author=AUTHOR, series=SERIES, puzzles=len(items), cover_spec=spec,
                   label_fail=bad), open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), indent=1)
    json.dump([dict(k=k, name=i["name"], uuid=i["uuid"], original_title=i["title"], contributor=i["contributor"],
                    license=i["license"], url=f"https://www.phylopic.org/images/{i['uuid']}")
               for k, i in enumerate(items, 1)], open(os.path.join(OUT, "credits.json"), "w", encoding="utf-8"),
              indent=1, ensure_ascii=False)
    print(interior, pages, "pages;", cover, spec)


if __name__ == "__main__":
    main()

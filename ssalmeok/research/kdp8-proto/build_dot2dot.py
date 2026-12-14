"""KDP 8차 시제품: Large Print Dot-to-Dot for Seniors 내지 몇 쪽 (8.5x11, 흑백).

그림은 코드로 정의한 외곽선(생성형 이미지 없음)을 같은 간격 점으로 나눠 번호를 붙인다.
Usage: python build_dot2dot.py [font_dir]
"""
import math
import os
import sys

import fitz
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = sys.argv[1] if len(sys.argv) > 1 else "D:/Temp/kdp8/fonts"
pdfmetrics.registerFont(TTFont("And", os.path.join(FONTS, "Andika-Regular.ttf")))
pdfmetrics.registerFont(TTFont("AndB", os.path.join(FONTS, "Andika-Bold.ttf")))

W, H = letter
INK = HexColor("#111111")
SOFT = HexColor("#555555")


def arc(cx, cy, r, a0, a1, n=24, ry=None):
    ry = ry or r
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


# 외곽선: 0~100 좌표, 위가 +y. 닫힌 한 붓 경로, 꼭짓점은 반드시 점으로 남긴다.
SHAPES = {
    "House": [(20, 10), (20, 55), (8, 55), (50, 90), (92, 55), (80, 55), (80, 10), (60, 10), (60, 38),
              (40, 38), (40, 10)],
    "Star": [(50 + (45 if i % 2 == 0 else 19) * math.sin(math.radians(36 * i)),
              50 + (45 if i % 2 == 0 else 19) * math.cos(math.radians(36 * i))) for i in range(10)],
    "Fish": arc(42, 50, 34, 35, 325, 14, ry=24) + [(90, 26), (78, 50), (90, 74)],
    "Cup": [(22, 80), (78, 80), (77, 66), (90, 66), (96, 56), (92, 44), (76, 40), (74, 22), (66, 12),
            (34, 12), (26, 22)],
}


def resample(path, maxgap):
    """꼭짓점은 그대로 두고, 긴 변만 maxgap 이하로 나눈다(닫힌 경로)."""
    pts = []
    ring = path + [path[0]]
    for a, b in zip(ring, ring[1:]):
        k = max(1, math.ceil(math.dist(a, b) / maxgap))
        pts += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(k)]
    out = []
    for p in pts:
        if not out or math.dist(out[-1], p) > 1e-6:
            out.append(p)
    return out


def place(pts, box):
    x0, y0, w, h = box
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    sx = w / (max(xs) - min(xs) or 1)
    sy = h / (max(ys) - min(ys) or 1)
    s = min(sx, sy)
    ox = x0 + (w - (max(xs) - min(xs)) * s) / 2
    oy = y0 + (h - (max(ys) - min(ys)) * s) / 2
    return [(ox + (p[0] - min(xs)) * s, oy + (p[1] - min(ys)) * s) for p in pts]


def header(c, title, n, level):
    c.setFillColor(INK)
    c.setFont("AndB", 22)
    c.drawString(54, H - 58, f"{n}.  {title}")
    c.setFont("And", 13)
    c.setFillColor(SOFT)
    c.drawRightString(W - 40, H - 58, level)
    c.setStrokeColor(INK)
    c.setLineWidth(1)
    c.line(54, H - 68, W - 40, H - 68)


def puzzle_page(c, n, title, shape, solution=False):
    pts = place(resample(shape, 12), (90, 90, W - 170, H - 230))
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    header(c, title, n, f"{len(pts)} dots  •  Easy")
    if solution:
        c.setStrokeColor(INK)
        c.setLineWidth(3)
        p = c.beginPath()
        p.moveTo(*pts[0])
        for q in pts[1:] + [pts[0]]:
            p.lineTo(*q)
        c.drawPath(p)
    for i, (x, y) in enumerate(pts, 1):
        c.setFillColor(INK)
        c.circle(x, y, 4.2 if i != 1 else 6, stroke=0, fill=1)
        # 번호는 그림 바깥쪽(중심 반대 방향)에 둔다
        px, py = pts[i - 2]
        nx, ny = pts[i % len(pts)]
        tx, ty = nx - px, ny - py
        ox, oy = ty, -tx  # 경로의 법선
        if ox * (x - cx) + oy * (y - cy) < 0:
            ox, oy = -ox, -oy
        d = math.hypot(ox, oy) or 1
        lx, ly = x + ox / d * 22, y + oy / d * 22 - 6
        c.setFont("AndB" if i == 1 else "And", 18)
        c.drawCentredString(lx, ly, "START 1" if i == 1 and not solution else str(i))
    c.setFont("And", 10)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, 30, f"{n}")


def intro_page(c):
    c.setFillColor(INK)
    c.setFont("AndB", 28)
    c.drawCentredString(W / 2, H - 140, "Large Print Dot-to-Dot")
    c.setFont("And", 16)
    c.drawCentredString(W / 2, H - 172, "Easy, Relaxing Pictures for Seniors")
    lines = [
        "How to play",
        "",
        "Start at the big dot marked START 1.",
        "Draw a line to dot 2, then 3, and keep going in order.",
        "After the last dot, join it back to dot 1 to finish the picture.",
        "",
        "Every number is printed in 18-point type, and every dot is",
        "at least half an inch from its neighbors, so there is no squinting.",
        "Pictures get a few more dots as you go through the book.",
        "Finished pictures are at the back if you want to check.",
    ]
    y = H - 260
    for i, ln in enumerate(lines):
        c.setFont("AndB" if i == 0 else "And", 18 if i == 0 else 15)
        c.drawString(90, y, ln)
        y -= 26
    c.setFont("And", 10)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, 30, "1")


def check_spacing(shape):
    pts = place(resample(shape, 12), (90, 90, W - 170, H - 230))
    return min(math.dist(pts[i], pts[j]) for i in range(len(pts)) for j in range(i + 1, len(pts)))


def main():
    out = os.path.join(HERE, "dot2dot_sample.pdf")
    c = canvas.Canvas(out, pagesize=letter)
    c.setTitle("Large Print Dot-to-Dot - interior sample")
    intro_page(c)
    c.showPage()
    order = ["House", "Star", "Fish", "Cup"]
    for i, name in enumerate(order, 2):
        puzzle_page(c, i, name, SHAPES[name])
        c.showPage()
    puzzle_page(c, len(order) + 2, order[0] + " (finished)", SHAPES[order[0]], solution=True)
    c.showPage()
    c.save()
    for name in order:
        print(name, "min dot gap pt =", round(check_spacing(SHAPES[name]), 1))
    doc = fitz.open(out)
    for i, p in enumerate(doc, 1):
        p.get_pixmap(dpi=60).save(os.path.join(HERE, f"dot2dot_p{i:02d}.png"))
    print(out, len(doc), "pages")


if __name__ == "__main__":
    main()

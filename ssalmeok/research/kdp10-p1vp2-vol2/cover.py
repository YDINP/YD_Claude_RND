"""Full-wrap paperback cover for 'Player 1 vs Player 2' (KDP, 8.5 x 11, white paper).

[bleed | back 8.5 | spine | front 8.5 | bleed] x [bleed | 11 | bleed]
Spine = pages x 0.002252 in. Safe zone 0.375 in inside trim. Barcode keep-out on the back,
lower right: 2.0 x 1.2 in, 0.25 in from the trim edges (KDP prints the barcode there).
All art is code-drawn (no AI images).

Usage: uv run --with reportlab --with pymupdf --with shapely python cover.py <pages>
"""
import math
import os
import random
import sys

import fitz
from reportlab.lib.colors import HexColor, white
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

import games as G
import layout as L

BLEED = 0.125 * inch
TW, TH = 8.5 * inch, 11 * inch
SAFE = 0.375 * inch
PPT = 0.002252 * inch
NAVY = HexColor("#3A0F2E")
NAVY2 = HexColor("#571A45")
RED = HexColor("#E63946")
BLUE = HexColor("#2A86E0")
GOLD = HexColor("#F4B400")
CREAM = HexColor("#FFF4E6")


def fit(text, font, maxw, start):
    s = start
    while L.sw(text, font, s) > maxw and s > 6:
        s -= 0.5
    return s


def pixel(c, x, y, px, rows, color, colors=None):
    """rows: '1' = color, other digits looked up in colors. Cells overlap 0.6pt to avoid seams."""
    for r, line in enumerate(rows):
        for k, ch in enumerate(line):
            if ch == "0":
                continue
            c.setFillColor(color if ch == "1" else colors[ch])
            c.rect(x + k * px - 0.3, y - r * px - 0.3, px + 0.6, px + 0.6, stroke=0, fill=1)


HEART = ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000"]
PAD = ["0111111111111110", "1111111111111111", "1121111111111211", "1222111111112221",
       "1121111111111211", "1111111111111111", "1111100000011111", "0111000000001110"]
LAUGH = ["0011111100", "0111111110", "1122112211", "1111111111", "1222222221", "1122222211",
         "0112222110", "0011111100"]
SMIRK = ["0011111100", "0111111110", "1121111211", "1121111211", "1111111111", "1111112221",
         "0111122110", "0011111100"]


def face(c, x, y, px, rows, body, feature):
    pixel(c, x, y, px, rows, body, {"2": feature})


def background(c, x0, w, h, seed):
    c.setFillColor(NAVY)
    c.rect(x0, 0, w, h, stroke=0, fill=1)
    rnd = random.Random(seed)
    for _ in range(int(w * h / (inch * inch) * 1.6)):
        s = rnd.choice([5, 7, 9])
        c.setFillColor(rnd.choice([NAVY2, HexColor("#4A1539"), HexColor("#6B2455")]))
        c.rect(x0 + rnd.uniform(0, w - s), rnd.uniform(0, h - s), s, s, stroke=0, fill=1)


def badge(c, x, y, w, h, text, fill, fg, font="Oswald", size=16):
    c.setFillColor(fill)
    c.roundRect(x, y, w, h, h / 2, stroke=0, fill=1)
    c.setFillColor(fg)
    c.setFont(font, fit(text, font, w - 16, size))
    c.drawCentredString(x + w / 2, y + h * 0.3, text)


def front(c, fx, y0):
    cx = fx + TW / 2
    top = y0 + TH
    mw = TW - 2 * SAFE
    c.setFillColor(RED)
    s = fit("PLAYER 1", "Slab", mw, 118)
    c.setFont("Slab", s)
    c.drawCentredString(cx, top - SAFE - 1.45 * inch, "PLAYER 1")
    c.setFillColor(GOLD)
    c.setFont("Oswald", 78)
    c.drawCentredString(cx, top - SAFE - 2.6 * inch, "VS")
    c.setFillColor(BLUE)
    c.setFont("Slab", s)
    c.drawCentredString(cx, top - SAFE - 3.85 * inch, "PLAYER 2")
    # banner
    bw = mw
    by = top - SAFE - 4.75 * inch
    c.setFillColor(GOLD)
    c.rect(fx + SAFE, by, bw, 0.62 * inch, stroke=0, fill=1)
    c.setFillColor(NAVY)
    t = "VOLUME 2  -  THE REMATCH"
    c.setFont("Oswald", fit(t, "Oswald", bw - 0.3 * inch, 34))
    c.drawCentredString(cx, by + 0.17 * inch, t)
    # characters: laughing red face, controller, smirking blue face
    py = by - 0.55 * inch
    face(c, fx + SAFE + 0.45 * inch, py, 15, LAUGH, RED, NAVY)
    pixel(c, cx - 8 * 13, py - 0.15 * inch, 13, PAD, white, {"2": NAVY})
    face(c, fx + TW - SAFE - 0.45 * inch - 10 * 15, py, 15, SMIRK, BLUE, NAVY)
    pixel(c, cx - 4 * 9, py - 1.55 * inch, 9, HEART, GOLD)
    # copy
    c.setFillColor(white)
    c.setFont("Andika-B", 24)
    c.drawCentredString(cx, y0 + 2.75 * inch, "60 More Pen-and-Paper Duels")
    c.setFont("Andika", 19)
    c.drawCentredString(cx, y0 + 2.35 * inch, "plus quizzes, mind-reading & doodle battles")
    badge(c, cx - 2.55 * inch, y0 + 1.45 * inch, 2.4 * inch, 0.5 * inch, "VERSUS + CO-OP", RED, white)
    badge(c, cx + 0.15 * inch, y0 + 1.45 * inch, 2.4 * inch, 0.5 * inch, "NO SCREENS NEEDED", BLUE, white)
    c.setFillColor(GOLD)
    c.setFont("Oswald", 17)
    c.drawCentredString(cx, y0 + SAFE + 0.42 * inch, "A GAME BOOK FOR COUPLES")
    c.setFillColor(white)
    c.setFont("Andika-B", 14)
    c.drawCentredString(cx, y0 + SAFE + 0.02 * inch, "BEN WHITAKER")


def mini_board(c, x, y, s, kind):
    """Small decorative previews of game boards (white on navy)."""
    c.setStrokeColor(white)
    c.setFillColor(white)
    if kind == "dots":
        for i in range(5):
            for j in range(5):
                c.circle(x + j * s / 4, y + i * s / 4, 2.6, stroke=0, fill=1)
        c.setStrokeColor(RED)
        c.setLineWidth(3)
        c.line(x, y, x + s / 4, y)
        c.line(x, y, x, y + s / 4)
        c.setStrokeColor(BLUE)
        c.line(x + s / 4, y + s / 2, x + s / 2, y + s / 2)
    elif kind == "ttt":
        c.setLineWidth(2)
        for k in (1, 2):
            c.line(x + k * s / 3, y, x + k * s / 3, y + s)
            c.line(x, y + k * s / 3, x + s, y + k * s / 3)
        c.setStrokeColor(RED)
        c.setLineWidth(4)
        c.line(x + 8, y + s - 8, x + s / 3 - 8, y + 2 * s / 3 + 8)
        c.line(x + s / 3 - 8, y + s - 8, x + 8, y + 2 * s / 3 + 8)
        c.setStrokeColor(BLUE)
        c.circle(x + s / 2, y + s / 2, s / 6 - 8)
    elif kind == "maze":
        import games
        rnd = random.Random(7)
        op = games.perfect_maze(6, 6, rnd)
        L.maze_walls(c, x, y + s, s / 6, 6, 6, op, lw=2)
        c.setStrokeColor(white)
    elif kind == "hex":
        r = s / 7.2
        hw = math.sqrt(3) * r
        for i in range(4):
            for j in range(4):
                hx = x + j * hw + i * hw / 2 + hw / 2
                hy = y + s - r - i * 1.5 * r
                p = c.beginPath()
                for k in range(6):
                    a = math.radians(60 * k + 30)
                    (p.moveTo if k == 0 else p.lineTo)(hx + r * math.cos(a), hy + r * math.sin(a))
                p.close()
                col = RED if (i, j) in ((0, 1), (1, 1), (2, 0)) else (BLUE if (i, j) in ((1, 2), (2, 2)) else None)
                c.setFillColor(col or NAVY)
                c.setStrokeColor(white)
                c.setLineWidth(1.2)
                c.drawPath(p, stroke=1, fill=1)


def back(c, bx, y0):
    top = y0 + TH
    x = bx + SAFE + 0.1 * inch
    w = TW - 2 * SAFE - 0.2 * inch
    c.setFillColor(GOLD)
    c.setFont("Slab", 27)
    c.drawString(x, top - SAFE - 0.55 * inch, "You won last time?")
    c.setFillColor(white)
    c.setFont("Slab", 27)
    c.drawString(x, top - SAFE - 1.05 * inch, "Prove it again.")
    y = top - SAFE - 1.55 * inch
    y = L.para(c, x, y, "Grab two pens and settle it face to face. Volume 2 brings 60 more head-to-head "
               "pencil games across 5 levels, from quick warm-ups to a final boss level, plus rounds built "
               "purely for laughs.", size=13.5, width=w, lead=1.4, color=white) - 10
    items = ["Freshly drawn mazes, sieges, loot rows and raid bosses, none repeated from Volume 1",
             "Classics re-made for two: Dots & Boxes, Ultimate Tic-Tac-Toe, Hex Bridge, Grid Racer and more",
             "All-new How Well Do You Know Me? questions, Mind Reader picks, Showdowns and Doodle Duels",
             "Rules on every page, level rewards, a season scoreboard and a Champion certificate",
             "No prep, no screens, no advice or heavy talk. Just play."]
    for it in items:
        c.setFillColor(GOLD)
        c.rect(x, y - 1, 7, 7, stroke=0, fill=1)
        y = L.para(c, x + 16, y, it, size=12.5, width=w - 16, lead=1.35, color=white) - 7
    # board previews row
    s = 1.25 * inch
    gx = x
    gy = y - 0.35 * inch - s
    for k, kind in enumerate(["dots", "ttt", "maze", "hex"]):
        mini_board(c, gx + k * (s + 0.42 * inch), gy, s, kind)
    c.setFillColor(white)
    c.setFont("Andika-B", 13)
    c.drawString(x, gy - 0.45 * inch, "A gift for date night, anniversaries, Valentine's Day or birthdays.")
    # barcode keep-out: lower right 2.0 x 1.2 in, 0.25 in from trim -> leave plain white box
    kx = bx + TW - 0.25 * inch - 2.0 * inch
    ky = y0 + 0.25 * inch
    assert gy - 0.6 * inch > ky + 1.2 * inch, "content overlaps barcode zone"
    c.setFillColor(white)
    c.rect(kx, ky, 2.0 * inch, 1.2 * inch, stroke=0, fill=1)


def spine(c, sx, sw_, y0):
    c.setFillColor(GOLD)
    c.rect(sx, 0, sw_, TH + 2 * BLEED, stroke=0, fill=1)
    if sw_ >= 0.2 * inch:
        c.saveState()
        c.translate(sx + sw_ / 2, y0 + TH / 2)
        c.rotate(-90)
        c.setFillColor(NAVY)
        size = min(7, (sw_ - 2 * 0.0625 * inch) / 0.75)
        c.setFont("Oswald", size)
        c.drawCentredString(0, -size * 0.35, "PLAYER 1 VS PLAYER 2  VOL. 2   •   BEN WHITAKER")
        c.restoreState()


def build(pages, out_pdf):
    sw_ = pages * PPT
    W_ = 2 * BLEED + 2 * TW + sw_
    H_ = 2 * BLEED + TH
    c = canvas.Canvas(out_pdf, pagesize=(W_, H_), initialFontName="Andika", initialFontSize=10)
    c.setTitle("Player 1 vs Player 2 - cover")
    background(c, 0, BLEED + TW, H_, 1)
    background(c, BLEED + TW + sw_, TW + BLEED, H_, 2)
    back(c, BLEED, BLEED)
    spine(c, BLEED + TW, sw_, BLEED)
    front(c, BLEED + TW + sw_, BLEED)
    c.showPage()
    c.save()
    return W_ / inch, H_ / inch, sw_ / inch


if __name__ == "__main__":
    pages = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    out = os.path.join(L.HERE, "out")
    os.makedirs(out, exist_ok=True)
    pdf = os.path.join(out, "cover.pdf")
    w, h, s = build(pages, pdf)
    doc = fitz.open(pdf)
    doc[0].get_pixmap(dpi=60).save(os.path.join(out, "cover_full.png"))
    # front-only thumbnail (what shoppers see)
    pg = doc[0]
    fx0 = (0.125 + 8.5 + s) * 72
    clip = fitz.Rect(fx0, 0.125 * 72, fx0 + 8.5 * 72, (0.125 + 11) * 72)
    pg.get_pixmap(dpi=100, clip=clip).save(os.path.join(out, "cover_front.png"))
    print(f"cover {w:.4f} x {h:.4f} in, spine {s:.4f} in")

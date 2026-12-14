"""KDP 9차 시제품 2: Frühlings-Wortsuchrätsel für Senioren – Großdruck (amazon.de, 8.5x11 흑백).

계절(봄, 1월 출간) + 다른 마켓(독일어) 결합. 단어 목록은 Claude 가 쓴 독일어라 출간 전 원어민 검수 필요.
움라우트는 Ä·Ö·Ü 그대로 칸에 넣고 ß 는 SS 로 바꾼다(독일 경쟁작 내지 확인 전 가정).
Usage: python build_de_spring.py [font_dir]
"""
import os
import random
import sys

import fitz
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from build_mystery import DIRS, HERE, contact, count

FONTS = sys.argv[1] if len(sys.argv) > 1 else "D:/Temp/kdp8/fonts"
pdfmetrics.registerFont(TTFont("And", os.path.join(FONTS, "Andika-Regular.ttf")))
pdfmetrics.registerFont(TTFont("AndB", os.path.join(FONTS, "Andika-Bold.ttf")))
W, H = letter
M = 0.7 * 72
INK = HexColor("#111111")
SOFT = HexColor("#666666")
TINT = HexColor("#E6E6E6")

THEMES = [
    ("Erste Frühlingsboten", ["SCHNEEGLÖCKCHEN", "KROKUS", "TULPE", "NARZISSE", "PRIMEL", "VEILCHEN",
                              "KNOSPE", "AMSEL", "STAR", "MÄRZ", "SONNE", "WIESE", "BLÜTE", "GARTEN"]),
    ("Ostern im Dorf", ["OSTERHASE", "OSTEREI", "NEST", "KÜKEN", "LAMM", "KIRCHE", "GLOCKEN",
                        "PALMSONNTAG", "HEFEZOPF", "KORB", "FARBEN", "SUCHEN", "FAMILIE", "KERZE"]),
    ("Im Gemüsegarten", ["RADIESCHEN", "SALAT", "KRESSE", "SCHNITTLAUCH", "SPINAT", "ERBSEN",
                         "GIESSKANNE", "SPATEN", "BEET", "SAMEN", "REGENWURM", "ERDE", "HARKE", "GURKE"]),
    ("Frühlingsspaziergang", ["WANDERN", "BACH", "BRÜCKE", "WALD", "VOGELNEST", "SCHMETTERLING",
                              "BIENE", "LÖWENZAHN", "BANK", "PICKNICK", "REGENBOGEN", "WOLKE", "WIND", "WEG"]),
]
FILL = "EEEEEEEENNNNNNIIIIISSSSSRRRRRAAAAATTTTTDDDDHHHHUUUULLLCCCGGGMMOOBBWWFFKKZPVÜJ"


def clean(w):
    return w.upper().replace("ß", "SS")


def make(words, size, rng):
    words = [clean(w) for w in words]
    for _ in range(4000):
        grid = [[None] * size for _ in range(size)]
        placed = []
        for w in sorted(words, key=len, reverse=True):
            spots = []
            for r in range(size):
                for c in range(size):
                    for dr, dc in DIRS:
                        er, ec = r + dr * (len(w) - 1), c + dc * (len(w) - 1)
                        if not (0 <= er < size and 0 <= ec < size):
                            continue
                        if all(grid[r + dr * i][c + dc * i] in (None, ch) for i, ch in enumerate(w)):
                            spots.append((r, c, dr, dc))
            if not spots:
                break
            r, c, dr, dc = rng.choice(spots)
            for i, ch in enumerate(w):
                grid[r + dr * i][c + dc * i] = ch
            placed.append((w, r, c, dr, dc))
        if len(placed) != len(words):
            continue
        g = [[ch or rng.choice(FILL) for ch in row] for row in grid]
        if all(count(g, w) == 1 for w in words):
            return g, placed
    raise RuntimeError("no grid")


def page(c, n, theme, grid, placed):
    c.setFillColor(SOFT)
    c.setFont("And", 13)
    c.drawString(M, H - M, f"RÄTSEL {n}")
    c.setFillColor(INK)
    c.setFont("AndB", 30)
    c.drawString(M, H - M - 36, theme)
    c.setLineWidth(1.2)
    c.line(M, H - M - 50, W - M, H - M - 50)
    size = len(grid)
    cell = min((W - 2 * M) / size, 31 if size >= 15 else 35)
    gw = cell * size
    left, top = (W - gw) / 2, H - M - 72
    c.setLineWidth(1.6)
    c.rect(left - 6, top - gw - 6, gw + 12, gw + 12)
    fs = cell * 0.6
    c.setFont("AndB", fs)
    for r in range(size):
        for col in range(size):
            c.drawCentredString(left + col * cell + cell / 2, top - r * cell - cell / 2 - fs * 0.35, grid[r][col])
    words = sorted(w for w, *_ in placed)
    per = (len(words) + 2) // 3
    wy = top - gw - 34
    c.setFont("And", 16)
    for i, w in enumerate(words):
        x = M + (i // per) * ((W - 2 * M) / 3)
        y = wy - (i % per) * 23
        c.rect(x, y - 2, 12, 12)
        fs = 16
        while pdfmetrics.stringWidth(w, "And", fs) > (W - 2 * M) / 3 - 26:
            fs -= 0.5
        c.setFont("And", fs)
        c.drawString(x + 20, y, w)
    assert wy - per * 23 > M - 14, "word list falls off the page"
    c.setFont("And", 11)
    c.setFillColor(SOFT)
    c.drawCentredString(W / 2, M - 20, f"– {n + 2} –")
    c.setFillColor(INK)
    c.showPage()


def main():
    rng = random.Random(2027)
    out = os.path.join(HERE, "de_spring_sample.pdf")
    c = canvas.Canvas(out, pagesize=letter)
    c.setTitle("Frühlings-Wortsuchrätsel für Senioren – Prototyp")
    c.setFont("AndB", 38)
    c.drawCentredString(W / 2, H * 0.64, "Frühlings-Wortsuchrätsel")
    c.setFont("AndB", 26)
    c.drawCentredString(W / 2, H * 0.64 - 44, "für Senioren – Großdruck")
    c.setFont("And", 17)
    c.drawCentredString(W / 2, H * 0.64 - 96, "Ostern, Garten und erste Frühlingsboten")
    c.drawCentredString(W / 2, H * 0.64 - 120, "Ein Rätsel pro Seite · extra große Buchstaben · mit Lösungen")
    c.setFillColor(SOFT)
    c.setFont("And", 14)
    c.drawCentredString(W / 2, M + 30, "PROTOTYP – Musterseiten, nicht zum Verkauf")
    c.setFillColor(INK)
    c.showPage()
    c.setFont("AndB", 26)
    c.drawString(M, H - M - 30, "So geht's")
    c.setFont("And", 17)
    lines = ["Die Wörter stehen waagerecht (von links nach rechts),",
             "senkrecht (von oben nach unten) oder schräg nach rechts im Gitter.",
             "Rückwärts geschriebene Wörter gibt es nicht.",
             "Umlaute (Ä, Ö, Ü) stehen als eigener Buchstabe in einem Kästchen.",
             "Aus ß wird SS.",
             "",
             "Haken Sie jedes gefundene Wort in der Liste ab.",
             "Die Lösungen finden Sie am Ende des Buches."]
    y = H - M - 80
    for ln in lines:
        c.drawString(M, y, ln)
        y -= 28
    c.showPage()
    sols = []
    for n, (theme, words) in enumerate(THEMES, 1):
        size = max(13, max(len(clean(w)) for w in words))
        grid, placed = make(words, size, rng)
        print(theme, size, len(placed))
        page(c, n, theme, grid, placed)
        sols.append((theme, grid, placed))
    c.setFont("AndB", 26)
    c.drawString(M, H - M - 30, "Lösungen")
    for i, (theme, grid, placed) in enumerate(sols):
        col, row = i % 2, i // 2
        size = len(grid)
        cell = 15
        left = M + col * 270
        top = H - M - 80 - row * 300
        c.setFont("AndB", 14)
        c.setFillColor(INK)
        c.drawString(left, top + 10, f"{i + 1}. {theme}")
        mark = {(r + dr * k, cc + dc * k) for w, r, cc, dr, dc in placed for k in range(len(w))}
        for r in range(size):
            for cc in range(size):
                x, yy = left + cc * cell, top - (r + 1) * cell
                if (r, cc) in mark:
                    c.setFillColor(TINT)
                    c.rect(x, yy, cell, cell, fill=1, stroke=0)
                c.setFillColor(INK if (r, cc) in mark else SOFT)
                c.setFont("AndB" if (r, cc) in mark else "And", 9)
                c.drawCentredString(x + cell / 2, yy + 4, grid[r][cc])
    c.showPage()
    c.save()
    doc = fitz.open(out)
    thumbs = []
    for i, p in enumerate(doc):
        fn = os.path.join(HERE, f"de_spring_p{i + 1:02d}.png")
        p.get_pixmap(dpi=60).save(fn)
        thumbs.append(fn)
    contact(thumbs, os.path.join(HERE, "de_spring_contact.png"), cols=4)
    print("pages", len(doc), "->", out)


if __name__ == "__main__":
    main()

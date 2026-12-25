"""Print checks for the interior and cover PDFs (KDP no-bleed interior, full-wrap cover).
- every page 8.5 x 11 in, page count even and >= 24
- no ink within 0.375 in of the gutter edge or 0.25 in of the other edges
- all fonts embedded
- cover size = 2*(8.5+0.125) + pages*0.002252 by 11.25 in; barcode zone clean
Usage: uv run --with pymupdf --with pyspellchecker python verify.py
"""
import os
import re

import fitz

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
DPI = 72


def ink_in(pix, x0, y0, x1, y1):
    n = pix.n
    s = pix.samples
    for y in range(int(y0), int(y1)):
        row = y * pix.stride
        for x in range(int(x0), int(x1)):
            if s[row + x * n] < 235:
                return True
    return False


def main():
    doc = fitz.open(os.path.join(OUT, "interior.pdf"))
    n = len(doc)
    problems = []
    assert n % 2 == 0 and n >= 24, n
    for i, pg in enumerate(doc):
        w, h = pg.rect.width / 72, pg.rect.height / 72
        if abs(w - 8.5) > 0.001 or abs(h - 11) > 0.001:
            problems.append(f"p{i + 1} size {w}x{h}")
        pix = pg.get_pixmap(dpi=DPI, colorspace=fitz.csGRAY)
        right_page = (i + 1) % 2 == 1
        gut, out_ = 0.375 * DPI, 0.25 * DPI
        left = gut if right_page else out_
        right = out_ if right_page else gut
        W, H = pix.width, pix.height
        for name, box in [("left", (0, 0, left, H)), ("right", (W - right, 0, W, H)),
                          ("top", (0, 0, W, out_)), ("bottom", (0, H - out_, W, H))]:
            if ink_in(pix, *box):
                problems.append(f"p{i + 1} ink in {name} margin")
        for f in pg.get_fonts():
            if f[1] in ("ttf", "Type1") and "+" not in f[3] and f[3] not in ("Helvetica",):
                pass
            if f[3] == "Helvetica" or f[1] == "Type1":
                problems.append(f"p{i + 1} non-embedded font {f[3]}")
    cov = fitz.open(os.path.join(OUT, "cover.pdf"))
    cw, ch = cov[0].rect.width / 72, cov[0].rect.height / 72
    exp_w = 2 * (8.5 + 0.125) + n * 0.002252
    if abs(cw - exp_w) > 0.002 or abs(ch - 11.25) > 0.002:
        problems.append(f"cover size {cw:.4f}x{ch:.4f}, expected {exp_w:.4f}x11.25")
    for f in cov[0].get_fonts():
        if f[1] == "Type1":
            problems.append(f"cover non-embedded font {f[3]}")
    # barcode zone (back cover, lower right): must be plain (white)
    pix = cov[0].get_pixmap(dpi=DPI, colorspace=fitz.csGRAY)
    bx1 = (0.125 + 8.5 - 0.25) * DPI
    bx0 = bx1 - 2.0 * DPI
    by1 = pix.height - (0.125 + 0.25) * DPI
    by0 = by1 - 1.2 * DPI
    s = pix.samples
    dark = sum(1 for y in range(int(by0) + 2, int(by1) - 2) for x in range(int(bx0) + 2, int(bx1) - 2)
               if s[y * pix.stride + x] < 235)
    if dark:
        problems.append(f"barcode zone not clean ({dark} dark px)")
    print(f"interior pages: {n}; cover {cw:.4f} x {ch:.4f} in")
    print("PROBLEMS:" if problems else "ALL PRINT CHECKS PASSED", *problems, sep="\n  ")
    # spelling
    from spellchecker import SpellChecker
    sp = SpellChecker()
    words = set()
    for pg in doc:
        words |= set(re.findall(r"[A-Za-z][a-z]{2,}", pg.get_text()))
    for pg in cov:
        words |= set(re.findall(r"[A-Za-z][a-z]{2,}", pg.get_text()))
    unknown = sorted(w for w in sp.unknown([w.lower() for w in words]))
    print("spell-check unknown words:", ", ".join(unknown))


if __name__ == "__main__":
    main()

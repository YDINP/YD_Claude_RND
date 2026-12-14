"""KDP 8차 시제품: Hangul writing workbook 내지 몇 쪽 (8.5x11, 흑백).

Usage: python build_hangul.py [font_dir]
font_dir 기본값 D:/Temp/kdp8/fonts (NotoSansKR OFL, Andika OFL)
"""
import math
import os
import sys

import fitz
from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = sys.argv[1] if len(sys.argv) > 1 else "D:/Temp/kdp8/fonts"
pdfmetrics.registerFont(TTFont("KR", os.path.join(FONTS, "NotoSansKR-Regular.ttf")))
pdfmetrics.registerFont(TTFont("KRB", os.path.join(FONTS, "NotoSansKR-Bold.ttf")))
pdfmetrics.registerFont(TTFont("And", os.path.join(FONTS, "Andika-Regular.ttf")))
pdfmetrics.registerFont(TTFont("AndB", os.path.join(FONTS, "Andika-Bold.ttf")))

W, H = letter
M_IN, M_OUT, M_TB = 0.75 * 72, 0.5 * 72, 0.55 * 72
INK = HexColor("#1a1a1a")
GRAY = HexColor("#c8c8c8")
GUIDE = HexColor("#9a9a9a")
RED = HexColor("#333333")

# 획 데이터: 0~1 상자 좌표(위가 0). 원은 ("circle", cx, cy, r)
STROKES = {
    "ㄱ": [[(0.22, 0.25), (0.75, 0.25), (0.75, 0.82)]],
    "ㄴ": [[(0.25, 0.18), (0.25, 0.75), (0.80, 0.75)]],
    "ㄷ": [[(0.25, 0.25), (0.75, 0.25)], [(0.25, 0.25), (0.25, 0.75), (0.80, 0.75)]],
    "ㅁ": [[(0.25, 0.25), (0.25, 0.75)], [(0.25, 0.25), (0.75, 0.25), (0.75, 0.75)], [(0.25, 0.75), (0.75, 0.75)]],
    "ㅅ": [[(0.50, 0.20), (0.20, 0.80)], [(0.50, 0.45), (0.80, 0.80)]],
    "ㅇ": [("circle", 0.5, 0.5, 0.28)],
    "ㅏ": [[(0.42, 0.12), (0.42, 0.88)], [(0.42, 0.50), (0.72, 0.50)]],
    "ㅓ": [[(0.30, 0.50), (0.58, 0.50)], [(0.58, 0.12), (0.58, 0.88)]],
    "ㅗ": [[(0.50, 0.38), (0.50, 0.62)], [(0.12, 0.62), (0.88, 0.62)]],
    "ㅜ": [[(0.12, 0.40), (0.88, 0.40)], [(0.50, 0.40), (0.50, 0.80)]],
}

LETTERS = {
    "ㄱ": dict(name="giyeok", sound="g / k", tip="One stroke: across, then down. Keep the corner sharp.",
              words=[("가수", "ga-su", "singer"), ("고구마", "go-gu-ma", "sweet potato")]),
    "ㄴ": dict(name="nieun", sound="n", tip="One stroke: down, then across. It looks like an L.",
              words=[("나무", "na-mu", "tree"), ("누나", "nu-na", "older sister")]),
    "ㅏ": dict(name="a", sound="a (as in father)", tip="Long line down first, then the short tick to the right.",
              words=[("가다", "ga-da", "to go"), ("아가", "a-ga", "baby")]),
    "ㅗ": dict(name="o", sound="o (as in go)", tip="Short tick down first, then the long floor line.",
              words=[("오다", "o-da", "to come"), ("모두", "mo-du", "all, everyone")]),
}


def _is_kr(ch):
    return "\u1100" <= ch <= "\u11ff" or "\u3130" <= ch <= "\u318f" or "\uac00" <= ch <= "\ud7a3"


class MixCanvas(canvas.Canvas):
    """Andika 로 쓰는 문자열 속 한글만 Noto Sans KR 로 바꿔 그린다."""

    def drawString(self, x, y, text, *a, **k):
        font, size = self._fontname, self._fontsize
        if not font.startswith("And") or not any(_is_kr(ch) for ch in text):
            return super().drawString(x, y, text, *a, **k)
        kr = "KRB" if font == "AndB" else "KR"
        run, cur = "", None
        for ch in text + "\0":
            f = kr if _is_kr(ch) else font
            if ch == "\0" or (cur and f != cur):
                super().setFont(cur, size)
                super().drawString(x, y, run)
                x += pdfmetrics.stringWidth(run, cur, size)
                run = ""
            run += ch
            cur = f
        super().setFont(font, size)


def header(c, title, sub=None):
    c.setFillColor(INK)
    c.setFont("AndB", 20)
    c.drawString(M_IN, H - M_TB - 18, title)
    if sub:
        c.setFont("And", 11.5)
        c.setFillColor(HexColor("#444444"))
        c.drawString(M_IN, H - M_TB - 36, sub)
    c.setStrokeColor(INK)
    c.setLineWidth(1)
    c.line(M_IN, H - M_TB - 44, W - M_OUT, H - M_TB - 44)


def footer(c, n):
    c.setFont("And", 9.5)
    c.setFillColor(HexColor("#555555"))
    c.drawCentredString(W / 2, M_TB - 14, str(n))


def cell(c, x, y, s, ghost=None, ghost_font="KR"):
    """원고지 칸(가는 십자 보조선) + 흐린 따라 쓰기 글자. (x,y)=좌하단."""
    c.setStrokeColor(GUIDE)
    c.setLineWidth(0.8)
    c.rect(x, y, s, s)
    c.setDash(2, 3)
    c.setLineWidth(0.4)
    c.line(x + s / 2, y, x + s / 2, y + s)
    c.line(x, y + s / 2, x + s, y + s / 2)
    c.setDash()
    if ghost:
        size = s * 0.78
        c.setFillColor(GRAY)
        c.setFont(ghost_font, size)
        tw = pdfmetrics.stringWidth(ghost, ghost_font, size)
        c.drawString(x + (s - tw) / 2, y + s * 0.20, ghost)


def to_pt(x, y, bx, by, s):
    return bx + x * s, by + (1 - y) * s


def arrow(c, p0, p1, size=6):
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    for d in (2.6, -2.6):
        c.line(p1[0], p1[1], p1[0] + size * math.cos(ang + d), p1[1] + size * math.sin(ang + d))


def draw_stroke(c, st, bx, by, s, color, width, with_arrow=False):
    c.setStrokeColor(color)
    c.setLineWidth(width)
    c.setLineCap(1)
    c.setLineJoin(1)
    if st[0] == "circle":
        _, cx, cy, r = st
        px, py = to_pt(cx, cy, bx, by, s)
        c.circle(px, py, r * s)
        if with_arrow:
            top = (px, py + r * s)
            arrow(c, (top[0] + 6, top[1]), top, 7)
        return
    pts = [to_pt(x, y, bx, by, s) for x, y in st]
    p = c.beginPath()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    c.drawPath(p, stroke=1, fill=0)
    if with_arrow:
        arrow(c, pts[-2], pts[-1], 8)


def stroke_steps(c, ch, x, y, s):
    """필순: 단계마다 이전 획은 회색, 현재 획은 굵게 + 화살표 + 시작점 번호."""
    strokes = STROKES[ch]
    gap = 10
    for i in range(len(strokes)):
        bx = x + i * (s + gap)
        cell(c, bx, y, s)
        for j in range(i):
            draw_stroke(c, strokes[j], bx, y, s, GRAY, 5)
        draw_stroke(c, strokes[i], bx, y, s, RED, 5, with_arrow=True)
        st = strokes[i]
        sx, sy = (to_pt(st[1], st[2] - st[3], bx, y, s) if st[0] == "circle" else to_pt(*st[0], bx, y, s))
        c.setFillColor(white)
        c.setStrokeColor(INK)
        c.setLineWidth(1)
        c.circle(sx - 9, sy + 9, 7.5, stroke=1, fill=1)
        c.setFillColor(INK)
        c.setFont("AndB", 10)
        c.drawCentredString(sx - 9, sy + 5.5, str(i + 1))
    return x + len(strokes) * (s + gap)


def letter_page(c, n, ch):
    info = LETTERS[ch]
    kind = "Vowel" if ch in "ㅏㅓㅗㅜ" else "Consonant"
    header(c, f"{kind}  {ch}  ({info['name']})", f"Sound: {info['sound']}")
    top = H - M_TB - 60
    # 큰 글자
    big = 150
    c.setFillColor(INK)
    c.setFont("KR", big)
    c.drawString(M_IN, top - big * 0.95, ch)
    # 필순
    c.setFont("AndB", 12)
    c.drawString(M_IN + 190, top - 14, "Stroke order")
    stroke_steps(c, ch, M_IN + 190, top - 100, 74)
    c.setFont("And", 11)
    c.setFillColor(HexColor("#333333"))
    c.drawString(M_IN + 190, top - 122, info["tip"])
    # 따라 쓰기 3줄(앞 2칸 진하게 흐린 글자, 나머지 빈칸)
    s = 52
    cols = int((W - M_IN - M_OUT) // s)
    y = top - 205
    c.setFont("AndB", 12)
    c.setFillColor(INK)
    c.drawString(M_IN, y + 6, "Trace, then write on your own")
    y -= s + 6
    for r in range(4):
        for k in range(cols):
            ghost = ch if k < (cols - 3 if r < 2 else 3) else None
            cell(c, M_IN + k * s, y, s, ghost)
        y -= s + 8
    # 낱말
    c.setFont("AndB", 12)
    c.setFillColor(INK)
    c.drawString(M_IN, y + s - 10, "Words with this letter")
    y -= 14
    for word, rom, mean in info["words"]:
        ws = 44
        for k, syl in enumerate(word):
            cell(c, M_IN + k * ws, y, ws, syl)
        for k in range(len(word), len(word) * 2 + 1):
            cell(c, M_IN + k * ws + 8, y, ws)
        c.setFont("And", 11.5)
        c.setFillColor(INK)
        c.drawString(M_IN + (len(word) * 2 + 1) * ws + 20, y + ws / 2 + 2, rom)
        c.setFillColor(HexColor("#555555"))
        c.drawString(M_IN + (len(word) * 2 + 1) * ws + 20, y + ws / 2 - 13, mean)
        y -= ws + 8
    footer(c, n)


def title_page(c, n):
    c.setFillColor(INK)
    c.setFont("AndB", 30)
    c.drawCentredString(W / 2, H * 0.68, "Hangul Writing Workbook")
    c.setFont("And", 15)
    c.drawCentredString(W / 2, H * 0.68 - 34, "Learn the Korean Alphabet Stroke by Stroke")
    c.setFont("KR", 64)
    c.drawCentredString(W / 2, H * 0.45, "가 나 다")
    c.setFont("And", 12)
    c.setFillColor(HexColor("#444444"))
    c.drawCentredString(W / 2, H * 0.30, "Stroke order for every letter  •  Grid boxes with guide lines")
    c.drawCentredString(W / 2, H * 0.30 - 18, "Real words from the first page  •  Romanization and meanings")
    c.drawCentredString(W / 2, H * 0.30 - 36, "Made by a native Korean speaker")
    footer(c, n)


def how_page(c, n):
    header(c, "How Hangul Works", "Every Korean syllable is a block built from letters")
    y = H - M_TB - 80
    c.setFont("And", 12.5)
    c.setFillColor(INK)
    lines = [
        "Hangul has 14 basic consonants and 10 basic vowels. You never write",
        "letters in a long row like English. Instead, 2 to 4 letters stack into",
        "one square block, and each block is one syllable.",
        "",
        "Tall vowels (ㅏ ㅓ ㅣ) go to the RIGHT of the consonant.",
        "Flat vowels (ㅗ ㅜ ㅡ) go UNDER the consonant.",
    ]
    for ln in lines:
        c.drawString(M_IN, y, ln)
        y -= 19
    # 블록 도식 2개
    s = 130
    for i, (cons, vow, blk, layout) in enumerate([("ㄱ", "ㅏ", "가", "side"), ("ㄱ", "ㅗ", "고", "stack")]):
        bx = M_IN + 20 + i * (s + 140)
        by = y - s - 40
        c.setStrokeColor(INK)
        c.setLineWidth(1.4)
        c.rect(bx, by, s, s)
        c.setDash(4, 4)
        c.setLineWidth(0.8)
        if layout == "side":
            c.line(bx + s * 0.55, by, bx + s * 0.55, by + s)
            c.setDash()
            c.setFont("KR", 54); c.setFillColor(INK)
            c.drawCentredString(bx + s * 0.28, by + s * 0.33, cons)
            c.drawCentredString(bx + s * 0.78, by + s * 0.33, vow)
        else:
            c.line(bx, by + s * 0.45, bx + s, by + s * 0.45)
            c.setDash()
            c.setFont("KR", 54); c.setFillColor(INK)
            c.drawCentredString(bx + s / 2, by + s * 0.55, cons)
            c.drawCentredString(bx + s / 2, by + s * 0.05, vow)
        c.setFont("KR", 44)
        c.drawString(bx + s + 18, by + s * 0.35, "→ " + blk)
        c.setFont("And", 11)
        c.setFillColor(HexColor("#444444"))
        c.drawString(bx, by - 18, f"{cons} + {vow} = {blk}  ({'ga' if blk == '가' else 'go'})")
    y = y - s - 100
    c.setFont("And", 12.5)
    c.setFillColor(INK)
    for ln in [
        "Stroke rules that never change:",
        "  1.  Top to bottom.   2.  Left to right.",
        "  3.  The circle ㅇ starts at the top and goes counter-clockwise.",
        "Each letter page shows the strokes one at a time. The dark stroke is",
        "the one you draw next; the number marks where your pen starts.",
    ]:
        c.drawString(M_IN, y, ln)
        y -= 19
    footer(c, n)


def builder_page(c, n):
    cons = ["ㄱ", "ㄴ", "ㄷ", "ㅁ", "ㅅ", "ㅇ"]
    vows = ["ㅏ", "ㅓ", "ㅗ", "ㅜ"]
    header(c, "Build the Blocks", "Write each consonant + vowel as one syllable. The first row is done for you.")
    s = 70
    x0 = M_IN + 60
    y0 = H - M_TB - 120
    c.setFont("KR", 26); c.setFillColor(INK)
    for j, v in enumerate(vows):
        c.drawCentredString(x0 + j * (s + 12) + s / 2, y0 + 12, v)
    for i, k in enumerate(cons):
        y = y0 - (i + 1) * (s + 12)
        c.setFont("KR", 26); c.setFillColor(INK)
        c.drawCentredString(M_IN + 25, y + s * 0.32, k)
        for j, v in enumerate(vows):
            syl = chr(0xAC00 + ([0, 2, 3, 6, 9, 11][i]) * 588 + ([0, 4, 8, 13][j]) * 28)
            cell(c, x0 + j * (s + 12), y, s, syl if i == 0 else None)
    c.setFont("And", 11); c.setFillColor(HexColor("#444444"))
    c.drawString(M_IN, M_TB + 30, "Check your answers on the last page.")
    footer(c, n)


def words_page(c, n):
    header(c, "First Words", "Only letters you have learned so far. Trace the gray word, then write it twice.")
    words = [("나무", "na-mu", "tree"), ("가다", "ga-da", "to go"), ("오다", "o-da", "to come"),
             ("사다", "sa-da", "to buy"), ("모두", "mo-du", "all"), ("누나", "nu-na", "older sister"),
             ("도구", "do-gu", "tool"), ("가수", "ga-su", "singer"), ("아가", "a-ga", "baby"),
             ("너", "neo", "you")]
    s = 40
    y = H - M_TB - 100
    for w, rom, mean in words:
        x = M_IN
        for syl in w:
            cell(c, x, y, s, syl); x += s
        x += 8
        for _ in range(2):
            for _ in w:
                cell(c, x, y, s); x += s
            x += 8
        c.setFont("And", 11.5); c.setFillColor(INK)
        c.drawString(x + 6, y + s / 2 + 2, rom)
        c.setFillColor(HexColor("#555555"))
        c.drawString(x + 6, y + s / 2 - 12, mean)
        y -= s + 18
    footer(c, n)


def answers_page(c, n):
    header(c, "Answers: Build the Blocks")
    cons = [0, 2, 3, 6, 9, 11]
    names = ["ㄱ", "ㄴ", "ㄷ", "ㅁ", "ㅅ", "ㅇ"]
    vows = [0, 4, 8, 13]
    rom_c = ["g", "n", "d", "m", "s", ""]
    rom_v = ["a", "eo", "o", "u"]
    y = H - M_TB - 90
    for i, ci in enumerate(cons):
        x = M_IN
        c.setFont("KR", 20); c.setFillColor(INK)
        c.drawString(x, y, names[i] + " :")
        x += 60
        for j, vi in enumerate(vows):
            syl = chr(0xAC00 + ci * 588 + vi * 28)
            c.setFont("KR", 24); c.drawString(x, y, syl)
            c.setFont("And", 11); c.setFillColor(HexColor("#555555"))
            c.drawString(x + 32, y + 4, rom_c[i] + rom_v[j])
            c.setFillColor(INK)
            x += 105
        y -= 48
    footer(c, n)


def main():
    out = os.path.join(HERE, "hangul_sample.pdf")
    c = MixCanvas(out, pagesize=letter)
    c.setTitle("Hangul Writing Workbook - interior sample")
    pages = [title_page, how_page,
             lambda c, n: letter_page(c, n, "ㄱ"), lambda c, n: letter_page(c, n, "ㄴ"),
             lambda c, n: letter_page(c, n, "ㅏ"), lambda c, n: letter_page(c, n, "ㅗ"),
             builder_page, words_page, answers_page]
    for i, fn in enumerate(pages, 1):
        fn(c, i)
        c.showPage()
    c.save()
    doc = fitz.open(out)
    for i, p in enumerate(doc, 1):
        p.get_pixmap(dpi=60).save(os.path.join(HERE, f"hangul_p{i:02d}.png"))
    print(out, len(doc), "pages")


if __name__ == "__main__":
    main()

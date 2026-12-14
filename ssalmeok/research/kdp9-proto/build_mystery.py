"""KDP 9차 시제품: Large Print Cozy Murder Mystery Puzzles for Seniors (8.5x11, 흑백).

사건마다 이야기 1쪽 + 워드서치 1쪽 + 추리 격자 1쪽.
워드서치에서 찾은 단어를 지우고 남은 글자를 차례로 읽으면 마지막 단서 한 줄이 나온다.
그 단서 없이는 범인이 하나로 정해지지 않고, 단서를 더하면 딱 하나로 정해진다 — 빌드 때 전수 검사.
Usage: python build_mystery.py [font_dir]
"""
import itertools
import os
import random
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
M = 0.7 * 72
INK = HexColor("#111111")
SOFT = HexColor("#666666")
TINT = HexColor("#E6E6E6")

# ---------------------------------------------------------------- cases
CASES = [
    dict(
        title="The Missing Pearl Brooch",
        place="St. Mary's Church Bake Sale",
        story=[
            "Every October the church hall smells of cinnamon and fresh bread.",
            "This year Mrs. Pell brought her late mother's pearl brooch to raffle",
            "for the new roof. At two o'clock she set it on the library table,",
            "next to the raffle tickets, and went to fetch a pen.",
            "",
            "When she came back, the velvet box was empty.",
            "",
            "Four helpers were in the building at two o'clock, and each one was",
            "in a different spot: the kitchen, the garden, the library and the",
            "front porch. Whoever stood in the library took the brooch.",
        ],
        suspects=[("Agnes", "the baker"), ("Walter", "the gardener"),
                  ("Ruth", "the librarian"), ("Frank", "the postman")],
        slots=["Kitchen", "Garden", "Library", "Porch"],
        crime_slot="Library",
        clues=[
            ("Agnes never left the room with the ovens.", lambda a: a["Agnes"] == "Kitchen"),
            ("Walter was not on the porch.", lambda a: a["Walter"] != "Porch"),
            ("Ruth was outdoors all afternoon, but she was not in the garden.",
             lambda a: a["Ruth"] == "Porch"),
        ],
        hidden=("FRANK WAS NOT IN THE GARDEN", lambda a: a["Frank"] != "Garden"),
        words=["BROOCH", "PEARL", "RAFFLE", "VELVET", "KITCHEN", "OVENS", "BREAD",
               "PORCH", "TICKETS", "ROOF", "CHURCH", "BAKER", "POSTMAN", "GARDENER",
               "CINNAMON", "HALL", "LIBRARY", "BOX", "PEN", "MOTHER", "OCTOBER", "PIES",
               "SCONES", "TEA", "PEW", "BELL"],
        size=11, seed=11,
    ),
    dict(
        title="The Pie Tent Puzzle",
        place="Maple Creek Fall Fair",
        story=[
            "The blue-ribbon apple pie was the pride of the Maple Creek fair.",
            "At three o'clock someone slipped into the judging tent and stirred a",
            "spoonful of salt into the filling. The judge took one bite and",
            "reached for a glass of water.",
            "",
            "Four people visited the tent that afternoon, one at a time:",
            "one at 1 pm, one at 2 pm, one at 3 pm and one at 4 pm.",
            "The person who visited at 3 pm salted the pie.",
        ],
        suspects=[("Mabel", "last year's winner"), ("Harold", "the judge's brother"),
                  ("Dot", "the jam maker"), ("Ernest", "the fair manager")],
        slots=["1 pm", "2 pm", "3 pm", "4 pm"],
        crime_slot="3 pm",
        clues=[
            ("Harold visited exactly one hour after Mabel.",
             lambda a: int(a["Harold"][0]) == int(a["Mabel"][0]) + 1),
            ("Dot visited the tent before Ernest did.",
             lambda a: int(a["Dot"][0]) < int(a["Ernest"][0])),
            ("Ernest did not visit at 3 pm.", lambda a: a["Ernest"] != "3 pm"),
        ],
        hidden=("MABEL CAME FIRST", lambda a: a["Mabel"] == "1 pm"),
        words=["APPLE", "PIE", "RIBBON", "SALT", "TENT", "JUDGE", "FAIR", "JAM",
               "WATER", "FILLING", "SPOON", "MAPLE", "CREEK", "PUMPKIN", "HAYRIDE",
               "CIDER", "QUILT", "BLUE", "GLASS", "CRUST", "BITE", "OVEN", "SUGAR", "HAY"],
        size=10, seed=5,
    ),
]


def solutions(case, use_hidden):
    names = [s[0] for s in case["suspects"]]
    tests = [c[1] for c in case["clues"]] + ([case["hidden"][1]] if use_hidden else [])
    out = []
    for perm in itertools.permutations(case["slots"]):
        a = dict(zip(names, perm))
        if all(t(a) for t in tests):
            out.append(a)
    return out


def verify(case):
    without = solutions(case, False)
    with_h = solutions(case, True)
    assert len(without) > 1, f"{case['title']}: hidden clue is not needed ({len(without)})"
    assert len(with_h) == 1, f"{case['title']}: not unique with hidden clue ({len(with_h)})"
    a = with_h[0]
    culprit = [n for n, s in a.items() if s == case["crime_slot"]][0]
    return without, a, culprit


# ---------------------------------------------------------------- word search with hidden message
DIRS = [(0, 1), (1, 0), (1, 1), (-1, 1)]


def count(grid, word):
    n = len(grid)
    c = 0
    for r in range(n):
        for col in range(n):
            for dr, dc in DIRS + [(-d[0], -d[1]) for d in DIRS]:
                ok = True
                for i, ch in enumerate(word):
                    rr, cc = r + dr * i, col + dc * i
                    if not (0 <= rr < n and 0 <= cc < n and grid[rr][cc] == ch):
                        ok = False
                        break
                if ok:
                    c += 1
    return c


def build_grid(words, size, message, seed):
    msg = [ch for ch in message if ch.isalpha()]
    rng = random.Random(seed)
    for attempt in range(6000):
        grid = [[None] * size for _ in range(size)]
        pool = sorted(words, key=lambda w: -len(w))
        rng.shuffle(pool)
        placed = []
        empty = size * size
        for w in pool:
            if empty <= len(msg):
                break
            spots = []
            for r in range(size):
                for c in range(size):
                    for dr, dc in DIRS:
                        er, ec = r + dr * (len(w) - 1), c + dc * (len(w) - 1)
                        if not (0 <= er < size and 0 <= ec < size):
                            continue
                        new = 0
                        ok = True
                        for i, ch in enumerate(w):
                            g = grid[r + dr * i][c + dc * i]
                            if g is None:
                                new += 1
                            elif g != ch:
                                ok = False
                                break
                        if ok and new > 0 and empty - new >= len(msg):
                            spots.append((r, c, dr, dc, new))
            if not spots:
                continue
            r, c, dr, dc, new = rng.choice(spots)
            for i, ch in enumerate(w):
                grid[r + dr * i][c + dc * i] = ch
            placed.append((w, r, c, dr, dc))
            empty -= new
        if empty != len(msg) or len(placed) < 12:
            continue
        k = 0
        for r in range(size):
            for c in range(size):
                if grid[r][c] is None:
                    grid[r][c] = msg[k]
                    k += 1
        if all(count(grid, w) == 1 for w, *_ in placed):
            return grid, placed, attempt
    raise RuntimeError("no grid")


# ---------------------------------------------------------------- drawing
def fit(c, text, font, size, maxw):
    while pdfmetrics.stringWidth(text, font, size) > maxw and size > 8:
        size -= 0.5
    return size


def header(c, kicker, title):
    c.setFillColor(SOFT)
    c.setFont("And", 13)
    c.drawString(M, H - M, kicker.upper())
    c.setFillColor(INK)
    s = fit(c, title, "AndB", 30, W - 2 * M)
    c.setFont("AndB", s)
    c.drawString(M, H - M - 36, title)
    c.setLineWidth(1.2)
    c.line(M, H - M - 50, W - M, H - M - 50)
    return H - M - 84


def title_page(c):
    c.setFillColor(INK)
    c.setFont("AndB", 40)
    c.drawCentredString(W / 2, H * 0.66, "Cozy Murder Mysteries")
    c.setFont("AndB", 28)
    c.drawCentredString(W / 2, H * 0.66 - 44, "in Large Print")
    c.setFont("And", 17)
    c.drawCentredString(W / 2, H * 0.66 - 96, "Word searches that hide the last clue,")
    c.drawCentredString(W / 2, H * 0.66 - 120, "and gentle logic grids to name the culprit")
    c.setFillColor(SOFT)
    c.setFont("And", 14)
    c.drawCentredString(W / 2, M + 30, "PROTOTYPE — sample pages, not for sale")
    c.showPage()


def howto_page(c):
    y = header(c, "Before you begin", "How Each Case Works")
    steps = [
        ("1  Read the case.", "Meet the four suspects and learn when and where the trouble happened."),
        ("2  Solve the word search.", "Circle every word in the list. When you are done, some letters"),
        ("", "are left over. Read them from left to right, top to bottom:"),
        ("", "they spell the LAST CLUE."),
        ("3  Fill in the grid.", "Use the clues and the last clue. Mark X where a suspect could not"),
        ("", "be, and a circle where they must be. Only one answer fits."),
        ("4  Check your answer.", "Solutions are at the back of the book."),
    ]
    for head, body in steps:
        if head:
            y -= 14
            c.setFont("AndB", 19)
            c.drawString(M, y, head)
            y -= 28
        c.setFont("And", 16)
        c.drawString(M + 22, y, body)
        y -= 24
    y -= 30
    c.setFillColor(TINT)
    c.roundRect(M, y - 92, W - 2 * M, 100, 10, fill=1, stroke=0)
    c.setFillColor(INK)
    c.setFont("AndB", 16)
    c.drawString(M + 18, y - 22, "Every case has been checked by computer:")
    c.setFont("And", 15)
    c.drawString(M + 18, y - 48, "the printed clues alone leave more than one suspect,")
    c.drawString(M + 18, y - 72, "and adding the hidden last clue leaves exactly one.")
    c.showPage()


def story_page(c, n, case):
    y = header(c, f"Case {n}  ·  {case['place']}", case["title"])
    c.setFont("And", 16.5)
    for line in case["story"]:
        c.drawString(M, y, line)
        y -= 27
    y -= 18
    c.setFont("AndB", 19)
    c.drawString(M, y, "The Suspects")
    y -= 18
    bw = (W - 2 * M - 18) / 2
    for i, (name, role) in enumerate(case["suspects"]):
        col, row = i % 2, i // 2
        x = M + col * (bw + 18)
        top = y - row * 92
        c.setLineWidth(1.4)
        c.roundRect(x, top - 80, bw, 80, 8)
        c.setFont("AndB", 22)
        c.drawString(x + 16, top - 34, name)
        c.setFont("And", 15)
        c.setFillColor(SOFT)
        c.drawString(x + 16, top - 60, role)
        c.setFillColor(INK)
    c.showPage()


def ws_page(c, n, case, grid, placed):
    y = header(c, f"Case {n}  ·  Search for the last clue", case["title"])
    size = len(grid)
    cell = min((W - 2 * M) / size, 36 if size > 10 else 38)
    gw = cell * size
    left = (W - gw) / 2
    top = y + 6
    c.setLineWidth(1.6)
    c.rect(left - 6, top - gw - 6, gw + 12, gw + 12)
    fs = cell * 0.62
    c.setFont("AndB", fs)
    for r in range(size):
        for col in range(size):
            c.drawCentredString(left + col * cell + cell / 2, top - r * cell - cell / 2 - fs * 0.35, grid[r][col])
    wy = top - gw - 34
    words = sorted(w for w, *_ in placed)
    per = (len(words) + 2) // 3
    c.setFont("And", 16)
    for i, w in enumerate(words):
        cx = M + (i // per) * ((W - 2 * M) / 3)
        c.rect(cx, wy - (i % per) * 21 - 2, 11, 11)
        c.drawString(cx + 18, wy - (i % per) * 21, w)
    by = wy - per * 21 - 12
    c.setFont("AndB", 15)
    c.drawString(M, by, "Leftover letters (the last clue):")
    msg = [ch for ch in case["hidden"][0] if ch.isalpha()]
    bx = M
    by -= 26
    box = min(22, (W - 2 * M) / len(msg))
    assert by > 0.5 * 72, f"leftover blanks fall off the page ({by:.0f}pt)"
    c.setLineWidth(0.8)
    for i in range(len(msg)):
        c.line(bx + i * box + 2, by, bx + (i + 1) * box - 2, by)
    c.showPage()


def grid_page(c, n, case):
    y = header(c, f"Case {n}  ·  Name the culprit", case["title"])
    c.setFont("AndB", 18)
    c.drawString(M, y, "Clues")
    y -= 30
    c.setFont("And", 16.5)
    for i, (text, _) in enumerate(case["clues"], 1):
        c.drawString(M, y, f"{i}.  {text}")
        y -= 28
    c.drawString(M, y, f"{len(case['clues']) + 1}.  The last clue from the word search:")
    y -= 28
    c.setLineWidth(0.8)
    c.line(M + 30, y, W - M, y)
    y -= 50
    names = [s[0] for s in case["suspects"]]
    slots = case["slots"]
    cw, ch = 96, 56
    lw = 130
    left = (W - (lw + cw * len(slots))) / 2
    c.setFont("AndB", 17)
    for j, s in enumerate(slots):
        x = left + lw + j * cw
        c.setFillColor(TINT if s == case["crime_slot"] else HexColor("#FFFFFF"))
        c.rect(x, y - 4, cw, 36, fill=1, stroke=1)
        c.setFillColor(INK)
        c.drawCentredString(x + cw / 2, y + 8, s)
    for i, nm in enumerate(names):
        yy = y - 4 - (i + 1) * ch
        c.rect(left, yy, lw, ch)
        c.drawString(left + 12, yy + ch / 2 - 6, nm)
        for j in range(len(slots)):
            c.rect(left + lw + j * cw, yy, cw, ch)
    yy = y - 4 - len(names) * ch - 60
    c.setFont("AndB", 19)
    c.drawString(M, yy, "The culprit is:")
    c.line(M + 160, yy - 2, W - M, yy - 2)
    c.setFont("And", 14)
    c.setFillColor(SOFT)
    c.drawString(M, yy - 34, f"Shaded column = {case['crime_slot']}, where and when the crime happened.")
    c.setFillColor(INK)
    c.showPage()


def solution_page(c, results):
    y = header(c, "Solutions", "Answers to the Cases")
    for n, (case, grid, placed, without, a, culprit) in enumerate(results, 1):
        c.setFont("AndB", 18)
        c.drawString(M, y, f"Case {n}: {case['title']}")
        y -= 26
        c.setFont("And", 15)
        c.drawString(M, y, f"Last clue: {case['hidden'][0]}")
        y -= 22
        c.drawString(M, y, "Where everyone was:")
        y -= 22
        c.drawString(M + 20, y, ",  ".join(f"{k} – {v}" for k, v in a.items()))
        y -= 22
        c.drawString(M, y, f"Without the last clue, {len(without)} answers still fit. With it, only one.")
        y -= 22
        c.setFont("AndB", 15)
        c.drawString(M, y, f"The culprit: {culprit}.")
        y -= 20
        size = len(grid)
        cell = 13
        left = M
        top = y - 6
        mark = set()
        for w, r, col, dr, dc in placed:
            for i in range(len(w)):
                mark.add((r + dr * i, col + dc * i))
        for r in range(size):
            for col in range(size):
                x, yy = left + col * cell, top - (r + 1) * cell
                if (r, col) not in mark:
                    c.setFillColor(TINT)
                    c.rect(x, yy, cell, cell, fill=1, stroke=0)
                c.setFillColor(INK)
                c.setFont("AndB" if (r, col) not in mark else "And", 8.5)
                c.drawCentredString(x + cell / 2, yy + 3.5, grid[r][col])
        c.setFont("And", 12)
        c.setFillColor(SOFT)
        c.drawString(left + size * cell + 16, top - 20, "Shaded letters = the last clue,")
        c.drawString(left + size * cell + 16, top - 36, "read left to right, top to bottom.")
        c.setFillColor(INK)
        y = top - size * cell - 40
    c.showPage()


def main():
    out = os.path.join(HERE, "mystery_sample.pdf")
    results = []
    for case in CASES:
        without, a, culprit = verify(case)
        grid, placed, tries = build_grid(case["words"], case["size"], case["hidden"][0], case["seed"])
        print(f"{case['title']}: {len(without)} answers without hidden clue -> 1 with it; culprit {culprit}; "
              f"grid {case['size']}x{case['size']} words {len(placed)} tries {tries}")
        results.append((case, grid, placed, without, a, culprit))
    c = canvas.Canvas(out, pagesize=letter)
    c.setTitle("Cozy Murder Mysteries in Large Print — prototype")
    title_page(c)
    howto_page(c)
    for n, (case, grid, placed, *_r) in enumerate(results, 1):
        story_page(c, n, case)
        ws_page(c, n, case, grid, placed)
        grid_page(c, n, case)
    solution_page(c, results)
    c.save()
    doc = fitz.open(out)
    thumbs = []
    for i, p in enumerate(doc):
        pix = p.get_pixmap(dpi=60)
        fn = os.path.join(HERE, f"mystery_p{i + 1:02d}.png")
        pix.save(fn)
        thumbs.append(fn)
    contact(thumbs, os.path.join(HERE, "mystery_contact.png"))
    print("pages", len(doc), "->", out)


def contact(files, out, cols=5):
    imgs = [fitz.Pixmap(f) for f in files]
    w, h = imgs[0].width, imgs[0].height
    rows = (len(imgs) + cols - 1) // cols
    doc = fitz.open()
    page = doc.new_page(width=cols * (w + 10) + 10, height=rows * (h + 10) + 10)
    for i, f in enumerate(files):
        r, col = divmod(i, cols)
        rect = fitz.Rect(10 + col * (w + 10), 10 + r * (h + 10), 10 + col * (w + 10) + w, 10 + r * (h + 10) + h)
        page.draw_rect(rect, color=(0.6, 0.6, 0.6), width=0.5)
        page.insert_image(rect, filename=f)
    page.get_pixmap(dpi=72).save(out)


if __name__ == "__main__":
    main()

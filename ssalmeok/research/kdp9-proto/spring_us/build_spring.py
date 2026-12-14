"""KDP 9차 2위: Large Print Spring Word Search (US), 완성본 내지+표지 (출간 금지, 12/28 관문용).

엔진은 Ben_Claude kdp-puzzles v2(themed.py·cover_v2.py)를 그대로 쓴다 — 라이브 3권과 같은 규격
(16x16 격자, 퍼즐당 24단어, 50주제 x 2 = 100퍼즐, 2,400단어, 본문 16pt 이상).
표지 그림은 생성형 이미지 없이 PIL 로 그린다(art/spring.png).
Usage: python build_spring.py [kdp_puzzles_root]
"""
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = sys.argv[1] if len(sys.argv) > 1 else "C:/Users/parkk/orca/workspaces/Ben_Claude/aris/ventures/kdp-puzzles"
sys.path.insert(0, os.path.join(ROOT, "engine"))
import themed  # noqa: E402
import cover_v2  # noqa: E402

NID = "wordsearch-spring"
OUT = os.path.join(HERE, "out")

SPEC = {
    "type": "wordsearch",
    "title": "Large Print Spring Word Search",
    "author": "Ben Whitaker",
    "seed": 2027,
    "difficulty": "medium",
    "subtitle_v2": "100 Cheerful Puzzles\nEaster, Gardens & Spring Blooms\n2,400 Words in 50 Spring Themes",
    "footer": "Big letters, big grids - easy on the eyes.",
    "kdp": {
        "series": "Clear Print Puzzles",
        "subtitle_kdp": "100 Cheerful Large Print Puzzles for Adults & Seniors, 2,400 Words in 50 Spring & Easter Themes, One Puzzle Per Page, Solutions Included",
        "keywords": [
            "easter gifts for grandparents",
            "spring activity book for seniors",
            "easter basket stuffers for adults",
            "garden flowers birds word find",
            "mothers day gift for grandma",
            "large letters puzzle book easy to read",
            "april may brain games with answers",
        ],
        "categories": [
            "Humor & Entertainment > Puzzles & Games > Word Search",
            "Health, Fitness & Dieting > Aging > General",
            "Humor & Entertainment > Puzzles & Games > Puzzles",
        ],
        "price_usd_note": "8.5x11 153p printing cost $3.60 (2026-12-15 KDP). Royalty 50% below $9.99, 60% at $9.99+. Decide after the 12/15-12/28 price test.",
        "description": (
            "<p><b>100 LARGE PRINT WORD SEARCH PUZZLES · 2,400 WORDS · 50 SPRING & EASTER THEMES · ALL SOLUTIONS INCLUDED</b></p>"
            "<p>Welcome spring with 100 cheerful word search puzzles, from tulips, robins and April showers "
            "to Easter morning, Mother's Day, opening day baseball and an afternoon tea party. Every puzzle "
            "has its own theme and 24 words to find, printed extra large with one puzzle per page so the "
            "letters are easy on the eyes.</p>"
            "<p>A bright Easter basket stuffer and a thoughtful gift for parents and grandparents. "
            "Complete solutions are in the back.</p>"
        ),
        "ai_disclosure": "Texts: word lists and descriptions written with Claude (AI-generated, minimal editing). "
                         "Images: cover art drawn by code written with Claude (no image model) - answer conservatively per 15번 4절.",
    },
}

HOWTO = [
    "Find each word from the list hidden in the grid of letters.",
    "Words run across (left to right), straight down, or diagonally "
    "down to the right. There are no backwards words.",
    "Words with two parts, like APRIL SHOWERS, appear in the grid without "
    "the space: APRILSHOWERS.",
    "",
    "Every puzzle has 24 words to find, 2,400 words in all.",
    "The puzzles come in 50 spring themes, from the first crocus to "
    "Easter morning, Mother's Day and the longer days of May.",
    "",
    "The letters are printed extra large to be easy on the eyes. "
    "Answers are in the back of the book.",
]

STYLE = {
    "art": "art/spring.png",
    "bg": "#fff6e8", "ink": "#2f4a2a", "accent": "#e0567a", "accent2": "#f2b632",
    "badge_fill": "#f6c945", "band": "#2f5d3a",
    "title_font": "Cinzel", "kicker": "LARGE PRINT",
    "title": ["SPRING", "WORD SEARCH"], "script": None, "script_font": None,
    "band1": "100 CHEERFUL PUZZLES",
    "band2": "Easter, Gardens & Spring Blooms  •  One Puzzle Per Page",
    "badge": ["2,400", "WORDS"],
    "spine": "LARGE PRINT SPRING WORD SEARCH",
    "back_head": "Hello, Spring!",
    "blurb": ("100 large print word search puzzles to welcome the season: tulips and robins, "
              "April showers, Easter morning, the vegetable garden, Mother's Day, opening day "
              "baseball and lazy afternoons on the porch. Every puzzle has its own spring theme "
              "and 24 words to find. A bright Easter basket stuffer and a cheerful gift for "
              "parents and grandparents."),
    "features": ["2,400 words in 50 spring themes", "Extra-large 16-point letters",
                 "Easter, garden, birds & blooms", "One puzzle per page, no clutter",
                 "Full solutions in the back"],
}


# ---------------------------------------------------------------- code-drawn cover art
def tulip(d, x, y, s, col, rng):
    stem = (64, 122, 58)
    d.line([(x, y), (x + rng.uniform(-6, 6) * s, y - 120 * s)], fill=stem, width=int(9 * s))
    lx = x - 2 * s
    d.polygon([(lx, y - 20 * s), (lx - 46 * s, y - 95 * s), (lx - 8 * s, y - 60 * s)], fill=(78, 140, 66))
    d.polygon([(x + 2 * s, y - 30 * s), (x + 44 * s, y - 100 * s), (x + 8 * s, y - 70 * s)], fill=(70, 130, 60))
    hx, hy = x, y - 150 * s
    w, h = 34 * s, 46 * s
    dark = tuple(max(0, c - 40) for c in col)
    d.ellipse([hx - w, hy - h * 0.4, hx + w, hy + h], fill=col)
    for k, dx in enumerate((-w, 0, w)):
        d.polygon([(hx + dx - 15 * s, hy + 6 * s), (hx + dx, hy - h * 0.95), (hx + dx + 15 * s, hy + 6 * s)],
                  fill=dark if k == 1 else col)


def bird(d, x, y, s):
    d.arc([x - 30 * s, y - 14 * s, x, y + 14 * s], 200, 340, fill=(60, 60, 70), width=int(5 * s))
    d.arc([x, y - 14 * s, x + 30 * s, y + 14 * s], 200, 340, fill=(60, 60, 70), width=int(5 * s))


def butterfly(d, x, y, s, col):
    for sx in (-1, 1):
        d.ellipse([x + sx * 4 * s - (sx < 0) * 34 * s, y - 30 * s, x + sx * 4 * s + (sx > 0) * 34 * s, y + 2 * s], fill=col)
        d.ellipse([x + sx * 4 * s - (sx < 0) * 24 * s, y - 2 * s, x + sx * 4 * s + (sx > 0) * 24 * s, y + 22 * s], fill=col)
    d.ellipse([x - 5 * s, y - 26 * s, x + 5 * s, y + 20 * s], fill=(50, 40, 40))


def draw_art(path, W=3000, H=2000, seed=7):
    rng = random.Random(seed)
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for yy in range(H):
        t = yy / H
        d.line([(0, yy), (W, yy)], fill=(int(178 + 60 * t), int(220 + 25 * t), int(246 - 10 * t)))
    d.ellipse([W * 0.72, H * 0.08, W * 0.72 + 300, H * 0.08 + 300], fill=(255, 214, 92))
    for cx, cy, r in [(500, 260, 120), (640, 230, 150), (800, 270, 110), (1700, 380, 100), (1830, 350, 130), (1960, 390, 95)]:
        d.ellipse([cx - r * 1.4, cy - r * 0.8, cx + r * 1.4, cy + r * 0.8], fill=(255, 255, 255))
    for k, (base, col) in enumerate([(0.55, (150, 200, 120)), (0.63, (118, 180, 98)), (0.72, (96, 160, 80))]):
        pts = [(0, H)]
        ph = rng.uniform(0, 6)
        for x in range(0, W + 20, 20):
            pts.append((x, H * base + math.sin(x / (380 + k * 90) + ph) * 60))
        pts.append((W, H))
        d.polygon(pts, fill=col)
    colors = [(230, 70, 110), (245, 180, 40), (240, 120, 60), (170, 90, 200), (250, 240, 235), (220, 40, 60)]
    for row, (yb, sc) in enumerate([(0.80, 0.9), (0.90, 1.15), (1.02, 1.45)]):
        x = rng.uniform(-40, 40)
        while x < W + 60:
            tulip(d, x, H * yb + rng.uniform(-12, 12), sc * rng.uniform(0.92, 1.08), rng.choice(colors), rng)
            x += 120 * sc * rng.uniform(0.85, 1.1)
    for bx, by in [(1150, 330), (1260, 280), (1340, 360)]:
        bird(d, bx, by, 1.2)
    butterfly(d, 2300, 900, 1.3, (247, 160, 60))
    butterfly(d, 700, 980, 1.1, (120, 170, 240))
    im = im.filter(ImageFilter.SMOOTH)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path)
    return path


def main():
    os.makedirs(OUT, exist_ok=True)
    draw_art(os.path.join(OUT, STYLE["art"]))
    content = json.load(open(os.path.join(HERE, "content", "spring.json"), encoding="utf-8"))
    spec = dict(SPEC)
    spec["instructions_v2"] = HOWTO
    niches = json.load(open(os.path.join(ROOT, "niches.json"), encoding="utf-8"))
    siblings = [(on["title"], f"{on.get('count', 100)} large-print puzzles, solutions included")
                for on in niches.values()
                if on.get("published") and on.get("kdp", {}).get("series") == "Clear Print Puzzles"]
    pdf = os.path.join(OUT, f"{NID}.pdf")
    info = themed.build_book(spec, content, pdf, os.path.join(OUT, f"{NID}.data.json"), siblings)
    print("interior", info)
    cover_v2.STYLES[NID] = STYLE
    cinfo = cover_v2.build(NID, spec, info, os.path.join(OUT, f"{NID}.cover.pdf"))
    print("cover", cinfo)
    meta = {"id": NID, "title": spec["title"], "pages": info["pages"], "total_words": info["total_words"],
            "cover_spec": cinfo, **spec["kdp"]}
    json.dump(meta, open(os.path.join(OUT, f"{NID}.meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()

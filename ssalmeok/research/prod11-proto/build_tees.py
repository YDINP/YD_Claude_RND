"""Text-only POD tee prototype (Merch on Demand spec 4500x5400 transparent PNG). No generative AI.
Font: Andika Bold (SIL OFL) read from D:/Temp/kdp8/fonts — not committed."""
import os, random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tees")
FONT = "D:/Temp/kdp8/fonts/Andika-Bold.ttf"
W, H = 4500, 5400


def font(sz):
    return ImageFont.truetype(FONT, sz)


def center(d, y, text, sz, fill, maxw=W * 0.88):
    f = font(sz)
    while d.textlength(text, font=f) > maxw:  # shrink to fit the print area
        sz = int(sz * 0.95); f = font(sz)
    w = d.textlength(text, font=f)
    d.text(((W - w) / 2, y), text, font=f, fill=fill)
    return y + int(sz * 1.15)


def grid(d, x0, y0, letters, cell, ink, hi):
    """Word-search grid; hi = set of (r,c) cells circled."""
    f = font(int(cell * 0.62))
    for r, row in enumerate(letters):
        for c, ch in enumerate(row):
            cx, cy = x0 + c * cell + cell / 2, y0 + r * cell + cell / 2
            d.text((cx, cy), ch, font=f, fill=ink, anchor="mm")
    return f


def word_search_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 250, "WORD SEARCH", 520, ink)
    y = center(d, y - 40, "CHAMPION", 640, accent)
    rnd = random.Random(3); rows = 7; cols = 9
    L = [[rnd.choice("ABCDEFGHIJKLMNOPRSTUVWY") for _ in range(cols)] for _ in range(rows)]
    for c, ch in enumerate("RETIRED"):
        L[2][c + 1] = ch
    for r, ch in enumerate("COFFEE"):
        L[r][8] = ch
    cell = 400; x0 = (W - cols * cell) / 2; y0 = y + 200
    # highlight capsules drawn under letters
    d.rounded_rectangle([x0 + 1 * cell + 20, y0 + 2 * cell + 40, x0 + 8 * cell - 20, y0 + 3 * cell - 40],
                        radius=160, outline=accent, width=34)
    d.rounded_rectangle([x0 + 8 * cell + 40, y0 + 20, x0 + 9 * cell - 40, y0 + 6 * cell - 20],
                        radius=160, outline=accent, width=34)
    grid(d, x0, y0, L, cell, ink, None)
    center(d, y0 + rows * cell + 150, "FOUND MY TWO FAVORITE WORDS", 250, ink)
    return im


def large_print_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 700, "I READ", 700, ink)
    y = center(d, y, "LARGE PRINT", 900, accent)
    y = center(d, y + 120, "and I'm proud of it", 380, ink)
    d.rectangle([600, y + 300, W - 600, y + 340], fill=ink)
    center(d, y + 480, "(you're welcome, eyes)", 300, ink)
    return im


def sudoku_break_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 300, "SUDOKU BREAK", 640, ink)
    cell = 620; x0 = (W - 3 * cell) / 2; y0 = y + 250
    nums = {(0, 0): "5", (0, 2): "8", (1, 1): "3", (2, 0): "9", (2, 2): "1", (1, 2): "?"}
    for i in range(4):
        w = 40 if i in (0, 3) else 16
        d.line([(x0, y0 + i * cell), (x0 + 3 * cell, y0 + i * cell)], fill=ink, width=w)
        d.line([(x0 + i * cell, y0), (x0 + i * cell, y0 + 3 * cell)], fill=ink, width=w)
    f = font(400)
    for (r, c), n in nums.items():
        d.text((x0 + c * cell + cell / 2, y0 + r * cell + cell / 2), n, font=f, fill=accent if n == "?" else ink, anchor="mm")
    center(d, y0 + 3 * cell + 220, "back in five minutes", 330, ink)
    return im


def solve_in_pen_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 300, "I SOLVE", 800, ink)
    y = center(d, y - 40, "IN PEN", 980, accent)
    cell = 430; layout = ["#PEN#", "#.#.#", "BRAVE", "#.#.#"]
    x0 = (W - 5 * cell) / 2; y0 = y + 250; f = font(300)
    for r, row in enumerate(layout):
        for c, ch in enumerate(row):
            box = [x0 + c * cell, y0 + r * cell, x0 + (c + 1) * cell, y0 + (r + 1) * cell]
            if ch == "#":
                d.rectangle(box, fill=ink)
            else:
                d.rectangle(box, outline=ink, width=22)
                if ch != ".":
                    d.text(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), ch, font=f, fill=accent if r == 0 else ink, anchor="mm")
    return im


def jigsaw(d, cx, cy, s, fill):
    h = s / 2; k = s * 0.19
    d.rectangle([cx - h, cy - h, cx + h, cy + h], fill=fill)
    d.ellipse([cx - k, cy - h - k * 1.6, cx + k, cy - h + k * 0.4], fill=fill)          # top knob
    d.ellipse([cx + h - k * 0.4, cy - k, cx + h + k * 1.6, cy + k], fill=fill)          # right knob
    d.ellipse([cx - k, cy + h - k * 1.6, cx + k, cy + h + k * 0.4], fill=(0, 0, 0, 0))  # bottom hole
    d.ellipse([cx - h - k * 0.4, cy - k, cx - h + k * 1.6, cy + k], fill=(0, 0, 0, 0))  # left hole


def one_more_puzzle_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    jigsaw(d, W / 2, 1300, 1300, accent)
    y = center(d, 2450, "JUST ONE", 760, ink)
    y = center(d, y - 40, "MORE PUZZLE", 760, ink)
    center(d, y + 120, "(said every night since forever)", 260, ink)
    return im


def look_closer_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 350, "LOOK", 900, ink)
    y = center(d, y - 60, "CLOSER", 900, ink)
    f = font(150); rows = ["Q W X R T P L M K", "Z H S W O R D V B", "H S F O U N D J T", "T Y P L M N G X R"]
    top = y + 750
    for i, row in enumerate(rows):
        d.text((W / 2, top + i * 260), row, font=f, fill=ink, anchor="mm")
    cx, cy, r = W / 2 + 330, top + 260, 560
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(0, 0, 0, 0))
    d.text((cx, cy), "WORD", font=font(270), fill=ink, anchor="mm")
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=accent, width=80)
    d.line([(cx + r * .7, cy + r * .7), (cx + r * 1.5, cy + r * 1.5)], fill=accent, width=190)
    return im


def puzzle_club_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx, cy, r = W / 2, 2300, 1900
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=ink, width=70)
    d.ellipse([cx - r + 150, cy - r + 150, cx + r - 150, cy + r - 150], outline=accent, width=30)
    center(d, cy - 1050, "MORNING", 480, ink, maxw=2600)
    center(d, cy - 420, "PUZZLE", 700, accent, maxw=3000)
    center(d, cy + 380, "CREW", 560, ink, maxw=2600)
    center(d, cy + 1150, "members: me + coffee", 200, ink, maxw=2000)
    return im


def eraser_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y = center(d, 500, "MY ERASER", 620, ink)
    y = center(d, y, "AND I HAVE BEEN", 420, ink)
    y = center(d, y, "THROUGH A LOT", 620, accent)
    x0, y0, x1 = 700, y + 450, 3800; h = 380
    d.rectangle([x0 + 500, y0, x1 - 600, y0 + h], fill=accent)
    d.rectangle([x0, y0, x0 + 500, y0 + h], fill=(232, 160, 170, 255))
    d.rectangle([x0 + 480, y0 - 10, x0 + 560, y0 + h + 10], fill=ink)
    d.polygon([(x1 - 600, y0), (x1 - 100, y0 + h / 2), (x1 - 600, y0 + h)], fill=(225, 195, 150, 255))
    d.polygon([(x1 - 260, y0 + h / 2 - 70), (x1 - 100, y0 + h / 2), (x1 - 260, y0 + h / 2 + 70)], fill=ink)
    return im


def quiet_tee(ink, accent):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([300, 900, W - 300, 3900], radius=160, outline=ink, width=60)
    inner = W - 600 - 500
    y = center(d, 1250, "PUZZLING", 860, accent, maxw=inner)
    y = center(d, y, "IN PROGRESS", 620, ink, maxw=inner)
    d.line([(1100, y + 260), (W - 1100, y + 260)], fill=accent, width=40)
    center(d, y + 420, "please whisper", 380, ink, maxw=inner)
    return im


def mock(design, shirt):
    m = Image.new("RGB", (900, 1080), shirt)
    small = design.resize((600, 720), Image.LANCZOS)
    m.paste(small, (150, 160), small)
    return m


def main():
    os.makedirs(OUT, exist_ok=True)
    combos = [("word_search_champion_dark", word_search_tee, (34, 34, 34, 255), (205, 72, 52, 255), (232, 228, 218)),
              ("word_search_champion_light", word_search_tee, (245, 242, 234, 255), (242, 183, 61, 255), (40, 52, 74)),
              ("large_print_proud_dark", large_print_tee, (34, 34, 34, 255), (36, 99, 140, 255), (225, 232, 238)),
              ("sudoku_break_dark", sudoku_break_tee, (34, 34, 34, 255), (205, 72, 52, 255), (236, 232, 222)),
              ("solve_in_pen_dark", solve_in_pen_tee, (34, 34, 34, 255), (36, 99, 140, 255), (232, 236, 238)),
              ("one_more_puzzle_light", one_more_puzzle_tee, (245, 242, 234, 255), (242, 183, 61, 255), (44, 70, 60)),
              ("look_closer_dark", look_closer_tee, (34, 34, 34, 255), (205, 72, 52, 255), (240, 234, 214)),
              ("morning_puzzle_crew_light", puzzle_club_tee, (245, 242, 234, 255), (242, 183, 61, 255), (40, 52, 74)),
              ("eraser_through_a_lot_dark", eraser_tee, (34, 34, 34, 255), (242, 183, 61, 255), (220, 230, 236)),
              ("puzzling_in_progress_light", quiet_tee, (245, 242, 234, 255), (129, 195, 215, 255), (60, 40, 60))]
    mocks = []
    for name, fn, ink, acc, shirt in combos:
        im = fn(ink, acc)
        bbox = im.getbbox()
        im.save(os.path.join(OUT, f"{name}_4500x5400.png"), dpi=(300, 300))
        print(name, "bbox", bbox, "ok" if bbox[0] > 0 and bbox[2] < W and bbox[1] > 0 and bbox[3] < H else "TOUCHES EDGE")
        mocks.append(mock(im, shirt))
    cols = 5; rows = (len(mocks) + cols - 1) // cols
    sheet = Image.new("RGB", (900 * cols, 1080 * rows), "white")
    for i, m in enumerate(mocks):
        sheet.paste(m, ((i % cols) * 900, (i // cols) * 1080))
    sheet = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
    sheet.save(os.path.join(OUT, "contact.png"))


if __name__ == "__main__":
    main()

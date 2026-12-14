"""Text-only POD tee prototype (Merch on Demand spec 4500x5400 transparent PNG). No generative AI.
Font: Andika Bold (SIL OFL) read from D:/Temp/kdp8/fonts — not committed."""
import os, random
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tees")
FONT = "D:/Temp/kdp8/fonts/Andika-Bold.ttf"
W, H = 4500, 5400


def font(sz):
    return ImageFont.truetype(FONT, sz)


def center(d, y, text, sz, fill):
    f = font(sz)
    while d.textlength(text, font=f) > W * 0.88:  # shrink to fit the print area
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


def mock(design, shirt):
    m = Image.new("RGB", (900, 1080), shirt)
    small = design.resize((600, 720), Image.LANCZOS)
    m.paste(small, (150, 160), small)
    return m


def main():
    os.makedirs(OUT, exist_ok=True)
    combos = [("word_search_champion_dark", word_search_tee, (34, 34, 34, 255), (205, 72, 52, 255), (232, 228, 218)),
              ("word_search_champion_light", word_search_tee, (245, 242, 234, 255), (242, 183, 61, 255), (40, 52, 74)),
              ("large_print_proud_dark", large_print_tee, (34, 34, 34, 255), (36, 99, 140, 255), (225, 232, 238))]
    mocks = []
    for name, fn, ink, acc, shirt in combos:
        im = fn(ink, acc)
        bbox = im.getbbox()
        im.save(os.path.join(OUT, f"{name}_4500x5400.png"), dpi=(300, 300))
        print(name, "bbox", bbox, "ok" if bbox[0] > 0 and bbox[2] < W and bbox[1] > 0 and bbox[3] < H else "TOUCHES EDGE")
        mocks.append(mock(im, shirt))
    sheet = Image.new("RGB", (900 * len(mocks), 1080), "white")
    for i, m in enumerate(mocks):
        sheet.paste(m, (i * 900, 0))
    sheet.save(os.path.join(OUT, "contact.png"))


if __name__ == "__main__":
    main()

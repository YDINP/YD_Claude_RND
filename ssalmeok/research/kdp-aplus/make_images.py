"""KDP A+ Content 이미지 (라이브 6권 공통): 브랜드 헤더 1940x1200(970:600) + 비교표 열 이미지 300x600(150:300) x 6.

표지는 Amazon 상품 페이지에 실제로 걸린 이미지(우리 책 표지)를 받아 쓴다. 새 그림·AI 생성 이미지는 만들지 않는다.
Usage: python make_images.py <cover_dir with amz_<key>.jpg>
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else "D:/Temp/kdp9/aplus"
FD = "C:/Users/parkk/orca/workspaces/Ben_Claude/aris/ventures/kdp-puzzles/engine/fonts_ofl"
OUT = os.path.join(HERE, "img")
NAVY = (22, 30, 56)
GOLD = (236, 190, 72)
CREAM = (250, 244, 230)
ORDER = ["sudoku-seniors", "sudoku-adults", "ws-nostalgia", "ws-bible", "ws-christmas", "p1vp2"]


def font(name, size):
    return ImageFont.truetype(os.path.join(FD, name), size)


def cover(key):
    return Image.open(os.path.join(SRC, f"amz_{key}.jpg")).convert("RGB")


def shadowed(canvas, im, x, y):
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([x + 12, y + 14, x + im.width + 12, y + im.height + 14], fill=(0, 0, 0, 140))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    canvas.paste(im.convert("RGB"), (x, y))


def fit(d, text, name, size, max_w):
    while d.textlength(text, font=font(name, size)) > max_w:
        size -= 2
    return font(name, size)


def header():
    W, H = 1940, 1200
    c = Image.new("RGBA", (W, H), NAVY + (255,))
    d = ImageDraw.Draw(c)
    d.rectangle([0, H - 26, W, H], fill=GOLD)
    tw = 860
    d.text((110, 170), "LARGE PRINT", font=font("Oswald-SemiBold.ttf", 54), fill=GOLD)
    f = fit(d, "CLEAR PRINT", "AlfaSlabOne-Regular.ttf", 120, tw)
    d.text((104, 240), "CLEAR PRINT", font=f, fill=CREAM)
    d.text((104, 240 + f.size + 20), "PUZZLES", font=f, fill=CREAM)
    y = 240 + 2 * f.size + 70
    d.text((110, y), "Puzzle books by Ben Whitaker", font=fit(d, "Puzzle books by Ben Whitaker", "Oswald-SemiBold.ttf", 52, tw), fill=(190, 205, 235))
    y += 120
    for line in ["Big, clear letters and numbers", "One puzzle per page", "Full solutions in the back"]:
        d.ellipse([112, y + 18, 140, y + 46], fill=GOLD)
        d.text((165, y), line, font=font("Oswald-SemiBold.ttf", 54), fill=CREAM)
        y += 96
    cw = 330
    keys = ["sudoku-seniors", "ws-nostalgia", "ws-bible", "sudoku-adults", "ws-christmas"]
    pos = [(1000, 110), (1310, 110), (1620, 110), (1155, 600), (1465, 600)]
    for k, (x, y0) in zip(keys, pos):
        im = cover(k).resize((cw - 40, int((cw - 40) * 1293 / 1000)), Image.LANCZOS)
        shadowed(c, im, x, y0)
    out = os.path.join(OUT, "aplus-header-1940x1200.png")
    c.convert("RGB").save(out)
    return out


def column(key):
    W, H = 300, 600
    c = Image.new("RGB", (W, H), (255, 255, 255))
    im = cover(key)
    w = 268
    im = im.resize((w, int(w * im.height / im.width)), Image.LANCZOS)
    x, y = (W - w) // 2, (H - im.height) // 2
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([x + 6, y + 8, x + w + 6, y + im.height + 8], fill=(0, 0, 0, 90))
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    c.paste(sh, (0, 0), sh)
    c.paste(im, (x, y))
    out = os.path.join(OUT, f"aplus-col-{key}-300x600.png")
    c.save(out)
    return out


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    print(header())
    for k in ORDER:
        print(column(k))

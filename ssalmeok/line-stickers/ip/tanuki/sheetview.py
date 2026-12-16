"""raw 원본 훑어보기: python sheetview.py <출력.png> <열> <이름...>"""
import sys, pathlib
from PIL import Image, ImageDraw
D = pathlib.Path(__file__).parent / "raw"; o, c, *n = sys.argv[1:]; c = int(c); W = 2000 // c
s = Image.new("RGB", (W * c, W * -(-len(n) // c)))
for i, k in enumerate(n):
    im = Image.open(D / f"{k}.png").convert("RGBA").resize((W, W)); s.paste([(225, 232, 240), (70, 80, 100)][(i % c + i // c) % 2], (i % c * W, i // c * W, i % c * W + W, i // c * W + W)); s.paste(im, (i % c * W, i // c * W), im); ImageDraw.Draw(s).text((i % c * W + 8, i // c * W + 8), k, fill="black", font_size=28)
s.save(o)

"""컷 그림(raw/)에 한글 글자를 직접 합성해 out/01.jpg ~ 10.jpg 로 저장.
사용: python compose.py layout.json [컷번호...]
layout.json = {"01": {"src": "raw/r2_01.png", "items": [ {...}, ... ]}, ...}
item 종류
  bubble : 말풍선  {"kind":"bubble","text":"..","x":..,"y":..,"w":..,"tail":[x,y],"font":"dodum","size":40}
  caption: 자막 띠 {"kind":"caption","text":"..","y":..,"size":40}   (가로 가운데, 반투명 종이색 띠)
  hand   : 손글씨  {"kind":"hand","text":"..","x":..,"y":..,"size":..,"angle":0,"color":[r,g,b,a]}
  patch  : 빈 도형 덮기 {"kind":"patch","box":[x0,y0,x1,y1],"color":[r,g,b]}
  sms    : 문자 말풍선 {"kind":"sms","text":"..","x":..,"y":..,"w":..,"mine":true,"size":..}
좌표는 원본 그림 픽셀 기준.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = {"dodum": "fonts/gowundodum_GowunDodum-Regular.ttf", "pen": "fonts/nanumpenscript_NanumPenScript-Regular.ttf"}
INK = (52, 44, 40, 255)
PAPER = (250, 245, 234)


def font(name, size):
    return ImageFont.truetype(os.path.join(HERE, FONTS[name]), size)


def wrap(draw, text, f, width):
    lines = []
    for para in text.split("\n"):
        cur = ""
        for ch in para:
            if draw.textlength(cur + ch, font=f) > width and cur:
                cut = cur.rfind(" ")
                if cut > 0:
                    lines.append(cur[:cut]); cur = cur[cut + 1:] + ch
                else:
                    lines.append(cur); cur = ch
            else:
                cur += ch
        lines.append(cur)
    return lines


def text_block(draw, lines, f, x, y, line_h, fill, center_w=None):
    for i, ln in enumerate(lines):
        dx = (center_w - draw.textlength(ln, font=f)) / 2 if center_w else 0
        draw.text((x + dx, y + i * line_h), ln, font=f, fill=fill)


def bubble(img, it):
    d = ImageDraw.Draw(img, "RGBA"); f = font(it.get("font", "dodum"), it.get("size", 40))
    pad = int(it.get("size", 40) * 0.7); w = it["w"]
    lines = wrap(d, it["text"], f, w - 2 * pad); lh = int(it.get("size", 40) * 1.35)
    h = len(lines) * lh + 2 * pad - int(it.get("size", 40) * 0.3)
    x, y = it["x"], it["y"]
    if "tail" in it:
        tx, ty = it["tail"]; bx = min(max(tx, x + 40), x + w - 40)
        d.polygon([(bx - 22, y + h - 4), (bx + 22, y + h - 4), (tx, ty)], fill=(255, 255, 255, 250), outline=None)
        d.line([(bx - 22, y + h - 2), (tx, ty), (bx + 22, y + h - 2)], fill=INK, width=3)
    d.rounded_rectangle([x, y, x + w, y + h], radius=int(h / 2.2), fill=(255, 255, 255, 250), outline=INK, width=3)
    if "tail" in it:  # 꼬리와 몸통 사이 선 지우기
        d.line([(bx - 19, y + h - 1), (bx + 19, y + h - 1)], fill=(255, 255, 255, 250), width=5)
    text_block(d, lines, f, x + pad, y + pad - 4, lh, INK, center_w=w - 2 * pad)


def caption(img, it):
    d = ImageDraw.Draw(img, "RGBA"); size = it.get("size", 40); f = font(it.get("font", "dodum"), size)
    W = img.width; lines = wrap(d, it["text"], f, W - 160); lh = int(size * 1.4)
    h = len(lines) * lh + int(size * 0.9); y = it["y"]
    d.rectangle([0, y, W, y + h], fill=PAPER + (225,))
    text_block(d, lines, f, 80, y + int(size * 0.4), lh, INK, center_w=W - 160)


def hand(img, it):
    size = it.get("size", 48); f = font("pen", size)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    color = tuple(it.get("color", [70, 70, 78, 215])); lh = int(size * 1.15)
    for i, ln in enumerate(it["text"].split("\n")):
        d.text((it["x"], it["y"] + i * lh), ln, font=f, fill=color)
    if it.get("angle"):
        layer = layer.rotate(it["angle"], center=(it["x"], it["y"]), resample=Image.BICUBIC)
    img.alpha_composite(layer)


def sms(img, it):
    d = ImageDraw.Draw(img, "RGBA"); size = it.get("size", 34); f = font("dodum", size)
    pad = int(size * 0.55); lines = wrap(d, it["text"], f, it["w"] - 2 * pad); lh = int(size * 1.35)
    tw = max(d.textlength(l, font=f) for l in lines) + 2 * pad
    h = len(lines) * lh + 2 * pad - int(size * 0.2)
    x = it["x"] + (it["w"] - tw if it.get("mine") else 0); y = it["y"]
    fill = (247, 223, 96, 255) if it.get("mine") else (255, 255, 255, 255)
    d.rounded_rectangle([x, y, x + tw, y + h], radius=int(size * 0.7), fill=fill, outline=(0, 0, 0, 40), width=1)
    text_block(d, lines, f, x + pad, y + pad - 3, lh, (25, 25, 25, 255))


def patch(img, it):
    """휴대폰 화면 등에 생성기가 그려 둔 빈 도형을 화면 바탕색으로 덮는다. {"kind":"patch","box":[x0,y0,x1,y1],"color":[r,g,b]}"""
    from PIL import ImageFilter
    x0, y0, x1, y1 = it["box"]; layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([x0, y0, x1, y1], radius=18, fill=tuple(it["color"]) + (255,))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(3)))


KINDS = dict(bubble=bubble, caption=caption, hand=hand, sms=sms, patch=patch)


def main():
    lay = json.load(open(os.path.join(HERE, sys.argv[1]), encoding="utf-8"))
    only = set(sys.argv[2:])
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    for cid, spec in lay.items():
        if only and cid not in only: continue
        img = Image.open(os.path.join(HERE, spec["src"])).convert("RGBA")
        for it in spec.get("items", []):
            KINDS[it["kind"]](img, it)
        img.convert("RGB").save(os.path.join(HERE, "out", f"{cid}.jpg"), quality=93)
        print("saved", cid, img.size)


if __name__ == "__main__":
    main()

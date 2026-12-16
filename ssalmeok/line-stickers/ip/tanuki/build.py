"""raw/*.png(투명) + 손글씨 → LINE 규격 out/ + 자동 검사 + contact.png·chat.png·upload_tanuki.zip. (../../post.py 의 흰 테두리·검사 방식을 옮겨 확장)"""
import json, random, sys, zipfile
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
D = Path(__file__).parent; OUT = D / "out"; OUT.mkdir(exist_ok=True)
W, H, S = 350, 300, 4          # 여백 10 을 뺀 안쪽, 작업 배율
FONT = str(D / "fonts/YuseiMagic-Regular.ttf"); INK = (58, 33, 24, 255); BORDER = 5
# 번호: (문구 줄, 방향 v/h, 글자 크기, 글자 시작 x·y(0~1), 기울기, 그림 크기(안쪽 대비 w,h), 그림 놓는 곳 x·y(0 왼/위 ~1 오른/아래))
T = {
 "01": (["おはよう", "ございます"], "v", 41, (1.0, .00), 3, (1, 1), (0, 1)),
 "02": (["こんにちは"], "v", 45, (1.0, .02), -3, (1, 1), (0, 1)),
 "03": (["おやすみなさい"], "h", 45, (.6, .0), 2, (1, .83), (.5, 1)),
 "04": (["うれしいです"], "v", 43, (1.0, .0), 3, (1, 1), (0, 1)),
 "05": (["ありがとう", "ございます"], "h", 37, (.0, .0), -3, (1, .74), (1, 1)),
 "06": (["ごめんなさい…"], "h", 46, (.03, .02), -2, (1, .72), (.5, 1)),
 "07": (["雨です…"], "v", 50, (1.0, .05), 3, (1, 1), (.1, 1)),
 "08": (["了解です"], "v", 52, (1.0, .0), 0, (1, 1), (.1, 1)),
 "09": (["いいと", "思います"], "v", 46, (1.0, .0), 3, (1, 1), (0, 1)),
 "10": (["ちょっと", "難しいです…"], "v", 37, (1.0, .0), -2, (1, 1), (0, 1)),
 "11": (["帰ります…"], "h", 50, (.02, .03), -4, (1, .85), (0, 1)),
 "12": (["おめでとうございます"], "h", 35, (.0, .0), -2, (1, .82), (.5, 1)),
 "13": (["お疲れ", "さまです"], "v", 44, (1.0, .0), 3, (1, 1), (0, 1)),
 "14": (["応援", "してます"], "v", 44, (1.0, .0), 3, (1, .96), (0, 1)),
 "15": (["疲れました…"], "h", 50, (.06, .08), 2, (1, .68), (.5, 1)),
 "16": (["出たくないです…"], "h", 42, (.02, .0), -2, (1, .8), (.5, 1)),
 "17": (["寒いですね"], "v", 48, (1.0, .02), -3, (1, 1), (.15, 1)),
 "18": (["いま", "いいですか？"], "v", 41, (1.0, .0), 2, (1, 1), (0, 1)),
}
def glyph(ch, size, vert, rnd):
    f = ImageFont.truetype(FONT, int(size * S * rnd.uniform(.95, 1.06))); n = int(size * S * 1.5)
    g = Image.new("RGBA", (n, n), INK[:3] + (0,)); d = ImageDraw.Draw(g); bb = d.textbbox((0, 0), ch, font=f, anchor="ls")
    if vert and ch in "…ー":
        d.text((n / 2, n / 2), ch, font=f, fill=INK, anchor="mm", stroke_width=S // 2); return g.rotate(-90)
    d.text((n / 2, n / 2 + size * S * .38), ch, font=f, fill=INK, anchor="ms", stroke_width=S // 2)
    return g.rotate(rnd.uniform(-4, 4), Image.BICUBIC)
SMALL = "ょっゃゅ"
def text(key):
    lines, o, size, (ax, ay), ang, *_ = T[key]; rnd = random.Random(int(key) * 7); st = size * S; pad = st
    L = max(map(len, lines)) + 1; K = len(lines)
    im = Image.new("RGBA", ((int(L * st) if o == "h" else int(K * st * 1.12)) + 2 * pad, (int(K * st * 1.15) if o == "h" else int(L * st)) + 2 * pad), INK[:3] + (0,))
    for k, line in enumerate(lines):
        sz = size * rnd.uniform(.96, 1.05); p = k * st * (.45 if o == "h" else .5) if K > 1 else 0
        for ch in line:
            g = glyph(ch, sz, o == "v", rnd); step = sz * S * (.80 if ch in SMALL else .70 if ch == "…" else .97)
            if o == "h": c = (pad + p + step / 2, pad + (k + .5) * st * 1.15)
            else: c = (pad + (K - k - .5) * st * 1.12 + (st * .1 if ch in SMALL else 0), pad + p + step / 2 - (st * .08 if ch in SMALL else 0))
            im.alpha_composite(g, (max(0, int(c[0] - g.width / 2)), max(0, int(c[1] - g.height / 2)))); p += step
    im = im.rotate(ang, Image.BICUBIC, expand=True); return im.crop(im.getchannel("A").getbbox())
def load(k):
    im = Image.open(D / f"raw/{k}.png").convert("RGBA"); a = np.array(im)
    al = a[..., 3].astype(float); al = np.clip((al - 60) / (235 - 60), 0, 1) * 255  # 옅은 번짐 제거
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > 128).astype(np.uint8)); bad = [i for i in range(1, n) if st[i, 4] < 120]
    al[np.isin(lab, bad)] = 0; a[..., 3] = al; im = Image.fromarray(a)
    if k in ("05", "22"): q = im.getchannel("A"); im = ImageEnhance.Color(im.convert("RGB")).enhance(.86).convert("RGBA"); im.putalpha(q)
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
def scale(im, w, h):
    s = min(w / im.width, h / im.height); return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
def outline(im, px):
    im2 = Image.new("RGBA", (im.width + 2 * px + 8, im.height + 2 * px + 8), (255, 255, 255, 0)); im2.paste(im, (px + 4, px + 4))
    m = cv2.dilate(((np.array(im2)[..., 3] > 40) * 255).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1,) * 2))
    cs, hi = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, q in zip(cs, hi[0]):
        if q[3] >= 0 and cv2.contourArea(c) < 260 * S * S / 4: cv2.drawContours(m, [c], -1, 255, -1)
    base = Image.new("RGBA", im2.size, (255, 255, 255, 0)); base.putalpha(Image.fromarray(cv2.GaussianBlur(m, (0, 0), 1.5))); base.alpha_composite(im2); return base
def fit(im, w, h, m, trim=False):
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()); im = scale(im, w - 2 * m, h - 2 * m)
    if trim: w = min(w, im.width + 2 * m + im.width % 2); h = min(h, im.height + 2 * m + im.height % 2)
    c = Image.new("RGBA", (w, h), (255, 255, 255, 0)); c.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2)); return c
def check(p, size=None, m=10):
    im = Image.open(p); w, h = im.size; e = []
    if size and (w, h) != size or w > 370 or h > 320 or w % 2 or h % 2: e.append(f"크기 {w}x{h}")
    bb = im.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()
    if min(bb[0], bb[1], w - bb[2], h - bb[3]) < m: e.append(f"여백 {bb}")
    if p.stat().st_size > 1_000_000: e.append("1MB 초과")
    return e
def make(k):
    c = load(k)
    if k not in T: return fit(outline(scale(c, W * S, H * S), BORDER * S), 370, 320, 10, True)
    *_, (cw, ch), (px, py) = T[k]; ax, ay = T[k][3]; canvas = Image.new("RGBA", (W * S, H * S), (255, 255, 255, 0))
    c = scale(c, W * S * cw, H * S * ch); t = text(k)
    canvas.alpha_composite(c, (int((W * S - c.width) * px), int((H * S - c.height) * py)))
    tx, ty = int((W * S - t.width) * ax), int((H * S - t.height) * ay)
    if t.width > W * S or t.height > H * S: print("글자 넘침", k, t.size)
    hit = np.logical_and(np.array(canvas)[ty:ty + t.height, tx:tx + t.width, 3] > 40, np.array(t)[..., 3] > 40).sum() / (np.array(t)[..., 3] > 40).sum()
    if hit > .001: print("글자-그림 겹침", k, f"{hit:.1%}")
    canvas.alpha_composite(t, (max(0, tx), max(0, ty))); return fit(outline(canvas, BORDER * S), 370, 320, 10, True)
def main():
    ks = [f"{i:02d}" for i in range(1, 25)]; rep = {}; tiles = []
    for k in ks: im = make(k); im.save(OUT / f"{k}.png", optimize=True); rep[k] = check(OUT / f"{k}.png"); tiles.append(im)
    cov = load("02" if "main02" in sys.argv else "04"); o = outline(scale(cov, 900, 900), 22)
    fit(o, 240, 240, 10).save(OUT / "main.png"); rep["main"] = check(OUT / "main.png", (240, 240))
    hd = load("04"); hd = hd.crop((0, 0, int(hd.width * .8), int(hd.height * .57))); hd = hd.crop(hd.getchannel("A").getbbox()); fit(outline(scale(hd, 600, 600), 22), 96, 74, 4).save(OUT / "tab.png"); rep["tab"] = check(OUT / "tab.png", (96, 74), 2)
    sh = Image.new("RGBA", (6 * 380, 4 * 330)); ch = Image.new("RGBA", (6 * 170 + 20, 4 * 154 + 20), (140, 171, 217, 255))
    for i, t in enumerate(tiles):
        r, c = divmod(i, 6); sh.paste([(240, 240, 240, 255), (60, 64, 80, 255)][(r + c) % 2], (c * 380, r * 330, c * 380 + 380, r * 330 + 330)); sh.alpha_composite(t, (c * 380 + (380 - t.width) // 2, r * 330 + (330 - t.height) // 2))
        s = t.copy(); s.thumbnail((150, 130), Image.LANCZOS); ch.alpha_composite(s, (20 + c * 170 + (150 - s.width) // 2, 20 + r * 154 + (130 - s.height) // 2))
    sh.convert("RGB").save(D / "contact.png"); ch.convert("RGB").save(D / "chat.png")
    with zipfile.ZipFile(D / "upload_tanuki.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(OUT.glob("*.png")): z.write(p, p.name)
    bad = {k: v for k, v in rep.items() if v}; (D / "check.json").write_text(json.dumps({"count": len(tiles), "errors": bad}, ensure_ascii=False)); print("count", len(tiles), "errors", bad or "없음"); sys.exit(bool(bad))
if __name__ == "__main__": main()

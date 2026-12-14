"""Adobe Stock batch: 10 traditional/retro seamless motifs x 3 colorways = 30 SVG vectors.
No generative AI: every shape is computed here. Each motif's tile size is a whole number of
pattern periods, so the file repeats without seams. Writes SVG (upload), PNG preview, 2x2 tile check."""
import math, random, os, json
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "batch")
SQ3 = math.sqrt(3)


def rgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# primitives
#   ("poly", pts, fill|None, stroke|None, width)
#   ("circle", cx, cy, r, fill|None, stroke|None, width)
#   ("line", x1, y1, x2, y2, color, width)


def P(pts, fill=None, stroke=None, w=0): return ("poly", pts, fill, stroke, w)
def C(x, y, r, fill=None, stroke=None, w=0): return ("circle", x, y, r, fill, stroke, w)
def L(x1, y1, x2, y2, c, w): return ("line", x1, y1, x2, y2, c, w)


def shift(p, dx, dy):
    if p[0] == "poly": return ("poly", [(x + dx, y + dy) for x, y in p[1]]) + p[2:]
    if p[0] == "circle": return ("circle", p[1] + dx, p[2] + dy) + p[3:]
    return ("line", p[1] + dx, p[2] + dy, p[3] + dx, p[4] + dy) + p[5:]


def bbox(p):
    if p[0] == "poly":
        xs = [x for x, _ in p[1]]; ys = [y for _, y in p[1]]; return min(xs), min(ys), max(xs), max(ys)
    if p[0] == "circle": return p[1] - p[3], p[2] - p[3], p[1] + p[3], p[2] + p[3]
    return min(p[1], p[3]), min(p[2], p[4]), max(p[1], p[3]), max(p[2], p[4])


def wrap(prims, W, H):
    out = []
    for p in prims:
        for dx in (-W, 0, W):
            for dy in (-H, 0, H):
                q = shift(p, dx, dy); x0, y0, x1, y1 = bbox(q)
                if x1 > -50 and x0 < W + 50 and y1 > -50 and y0 < H + 50: out.append(q)
    return out


# ---------- motifs: each returns (W, H, bg, prims) ----------

def shippo(pal):
    bg, line, dot = pal; n = 8; s = 4000 / n; r = s / 2; prims = []
    for i in range(-1, n + 1):
        for j in range(-1, n + 1):
            cx, cy = i * s + r, j * s + r
            prims.append(C(cx, cy, r * math.sqrt(2), None, line, s * 0.035))
    for i in range(n):
        for j in range(n):
            prims.append(C(i * s + r, j * s + r, s * 0.07, dot))
            prims.append(C(i * s, j * s, s * 0.04, dot))
    return 4000, 4000, bg, prims


def seigaiha(pal):
    bg, rings = pal[0], pal[1:]; n = 8; w = 4000 / n; R = w * 0.62; m = 24; h = 4000 / m; prims = []
    for row in range(-3, m + 4):
        y = row * h; off = w / 2 if row % 2 else 0
        for i in range(-1, n + 2):
            cx = i * w + off
            for k in range(6):
                prims.append(C(cx, y, R * (1 - k / 6), rings[k % len(rings)]))
    return 4000, 4000, bg, prims


def terrazzo(pal, seed):
    bg, cols = pal[0], pal[1:]; rnd = random.Random(seed); prims = []
    for _ in range(380):
        x, y = rnd.uniform(0, 4000), rnd.uniform(0, 4000); rad = rnd.uniform(20, 95); k = rnd.randint(4, 7); rot = rnd.uniform(0, 6.28)
        prims.append(P([(x + rad * rnd.uniform(.6, 1) * math.cos(rot + t * 6.283 / k), y + rad * rnd.uniform(.6, 1) * math.sin(rot + t * 6.283 / k)) for t in range(k)], rnd.choice(cols)))
    return 4000, 4000, bg, wrap(prims, 4000, 4000)


def asanoha(pal):
    """Hemp-leaf star on an equilateral triangle lattice."""
    bg, line, fillc = pal; n = 8; a = 4000 / n; rowh = a * SQ3 / 2; m = 10; W, H = 4000, m * rowh; prims = []
    lw = a * 0.022
    for r in range(-1, m + 1):
        for c in range(-1, n + 2):
            x0 = c * a + (a / 2 if r % 2 else 0); y0 = r * rowh
            tris = [[(x0, y0), (x0 + a, y0), (x0 + a / 2, y0 + rowh)],
                    [(x0 + a / 2, y0 + rowh), (x0 + a, y0), (x0 + 1.5 * a, y0 + rowh)]]
            for t in tris:
                if fillc: prims.append(P(t, fillc if (r + c) % 3 == 0 and t is tris[0] else None))
                gx = sum(p[0] for p in t) / 3; gy = sum(p[1] for p in t) / 3
                for (vx, vy) in t: prims.append(L(vx, vy, gx, gy, line, lw))
                for k in range(3):
                    (ax, ay), (bx, by) = t[k], t[(k + 1) % 3]; prims.append(L(ax, ay, bx, by, line, lw))
    return W, H, bg, prims


def kikko(pal):
    """Tortoise-shell: nested flat-top hexagons."""
    bg, outer, inner = pal; k = 8; r = 4000 / (3 * k); m = 14; W, H = 4000, m * r * SQ3; prims = []
    def hexa(cx, cy, rr): return [(cx + rr * math.cos(math.radians(60 * i)), cy + rr * math.sin(math.radians(60 * i))) for i in range(6)]
    for col in range(-1, 2 * k + 2):
        for row in range(-1, m + 2):
            cx = col * 1.5 * r; cy = row * r * SQ3 + (r * SQ3 / 2 if col % 2 else 0)
            prims.append(P(hexa(cx, cy, r * 0.97), None, outer, r * 0.07))
            prims.append(P(hexa(cx, cy, r * 0.62), inner))
            prims.append(P(hexa(cx, cy, r * 0.30), None, outer, r * 0.05))
    return W, H, bg, prims


def uroko(pal):
    """Fish-scale triangles."""
    bg, tri = pal[0], pal[1]; n = 10; b = 4000 / n; m = 12; h = 4000 / m; prims = []
    for row in range(m):
        y = row * h; off = b / 2 if row % 2 else 0
        for i in range(-1, n + 1):
            x = i * b + off
            prims.append(P([(x, y + h), (x + b / 2, y), (x + b, y + h)], tri))
    return 4000, 4000, bg, wrap(prims, 4000, 4000)


def bojagi(pal, seed):
    """Korean patchwork: recursive rectangle splits, seam lines on every edge (tile edge included -> seamless)."""
    seam, cols = pal[0], pal[1:]; rnd = random.Random(seed); rects = []
    def split(x0, y0, x1, y1, d):
        w, h = x1 - x0, y1 - y0
        if d > 5 or (d > 2 and rnd.random() < .25) or min(w, h) < 380:
            rects.append((x0, y0, x1, y1)); return
        if w > h:
            sx = x0 + w * rnd.uniform(.3, .7); split(x0, y0, sx, y1, d + 1); split(sx, y0, x1, y1, d + 1)
        else:
            sy = y0 + h * rnd.uniform(.3, .7); split(x0, y0, x1, sy, d + 1); split(x0, sy, x1, y1, d + 1)
    split(0, 0, 4000, 4000, 0); prims = []; g = 14
    for (x0, y0, x1, y1) in rects:
        prims.append(P([(x0 + g, y0 + g), (x1 - g, y0 + g), (x1 - g, y1 - g), (x0 + g, y1 - g)], rnd.choice(cols)))
        prims.append(P([(x0 + g * 3, y0 + g * 3), (x1 - g * 3, y0 + g * 3), (x1 - g * 3, y1 - g * 3), (x0 + g * 3, y1 - g * 3)], None, seam, 5))
    return 4000, 4000, seam, prims


def decofan(pal):
    """Art deco fans: seigaiha layout, each fan split into wedges."""
    bg, a, b, edge = pal; n = 8; w = 4000 / n; R = w * 0.6; m = 20; h = 4000 / m; prims = []; k = 16
    for row in range(-3, m + 4):
        y = row * h; off = w / 2 if row % 2 else 0
        for i in range(-1, n + 2):
            cx = i * w + off
            prims.append(C(cx, y, R, a))
            for j in range(k):
                if j % 2: continue
                t0, t1 = math.pi + math.pi * j / k, math.pi + math.pi * (j + 1) / k
                prims.append(P([(cx, y)] + [(cx + R * .93 * math.cos(t0 + (t1 - t0) * s / 6), y + R * .93 * math.sin(t0 + (t1 - t0) * s / 6)) for s in range(7)], b))
            prims.append(C(cx, y, R, None, edge, w * 0.03))
            prims.append(C(cx, y, R * .22, edge))
    return 4000, 4000, bg, prims


def midcentury(pal, seed):
    """Atomic-age scatter: starbursts, boomerangs, dots."""
    bg, c1, c2, c3 = pal; rnd = random.Random(seed); prims = []; pts = []
    while len(pts) < 70:
        x, y = rnd.uniform(0, 4000), rnd.uniform(0, 4000)
        if all(min(abs(x - a), 4000 - abs(x - a)) ** 2 + min(abs(y - b), 4000 - abs(y - b)) ** 2 > 330 ** 2 for a, b in pts): pts.append((x, y))
    for idx, (x, y) in enumerate(pts):
        kind = idx % 3
        if kind == 0:
            r = rnd.uniform(90, 140)
            for t in range(8):
                ang = t * math.pi / 4 + .2; rr = r if t % 2 else r * .6
                prims.append(L(x, y, x + rr * math.cos(ang), y + rr * math.sin(ang), c1, 12))
            prims.append(C(x, y, 16, c1))
        elif kind == 1:
            s = rnd.uniform(70, 110); rot = rnd.uniform(0, 6.28)
            base = [(0, 0), (1.6, -0.5), (1.1, 0.15), (0, 0.6), (-1.1, 0.15), (-1.6, -0.5)]
            prims.append(P([(x + s * (px * math.cos(rot) - py * math.sin(rot)), y + s * (px * math.sin(rot) + py * math.cos(rot))) for px, py in base], c2))
        else:
            prims.append(C(x, y, rnd.uniform(40, 70), c3)); prims.append(C(x, y, 18, bg))
    for _ in range(120):
        prims.append(C(rnd.uniform(0, 4000), rnd.uniform(0, 4000), 9, c3))
    return 4000, 4000, bg, wrap(prims, 4000, 4000)


def yagasuri(pal):
    """Arrow-feather stripes."""
    bg, a, b = pal; n = 10; c = 4000 / n; m = 8; h = 4000 / m; d = h * 0.45; prims = []
    for i in range(n):
        x0 = i * c; flip = i % 2
        for j in range(-1, m + 1):
            y0 = j * h; col = a if (j + i) % 2 == 0 else b
            if flip: pts = [(x0, y0 + d), (x0 + c, y0), (x0 + c, y0 + h), (x0, y0 + h + d)]
            else: pts = [(x0, y0), (x0 + c, y0 + d), (x0 + c, y0 + h + d), (x0, y0 + h)]
            prims.append(P(pts, col))
    return 4000, 4000, bg, prims


# ---------- output ----------

def svg(W, H, bg, prims, path):
    o = [f'<?xml version="1.0" encoding="UTF-8"?>',
         f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.3f}" height="{H:.3f}" viewBox="0 0 {W:.3f} {H:.3f}">',
         f'<defs><clipPath id="t"><rect width="{W:.3f}" height="{H:.3f}"/></clipPath></defs>',
         f'<rect width="{W:.3f}" height="{H:.3f}" fill="{bg}"/><g clip-path="url(#t)" stroke-linecap="round" stroke-linejoin="round">']
    for p in prims:
        if p[0] == "poly":
            _, pts, f, s, w = p
            o.append(f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="{f or "none"}"' + (f' stroke="{s}" stroke-width="{w:.1f}"' if s else "") + "/>")
        elif p[0] == "circle":
            _, x, y, r, f, s, w = p
            o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f or "none"}"' + (f' stroke="{s}" stroke-width="{w:.1f}"' if s else "") + "/>")
        else:
            _, x1, y1, x2, y2, c, w = p
            o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w:.1f}"/>')
    o.append("</g></svg>")
    open(path, "w", encoding="utf-8", newline="\n").write("\n".join(o))


def png(W, H, bg, prims, px=1000, ss=2):
    k = px / W * ss; ph = round(H * k)
    im = Image.new("RGB", (px * ss, ph), rgb(bg)); d = ImageDraw.Draw(im)
    for p in prims:
        if p[0] == "poly":
            _, pts, f, s, w = p; q = [(x * k, y * k) for x, y in pts]
            if f: d.polygon(q, fill=rgb(f))
            if s: d.line(q + [q[0]], fill=rgb(s), width=max(1, round(w * k)), joint="curve")
        elif p[0] == "circle":
            _, x, y, r, f, s, w = p; box = [(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k]
            d.ellipse(box, fill=rgb(f) if f else None, outline=rgb(s) if s else None, width=max(1, round(w * k)) if s else 0)
        else:
            _, x1, y1, x2, y2, c, w = p; d.line([(x1 * k, y1 * k), (x2 * k, y2 * k)], fill=rgb(c), width=max(1, round(w * k)))
    return im.resize((px, round(ph / ss)), Image.LANCZOS)


PAL = {
    "shippo": [("#1f2a44", "#d9b65c", "#e8e2d0"), ("#f4efe6", "#b5452e", "#2c4a52"), ("#0f3d3e", "#e7d7a8", "#c97b4a")],
    "seigaiha": [("#e9f1f2", "#16425b", "#e9f1f2", "#3a7ca5", "#e9f1f2", "#81c3d7"),
                 ("#f5efe3", "#7a1e1e", "#f5efe3", "#c4553b", "#f5efe3", "#e8b04b"),
                 ("#ecebe4", "#1d3b2a", "#ecebe4", "#4f7a5a", "#ecebe4", "#a8c3a0")],
    "terrazzo": [("#f3ece0", "#d8693f", "#2f5d62", "#e3b448", "#9bb7a8", "#3b3b3b"),
                 ("#2b2b2b", "#e9e4d8", "#c46a4e", "#8fa9a3", "#d9b44a"),
                 ("#f7f1f0", "#e8a6a1", "#7d9bb5", "#f1c27d", "#5c6b5f")],
    "asanoha": [("#20304a", "#e4c77b", None), ("#f6f1e7", "#9c2f2f", "#ecd9c4"), ("#e8eee9", "#2f5d4e", "#cfe0d4")],
    "kikko": [("#f1ece2", "#2e4a62", "#d9a441"), ("#1c2b24", "#cbb682", "#6f8f6b"), ("#fbf4ec", "#b04a3a", "#e9c8a8")],
    "uroko": [("#f2ede3", "#2f3e5c"), ("#e7c46a", "#7c2d2d"), ("#e4eef0", "#3d7a7f")],
    "bojagi": [("#f7f3ea", "#e7b7b0", "#b9d3c2", "#f2d58c", "#c6c9e8", "#e9e2d0", "#a7c4d9"),
               ("#2a2a35", "#c0504d", "#3f6e8c", "#d9a441", "#6d8f6a", "#8a5a8c", "#e8dcc4"),
               ("#efe9df", "#d9cbb5", "#bfae94", "#e8e1d3", "#a89f8f", "#cdbfa6", "#f4efe7")],
    "decofan": [("#14213d", "#e5c07b", "#14213d", "#e5c07b"), ("#f3ede2", "#1b4d4a", "#2f7a73", "#c9a14a"), ("#2d1e2f", "#d98c7a", "#f2c6a8", "#e8d6b9")],
    "midcentury": [("#f2e8d5", "#2f4858", "#e07a5f", "#81b29a"), ("#24323f", "#f2cc8f", "#e07a5f", "#9cc5b8"), ("#e9f0ea", "#3d405b", "#f2a541", "#c75146")],
    "yagasuri": [("#ffffff", "#5b3a6e", "#efe6f2"), ("#ffffff", "#1f4e79", "#e3ecf5"), ("#ffffff", "#8a2b2b", "#f4e4de")],
}
NAMES = {
    "shippo": ("navy gold", "red teal on cream", "teal copper"),
    "seigaiha": ("blue", "red orange", "green"),
    "terrazzo": ("cream multicolor", "dark charcoal", "pastel blush"),
    "asanoha": ("navy gold", "red on cream", "green"),
    "kikko": ("navy mustard", "dark green khaki", "terracotta cream"),
    "uroko": ("navy on cream", "red on mustard", "teal on pale blue"),
    "bojagi": ("pastel", "dark jewel", "neutral beige"),
    "decofan": ("navy gold", "teal gold", "plum peach"),
    "midcentury": ("cream", "dark blue", "mint"),
    "yagasuri": ("purple", "blue", "red"),
}


def build(motif, v):
    pal = PAL[motif][v]
    if motif in ("terrazzo", "bojagi", "midcentury"):
        return globals()[motif](pal, seed=11 + v * 7)
    return globals()[motif](pal)


def main():
    os.makedirs(OUT, exist_ok=True); manifest = []
    for v in range(3):
        for motif in PAL:
            W, H, bg, prims = build(motif, v)
            name = f"b{v + 1}_{motif}_{v + 1}"
            svg(W, H, bg, prims, os.path.join(OUT, name + ".svg"))
            im = png(W, H, bg, prims); im.save(os.path.join(OUT, name + "_preview.png"))
            half = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
            t = Image.new("RGB", (half.width * 2, half.height * 2))
            for a in (0, 1):
                for b in (0, 1): t.paste(half, (a * half.width, b * half.height))
            t.save(os.path.join(OUT, name + "_tile2x2.png"))
            manifest.append({"file": name + ".svg", "motif": motif, "variant": NAMES[motif][v], "batch": 1 if v == 0 else 2,
                             "w": round(W, 3), "h": round(H, 3), "mp": round(W * H / 1e6, 1),
                             "kb": os.path.getsize(os.path.join(OUT, name + ".svg")) // 1024, "shapes": len(prims)})
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    for v in range(3):
        ims = [Image.open(os.path.join(OUT, f"b{v + 1}_{m}_{v + 1}_tile2x2.png")).resize((300, 300)) for m in PAL]
        sheet = Image.new("RGB", (300 * 5, 600), "white")
        for i, im in enumerate(ims): sheet.paste(im, ((i % 5) * 300, (i // 5) * 300))
        sheet.save(os.path.join(OUT, f"contact_v{v + 1}.png"))
    for m in manifest: print(m)


if __name__ == "__main__":
    main()

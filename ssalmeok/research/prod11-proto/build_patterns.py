"""Seamless vector pattern prototype — no generative AI, shapes drawn by code.
Emits SVG + EPS (for stock vector upload) + PNG preview + 2x2 tile check from one primitive list."""
import math, random, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "patterns")
S = 4000  # artboard px -> 16 MP (stock vector minimum 15 MP)


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def wrap(prims, margin):
    """Duplicate primitives crossing the tile edge so the tile repeats seamlessly."""
    out = []
    for p in prims:
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                q = shift(p, dx, dy)
                if visible(q, margin):
                    out.append(q)
    return out


def shift(p, dx, dy):
    k = p[0]
    if k == "circle":
        return ("circle", p[1] + dx, p[2] + dy, p[3], p[4], p[5])
    if k == "poly":
        return ("poly", [(x + dx, y + dy) for x, y in p[1]], p[2])
    raise ValueError(k)


def visible(p, m):
    if p[0] == "circle":
        x, y, r = p[1], p[2], p[3]
        return -r - m < x < S + r + m and -r - m < y < S + r + m
    xs = [x for x, _ in p[1]]; ys = [y for _, y in p[1]]
    return max(xs) > -m and min(xs) < S + m and max(ys) > -m and min(ys) < S + m


# circle: ("circle", cx, cy, r, fill or None, (stroke, width) or None)
# poly:   ("poly", [(x,y)...], fill)

def chilbo(bg, fg, accent):
    """칠보문 (overlapping circles) — traditional public-domain motif."""
    prims = []
    n = 8; step = S / n; r = step / 2
    for i in range(n):
        for j in range(n):
            cx, cy = i * step + r, j * step + r
            prims.append(("circle", cx, cy, r * math.sqrt(2), None, (fg, step * 0.035)))
            prims.append(("circle", cx, cy, step * 0.06, accent, None))
    return bg, prims, True


def terrazzo(bg, colors, seed=7):
    rnd = random.Random(seed); prims = []
    for _ in range(420):
        x, y = rnd.uniform(0, S), rnd.uniform(0, S)
        rad = rnd.uniform(18, 85); k = rnd.randint(4, 7); rot = rnd.uniform(0, 6.28)
        pts = [(x + rad * rnd.uniform(0.6, 1.0) * math.cos(rot + t * 6.283 / k),
                y + rad * rnd.uniform(0.6, 1.0) * math.sin(rot + t * 6.283 / k)) for t in range(k)]
        prims.append(("poly", pts, rnd.choice(colors)))
    return bg, prims, True


def scallop(bg, ring_colors):
    """Overlapping concentric arcs (wave/scallop), drawn back row first."""
    prims = []
    n = 10; w = S / n; R = w * 0.62
    m = 32; h = S / m  # row spacing divides the tile, m even -> rows repeat exactly
    for row in range(-3, m + 4):  # back to front, already covers the edges (no wrap)
        y = row * h
        off = (w / 2) if row % 2 else 0
        for i in range(-1, n + 2):
            cx = i * w + off
            for k, c in enumerate(ring_colors):
                prims.append(("circle", cx, y, R * (1 - k / len(ring_colors)), c, None))
    return bg, prims, False


def to_svg(bg, prims, path):
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">',
         f'<rect width="{S}" height="{S}" fill="{bg}"/>', f'<clipPath id="c"><rect width="{S}" height="{S}"/></clipPath><g clip-path="url(#c)">']
    for p in prims:
        if p[0] == "circle":
            _, x, y, r, fill, st = p
            s = f' stroke="{st[0]}" stroke-width="{st[1]:.2f}"' if st else ""
            o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{fill or "none"}"{s}/>')
        else:
            pts = " ".join(f"{x:.2f},{y:.2f}" for x, y in p[1])
            o.append(f'<polygon points="{pts}" fill="{p[2]}"/>')
    o.append("</g></svg>")
    open(path, "w", encoding="utf-8", newline="\n").write("\n".join(o))


def to_eps(bg, prims, path):
    def rgb(h):
        return " ".join(f"{c / 255:.4f}" for c in hexrgb(h)) + " setrgbcolor"
    L = ["%!PS-Adobe-3.0 EPSF-3.0", f"%%BoundingBox: 0 0 {S} {S}", "%%Title: pattern", "%%EndComments",
         "gsave", f"newpath 0 0 moveto {S} 0 lineto {S} {S} lineto 0 {S} lineto closepath clip",
         f"{rgb(bg)} 0 0 {S} {S} rectfill"]
    for p in prims:  # PostScript y-up: flip
        if p[0] == "circle":
            _, x, y, r, fill, st = p
            if fill:
                L.append(f"{rgb(fill)} newpath {x:.2f} {S - y:.2f} {r:.2f} 0 360 arc closepath fill")
            if st:
                L.append(f"{rgb(st[0])} {st[1]:.2f} setlinewidth newpath {x:.2f} {S - y:.2f} {r:.2f} 0 360 arc closepath stroke")
        else:
            pts = p[1]
            seg = f"{pts[0][0]:.2f} {S - pts[0][1]:.2f} moveto " + " ".join(f"{x:.2f} {S - y:.2f} lineto" for x, y in pts[1:])
            L.append(f"{rgb(p[2])} newpath {seg} closepath fill")
    L += ["grestore", "showpage", "%%EOF"]
    open(path, "w", encoding="ascii", newline="\n").write("\n".join(L))


def to_png(bg, prims, path, px=1200):
    k = px / S; ss = 2
    im = Image.new("RGB", (px * ss, px * ss), hexrgb(bg)); d = ImageDraw.Draw(im)
    for p in prims:
        if p[0] == "circle":
            _, x, y, r, fill, st = p
            box = [(x - r) * k * ss, (y - r) * k * ss, (x + r) * k * ss, (y + r) * k * ss]
            d.ellipse(box, fill=hexrgb(fill) if fill else None,
                      outline=hexrgb(st[0]) if st else None, width=max(1, int(st[1] * k * ss)) if st else 0)
        else:
            d.polygon([(x * k * ss, y * k * ss) for x, y in p[1]], fill=hexrgb(p[2]))
    im = im.resize((px, px), Image.LANCZOS); im.save(path)
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    designs = {
        "chilbo_navy": chilbo("#1f2a44", "#d9b65c", "#e8e2d0"),
        "terrazzo_cream": terrazzo("#f3ece0", ["#d8693f", "#2f5d62", "#e3b448", "#9bb7a8", "#3b3b3b"]),
        "scallop_sea": scallop("#e9f1f2", ["#16425b", "#2f6690", "#3a7ca5", "#81c3d7", "#d9dcd6"]),
    }
    previews = []
    for name, (bg, prims, needs_wrap) in designs.items():
        if needs_wrap:
            prims = wrap(prims, 200)
        to_svg(bg, prims, os.path.join(OUT, f"{name}.svg"))
        to_eps(bg, prims, os.path.join(OUT, f"{name}.eps"))
        im = to_png(bg, prims, os.path.join(OUT, f"{name}_preview.png"))
        tile = Image.new("RGB", (im.width, im.height))
        half = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
        for a in (0, 1):
            for b in (0, 1):
                tile.paste(half, (a * half.width, b * half.height))
        tile.save(os.path.join(OUT, f"{name}_tile2x2.png"))
        previews += [im, tile]
    w = 600
    sheet = Image.new("RGB", (w * 2, w * len(designs)), "white")
    for i, im in enumerate(previews):
        sheet.paste(im.resize((w, w), Image.LANCZOS), ((i % 2) * w, (i // 2) * w))
    sheet.save(os.path.join(OUT, "contact.png"))
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)))


if __name__ == "__main__":
    main()

"""Adobe Stock 2nd batch: 10 low-competition traditional motifs x 3 colorways = 30 seamless SVG vectors.
Code-drawn, no generative AI. Reuses primitives/writers from build_batch.py; tile size = whole pattern periods."""
import math, os, json, csv
from PIL import Image
from build_batch import P, C, L, wrap, svg, png, SQ3
import make_metadata as MM

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "batch2")


def tatewaku(pal):
    """Rising steam lines: pairs of sinuous vertical ribbons."""
    bg, a, b = pal; n = 8; w = 4000 / n; m = 3; lam = 4000 / m; A = w * 0.18; prims = []; steps = 48
    for c in range(n):
        x0 = c * w + w / 2
        for half, col in ((0, a), (1, b)):
            phase = 0 if (c + half) % 2 == 0 else math.pi
            left = [(x0 - w * 0.26 + A * math.cos(2 * math.pi * y / lam + phase), y) for y in [k * 4000 / (m * steps) for k in range(m * steps + 1)]]
            right = [(x0 + w * 0.26 - A * math.cos(2 * math.pi * y / lam + phase), y) for y in [k * 4000 / (m * steps) for k in range(m * steps + 1)]]
            if half == 0:
                prims.append(P(left + right[::-1], col))
            else:
                inner_l = [(x + w * 0.11, y) for x, y in left]; inner_r = [(x - w * 0.11, y) for x, y in right]
                prims.append(P(inner_l + inner_r[::-1], col))
    return 4000, 4000, bg, prims


def hishi(pal):
    """Nested diamond lattice."""
    bg, outer, mid, inner = pal; n = 6; a = 4000 / n; b = a * 1.4; m = 5; H = m * b; prims = []
    for j in range(-1, 2 * m + 2):
        cy = j * b / 2
        for i in range(-1, n + 2):
            cx = i * a + (a / 2 if j % 2 else 0)
            for f, col in ((0.96, outer), (0.66, mid), (0.36, inner)):
                prims.append(P([(cx, cy - b / 2 * f), (cx + a / 2 * f, cy), (cx, cy + b / 2 * f), (cx - a / 2 * f, cy)], col))
    return 4000, H, bg, prims


def kanoko(pal):
    """Fawn-spot tie-dye: diagonal grid of soft diamonds with a dot."""
    bg, spot, dot = pal; n = 8; s = 4000 / n; prims = []
    for i in range(-1, n + 1):
        for j in range(-1, n + 1):
            for (cx, cy) in ((i * s, j * s), (i * s + s / 2, j * s + s / 2)):
                r = s * 0.32
                prims.append(P([(cx, cy - r), (cx + r * .92, cy - r * .08), (cx + r * .08, cy + r * .92), (cx - r * .92, cy + r * .08)], spot))
                prims.append(C(cx, cy, s * 0.06, dot))
    return 4000, 4000, bg, prims


def ichimatsu(pal):
    """Checkerboard with a small ring in alternate squares."""
    bg, sq, ring = pal; n = 8; s = 4000 / n; prims = []
    for i in range(n):
        for j in range(n):
            x, y = i * s, j * s
            if (i + j) % 2 == 0:
                prims.append(P([(x, y), (x + s, y), (x + s, y + s), (x, y + s)], sq))
            else:
                prims.append(C(x + s / 2, y + s / 2, s * 0.22, None, ring, s * 0.05))
    return 4000, 4000, bg, prims


def bargello(pal):
    """Flame-stitch zigzag bands."""
    bg, cols = pal[0], pal[1:]; per = 4000 / 5; amp = 210; bh = 4000 / (len(cols) * 3); prims = []; steps = 4
    def zig(x):
        t = (x % per) / per
        return amp * (1 - 4 * abs(t - 0.5)) if True else 0
    xs = [k * per / (8 * steps) for k in range(int(4000 / per) * 8 * steps + 1)]
    xs = sorted(set([round(x, 3) for x in xs] + [4000.0]))
    nb = int(4000 / bh)
    for k in range(-2, nb + 2):
        top = [(x, k * bh + zig(x)) for x in xs]; bot = [(x, (k + 1) * bh + zig(x)) for x in xs]
        prims.append(P(top + bot[::-1], cols[k % len(cols)]))
    return 4000, 4000, bg, prims


def kagome(pal):
    """Basket-weave (trihexagonal) line lattice, horizontal family in accent color."""
    bg, line, accent = pal; n = 6; a = 4000 / n; h = a * SQ3 / 2; m = 4; H = m * a * SQ3; prims = []; lw = a * 0.06
    t = 1 / SQ3; ext = 300
    for k in range(-3 * n, 3 * n):
        x0 = k * a
        prims.append(L(x0 - (H + ext) * t, H + ext, x0 + ext * t, -ext, line, lw))
        prims.append(L(x0 - ext * t, -ext, x0 + (H + ext) * t, H + ext, line, lw))
    for k in range(-2, int(round(H / h)) + 3):
        y = k * h + h / 2
        prims.append(L(-200, y, 4200, y, accent, lw))
    return 4000, H, bg, prims


def ajasal(pal):
    """Korean ttisal door lattice: dense vertical slats crossed by grouped horizontal bands."""
    bg, bar, fill = pal; n = 20; s = 4000 / n; prims = []; t = s * 0.22; band = 4000 / 5
    def rect(x0, y0, x1, y1, col): prims.append(P([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], col))
    for j in range(5):
        y = j * band
        rect(0, y + band * 0.18, 4000, y + band * 0.82, fill)
    for i in range(n):
        x = i * s + s / 2
        rect(x - t / 2, 0, x + t / 2, 4000, bar)
    for j in range(5):
        y = j * band
        for k in (-1, 0, 1):
            yy = y + k * band * 0.045
            rect(0, yy - t / 2, 4000, yy + t / 2, bar)
    return 4000, 4000, bg, wrap(prims, 4000, 4000)


def samekomon(pal):
    """Shark-skin: overlapping fans of tiny dots."""
    bg, dot = pal; n = 6; w = 4000 / n; R = w * 0.6; m = 18; h = 4000 / m; prims = []
    for row in range(-3, m + 4):
        y = row * h; off = w / 2 if row % 2 else 0
        for i in range(-1, n + 2):
            cx = i * w + off
            prims.append(C(cx, y, R, bg))
            for k, rr in enumerate([R * .92, R * .72, R * .52, R * .32]):
                cnt = int(math.pi * rr / (w * 0.07))
                for q in range(cnt + 1):
                    ang = math.pi + math.pi * q / cnt
                    prims.append(C(cx + rr * math.cos(ang), y + rr * math.sin(ang), w * 0.018, dot))
    return 4000, 4000, bg, prims


def hexflower(pal):
    """Kikko-hanabishi: flower diamonds inside a hexagon grid."""
    bg, line, petal = pal; k = 4; r = 4000 / (3 * k); m = 7; W, H = 4000, m * r * SQ3; prims = []
    def hexa(cx, cy, rr): return [(cx + rr * math.cos(math.radians(60 * i)), cy + rr * math.sin(math.radians(60 * i))) for i in range(6)]
    for col in range(-1, 2 * k + 2):
        for row in range(-1, m + 2):
            cx = col * 1.5 * r; cy = row * r * SQ3 + (r * SQ3 / 2 if col % 2 else 0)
            prims.append(P(hexa(cx, cy, r * 0.97), None, line, r * 0.06))
            for ang in (0, 90, 180, 270):
                a = math.radians(ang); d = r * 0.3
                px, py = cx + d * math.cos(a), cy + d * math.sin(a)
                prims.append(P([(px + r * .22 * math.cos(a), py + r * .22 * math.sin(a)), (px + r * .12 * math.cos(a + 1.57), py + r * .12 * math.sin(a + 1.57)),
                                (px - r * .22 * math.cos(a), py - r * .22 * math.sin(a)), (px - r * .12 * math.cos(a + 1.57), py - r * .12 * math.sin(a + 1.57))], petal))
    return W, H, bg, prims


def nanako(pal):
    """Fish-roe: staggered small rings."""
    bg, ring, fillc = pal; n = 10; s = 4000 / n; prims = []
    for j in range(n * 2 + 2):
        y = j * s / 2
        for i in range(-1, n + 1):
            x = i * s + (s / 2 if j % 2 else 0)
            prims.append(C(x, y, s * 0.36, fillc, ring, s * 0.07))
    return 4000, 4000, bg, prims


PAL = {
    "tatewaku": [("#f4efe6", "#2e4a62", "#d9a441"), ("#1d2b3a", "#c9a96e", "#7fa7b8"), ("#f7ecec", "#b04a5a", "#e7b8b0")],
    "hishi": [("#1f2a44", "#d9b65c", "#1f2a44", "#e8e2d0"), ("#f3eee4", "#7a1e1e", "#f3eee4", "#c4553b"), ("#e4ece7", "#2f5d4e", "#e4ece7", "#8fb39e")],
    "kanoko": [("#7a1e2c", "#f1d9d2", "#7a1e2c"), ("#1f3b5c", "#e3ecf4", "#1f3b5c"), ("#4b3b6b", "#e8def2", "#4b3b6b")],
    "ichimatsu": [("#f2ede3", "#2f3e5c", "#2f3e5c"), ("#e9d9b8", "#6b3e26", "#6b3e26"), ("#dfeee9", "#2f6b5e", "#2f6b5e")],
    "bargello": [("#ffffff", "#264653", "#2a9d8f", "#e9c46a", "#f4a261", "#e76f51"), ("#ffffff", "#3d2c5e", "#6b4e9b", "#b58fd1", "#e3c8f0", "#f7ecfb"),
                 ("#ffffff", "#1b4332", "#40916c", "#95d5b2", "#d8f3dc", "#f1faee")],
    "kagome": [("#1c2b24", "#cbb682", "#e5d7ae"), ("#f5efe3", "#7a1e1e", "#d9a441"), ("#e9f1f2", "#16425b", "#81c3d7")],
    "ajasal": [("#f3e9d7", "#5a3a22", "#e6d2b0"), ("#1f2a33", "#c9b38a", "#2b3a45"), ("#eef2ee", "#3c5a4a", "#d9e4da")],
    "samekomon": [("#1f2a44", "#d8d2c2"), ("#6b1f2a", "#f0ddd5"), ("#2f4a3a", "#e6e9d8")],
    "hexflower": [("#f4efe6", "#2e4a62", "#c4553b"), ("#20304a", "#d9b65c", "#e8e2d0"), ("#fbf1f2", "#8a4a5a", "#e2a2ad")],
    "nanako": [("#f2ede3", "#2f3e5c", "#f2ede3"), ("#1c2b24", "#cbb682", "#1c2b24"), ("#fdf3e7", "#c9773b", "#f6d8b8")],
}
NAMES = {
    "tatewaku": ("navy mustard", "midnight gold", "rose"), "hishi": ("navy gold", "red cream", "green"),
    "kanoko": ("burgundy blush", "indigo", "purple lavender"), "ichimatsu": ("navy cream", "brown sand", "green mint"),
    "bargello": ("teal coral", "purple lavender", "green"), "kagome": ("dark green khaki", "red cream", "blue"),
    "ajasal": ("brown cream", "charcoal tan", "sage"), "samekomon": ("navy", "burgundy", "dark green"),
    "hexflower": ("navy red", "navy gold", "pink"), "nanako": ("navy cream", "dark green khaki", "orange peach"),
}
MOTIF2 = {
    "tatewaku": ("Seamless tatewaku rising steam pattern", "Japanese traditional wavy vertical line vector background",
                 ["tatewaku", "rising steam", "wavy lines", "vertical", "japanese", "traditional", "kimono", "asian", "oriental", "ribbon", "elegant", "curved", "flowing", "stripes", "classic"]),
    "hishi": ("Seamless hishi diamond pattern", "Japanese traditional nested lozenge geometric vector background",
              ["hishi", "diamond", "lozenge", "rhombus", "argyle", "japanese", "traditional", "geometric", "kimono", "asian", "oriental", "nested", "lattice", "harlequin", "classic"]),
    "kanoko": ("Seamless kanoko fawn spot pattern", "Japanese traditional shibori tie dye dots vector background",
               ["kanoko", "fawn spots", "shibori", "tie dye", "dots", "japanese", "traditional", "kimono", "asian", "oriental", "textile", "dotted", "diamond", "handcraft", "indigo"]),
    "ichimatsu": ("Seamless ichimatsu checkerboard pattern", "Japanese traditional check with ring motif vector background",
                  ["ichimatsu", "checkerboard", "checkered", "check", "squares", "japanese", "traditional", "geometric", "kimono", "asian", "oriental", "ring", "grid", "simple", "classic"]),
    "bargello": ("Seamless bargello flame stitch pattern", "Retro zigzag needlepoint stripe vector background",
                 ["bargello", "flame stitch", "zigzag", "needlepoint", "chevron", "retro", "vintage", "stripes", "embroidery", "florentine", "wave", "colorful", "gradient", "1970s", "boho"]),
    "kagome": ("Seamless kagome basket weave pattern", "Japanese traditional trihexagonal lattice vector background",
               ["kagome", "basket weave", "trihexagonal", "lattice", "hexagram", "japanese", "traditional", "geometric", "kimono", "asian", "oriental", "lines", "bamboo", "woven", "star"]),
    "ajasal": ("Seamless Korean window lattice pattern", "Traditional hanok door ajasal geometric vector background",
               ["korean", "lattice", "window", "hanok", "ajasal", "traditional", "geometric", "asian", "oriental", "door", "wooden", "grid", "screen", "architecture", "frame"]),
    "samekomon": ("Seamless same komon shark skin pattern", "Japanese traditional tiny dot fan vector background",
                  ["same komon", "shark skin", "komon", "dots", "fan", "japanese", "traditional", "kimono", "asian", "oriental", "dotted", "scallop", "subtle", "elegant", "fine"]),
    "hexflower": ("Seamless kikko hanabishi hexagon flower pattern", "Japanese traditional tortoise shell floral vector background",
                  ["kikko", "hanabishi", "hexagon", "flower", "floral", "tortoise shell", "japanese", "traditional", "geometric", "kimono", "asian", "oriental", "honeycomb", "petal", "classic"]),
    "nanako": ("Seamless nanako fish roe pattern", "Japanese traditional overlapping ring dots vector background",
               ["nanako", "fish roe", "rings", "circles", "dots", "japanese", "traditional", "geometric", "kimono", "asian", "oriental", "polka", "texture", "minimal", "classic"]),
}
MM.MOTIF.update(MOTIF2)
MM.COLORWORDS.update({"midnight": ["midnight blue"], "rose": ["rose", "pink"], "burgundy": ["burgundy", "dark red"], "indigo": ["indigo"],
                      "lavender": ["lavender"], "brown": ["brown"], "sand": ["sand"], "coral": ["coral"], "sage": ["sage green"],
                      "tan": ["tan"], "pink": ["pink"]})


def main():
    os.makedirs(OUT, exist_ok=True); manifest = []
    for v in range(3):
        for motif in PAL:
            W, H, bg, prims = globals()[motif](PAL[motif][v])
            name = f"c{v + 1}_{motif}_{v + 1}"
            svg(W, H, bg, prims, os.path.join(OUT, name + ".svg"))
            im = png(W, H, bg, prims, px=800)
            half = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
            t = Image.new("RGB", (half.width * 2, half.height * 2))
            for a in (0, 1):
                for b in (0, 1): t.paste(half, (a * half.width, b * half.height))
            t.save(os.path.join(OUT, name + "_tile2x2.png"))
            m = {"file": name + ".svg", "motif": motif, "variant": NAMES[motif][v], "w": round(W, 3), "h": round(H, 3),
                 "mp": round(W * H / 1e6, 1), "kb": os.path.getsize(os.path.join(OUT, name + ".svg")) // 1024, "shapes": len(prims)}
            m["title"], m["keywords"] = MM.meta(m)
            manifest.append(m)
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    with open(os.path.join(OUT, "adobe_batch_2nd.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["Filename", "Title", "Keywords", "Category", "Releases"])
        for m in manifest: w.writerow([m["file"], m["title"], ", ".join(m["keywords"]), 8, ""])
    for v in range(3):
        ims = [Image.open(os.path.join(OUT, f"c{v + 1}_{mo}_{v + 1}_tile2x2.png")).resize((300, 300)) for mo in PAL]
        sheet = Image.new("RGB", (1500, 600), "white")
        for i, im in enumerate(ims): sheet.paste(im, ((i % 5) * 300, (i // 5) * 300))
        sheet.save(os.path.join(OUT, f"contact_v{v + 1}.png"))
    for m in manifest: print(m["file"], m["mp"], "MP", m["kb"], "KB", len(m["keywords"]), "kw")


if __name__ == "__main__":
    main()

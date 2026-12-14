"""EPS check without Ghostscript: a tiny stack interpreter for the PostScript subset our EPS uses.
Renders the EPS to PNG and diffs it against the SVG-side preview. Unknown operators fail loudly."""
import math, os, sys
from PIL import Image, ImageDraw, ImageChops, ImageStat

OPS = {"gsave", "grestore", "newpath", "moveto", "lineto", "closepath", "clip", "setrgbcolor",
       "rectfill", "setlinewidth", "arc", "fill", "stroke", "showpage"}


def render(path, px=1200, ss=2):
    lines = open(path, encoding="ascii").read().splitlines()
    assert lines[0].startswith("%!PS-Adobe-3.0 EPSF-3.0"), "bad header"
    bb = next(l for l in lines if l.startswith("%%BoundingBox:")).split()[1:]
    S = float(bb[2]); k = px * ss / S
    im = Image.new("RGB", (px * ss, px * ss), (255, 0, 255)); d = ImageDraw.Draw(im)
    stack, cur, sub, color, lw, depth = [], [], [], (0, 0, 0), 1.0, 0
    tx = lambda x, y: (x * k, (S - y) * k)
    for ln in lines:
        if ln.startswith("%"):
            continue
        for tok in ln.split():
            try:
                stack.append(float(tok)); continue
            except ValueError:
                pass
            if tok not in OPS:
                raise SystemExit(f"unknown operator {tok!r}")
            if tok == "gsave": depth += 1
            elif tok == "grestore": depth -= 1
            elif tok == "newpath": cur, sub = [], []
            elif tok == "moveto":
                y, x = stack.pop(), stack.pop(); sub = [tx(x, y)]; cur.append(sub)
            elif tok == "lineto":
                y, x = stack.pop(), stack.pop(); sub.append(tx(x, y))
            elif tok == "arc":
                a2, a1, r, y, x = [stack.pop() for _ in range(5)]
                sub = [tx(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))
                       for a in [a1 + (a2 - a1) * i / 180 for i in range(181)]]
                cur.append(sub)
            elif tok == "setrgbcolor":
                b, g, r = stack.pop(), stack.pop(), stack.pop(); color = (round(r * 255), round(g * 255), round(b * 255))
            elif tok == "setlinewidth": lw = stack.pop()
            elif tok == "rectfill":
                h, w, y, x = [stack.pop() for _ in range(4)]
                (x0, y0), (x1, y1) = tx(x, y), tx(x + w, y + h)
                d.rectangle([min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)], fill=color)
            elif tok == "fill":
                for s in cur:
                    if len(s) > 2: d.polygon(s, fill=color)
            elif tok == "stroke":
                for s in cur: d.line(s + [s[0]], fill=color, width=max(1, int(lw * k)))
            # closepath / clip / showpage: no-op (clip is the artboard itself)
    assert not stack, f"{len(stack)} values left on stack"
    assert depth == 0, "unbalanced gsave/grestore"
    return im.resize((px, px), Image.LANCZOS)


if __name__ == "__main__":
    folder = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "patterns")
    for f in sorted(os.listdir(folder)):
        if not f.endswith(".eps"):
            continue
        name = f[:-4]
        im = render(os.path.join(folder, f))
        im.save(os.path.join(folder, f"{name}_eps_render.png"))
        ref = Image.open(os.path.join(folder, f"{name}_preview.png")).convert("RGB")
        diff = ImageChops.difference(im, ref).convert("L")
        mean = ImageStat.Stat(diff).mean[0]
        big = sum(1 for v in diff.getdata() if v > 64) / (im.width * im.height)
        magenta = sum(1 for p in im.getdata() if p == (255, 0, 255))
        print(f"{name}: mean diff {mean:.2f}/255, pixels >64: {big:.3%}, unpainted: {magenta}")

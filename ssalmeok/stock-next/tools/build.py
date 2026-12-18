import os, sys, subprocess, math, csv, json
sys.path.insert(0, os.path.dirname(__file__))
from svg2eps import conv
from PIL import Image, ImageDraw
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "research"))
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SCR = "D:/Temp/claude/s/851830768696/scratchpad"
from items import ITEMS
os.makedirs(SCR + "/png", exist_ok=True)
# 1) SVG -> PNG 4000 via resvg (same engine as research/sweep29/render.mjs)
js = SCR + "/r.mjs"
open(js, "w", encoding="utf8").write('''import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire("%s/line-stickers/package.json"); const { Resvg } = require("@resvg/resvg-js");
const [src, dst] = [process.argv[2], process.argv[3]];
fs.writeFileSync(dst, new Resvg(fs.readFileSync(src, "utf8"), { fitTo: { mode: "width", value: 4000 } }).render().asPng());''' % os.path.abspath(os.path.join(OUT, "..")).replace("\\", "/"))
def eps_render(path, px=800, ss=2):
    L = open(path, encoding="ascii").read().splitlines()
    bb = next(l for l in L if l.startswith("%%BoundingBox:")).split()[3]; S = float(bb); k = px*ss/S
    im = Image.new("RGB", (px*ss, px*ss), (255, 0, 255)); d = ImageDraw.Draw(im)
    for ln in L[5:]:
        t = ln.split()
        if "fill" not in t and "stroke" not in t: continue
        col = tuple(int(float(x)*255+.5) for x in t[0:3]); polys = []; cur = None; st = []
        i = 4 if t[3] == "setrgbcolor" else None
        t = t[4:]
        if t[1] == "setlinewidth": lw = float(t[0]); t = t[6:]
        else: lw = 0
        pos = 0; stack = []
        for tok in t:
            try: stack.append(float(tok)); continue
            except ValueError: pass
            if tok == "newpath": polys = []; cur = None
            elif tok == "moveto": y, x = stack[-1], stack[-2]; stack = []; cur = [(x*k, (S-y)*k)]; polys.append(cur)
            elif tok == "lineto": y, x = stack[-1], stack[-2]; stack = []; cur.append((x*k, (S-y)*k))
            elif tok == "curveto":
                v = stack[-6:]; stack = []; p0 = (cur[-1][0], cur[-1][1])
                c1 = (v[0]*k, (S-v[1])*k); c2 = (v[2]*k, (S-v[3])*k); p3 = (v[4]*k, (S-v[5])*k)
                for s in range(1, 17):
                    u = s/16; a = (1-u)**3; b = 3*u*(1-u)**2; c = 3*u*u*(1-u); e = u**3
                    cur.append((a*p0[0]+b*c1[0]+c*c2[0]+e*p3[0], a*p0[1]+b*c1[1]+c*c2[1]+e*p3[1]))
            elif tok == "closepath": stack = []
            elif tok == "fill":
                for p in polys:
                    if len(p) > 2: d.polygon(p, fill=col)
            elif tok == "stroke":
                for p in polys: d.line(p, fill=col, width=max(1, int(lw*k)))
    return im.resize((px, px), Image.LANCZOS)
def diff(a, b):
    from PIL import ImageChops, ImageStat
    return sum(ImageStat.Stat(ImageChops.difference(a.convert("RGB"), b.convert("RGB"))).mean)/3
rows = []
for it in ITEMS:
    src = os.path.join(R, it["src"]); png = f"{SCR}/png/{it['id']}.png"
    subprocess.run(["node", js, src, png], check=True)
    im = Image.open(png).convert("RGB")
    if "mc" in it["use"]:
        im.save(f"{OUT}/miricanvas/{it['id']}.jpg", quality=92, dpi=(300, 300), subsampling=0)
    if "vz" in it["use"]:
        eps = f"{OUT}/vecteezy/{it['id']}.eps"
        W, H, n = conv(src, eps)
        prev = im.resize((800, 800), Image.LANCZOS); er = eps_render(eps)
        dv = diff(prev, er)
        im.save(f"{OUT}/vecteezy/{it['id']}_preview.jpg", quality=90, dpi=(300, 300))
        print(it["id"], "eps", os.path.getsize(eps)//1024, "KB", "shapes", n, "diff", round(dv, 2))
    rows.append(im.resize((300, 300), Image.LANCZOS))
cs = Image.new("RGB", (300*6, 300*math.ceil(len(rows)/6)), "white")
for i, r in enumerate(rows): cs.paste(r, (300*(i % 6), 300*(i//6)))
cs.save(f"{OUT}/contact.jpg", quality=85)

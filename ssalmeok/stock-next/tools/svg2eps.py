"""SVG(fill/stroke, path/rect/circle/polygon/line, transforms) -> EPS with true bezier paths (no raster)."""
import sys, math
from svgelements import SVG, Path, Shape, Move, Line, CubicBezier, QuadraticBezier, Arc, Close, Color

def conv(svg_path, eps_path):
    svg = SVG.parse(svg_path, reify=True)
    W, H = float(svg.width), float(svg.height)
    out = ["%!PS-Adobe-3.0 EPSF-3.0", f"%%BoundingBox: 0 0 {int(math.ceil(W))} {int(math.ceil(H))}",
           "%%Title: pattern", "%%EndComments", "gsave", "newpath"]
    out.append(f"0 0 moveto {W:.1f} 0 lineto {W:.1f} {H:.1f} lineto 0 {H:.1f} lineto closepath clip newpath")
    f = lambda x, y: f"{x:.2f} {H - y:.2f}"
    def col(c):
        return f"{c.red/255:.4f} {c.green/255:.4f} {c.blue/255:.4f} setrgbcolor"
    n = 0
    for el in svg.elements():
        if not isinstance(el, Shape): continue
        p = Path(el); p.reify()
        if len(p) == 0: continue
        fill = el.fill if el.fill is not None and el.fill.value is not None else None
        stroke = el.stroke if el.stroke is not None and el.stroke.value is not None else None
        if fill is None and stroke is None: continue
        seg = ["newpath"]
        for s in p:
            if isinstance(s, Move): seg.append(f"{f(s.end.x, s.end.y)} moveto")
            elif isinstance(s, Close): seg.append("closepath")
            elif isinstance(s, Line): seg.append(f"{f(s.end.x, s.end.y)} lineto")
            elif isinstance(s, CubicBezier):
                seg.append(f"{f(s.control1.x, s.control1.y)} {f(s.control2.x, s.control2.y)} {f(s.end.x, s.end.y)} curveto")
            elif isinstance(s, QuadraticBezier):
                a, c, b = s.start, s.control, s.end
                c1 = (a.x + 2/3*(c.x-a.x), a.y + 2/3*(c.y-a.y)); c2 = (b.x + 2/3*(c.x-b.x), b.y + 2/3*(c.y-b.y))
                seg.append(f"{f(*c1)} {f(*c2)} {f(b.x, b.y)} curveto")
            elif isinstance(s, Arc):
                for cb in s.as_cubic_curves():
                    seg.append(f"{f(cb.control1.x, cb.control1.y)} {f(cb.control2.x, cb.control2.y)} {f(cb.end.x, cb.end.y)} curveto")
        body = " ".join(seg)
        if fill is not None:
            out.append(f"{col(fill)} {body} fill"); n += 1
        if stroke is not None:
            sw = float(el.stroke_width or 1.0)
            out.append(f"{col(stroke)} {sw:.2f} setlinewidth 1 setlinecap 1 setlinejoin {body} stroke"); n += 1
    out += ["grestore", "showpage", "%%EOF"]
    open(eps_path, "w", encoding="ascii").write("\n".join(out) + "\n")
    return W, H, n

if __name__ == "__main__":
    print(conv(sys.argv[1], sys.argv[2]))

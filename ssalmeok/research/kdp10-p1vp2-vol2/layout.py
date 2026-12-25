"""Page renderers for 'Player 1 vs Player 2' (8.5 x 11 in, no bleed, black & white interior)."""
import math
import os

from reportlab.lib.colors import Color, HexColor, black, white
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(HERE, "fonts")
pdfmetrics.registerFont(TTFont("Andika", os.path.join(F, "Andika-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Andika-B", os.path.join(F, "Andika-Bold.ttf")))
pdfmetrics.registerFont(TTFont("Oswald", os.path.join(F, "Oswald-SemiBold.ttf")))
pdfmetrics.registerFont(TTFont("Slab", os.path.join(F, "AlfaSlabOne-Regular.ttf")))

W, H = 8.5 * inch, 11 * inch
MI = 0.75 * inch          # inside (gutter) margin
MO = 0.6 * inch           # outside margin
MT = 0.6 * inch
MB = 0.6 * inch
INK = black
G1 = Color(0.25, 0.25, 0.25)
G2 = Color(0.55, 0.55, 0.55)
G3 = Color(0.76, 0.76, 0.76)
G4 = Color(0.90, 0.90, 0.90)

LEVEL_NAMES = {1: "Rematch", 2: "Plot Twist", 3: "Half-Time", 4: "Slow Burn", 5: "Grand Finale"}
GAME_TITLES = {
    "dots": "Dots & Boxes Arena", "ultimate": "Ultimate Tic-Tac-Toe", "maze": "Maze Race",
    "fleet": "Pixel Fleet", "siege": "Pixel Siege", "gravity": "Gravity Four", "hex": "Hex Bridge",
    "loot": "Loot Draft", "sos": "S.O.S. Showdown", "racer": "Grid Racer", "raid": "Boss Raid",
    "speedrun": "Speedrun",
}
ORIGINAL = {"siege", "loot", "raid", "speedrun"}
COOP = {"raid"}


class Page:
    """Tracks the content box for the current page (mirror margins: odd = right-hand page)."""

    def __init__(self, c, num):
        self.c = c
        self.num = num
        right = num % 2 == 1
        self.x0 = MI if right else MO
        self.x1 = W - (MO if right else MI)
        self.w = self.x1 - self.x0
        self.top = H - MT
        self.bottom = MB


def fit_size(t, f, maxw, start):
    s = start
    while pdfmetrics.stringWidth(t, f, s) > maxw and s > 8:
        s -= 0.5
    return s


def sw(t, f, s):
    return pdfmetrics.stringWidth(t, f, s)


def wrap(text, font, size, width):
    lines, cur = [], ""
    for w_ in text.split():
        t = (cur + " " + w_).strip()
        if sw(t, font, size) > width and cur:
            lines.append(cur)
            cur = w_
        else:
            cur = t
    if cur:
        lines.append(cur)
    return lines


def para(c, x, y, text, size=11, font="Andika", width=None, lead=1.35, color=INK):
    c.setFont(font, size)
    c.setFillColor(color)
    for ln in wrap(text, font, size, width):
        c.drawString(x, y, ln)
        y -= size * lead
    return y


def folio(p):
    c = p.c
    c.setFont("Andika", 9)
    c.setFillColor(G1)
    c.drawCentredString((p.x0 + p.x1) / 2, MB * 0.55, str(p.num))


def game_header(p, level, idx, game, title=None):
    """Top band: level chip, game title, badges. Returns y below the band."""
    c = p.c
    y = p.top
    c.setFillColor(INK)
    c.roundRect(p.x0, y - 0.42 * inch, 1.05 * inch, 0.42 * inch, 6, stroke=0, fill=1)
    c.setFillColor(white)
    c.setFont("Oswald", 13)
    c.drawCentredString(p.x0 + 0.525 * inch, y - 0.29 * inch, f"LEVEL {level}")
    c.setFillColor(INK)
    t = title or GAME_TITLES[game]
    c.setFont("Slab", fit_size(t, "Slab", p.w - 3.2 * inch, 22))
    c.drawString(p.x0 + 1.2 * inch, y - 0.33 * inch, t)
    c.setFont("Andika", 10)
    c.setFillColor(G1)
    c.drawRightString(p.x1, y - 0.16 * inch, f"Game {idx} of 60")
    tags = []
    if game in COOP:
        tags.append("CO-OP")
    else:
        tags.append("VERSUS")
    if game in ORIGINAL:
        tags.append("ORIGINAL")
    x = p.x1
    for t in reversed(tags):
        tw = sw(t, "Oswald", 9) + 12
        x -= tw
        c.setStrokeColor(INK)
        c.setLineWidth(0.8)
        c.roundRect(x, y - 0.4 * inch, tw, 0.18 * inch, 4, stroke=1, fill=0)
        c.setFont("Oswald", 9)
        c.setFillColor(INK)
        c.drawCentredString(x + tw / 2, y - 0.36 * inch, t)
        x -= 5
    c.setLineWidth(1.4)
    c.line(p.x0, y - 0.52 * inch, p.x1, y - 0.52 * inch)
    return y - 0.62 * inch


def rules_box(p, y, lines, size=10.5):
    """Rules box with numbered short lines. Returns y below the box."""
    c = p.c
    wrapped = []
    for k, t in enumerate(lines):
        ls = wrap(t, "Andika", size, p.w - 0.55 * inch)
        wrapped.append((k + 1, ls))
    h = sum(len(ls) for _, ls in wrapped) * size * 1.3 + 0.18 * inch
    c.setFillColor(G4)
    c.setStrokeColor(G2)
    c.setLineWidth(0.6)
    c.roundRect(p.x0, y - h, p.w, h, 6, stroke=1, fill=1)
    yy = y - size - 0.06 * inch
    for k, ls in wrapped:
        c.setFillColor(INK)
        c.setFont("Andika-B", size)
        c.drawString(p.x0 + 0.1 * inch, yy, f"{k}.")
        c.setFont("Andika", size)
        for ln in ls:
            c.drawString(p.x0 + 0.32 * inch, yy, ln)
            yy -= size * 1.3
    return y - h - 0.14 * inch


POINT_GAMES = {"dots", "sos", "siege", "loot", "speedrun", "quiz", "doodle"}


def score_strip(p, note=None, coop=False, points=True):
    """Bottom strip: names + score for both players, or team result for co-op. Returns its top y."""
    c = p.c
    y = p.bottom + 0.32 * inch
    c.setLineWidth(0.8)
    c.setStrokeColor(INK)
    c.setFillColor(INK)
    if coop:
        c.setFont("Andika-B", 11)
        c.drawString(p.x0, y, "Team:  ________________  &  ________________")
        c.drawRightString(p.x1, y, "Boss defeated?   YES   /   NO")
    elif points:
        c.setFont("Andika-B", 11)
        c.drawString(p.x0, y, "P1 ______________  points ____")
        c.drawRightString(p.x1, y, "P2 ______________  points ____")
        c.setFont("Andika", 10)
        c.drawCentredString((p.x0 + p.x1) / 2, y, "WINNER: P1 / P2 / DRAW")
    else:
        c.setFont("Andika-B", 11)
        c.drawString(p.x0, y, "P1 ______________")
        c.drawRightString(p.x1, y, "P2 ______________")
        c.setFont("Andika-B", 11)
        c.drawCentredString((p.x0 + p.x1) / 2, y, "WINNER:   P1   /   P2   /   DRAW")
    if note:
        c.setFont("Andika", 9.5)
        c.setFillColor(G1)
        c.drawCentredString((p.x0 + p.x1) / 2, y + 0.2 * inch, note)
    return y + 0.38 * inch


# ------------------------------------------------------------------ boards
def draw_dots(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    size = min(p.w, y_top - y_bot)
    s = size / (n - 1)
    ox = p.x0 + (p.w - size) / 2
    oy = y_top - (y_top - y_bot - size) / 2
    for gx, gy in d["gold"]:
        c.setFillColor(G3)
        c.rect(ox + gx * s + 2, oy - (gy + 1) * s + 2, s - 4, s - 4, stroke=0, fill=1)
        c.setFillColor(G1)
        c.setFont("Andika-B", min(14, s * 0.32))
        c.drawCentredString(ox + (gx + 0.5) * s, oy - (gy + 0.5) * s - 4, "x3")
    c.setStrokeColor(INK)
    c.setLineWidth(4)
    for o, x, y in d.get("lines", []):
        if o == "h":
            c.line(ox + x * s, oy - y * s, ox + (x + 1) * s, oy - y * s)
        else:
            c.line(ox + x * s, oy - y * s, ox + x * s, oy - (y + 1) * s)
    c.setFillColor(INK)
    for i in range(n):
        for j in range(n):
            c.circle(ox + j * s, oy - i * s, 3, stroke=0, fill=1)


def draw_ultimate(p, y_top, y_bot, d):
    c = p.c
    big = min(p.w, y_top - y_bot)
    ox = p.x0 + (p.w - big) / 2
    oy = y_top - (y_top - y_bot - big) / 2
    s = big / 3
    for b in d["gold"]:
        bi, bj = divmod(b, 3)
        c.setFillColor(G4)
        c.rect(ox + bj * s + 3, oy - (bi + 1) * s + 3, s - 6, s - 6, stroke=0, fill=1)
        c.setFillColor(G1)
        c.setFont("Oswald", 10)
        c.drawString(ox + bj * s + 8, oy - bi * s - 16, "GOLD x2")
    c.setStrokeColor(INK)
    c.setLineWidth(4)
    for k in (1, 2):
        c.line(ox + k * s, oy, ox + k * s, oy - big)
        c.line(ox, oy - k * s, ox + big, oy - k * s)
    c.setLineWidth(1.1)
    for bi in range(3):
        for bj in range(3):
            x0, y0 = ox + bj * s + s * 0.12, oy - bi * s - s * 0.12
            ss = s * 0.76
            for k in (1, 2):
                c.line(x0 + k * ss / 3, y0, x0 + k * ss / 3, y0 - ss)
                c.line(x0, y0 - k * ss / 3, x0 + ss, y0 - k * ss / 3)
    c.setFillColor(INK)
    for b, q in d.get("blocks", []):
        bi, bj = divmod(b, 3)
        qi, qj = divmod(q, 3)
        t = s * 0.76 / 3
        x0, y0 = ox + bj * s + s * 0.12 + qj * t, oy - bi * s - s * 0.12 - qi * t
        c.rect(x0 + 3, y0 - t + 3, t - 6, t - 6, stroke=0, fill=1)


def maze_walls(c, ox, oy, s, w, h, open_, lw=1.5, color=INK):
    c.setStrokeColor(color)
    c.setLineWidth(lw)
    c.rect(ox, oy - h * s, w * s, h * s)
    for x in range(w):
        for y in range(h):
            if x + 1 < w and frozenset(((x, y), (x + 1, y))) not in open_:
                c.line(ox + (x + 1) * s, oy - y * s, ox + (x + 1) * s, oy - (y + 1) * s)
            if y + 1 < h and frozenset(((x, y), (x, y + 1))) not in open_:
                c.line(ox + x * s, oy - (y + 1) * s, ox + (x + 1) * s, oy - (y + 1) * s)


def crown(c, x, y, r):
    p = c.beginPath()
    p.moveTo(x - r, y - r * 0.6)
    p.lineTo(x - r, y + r * 0.4)
    p.lineTo(x - r * 0.5, y)
    p.lineTo(x, y + r * 0.7)
    p.lineTo(x + r * 0.5, y)
    p.lineTo(x + r, y + r * 0.4)
    p.lineTo(x + r, y - r * 0.6)
    p.close()
    c.setFillColor(INK)
    c.drawPath(p, stroke=0, fill=1)


def draw_maze(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    s = min(p.w, y_top - y_bot - 0.3 * inch) / n
    ox = p.x0 + (p.w - n * s) / 2
    oy = y_top - 0.2 * inch
    maze_walls(c, ox, oy, s, n, n, d["open"])
    cx, cy = d["crown"]
    crown(c, ox + (cx + 0.5) * s, oy - (cy + 0.5) * s, s * 0.32)
    c.setFont("Oswald", max(8, s * 0.42))
    c.setFillColor(INK)
    c.drawCentredString(ox + 0.5 * s, oy - 0.65 * s, "P1")
    c.drawCentredString(ox + (n - 0.5) * s, oy - (n - 0.35) * s, "P2")
    c.setFont("Andika", 9.5)
    c.setFillColor(G1)
    c.drawString(ox, oy + 4, "P1 starts here (top-left)")
    c.drawRightString(ox + n * s, oy - n * s - 12, "P2 starts here (bottom-right)")


def wall_label(c, p, yc, t):
    cx, w = (p.x0 + p.x1) / 2, sw(t, "Andika", 9) + 12
    c.setFillColor(white)
    c.rect(cx - w / 2, yc - 5, w, 10, stroke=0, fill=1)
    c.setFillColor(G1)
    c.setFont("Andika", 9)
    c.drawCentredString(cx, yc - 3, t)


def draw_fleet(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    isles = set(map(tuple, d.get("isles", [])))
    gap = 0.2 * inch
    half = (y_top - y_bot - gap) / 2
    for k, lab in enumerate(["PLAYER 1", "PLAYER 2"]):
        if k == 0:                       # P1 sits opposite: print the top half upside down
            c.saveState()
            c.translate(p.x0 + p.x1, y_top + y_top - half)
            c.rotate(180)
        yt = y_top - k * (half + gap)
        cell = min((half - 0.55 * inch) / (n + 1), (p.w / 2 - 0.35 * inch) / (n + 1))
        for g, gl in enumerate(["MY FLEET (hide your ships here)", "MY SHOTS (mark hits X, misses o)"]):
            gx = p.x0 + g * (p.w / 2) + (p.w / 2 - (n + 1) * cell) / 2
            gy = yt - 0.32 * inch
            c.setFont("Andika-B", 9.5)
            c.setFillColor(INK)
            c.drawString(gx, gy + 4, f"{lab} - {gl}")
            c.setLineWidth(0.7)
            c.setStrokeColor(INK)
            for i in range(n + 1):
                for j in range(n + 1):
                    xx, yy = gx + j * cell, gy - (i + 1) * cell
                    if i == 0 and j == 0:
                        continue
                    if i == 0 or j == 0:
                        c.setFont("Andika-B", max(8, cell * 0.5))
                        c.drawCentredString(xx + cell / 2, yy + cell * 0.28,
                                            "ABCDEFGHIJKL"[j - 1] if i == 0 else str(i))
                    else:
                        c.rect(xx, yy, cell, cell, stroke=1, fill=int((j - 1, i - 1) in isles))
        if k == 0:
            c.restoreState()
            yc = y_top - half - gap / 2
            c.setDash(6, 4)
            c.setStrokeColor(G1)
            c.line(p.x0, yc, p.x1, yc)
            c.setDash()
            wall_label(c, p, yc, "stand your wall here")


def draw_siege(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    s = min(p.w, y_top - y_bot - 0.25 * inch) / n
    ox = p.x0 + (p.w - n * s) / 2
    oy = y_top - 0.15 * inch
    walls, gems = set(map(tuple, d["walls"])), set(map(tuple, d["gems"]))
    c1, c2 = set(map(tuple, d["c1"])), set(map(tuple, d["c2"]))
    c.setLineWidth(0.8)
    for x in range(n):
        for y in range(n):
            xx, yy = ox + x * s, oy - (y + 1) * s
            if (x, y) in walls:
                c.setFillColor(INK)
                c.rect(xx, yy, s, s, stroke=1, fill=1)
                continue
            c.setFillColor(white)
            c.setStrokeColor(INK)
            c.rect(xx, yy, s, s, stroke=1, fill=0)
            if (x, y) in gems:
                c.setFillColor(G2)
                pth = c.beginPath()
                cx, cy, r = xx + s / 2, yy + s / 2, s * 0.28
                pth.moveTo(cx, cy + r)
                pth.lineTo(cx + r, cy)
                pth.lineTo(cx, cy - r)
                pth.lineTo(cx - r, cy)
                pth.close()
                c.drawPath(pth, stroke=0, fill=1)
    for cs, lab in ((c1, "P1"), (c2, "P2")):
        xs = [x for x, y in cs]
        ys = [y for x, y in cs]
        x0, y0 = ox + min(xs) * s, oy - (max(ys) + 1) * s
        c.setFillColor(G3)
        c.rect(x0, y0, 2 * s, 2 * s, stroke=0, fill=1)
        c.setLineWidth(2.5)
        c.setStrokeColor(INK)
        c.rect(x0, y0, 2 * s, 2 * s, stroke=1, fill=0)
        c.setFillColor(INK)
        c.setFont("Oswald", s * 0.55)
        c.drawCentredString(x0 + s, y0 + s * 0.8, lab)
        c.setFont("Andika", s * 0.28)
        c.drawCentredString(x0 + s, y0 + s * 0.35, "castle")


def draw_gravity(p, y_top, y_bot, d):
    c = p.c
    cols, rows = d["cols"], d["rows"]
    s = min(p.w / cols, (y_top - y_bot - 0.5 * inch) / rows)
    ox = p.x0 + (p.w - cols * s) / 2
    oy = y_top - 0.35 * inch
    c.setFont("Oswald", 13)
    c.setFillColor(INK)
    for j in range(cols):
        c.drawCentredString(ox + (j + 0.5) * s, oy + 6, str(j + 1))
        c.setLineWidth(0.6)
        pth = c.beginPath()
        ax = ox + (j + 0.5) * s
        pth.moveTo(ax - 5, oy + 1)
        pth.lineTo(ax + 5, oy + 1)
        pth.lineTo(ax, oy - 5)
        pth.close()
        c.drawPath(pth, stroke=0, fill=1)
    c.setLineWidth(2)
    c.setStrokeColor(INK)
    c.rect(ox, oy - rows * s, cols * s, rows * s)
    c.setLineWidth(0.8)
    for i in range(rows):
        for j in range(cols):
            full = i >= rows - d.get("fill", {}).get(j, 0)
            c.setFillColor(INK)
            c.circle(ox + (j + 0.5) * s, oy - (i + 0.5) * s, s * 0.38, stroke=1, fill=int(full))
    c.setLineWidth(3)
    c.line(ox - 8, oy - rows * s - 4, ox + cols * s + 8, oy - rows * s - 4)


def draw_hex(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    stars = set(map(tuple, d.get("stars", [])))
    avail_w, avail_h = p.w - 0.4 * inch, y_top - y_bot - 0.5 * inch
    r = min(avail_w / (math.sqrt(3) * (n + (n - 1) / 2)), avail_h / (1.5 * n + 0.5))
    hw = math.sqrt(3) * r
    tot_w = hw * (n + (n - 1) / 2)
    ox = p.x0 + (p.w - tot_w) / 2
    oy = y_top - 0.3 * inch - r
    c.setLineWidth(0.8)
    for i in range(n):
        for j in range(n):
            cx = ox + j * hw + i * hw / 2 + hw / 2
            cy = oy - i * 1.5 * r
            pth = c.beginPath()
            for k in range(6):
                a = math.radians(60 * k + 30)
                px, py = cx + r * math.cos(a), cy + r * math.sin(a)
                (pth.moveTo if k == 0 else pth.lineTo)(px, py)
            pth.close()
            edge_tb = i in (0, n - 1)
            edge_lr = j in (0, n - 1)
            c.setFillColor(G3 if edge_tb and not edge_lr else (G4 if edge_lr and not edge_tb else white))
            c.setStrokeColor(INK)
            c.drawPath(pth, stroke=1, fill=1)
            if (i, j) in stars:
                st = c.beginPath()
                for k in range(10):
                    a, rr = math.radians(90 + 36 * k), r * (0.62 if k % 2 == 0 else 0.26)
                    (st.moveTo if k == 0 else st.lineTo)(cx + rr * math.cos(a), cy + rr * math.sin(a))
                st.close()
                c.setFillColor(INK)
                c.drawPath(st, stroke=0, fill=1)
    c.setFillColor(INK)
    c.setFont("Andika-B", 10)
    c.drawString(ox, oy + r + 6, "P1 side (top row, darker)")
    lx = ox + (n - 1) * hw / 2
    c.drawString(lx + 0.3 * inch, oy - (n - 1) * 1.5 * r - r - 14, "P1 side (bottom row, darker)")
    c.saveState()
    c.translate(ox - 4, oy - (n - 1) * 0.75 * r)
    c.rotate(-60)
    c.drawCentredString(0, 6, "P2 side (left)")
    c.restoreState()
    c.saveState()
    c.translate(ox + (n - 1) * hw + (n - 1) * hw / 2 + hw + 8, oy - (n - 1) * 0.75 * r)
    c.rotate(-60)
    c.drawCentredString(0, -14, "P2 side (right)")
    c.restoreState()


ICON = {"Sword": "S", "Shield": "D", "Potion": "P"}


def loot_icon(c, x, y, t, r):
    c.setStrokeColor(INK)
    c.setLineWidth(1.4)
    if t == "Sword":
        c.line(x - r, y - r, x + r, y + r)
        c.line(x - r * 0.9, y + r * 0.1, x - r * 0.1, y - r * 0.9)
        c.circle(x - r, y - r, r * 0.18, stroke=1, fill=1)
    elif t == "Shield":
        pth = c.beginPath()
        pth.moveTo(x - r, y + r)
        pth.lineTo(x + r, y + r)
        pth.lineTo(x + r, y)
        pth.curveTo(x + r, y - r * 0.6, x, y - r, x, y - r * 1.1)
        pth.curveTo(x, y - r, x - r, y - r * 0.6, x - r, y)
        pth.close()
        c.drawPath(pth, stroke=1, fill=0)
    else:
        c.circle(x, y - r * 0.3, r * 0.75, stroke=1, fill=0)
        c.rect(x - r * 0.25, y + r * 0.35, r * 0.5, r * 0.6, stroke=1, fill=0)


def draw_loot(p, y_top, y_bot, d):
    c = p.c
    row = d["row"]
    n = len(row)
    per = 7
    rows_ = (n + per - 1) // per
    cw = (p.w - 0.2 * inch) / per
    ch = 1.2 * inch
    oy = y_top - 0.15 * inch
    for k, (v, t) in enumerate(row):
        r_, q = divmod(k, per)
        x = p.x0 + 0.1 * inch + q * cw
        y = oy - (r_ + 1) * (ch + 0.12 * inch)
        c.setStrokeColor(INK)
        c.setLineWidth(1.2)
        c.roundRect(x + 4, y, cw - 8, ch, 6, stroke=1, fill=0)
        c.setFont("Oswald", 26)
        c.setFillColor(INK)
        c.drawCentredString(x + cw / 2, y + ch - 0.42 * inch, str(v))
        loot_icon(c, x + cw / 2, y + 0.4 * inch, t, 0.14 * inch)
        c.setFont("Andika-B", 9)
        c.drawCentredString(x + cw / 2, y + 0.08 * inch, t.upper())
        c.setFont("Andika", 8.5)
        c.setFillColor(G1)
        c.drawString(x + 8, y + ch - 12, f"#{k + 1}")
    yb = oy - rows_ * (ch + 0.12 * inch) - 0.25 * inch
    c.setFillColor(INK)
    c.setFont("Andika-B", 11)
    c.drawString(p.x0, yb, "Row order: cards #1 to #" + str(n) + " form ONE row. Only the two END cards can be taken.")
    yb -= 0.35 * inch
    bw = (p.w - 0.3 * inch) / 2
    for k, lab in enumerate(["PLAYER 1 LOOT BAG", "PLAYER 2 LOOT BAG"]):
        x = p.x0 + k * (bw + 0.3 * inch)
        bh = yb - y_bot - 0.1 * inch
        c.setLineWidth(1)
        c.rect(x, y_bot + 0.1 * inch, bw, bh)
        c.setFont("Andika-B", 10.5)
        c.drawString(x + 8, yb - 16, lab)
        c.setFont("Andika", 10)
        lines = ["Sword values: _______________________", "Shield values: _______________________",
                 "Potion values: _______________________",
                 "Sum of values: ______", "Full sets: ____  x 5 = ______ bonus", "TOTAL: ______"]
        yy = yb - 36
        for ln in lines:
            c.drawString(x + 8, yy, ln)
            yy -= 0.36 * inch


def draw_sos(p, y_top, y_bot, d):
    c = p.c
    n = d["n"]
    s = min(p.w, y_top - y_bot - 0.2 * inch) / n
    ox = p.x0 + (p.w - n * s) / 2
    oy = y_top - 0.1 * inch
    stars = set(map(tuple, d["stars"]))
    c.setLineWidth(1)
    c.setStrokeColor(INK)
    for x in range(n):
        for y in range(n):
            if (x, y) in stars:
                c.setFillColor(G4)
                c.rect(ox + x * s, oy - (y + 1) * s, s, s, stroke=0, fill=1)
                c.setFillColor(G1)
                c.setFont("Andika-B", s * 0.22)
                c.drawString(ox + x * s + 3, oy - y * s - s * 0.25, "x2")
            c.rect(ox + x * s, oy - (y + 1) * s, s, s, stroke=1, fill=0)
            if (x, y) in d.get("letters", {}):
                c.setFillColor(INK)
                c.setFont("Slab", s * 0.55)
                c.drawCentredString(ox + (x + 0.5) * s, oy - (y + 0.7) * s, d["letters"][(x, y)])


def draw_racer(p, y_top, y_bot, d):
    c = p.c
    from shapely.geometry import Point
    area = d["area"]
    gw, gh = 30, 21
    s = min(p.w / gw, (y_top - y_bot - 0.2 * inch) / gh)
    ox = p.x0 + (p.w - gw * s) / 2
    oy = y_top - 0.1 * inch

    def P(x, y):
        return ox + x * s, oy - y * s
    # track fill
    for geom in [area]:
        ext = list(geom.exterior.coords)
        pth = c.beginPath()
        for k, (x, y) in enumerate(ext):
            (pth.moveTo if k == 0 else pth.lineTo)(*P(x, y))
        pth.close()
        for hole in geom.interiors:
            hc = list(hole.coords)
            for k, (x, y) in enumerate(hc):
                (pth.moveTo if k == 0 else pth.lineTo)(*P(x, y))
            pth.close()
        c.setFillColor(G4)
        c.setStrokeColor(INK)
        c.setLineWidth(2.4)
        c.drawPath(pth, stroke=1, fill=1, fillMode=0)
    # lattice dots (all, light) and in-track dots darker
    for x in range(gw + 1):
        for y in range(gh + 1):
            if area.contains(Point(x, y)):
                c.setFillColor(INK)
                c.circle(*P(x, y), 1.4, stroke=0, fill=1)
    # start / finish line
    fx = d["finish_x"]
    ys = [y for x, y in d["line"]]
    y0, y1 = min(ys) - 0.5, max(ys) + 0.5
    c.setLineWidth(3)
    c.setDash(4, 3)
    c.setStrokeColor(INK)
    c.line(*P(fx, y0), *P(fx, y1))
    c.setDash()
    def tag(txt, x, y, centred):
        w = c.stringWidth(txt, "Andika-B", 9)
        lx = x - w / 2 if centred else x
        c.setFillColor(white)
        c.setStrokeColor(INK)
        c.setLineWidth(0.8)
        c.roundRect(lx - 3, y - 3, w + 6, 13, 3, stroke=1, fill=1)
        c.setFillColor(INK)
        c.setFont("Andika-B", 9)
        c.drawString(lx, y, txt)
    tag("START / FINISH", P(fx, y0)[0], P(fx, y0)[1] + 4, True)
    arrow = "race this way  >>" if d["first_leg_dir"] > 0 else "<<  race this way"
    tag(arrow, P(fx + 1.2, y1)[0], P(fx + 1.2, y1)[1] - 12, False)
    for k, (x, y) in enumerate(d["starts"]):
        c.setFillColor(white)
        c.circle(*P(x, y), s * 0.46, stroke=1, fill=1)
        c.setFillColor(INK)
        c.setFont("Andika-B", 10)
        c.drawCentredString(P(x, y)[0], P(x, y)[1] - 3.5, "AB"[k])


def draw_raid(p, y_top, y_bot, d):
    c = p.c
    grid = d["grid"]
    R, C = len(grid), len(grid[0])
    crits, blocked = set(map(tuple, d["crits"])), set(map(tuple, d["blocked"]))
    hp_h = 1.35 * inch
    s = min((p.w - 0.4 * inch) / (C + 1), (y_top - y_bot - hp_h - 0.3 * inch) / (R + 1))
    ox = p.x0 + (p.w - (C + 1) * s) / 2
    oy = y_top - 0.05 * inch
    c.setFont("Oswald", s * 0.38)
    c.setFillColor(INK)
    for j in range(C):
        c.drawCentredString(ox + (j + 1.5) * s, oy - s * 0.65, "ABCDEFGH"[j])
    for i in range(R):
        c.drawCentredString(ox + s * 0.5, oy - (i + 1.65) * s, str(i + 1))
    c.setLineWidth(1)
    for i in range(R):
        for j in range(C):
            x, y = ox + (j + 1) * s, oy - (i + 2) * s
            if (j, i) in blocked:
                c.setFillColor(INK)
                c.rect(x, y, s, s, stroke=1, fill=1)
                c.setStrokeColor(white)
                c.line(x + 6, y + 6, x + s - 6, y + s - 6)
                c.line(x + 6, y + s - 6, x + s - 6, y + 6)
                c.setStrokeColor(INK)
                continue
            c.setFillColor(G3 if (j, i) in crits else white)
            c.rect(x, y, s, s, stroke=1, fill=1)
            c.setFillColor(INK)
            c.setFont("Oswald", s * 0.45)
            c.drawCentredString(x + s / 2, y + s * 0.3, str(grid[i][j]))
            if (j, i) in crits:
                c.setFont("Andika-B", max(8, s * 0.2))
                c.drawString(x + 3, y + s - s * 0.22, "CRIT")
    # HP track and strike log
    yb = oy - (R + 2) * s - 0.25 * inch
    c.setFont("Andika-B", 11)
    c.setFillColor(INK)
    c.drawString(p.x0, yb, f"BOSS HP: {d['hp']}     Strikes allowed: {d['turns']} (take turns: P1, P2, P1, ...)")
    yb -= 0.22 * inch
    cols = d["turns"]
    bw = p.w / cols
    for k in range(cols):
        x = p.x0 + k * bw
        c.setLineWidth(0.8)
        c.rect(x + 2, yb - 0.5 * inch, bw - 4, 0.5 * inch)
        c.setFont("Andika", 8)
        c.drawString(x + 4, yb - 11, f"S{k + 1} {'P1' if k % 2 == 0 else 'P2'}")
        c.drawString(x + 6, yb - 0.5 * inch + 5, "dmg:")


def draw_speedrun(p, y_top, y_bot, d):
    c = p.c
    w, h = d["w"], d["h"]
    half = (y_top - y_bot) / 2
    for k, lab in enumerate(["PLAYER 1", "PLAYER 2"]):
        if k == 0:                       # P1 sits opposite: print the top copy upside down
            c.saveState()
            c.translate(p.x0 + p.x1, y_top + y_top - half)
            c.rotate(180)
        yt = y_top - k * half
        s = min((p.w - 1.6 * inch) / w, (half - 0.45 * inch) / h)
        ox = p.x0 + 0.1 * inch
        oy = yt - 0.3 * inch
        c.setFont("Andika-B", 10)
        c.setFillColor(INK)
        c.drawString(ox, oy + 5, f"{lab}'S COPY")
        maze_walls(c, ox, oy, s, w, h, d["open"], lw=1.4)
        for (x, y) in d["coins"]:
            c.setFillColor(G2)
            c.circle(ox + (x + 0.5) * s, oy - (y + 0.5) * s, s * 0.22, stroke=0, fill=1)
        c.setFillColor(INK)
        c.setFont("Oswald", max(8, s * 0.3))
        c.drawCentredString(ox + 0.5 * s, oy - 0.62 * s, "GO")
        c.drawCentredString(ox + (w - 0.5) * s, oy - (h - 0.38) * s, "EXIT")
        bx = ox + w * s + 0.2 * inch
        c.setFont("Andika-B", 10)
        c.drawString(bx, oy - 0.1 * inch, "Step limit:")
        c.setFont("Oswald", 22)
        c.drawString(bx, oy - 0.45 * inch, str(d["limit"]))
        c.setFont("Andika", 9.5)
        for j, t in enumerate(["Steps used: ____", "Coins: ____", "Finished: 1st / 2nd"]):
            c.drawString(bx, oy - 0.8 * inch - j * 0.27 * inch, t)
        if k == 0:
            c.restoreState()
            yc = y_top - half
            c.setDash(6, 4)
            c.setStrokeColor(G1)
            c.line(p.x0, yc, p.x1, yc)
            c.setDash()


DRAW = {"dots": draw_dots, "ultimate": draw_ultimate, "maze": draw_maze, "fleet": draw_fleet,
        "siege": draw_siege, "gravity": draw_gravity, "hex": draw_hex, "loot": draw_loot,
        "sos": draw_sos, "racer": draw_racer, "raid": draw_raid, "speedrun": draw_speedrun}

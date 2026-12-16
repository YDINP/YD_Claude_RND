"""Adobe Stock 3차 후보 10점: 주제·구도가 모두 다르고 색 조합은 하나씩(12/16 «SIMILAR CONTENT» 거절 반영).
코드로 계산한 도형만 쓴다. 제출 때 «Created using generative AI tools» 체크(12/15 사용자 결정)."""
import csv, json, math, os, random, subprocess
import cv2
import numpy as np
from shapes import *

D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, "adobe3"); S = 4000


def emit(items):
    return "".join(f'<g transform="{i[1]}">{emit(i[2])}</g>' if i[0] == "g" else f'<path d="{i[0]}" fill="{i[1]}"/>' for i in items)


def put(o, it, x, y, s=1, rot=0, m=520):
    """이음새 없이: 가장자리에 걸치면 반대편에도 놓는다(m = 반경)."""
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            if -m < x + dx < S + m and -m < y + dy < S + m: o += tf(it, x + dx, y + dy, s, rot)


def scatter(rnd, k, dist):
    pts = []; t = 0
    while len(pts) < k and t < 60000:
        t += 1; p = (rnd.uniform(0, S), rnd.uniform(0, S))
        if all(math.hypot(min(abs(p[0] - q[0]), S - abs(p[0] - q[0])), min(abs(p[1] - q[1]), S - abs(p[1] - q[1]))) > dist for q in pts): pts.append(p)
    return pts


def clouds():
    o = []
    for r in range(8):
        for c in range(4): put(o, cloud(1.35, ["#f4ead2", "#c8a45c"] if (r + c) % 2 else ["#7fa6a0", "#f4ead2"]), c * 1000 + (500 if r % 2 else 0) + 180, r * 500 + 260)
    return "#1f3d4d", o


def lotus_tile():
    o = []; a = ["#c8473d", "#f3b6a5", "#e8943f", "#f8dc9a", "#2f7a5f", "#f8efd9"]; b = ["#2f7a5f", "#9fd0b4", "#2b5c8f", "#b7d6ea", "#c8473d", "#f8efd9"]
    for i in range(4):
        for j in range(4):
            put(o, lotus(455, a), i * 1000 + 500, j * 1000 + 500); put(o, lotus(230, b), i * 1000, j * 1000)
    return "#16483f", o


def hanok_window():
    o = []; W, C0, C1 = "#6b4226", "#f6ecd6", "#b5442f"; t = 22; st = S / 6
    for i in range(6):
        for j in range(6):
            x, y = i * st, j * st
            o += [(rect(x - t, y, 2 * t, st), W), (rect(x, y - t, st, 2 * t), W), (poly([(x, y + t * 1.2), (x + t * 1.2, y), (x + st, y + st - t * 1.2), (x + st - t * 1.2, y + st)]), W), (poly([(x + st - t * 1.2, y), (x + st, y + t * 1.2), (x + t * 1.2, y + st), (x, y + st - t * 1.2)]), W)]
    o += [(rect(S - t, 0, t, S), W), (rect(0, S - t, S, t), W)]
    f = [(petal(170, 66, PI * k / 3, 12), C1) for k in range(6)] + [(petal(110, 30, PI * k / 3, 24), "#e9a27c") for k in range(6)] + [(circ(0, 0, 42), "#e0b04a")]
    g = [(petal(105, 36, PI * k / 2 + PI / 4, 8), "#3f7a63") for k in range(4)] + [(circ(0, 0, 24), "#e0b04a")]
    for i in range(6):
        for j in range(6): put(o, f, i * st, j * st); put(o, g, (i + .5) * st, (j + .5) * st)
    return C0, o


def ume_scatter():
    rnd = random.Random(8); o = []; pts = scatter(rnd, 46, 470)
    for i, (x, y) in enumerate(pts): put(o, ume(100, ["#f7d9dc", "#e8909c", "#b03a4a"] if i % 3 else ["#c94a5c", "#f7d9dc", "#f2c14e"]), x, y, rnd.uniform(1.5, 2.25), rnd.uniform(0, 72))
    for x, y in scatter(random.Random(5), 90, 300):
        if all(math.hypot(x - a, y - b) > 290 for a, b in pts): put(o, [(petal(70, 26, 0, -35), "#e8909c")], x, y, 1, rnd.uniform(0, 360))
    return "#5a2433", o


def plover_waves():
    o = []
    for r in range(4):
        for c in range(4): put(o, chidori(1.55, ["#ffffff", "#8fc1d4", "#f0a04b", "#173a5e"]), c * 1000 + (500 if r % 2 else 0) + 250, r * 1000 + 300, 1, -8 if (r + c) % 2 else 10)
        y = r * 1000 + 800
        for dy, off in ((0, 0), (100, 125)):
            for c in range(-1, 17): 
                for k, col in enumerate(("#173a5e", "#dff0f5", "#4f8fb0", "#dff0f5")):
                    R = 142 * (1 - k / 4); x = c * 250 + off; o.append((f"M{n(x-R)} {n(y+dy)} A{n(R)} {n(R)} 0 0 1 {n(x+R)} {n(y+dy)}Z", col))
    return "#a9d3e0", o


def fan_scatter():
    rnd = random.Random(21); o = []; sets = [["#c0392b", "#f3e3c3"], ["#1f4e79", "#e7c873"], ["#3d7a5a", "#f3e3c3"], ["#e7c873", "#c0392b"]]
    for i, (x, y) in enumerate(scatter(rnd, 17, 800)): put(o, tf(fan(470, (sets[i % 4], "#4a2c1d"), 10, 130), 0, 250), x, y, 1, rnd.uniform(0, 360), 760)
    return "#b4cbb9", o


def patchwork():
    rnd = random.Random(4); o = []; P = ["#27496d", "#c84b31", "#ecdbba", "#3e7c6b", "#e0a030", "#8c3b4a", "#f4efe2"]; k = 8; c = S / k; kinds = [(i * 3 + j * 5 + rnd.randint(0, 1)) % 7 for i in range(k) for j in range(k)]
    for i in range(k):
        for j in range(k):
            x, y = i * c, j * c; a = P[(i * 2 + j * 3) % 7]; b = P[(i * 2 + j * 3 + 2 + (i + j) % 3) % 7]; d = P[(i * 2 + j * 3 + 5) % 7]; b = b if b != a else P[6]; o.append((rect(x, y, c, c), a)); q = kinds[i * k + j]
            if q == 0:
                for m, col in ((1, b), (.75, a), (.5, b), (.25, d)): o.append((f"M{n(x)} {n(y)} H{n(x+c*m)} A{n(c*m)} {n(c*m)} 0 0 1 {n(x)} {n(y+c*m)}Z", col))
            elif q == 1: o += [(poly([(x + c * u / 4, y + c * (v + 1) / 4), (x + c * (u + .5) / 4, y + c * v / 4), (x + c * (u + 1) / 4, y + c * (v + 1) / 4)]), b) for u in range(4) for v in range(4)]
            elif q == 2: o += [(rect(x, y + c * (u + .5) / 5, c, c / 10), b) for u in range(5)]
            elif q == 3: o += [(poly([(x + c / 2, y + c / 2 - c * m), (x + c / 2 + c * m, y + c / 2), (x + c / 2, y + c / 2 + c * m), (x + c / 2 - c * m, y + c / 2)]), col) for m, col in ((.5, b), (.34, a), (.18, d))]
            elif q == 4: o += tf(ume(c * .4, [b, d if d != b else P[4], a]), x + c / 2, y + c / 2)
            elif q == 5: o += [(circ(x + c * (u + .5) / 4, y + c * (v + .5) / 4, c * .07), b) for u in range(4) for v in range(4)]
            else: o += [(rect(x + c * u / 4, y + c * v / 4, c / 4, c / 4), b) for u in range(4) for v in range(4) if (u + v) % 2]
    return "#f4efe2", o


def asanoha_fade():
    def mix(a, b, t): return "#" + "".join(f"{round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t):02x}" for i in (1, 3, 5))
    o = []; a = S / 8; h = a * math.sqrt(3) / 2; lw = 11
    def seg(p, q, col):
        L = math.hypot(q[0] - p[0], q[1] - p[1]); u, v = -(q[1] - p[1]) / L * lw, (q[0] - p[0]) / L * lw
        return (poly([(p[0] + u, p[1] + v), (q[0] + u, q[1] + v), (q[0] - u, q[1] - v), (p[0] - u, p[1] - v)]), col)
    for r in range(-1, 11):
        t = min(1, max(0, (r - .5) / 8)); col = mix("#f2c879", "#16324a", t ** .8)
        for c in range(-1, 9):
            x, y = c * a + (a / 2 if r % 2 else 0), r * h
            for T in ([(x, y), (x + a, y), (x + a / 2, y + h)], [(x + a, y), (x + a / 2, y + h), (x + a * 1.5, y + h)]):
                g = (sum(p[0] for p in T) / 3, sum(p[1] for p in T) / 3)
                for i in range(3): o += [seg(T[i], T[(i + 1) % 3], col), seg(T[i], g, col)]
    return "#16324a", o


def wave_banner():
    o = [(circ(3050, 1180, 560), "#d9573f")]
    o += tf(cloud(2.3, ["#ffffff", "#e6cf9c"]), 900, 900) + tf(cloud(1.7, ["#ffffff", "#e6cf9c"]), 2500, 1560)
    for r in range(9):
        for c in range(-1, 12):
            x = c * 400 + (200 if r % 2 else 0); y = 2900 + r * 150 - 420 * math.sin((x / S) * PI * 1.15 + .35) * (1 - r / 9)
            for k, col in enumerate(("#1d3f63", "#f8f1e0", "#3f7ba6", "#f8f1e0", "#1d3f63")): o.append((circ(x, y, 235 * (1 - k / 5)), col))
    return "#f6ead0", o


def sun_moon_peaks():
    o = [(circ(800, 820, 300), "#c9412f"), (circ(3200, 820, 300), "#f7f1df")]
    for x, y, s in ((2000, 560, 1.5), (430, 1500, 1.4), (3480, 1480, 1.4)): o += tf(cloud(s, ["#f7f1df", "#d7a94b"]), x, y)
    B = 3250
    for cx, w, top, cs in ((2000, 900, 1120, "#1f5a6b #2f8076 #5fa777 #b9cf8a"), (1050, 760, 1600, "#27496d #2f8076 #5fa777 #b9cf8a"), (2950, 760, 1600, "#27496d #2f8076 #5fa777 #b9cf8a"), (330, 520, 2050, "#1f5a6b #2f8076 #5fa777"), (3670, 520, 2050, "#1f5a6b #2f8076 #5fa777")):
        cs = cs.split()
        for k, c in enumerate(cs):
            f = 1 - k / len(cs); hw, t = w * f, B - (B - top) * f
            o.append((f"M{n(cx-hw)} {B} C{n(cx-hw*.55)} {n(t+(B-t)*.35)} {n(cx-hw*.42)} {n(t)} {n(cx)} {n(t)} C{n(cx+hw*.42)} {n(t)} {n(cx+hw*.55)} {n(t+(B-t)*.35)} {n(cx+hw)} {B}Z", c))
    for r in range(6): o += waves(-200 + (250 if r % 2 else 0), 3260 + r * 160, 500, 285, 10, ["#1d3f63", "#f7f1df", "#3f7ba6"], 3)
    return "#8fb9c4", o


KW = ["vector", "background", "illustration", "design", "decorative", "ornament", "asian", "traditional", "graphic", "print", "textile", "wallpaper"]
SEAM = ["seamless", "pattern", "repeat", "fabric", "wrapping paper"]
ITEMS = [
    ("d1_korean_cloud", clouds, 1, "Korean cloud seamless pattern with swirling auspicious clouds in teal, cream and gold", ["korean cloud", "cloud pattern", "korean", "auspicious", "swirl", "sky", "teal", "gold", "hanbok", "oriental", "chuseok", "seollal"]),
    ("d2_dancheong_lotus", lotus_tile, 1, "Dancheong lotus flower seamless pattern, Korean temple ornament in green, red and blue", ["dancheong", "lotus", "korean temple", "palace", "korean", "flower", "buddhist", "petal", "mandala", "green", "red", "floral"]),
    ("d3_hanok_flower_window", hanok_window, 1, "Hanok flower lattice window seamless pattern, Korean wooden door with paper background", ["hanok", "lattice", "window", "korean", "wooden door", "flower lattice", "architecture", "brown", "interior", "wood", "paper door", "geometric"]),
    ("d4_plum_blossom_night", ume_scatter, 1, "Scattered plum blossoms and petals seamless pattern on dark burgundy, early spring flowers", ["plum blossom", "ume", "blossom", "spring", "flower", "petals", "burgundy", "pink", "floral", "scattered", "japanese", "lunar new year"]),
    ("d5_plover_waves", plover_waves, 1, "Chidori plover birds flying over ocean waves seamless pattern, Japanese summer motif", ["chidori", "plover", "bird", "waves", "ocean", "japanese", "summer", "sea", "blue", "flying birds", "yukata", "seaside"]),
    ("d6_folding_fans", fan_scatter, 1, "Tossed folding fans seamless pattern in red, navy, green and gold on sage", ["folding fan", "sensu", "fan", "japanese", "tossed", "festive", "celebration", "red", "navy", "gold", "paper fan", "new year"]),
    ("d7_asian_patchwork", patchwork, 1, "Asian patchwork quilt seamless pattern mixing waves, triangles, stripes, checks and blossoms", ["patchwork", "quilt", "boro", "mixed patterns", "squares", "triangles", "stripes", "checkered", "cheater quilt", "sewing", "retro", "colorful"]),
    ("d8_asanoha_fade", asanoha_fade, 0, "Asanoha line art fading from gold to navy blue, elegant geometric background with copy space", ["asanoha", "gradient", "fade", "gold lines", "navy", "copy space", "hemp leaf", "line art", "luxury", "japanese", "card background", "geometric"]),
    ("d9_wave_banner", wave_banner, 0, "Red sun over rolling seigaiha waves with clouds, Japanese style card background with copy space", ["sunrise", "seigaiha", "waves", "clouds", "greeting card", "new year card", "copy space", "japanese", "landscape", "ocean", "poster", "red sun"]),
    ("d10_sun_moon_peaks", sun_moon_peaks, 0, "Sun, moon and five mountain peaks landscape inspired by Korean royal folding screen style", ["sun and moon", "five peaks", "mountains", "korean", "landscape", "folding screen", "joseon", "palace", "waves", "folk art", "minhwa", "scenery"]),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
    rows = []
    for k, fn, seam, title, kw in ITEMS:
        bg, it = fn()
        open(os.path.join(OUT, k + ".svg"), "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}"><rect width="{S}" height="{S}" fill="{bg}"/>{emit(it)}</svg>')
        ks = list(dict.fromkeys(kw + (SEAM if seam else []) + KW)); assert len(title) <= 200 and 20 <= len(ks) <= 49; rows.append([k + ".svg", title, ", ".join(ks), 8, ""])
    with open(os.path.join(D, "adobe_batch3.csv"), "w", newline="", encoding="utf-8") as f: w = csv.writer(f); w.writerow(["Filename", "Title", "Keywords", "Category", "Releases"]); w.writerows(rows)
    subprocess.run(["node", os.path.join(D, "render.mjs"), OUT, "1000"], check=True)
    sheet = np.full((2 * 520, 5 * 520, 3), 225, np.uint8); tile = np.full((1030, 7 * 520, 3), 225, np.uint8); t = 0
    for i, (k, fn, seam, *_) in enumerate(ITEMS):
        im = cv2.imdecode(np.fromfile(os.path.join(OUT, k + ".png"), np.uint8), 1); kb = os.path.getsize(os.path.join(OUT, k + ".svg")) // 1024
        sheet[(i // 5) * 520 + 10:(i // 5) * 520 + 510, (i % 5) * 520 + 10:(i % 5) * 520 + 510] = cv2.resize(im, (500, 500), interpolation=cv2.INTER_AREA)
        e = "-"
        if seam:  # 이음새: 마주 보는 가장자리 차이를 안쪽 이웃 줄 차이와 비교
            f = im.astype(int); e = [round(float(np.abs(a - b).mean() / max(.5, np.abs(c - d).mean())), 2) for a, b, c, d in ((f[:, 0], f[:, -1], f[:, 0], f[:, 1]), (f[0], f[-1], f[0], f[1]))]
            tile[5:505, t * 520 + 10:t * 520 + 510] = cv2.resize(np.tile(im, (2, 2, 1)), (500, 500), interpolation=cv2.INTER_AREA); m = np.roll(im, (500, 500), (0, 1)); tile[520:1020, t * 520 + 10:t * 520 + 510] = m[250:750, 250:750]; t += 1
        print(k, f"{kb}KB", "seam", e)
    cv2.imencode(".jpg", sheet, [1, 88])[1].tofile(os.path.join(D, "adobe3_contact.jpg")); cv2.imencode(".jpg", tile, [1, 88])[1].tofile(os.path.join(D, "adobe3_tile.jpg"))


if __name__ == "__main__": main()

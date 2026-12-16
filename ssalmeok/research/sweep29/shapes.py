"""전통 문양 도형 모음(좌표 계산만, 생성 모델 없음). 항목 = (path d, fill). 컬러링시트·Adobe 3차가 같이 쓴다."""
import math

PI = math.pi


def n(v): return f"{v:.1f}"
def pol(r, a, cx=0, cy=0): return cx + r * math.cos(a), cy + r * math.sin(a)
def poly(pts): return "M" + " L".join(f"{n(x)} {n(y)}" for x, y in pts) + "Z"
def circ(x, y, r): return f"M{n(x - r)} {n(y)} a{n(r)} {n(r)} 0 1 0 {n(2 * r)} 0 a{n(r)} {n(r)} 0 1 0 {n(-2 * r)} 0Z"
def rect(x, y, w, h): return poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)])


def tf(items, x=0, y=0, s=1, rot=0):
    return [("g", f"translate({n(x)} {n(y)}) rotate({n(rot)}) scale({s:.4f})", items)]


def petal(L, w, a, r0=0, tip=0.22):
    """끝이 뾰족한 연꽃잎. a = 방향각, r0 = 시작 반지름."""
    ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
    def q(t, k): return f"{n(ux * t + vx * k)} {n(uy * t + vy * k)}"
    return (f"M{q(r0, 0)} C{q(r0 + L * .15, w)} {q(r0 + L * .62, w * 1.15)} {q(r0 + L * (1 - tip), w * .5)}"
            f" Q{q(r0 + L * .93, w * .16)} {q(r0 + L, 0)} Q{q(r0 + L * .93, -w * .16)} {q(r0 + L * (1 - tip), -w * .5)}"
            f" C{q(r0 + L * .62, -w * 1.15)} {q(r0 + L * .15, -w)} {q(r0, 0)}Z")


def lotus(R, c, k=8):
    """c = [바깥, 바깥 속, 안, 안 속, 심, 점]"""
    it = []
    for i in range(k):
        a = 2 * PI * (i + .5) / k - PI / 2
        it += [(petal(R * .8, R * .195 * 8 / k, a, R * .2), c[0]), (petal(R * .58, R * .115 * 8 / k, a, R * .2), c[1])]
    for i in range(k):
        a = 2 * PI * i / k - PI / 2
        it += [(petal(R * .55, R * .145 * 8 / k, a, R * .17), c[2]), (petal(R * .36, R * .08 * 8 / k, a, R * .17), c[3])]
    it.append((circ(0, 0, R * .23), c[4]))
    it.append((circ(0, 0, R * .065), c[5]))
    for i in range(8):
        x, y = pol(R * .145, 2 * PI * i / 8); it.append((circ(x, y, R * .036), c[5]))
    return it


def ume(R, c):
    it = []
    for i in range(5):
        x, y = pol(R * .52, 2 * PI * i / 5 - PI / 2); it.append((circ(x, y, R * .42), c[0]))
    it.append((circ(0, 0, R * .34), c[0]) if c[0] == c[1] else (circ(0, 0, R * .30), c[1]))
    for i in range(5):
        x, y = pol(R * .48, 2 * PI * i / 5 - PI / 2); it.append((circ(x, y, R * (.075 if len(c) < 4 else .055)), c[-1]))
    it.append((circ(0, 0, R * .11), c[2]))
    return it


def fan(R, c, k=9, span=136):
    """부채: 살 사이 칸마다 색. c = [칸 색들], 손잡이"""
    cols, rib = c; a0 = math.radians(-90 - span / 2); st = math.radians(span) / k; r1 = R * .42; it = []
    for i in range(k + 1):
        a = a0 + st * i - .012; b = a + .024
        it.append((poly([pol(R * .04, a), pol(r1, a), pol(r1, b), pol(R * .04, b)]), rib))
    for i in range(k):
        a, b = a0 + st * i, a0 + st * (i + 1)
        (x1, y1), (x2, y2), (x3, y3), (x4, y4) = pol(r1, a), pol(R, a), pol(R, b), pol(r1, b)
        it.append((f"M{n(x1)} {n(y1)} L{n(x2)} {n(y2)} A{n(R)} {n(R)} 0 0 1 {n(x3)} {n(y3)} L{n(x4)} {n(y4)} A{n(r1)} {n(r1)} 0 0 0 {n(x1)} {n(y1)}Z", cols[i % len(cols)]))
    it.append((circ(0, 0, R * .06), rib))
    return it


def cloud(s, c):
    """구름문: 세 갈래 머리 + 꼬리. c = [바탕, 속]"""
    b, i = c
    body = (f"M{n(-150*s)} {n(60*s)} C{n(-205*s)} {n(60*s)} {n(-215*s)} {n(-25*s)} {n(-150*s)} {n(-35*s)}"
            f" C{n(-150*s)} {n(-110*s)} {n(-50*s)} {n(-135*s)} {n(-10*s)} {n(-75*s)}"
            f" C{n(30*s)} {n(-125*s)} {n(125*s)} {n(-95*s)} {n(112*s)} {n(-28*s)}"
            f" C{n(165*s)} {n(-35*s)} {n(190*s)} {n(20*s)} {n(250*s)} {n(12*s)}"
            f" C{n(290*s)} {n(8*s)} {n(310*s)} {n(-8*s)} {n(335*s)} {n(-26*s)}"
            f" C{n(325*s)} {n(40*s)} {n(270*s)} {n(66*s)} {n(200*s)} {n(60*s)}Z")
    it = [(body, b)]
    for x, y, r in ((-140, 14, 30), (-72, -42, 40), (52, -44, 38), (-18, 22, 26), (92, 20, 24)):
        it += [(circ(x * s, y * s, r * s), i), (circ(x * s, y * s, r * .45 * s), b)]
    return it


def chidori(s, c):
    """물떼새. c = [몸, 날개, 부리, 눈]"""
    body = f"M{n(-120*s)} {n(-30*s)} C{n(-70*s)} {n(-40*s)} {n(-40*s)} {n(-95*s)} {n(25*s)} {n(-92*s)} C{n(95*s)} {n(-88*s)} {n(112*s)} {n(0)} {n(70*s)} {n(48*s)} C{n(30*s)} {n(92*s)} {n(-50*s)} {n(72*s)} {n(-78*s)} {n(20*s)} C{n(-88*s)} {n(2*s)} {n(-100*s)} {n(-14*s)} {n(-120*s)} {n(-30*s)}Z"
    wing = f"M{n(-55*s)} {n(-8*s)} C{n(-30*s)} {n(-40*s)} {n(20*s)} {n(-30*s)} {n(30*s)} {n(4*s)} C{n(10*s)} {n(38*s)} {n(-35*s)} {n(34*s)} {n(-55*s)} {n(-8*s)}Z"
    return [(poly([(88 * s, -48 * s), (140 * s, -34 * s), (94 * s, -20 * s)]), c[2]), (body, c[0]), (wing, c[1]), (circ(52 * s, -48 * s, 9 * s), c[3])]


def waves(x0, y, w, R, count, c, rings=4):
    it = []
    for i in range(count):
        cx = x0 + i * w
        for k in range(rings): it.append((circ(cx, y, R * (1 - k / rings)), c[k % len(c)]))
    return it


def pouch(s, c):
    """복주머니. c = [몸, 주름, 끈, 술, 꽃잎, 꽃심, 수술]"""
    S = lambda *v: " ".join(n(x * s) for x in v)
    it = []
    for sd in (-1, 1):
        it.append((f"M{S(0,-150)} C{S(sd*90,-120)} {S(sd*235,-150)} {S(sd*215,-40)} L{S(sd*190,-40)} C{S(sd*200,-115)} {S(sd*90,-95)} {S(0,-125)}Z", c[2]))
        it.append((poly([(sd * 182 * s, -40 * s), (sd * 223 * s, -40 * s), (sd * 236 * s, 60 * s), (sd * 170 * s, 60 * s)]), c[3]))
    it.append((f"M{S(-150,-260)} Q{S(-120,-215)} {S(-78,-140)} L{S(78,-140)} Q{S(120,-215)} {S(150,-260)} Q{S(112,-232)} {S(75,-268)} Q{S(38,-232)} {S(0,-268)} Q{S(-38,-232)} {S(-75,-268)} Q{S(-112,-232)} {S(-150,-260)}Z", c[1]))
    it.append((f"M{S(-78,-140)} C{S(-210,-60)} {S(-250,190)} {S(-120,240)} Q{S(0,272)} {S(120,240)} C{S(250,190)} {S(210,-60)} {S(78,-140)}Z", c[0]))
    it.append((f"M{S(-92,-156)} L{S(92,-156)} Q{S(112,-138)} {S(92,-118)} L{S(-92,-118)} Q{S(-112,-138)} {S(-92,-156)}Z", c[2]))
    it += tf(ume(95 * s, [c[4], c[5], c[2]] + c[6:]), 0, 65 * s)
    return it

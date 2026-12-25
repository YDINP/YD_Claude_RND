"""Play every printed board of Vol. 2 to the end, by the printed rules, with random and greedy players.
F = the player who moves first, S = the other. Usage: uv run --with shapely python simulate.py [games per board] [level]"""
import random
import sys
from collections import deque
from functools import lru_cache
import games as G

N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
ONLY = int(sys.argv[2]) if len(sys.argv) > 2 else 0
R = random.Random(77 + ONLY)
D4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def tally(play, n=None):
    c = {"F": 0, "S": 0, "D": 0}
    n = n or N
    for _ in range(n):
        c[play()] += 1
    return "/".join(str(round(100 * c[k] / n)) for k in "FSD")


def by(a, b):
    return "F" if a > b else "S" if b > a else "D"


def dots(d, greedy):
    b = d["n"] - 1
    gold = set(d["gold"])
    allv = {("h", x, y) for x in range(b) for y in range(b + 1)} | {("v", x, y) for x in range(b + 1) for y in range(b)}

    def bx(l):
        o, x, y = l
        c = [(x, y - 1), (x, y)] if o == "h" else [(x - 1, y), (x, y)]
        return [q for q in c if 0 <= q[0] < b and 0 <= q[1] < b]

    def play():
        cnt = {(x, y): 0 for x in range(b) for y in range(b)}
        for l in d["lines"]:
            assert l in allv
            for q in bx(l):
                cnt[q] += 1
        assert max(cnt.values()) <= 1
        free = list(allv - set(d["lines"]))
        R.shuffle(free)
        sc, t = [0, 0], 0
        while free:
            i = len(free) - 1
            if greedy:
                i = max(range(len(free)), key=lambda k: (sum(cnt[q] == 3 for q in bx(free[k])), -sum(cnt[q] == 2 for q in bx(free[k]))))
            l = free.pop(i)
            again = False
            for q in bx(l):
                cnt[q] += 1
                if cnt[q] == 4:
                    sc[t] += 3 if q in gold else 1
                    again = True
            if not again:
                t ^= 1
        assert sum(sc) == b * b + 2 * len(gold)
        return by(*sc)
    return play


LN = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)]


def ultimate(d, greedy):
    def won(c, p):
        return any(all(c[i] == p for i in l) for l in LN)

    def play():
        bd = [[None] * 9 for _ in range(9)]
        for b, q in d["blocks"]:
            bd[b][q] = "#"
        big, t, send = [None] * 9, 0, None
        while True:
            op = [b for b in range(9) if big[b] is None]
            if not op:
                v = [sum(2 if b in d["gold"] else 1 for b in range(9) if big[b] == p) for p in (0, 1)]
                return by(*v)
            bs = [send] if send in op else op
            mv = [(b, q) for b in bs for q in range(9) if bd[b][q] is None]
            R.shuffle(mv)
            if greedy:
                def val(m):
                    b, q = m
                    v = 0
                    for p, w in ((t, 4), (1 - t, 2)):
                        bd[b][q] = p
                        if won(bd[b], p):
                            v += w
                            big[b] = p
                            v += (w * 5 if won(big, p) else 0)
                            big[b] = None
                        bd[b][q] = None
                    return v - (1 if big[q] is not None else 0)
                mv.sort(key=val)
            b, q = mv[-1]
            bd[b][q] = t
            if won(bd[b], t):
                big[b] = t
                if won(big, t):
                    return "FS"[t]
            elif None not in bd[b]:
                big[b] = "full"
            send, t = q, t ^ 1
    return play


def gravity(d, greedy):
    C, H, K = d["cols"], d["rows"], d["k"]

    def play():
        g = {}
        h = [d["fill"].get(c, 0) for c in range(C)]
        for c in range(C):
            for r in range(h[c]):
                g[c, r] = "#"

        def win(c, r, p):
            for dx, dy in ((1, 0), (0, 1), (1, 1), (1, -1)):
                n = 1
                for s in (1, -1):
                    k = 1
                    while g.get((c + s * k * dx, r + s * k * dy)) == p:
                        n += 1
                        k += 1
                if n >= K:
                    return True
            return False
        t = 0
        while True:
            mv = [c for c in range(C) if h[c] < H]
            if not mv:
                return "D"
            R.shuffle(mv)
            if greedy:
                def val(c):
                    if win(c, h[c], t):
                        return 9
                    if win(c, h[c], 1 - t):
                        return 5
                    return (-3 if h[c] + 1 < H and win(c, h[c] + 1, 1 - t) else 0) - abs(c - (C - 1) / 2) * .3 + R.random()
                mv.sort(key=val)
            c = mv[-1]
            g[c, h[c]] = t
            if win(c, h[c], t):
                return "FS"[t]
            h[c] += 1
            t ^= 1
    return play


def hexg(d, greedy, swap=True, start=0):
    n, stars = d["n"], set(d["stars"])
    assert stars == {(j, i) for i, j in stars}, "stars favour one direction"
    nb = {(i, j): [(i + a, j + b) for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, -1), (-1, 1))
                   if 0 <= i + a < n and 0 <= j + b < n] for i in range(n) for j in range(n)}

    def path(own, p):                       # 0-1 BFS: empty hexagons still needed, and which
        dist, prev, dq = {}, {}, deque()
        for k in range(n):
            c = (0, k) if p == 0 else (k, 0)
            if c in stars or own.get(c, p) == p:
                w = 0 if c in stars or c in own else 1
                if w < dist.get(c, 99):
                    dist[c] = w
                    (dq.append if w else dq.appendleft)(c)
        while dq:
            c = dq.popleft()
            if c[p] == n - 1:
                need, e = [], c
                while e is not None:
                    if e not in stars and e not in own:
                        need.append(e)
                    e = prev.get(e)
                return len(need), need
            ns = nb[c][:]
            R.shuffle(ns)
            for m in ns:
                if m in stars or own.get(m, p) == p:
                    w = 0 if m in stars or m in own else 1
                    if dist[c] + w < dist.get(m, 99):
                        dist[m] = dist[c] + w
                        prev[m] = c
                        (dq.append if w else dq.appendleft)(m)
        return 99, []

    def play():
        own, t, mv = {}, start, 0
        while True:
            free = [c for c in nb if c not in own and c not in stars]
            assert free, "full board without a winner"
            if greedy:
                a, na = path(own, t)
                b, nb_ = path(own, 1 - t)
                both = [c for c in na if c in nb_]
                c = R.choice(both or (na if a <= b else nb_))
            else:
                c = R.choice(free)
            if mv == 0 and swap:            # opener picks any hexagon; the rival takes it if it is central
                c = R.choice(free)
            own[c] = t
            if mv == 0 and swap and abs(c[0] - (n - 1) / 2) + abs(c[1] - (n - 1) / 2) < n * .45:
                own[c] = 1 - t
                mv = 2
                continue                    # F plays again
            w = [path(own, p)[0] == 0 for p in (0, 1)]
            assert not all(w)
            if w[t]:
                return "FS"[t]
            t ^= 1
            mv += 1
    return play


def sos(d, greedy):
    n, st = d["n"], set(d["stars"])
    tri = [tuple((x + k * a, y + k * b) for k in range(3)) for x in range(n) for y in range(n)
           for a, b in ((1, 0), (0, 1), (1, 1), (1, -1)) if 0 <= x + 2 * a < n and 0 <= y + 2 * b < n]
    at = {}
    for s in tri:
        for c in s:
            at.setdefault(c, []).append(s)

    def play():
        g = dict(d["letters"])

        def gain(c, L):
            g[c] = L
            v = sum(2 if set(s) & st else 1 for s in at[c] if [g.get(q) for q in s] == list("SOS"))
            del g[c]
            return v
        assert not any([g.get(q) for q in s] == list("SOS") for s in tri)
        free = [(x, y) for x in range(n) for y in range(n) if (x, y) not in g]
        sc, t = [0, 0], 0
        while free:
            ms = [(c, L) for c in free for L in "SO"]
            m = R.choice(ms)
            if greedy:
                best = max(gain(*m) for m in ms)
                ms = [m for m in ms if gain(*m) == best]
                if best == 0:                # avoid setting up the rival (sample)
                    def risk(m):
                        g[m[0]] = m[1]
                        v = sum(1 for s in at[m[0]] if sum(q in g for q in s) == 2 and
                                [g.get(q, "?") for q in s] in (["S", "O", "?"], ["?", "O", "S"], ["S", "?", "S"]))
                        del g[m[0]]
                        return v
                    R.shuffle(ms)
                    ms = [min(ms[:30], key=risk)]
                m = R.choice(ms)
            v = gain(*m)
            g[m[0]] = m[1]
            free.remove(m[0])
            sc[t] += v
            if not v:
                t ^= 1
        return by(*sc)
    return play


def siege(d, greedy):
    n, gems, bonus = d["n"], set(d["gems"]), d["bonus"]

    def play():
        own = {**{c: 0 for c in d["c1"]}, **{c: 1 for c in d["c2"]}}
        walls = set(d["walls"])
        sc, gm, t, idle = [0, bonus], [0, 0], 0, 0

        def opts(p):
            return list({(x + a, y + b) for (x, y), o in own.items() if o == p for a, b in D4
                         if 0 <= x + a < n and 0 <= y + b < n and (x + a, y + b) not in own and (x + a, y + b) not in walls})
        while idle < 2:
            did = 0
            for _ in range(2):
                o = opts(t)
                if not o:
                    break
                c = R.choice(o)
                if greedy:                   # gems first, then head for the nearest gem / the rival's front
                    tg = [q for q in gems if q not in own]
                    riv = [q for q in own if own[q] != t]
                    c = min(o, key=lambda q: ((0 if q in gems else 1),
                                              (min(abs(q[0] - a) + abs(q[1] - b) for a, b in tg) if tg else 0) +
                                              .7 * min(abs(q[0] - a) + abs(q[1] - b) for a, b in riv) + R.random()))
                own[c] = t
                did += 1
                sc[t] += 3 if c in gems else 1
                gm[t] += c in gems
            idle = 0 if did else idle + 1
            t ^= 1
        r = by(*sc)
        return r if r != "D" else by(*gm)
    return play


def loot(d, pol):
    row = d["row"]

    def play():
        l, r, bag, t = 0, len(row) - 1, [[], []], 0
        while l <= r:
            if pol == "greedy":
                f = G.loot_score(bag[t] + [row[l]]) + R.random() * 5 >= G.loot_score(bag[t] + [row[r]]) + R.random() * 5
            else:
                f = R.random() < .5
            bag[t].append(row[l] if f else row[r])
            l, r, t = l + f, r - (not f), t ^ 1
        w = by(*map(G.loot_score, bag))
        sets = [min(sum(ty == T for _, ty in b) for T in G.TYPES) for b in bag]
        return w if w != "D" else by(*sets)
    return play


def raid(d, greedy):
    segs = G.raid_segments(len(d["grid"]), len(d["grid"][0]), set(d["blocked"]))
    cr = set(d["crits"])

    def play():
        used, hp = set(), d["hp"]
        for _ in range(d["turns"]):
            o = [s for s in segs if not set(s) & used]
            if not o:
                break
            s = max(o, key=lambda q: G.raid_damage(q, d["grid"], cr) + R.random() * greedy) if greedy else R.choice(o)
            used |= set(s)
            hp -= G.raid_damage(s, d["grid"], cr)
        return "F" if hp <= 0 else "S"
    return play


def fleet(d, greedy):
    n, isl = d["n"], set(d["isles"])
    cells = [(x, y) for x in range(n) for y in range(n) if (x, y) not in isl]

    def place():
        while True:
            ships, near = [], set()
            for L in d["ships"]:
                for _ in range(200):
                    a, b = R.choice(((1, 0), (0, 1)))
                    x, y = R.choice(cells)
                    s = {(x + k * a, y + k * b) for k in range(L)}
                    if s <= set(cells) and not s & near:
                        ships.append(s)
                        near |= {(p + i, q + j) for p, q in s for i in (-1, 0, 1) for j in (-1, 0, 1)}
                        break
                else:
                    break
            if len(ships) == len(d["ships"]):
                return ships

    def shots():                             # number of shots needed to sink everything
        ships = place()
        left, todo, k = set().union(*ships), cells[:], 0
        R.shuffle(todo)
        q = []
        while left:
            c = q.pop() if greedy and q else todo.pop()
            if c in todo:
                todo.remove(c)
            k += 1
            if c in left:
                left.discard(c)
                q += [(c[0] + a, c[1] + b) for a, b in D4 if (c[0] + a, c[1] + b) in todo and (c[0] + a, c[1] + b) not in q]
        return k
    return lambda: by(-shots(), -shots())    # same count = the "final shot" draw


def maze(d, _):
    n = d["n"]

    def walk(s):                             # wander without a map: full depth-first search with backtracking
        seen, st, k = {s}, [s], 0
        while st[-1] != d["crown"]:
            o = [c for c in G.neighbors(st[-1], d["open"], n, n) if c not in seen]
            k += 1
            if o:
                c = R.choice(o)
                seen.add(c)
                st.append(c)
            else:
                st.pop()
        return k
    return lambda: by(-walk((0, 0)), -walk((n - 1, n - 1)))


class Racer:
    def __init__(self, d):
        from shapely.geometry import LineString
        self.lat, self.fx, self.dir = set(d["lattice"]), d["finish_x"], d["first_leg_dir"]
        self.starts, ys = d["starts"], [y for _, y in d["line"]]
        lo, hi = min(ys) - .5, max(ys) + .5
        area = d["area"].buffer(1e-9)

        @lru_cache(None)
        def move(a, b):                      # "crash" / "ok" / "win"
            if b not in self.lat or not area.covers(LineString([a, b])):
                return "crash"
            s0, s1 = (a[0] - self.fx) * self.dir, (b[0] - self.fx) * self.dir
            if s0 != s1 and min(s0, s1) <= 0 <= max(s0, s1):
                y = a[1] + (b[1] - a[1]) * (0 - s0) / (s1 - s0)
                if lo <= y <= hi:
                    if s0 < 0:
                        return "win"
                    if s1 <= 0 and s0 > 0 or s1 < 0:
                        return "crash"       # players never drive backwards over the line
            return "ok"
        self.move = move
        rev, seen, q, wins = {}, set(self.starts and [(s, (0, 0)) for s in self.starts]), deque(), {}
        q.extend(seen)
        while q:
            st = q.popleft()
            for m, r, nx in self.opts(st):
                if r == "win":
                    wins[st] = 1
                elif r == "ok":
                    rev.setdefault(nx, []).append(st)
                    if nx not in seen:
                        seen.add(nx)
                        q.append(nx)
        self.dist = dict(wins)
        q = deque(wins)
        while q:
            s = q.popleft()
            for p in rev.get(s, []):
                if p not in self.dist:
                    self.dist[p] = self.dist[s] + 1
                    q.append(p)

    def opts(self, st):
        (x, y), (vx, vy) = st
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                v = (vx + a, vy + b)
                if v != (0, 0):
                    p = (x + v[0], y + v[1])
                    yield v, self.move((x, y), p), (p, v)

    def play(self, eps, choose=True):
        def go():
            s = self.starts[:]
            first = [(x + self.dir, y) for x, y in s]
            ab = [0, 1]
            better = min((0, 1), key=lambda k: self.dist[first[k], (self.dir, 0)])
            if choose and better == 0:
                ab = [1, 0]                  # S keeps the better circle
            st = [(first[ab[p]], (self.dir, 0)) for p in (0, 1)]
            t, k = 0, 0
            while True:
                k += 1
                assert k < 3000, "race never ends"
                o = [(r, nx) for _, r, nx in self.opts(st[t]) if nx[0] != st[1 - t][0] or r == "win"]
                good = [q for q in o if q[0] != "crash"]
                wins_ = [q for q in o if q[0] == "win"]
                if wins_ and R.random() > eps:
                    if t == 1:
                        return "S"
                    return "D" if any(r == "win" for _, r, _ in self.opts(st[1])) else "F"
                if R.random() < eps:
                    c = R.choice(o) if o else ("crash", None)
                elif good:
                    good = [q for q in good if q[0] == "ok"] or good
                    c = min(good, key=lambda q: self.dist.get(q[1], 999) + R.random())
                else:
                    c = ("crash", None)
                if c[0] == "win":
                    return "FS"[t]
                st[t] = c[1] if c[0] == "ok" else (st[t][0], (0, 0))
                t ^= 1
        return go


def speedrun_check(d):
    w, h = d["w"], d["h"]
    r = d["route"]
    assert r[0] == d["start"] and r[-1] == d["exit"] and len(r) - 1 <= d["limit"] and d["exit"] not in r[:-1]
    assert all(b in G.neighbors(a, d["open"], w, h) for a, b in zip(r, r[1:]))
    assert len(set(r) & set(d["coins"])) == d["par"]
    # independent par: step-by-step sets of reachable (cell, coins)
    cur, best = {(d["start"], frozenset())}, 0
    seen = set(cur)
    for _ in range(d["limit"]):
        nx = set()
        for c, m in cur:
            for q in G.neighbors(c, d["open"], w, h):
                s = (q, m | {q} if q in d["coins"] else m)
                if s in seen:
                    continue
                seen.add(s)
                if q == d["exit"]:
                    best = max(best, len(s[1]))
                else:
                    nx.add(s)
        cur = nx
    assert best == d["par"], (best, d["par"])
    return f"route ok, par {best}/{len(d['coins'])} confirmed, limit {d['limit']} (shortest {d['shortest']})"


if __name__ == "__main__":
    print("columns: first wins % / second wins % / draw %")
    for lv, g, d in G.all_games():
        if ONLY and lv != ONLY:
            continue
        if g == "speedrun":
            out = speedrun_check(d)
        elif g == "racer":
            r = Racer(d)
            out = (f"best lap {[r.dist[(x + r.dir, y), (r.dir, 0)] + 1 for x, y in d['starts']]} moves | "
                   f"careful {tally(r.play(.08), 150)} | sloppy {tally(r.play(.3), 150)}")
        elif g == "raid":
            for s in d["solution"]:
                assert not set(s) & set(d["blocked"])
            out = f"HP {d['hp']}, key {d['sol_damage']} | team win%: random {tally(raid(d, 0)).split('/')[0]}, quick {tally(raid(d, 8)).split('/')[0]}, careful {tally(raid(d, 2)).split('/')[0]}"
        elif g == "maze":
            nn = d["n"]
            q = G.bfs_dist(d["crown"], d["open"], nn, nn)
            assert q[0, 0] == q[nn - 1, nn - 1]
            out = f"equal distance {d['dist']} | blind wander {tally(maze(d, 0), 1000)}"
        elif g == "loot":
            out = f"perfect play F-S={d['edge']} | random {tally(loot(d, 'random'), 1000)} | greedy {tally(loot(d, 'greedy'), 1000)}"
        elif g == "hex":
            out = f"random {tally(hexg(d, 0))} | smart+swap {tally(hexg(d, 1))} | P1 wins {tally(hexg(d, 1)).split('/')[0]}% going first, {tally(hexg(d, 1, True, 1)).split('/')[0]}% going second"
        else:
            f = {"dots": dots, "ultimate": ultimate, "gravity": gravity, "sos": sos, "siege": siege, "fleet": fleet}[g]
            n = min(N, 100) if g == "sos" and lv > 2 else None
            out = f"random {tally(f(d, 0), n)} | greedy {tally(f(d, 1), n)}"
        print(f"L{lv} {g:9}{out}", flush=True)

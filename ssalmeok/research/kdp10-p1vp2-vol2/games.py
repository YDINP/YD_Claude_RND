"""Game generators + self-checks for 'Player 1 vs Player 2'.

Every generator is seeded (reproducible) and returns plain data; layout.py draws it.
The checks here are the code half of rule verification (fairness, solvability);
the play-test half is done by reading the printed rules only (see CHECKLIST.md).
"""
import itertools
import random
from collections import deque

LEVELS = 5


# ----------------------------------------------------------------- mazes
def perfect_maze(w, h, rnd):
    """Return set of open passages {(a, b)} between adjacent cells (x, y)."""
    seen = {(0, 0)}
    stack = [(0, 0)]
    open_ = set()
    while stack:
        x, y = stack[-1]
        nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
              if 0 <= x + dx < w and 0 <= y + dy < h and (x + dx, y + dy) not in seen]
        if not nb:
            stack.pop()
            continue
        n = rnd.choice(nb)
        open_.add(frozenset(((x, y), n)))
        seen.add(n)
        stack.append(n)
    return open_


def braid(open_, w, h, rnd, extra):
    """Knock out `extra` random walls so the maze has loops (route choices)."""
    walls = []
    for x in range(w):
        for y in range(h):
            for n in ((x + 1, y), (x, y + 1)):
                if n[0] < w and n[1] < h and frozenset(((x, y), n)) not in open_:
                    walls.append(frozenset(((x, y), n)))
    rnd.shuffle(walls)
    for e in walls[:extra]:
        open_.add(e)
    return open_


def neighbors(cell, open_, w, h):
    x, y = cell
    for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= n[0] < w and 0 <= n[1] < h and frozenset((cell, n)) in open_:
            yield n


def bfs_dist(start, open_, w, h):
    d = {start: 0}
    q = deque([start])
    while q:
        c = q.popleft()
        for n in neighbors(c, open_, w, h):
            if n not in d:
                d[n] = d[c] + 1
                q.append(n)
    return d


def maze_race(level, seed):
    """Shared maze, P1 top-left, P2 bottom-right, crown in centre. Fair = equal shortest distance."""
    n = [13, 15, 17, 19, 21][level - 1]
    extra = [0, 4, 8, 12, 16][level - 1]
    for k in range(500):
        rnd = random.Random(seed * 1000 + k)
        op = braid(perfect_maze(n, n, rnd), n, n, rnd, extra)
        crown = (n // 2, n // 2)
        d = bfs_dist(crown, op, n, n)
        a, b = d[(0, 0)], d[(n - 1, n - 1)]
        if a == b and a >= n:
            return {"n": n, "open": op, "crown": crown, "dist": a}
    raise RuntimeError("no fair maze")


def speedrun(level, seed):
    """Identical coin maze for both players; reach EXIT within step limit, most coins wins.
    Verified: max coins (par) via BFS over (cell, coin-mask); par < all coins (a real trade-off)."""
    w, h = [(8, 6), (9, 7), (10, 7), (11, 8), (12, 8)][level - 1]
    ncoin = [5, 6, 7, 8, 8][level - 1]
    for k in range(500):
        rnd = random.Random(seed * 1000 + k)
        op = braid(perfect_maze(w, h, rnd), w, h, rnd, 6 + level * 2)
        start, exit_ = (0, 0), (w - 1, h - 1)
        cells = [(x, y) for x in range(w) for y in range(h) if (x, y) not in (start, exit_)]
        coins = rnd.sample(cells, ncoin)
        cidx = {c: i for i, c in enumerate(coins)}
        shortest = bfs_dist(start, op, w, h)[exit_]
        limit = shortest + [6, 8, 8, 10, 10][level - 1]
        # BFS over (cell, mask): fewest steps to reach state; then best mask at exit within limit
        best = {}
        q = deque()
        m0 = (1 << cidx[start]) if start in cidx else 0
        best[(start, m0)] = 0
        prev = {(start, m0): None}
        q.append((start, m0))
        while q:
            c, m = q.popleft()
            s = best[(c, m)]
            if s == limit or c == exit_:
                continue
            for nb in neighbors(c, op, w, h):
                nm = m | (1 << cidx[nb]) if nb in cidx else m
                if (nb, nm) not in best:
                    best[(nb, nm)] = s + 1
                    prev[(nb, nm)] = (c, m)
                    q.append((nb, nm))
        par = max(bin(m).count("1") for (c, m), s in best.items() if c == exit_)
        # coins on (some) shortest path: minimum guaranteed by greedy players
        par_short = max(bin(m).count("1") for (c, m), s in best.items() if c == exit_ and s == shortest)
        if par < ncoin and par >= par_short + 2:
            end = min((k_ for k_ in best if k_[0] == exit_ and bin(k_[1]).count("1") == par), key=lambda k_: best[k_])
            route = []
            while end:
                route.append(end[0])
                end = prev[end]
            route.reverse()
            return {"w": w, "h": h, "open": op, "start": start, "exit": exit_, "coins": coins,
                    "limit": limit, "par": par, "route": route, "shortest": shortest, "par_short": par_short}
    raise RuntimeError("no speedrun")


# ----------------------------------------------------------------- boards
def dots_boxes(level, seed):
    n = [6, 7, 8, 9, 10][level - 1]          # dots per side
    rnd = random.Random(seed)
    boxes = n - 1
    gold = set()
    k = [1, 2, 2, 3, 4][level - 1]
    while len(gold) < k * 2 - (1 if boxes % 2 and k else 0):
        x, y = rnd.randrange(boxes), rnd.randrange(boxes)
        gold.add((x, y))
        gold.add((boxes - 1 - x, boxes - 1 - y))      # point symmetric
        if len(gold) > k * 2:
            break
    # Vol. 2 twist: starter lines already drawn, point symmetric, at most one side per box
    want = [2, 4, 4, 6, 8][level - 1]
    used, lines = set(), set()

    def sides(ln):
        o, x, y = ln
        bs = [(x, y - 1), (x, y)] if o == "h" else [(x - 1, y), (x, y)]
        return {b for b in bs if 0 <= b[0] < boxes and 0 <= b[1] < boxes}

    while len(lines) < want:
        o = rnd.choice("hv")
        x, y = (rnd.randrange(boxes), rnd.randrange(1, boxes)) if o == "h" else (rnd.randrange(1, boxes), rnd.randrange(boxes))
        a = (o, x, y)
        b = (o, boxes - 1 - x, boxes - y) if o == "h" else (o, boxes - x, boxes - 1 - y)
        if a == b or a in lines or sides(a) & sides(b) or (sides(a) | sides(b)) & used:
            continue
        lines |= {a, b}
        used |= sides(a) | sides(b)
    return {"n": n, "gold": sorted(gold), "lines": sorted(lines)}


def ultimate(level, seed):
    golds = [[], [4], [0, 8], [2, 6, 4], [1, 3, 5, 7]][level - 1]
    # Vol. 2 twist: a few small boards have one blocked square (board, square), both 0-8
    rnd = random.Random(seed)
    boards = rnd.sample(range(9), [2, 3, 4, 5, 6][level - 1])
    blocks = sorted((b, rnd.choice([0, 1, 2, 3, 5, 6, 7, 8])) for b in boards)
    return {"gold": golds, "blocks": blocks}


def hex_board(level, seed):
    # Vol. 2 twist: star hexagons count for BOTH players (so a draw stays impossible)
    n = [7, 8, 9, 10, 11][level - 1]
    rnd = random.Random(seed)
    stars = set()
    while len(stars) < [2, 2, 4, 4, 6][level - 1]:
        # mirror images in both diagonals, so the pattern looks the same to P1 and P2
        i, j = rnd.randrange(1, n - 1), rnd.randrange(1, n - 1)
        orbit = {(i, j), (j, i), (n - 1 - i, n - 1 - j), (n - 1 - j, n - 1 - i)}
        left = [2, 2, 4, 4, 6][level - 1] - len(stars)
        both = stars | orbit
        if len(orbit) < 2 or len(orbit) > left or (left == 6 and len(orbit) != 4) or \
                any(abs(a - c) + abs(b - e) < 3 for a, b in both for c, e in both if (a, b) != (c, e)):
            continue
        stars = both
    return {"n": n, "stars": sorted(stars)}


def gravity(level, seed):
    cols, rows, k = [(7, 6, 4), (7, 6, 4), (8, 7, 4), (8, 7, 4), (9, 7, 4)][level - 1]
    # Vol. 2 twist: black circles, already full, at the bottom of some columns (left-right symmetric)
    fill = [{3: 1}, {1: 1, 5: 1}, {0: 1, 3: 1, 4: 1, 7: 1}, {2: 2, 5: 2}, {1: 1, 4: 2, 7: 1}][level - 1]
    return {"cols": cols, "rows": rows, "k": k, "fill": fill}


def sos(level, seed):
    n = [6, 7, 7, 8, 9][level - 1]
    rnd = random.Random(seed)
    stars = set()
    if level >= 3:
        while len(stars) < (level - 2) * 2:
            x, y = rnd.randrange(n), rnd.randrange(n)
            stars.add((x, y))
            stars.add((n - 1 - x, n - 1 - y))
    # Vol. 2 twist: letters already printed (never two in a shared line of three)
    letters = {}
    while len(letters) < [2, 3, 4, 5, 6][level - 1]:
        c = (rnd.randrange(n), rnd.randrange(n))
        if c in stars or any(max(abs(c[0] - a), abs(c[1] - b)) < 3 for a, b in letters):
            continue
        letters[c] = "SO"[len(letters) % 2]
    return {"n": n, "stars": sorted(stars), "letters": letters}


def fleet(level, seed):
    n = [8, 8, 9, 10, 10][level - 1]
    ships = [[4, 3, 2], [4, 3, 3, 2], [5, 4, 3, 2], [5, 4, 3, 3, 2], [5, 4, 3, 3, 2, 2]][level - 1]
    # Vol. 2 twist: islands, the same squares on every grid
    rnd = random.Random(seed)
    isles = set()
    while len(isles) < [2, 3, 3, 4, 5][level - 1]:
        c = (rnd.randrange(1, n - 1), rnd.randrange(1, n - 1))
        if all(max(abs(c[0] - a), abs(c[1] - b)) > 1 for a, b in isles):
            isles.add(c)
    return {"n": n, "ships": ships, "isles": sorted(isles)}


# ----------------------------------------------------------------- Pixel Siege (original)
def pixel_siege(level, seed):
    """Point-symmetric grid with walls and gems; castles in opposite corners.
    Checks: every open cell reachable from both castles; symmetric => fair."""
    n = [8, 9, 10, 11, 12][level - 1]
    nwall = [4, 6, 10, 12, 16][level - 1]
    ngem = [2, 4, 4, 6, 6][level - 1]
    for k in range(500):
        rnd = random.Random(seed * 1000 + k)
        c1 = {(0, 0), (1, 0), (0, 1), (1, 1)}
        c2 = {(n - 1 - x, n - 1 - y) for x, y in c1}
        free = [(x, y) for x in range(n) for y in range(n) if (x, y) not in c1 | c2]
        walls, gems = set(), set()
        while len(walls) < nwall:
            x, y = rnd.choice(free)
            if max(x, y) < 3 or min(x, y) > n - 4:
                continue
            walls |= {(x, y), (n - 1 - x, n - 1 - y)}
        while len(gems) < ngem:
            x, y = rnd.choice(free)
            if (x, y) in walls or (n - 1 - x, n - 1 - y) in walls or (x, y) == (n - 1 - x, n - 1 - y):
                continue
            gems |= {(x, y), (n - 1 - x, n - 1 - y)}
        open_cells = {(x, y) for x in range(n) for y in range(n)} - walls
        seen = set(c1)
        q = deque(c1)
        while q:
            x, y = q.popleft()
            for nb in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if nb in open_cells and nb not in seen:
                    seen.add(nb)
                    q.append(nb)
        if seen == open_cells and len(walls) == nwall and len(gems) == ngem:
            return {"n": n, "walls": sorted(walls), "gems": sorted(gems), "c1": sorted(c1), "c2": sorted(c2),
                    "bonus": 3 if level == 5 else 1 if n % 2 == 0 else 2}      # keeps the grand total odd: fewer ties
    raise RuntimeError("no siege")


# ----------------------------------------------------------------- Loot Draft (original)
TYPES = ["Sword", "Shield", "Potion"]


def loot_score(cards):
    s = sum(v for v, t in cards)
    counts = [sum(1 for v, tt in cards if tt == t) for t in TYPES]
    return s + 5 * min(counts)


def loot_minimax(row):
    """Exact optimal play (both players maximise own score - rival score)."""
    best = None

    def rec(l, r, mine, theirs, turn):
        if l > r:
            a, b = (mine, theirs) if turn == 0 else (theirs, mine)
            return loot_score(a) - loot_score(b)  # always P1 - P2
        opts = []
        for take, nl, nr in ((row[l], l + 1, r), (row[r], l, r - 1)):
            if turn == 0:
                opts.append(rec(nl, nr, mine + [take], theirs, 1))
            else:
                opts.append(rec(nl, nr, mine, theirs + [take], 0))
        return max(opts) if turn == 0 else min(opts)

    # mine = P1 cards, theirs = P2 cards throughout
    def rec2(l, r, p1, p2, turn):
        if l > r:
            return loot_score(p1) - loot_score(p2)
        a = (row[l], l + 1, r)
        b = (row[r], l, r - 1)
        vals = []
        for take, nl, nr in (a, b):
            if turn == 0:
                vals.append(rec2(nl, nr, p1 + [take], p2, 1))
            else:
                vals.append(rec2(nl, nr, p1, p2 + [take], 0))
        return max(vals) if turn == 0 else min(vals)

    return rec2(0, len(row) - 1, [], [], 0)


def loot_draft(level, seed):
    n = [10, 12, 12, 14, 14][level - 1]
    for k in range(500):
        rnd = random.Random(seed * 1000 + k)
        row = [(rnd.randint(1, 9), rnd.choice(TYPES)) for _ in range(n)]
        if any(sum(1 for v, t in row if t == T) < 3 for T in TYPES):
            continue
        edge = loot_minimax(row)
        if abs(edge) <= 2:                      # near-fair with perfect play
            return {"row": row, "edge": edge}
    raise RuntimeError("no loot")


# ----------------------------------------------------------------- Boss Raid (co-op, original)
def raid_segments(R, C, blocked):
    segs = []
    for y in range(R):
        for x in range(C - 2):
            s = [(x, y), (x + 1, y), (x + 2, y)]
            if not set(s) & blocked:
                segs.append(tuple(s))
    for x in range(C):
        for y in range(R - 2):
            s = [(x, y), (x, y + 1), (x, y + 2)]
            if not set(s) & blocked:
                segs.append(tuple(s))
    return segs


def raid_damage(seg, grid, crits):
    d = sum(grid[y][x] for x, y in seg)
    return d * 2 if set(seg) & crits else d


def raid_best(grid, crits, blocked, turns, rnd, tries=3000):
    R, C = len(grid), len(grid[0])
    segs = raid_segments(R, C, blocked)
    scored = sorted(segs, key=lambda s: -raid_damage(s, grid, crits))
    best, best_set = 0, None
    for t in range(tries):
        used, chosen, total = set(), [], 0
        pool = scored[:] if t == 0 else sorted(segs, key=lambda s: -(raid_damage(s, grid, crits) + rnd.random() * 6))
        for s in pool:
            if len(chosen) == turns:
                break
            if set(s) & used:
                continue
            chosen.append(s)
            used |= set(s)
            total += raid_damage(s, grid, crits)
        if len(chosen) == turns and total > best:
            best, best_set = total, chosen
    return best, best_set


def boss_raid(level, seed):
    R, C = [(5, 6), (6, 6), (6, 7), (7, 7), (7, 8)][level - 1]
    turns = [6, 6, 8, 8, 10][level - 1]
    rnd = random.Random(seed)
    grid = [[rnd.randint(1, 6) for _ in range(C)] for _ in range(R)]
    cells = [(x, y) for x in range(C) for y in range(R)]
    crits = set(rnd.sample(cells, [3, 3, 4, 4, 5][level - 1]))
    blocked = set(rnd.sample([c for c in cells if c not in crits], [2, 3, 4, 5, 6][level - 1]))
    best, sol = raid_best(grid, crits, blocked, turns, rnd)
    # HP from 400 trial games by a team that picks good but not perfect strikes
    segs, res = raid_segments(R, C, blocked), []
    for _ in range(400):
        used, tot = set(), 0
        for _t in range(turns):
            o = [s for s in segs if not set(s) & used]
            if not o:
                break
            s = max(o, key=lambda q: raid_damage(q, grid, crits) + rnd.random() * 8)
            used |= set(s)
            tot += raid_damage(s, grid, crits)
        res.append(tot)
    res.sort()
    hp = min(best, res[int(400 * [0.30, 0.40, 0.50, 0.55, 0.60][level - 1])])
    assert sum(raid_damage(s, grid, crits) for s in sol) >= hp
    assert len({c for s in sol for c in s}) == 3 * len(sol)       # disjoint
    return {"grid": grid, "crits": sorted(crits), "blocked": sorted(blocked), "turns": turns,
            "hp": hp, "solution": sol, "sol_damage": best}


# ----------------------------------------------------------------- Grid Racer
TRACKS = [
    # centre lines on a 30 x 21 lattice (closed loops); width in lattice units
    # Vol. 2: five new tracks (none is in Volume 1)
    ([(5, 4), (25, 4), (26, 6), (26, 15), (24, 17), (14, 17), (12, 14), (6, 14), (4, 12), (4, 6)], 4.2),
    ([(4, 4), (26, 4), (26, 17), (19, 17), (15, 12), (11, 17), (4, 17)], 3.6),
    ([(26, 4), (4, 4), (4, 10), (10, 10), (10, 17), (20, 17), (20, 10), (26, 10)], 3.6),
    ([(4, 4), (13, 4), (13, 8), (20, 8), (20, 4), (26, 4), (26, 17), (17, 17), (17, 13.5), (9, 13.5), (9, 17), (4, 17)], 3.2),
    ([(12, 4), (4, 4), (4, 17), (9, 17), (12, 14), (18, 14), (21, 17), (26, 17), (26, 4), (20, 4), (16, 8)], 3.2),
]


def racer(level, seed):
    from shapely.geometry import LineString, Point, Polygon
    pts, wdt = TRACKS[level - 1]
    loop = LineString(pts + [pts[0]])
    area = loop.buffer(wdt / 2, join_style=2, mitre_limit=2.5)
    # start/finish line: across the track at the midpoint of the first leg
    (x0, y0), (x1, y1) = pts[0], pts[1]
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    assert loop.is_simple, "track centre line crosses itself"
    assert len(area.interiors) == 1, "track must have exactly one infield"
    hole = Polygon(area.interiors[0])
    assert hole.buffer(-0.7).geom_type == "Polygon", "infield too narrow somewhere (shortcut risk)"
    lattice = [(x, y) for x in range(31) for y in range(22) if area.contains(Point(x, y))]
    # start/finish line: only the track section around the first leg (not the infield or other legs)
    line_pts = sorted([(x, y) for x, y in lattice if x == round(mx) and abs(y - my) <= wdt / 2 + 0.01],
                      key=lambda p: p[1])
    starts = line_pts
    assert len(starts) >= 2, "start line too short"
    # every track lattice point must be connected (no pinches narrower than a lattice step)
    s = set(lattice)
    seen = {starts[0]}
    q = deque([starts[0]])
    while q:
        x, y = q.popleft()
        for nb in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if nb in s and nb not in seen:
                seen.add(nb)
                q.append(nb)
    assert seen == s, "track has disconnected pockets"
    return {"area": area, "loop": pts, "starts": [starts[0], starts[2]] if level == 5 else (starts[:2] if len(starts) < 4 else starts[len(starts) // 2 - 1:len(starts) // 2 + 1]),
            "finish_x": round(mx), "line": line_pts, "lattice": lattice, "first_leg_dir": 1 if x1 > x0 else -1}


GAME_ORDER = ["dots", "ultimate", "maze", "fleet", "siege", "gravity",
              "hex", "loot", "sos", "racer", "raid", "speedrun"]

GENERATORS = {"dots": dots_boxes, "ultimate": ultimate, "maze": maze_race, "fleet": fleet,
              "siege": pixel_siege, "gravity": gravity, "hex": hex_board, "loot": loot_draft,
              "sos": sos, "racer": racer, "raid": boss_raid, "speedrun": speedrun}


# Seeds picked with find_seeds.py: simulated play on these boards is close to even for both players.
SEEDS = {
    ("maze", 1): 9102,
    ("maze", 2): 9200,
    ("maze", 3): 9329,
    ("maze", 4): 9403,
    ("maze", 5): 9510,
    ("siege", 1): 8101,
    ("siege", 2): 8210,
    ("siege", 3): 8302,
    ("siege", 4): 8400,
    ("siege", 5): 8509,
    ("loot", 1): 8107,
    ("loot", 2): 8206,
    ("loot", 3): 8301,
    ("loot", 4): 8422,
    ("loot", 5): 8514,
}


def all_games():
    out = []
    for lv in range(1, LEVELS + 1):
        for k, g in enumerate(GAME_ORDER):
            out.append((lv, g, GENERATORS[g](lv, SEEDS.get((g, lv), 7000 + lv * 100 + k))))
    return out


if __name__ == "__main__":
    gs = all_games()
    for lv, g, d in gs:
        info = ""
        if g == "maze":
            info = f"dist={d['dist']}"
        if g == "speedrun":
            info = f"limit={d['limit']} par={d['par']} shortest-route-coins={d['par_short']} coins={len(d['coins'])}"
        if g == "loot":
            info = f"perfect-play edge P1-P2={d['edge']}"
        if g == "raid":
            info = f"hp={d['hp']} found={d['sol_damage']} turns={d['turns']}"
        print(lv, g, info)
    print(len(gs), "games ok")

"""Pick seeds whose boards are close to even in simulated play. Usage: python find_seeds.py <maze|siege|loot>"""
import sys
g = sys.argv[1]
sys.argv = ["x", "200"]
import games as G
import simulate as S


def f(play, n):
    c = [play() for _ in range(n)]
    return [c.count(k) / n for k in "FSD"]


for lv in range(1, 6):
    best = None
    for seed in range(8000 + lv * 100, 8000 + lv * 100 + {"maze": 60, "siege": 22, "loot": 25}[g]):
        try:
            d = G.GENERATORS[g](lv, seed)
        except RuntimeError:
            continue
        if g == "maze":
            r = [f(S.maze(d, 0), 300)]
        elif g == "siege":
            r = [f(S.siege(d, 1), 80), f(S.siege(d, 0), 50)]
        else:
            r = [f(S.loot(d, "greedy"), 400), f(S.loot(d, "random"), 300)]
            if d["edge"] == 0:
                continue
        bad = max(abs(a - b) + .5 * dr for a, b, dr in r)
        if best is None or bad < best[0]:
            best = (bad, seed, r)
        if bad < .06:
            break
    print(f'    ("{g}", {lv}): {best[1]},  # {[[round(100 * v) for v in q] for q in best[2]]}', flush=True)

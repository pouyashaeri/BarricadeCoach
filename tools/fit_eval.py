# Fits how position features predict the winner, from data/raw/eval_data.jsonl (tools/selfplay_data.js).
# Prints, in "steps", how much a spare wall is worth in different kinds of positions.
import json, sys, numpy as np
from sklearn.linear_model import LogisticRegression
src = sys.argv[1] if len(sys.argv) > 1 else "data/raw/eval_data.jsonl"
rows = [json.loads(l) for l in open(src) if l.strip()]
d0 = np.array([r["d0"] for r in rows], float); d1 = np.array([r["d1"] for r in rows], float)
n0 = np.array([r["n0"] for r in rows], float); n1 = np.array([r["n1"] for r in rows], float)
t = np.array([r["t"] for r in rows]); ply = np.array([r["ply"] for r in rows], float)
y = np.array([r["r"] for r in rows]); keep = y != 0.5
print("positions", len(rows), "decisive", int(keep.sum()), "p0 winrate %.3f" % y[keep].mean())
lead = d1 - d0; tempo = np.where(t == 0, 1.0, -1.0); wd = n0 - n1
def fit(mask, cols, names):
    m = mask & keep
    X = np.column_stack(cols)[m]; clf = LogisticRegression(C=100, max_iter=2000).fit(X, (y[m] > 0.5).astype(int))
    return dict(zip(names, clf.coef_[0])), m.sum()
def report(label, mask):
    c, n = fit(mask, [lead, tempo, wd], ["lead", "tempo", "wall"])
    print("%-38s n=%6d  wall = %+.2f steps  tempo = %+.2f steps  (lead coef %.3f)" % (label, n, c["wall"] / c["lead"], c["tempo"] / c["lead"], c["lead"]))
everything = np.ones(len(y), bool)
report("all positions", everything)
report("p0 behind in the race (lead<0)", lead < 0)
report("p0 ahead in the race (lead>=0)", lead >= 0)
report("early (ply<=16)", ply <= 16)
report("mid (16<ply<=40)", (ply > 16) & (ply <= 40))
report("late (ply>40)", ply > 40)
report("both have many walls (>=6)", (n0 >= 6) & (n1 >= 6))
report("few walls (<=3 each)", (n0 <= 3) & (n1 <= 3))
report("big wall lead for p0 (n0-n1>=4)", wd >= 4)
report("big wall lead for p1 (n1-n0>=4)", wd <= -4)
# how does p0's win rate depend on lead and wall difference? (table)
print("\nP(p0 wins) by race lead (rows) and wall difference n0-n1 (columns)")
wb = [(-10, -5), (-4, -2), (-1, 1), (2, 4), (5, 10)]
print("lead\\wdiff " + " ".join("%8s" % ("%d..%d" % b) for b in wb))
for lo, hi in [(-12, -6), (-5, -3), (-2, -1), (0, 0), (1, 2), (3, 5), (6, 12)]:
    cells = []
    for a, b in wb:
        m = keep & (lead >= lo) & (lead <= hi) & (wd >= a) & (wd <= b)
        cells.append("%5.2f(%3d)" % (y[m].mean(), m.sum()) if m.sum() >= 15 else "    -    ")
    print("%3d..%-3d   " % (lo, hi) + " ".join(cells))

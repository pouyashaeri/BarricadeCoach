# 3. Engine experiments

> **Please cite.** If you use these results, tables, scripts or the puzzle set, cite the project and link to the GitHub page: <https://github.com/pouyashaeri/BarricadeCoach>. A ready-made citation is in [README.md](README.md#how-to-cite) and in [CITATION.cff](../CITATION.cff).

**Method.** Colour-swapped matches from seeded random openings, 100 ms per move, against the stock engine in `test/engine_v1.js` (`tools/match.js`, `tools/tune.sh`). With about 100 games the 95% interval is roughly +-70 Elo, so only large effects are visible.

| Change tested | Result (Elo vs stock) | Reading |
|---|---|---|
| wall weight 100 / 200 (stock 150) | -51 / -104 | worse |
| tempo bonus 10 / 60 (stock 30) | 0 / +14 | noise |
| wall candidate cut-offs larger / smaller | -7 / -14 | noise |
| late-move reduction from the 3rd / 5th / 8th wall | -35 / 0 / +26 | noise |
| convex lead term (+8 / -8 per step squared) | -134 / -512 | much worse |
| extra value for the first 3 walls in hand (+40 / -40) | -6 / -12 | noise |
| bonus for the side to move when both pawns are within 3 steps (+40 / -40) | +12 / +17 | noise |
| quiet wall candidates (walls extending an existing wall line, 2 / 4 added per node) | +35 (80 pairs), -15 (150 pairs) / -19 (150 pairs) | noise; pooled about 0 |
| 10x more thinking time (1 s vs 100 ms) | about +67 | modest gain |

## Findings

* The engine is close to a plateau: ten times more time buys only a modest gain, and simple weight or pruning changes do not register.
* The remaining headroom is in the evaluation (it counts path lengths and walls in hand, but not jump parity or how narrow a path is), not in raw search speed.

## A blind spot found from a real game

In a game the engine lost, the human built a line of walls (HE3, HC3, then HA3). HA3 blocks nothing on the opponent's current shortest path, and the engine only searches walls that do, so it never considered the move and played HC5, which lost about 5 steps (F4, F5 or HG5 would have held). With quiet candidates enabled the engine finds its own defence (HA5 restores the balance), but the 150-pair matches above show no overall strength gain, so the option (`engine.params.quiet`) stays off by default. Games the engine loses are collected and analysed with `tools/ingest_losses.js` (see [docs/WEEKLY_REVIEW.md](../docs/WEEKLY_REVIEW.md)).

## Property test

Mirroring the board left to right, or rotating it 180 degrees and swapping the players, must not change the engine's score.

| Check | Result |
|---|---|
| score unchanged under mirror and rotation | 0 differences in 120 comparisons |
| `choose()` always returns a legal move | passed |

**Reproduce:** `node tools/match.js` (see `tools/tune.sh`), `node test/symmetry.test.js`. The experiment switches are kept in `engine.params`, all off by default.

**Limits.** With intervals of about +-70 Elo, every row marked "noise" is consistent with no effect and also with a small one. These are negative results, not proofs that a change cannot help.

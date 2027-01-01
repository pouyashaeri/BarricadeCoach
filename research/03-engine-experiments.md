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
| cap on spare walls counted in the evaluation (3 / 4 / 5 / 6) | -213 / -213 / -57 / -23 (150 pairs each) | worse at 3 to 5, noise at 6; a flat cap is not the fix |
| 10x more thinking time (1 s vs 100 ms) | about +67 | modest gain |
| wall candidates from routes up to 3 steps longer ("plans"), all / only near existing walls | -73 / -89 (120 pairs) | worse: more candidates cost depth; also worse on the loss positions |
| eight tuning combinations (late-move reduction, tempo, endgame bonus, wall-use) | -71 to +10 (200 pairs) | noise or worse |
| 1/distance evaluation term (300 / 750 / 1200) | +32 / +22 / +31 | no gain beyond the speedup |
| exact pawn-race solver when no walls remain | +39 | no gain beyond the speedup |
| **faster search: one combined neighbour/blocked array, unrolled BFS** (1.7x nodes per second, identical moves) | **+45** (200 pairs, 100 ms), +26 (40 pairs, 1 s) | kept |
| second search for the opponent with quiet walls before committing ("verify") | -40 vs -29 without it, against a quiet-wall opponent | no effect; left off |
| **quiet wall candidates on by default** (6 per node, depth 2) on top of the faster search | +24 (600 games, 200 ms), +46 / +56 vs the original (400 games each) | small gain, kept; does not fix the loss positions |
| **repertoire of 8 opening deviations** built from the lost games (tools/build_book.js), used only at exact positions | 43.9% vs 24.2% on the same 66 loss positions (circular: built on them) | helps only when the same openings repeat; by about move 13 those games are already lost for every candidate move |

## Findings

* The engine is close to a plateau: ten times more time buys only a modest gain, and simple weight or pruning changes do not register.
* The remaining headroom is in the evaluation (it counts path lengths and walls in hand, but not jump parity or how narrow a path is), not in raw search speed.

## A blind spot found from a real game

In a game the engine lost, the human built a line of walls (HE3, HC3, then HA3). HA3 blocks nothing on the opponent's current shortest path, and the engine only searches walls that do, so it never considered the move and played HC5, which lost about 5 steps (F4, F5 or HG5 would have held). With quiet candidates enabled the engine finds its own defence (HA5 restores the balance), but the 150-pair matches above show no overall strength gain, so the option (`engine.params.quiet`) stays off by default. Games the engine loses are collected and analysed with `tools/ingest_losses.js` (see [docs/WEEKLY_REVIEW.md](../docs/WEEKLY_REVIEW.md)).

## What five more lost games showed

In five games the engine lost to one human (tools/ingest_losses.js, saved in `data/losses/games.txt`), the engine rated itself 3 to 6 steps ahead for a long stretch while losing the race. It held 6 to 8 spare walls against the human's 0 to 2, and the evaluation credits each spare wall with 1.5 steps, so a wall lead hid a deficit of 6 or 7 steps in path length. Four of the five games share the opening `E2 E8 E3 E7 E4 E6 HE3 D6`. A flat cap on counted walls (`engine.params.wallCap`) did not help (table above), so the fix needs a smarter measure, for example valuing a wall by how much path it can actually add. `tools/loss_suite.js` replays the positions from lost games against a strong opponent as a second check.

## Property test

Mirroring the board left to right, or rotating it 180 degrees and swapping the players, must not change the engine's score.

| Check | Result |
|---|---|
| score unchanged under mirror and rotation | 0 differences in 120 comparisons |
| `choose()` always returns a legal move | passed |

**Reproduce:** `node tools/match.js` (see `tools/tune.sh`), `node test/symmetry.test.js`. The experiment switches are kept in `engine.params`, all off by default.

**Limits.** With intervals of about +-70 Elo, every row marked "noise" is consistent with no effect and also with a small one. These are negative results, not proofs that a change cannot help.

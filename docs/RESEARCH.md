# Research notes

> The results are also collected as tables in the [research folder](../research/README.md). If you use them, please cite <https://github.com/pouyashaeri/BarricadeCoach>.

How the puzzle bank was built, what the experiments found, and how to rerun them. Everything here is reproducible with the
scripts in `tools/` and `test/`.

## 1. Small boards solved exactly (`tools/minigrid.js`)

The solver enumerates every reachable position on an N x N board with k walls each and solves it by retrograde analysis.
Results with best play from the normal start (pawns in the middle column, Blue moves first):

| Board | Walls each | Result | Winning first moves |
|---|---|---|---|
| 3x3 | 0, 1, 2 | Red (second) wins | none |
| 4x4 | 0, 1, 2, 3 | Blue (first) wins | only the single step forward |
| 5x5 | 0, 1 | Red wins | none |
| 6x6 | 0 | Blue wins | only the step forward |
| 7x7 | 0 | Red wins | none |
| 8x8 | 0 | Blue wins | only the step forward |
| 9x9 | 0 | Red wins | none |

What it says:

* **Parity decides the pure race.** On every even board the first player wins, on every odd board (including 9x9) the second
  player wins. The pawns meet in the middle with one empty square between them and whoever has to step next is jumped.
* **A wall on the first move is never right.** On 4x4 with up to 3 walls the only winning first move is the step forward.
  Every first-move wall loses, on every board size tested.
* The 9x9 game with 10 walls each is far too large to solve, but the pattern above and the engine's own numbers agree: the first
  player (Blue, the human in this app) starts a tempo behind in the pure race and has to use walls to flip the parity.

## 2. Opening explorer (`tools/openings.js`, `tools/mainline.js`)

`tools/openings.js` scores every legal first move of Blue against every reply of Red (about 17,000 positions, depth 5,
results in `data/openings.json`). `tools/mainline.js` follows the engine's main line and scores *every* legal move at each step.

* Of 131 legal first moves, only **E2** is good (+0.7 steps). **D1** and **F1** cost one tempo (-0.3). Every one of the 128
  walls costs about 2.5 steps relative to E2 and Red answers E8.
* Main line `E2 E8 E3 E7 E4 E6`: after Blue's second step the position is already a tempo-fight. From ply 5 on, 111 of the 132
  legal moves look equal (-0.3), meaning the search cannot yet tell a useful wall from a waste of time. After `E5` (stepping next
  to the Red pawn) Red jumps with `E4` and is +1.8 steps up at ply 8.
* Practical rules that follow: step forward on move one; do not step next to the opposing pawn on a board where it can jump you;
  a wall placed before the pawns meet must change the jump parity or it only loses time.

## 3. Engine experiments (`tools/match.js`, `tools/tune.sh`)

Colour-swapped matches from seeded random openings, 100 ms per move, against the stock engine in `test/engine_v1.js`. With
about 100 games the 95% interval is roughly +-70 Elo, so only large effects are visible.

| Change | Result |
|---|---|
| wall weight 100 / 200 (stock 150) | -51 / -104 Elo |
| tempo bonus 10 / 60 (stock 30) | 0 / +14, noise |
| wall candidate cut-offs larger or smaller | -7 / -14, noise |
| late-move reduction from the 3rd / 5th / 8th wall | -35 / 0 / +26, noise |
| convex lead term (+8 / -8 per step squared) | -134 / -512 Elo |
| extra value for the first 3 walls in hand (+40 / -40) | -6 / -12, noise |
| bonus for the side to move when both pawns are within 3 steps (+40 / -40) | +12 / +17, noise |
| quiet wall candidates (walls extending an existing wall line, 2 / 4 added per node) | +35 (80 pairs), -15 (150 pairs) / -19 (150 pairs) | noise; pooled about 0 |
| cap on spare walls counted in the evaluation (3 / 4 / 5 / 6) | -213 / -213 / -57 / -23 (150 pairs each) | worse at 3 to 5, noise at 6; a flat cap is not the fix |
| 10x more thinking time (1 s vs 100 ms) | about +67 Elo |

The engine is close to a plateau: ten times more time buys only a modest gain, and simple weight or pruning changes do not
register. The remaining headroom is in the evaluation (it counts path lengths and walls in hand but knows nothing about jump
parity or how narrow a path is), not in raw search speed. The switches are kept in `engine.params` (all off by default) so the
experiments can be repeated.

## 4. Property tests (`test/symmetry.test.js`)

Mirroring the board left to right, or rotating it 180 degrees and swapping the players, must not change the engine's score. This
is checked on random positions reached by random play, and `choose()` must always return a legal move. Result: 0 differences in
120 comparisons.

## 5. Puzzle bank (`tools/mine.js`, `tools/endgames.js`, `tools/build_puzzles.js`)

* `mine.js` plays many self-play games from varied starts (pawn-only, wall races, edge walls, centre walls, walls in front of a
  pawn, plus random race positions) and records the exact value of every root move at depth 5.
* `endgames.js` builds random mazes with both players out of walls and uses the exact retrograde solver, so every accepted
  answer is proven. Positions where the obvious shortest-path move loses are kept first.
* `build_puzzles.js` classifies each position (jump, efficient wall, only defence, master tactic, forced win, endgame), keeps
  Blue-to-move orientation, removes mirror-image duplicates and writes `puzzles-data.js`.

`node test/puzzles.test.js` checks every position is legal, every accepted answer is legal, and re-verifies endgame answers
against the solver.

To regenerate: `node tools/mine.js 20 7 data/raw/mined.jsonl 5`, `node tools/endgames.js 5`, then
`node tools/build_puzzles.js 2500 data/raw/mined*.jsonl data/raw/end*.jsonl`.


## 6. How far behind is too far? (`tools/threshold.js`, `tools/thresholds.js`)

2,376 openings were generated in which the player (Blue) plays a random share of weak moves and the engine plays Red. Every position was
scored by the engine (100 = one step, Blue's view) and then played to the end twice: with equal thinking time, and with the player at 25 ms
against 250 ms, a clearly weaker player against a stronger one. Full tables are in [THRESHOLDS.md](THRESHOLDS.md).

| Behind by | Equal engines win back | Against a stronger engine |
|---|---:|---:|
| 0.2 to 0.8 steps | 76% | 69% |
| 0.8 to 1.5 steps | 63% | 49% |
| 1.5 to 2.2 steps | 51% | 17% |
| 2.2 to 3 steps | 58% | 19% |
| 3 to 4 steps | 36% | 18% |
| 4 to 5 steps | 41% | 12% |
| more than 5 steps | 18% | 8% |

What it says:

* **The practical threshold is about 1.5 steps.** Against a stronger opponent the win-back rate falls from about half at 0.8 to 1.5 steps
  behind to under a fifth from 1.5 steps on, and to about one in ten from 4 steps.
* **Equal engines come back far more often.** A perfect-ish player recovers from 2 to 5 steps behind a third to a half of the time. Weak
  openings are therefore rarely hopeless in theory, but they are against a stronger opponent. This corrects an earlier guess that
  3 steps behind is almost always lost.
* **The score includes walls in hand.** A deficit of a few steps in the first moves is often spent walls, not a worse position, which is why
  early positions (8 plies or fewer) recover more often than later ones at the same score.
* Caveats: the score is the engine's own depth-6 judgement, thinking time is a crude stand-in for human skill, and each band has a sampling
  error of about 7 percentage points overall (more in the thinly filled bands).

The coach uses these numbers in its mistake warnings and the Strategy tab shows the same table.

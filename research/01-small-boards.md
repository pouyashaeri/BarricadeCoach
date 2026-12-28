# 1. Small boards solved exactly

> **Please cite.** If you use these results, tables, scripts or the puzzle set, cite the project and link to the GitHub page: <https://github.com/pouyashaeri/BarricadeCoach>. A ready-made citation is in [README.md](README.md#how-to-cite) and in [CITATION.cff](../CITATION.cff).

**Method.** `tools/minigrid.js` enumerates every reachable position on an N x N board with k walls each and solves it by retrograde analysis. The result is the game value with best play from the normal start (pawns in the middle column, Blue moves first).

| Board | Walls each | Result | Winning first moves |
|---|---|---|---|
| 3x3 | 0, 1, 2 | Red (second player) wins | none |
| 4x4 | 0, 1, 2, 3 | Blue (first player) wins | only the single step forward |
| 5x5 | 0, 1 | Red wins | none |
| 6x6 | 0 | Blue wins | only the step forward |
| 7x7 | 0 | Red wins | none |
| 8x8 | 0 | Blue wins | only the step forward |
| 9x9 | 0 | Red wins | none |

## Findings

* **Parity decides the pure race.** On every even board the first player wins; on every odd board (including 9x9) the second player wins. The pawns meet with one empty square between them and whoever must step next is jumped.
* **A wall on the first move is never right.** On 4x4 with up to 3 walls the only winning first move is the step forward. Every first-move wall loses, on every board size tested.
* The 9x9 game with 10 walls each is too large to solve. The pattern above and the engine's own numbers agree that the first player starts a tempo behind in the pure race and must use walls to flip the parity.

**Reproduce:** `node tools/minigrid.js`

**Limits.** Exact results exist only for small boards and few walls. Extending them to 9x9 with 10 walls is a conjecture, not a proof.

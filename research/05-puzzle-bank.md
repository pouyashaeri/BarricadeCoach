# 5. Puzzle bank

> **Please cite.** If you use these results, tables, scripts or the puzzle set, cite the project and link to the GitHub page: <https://github.com/pouyashaeri/BarricadeCoach>. A ready-made citation is in [README.md](README.md#how-to-cite) and in [CITATION.cff](../CITATION.cff).

**Method.** Positions come from engine self-play (`tools/mine.js`, exact value of every root move at depth 5) and from random mazes with both players out of walls, solved exactly by retrograde analysis (`tools/endgames.js`, so every accepted answer is proven). `tools/build_puzzles.js` classifies each position, keeps Blue-to-move orientation, removes mirror-image duplicates and writes `puzzles-data.js`.

## Composition

| Level | Theme | Puzzles | How the answer was obtained |
|---:|---|---:|---|
| 1 | Jump | 200 | engine, depth 5 |
| 2 | Efficient wall | 1,975 | engine, depth 5 |
| 3 | Only defence | 321 | engine, depth 5 |
| 5 | Master tactic | 2,569 | engine, depth 5 |
| 6 | Endgame (no walls left) | 3,000 | exact solver, proven |
| 7 | Forced win | 187 | engine, depth 5 |
| | **Generated total** | **8,252** | |
| | Hand-made (in `index.html`) | 12 | by hand |
| | **All puzzles in the app** | **8,264** | |

Row format in `puzzles-data.js`: `[level, theme, bluePawn, redPawn, blueWalls, redWalls, "walls", "accepted moves", f1, f2, f3, f4]`.

## Checks

`node test/puzzles.test.js` checks that every position is legal, every accepted answer is legal, and that endgame answers match the exact solver. `tools/verify_puzzles.js` re-checks engine-found answers at depth 8; 954 of them remain unverified at that depth.

**Reproduce:** `node tools/mine.js 20 7 data/raw/mined.jsonl 5`, `node tools/endgames.js 5`, `node tools/build_puzzles.js 2500 data/raw/mined*.jsonl data/raw/end*.jsonl`.

**Limits.** Only the 3,000 endgame puzzles carry proofs. The others are the engine's depth-5 preference, so an accepted answer is a strong move, not always the only good one.

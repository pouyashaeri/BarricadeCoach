# 2. Opening explorer

> **Please cite.** If you use these results, tables, scripts or the puzzle set, cite the project and link to the GitHub page: <https://github.com/pouyashaeri/BarricadeCoach>. A ready-made citation is in [README.md](README.md#how-to-cite) and in [CITATION.cff](../CITATION.cff).

**Method.** `tools/openings.js` scores every legal first move of Blue against every reply of Red: about 17,000 positions at search depth 5 (results in `data/openings.json`). `tools/mainline.js` follows the engine's main line and scores every legal move at each step. Scores are in steps from Blue's point of view (positive is good for Blue).

## First moves (Blue)

| Move type | Count | Score vs best |
|---|---:|---|
| E2 (step forward) | 1 | +0.7 steps, the only good move |
| D1, F1 (sideways) | 2 | cost one tempo (-0.3) |
| Any wall | 128 | about 2.5 steps worse than E2; Red answers E8 |
| Total legal | 131 | |

## Main line: E2 E8 E3 E7 E4 E6

| Ply | Observation |
|---|---|
| after Blue's 2nd step | already a tempo fight |
| from ply 5 | 111 of 132 legal moves look equal (-0.3): the search cannot tell a useful wall from a wasted one |
| after E5 (stepping next to the Red pawn) | Red jumps with E4 and is +1.8 steps ahead at ply 8 |

## Practical rules that follow

1. Step forward on move one.
2. Do not step next to the opposing pawn where it can jump you.
3. A wall placed before the pawns meet must change the jump parity, or it only loses time.

**Reproduce:** `node tools/openings.js`, `node tools/mainline.js`

**Limits.** Depth-5 engine scores, not proofs. The numbers describe this engine's evaluation.

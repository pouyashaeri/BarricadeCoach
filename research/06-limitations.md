# 6. Limitations

> **Please cite.** If you use these results, tables, scripts or the puzzle set, cite the project and link to the GitHub page: <https://github.com/pouyashaeri/BarricadeCoach>. A ready-made citation is in [README.md](README.md#how-to-cite) and in [CITATION.cff](../CITATION.cff).

These results come from engineering experiments, not a peer-reviewed study. Please keep the following in mind when using or citing them.

1. **One engine.** All the games are the same engine playing itself. The tables describe this engine, not human play and not Quoridor in general.
2. **Engine units.** "Steps" are the engine's score divided by 100, not a standard measure of advantage.
3. **Depth.** Scores are depth 5 to 7 judgements, not proofs. Only the small-board results (file 1) and the 3,000 endgame puzzles (file 5) are exact.
4. **Generated openings.** In the recovery study Blue's weak moves are random, so the starting positions are not like the mistakes people really make.
5. **Strength is a stand-in.** Thinking time (25 ms against 250 ms) is a crude stand-in for human skill.
6. **Sampling error.** Each band in file 4 has an error of about +-7 percentage points overall, and more in thin bands. No formal confidence intervals are reported.
7. **Small effects.** The engine experiments (file 3) can only see large effects: with about 100 games the interval is roughly +-70 Elo.
8. **No literature review yet.** I have not checked whether any of these findings are already known from earlier Quoridor work.
9. **No user study.** The coaching messages and mistake tiers (Inaccuracy 120, Mistake 250, Blunder 450) have not been tested with human learners.

Corrections and replications are welcome: open an issue on <https://github.com/pouyashaeri/BarricadeCoach>.

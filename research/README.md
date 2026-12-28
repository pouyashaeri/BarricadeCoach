# Barricade Coach: research data

Results from studying a Quoridor-style game (9x9 board, 10 walls each) with the engine built for [Barricade Coach](https://github.com/pouyashaeri/BarricadeCoach). Everything here is reproducible with the scripts in [`tools/`](../tools) and [`test/`](../test). Each file below is a self-contained set of tables with its method and its limits.

> **Please cite the GitHub page.** If you use any table, finding, script or the puzzle set in a paper, thesis, course material or talk, please cite the project and link to <https://github.com/pouyashaeri/BarricadeCoach>. See [How to cite](#how-to-cite).

| File | What it contains |
|---|---|
| [01-small-boards.md](01-small-boards.md) | Small boards solved exactly: who wins with best play, and the parity rule |
| [02-openings.md](02-openings.md) | Every first move scored; the engine's main line |
| [03-engine-experiments.md](03-engine-experiments.md) | Engine changes tested by colour-swapped matches, with Elo results |
| [04-recovery-thresholds.md](04-recovery-thresholds.md) | How often the side that is behind still wins, by deficit (2,376 games) |
| [05-puzzle-bank.md](05-puzzle-bank.md) | The 8,264-position puzzle set: how it was built and its composition |
| [06-limitations.md](06-limitations.md) | What these results do and do not show |

## How to cite

**APA**

> Shaeri, P. (2026). *Barricade Coach: a Quoridor-style game with an AI coach, and research data* [Computer software and dataset]. GitHub. https://github.com/pouyashaeri/BarricadeCoach

**BibTeX**

```bibtex
@software{shaeri_barricade_coach_2026,
  author  = {Shaeri, Pouya},
  title   = {Barricade Coach: a Quoridor-style game with an AI coach, and research data},
  year    = {2026},
  url     = {https://github.com/pouyashaeri/BarricadeCoach},
  license = {MIT}
}
```

GitHub also shows a "Cite this repository" button, generated from [CITATION.cff](../CITATION.cff).

If you cite one specific table, name the file (for example "research/04-recovery-thresholds.md") and the commit you used.

## Status

These are engineering experiments, not peer-reviewed research. They come from one engine playing itself, so read [06-limitations.md](06-limitations.md) before relying on a number.

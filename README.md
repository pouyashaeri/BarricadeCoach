<div align="center">

<img src="docs/img/hero.svg" alt="Barricade Coach" width="100%">

### A neon wall-and-pawn race game with an engine that fights back, and a coach that tells you why you lost a step.

[![Play it now](https://img.shields.io/badge/▶_PLAY_NOW-27e6ff?style=for-the-badge&labelColor=03070d)](https://pouyashaeri.github.io/BarricadeCoach/)
[![Star on GitHub](https://img.shields.io/github/stars/pouyashaeri/BarricadeCoach?style=for-the-badge&logo=github&label=STAR&color=e8c36a&labelColor=03070d)](https://github.com/pouyashaeri/BarricadeCoach)
[![License: MIT](https://img.shields.io/badge/license-MIT-4dff8a?style=for-the-badge&labelColor=03070d)](LICENSE)
[![Puzzles](https://img.shields.io/badge/puzzles-8%2C252-ff5148?style=for-the-badge&labelColor=03070d)](docs/RESEARCH.md)

**If you enjoy it, please [⭐ star the repo](https://github.com/pouyashaeri/BarricadeCoach). It is the best way to help other players find it.**

</div>

---

## What it is

Barricade Coach is a Quoridor-style board game that runs entirely in your browser. Race your pawn to the far side of a 9×9 board, and use ten walls to slow your opponent down without trapping yourself. It has no install, no build, no account and no tracking.

<div align="center">
<img src="docs/img/showcase.png" alt="Screenshots: the neon board, a theme variation, the win banner and a puzzle" width="100%">
</div>

## Highlights

| | |
|---|---|
| **A real opponent** | An alpha-beta search engine with a transposition table and an exact endgame solver. Four difficulty levels up to *Unbeatable*. |
| **8,252 puzzles** | Seven levels, from jump timing to forced wins. 3,000 are endgames solved exactly, so every accepted answer is *proven*. |
| **A coach that explains** | Every move is graded (inaccuracy, mistake, blunder), and the coach says *what kind* of mistake it was and how often players came back from there. |
| **Play either side** | Choose **Play as Red** in Settings and you move second, which is the side with the edge on the boards that can be solved exactly. |
| **Lessons and strategy** | Guided games that warn you when you leave the plan, plus a Strategy tab on parity, tempo and the meeting rule. |
| **Neon look** | A Tron-style board with ten colour themes that retint the whole UI, a win banner, and smooth animations that you can switch off. |
| **Works anywhere** | One HTML file and a script. Installable as an app on a phone, works offline. |

## Play

**Online:** https://pouyashaeri.github.io/BarricadeCoach/

**Locally:** open `index.html` in a browser, or serve the folder:

```
python -m http.server 8080
```

Each turn you move one square, jump over the other pawn, or drop a wall. Walls cannot cross, overlap, or fully block a pawn in. Blue starts at the bottom and races to the top row.

## What the research found

The engine was used to study the game itself. All results are collected as tables in the [research folder](research/README.md), with the scripts to reproduce them. **If you use them, please cite this GitHub page** (see [how to cite](research/README.md#how-to-cite)). The longer notes are in [docs/RESEARCH.md](docs/RESEARCH.md).

- **Parity decides the pure race.** Solved exactly, the second player wins every odd board (3×3, 5×5, 7×7, 9×9 without walls) and the first player wins every even board. The first player starts a tempo behind on 9×9, so walls are how you flip it.
- **A wall on move one is never right.** Of 131 legal first moves only the central step keeps you level.
- **How far behind is too far?** In 2,376 engine games from weak openings, a player about 1.5 steps behind still won half the time against a stronger opponent, but from 1.5 steps on that falls under a fifth, and to about one in ten from 4 steps. Equal-strength engines come back much more often. See [docs/THRESHOLDS.md](docs/THRESHOLDS.md).
- **The engine is on a plateau.** About a dozen tuning experiments made no measurable difference, and ten times more thinking time is worth only about 67 Elo. The limit is the evaluation, not the search.

## Tests

```
npm test
```

- `test/rules.test.js` checks the rules against a second, separate implementation.
- `test/search.test.js` checks the AI always plays legal moves and finds must-win moves.
- `test/puzzles.test.js` checks every generated puzzle is legal and re-verifies the endgames against the exact solver.
- `test/symmetry.test.js` checks the engine scores a position the same when it is mirrored or the colours are swapped.
- `node test/arena.js` plays two engine versions against each other.

## Project layout

```
index.html        the whole app: UI, coach, lessons, board
engine.js         search, evaluation and the exact endgame solver
puzzles-data.js   the generated puzzle bank
tools/            mining, solving, arena and threshold scripts
docs/             research notes, scenario tables and thresholds
```

## About the author

Built by **Pouya** ([@pouyashaeri](https://github.com/pouyashaeri)).

I run a nerd club where we build AI apps, mostly for fun, and this is one of them. My PhD work is 3D modeling, shadow casting, and physics-based calculation of how hot a place feels, so my GitHub commits became **Commit City**: every day is a lot in a little city, 1-2 commits grow a tree, 3-5 a shade structure, 6+ a building, and a real sun casts ray-traced shadows over a heat map. A busy week literally builds shade.

If Barricade Coach helped your game, **[⭐ star it on GitHub](https://github.com/pouyashaeri/BarricadeCoach)**.

## Privacy

The app runs entirely in your browser. It has no accounts, no analytics and makes no network requests. Your settings (theme, difficulty, thinking time, side, animations) stay in your browser's local storage on your own device and are never sent anywhere.

## License and credits

The code is released under the [MIT License](LICENSE). The Inter font is bundled under the SIL Open Font License 1.1, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Barricade Coach is an independent project. The rules it uses are those of a classic abstract strategy game, and game rules are not protected by copyright. It is not affiliated with, endorsed by, or sponsored by the publisher of any commercial edition of that game, and "Quoridor" is a trademark of its owner.

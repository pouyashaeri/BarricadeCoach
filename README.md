# Barricade Coach

A Quoridor-style board game you play against an AI, with puzzles and lessons to get better at it.

## Nerd club

I run a nerd club. We build AI apps, mostly for fun, and this is one of them.

A taste of what I'm into: my PhD work is 3D modeling, shadow casting, and physics-based calculation of how hot a place feels. So my GitHub commits became **Commit City**. Every day is a lot in a little city (26 weeks across, Mon to Sun down):

- 1-2 commits: a tree
- 3-5 commits: a shade structure
- 6+ commits: a building

A real sun crosses the sky, everything casts ray-traced shadows, and the ground lights up as a heat map. A busy week literally builds shade. Yes, my commit history is now a tiny urban-heat experiment.

## Play

Open `index.html` in a browser. No install, no build.

Blue (you) starts at the bottom and races to the top row. Each turn you either move a square, jump over the other pawn, or drop a wall. Walls can't cross, overlap, or fully block a pawn in.

## The AI

The old search was slow and picked moves by gut feel, so I rewrote it. It now looks several moves ahead, remembers positions it has already seen, and knows about jumps when it counts steps to the goal. The best thing I found by testing: hold on to your walls. Spending them early loses the race.

It is a strong engine, not a solved one. Nobody can prove a Quoridor AI is unbeatable, the game is too big. What I can say is that in matches at equal thinking time it beat my first version 52 games to 8.

## Puzzles

The Puzzles tab has thousands of positions in seven levels. Levels 1 to 4 are the hand-written lessons and your own games. Levels 5 to 7
are generated: master tactics found by the engine, endgames with no walls left that are solved exactly (so every accepted answer is proven),
and forced wins. See [docs/RESEARCH.md](docs/RESEARCH.md) for how they are made and what the experiments found.

The coach also watches your moves in Play mode. If a move gives up a lot of ground, or an early position is already very hard against the
engine, it tells you.

## Tests

```
npm test
```

- `test/rules.test.js` checks the rules against a second, separate implementation.
- `test/search.test.js` checks the AI always plays legal moves and handles a few must-win spots.
- `test/puzzles.test.js` checks every generated puzzle is legal and re-verifies the endgames against the exact solver.
- `test/symmetry.test.js` checks the engine scores a position the same when it is mirrored or the colours are swapped.
- `node test/arena.js` plays two engine versions against each other.

## Privacy

The app runs entirely in your browser. It has no accounts, no analytics and makes no network requests. Your settings (theme, default difficulty, thinking time, animations) are kept in your browser's local storage on your own device and are never sent anywhere.

## License and credits

The code is released under the [MIT License](LICENSE). The Inter font is bundled under the SIL Open Font License 1.1, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Barricade Coach is an independent project. The rules it uses are those of a classic abstract strategy game, and game rules are not protected by copyright. It is not affiliated with, endorsed by, or sponsored by the publisher of any commercial edition of that game, and "Quoridor" is a trademark of its owner.

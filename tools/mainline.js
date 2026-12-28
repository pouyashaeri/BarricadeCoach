// Follows the engine's main line from the start and, at every move, scores EVERY legal move (not just the engine's
// candidates). Shows how many moves are fine, how many lose a step or more, and which kinds of walls are fatal.
//   node tools/mainline.js [plies=10] [depth=5]
const { E } = require("./pos.js");
const plies = +(process.argv[2] || 10), depth = +(process.argv[3] || 5);
let s = E.fresh(), turn = 0;
const name = a => typeof a === "number" ? E.name(a) : a;
const out = [];
for (let k = 0; k < plies; k++) {
  const legal = E.moves(s, turn).concat(E.walls.filter(w => typeof E.play(s, turn, w) !== "string"));
  const scored = legal.map(m => { const z = E.play(s, turn, m); return [m, -E.think(z, 1 - turn, 2000, depth).score] });
  scored.sort((a, b) => b[1] - a[1]);
  const best = scored[0][1], within = d => scored.filter(x => x[1] >= best - d).length;
  const pawnBest = scored.find(x => typeof x[0] === "number");
  out.push({ ply: k + 1, side: turn ? "Red" : "Blue", best: name(scored[0][0]), bestScore: best, legal: legal.length,
    fine: within(50), minor: within(150) - within(50), bad: legal.length - within(150),
    worstPawn: name(scored.filter(x => typeof x[0] === "number").slice(-1)[0][0]), pawnBest: name(pawnBest[0]) });
  console.log(`ply ${k + 1} ${turn ? "Red " : "Blue"}: best ${name(scored[0][0]).padEnd(4)} (${best}), ${within(50)} moves within half a step, ${within(150) - within(50)} within 1.5 steps, ${legal.length - within(150)} worse of ${legal.length}; top: ${scored.slice(0, 5).map(x => name(x[0]) + ":" + x[1]).join(" ")}`);
  s = E.play(s, turn, scored[0][0]); turn = 1 - turn;
}

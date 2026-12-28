// Property tests: the engine must not care about left/right mirroring or which colour sits where,
// and must always return a legal move from odd positions reached by random play.
const { E, build, mirror, flip, randomPosition, seedRandom, key } = require("../tools/pos.js");
seedRandom(20260101);
const N = +(process.env.N || 60), DEPTH = +(process.env.DEPTH || 3);
let bad = 0, soft = 0;
const score = (s, t) => E.think(s, t, 1e9, DEPTH).score;
for (let k = 0; k < N; k++) {
  const rp = randomPosition(4 + (k % 24), 0.2 + (k % 5) * 0.1), turn = rp.turn;
  const s = build(rp.s.p, rp.s.n, rp.s.w); // clean history, so repetition rules do not differ between copies
  if (E.moves(s, turn).some(a => E.goal(a, turn))) continue;
  const base = score(s, turn);
  const m = score(mirror(s), turn);
  const f = score(flip(s), 1 - turn);
  if (m !== base) { soft++; console.log("MIRROR mismatch", base, m, key(s, turn)); }
  if (f !== base) { soft++; console.log("FLIP mismatch", base, f, key(s, turn)); }
  // legality of what choose() returns
  const r = E.choose(s, turn, 40, 3), z = typeof r.a === "number" ? (E.moves(s, turn).includes(r.a) ? E.play(s, turn, r.a) : "illegal pawn move") : E.play(s, turn, r.a);
  if (typeof z === "string") { bad++; console.log("ILLEGAL choice", r.a, z, key(s, turn)); }
}
// Different move ordering after a mirror can change which equal-looking walls survive pruning, so a few score
// differences are expected. Illegal moves are never acceptable, and large asymmetry means a bug.
const rate = soft / (2 * N);
console.log((bad ? bad + " illegal choices; " : "") + "symmetry: " + soft + " score differences in " + 2 * N + " comparisons (" + (rate * 100).toFixed(1) + "%)");
process.exit(bad || soft > 0 ? 1 : 0);

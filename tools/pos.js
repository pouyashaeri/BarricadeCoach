// Shared helpers for the research tools: building positions, symmetries, random positions.
const engine = require("../engine.js");
const E = engine();
const L = "ABCDEFGHI";

// state from plain data: p = [bluePawn, redPawn] (0..80), n = walls left, w = wall names
function build(p, n, w = []) {
  let s = E.fresh();
  s.n = [20, 20]; s.p = p.slice();
  for (const x of w) { const z = E.play(s, 0, x); if (typeof z === "string") throw Error("bad wall " + x + ": " + z); s = z; }
  s.p = p.slice(); s.n = n.slice(); s.h = s.p.map(q => [q]); delete s.d;
  return s;
}
const data = s => ({ p: s.p.slice(), n: s.n.slice(), w: s.w.slice() });

// left-right mirror
const mx = q => (q % 9 === 8 - 0 ? q : 0) && 0;
const mirrorCell = q => Math.floor(q / 9) * 9 + (8 - (q % 9));
const mirrorWall = w => w[0] + L[7 - L.indexOf(w[1])] + w[2];
function mirror(s) { return build(s.p.map(mirrorCell), s.n, s.w.map(mirrorWall)); }
// 180 degree turn with the two players swapped: the same game seen from the other side
const rotCell = q => 80 - q;
const rotWall = w => w[0] + L[7 - L.indexOf(w[1])] + (9 - +w[2]);
function flip(s) { return build([rotCell(s.p[1]), rotCell(s.p[0])], [s.n[1], s.n[0]], s.w.map(rotWall)); }

let seed = 123456789;
function seedRandom(x) { seed = x >>> 0 || 1; }
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];

// a random legal position reached by random play: wallBias is the chance a turn places a wall
function randomPosition(plies, wallBias = 0.35) {
  let s = E.fresh(), turn = 0;
  for (let k = 0; k < plies; k++) {
    const mv = E.moves(s, turn);
    if (mv.some(a => E.goal(a, turn))) break;
    let a = pick(mv);
    if (s.n[turn] && rnd() < wallBias) {
      const ws = E.walls.filter(x => typeof E.play(s, turn, x) !== "string");
      if (ws.length) a = pick(ws);
    }
    s = E.play(s, turn, a); turn = 1 - turn;
  }
  return { s, turn };
}
const key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
module.exports = { E, L, build, data, mirror, flip, mirrorCell, rotCell, randomPosition, seedRandom, rnd, pick, key };

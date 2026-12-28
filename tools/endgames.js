// Exactly solved wall-less endgames: random mazes, both players out of walls. The retrograde solver in the engine
// gives a proven result, so every accepted answer here is certain, not an estimate.
//   node tools/endgames.js [minutes=3] [out=data/raw/endgames.jsonl] [seed]
const fs = require("fs");
const { E, L, rnd, pick, seedRandom } = require("./pos.js");
const [, , mins = "3", out = "data/raw/endgames.jsonl", sd = String(Date.now() % 100000)] = process.argv;
seedRandom(+sd);
const end = Date.now() + mins * 60000, fd = fs.openSync(out, "a");
let kept = 0, tried = 0;
while (Date.now() < end) {
  tried++;
  let s = E.fresh(); s.n = [30, 30];
  const target = 3 + Math.floor(rnd() * 17), mazeStyle = pick(["scatter", "lines", "pockets"]);
  const ws = [];
  for (let k = 0, guard = 0; k < target && guard < 200; guard++) {
    let w = pick(E.walls);
    if (mazeStyle === "lines" && ws.length) { // continue next to an earlier wall to build longer barriers
      const q = pick(ws), c = "ABCDEFGH".indexOf(q[1]), r = +q[2];
      const nc = Math.max(0, Math.min(7, c + (q[0] === "H" ? pick([-2, 2]) : 0))), nr = Math.max(1, Math.min(8, r + (q[0] === "V" ? pick([-2, 2]) : 0)));
      w = q[0] + "ABCDEFGH"[nc] + nr;
    }
    const z = E.play(s, k & 1, w);
    if (typeof z === "string") continue;
    s = z; ws.push(w); k++;
  }
  s.n = [0, 0];
  const a = Math.floor(rnd() * 81), b = Math.floor(rnd() * 81);
  if (a === b || E.goal(a, 0) || E.goal(b, 1)) continue;
  s.p = [a, b]; s.h = s.p.map(q => [q]); delete s.d;
  if (E.dist(s, 0) >= 99 || E.dist(s, 1) >= 99) continue;
  const { v, d } = E.solve(s.g), k0 = a * 81 + b;
  if (v[k0] !== 1) continue; // only positions that Blue (to move) wins
  const mv = E.moves(s, 0), win = [];
  for (const m of mv) {
    if (E.goal(m, 0)) { win.push(m); continue }
    if (v[6561 + b * 81 + m] === -1) win.push(m);
  }
  if (!win.length || win.length > 2) continue;
  if (win.length === 2 && E.distances(s)[0] && false) continue;
  const dist = E.distances(s)[0], naive = mv.slice().sort((x, y) => dist[x] - dist[y])[0];
  const rec = { kind: "end", p: s.p, n: s.n, w: s.w, t: 0, d: d[k0], win: win.map(m => m), nm: mv.length, greedy: win.includes(naive), maze: mazeStyle };
  fs.writeSync(fd, JSON.stringify(rec) + "\n"); kept++;
}
console.log(`kept ${kept} of ${tried} tries`);

// Position miner: plays many varied self-play games and analyzes sampled positions with the engine.
//   node tools/mine.js [minutes=10] [workers=7] [out=data/raw/mined.jsonl] [depth=4]
// Each analyzed position is written as one JSON line with the exact (full window) value of every root move.
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs"), path = require("path");

if (isMainThread) {
  const [, , mins = "10", nw = "7", out = "data/raw/mined.jsonl", depth = "4"] = process.argv;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const fd = fs.openSync(out, "a");
  let count = 0, games = 0;
  const end = Date.now() + mins * 60000;
  const base = Date.now() % 100000;
  for (let w = 0; w < +nw; w++) {
    const wk = new Worker(__filename, { workerData: { id: w, seed: base * 17 + w * 7919, end, depth: +depth } });
    wk.on("message", m => { if (m.rec) { fs.writeSync(fd, JSON.stringify(m.rec) + "\n"); count++ } if (m.game) games++ });
    wk.on("exit", () => { if (--left === 0) { console.log(`done: ${count} positions from ${games} games -> ${out}`); fs.closeSync(fd) } });
  }
  var left = +nw;
  setInterval(() => process.stdout.write(`\r${count} positions, ${games} games   `), 5000).unref();
} else {
  const { E, L, rnd, pick, seedRandom } = require("./pos.js");
  const { id, end, depth, seed } = workerData;
  seedRandom(seed);
  const wallName = c => ((c >> 6) ? "V" : "H") + L[c & 7] + (((c >> 3) & 7) + 1);
  const code = m => m < 100 ? m : wallName(m - 100);
  const SCEN = ["pawn", "mixed", "edge", "center", "front", "wallrace"];
  // choose a random wall for a scenario, or null
  function sampleWall(s, t, scen) {
    const ws = E.walls.filter(w => typeof E.play(s, t, w) !== "string");
    if (!ws.length) return null;
    const col = w => L.indexOf(w[1]), row = w => +w[2] - 1;
    let pool = ws;
    if (scen === "edge") pool = ws.filter(w => col(w) <= 1 || col(w) >= 6) || ws;
    if (scen === "center") pool = ws.filter(w => col(w) >= 2 && col(w) <= 5 && row(w) >= 2 && row(w) <= 5);
    if (scen === "front") { // right in front of a pawn
      const o = 1 - t, ox = E.x(s.p[o]), oy = E.y(s.p[o]);
      pool = ws.filter(w => Math.abs(col(w) - ox) <= 1 && Math.abs(row(w) - oy) <= 1);
    }
    return pick(pool.length ? pool : ws);
  }
  function startPosition() {
    const scen = pick(SCEN), plies = Math.floor(rnd() * 9);
    let s = E.fresh(), turn = 0;
    for (let k = 0; k < plies; k++) {
      const mv = E.moves(s, turn);
      if (mv.some(a => E.goal(a, turn))) break;
      let a = pick(mv);
      const pw = scen === "pawn" ? 0 : scen === "wallrace" ? 0.7 : 0.35;
      if (s.n[turn] && rnd() < pw) { const w = sampleWall(s, turn, scen); if (w) a = w }
      s = E.play(s, turn, a); turn = 1 - turn;
    }
    return { s, turn, scen };
  }
  function analyze(s, turn, scen, ply) {
    const t0 = Date.now(), r = E.think(s, turn, 6000, depth, true);
    if (r.done < depth) return null;
    const list = r.list.slice().sort((a, b) => b.v - a.v);
    return { p: s.p, n: s.n, w: s.w, t: turn, ply, scen, d: r.done, ms: Date.now() - t0, nm: list.length,
             top: list.slice(0, 10).map(x => [code(x.m), x.v]) };
  }
  // a random race: pawns anywhere in the middle of the board, a random maze, random walls left
  function racePosition() {
    for (;;) {
      let s = E.fresh(); s.n = [30, 30];
      let a = 9 * (1 + Math.floor(rnd() * 6)) + Math.floor(rnd() * 9), b;
      if (rnd() < 0.4) { const c = [a + 9, a - 9, a + 1, a - 1].filter(q => q >= 0 && q < 81 && Math.abs(E.x(q) - E.x(a)) <= 1); b = pick(c) }
      else b = 9 * (1 + Math.floor(rnd() * 7)) + Math.floor(rnd() * 9);
      if (a === b || E.goal(a, 0) || E.goal(b, 1)) continue;
      s.p = [a, b];
      const want = Math.floor(rnd() * 14), turn = rnd() < 0.5 ? 0 : 1; let k = 0;
      for (let g = 0; k < want && g < 100; g++) { const z = E.play(s, k & 1, pick(E.walls)); if (typeof z !== "string") { s = z; k++ } }
      s.n = [Math.floor(rnd() * 7), Math.floor(rnd() * 7)]; s.h = s.p.map(q => [q]); delete s.d;
      if (E.dist(s, 0) >= 99 || E.dist(s, 1) >= 99) continue;
      return { s, turn };
    }
  }
  while (Date.now() < end) {
    if (rnd() < 0.5) {
      const { s, turn } = racePosition();
      if (!E.moves(s, turn).some(a => E.goal(a, turn))) { const rec = analyze(s, turn, "race", 0); if (rec) parentPort.postMessage({ rec }) }
      continue;
    }
    let { s, turn, scen } = startPosition(), ply = s.w.length + 4;
    const eps = 0.08 + rnd() * 0.12;
    const seen = new Set();
    for (let k = 0; k < 90 && Date.now() < end; k++) {
      if (E.moves(s, turn).some(a => E.goal(a, turn))) break;
      const sig = turn + "|" + s.p + "|" + s.n + "|" + s.w.join("");
      if (seen.has(sig)) break; seen.add(sig);
      // sample roughly every third position, and always a few early ones
      if (k % 3 === 0 || rnd() < 0.1) {
        const rec = analyze(s, turn, scen, k);
        if (rec) parentPort.postMessage({ rec });
      }
      // continue the game: mostly the engine, sometimes a random reasonable alternative
      const r = E.think(s, turn, 40, 6, true);
      const list = r.list.slice().sort((a, b) => b.v - a.v);
      const m = (rnd() < eps && list.length > 1) ? list[1 + Math.floor(rnd() * Math.min(2, list.length - 1))].m : list[0].m;
      const z = E.play(s, turn, code(m));
      if (typeof z === "string") break;
      s = z; turn = 1 - turn;
    }
    parentPort.postMessage({ game: 1 });
  }
}

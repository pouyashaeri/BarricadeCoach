// Recovery thresholds: how often can the side that is behind still win, as a function of how far behind it is?
//   node tools/threshold.js [minutes=45] [workers=6] [out=data/raw/threshold.jsonl]
// Each sample: a "human-like" opening where Blue (the player) makes a random share of weak moves and Red is the engine.
// The position is scored (Blue's view, 100 = one step), then played out twice by the engine:
//   eq  - both sides think 100 ms (equal strength)
//   hc  - Blue 25 ms against Red 250 ms (a clearly weaker player against a stronger one)
// Result per game: 1 Blue win, 0 Red win, -1 draw (threefold repetition or ply limit).
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs"), path = require("path");

if (isMainThread) {
  const [, , mins = "45", nw = "6", out = "data/raw/threshold.jsonl"] = process.argv;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const fd = fs.openSync(out, "a");
  const end = Date.now() + mins * 60000, base = Date.now() % 100000;
  let count = 0, left = +nw;
  for (let w = 0; w < +nw; w++) {
    const wk = new Worker(__filename, { workerData: { seed: base * 31 + w * 104729, end } });
    wk.on("message", m => { fs.writeSync(fd, JSON.stringify(m) + "\n"); count++ });
    wk.on("exit", () => { if (--left === 0) { console.log(`\ndone: ${count} samples -> ${out}`); fs.closeSync(fd) } });
  }
  setInterval(() => process.stdout.write(`\r${count} samples   `), 5000).unref();
} else {
  const { E, rnd, pick, seedRandom, key } = require("./pos.js");
  seedRandom(workerData.seed);
  const walls = (s, t) => E.walls.filter(w => typeof E.play(s, t, w) !== "string");

  // an opening in which Blue plays weak moves at a random rate q; Red is always the engine
  function opening() {
    const q = rnd() * 0.75, turns = 1 + Math.floor(rnd() * 10);
    let s = E.fresh(); const acts = [];
    for (let t = 0; t < turns; t++) {
      let a;
      if (rnd() < q) a = s.n[0] && rnd() < 0.4 ? pick(walls(s, 0)) : pick(E.moves(s, 0));
      else a = E.choose(s, 0, 30, 3).a;
      s = E.play(s, 0, a); acts.push(a);
      if (E.goal(s.p[0], 0)) return null;
      a = E.choose(s, 1, 40, 3).a;
      s = E.play(s, 1, a); acts.push(a);
      if (E.goal(s.p[1], 1)) return null;
    }
    return { s, acts, q };
  }

  function play(s0, msBlue, msRed) {
    let s = s0, turn = 0, plies = 0; const seen = new Map();
    while (plies < 200) {
      const r = E.choose(s, turn, turn ? msRed : msBlue, 3);
      const z = E.play(s, turn, r.a);
      if (typeof z === "string") return { r: 1 - turn, plies };
      s = z; plies++;
      if (typeof r.a === "number" && E.goal(r.a, turn)) return { r: turn ? 0 : 1, plies };
      turn = 1 - turn;
      const k = key(s, turn), c = (seen.get(k) || 0) + 1; seen.set(k, c);
      if (c >= 3) return { r: -1, plies };
    }
    return { r: -1, plies };
  }

  while (Date.now() < workerData.end) {
    const o = opening(); if (!o) continue;
    const { s, acts, q } = o;
    const th = E.think(s, 0, 300, 40);
    const eq = play(s, 100, 100), hc = play(s, 25, 250);
    parentPort.postMessage({
      ply: acts.length, q: +q.toFixed(2), score: th.score, depth: th.depth,
      p: s.p, n: s.n, w: s.w, acts, eq: eq.r, eqp: eq.plies, hc: hc.r, hcp: hc.plies
    });
  }
}

// Builds a small repertoire from games the engine lost (data/losses/games.txt).
// For every position in those games where the engine (Red) was to move, it tries the engine's best few candidate moves, plays each one out
// several times against a strong attacker (the current engine thinking longer, with quiet walls), and stores a deviation when a candidate
// scores clearly better than the engine's normal choice. The result is written into engine.js between the BOOK markers.
//   node tools/build_book.js [maxPly=24] [cands=6] [playouts=8] [msRed=100] [write=1]
const fs = require("fs");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const [, , maxPly = "24", cands = "6", playouts = "8", msR = "100", write = "1"] = process.argv;
const key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
if (isMainThread) {
  const E = require("../engine.js")();
  const id = t => t.length === 2 ? E.id(t) : t;
  const games = fs.readFileSync("data/losses/games.txt", "utf8").split(/\n\s*\n/).map(b => b.split("\n").filter(l => l.trim() && !l.startsWith("#"))).filter(l => l.length >= 2 && l[0].startsWith("B3 0") && !/\sR$/.test(l[0].trim())).map(l => l[1].trim().split(/\s+/));
  const seen = new Set(), pos = [];
  for (const mv of games) {
    let s = E.fresh(), turn = 0;
    for (let k = 0; k < Math.min(+maxPly, mv.length); k++) {
      if (turn === 1 && k >= 6) {
        const kk = key(s, 1);
        if (!seen.has(kk)) {
          seen.add(kk);
          const r = E.think(s, 1, 400, 40), ord = r.list.slice().sort((a, b) => b.v - a.v);
          const name = m => m < 100 ? E.name(m) : ((m - 100) >> 6 ? "V" : "H") + "ABCDEFGH"[(m - 100) & 7] + (((m - 100) >> 3 & 7) + 1);
          const top = ord[0].v, okv = ord.filter(c => c.v >= top - 120).slice(0, +cands), list = okv.map(c => name(c.m));
          if (!list.includes(name(r.m))) list.push(name(r.m));
          pos.push({ key: kk, prefix: mv.slice(0, k), base: name(r.m), list });
        }
      }
      s = E.play(s, turn, id(mv[k])); turn = 1 - turn;
    }
  }
  console.error(`${pos.length} positions, ${pos.reduce((a, p) => a + p.list.length, 0)} candidates`);
  const jobs = []; for (const p of pos) for (const c of p.list) jobs.push({ key: p.key, prefix: p.prefix, cand: c });
  const res = {}; let left = 7, done = 0;
  for (let w = 0; w < 7; w++) {
    const wk = new Worker(__filename, { workerData: { msR: +msR, n: +playouts } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(jobs.length ? jobs.shift() : { stop: 1 }); return }
      (res[m.key] = res[m.key] || {})[m.cand] = m.r; done++;
      process.stderr.write(`\r${done} candidates done  `);
    });
    wk.on("exit", () => {
      if (--left) return;
      const book = {}; let kept = 0;
      for (const p of pos) {
        const r = res[p.key], bs = r[p.base] ?? -1;
        let best = p.base, bv = bs;
        for (const c of p.list) if (r[c] > bv) { bv = r[c]; best = c }
        if (best !== p.base && bv - bs >= 3) { book[p.key] = best; kept++ }
      }
      console.log(`\n${pos.length} positions, ${kept} deviations kept (candidate beat the engine's own move by ≥ 3 of ${playouts} playouts)`);
      for (const p of pos) { const r = res[p.key]; console.log(p.prefix.length, p.base, JSON.stringify(r), book[p.key] ? "-> " + book[p.key] : "") }
      if (+write) {
        let src = fs.readFileSync("engine.js", "utf8");
        const blk = "/*BOOK*/const BOOK=" + JSON.stringify(book) + ";/*ENDBOOK*/";
        src = src.replace(/\/\*BOOK\*\/[\s\S]*?\/\*ENDBOOK\*\//, blk);
        fs.writeFileSync("engine.js", src);
        console.log("engine.js updated");
      }
    });
  }
} else {
  const A = require("../engine.js")(), B = require("../engine.js")();
  const E = A, id = t => t.length === 2 ? E.id(t) : t;
  A.params.book = 0; B.params.book = 0;
  const msBs = [150, 200, 250, 300];
  function play(prefix, k) {
    let s = E.fresh(), turn = 0, seen = new Map(), plies = 0;
    for (const a of prefix) { s = E.play(s, turn, id(a)); turn = 1 - turn; plies++ }
    while (plies < 240) {
      const eng = turn === 1 ? A : B, r = eng.choose(s, turn, turn === 1 ? Math.round(workerData.msR * (0.7 + 0.15 * (k % 5))) : msBs[(k * 3) % msBs.length] + 17 * k, 3);
      const z = E.play(s, turn, r.a);
      if (typeof z === "string") return turn === 1 ? 0 : 1;
      s = z; plies++;
      if (typeof r.a === "number" && E.goal(r.a, turn)) return turn === 1 ? 1 : 0;
      turn = 1 - turn;
      const kk = key(s, turn), c = (seen.get(kk) || 0) + 1; seen.set(kk, c);
      if (c >= 3) return 0.5;
    }
    return 0.5;
  }
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) process.exit(0);
    let r = 0; for (let k = 0; k < workerData.n; k++) r += play([...m.prefix, m.cand], k);
    parentPort.postMessage({ key: m.key, cand: m.cand, r });
    parentPort.postMessage({ ask: 1 });
  });
}

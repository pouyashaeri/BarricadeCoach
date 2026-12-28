// Opening explorer: for every legal first move of Blue and every reply of Red, evaluates the position with the engine.
// value(first move) = what Red's best reply leaves Blue with. Shows which opening moves already throw the game away.
//   node tools/openings.js [depth=5] [workers=7] [out=data/openings.json]
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs");
if (isMainThread) {
  const [, , depth = "5", nw = "7", out = "data/openings.json"] = process.argv;
  const { E } = require("./pos.js");
  const s0 = E.fresh();
  const firsts = E.moves(s0, 0).concat(E.walls.filter(w => typeof E.play(s0, 0, w) !== "string"));
  const queue = firsts.slice(), result = {};
  let left = +nw, done = 0;
  for (let k = 0; k < +nw; k++) {
    const wk = new Worker(__filename, { workerData: { depth: +depth } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(queue.length ? { a1: queue.shift() } : { stop: 1 }); return }
      result[m.a1] = m.res; done++; process.stderr.write(`\r${done}/${firsts.length}  `);
    });
    wk.on("exit", () => { if (--left === 0) { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync(out, JSON.stringify(result)); console.log("\nwrote " + out) } });
  }
} else {
  const { E } = require("./pos.js");
  const { depth } = workerData;
  const L = "ABCDEFGHI";
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) process.exit(0);
    const s0 = E.fresh(), s1 = E.play(s0, 0, m.a1);
    const replies = E.moves(s1, 1).concat(E.walls.filter(w => typeof E.play(s1, 1, w) !== "string"));
    let worst = 1e9, worstReply = null; const all = [];
    for (const a2 of replies) {
      const s2 = E.play(s1, 1, a2);
      const r = E.think(s2, 0, 1500, depth);
      all.push([a2, r.score]);
      if (r.score < worst) { worst = r.score; worstReply = a2 }
    }
    // Blue's value after the best Red reply; also keep the top three replies for display
    all.sort((a, b) => a[1] - b[1]);
    parentPort.postMessage({ a1: m.a1, res: { first: typeof m.a1 === "number" ? E.name(m.a1) : m.a1, value: worst, reply: typeof worstReply === "number" ? E.name(worstReply) : worstReply, best3: all.slice(0, 3).map(([a, v]) => [typeof a === "number" ? E.name(a) : a, v]), n: replies.length } });
    parentPort.postMessage({ ask: 1 });
  });
}

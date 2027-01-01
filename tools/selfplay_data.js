// Generates labelled positions for fitting the evaluation: self-play games from random wall-heavy openings.
//   node tools/selfplay_data.js [games=2000] [msPerMove=50] [out=data/raw/eval_data.jsonl] [workers=7]
// Each line: {r: result for player 0 (1 win, 0 loss, .5 draw), ply, t: side to move, d0, d1: shortest path of each pawn, n0, n1: walls in hand}
const fs = require("fs");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
if (isMainThread) {
  const [, , g = "2000", ms = "50", out = "data/raw/eval_data.jsonl", nw = "7"] = process.argv;
  fs.mkdirSync("data/raw", { recursive: true }); fs.writeFileSync(out, "");
  let job = 0, left = +nw, done = 0;
  for (let w = 0; w < +nw; w++) {
    const wk = new Worker(__filename, { workerData: { ms: +ms } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(job < +g ? { job: job++ } : { stop: 1 }); return }
      fs.appendFileSync(out, m.lines); done++; process.stderr.write(`\r${done}/${g}  `);
    });
    wk.on("exit", () => { if (--left === 0) console.log("\ndone " + done + " games -> " + out) });
  }
} else {
  const A = require("../engine.js")(), E = A;
  let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) process.exit(0);
    seed = m.job * 104729 + 7;
    let s = E.fresh(), turn = 0, plies = 0; const seen = new Map(), pos = [];
    const opening = 3 + Math.floor(rnd() * 12), pw = 0.25 + rnd() * 0.5;
    for (let k = 0; k < opening; k++) {
      let mv = E.moves(s, turn), a = mv[Math.floor(rnd() * mv.length)];
      if (k >= 2 && rnd() < pw) { const ws = E.walls.filter(w => typeof E.play(s, turn, w) !== "string"); if (ws.length) a = ws[Math.floor(rnd() * ws.length)] }
      s = E.play(s, turn, a); turn = 1 - turn; plies++;
    }
    let res = 0.5;
    while (plies < 220) {
      if (plies >= opening && plies % 2 === 0) { const d = E.distances(s); pos.push({ ply: plies, t: turn, d0: d[0][s.p[0]], d1: d[1][s.p[1]], n0: s.n[0], n1: s.n[1] }) }
      const r = A.choose(s, turn, workerData.ms, 3), z = E.play(s, turn, r.a);
      if (typeof z === "string") { res = turn === 0 ? 0 : 1; break }
      s = z; plies++;
      if (typeof r.a === "number" && E.goal(r.a, turn)) { res = turn === 0 ? 1 : 0; break }
      turn = 1 - turn;
      const k = key(s, turn), c = (seen.get(k) || 0) + 1; seen.set(k, c);
      if (c >= 3) { res = 0.5; break }
    }
    parentPort.postMessage({ lines: pos.map(p => JSON.stringify({ r: res, ...p })).join("\n") + "\n" });
    parentPort.postMessage({ ask: 1 });
  });
}

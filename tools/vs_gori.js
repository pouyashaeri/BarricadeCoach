// Match: this engine against gorisanson/quoridor-ai (Monte Carlo tree search). Colour-swapped pairs from seeded random openings.
//   GORI_DIR=<checkout> node tools/vs_gori.js [pairs=10] [msOurs=1000] [simsTheirs=2500] [workers=7] [randomPlies=4]
// PARAMS_A (JSON) overrides engine.params. Prints the score of this engine, an Elo estimate with a 95% interval, and saves every game
// this engine lost in the saved-games format to data/raw/gori_losses.txt (review it with tools/ingest_losses.js).
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs");
if (isMainThread) {
  const [, , pairs = "10", ms = "1000", sims = "2500", nw = "7", rp = "4"] = process.argv;
  const jobs = []; for (let k = 0; k < +pairs; k++) jobs.push(k);
  let w = 0, l = 0, d = 0, left = +nw, done = 0; const lost = [];
  for (let i = 0; i < +nw; i++) {
    const wk = new Worker(__filename, { workerData: { ms: +ms, sims: +sims, rp: +rp } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(jobs.length ? { job: jobs.shift() } : { stop: 1 }); return }
      for (const g of m.games) { g.r === 1 ? w++ : g.r === 0 ? l++ : d++; if (g.r === 0 && g.rec) lost.push(g.rec) }
      done++; process.stderr.write(`\r${done}/${pairs} pairs  ours W${w} L${l} D${d}   `);
    });
    wk.on("exit", () => {
      if (--left) return;
      const n = w + l + d, sc = (w + d / 2) / n, e = x => -400 * Math.log10(1 / Math.min(Math.max(x, 1e-3), 0.999) - 1), se = Math.sqrt(Math.max(sc * (1 - sc), 0.01) / n);
      console.log(`\nours W ${w}  L ${l}  D ${d}  score ${(sc * 100).toFixed(1)}%  Elo(ours - Monte Carlo) ${e(sc).toFixed(0)}  [${e(sc - 1.96 * se).toFixed(0)}, ${e(sc + 1.96 * se).toFixed(0)}]   (${ms} ms vs ${sims} simulations)`);
      if (lost.length) { fs.mkdirSync("data/raw", { recursive: true }); fs.appendFileSync("data/raw/gori_losses.txt", lost.map(r => "# vs Monte Carlo " + sims + " sims, ours " + ms + " ms, engine lost\n" + r).join("\n\n") + "\n\n"); console.log(lost.length + " lost game(s) appended to data/raw/gori_losses.txt") }
    });
  }
} else {
  const { load, toTheirs, toOurs } = require("./gori_bridge.js");
  const { Game, AI } = load();
  const E = require("../engine.js")();
  if (process.env.PARAMS_A) Object.assign(E.params, JSON.parse(process.env.PARAMS_A));
  let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
  function game(ourSide, book) {
    let s = E.fresh(), G = new Game(true), turn = 0, plies = 0; const seen = new Map(), rec = [];
    for (const a of book) { s = E.play(s, turn, a); G.doMove(toTheirs(E, a), true); rec.push(typeof a === "number" ? E.name(a) : a); turn = 1 - turn; plies++ }
    const ai = new AI(workerData.sims, 0.2);
    while (plies < 240) {
      let a;
      if (turn === ourSide) a = E.choose(s, turn, workerData.ms, 3).a;
      else { const m = ai.chooseNextMove(G); a = toOurs(E, m) }
      const z = E.play(s, turn, a);
      if (typeof z === "string") return { r: turn === ourSide ? 0 : 1, rec: "B3 0\n" + rec.join(" ") };
      s = z; G.doMove(toTheirs(E, a), false); rec.push(typeof a === "number" ? E.name(a) : a); plies++;
      if (typeof a === "number" && E.goal(a, turn)) return { r: turn === ourSide ? 1 : 0, rec: "B3 0\n" + rec.join(" ") };
      turn = 1 - turn;
      const k = key(s, turn), c = (seen.get(k) || 0) + 1; seen.set(k, c);
      if (c >= 3) return { r: 0.5, rec: "" };
    }
    return { r: 0.5, rec: "" };
  }
  function opening(job) {
    seed = job * 7919 + 13; let s = E.fresh(), turn = 0; const acts = [];
    for (let k = 0; k < workerData.rp; k++) {
      const mv = E.moves(s, turn); let a = mv[Math.floor(rnd() * mv.length)];
      if (k >= 2 && rnd() < 0.3) { const ws = E.walls.filter(w => typeof E.play(s, turn, w) !== "string"); if (ws.length) a = ws[Math.floor(rnd() * ws.length)] }
      s = E.play(s, turn, a); acts.push(a); turn = 1 - turn;
    }
    return acts;
  }
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) process.exit(0);
    const book = opening(m.job);
    const g1 = game(0, book), g2 = game(1, book);
    // the saved-games format assumes the opponent is Blue and the engine is Red, so only games lost as Red are recorded
    g1.rec = "";
    parentPort.postMessage({ games: [g1, g2].map(g => ({ r: g.r, rec: g.rec })) });
    parentPort.postMessage({ ask: 1 });
  });
}

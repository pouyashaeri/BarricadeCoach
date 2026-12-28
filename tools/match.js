// Parallel match between two engine builds. Games come in colour-swapped pairs from the same random opening.
//   node tools/match.js <engineA.js> <engineB.js> [pairs=20] [msPerMove=100] [workers=7]
// PARAMS_A / PARAMS_B (JSON) override engine.params. Prints the score and an Elo estimate with a 95% interval.
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const path = require("path");
if (isMainThread) {
  const [, , fa, fb, pairs = "20", ms = "100", nw = "7"] = process.argv;
  const jobs = []; for (let k = 0; k < +pairs; k++) jobs.push(k);
  let a = 0, b = 0, d = 0, left = +nw, done = 0;
  for (let w = 0; w < +nw; w++) {
    const wk = new Worker(__filename, { workerData: { fa: path.resolve(fa), fb: path.resolve(fb), ms: +ms } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(jobs.length ? { job: jobs.shift() } : { stop: 1 }); return }
      a += m.a; b += m.b; d += m.d; done++;
      process.stderr.write(`\r${done}/${pairs} pairs  A ${a} B ${b} D ${d}   `);
    });
    wk.on("exit", () => {
      if (--left) return;
      const n = a + b + d, sc = (a + d / 2) / n, elo = -400 * Math.log10(1 / Math.max(sc, 1e-3) - 1);
      const se = Math.sqrt(Math.max(sc * (1 - sc), 0.01) / n), lo = sc - 1.96 * se, hi = sc + 1.96 * se;
      const e = x => -400 * Math.log10(1 / Math.min(Math.max(x, 1e-3), 0.999) - 1);
      console.log(`\nA ${a}  B ${b}  draws ${d}  score ${(sc * 100).toFixed(1)}%  Elo(A-B) ${elo.toFixed(0)}  [${e(lo).toFixed(0)}, ${e(hi).toFixed(0)}]`);
    });
  }
} else {
  const { fa, fb, ms } = workerData;
  const A = require(fa)(), B = require(fb)();
  if (process.env.PARAMS_A) Object.assign(A.params, JSON.parse(process.env.PARAMS_A));
  if (process.env.PARAMS_B) Object.assign(B.params, JSON.parse(process.env.PARAMS_B));
  const E = A;
  let seed = 1;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
  function opening(job) {
    seed = job * 7919 + 13;
    let s = E.fresh(), turn = 0; const acts = [];
    const plies = 4 + Math.floor(rnd() * 6);
    for (let k = 0; k < plies; k++) {
      const mv = E.moves(s, turn);
      let a = mv[Math.floor(rnd() * mv.length)];
      if (k >= 2 && rnd() < 0.3) { const ws = E.walls.filter(w => typeof E.play(s, turn, w) !== "string"); if (ws.length) a = ws[Math.floor(rnd() * ws.length)] }
      s = E.play(s, turn, a); acts.push(a); turn = 1 - turn;
    }
    return acts;
  }
  function game(P, Q, book) {
    /* A and B may think for different times: MS_A, MS_B */ const eng = [P, Q]; let s = E.fresh(), turn = 0, seen = new Map(), plies = 0;
    for (const a of book) { s = E.play(s, turn, a); turn = 1 - turn; plies++ }
    while (plies < 240) {
      const r = eng[turn].choose(s, turn, (eng[turn] === A ? +(process.env.MS_A || ms) : +(process.env.MS_B || ms)), 3);
      const z = E.play(s, turn, r.a);
      if (typeof z === "string" || (typeof r.a === "number" && !E.moves(s, turn).includes(r.a))) return 1 - turn;
      s = z; plies++;
      if (typeof r.a === "number" && E.goal(r.a, turn)) return turn;
      turn = 1 - turn;
      const k = key(s, turn), c = (seen.get(k) || 0) + 1; seen.set(k, c);
      if (c >= 3) return -1;
    }
    return -1;
  }
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) { process.exit(0) }
    const book = opening(m.job), r1 = game(A, B, book), r2 = game(B, A, book);
    let a = 0, b = 0, d = 0;
    (r1 < 0 ? d++ : r1 === 0 ? a++ : b++);
    (r2 < 0 ? d++ : r2 === 0 ? b++ : a++);
    parentPort.postMessage({ a, b, d });
    parentPort.postMessage({ ask: 1 });
  });
}

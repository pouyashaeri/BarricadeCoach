// Replays the positions from games the engine lost (data/losses/games.txt) and checks how an engine build does from them.
//   node tools/loss_suite.js [msRed=100] [msBlue=250] [fromPly=5] [toPly=26] [stride=2]
// PARAMS_A (JSON) overrides engine.params of the engine under test (Red). BLUE_PARAMS (JSON) makes Blue a current-engine build with those
// params (for example {"quiet":6} for an attacker that plays quiet walls); otherwise Blue is the stock engine (test/engine_v1.js) thinking
// longer, as a stand-in for a strong human. Every position where the engine (player 1) was to move is played to the end once.
// Prints the engine's score (win 1, draw 0.5) overall and per game.
const fs = require("fs");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const [, , msR = "100", msB = "250", from = "5", to = "26", stride = "2"] = process.argv;
if (isMainThread) {
  const games = fs.readFileSync("data/losses/games.txt", "utf8").split(/\n\s*\n/).map(b => b.split("\n").filter(l => l.trim() && !l.startsWith("#"))).filter(l => l.length >= 2 && l[0].startsWith("B3 0") && !/\sR$/.test(l[0].trim())).map(l => l[1].trim().split(/\s+/));
  const jobs = [];
  games.forEach((mv, g) => { for (let k = +from; k <= Math.min(+to, mv.length - 1); k += +stride) if (k % 2 === 1) jobs.push({ g, k, mv: mv.slice(0, k) }) });
  const per = {}; let tot = 0, n = 0, left = 7, total = jobs.length;
  for (let w = 0; w < 7; w++) {
    const wk = new Worker(__filename, { workerData: { msR: +msR, msB: +msB } });
    wk.on("message", m => {
      if (m.ask) { wk.postMessage(jobs.length ? jobs.shift() : { stop: 1 }); return }
      per[m.g] = per[m.g] || [0, 0]; per[m.g][0] += m.r; per[m.g][1]++; tot += m.r; n++;
      process.stderr.write(`\r${n}/${total}  `);
    });
    wk.on("exit", () => {
      if (--left) return;
      console.log(`\nengine score from ${n} lost-game positions: ${(100 * tot / n).toFixed(1)}%  (${tot} of ${n})`);
      console.log(Object.keys(per).map(g => `game ${+g + 1}: ${per[g][0]}/${per[g][1]}`).join("  "));
    });
  }
} else {
  const A = require("../engine.js")(), B = process.env.BLUE_PARAMS ? require("../engine.js")() : require("../test/engine_v1.js")();
  if (process.env.BLUE_PARAMS) Object.assign(B.params, JSON.parse(process.env.BLUE_PARAMS));
  if (process.env.PARAMS_A) Object.assign(A.params, JSON.parse(process.env.PARAMS_A));
  const E = A, key = (s, t) => t + "|" + s.p + "|" + s.n + "|" + s.w.slice().sort().join("");
  const id = t => t.length === 2 ? E.id(t) : t;
  function play(book) {
    let s = E.fresh(), turn = 0, seen = new Map(), plies = 0;
    for (const a of book) { s = E.play(s, turn, id(a)); turn = 1 - turn; plies++ }
    while (plies < 240) {
      const eng = turn === 1 ? A : B, r = eng.choose(s, turn, turn === 1 ? workerData.msR : workerData.msB, 3);
      const z = E.play(s, turn, r.a);
      if (typeof z === "string") return turn === 1 ? 0 : 1;
      s = z; plies++;
      if (typeof r.a === "number" && E.goal(r.a, turn)) return turn === 1 ? 1 : 0;
      turn = 1 - turn;
      const k = key(s, turn), c = (seen.get(k) || 0) + 1; seen.set(k, c);
      if (c >= 3) return 0.5;
    }
    return 0.5;
  }
  parentPort.postMessage({ ask: 1 });
  parentPort.on("message", m => {
    if (m.stop) process.exit(0);
    parentPort.postMessage({ g: m.g, r: play(m.mv) });
    parentPort.postMessage({ ask: 1 });
  });
}

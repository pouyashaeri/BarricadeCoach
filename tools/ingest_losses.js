// Weekly review of games the engine lost.
//   node tools/ingest_losses.js <exported-file.txt> [msPerPosition=1500] [out=data/losses/report-YYYY-MM-DD.md]
// Input: the file downloaded from Settings > Saved games (records "B3 0 [R]" followed by the moves, optional "# ..." comment lines).
// For each game it replays every position with a strong search, finds the moves after which the engine's own evaluation
// collapses, and for the worst one checks (a) whether the engine ever considered the move that beat it, and (b) which engine
// alternatives would have held. New games are appended to data/losses/games.txt (duplicates are skipped).
const fs = require("fs"), path = require("path");
const E = require("../engine.js")();
const L = "ABCDEFGH", dec = m => m < 100 ? E.name(m) : ((m - 100) >> 6 ? "V" : "H") + L[(m - 100) & 7] + (((m - 100) >> 3 & 7) + 1);
const [, , file, msArg = "1500", outArg] = process.argv;
if (!file) { console.log("usage: node tools/ingest_losses.js <file> [ms] [out]"); process.exit(1) }
const MS = +msArg, day = new Date().toISOString().slice(0, 10);
const out = outArg || path.join("data", "losses", "report-" + day + ".md");
const text = fs.readFileSync(file, "utf8");
const games = [];
for (const blk of text.split(/\n\s*\n/)) {
  const lines = blk.split("\n").filter(l => l.trim() && !l.trim().startsWith("#"));
  if (lines.length < 2) continue;
  const head = lines[0].trim().toUpperCase().split(/\s+/);
  if (head[0] !== "B3") continue;
  const meta = (blk.split("\n").find(l => l.startsWith("#")) || "").replace(/^#\s*/, "");
  games.push({ meta, side: head[2] === "R" ? 1 : 0, moves: lines.slice(1).join(" ").trim().split(/\s+/), rec: lines[0].trim() + "\n" + lines.slice(1).join(" ").trim() });
}
const store = path.join("data", "losses", "games.txt");
fs.mkdirSync(path.dirname(store), { recursive: true });
const known = fs.existsSync(store) ? fs.readFileSync(store, "utf8") : "";
let added = 0;
for (const g of games) if (!known.includes(g.rec)) { fs.appendFileSync(store, "# " + (g.meta || day) + "\n" + g.rec + "\n\n"); added++ }
const idOf = t => t.length === 2 ? E.id(t) : t;
const rep = [`# Engine losses review, ${day}`, "", `${games.length} game(s), ${added} new. Search time per position: ${MS} ms. Scores are in steps from the engine's point of view (negative = engine is losing).`, ""];
let gi = 0;
for (const g of games) {
  gi++;
  let s = E.fresh(), states = [s], mover = [];
  let who = g.side ? 1 : 0; // internal player 0 is the human; with "R" the engine (player 1) moves first
  const engineIdx = 1;
  for (let k = 0; k < g.moves.length; k++) {
    const i = (who + k) % 2; mover.push(i);
    const z = E.play(s, i, idOf(g.moves[k]));
    if (typeof z === "string") { rep.push(`## Game ${gi}: illegal move ${g.moves[k]} at ply ${k + 1} (${z}), skipped`); s = null; break }
    s = z; states.push(s);
  }
  if (!s) continue;
  // engine score after every ply (engine's view)
  const ev = states.map((st, k) => {
    if (k === states.length - 1) return 29990;
    const i = k < g.moves.length ? mover[k] : 0; // side to move in state k
    const r = E.think(st, i, MS, 40);
    return i === engineIdx ? r.score : -r.score;
  });
  rep.push(`## Game ${gi}${g.meta ? " (" + g.meta + ")" : ""}`, "", "`" + g.rec.replace("\n", " ") + "`", "");
  // find the human moves that hurt most
  const drops = [];
  for (let k = 0; k < g.moves.length; k++) if (mover[k] !== engineIdx && k > 0 && Math.abs(ev[k + 1]) < 20000 && Math.abs(ev[k]) < 20000) drops.push({ k, d: ev[k] - ev[k + 1] });
  drops.sort((a, b) => b.d - a.d);
  const worst = drops[0];
  rep.push("Evaluation after each move (engine's view, steps): " + ev.slice(0, -1).map((v, k) => (k + 1) + ":" + (Math.abs(v) > 20000 ? "forced" : (v / 100).toFixed(1))).join(" "), "");
  if (!worst || worst.d < 100) { rep.push("No single human move stands out (largest drop " + (worst ? (worst.d / 100).toFixed(1) : "0") + " steps). The engine drifted into a worse position gradually.", ""); continue }
  const k = worst.k, killer = g.moves[k];
  const before = states[k], i = mover[k];
  // did the engine, searching as the human, consider the killer move at all?
  const rb = E.think(before, i, MS, 40), considered = rb.list.some(x => dec(x.m) === killer);
  rep.push(`**Biggest swing:** ply ${k + 1}, human played \`${killer}\`, engine evaluation fell by ${(worst.d / 100).toFixed(1)} steps (${(ev[k] / 100).toFixed(1)} to ${(ev[k + 1] / 100).toFixed(1)}).`);
  rep.push(`**Engine search saw \`${killer}\` as a candidate for the human in that position:** ${considered ? "yes" : "NO (a blind spot: the engine's wall candidates only include walls on a shortest path)"}.`, "");
  if (k >= 1) {
    const prev = states[k - 1], pi = mover[k - 1], played = g.moves[k - 1];
    const cands = E.moves(prev, pi).map(m => E.name(m)).concat(E.walls), res = [];
    for (const c of cands) {
      const a = idOf(c), z = E.play(prev, pi, a); if (typeof z === "string") continue;
      const z2 = E.play(z, i, idOf(killer)); if (typeof z2 === "string") continue;
      const r = E.think(z2, pi, Math.max(150, MS / 6), 9);
      res.push([c, r.score]);
    }
    res.sort((p, q) => q[1] - p[1]);
    const pv = res.find(x => x[0] === played);
    rep.push(`Engine move before it was \`${played}\`. If the human then plays \`${killer}\`, that move scores ${pv ? (pv[1] / 100).toFixed(1) : "n/a"}. Alternatives:`, "");
    rep.push("| Engine move | Score if human replies " + killer + " |", "|---|---:|");
    for (const r of res.slice(0, 6)) rep.push(`| ${r[0]}${r[0] === played ? " (played)" : ""} | ${(r[1] / 100).toFixed(1)} |`);
    rep.push("");
  }
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, rep.join("\n") + "\n");
console.log(rep.join("\n"));
console.log("\nReport written to " + out + (added ? "; " + added + " new game(s) added to " + store : ""));

// Bridge to gorisanson/quoridor-ai (MIT, https://github.com/gorisanson/quoridor-ai) so it can play against this engine headless.
//   set GORI_DIR to a checkout of that repository (the folder that contains src/js/game.js and src/js/ai.js).
// This file only loads the other project's code and translates moves between the two engines; none of its code is copied here.
const fs = require("fs"), path = require("path"), vm = require("vm");
function load(dir) {
  const js = path.join(dir || process.env.GORI_DIR || "", "src", "js");
  const src = fs.readFileSync(path.join(js, "game.js"), "utf8") + "\n" + fs.readFileSync(path.join(js, "ai.js"), "utf8") + "\n;this.Game=Game;this.AI=AI;";
  const ctx = { console: { log() {} }, postMessage() {}, Math, Date, performance: { now: () => Date.now() } };
  vm.createContext(ctx); vm.runInContext(src, ctx, { filename: "gori" });
  return { Game: ctx.Game, AI: ctx.AI };
}
const L = "ABCDEFGH";
// our move (pawn square index or wall name like "HE3") -> their move tuple;  coordinates: their row = 8 - y, wall row index r' = 7 - r
function toTheirs(E, a) {
  if (typeof a === "number") return [[8 - E.y(a), E.x(a)], null, null];
  const c = L.indexOf(a[1]), r = +a[2] - 1, cell = [7 - r, c];
  return a[0] === "H" ? [null, cell, null] : [null, null, cell];
}
function toOurs(E, m) {
  if (m[0]) return m[0][1] + 9 * (8 - m[0][0]);
  const cell = m[1] || m[2];
  return (m[1] ? "H" : "V") + L[cell[1]] + (7 - cell[0] + 1);
}
module.exports = { load, toTheirs, toOurs };

// Validates the generated puzzle bank: every position is legal and every accepted answer is a legal move.
// Endgame puzzles (theme "e") are re-checked against the exact solver.
const fs = require("fs");
const vm = require("vm");
const { E, build } = require("../tools/pos.js");
const src = fs.readFileSync(__dirname + "/../puzzles-data.js", "utf8");
const PUZZLE_DATA = vm.runInNewContext(src + ";PUZZLE_DATA");
let bad = 0, byTheme = {};
const fail = (i, why) => { bad++; if (bad < 20) console.log("puzzle", i, why) };
PUZZLE_DATA.forEach((r, i) => {
  byTheme[r[1]] = (byTheme[r[1]] || 0) + 1;
  let s;
  try { s = build([r[2], r[3]], [r[4], r[5]], r[6] ? r[6].split(" ") : []) } catch (e) { return fail(i, "unbuildable: " + e.message) }
  if (r[2] === r[3] || E.goal(r[2], 0) || E.goal(r[3], 1)) return fail(i, "pawns on goal or same square");
  if (E.dist(s, 0) >= 99 || E.dist(s, 1) >= 99) return fail(i, "no route");
  const sol = r[7].split(" ");
  if (!sol.length || sol[0] === "") return fail(i, "no answers");
  const legal = E.moves(s, 0).map(E.name);
  for (const m of sol) {
    const pawn = /^[A-I][1-9]$/.test(m);
    if (pawn ? !legal.includes(m) : typeof E.play(s, 0, m) === "string") fail(i, "illegal answer " + m);
  }
  if (r[1] === "e") {
    const { v } = E.solve(s.g), b = s.p[1];
    const win = E.moves(s, 0).filter(m => E.goal(m, 0) || v[6561 + b * 81 + m] === -1).map(E.name).sort().join(" ");
    if (win !== sol.slice().sort().join(" ")) fail(i, "endgame answers differ from the solver: " + win + " vs " + sol.join(" "));
  }
});
console.log(bad ? bad + " problems" : "puzzles ok: " + PUZZLE_DATA.length + " " + JSON.stringify(byTheme));
process.exit(bad ? 1 : 0);

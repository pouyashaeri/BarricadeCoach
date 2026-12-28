// Exact solver for small boards: any N x N grid with k walls each. Enumerates every reachable position and
// solves it by retrograde analysis (win / loss / draw with best play). Used to study which ideas matter:
// does moving first win, what is a wall worth, how do results change with board size and wall count?
//   node tools/minigrid.js [N=4] [walls=2] [maxStates=3000000]
const [, , NS = "4", KS = "2", MS = "3000000"] = process.argv;
const N = +NS, K = +KS, MAXS = +MS, M = N - 1, SL = 2 * M * M;
const cells = N * N;
const hSlot = (r, c) => r * M + c, vSlot = (r, c) => M * M + r * M + c; // H blocks vertical moves, V blocks horizontal moves
function blocked(mask, a, b) { // edge a-b adjacent
  const ra = (a / N) | 0, ca = a % N, rb = (b / N) | 0, cb = b % N;
  if (ca === cb) { const r = Math.min(ra, rb); return (ca > 0 && mask[hSlot(r, ca - 1)]) || (ca < M && mask[hSlot(r, ca)]) }
  const c = Math.min(ca, cb); return (ra > 0 && mask[vSlot(ra - 1, c)]) || (ra < M && mask[vSlot(ra, c)]);
}
const DR = [1, -1, 0, 0], DC = [0, 0, 1, -1];
const goalRow = t => t ? 0 : N - 1;
function pawnMoves(mask, a, b) {
  const out = [], ra = (a / N) | 0, ca = a % N;
  for (let d = 0; d < 4; d++) {
    const r = ra + DR[d], c = ca + DC[d];
    if (r < 0 || r >= N || c < 0 || c >= N) continue;
    const q = r * N + c;
    if (blocked(mask, a, q)) continue;
    if (q !== b) { out.push(q); continue }
    const r2 = r + DR[d], c2 = c + DC[d];
    if (r2 >= 0 && r2 < N && c2 >= 0 && c2 < N && !blocked(mask, q, r2 * N + c2)) { out.push(r2 * N + c2); continue }
    for (let e = 0; e < 4; e++) { // sidestep jump
      if (e === d || DR[e] === -DR[d] && DC[e] === -DC[d]) continue;
      const r3 = r + DR[e], c3 = c + DC[e];
      if (r3 < 0 || r3 >= N || c3 < 0 || c3 >= N) continue;
      if (DR[e] * DR[d] + DC[e] * DC[d] !== 0) continue;
      if (!blocked(mask, q, r3 * N + c3)) out.push(r3 * N + c3);
    }
  }
  return out;
}
function reach(mask, from, t) { // can the pawn at `from` reach its goal row?
  const seen = new Uint8Array(cells), q = [from]; seen[from] = 1;
  for (let h = 0; h < q.length; h++) {
    const a = q[h]; if (((a / N) | 0) === goalRow(t)) return true;
    const ra = (a / N) | 0, ca = a % N;
    for (let d = 0; d < 4; d++) {
      const r = ra + DR[d], c = ca + DC[d];
      if (r < 0 || r >= N || c < 0 || c >= N) continue;
      const x = r * N + c; if (!seen[x] && !blocked(mask, a, x)) { seen[x] = 1; q.push(x) }
    }
  }
  return false;
}
function wallOk(mask, s) {
  if (mask[s]) return false;
  const horiz = s < M * M, i = horiz ? s : s - M * M, r = (i / M) | 0, c = i % M, other = horiz ? vSlot(r, c) : hSlot(r, c);
  if (mask[other]) return false;
  if (horiz) { if (c > 0 && mask[hSlot(r, c - 1)] || c < M - 1 && mask[hSlot(r, c + 1)]) return false }
  else { if (r > 0 && mask[vSlot(r - 1, c)] || r < M - 1 && mask[vSlot(r + 1, c)]) return false }
  return true;
}
const key = (t, a, b, mask, n0, n1) => t + "," + a + "," + b + "," + n0 + "," + n1 + "," + mask.join("");
const startB = (N - 1) >> 1, startR = (N - 1) * N + ((N - 1) >> 1);
const ids = new Map(), states = [], succ = [], goalMove = [];
function intern(t, a, b, mask, n0, n1) {
  const k = key(t, a, b, mask, n0, n1);
  let i = ids.get(k);
  if (i === undefined) { i = states.length; ids.set(k, i); states.push({ t, a, b, mask, n: [n0, n1] }); succ.push(null); goalMove.push(false) }
  return i;
}
const root = intern(0, startB, startR, new Uint8Array(SL), K, K);
for (let i = 0; i < states.length; i++) {
  if (states.length > MAXS) { console.log("too many states (>" + MAXS + ")"); process.exit(2) }
  const { t, a, b, mask, n } = states[i], me = t ? b : a, opp = t ? a : b, list = [];
  let win = false;
  for (const m of pawnMoves(mask, me, opp)) {
    if (((m / N) | 0) === goalRow(t)) { win = true; break }
    list.push(t ? intern(1 - t, a, m, mask, n[0], n[1]) : intern(1 - t, m, b, mask, n[0], n[1]));
  }
  // an immediate win ends the game for this state; no need for the other moves
  if (win) { goalMove[i] = true; succ[i] = []; continue }
  if (n[t] > 0) for (let s = 0; s < SL; s++) {
    if (!wallOk(mask, s)) continue;
    mask[s] = 1;
    if (reach(mask, a, 0) && reach(mask, b, 1)) {
      const nn = n.slice(); nn[t]--;
      list.push(intern(1 - t, a, b, mask.slice(), nn[0], nn[1]));
    }
    mask[s] = 0;
  }
  succ[i] = list;
}
// retrograde: value[i] = 1 mover wins, -1 mover loses, 0 draw
const S = states.length, val = new Int8Array(S), left = new Int32Array(S), rev = Array.from({ length: S }, () => []), q = [];
for (let i = 0; i < S; i++) {
  if (goalMove[i]) { val[i] = 1; q.push(i); continue }
  left[i] = succ[i].length;
  for (const j of succ[i]) rev[j].push(i);
  if (!left[i]) { val[i] = -1; q.push(i) } // cannot happen in a legal game, kept for safety
}
for (let h = 0; h < q.length; h++) {
  const j = q[h];
  for (const i of rev[j]) {
    if (val[i]) continue;
    if (val[j] === -1) { val[i] = 1; q.push(i) }
    else if (--left[i] === 0) { val[i] = -1; q.push(i) }
  }
}
const res = val[root] === 1 ? "first player (Blue) wins" : val[root] === -1 ? "second player (Red) wins" : "draw";
console.log(`N=${N} walls=${K}: ${S} states, ${res}`);
// first moves table
const first = succ[root].map(j => ({ j, v: -val[j] }));
const st = states[root], desc = j => { const s = states[j]; if (s.a !== st.a) return "pawn to r" + ((s.a / N) | 0) + "c" + s.a % N; for (let k = 0; k < SL; k++) if (s.mask[k]) return (k < M * M ? "H" : "V") + "(" + ((((k < M * M ? k : k - M * M) / M) | 0)) + "," + ((k < M * M ? k : k - M * M) % M) + ")" }
const cnt = { win: 0, draw: 0, loss: 0 };
for (const f of first) cnt[f.v === 1 ? "win" : f.v === 0 ? "draw" : "loss"]++;
console.log(`  first moves: ${cnt.win} winning, ${cnt.draw} drawing, ${cnt.loss} losing out of ${first.length}`);
console.log("  winning first moves: " + (first.filter(f => f.v === 1).map(f => desc(f.j)).join(", ") || "none"));

"use strict";
// A transformer with 928 weights that finds the shortest way through a maze.
// Claude Opus 5.5 wrote the weights for LoopedWSP, a paper by Elsayed, Heakl, Shaker, Khan and Khan (MIT license).
// This file holds no knowledge about mazes, only the arithmetic: one block with three attention heads and nine neurons,
// run again and again on the maze as text. Every number it needs comes in as `weights`.
const LANES = 12, LOOPS = 1415, SIGNS = ["", "#", "\n", " ", "o", "S", "G"];
const TABLES = [["signs", 7, 12], ["places", 3, 12], ["q", 12, 8], ["k", 12, 8], ["v", 12, 12], ["o", 12, 12],
  ["w1", 12, 9], ["b1", 1, 9], ["w2", 9, 12], ["b2", 1, 12], ["w", 12, 7], ["b", 1, 7]];
const HEADS = [{ dk: 1, dv: 6, back: true }, { dk: 2, dv: 4, back: true }, { dk: 5, dv: 2, back: false }];

class Net {
  constructor(weights, text) {
    let at = 0;
    for (const [name, rows, cols] of TABLES) {
      // Zeros change nothing, so only the others are kept: [column, weight] for every row.
      this[name] = Array.from({ length: rows }, (_, r) => weights.slice(at + r * cols, at + r * cols + cols).map((x, c) => [c, x]).filter(p => p[1] !== 0));
      at += rows * cols;
    }
    this.n = text.length;
    this.loop = 0;
    this.h = new Float64Array(this.n * LANES);
    for (let i = 0; i < this.n; i++) {
      for (const [c, x] of this.signs[text.charCodeAt(i) % 7]) this.h[i * LANES + c] += x;
      for (const [c, x] of this.places[i === 0 ? 0 : i % 2 ? 1 : 2]) this.h[i * LANES + c] += x;
    }
  }

  // One round. Says whether anything changed; if nothing did, nothing ever will.
  step() {
    const n = this.n, h = this.h, Q = columns(n, 8), K = columns(n, 8), V = columns(n, 12), M = columns(n, 12);
    for (let r = 0; r < LANES; r++) for (const [table, to] of [[this.q[r], Q], [this.k[r], K], [this.v[r], V]]) for (const [c, x] of table) {
      const t = to[c];
      for (let i = 0, p = r; i < n; i++, p += LANES) t[i] += h[p] * x;
    }
    let q0 = 0, v0 = 0;
    for (const { dk, dv, back } of HEADS) {
      attention(n, Q.slice(q0, q0 + dk), K.slice(q0, q0 + dk), V.slice(v0, v0 + dv), M.slice(v0, v0 + dv), back);
      q0 += dk; v0 += dv;
    }
    const next = new Float64Array(h), fire = new Float64Array(9);
    this.o.forEach((row, r) => { for (const [c, x] of row) for (let i = 0; i < n; i++) next[i * LANES + c] += M[r][i] * x; });
    for (let i = 0, p = 0; i < n; i++, p += LANES) {
      fire.fill(0);
      for (let r = 0; r < LANES; r++) for (const [c, x] of this.w1[r]) fire[c] += next[p + r] * x;
      for (const [c, x] of this.b1[0]) fire[c] += x;
      for (let r = 0; r < 9; r++) if (fire[r] > 0) for (const [c, x] of this.w2[r]) next[p + c] += fire[r] * x;
      for (const [c, x] of this.b2[0]) next[p + c] += x;
    }
    this.h = next;
    this.loop++;
    return next.some((x, i) => x !== h[i]);
  }

  answer() {
    const score = new Float64Array(7);
    const out = [];
    for (let i = 0, p = 0; i < this.n; i++, p += LANES) {
      score.fill(0);
      for (let r = 0; r < LANES; r++) for (const [c, x] of this.w[r]) score[c] += this.h[p + r] * x;
      for (const [c, x] of this.b[0]) score[c] += x;
      let best = 0;
      for (let c = 1; c < 7; c++) if (score[c] > score[best]) best = c;
      out.push(SIGNS[best]);
    }
    return out;
  }
}

const columns = (n, k) => Array.from({ length: k }, () => new Float64Array(n));

// Softmax attention. `back` means a cell may only look at itself and at what comes before it.
// Most cells ask what the cell one or two places before them asked, so that answer is used again (or continued).
function attention(n, Q, K, V, M, back) {
  const root = Math.sqrt(Q.length);
  let one = null, two = null;
  for (let i = 0; i < n; i++) {
    const q = Q.map(c => c[i] / root), s = one && same(one.q, q) ? one : two && same(two.q, q) ? two : { q, upTo: 0, top: -Infinity, sum: 0, mix: new Float64Array(V.length), who: [], had: [] };
    ask(s, back ? i + 1 : n, K, V);
    for (let d = 0; d < V.length; d++) M[d][i] = s.mix[d] / s.sum;
    if (s === one) continue;
    two = one; one = s;
  }
}
// `near` is how close two questions may be to share one answer, `far` how far below the best a score has to be to be left out.
// As it is, nothing is lost: only equal questions share, and only what is exactly zero in 64-bit numbers is left out.
let near = 0, far = 746;
const shortcuts = (a, b) => { near = a; far = b; };
const same = (a, b) => { for (let d = 0; d < a.length; d++) if (Math.abs(a[d] - b[d]) > near * Math.abs(a[d])) return false; return true; };

// Puts a question to every cell before `end` that hasn't heard it yet.
// `who` had a say so far, with which score (`had`). More than 40 aren't written down, then everybody is asked again if need be.
const score = new Float64Array(4096), say = new Float64Array(4096), who = new Int32Array(4096);
function ask(s, end, K, V) {
  let from = s.upTo, top = s.top, many = 0;
  if (from === end) return;
  for (;; from = 0) {
    score.fill(0, from, end);
    for (let d = 0; d < K.length; d++) for (let j = from, x = s.q[d], k = K[d]; j < end; j++) score[j] += x * k[j];
    for (let j = from; j < end; j++) if (score[j] > top) top = score[j];
    if (!from || top === s.top || s.who) break;
  }
  if (top !== s.top || !from) {
    // A new best one: next to it all the others count for less.
    const { who: old, had } = s;
    s.sum = 0; s.mix.fill(0); s.who = []; s.had = [];
    if (from) for (let p = 0; p < old.length; p++) if (had[p] > top - far) { score[old[p]] = had[p]; many = speak(s, old[p], top, many); }
  }
  for (let j = from; j < end; j++) if (score[j] > top - far) many = speak(s, j, top, many);
  for (let d = 0; d < V.length; d++) { const v = V[d]; let x = s.mix[d]; for (let p = 0; p < many; p++) x += say[p] * v[who[p]]; s.mix[d] = x; }
  s.top = top; s.upTo = end;
}
function speak(s, j, top, many) {
  who[many] = j;
  s.sum += say[many] = Math.exp(score[j] - top);
  if (s.who) if (s.who.length < 40) { s.who.push(j); s.had.push(score[j]); } else s.who = null;
  return many + 1;
}
if (typeof module === "object") module.exports = { Net, LOOPS, shortcuts };

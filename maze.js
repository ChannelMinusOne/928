"use strict";
// Mazes 30 cells wide, because the network has the width built in: a row is a circle to it, and one cell is 1/31 of the way round.
const COLS = 30, ROWS = 16;

function newMaze(random = Math.random) {
  for (;;) {
    const g = Array.from({ length: ROWS }, () => Array(COLS).fill("#")), stack = [[0, 2 * Math.floor(random() * (ROWS / 2))]];
    g[stack[0][1]][0] = " ";
    while (stack.length) {
      const [x, y] = stack[stack.length - 1], ways = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([a, b]) => x + a >= 0 && x + a < COLS - 1 && y + b >= 0 && y + b < ROWS - 1 && g[y + b][x + a] === "#");
      if (!ways.length) { stack.pop(); continue; }
      const [a, b] = ways[Math.floor(random() * ways.length)];
      g[y + b / 2][x + a / 2] = g[y + b][x + a] = " ";
      stack.push([x + a, y + b]);
    }
    // A few more openings, so that there is more than one way and one of them is the shortest.
    for (let k = 0; k < 9;) {
      const x = Math.floor(random() * (COLS - 1)), y = Math.floor(random() * (ROWS - 1));
      if (g[y][x] === "#" && x % 2 !== y % 2) { g[y][x] = " "; k++; }
    }
    const text = g.map(r => r.join("")).join("\n"), far = a => { const d = steps(text, a); let b = a; d.forEach((x, i) => { if (x > d[b]) b = i; }); return [b, d[b]]; };
    const [s] = far(text.indexOf(" ")), [t, long] = far(s);
    if (long < 46 || long > 200) continue;
    const c = text.split(""); c[s] = "S"; c[t] = "G";
    return c.join("");
  }
}

// Steps from cell `from` to every cell that can be reached, -1 for the others. `only` limits the cells that count.
function steps(text, from, only) {
  const d = new Array(text.length).fill(-1), line = [from];
  d[from] = 0;
  for (const i of line) for (const j of [i - 1, i + 1, i - COLS - 1, i + COLS + 1]) if (j >= 0 && j < text.length && d[j] < 0 && text[j] !== "#" && text[j] !== "\n" && (!only || only(j))) { d[j] = d[i] + 1; line.push(j); }
  return d;
}

// What the network's answer is worth. `right`: the marks are exactly one shortest way. `other`: what it wrote over besides that.
function judge(text, out) {
  const s = text.indexOf("S"), g = text.indexOf("G"), best = steps(text, s)[g], other = [];
  let marks = 0;
  out.forEach((c, i) => { if (c === "o" && text[i] === " ") marks++; else if (c !== text[i]) other.push(i); });
  const through = steps(text, s, j => j === g || out[j] === "o")[g];
  return { best, marks, through, other, right: through === best && marks === best - 1 };
}
if (typeof module === "object") module.exports = { newMaze, steps, judge, COLS };

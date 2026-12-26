"use strict";
// The same network in a different order. The twelve numbers a cell keeps, the nine neurons and the columns inside each head can
// trade places: as long as every table goes along, the network works out the same thing. Only the picture changes.
//   node measure/shuffled.js SEED FROM TO      mazes FROM to TO; every answer has to equal the one of the untouched picture
//   node measure/shuffled.js SEED              just the 928 color numbers
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze, dice } = require("./dice.js");
shortcuts(1e-12, 746);
const TABLES = [["e0", 7, 12], ["e1", 3, 12], ["q", 12, 8], ["k", 12, 8], ["v", 12, 12], ["o", 12, 12], ["w1", 12, 9], ["b1", 1, 9], ["w2", 9, 12], ["b2", 1, 12], ["w", 12, 7], ["b", 1, 7]];

function shuffled(colors, seed) {
  const random = dice(seed), t = {};
  let at = 0;
  for (const [name, r, c] of TABLES) t[name] = Array.from({ length: r }, () => colors.slice(at, at += c));
  const order = (n, from = 0) => { const a = Array.from({ length: n }, (_, i) => i + from); for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const columns = (o, ...names) => names.forEach(n => t[n] = t[n].map(row => o.map(i => row[i]))), rows = (o, ...names) => names.forEach(n => t[n] = o.map(i => t[n][i]));
  const lanes = order(12), neurons = order(9), asked = [0, ...order(2, 1), ...order(5, 3)], told = [...order(6), ...order(4, 6), ...order(2, 10)];
  columns(lanes, "e0", "e1", "o", "w2", "b2"); rows(lanes, "q", "k", "v", "w1", "w");
  columns(neurons, "w1", "b1"); rows(neurons, "w2");
  columns(asked, "q", "k"); columns(told, "v"); rows(told, "o");
  return TABLES.flatMap(([name]) => t[name].flat());
}
module.exports = { shuffled };
if (require.main === module) {
  const [seed, from, to] = process.argv.slice(2).map(Number), picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height), other = shuffled(colors, seed);
  const run = (c, text) => { const net = new Net(c.map(k => COLORS[k][0]), text); while (net.loop < LOOPS && net.step()); return net.answer(); };
  if (!from) console.log(JSON.stringify(other));
  else {
    let same = 0, right = 0;
    for (let n = from; n <= to; n++) { const text = maze(n), a = run(colors, text), b = run(other, text); if (a.join("|") === b.join("|")) same++; else console.log("maze", n, "differs"); if (judge(text, b).right) right++; }
    console.log(`shuffled,${seed},${from},${to},same ${same},right ${right},squares that moved ${other.filter((k, i) => k !== colors[i]).length}`);
  }
}

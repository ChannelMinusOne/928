"use strict";
// Do the shortcuts of net.js matter? The mazes that went wrong, once with each of them.
//   node measure/shortcut.js PICTURE NEAR FAR MAZE...
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
const [file, near, far, ...mazes] = process.argv.slice(2), p = png(file), weights = read(p.pixels, p.width, p.height).map(k => COLORS[k][0]);
shortcuts(+near, +far);
for (const n of mazes) {
  const text = maze(+n), net = new Net(weights, text), t = performance.now();
  while (net.loop < LOOPS && net.step());
  const j = judge(text, net.answer());
  console.log(`shortcut ${near} ${far} maze ${n}: ${j.right && !j.other.length ? "solved" : `not solved, ${j.marks} marks where ${j.best - 1} are needed`}, ${((performance.now() - t) / 1000).toFixed(1)} s`);
}

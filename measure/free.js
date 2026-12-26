"use strict";
// Which dark squares can be lit without the network noticing? Lights them one at a time in one color and gives the network up to MAZES mazes,
// until it gets one wrong.
//   node measure/free.js PART PARTS COLOR MAZES       one line per square: square, color, mazes solved before the first mistake
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
shortcuts(1e-12, 746);
const picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height), [part, parts, color, mazes] = process.argv.slice(2).map(Number);
const good = (colors, text) => { const net = new Net(colors.map(k => COLORS[k][0]), text); while (net.loop < LOOPS && net.step()); const j = judge(text, net.answer()); return j.right && !j.other.length; };
const dark = colors.map((k, n) => n).filter(n => !colors[n]);
for (let i = part; i < dark.length; i += parts) {
  const c = colors.slice();
  let m = 0;
  c[dark[i]] = color;
  while (m < mazes && good(c, maze(2001 + m))) m++;
  console.log([dark[i], color, m].join());
}

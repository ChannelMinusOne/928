"use strict";
// Does a drawing hurt the network? Reads the picture the way the page does and gives it mazes FROM to TO.
//   node measure/drawing.js FILE FROM TO [NEAR FAR]        one line: file, from, to, mazes solved, squares lit
// Without NEAR and FAR it takes no shortcuts at all.
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
const [file, from, to, near = 0, far = 746] = process.argv.slice(2), picture = png(file), colors = read(picture.pixels, picture.width, picture.height), weights = colors.map(k => COLORS[k][0]);
shortcuts(+near, +far);
let solved = 0;
for (let n = +from; n <= +to; n++) {
  const text = maze(n), net = new Net(weights, text);
  while (net.loop < LOOPS && net.step());
  const j = judge(text, net.answer());
  if (j.right && !j.other.length) solved++;
  else console.log(`${file.split("/").pop()}: not maze ${n}. Shortest way ${j.best}, marked ${j.marks}, written over ${j.other.length}`);
}
console.log(["drawing", file.split("/").pop(), from, to, solved, colors.filter(k => k).length].join());

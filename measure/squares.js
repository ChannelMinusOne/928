"use strict";
// Puts out every lit square of the picture, one at a time, and lets the network try the same mazes each time.
//   node measure/squares.js PART PARTS MAZES     one line per square: square, value, solved, how the others failed
//   node measure/squares.js whole FROM TO        the untouched picture on the mazes FROM to TO
const { Net, LOOPS } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
const picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height);
if (!colors || colors.length !== 928) throw Error("the picture could not be read");

function attempt(colors, text) {
  const net = new Net(colors.map(k => COLORS[k][0]), text);
  while (net.loop < LOOPS && net.step());
  const out = net.answer(), j = judge(text, out);
  if (j.right) return "right";
  if (out.some((c, i) => c !== text[i] && !(c === "o" && text[i] === " "))) return "scribble";
  return !j.marks ? "nothing" : j.through >= 0 ? "unclean" : "lost";
}
const [a, b, c] = process.argv.slice(2);
if (a === "whole") {
  let right = 0;
  for (let n = +b; n <= +c; n++) { const r = attempt(colors, maze(n)); if (r === "right") right++; else console.log("maze", n, r); }
  console.log(`whole,${b},${c},${right}`);
} else {
  const lit = colors.map((k, n) => n).filter(n => colors[n]);
  for (let i = +a; i < lit.length; i += +b) {
    const n = lit[i], count = { right: 0, unclean: 0, lost: 0, nothing: 0, scribble: 0 }, broken = colors.slice();
    broken[n] = 0;
    for (let m = 1; m <= +c; m++) count[attempt(broken, maze(m))]++;
    console.log([n, COLORS[colors[n]][0], ...Object.values(count)].join());
  }
}

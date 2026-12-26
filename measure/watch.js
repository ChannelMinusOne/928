"use strict";
// One picture, one maze, round by round. The signs in a frame are the ones of broken.js.
//   node measure/watch.js FILE MAZE > run.json
const { Net, LOOPS } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
const [file, seed] = process.argv.slice(2), picture = png(file), text = maze(+seed), net = new Net(read(picture.pixels, picture.width, picture.height).map(k => COLORS[k][0]), text), frames = [];
let out, last = "";
const look = () => {
  out = net.answer();
  let s = "";
  for (let c = 0; c < net.n; c++) { const a = net.h[c * 12 + 8]; s += out[c] === "o" && text[c] === " " ? "o" : out[c] !== text[c] ? "x" : a >= 1.5 ? 3 : a >= .5 && net.h[c * 12 + 9] > -2500 ? 2 : Math.abs(net.h[c * 12 + 1] - c + 1) < .5 ? 1 : 0; }
  if (s !== last) frames.push([net.loop, last = s]);
};
while (net.loop < LOOPS && net.step()) if (net.loop > 900 || net.loop % 5 === 0) look();
look();
console.log(JSON.stringify({ file: file.split("/").pop(), maze: +seed, rounds: net.loop, ...judge(text, out), text, frames }));

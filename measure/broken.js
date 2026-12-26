"use strict";
// One maze, 137 runs: the untouched picture, then every lit square put out once. Writes down what the maze looks like round by round.
//   node measure/broken.js MAZE PART PARTS > part.jsonl
// In a frame, one sign per cell: 0 doesn't know its place yet, 1 knows it, 2 reached by the search, 3 on the way,
// o marked as the way in the answer, x written over.
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze } = require("./dice.js");
shortcuts(1e-12, 746);
const picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height), [seed, part, parts] = process.argv.slice(2).map(Number), text = maze(seed);
[-1, ...colors.map((k, n) => n).filter(n => colors[n])].forEach((n, i) => {
  if (i % parts !== part) return;
  const now = colors.slice(), frames = [];
  if (n >= 0) now[n] = 0;
  const net = new Net(now.map(k => COLORS[k][0]), text);
  let out, last = "";
  const look = () => {
    out = net.answer();
    let s = "";
    for (let c = 0; c < net.n; c++) { const a = net.h[c * 12 + 8]; s += out[c] === "o" && text[c] === " " ? "o" : out[c] !== text[c] ? "x" : a >= 1.5 ? 3 : a >= .5 && net.h[c * 12 + 9] > -2500 ? 2 : net.h[c * 12 + 1] === c - 1 ? 1 : 0; }
    if (s !== last) frames.push([net.loop, last = s]);
  };
  while (net.loop < LOOPS && net.step()) if (net.loop > 900 || net.loop % 5 === 0) look();
  look();
  console.log(JSON.stringify({ square: n, rounds: net.loop, ...judge(text, out), text: i ? undefined : text, frames }));
});

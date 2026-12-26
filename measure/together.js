"use strict";
// Writes what together.c needs: the 928 weights, the palest color, the dark squares that are harmless alone, and mazes.
//   node measure/together.js FROM COUNT LAST > input.txt        LAST: only squares up to this number
const fs = require("fs"), { read, COLORS } = require("../read.js"), png = require("./png.js"), { maze } = require("./dice.js");
const [from, count, last] = process.argv.slice(2).map(Number), picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height);
const free = fs.readFileSync(__dirname + "/free.csv", "utf8").trim().split("\n").slice(1).map(l => l.split(",").map(Number)).filter(([n, m]) => m === 5 && n <= last).map(([n]) => n - 1);
// Rows 3 and 6 of the first table belong to signs that never come up in a maze: these 24 squares go first.
const idle = n => n >= 24 && n < 36 || n >= 60 && n < 72;
const list = [...free.filter(idle), ...free.filter(n => !idle(n))];
console.log(colors.map(k => COLORS[k][0]).join("\n"));
console.log(COLORS[1][0], free.filter(idle).length, list.length);
console.log(list.join(" "));
console.log(count);
for (let i = 0; i < count; i++) console.log(maze(from + i).replace(/\n/g, "/"));

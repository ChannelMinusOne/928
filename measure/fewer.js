"use strict";
// How many lit squares can go at the same time? Puts them out one after the other and keeps every one out that isn't missed.
//   node measure/fewer.js SEED [MAZES]      SEED sets the order in which they are tried
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads"), os = require("os");
const { Net, LOOPS, shortcuts } = require("../net.js"), { read, COLORS } = require("../read.js"), { judge } = require("../maze.js"), png = require("./png.js"), { maze, dice } = require("./dice.js");
shortcuts(1e-12, 746);

if (!isMainThread) parentPort.on("message", ({ colors, n }) => {
  const text = maze(n), net = new Net(colors.map(k => COLORS[k][0]), text);
  while (net.loop < LOOPS && net.step());
  const j = judge(text, net.answer());
  parentPort.postMessage(j.right && !j.other.length);
});
else (async () => {
  const [seed, many = 16] = process.argv.slice(2).map(Number), picture = png(__dirname + "/../ai.png"), colors = read(picture.pixels, picture.width, picture.height), random = dice(seed);
  const team = Array.from({ length: os.cpus().length }, () => new Worker(__filename));
  const ask = (w, m) => new Promise(ok => { w.once("message", ok); w.postMessage(m); });
  // All mazes from `from` on have to be solved; stops at the first one that isn't.
  const good = async (c, from, count) => { let next = from, fine = true; await Promise.all(team.map(async w => { while (fine && next < from + count) if (!await ask(w, { colors: c, n: next++ })) fine = false; })); return fine; };
  let lit = colors.map((k, n) => n).filter(n => colors[n]);
  for (let i = lit.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [lit[i], lit[j]] = [lit[j], lit[i]]; }
  for (const n of lit) {
    const c = colors.slice(); c[n] = 0;
    if (await good(c, 1, many)) { colors[n] = 0; console.log("out:", n + 1, "left:", colors.filter(k => k).length); }
  }
  const left = colors.filter(k => k).length, holds = await good(colors, 1001, 200);
  console.log(`fewer,${seed},${left},${holds ? "solves 200 of 200 new mazes" : "fails on a new maze"}`);
  console.log(JSON.stringify(colors.map((k, n) => k ? n + 1 : 0).filter(n => n)));
  process.exit();
})();

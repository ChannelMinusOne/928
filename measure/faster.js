"use strict";
// net.js was rewritten to be faster on pictures with a drawing on them. Does it still say the same as before?
//   git show 704c314:net.js > old.js && node measure/faster.js ../old.js FROM TO PICTURE...
const { LOOPS } = require("../net.js"), { read, COLORS } = require("../read.js"), png = require("./png.js"), { maze } = require("./dice.js");
const [old, from, to, ...pictures] = process.argv.slice(2), nets = [require(old).Net, require("../net.js").Net];
for (const file of pictures) {
  const picture = png(file), weights = read(picture.pixels, picture.width, picture.height).map(k => COLORS[k][0]), time = [0, 0];
  let same = 0, far = 0;
  for (let n = +from; n <= +to; n++) {
    const [a, b] = nets.map((Net, i) => { const t = performance.now(), net = new Net(weights, maze(n)); while (net.loop < LOOPS && net.step()); time[i] += performance.now() - t; return net; });
    a.h.forEach((x, i) => { const d = Math.abs(x - b.h[i]) / Math.max(1, Math.abs(x)); if (d > far) far = d; });
    if (a.answer().join("|") === b.answer().join("|") && a.loop === b.loop) same++;
  }
  console.log(`${file}: ${same} of ${to - from + 1} answers the same, largest difference ${far}, ${time.map(t => (t / 1000).toFixed(1)).join(" and ")} seconds`);
}

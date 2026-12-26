"use strict";
importScripts("net.js");
// Runs the network away from the page, so that the page never freezes. After every few loops it says which cells
// know their place (1), were reached by the wave (2) and are marked as the way (3).
// Which three of the twelve numbers say that depends on the order the network is in, so the page passes them along.
onmessage = ({ data: { id, weights, text, near, lanes: [reached, far, place] } }) => {
  shortcuts(near, 746);
  const net = new Net(weights, text), n = net.n;
  let last = 0;
  const show = done => {
    const cells = new Uint8Array(n), out = net.answer();
    for (let i = 0; i < n; i++) {
      const at = i * LANES;
      cells[i] = net.h[at + reached] >= 1.5 ? 3 : net.h[at + reached] >= .5 && net.h[at + far] > -2500 ? 2 : Math.abs(net.h[at + place] - i + 1) < .5 ? 1 : 0;
    }
    postMessage({ id, loop: net.loop, cells, out, done });
  };
  while (net.loop < LOOPS && net.step()) {
    if (net.loop < 944 ? performance.now() - last > 30 : net.loop % 2 === 0) { last = performance.now(); show(false); }
  }
  show(true);
};

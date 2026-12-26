"use strict";
// From a picture to 928 weights and back. The page knows the 43 colors below and what number each one stands for.
// Which color sits where is only in the picture.
const COLORS = [[0, 29, 29, 34], [0.0041279669762641896, 255, 240, 150], [0.007098628499999333, 255, 231, 130], [0.20129852008866006, 255, 222, 110], [0.5, 255, 213, 90], [0.9795299412524945, 255, 203, 69], [1, 255, 194, 49], [2, 255, 178, 39], [3.3126932999996885, 255, 156, 36], [4.47213595499958, 255, 134, 33], [5, 255, 112, 30], [10, 251, 93, 40], [42.42640687119285, 246, 75, 52], [50, 242, 57, 63], [333.2465598626757, 237, 38, 75], [1000, 225, 26, 85], [4096, 206, 20, 95], [32767, 187, 13, 105], [32768, 169, 7, 115], [104866.5900219454, 150, 0, 125], [-0.002366209499999778, 200, 255, 235], [-0.020470058747505515, 178, 250, 232], [-0.20129852008866006, 157, 244, 230], [-1, 135, 239, 227], [-1.5, 114, 233, 224], [-2, 92, 228, 222], [-2.182010582010582, 71, 223, 219], [-3, 49, 217, 216], [-4, 36, 204, 220], [-5, 29, 184, 228], [-10, 22, 165, 236], [-100, 15, 145, 244], [-333.2465598626757, 14, 126, 249], [-944, 30, 111, 246], [-5000, 46, 96, 243], [-32768, 62, 81, 240], [-42426.406871192856, 79, 66, 236], [-30969855.4, 83, 54, 223], [-30969855.6, 78, 44, 204], [-30969856.4, 74, 34, 184], [-30969856.6, 70, 25, 164], [-30998529, 66, 15, 145], [-30999466, 62, 5, 125]];
const WIDE = 29, HIGH = 32, SIZE = 40, EDGE = 60, FULL = [WIDE * SIZE + 2 * EDGE, HIGH * SIZE + 2 * EDGE], NIGHT = [13, 13, 16];

// pixels: RGBA, row by row. Gives 928 color numbers, or null if there is no such picture in there.
function read(pixels, width, height) {
  const tries = [];
  if (Math.abs(width / height / (FULL[0] / FULL[1]) - 1) < .03) tries.push([0, 0, width, height]);
  const found = frame(pixels, width, height);
  if (found) tries.push(found);
  let best = null;
  for (const place of tries) { const r = squares(pixels, width, place); if (r && r.off < 9 && (!best || r.off < best.off)) best = r; }
  return best && best.colors;
}

function squares(pixels, width, [left, top, w, h]) {
  const colors = [], sx = w / FULL[0], sy = h / FULL[1];
  let off = 0;
  for (let n = 0; n < WIDE * HIGH; n++) {
    const x = left + (EDGE + (n % WIDE + .5) * SIZE) * sx, y = top + (EDGE + (Math.floor(n / WIDE) + .5) * SIZE) * sy, dx = Math.max(1, .22 * SIZE * sx), dy = Math.max(1, .22 * SIZE * sy), seen = [[], [], []];
    for (let b = Math.round(y - dy); b < y + dy; b++) for (let a = Math.round(x - dx); a < x + dx; a++) { const p = (b * width + a) * 4; for (let c = 0; c < 3; c++) if (pixels[p + c] !== undefined) seen[c].push(pixels[p + c]); }
    if (!seen[0].length) return null;
    const c = seen.map(s => s.sort((p, q) => p - q)[s.length >> 1]);
    let near = 0, gap = Infinity;
    COLORS.forEach(([, r, g, b], i) => { const d = Math.hypot(c[0] - r, c[1] - g, c[2] - b); if (d < gap) { gap = d; near = i; } });
    colors.push(near);
    off += gap / (WIDE * HIGH);
  }
  return { colors, off };
}

// The picture inside a screenshot: its night-colored edge is the longest quiet line there is.
function frame(pixels, width, height) {
  const night = (x, y) => { const p = (y * width + x) * 4; return NIGHT.every((c, i) => Math.abs(pixels[p + i] - c) < 6); };
  const run = (length, is) => { let best = [0, 0], from = -1; for (let i = 0; i <= length; i++) { if (i < length && is(i)) { if (from < 0) from = i; } else if (from >= 0) { if (i - from > best[1] - best[0]) best = [from, i]; from = -1; } } return best; };
  const count = new Map();
  for (let y = 0; y < height; y++) {
    const [a, b] = run(width, x => night(x, y));
    if (b - a < 150) continue;
    const key = a + " " + b, c = count.get(key) || { a, b, y, many: 0 };
    c.many++; count.set(key, c);
  }
  const best = [...count.values()].filter(c => c.many > 2).sort((p, q) => q.many * (q.b - q.a) - p.many * (p.b - p.a))[0];
  if (!best) return null;
  const w = best.b - best.a, h = w * FULL[1] / FULL[0], x = Math.round(best.b - .024 * w);
  let top = best.y;
  while (top > 0 && night(x, top - 1)) top--;
  return top + h <= height + 3 ? [best.a, top, w, h] : null;
}

// Draws 928 color numbers. `out` holds the squares that somebody changed.
function draw(canvas, colors, width) {
  const s = width / FULL[0], c = canvas.getContext("2d");
  canvas.width = Math.round(width); canvas.height = Math.round(width * FULL[1] / FULL[0]);
  c.fillStyle = `rgb(${NIGHT})`; c.fillRect(0, 0, canvas.width, canvas.height);
  colors.forEach((k, n) => {
    c.fillStyle = `rgb(${COLORS[k].slice(1)})`;
    c.beginPath(); c.roundRect((EDGE + n % WIDE * SIZE + 2) * s, (EDGE + Math.floor(n / WIDE) * SIZE + 2) * s, 36 * s, 36 * s, 7 * s); c.fill();
  });
}
if (typeof module === "object") module.exports = { read, COLORS };

"use strict";
// From a picture to 928 weights and back. The page knows the 43 colors below and what number each one stands for.
// Which color sits where is only in the picture.
const COLORS = [[0, 29, 29, 34], [0.0041279669762641896, 255, 240, 150], [0.007098628499999333, 255, 231, 130], [0.20129852008866006, 255, 222, 110], [0.5, 255, 213, 90], [0.9795299412524945, 255, 203, 69], [1, 255, 194, 49], [2, 255, 178, 39], [3.3126932999996885, 255, 156, 36], [4.47213595499958, 255, 134, 33], [5, 255, 112, 30], [10, 251, 93, 40], [42.42640687119285, 246, 75, 52], [50, 242, 57, 63], [333.2465598626757, 237, 38, 75], [1000, 225, 26, 85], [4096, 206, 20, 95], [32767, 187, 13, 105], [32768, 169, 7, 115], [104866.5900219454, 150, 0, 125], [-0.002366209499999778, 200, 255, 235], [-0.020470058747505515, 178, 250, 232], [-0.20129852008866006, 157, 244, 230], [-1, 135, 239, 227], [-1.5, 114, 233, 224], [-2, 92, 228, 222], [-2.182010582010582, 71, 223, 219], [-3, 49, 217, 216], [-4, 36, 204, 220], [-5, 29, 184, 228], [-10, 22, 165, 236], [-100, 15, 145, 244], [-333.2465598626757, 14, 126, 249], [-944, 30, 111, 246], [-5000, 46, 96, 243], [-32768, 62, 81, 240], [-42426.406871192856, 79, 66, 236], [-30969855.4, 83, 54, 223], [-30969855.6, 78, 44, 204], [-30969856.4, 74, 34, 184], [-30969856.6, 70, 25, 164], [-30998529, 66, 15, 145], [-30999466, 62, 5, 125]];
const WIDE = 29, HIGH = 32, SIZE = 40, EDGE = 60, FULL = [WIDE * SIZE + 2 * EDGE, HIGH * SIZE + 2 * EDGE], NIGHT = [13, 13, 16];

// pixels: RGBA, row by row. Gives 928 color numbers, or null if there is no such picture in there.
function read(pixels, width, height) {
  const place = grid(pixels, width, height), r = place && squares(pixels, width, place);
  return r && r.off < 9 ? r.colors : null;
}

// Where the picture is, even in a screenshot or with its edge cut off: 29 squares side by side, with a dark line between any two.
function grid(pixels, width, height) {
  const light = (x, y) => { const p = (y * width + x) * 4; return Math.min(45, Math.max(pixels[p], pixels[p + 1], pixels[p + 2])); };
  const columns = new Float64Array(width), rows = new Float64Array(height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) columns[x] += light(x, y) / height;
  const across = comb(columns, WIDE, Math.max(6, width / 160), width / WIDE);
  if (!across) return null;
  const from = Math.max(0, Math.round(across.first)), to = Math.min(width, Math.round(across.first + WIDE * across.size));
  for (let y = 0; y < height; y++) for (let x = from; x < to; x++) rows[y] += light(x, y) / (to - from);
  const down = comb(rows, HIGH, across.size * .97, across.size * 1.03);
  if (!down) return null;
  // The lines are right now, but the text of a screenshot can push the first of them a few squares to a side. The cleanest place wins.
  let best = Infinity, place;
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {
    const left = across.first + a * across.size, top = down.first + b * down.size;
    let off = 0;
    for (let n = 0; n < WIDE * HIGH && off < best; n += 2) {
      const x = Math.round(left + (n % WIDE + .5) * across.size), y = Math.round(top + (Math.floor(n / WIDE) + .5) * down.size);
      off += x < 0 || y < 0 || x >= width || y >= height ? 60 : closest(pixels, (y * width + x) * 4)[1];
    }
    if (off < best) { best = off; place = [left - EDGE / SIZE * across.size, top - EDGE / SIZE * down.size, FULL[0] / SIZE * across.size, FULL[1] / SIZE * down.size]; }
  }
  return place;
}

// The number of the nearest color, and how far away it is.
function closest(from, p) {
  let near = 0, gap = Infinity;
  for (let i = 0; i < COLORS.length; i++) { const c = COLORS[i], d = Math.hypot(from[p] - c[1], from[p + 1] - c[2], from[p + 2] - c[3]); if (d < gap) { gap = d; near = i; } }
  return [near, gap];
}

// Finds `many` equal steps on a line that are light in the middle and dark at both ends.
function comb(line, many, least, most) {
  const at = x => { const i = Math.floor(x), f = x - i; return i < 0 || i + 1 >= line.length ? NIGHT[2] : line[i] * (1 - f) + line[i + 1] * f; };
  let best = null;
  const test = (size, first) => {
    let sum = 0;
    for (let k = 0; k < many; k++) sum += 2 * at(first + (k + .5) * size) - at(first + k * size) - at(first + (k + 1) * size);
    if (sum > (best ? best.sum : many)) { best = { sum, size, first }; return true; }
  };
  for (let size = least; size <= most; size *= 1.003) for (let first = -size / 4; first + many * size <= line.length + size / 4; first += size / 12) test(size, first);
  if (best) for (let step = best.size / 12; step > .01; step /= 2) for (let again = true; again;) {
    again = false;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [-.5, 1], [.5, -1]]) if (test(best.size + b * step / many, best.first + a * step)) again = true;
  }
  return best;
}

function squares(pixels, width, [left, top, w, h]) {
  const colors = [], sx = w / FULL[0], sy = h / FULL[1];
  let off = 0;
  for (let n = 0; n < WIDE * HIGH; n++) {
    const x = left + (EDGE + (n % WIDE + .5) * SIZE) * sx, y = top + (EDGE + (Math.floor(n / WIDE) + .5) * SIZE) * sy, dx = Math.max(1, .22 * SIZE * sx), dy = Math.max(1, .22 * SIZE * sy), seen = [[], [], []];
    for (let b = Math.round(y - dy); b < y + dy; b++) for (let a = Math.round(x - dx); a < x + dx; a++) { const p = (b * width + a) * 4; for (let c = 0; c < 3; c++) if (pixels[p + c] !== undefined) seen[c].push(pixels[p + c]); }
    if (!seen[0].length) return null;
    const c = seen.map(s => s.sort((p, q) => p - q)[s.length >> 1]);
    const [near, gap] = closest(c, 0);
    colors.push(near);
    off += gap / (WIDE * HIGH);
  }
  return { colors, off };
}

// Draws 928 color numbers.
function draw(canvas, colors, width) {
  const s = width / FULL[0], c = canvas.getContext("2d");
  canvas.width = Math.round(width); canvas.height = Math.round(width * FULL[1] / FULL[0]);
  c.fillStyle = `rgb(${NIGHT})`; c.fillRect(0, 0, canvas.width, canvas.height);
  colors.forEach((k, n) => {
    c.fillStyle = `rgb(${COLORS[k].slice(1)})`;
    c.beginPath(); (c.roundRect || c.rect).call(c, (EDGE + n % WIDE * SIZE + 2) * s, (EDGE + Math.floor(n / WIDE) * SIZE + 2) * s, 36 * s, 36 * s, 7 * s); c.fill();
  });
}
if (typeof module === "object") module.exports = { read, COLORS };

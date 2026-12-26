"use strict";
// Reads an 8-bit RGB picture, just enough of PNG for ai.png. Gives RGBA like a browser does.
const zlib = require("zlib"), fs = require("fs");
module.exports = file => {
  const b = fs.readFileSync(file), parts = [];
  let at = 8, width, height;
  while (at < b.length) {
    const size = b.readUInt32BE(at), kind = b.toString("latin1", at + 4, at + 8), data = b.subarray(at + 8, at + 8 + size);
    if (kind === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); if (data[8] !== 8 || data[9] !== 2 || data[12]) throw Error("only 8-bit RGB"); }
    if (kind === "IDAT") parts.push(data);
    at += size + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(parts)), line = width * 3, out = new Uint8ClampedArray(width * height * 4);
  let up = Buffer.alloc(line);
  for (let y = 0; y < height; y++) {
    const way = raw[y * (line + 1)], row = Buffer.from(raw.subarray(y * (line + 1) + 1, (y + 1) * (line + 1)));
    for (let i = 0; i < line; i++) {
      const a = i > 2 ? row[i - 3] : 0, u = up[i], c = i > 2 ? up[i - 3] : 0, p = a + u - c, pa = Math.abs(p - a), pu = Math.abs(p - u), pc = Math.abs(p - c);
      row[i] += [0, a, u, (a + u) >> 1, pa <= pu && pa <= pc ? a : pu <= pc ? u : c][way];
    }
    for (let x = 0; x < width; x++) { for (let c = 0; c < 3; c++) out[(y * width + x) * 4 + c] = row[x * 3 + c]; out[(y * width + x) * 4 + 3] = 255; }
    up = row;
  }
  return { pixels: out, width, height };
};

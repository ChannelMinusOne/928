"use strict";
const $ = id => document.getElementById(id), COUNT = WIDE * HIGH;
// Which square belongs to which table of the network, and what that table is for.
const ROLES = [[84, "what each sign of the maze means"], [36, "whether a cell is the first, an odd or an even one"], [96, "what a cell asks the others"], [96, "what a cell can be found by"], [144, "what a cell tells the others"], [144, "where a cell keeps what it was told"], [108, "what a neuron listens to"], [9, "when a neuron fires"], [108, "what a neuron changes"], [12, "what every cell gets each round"], [84, "what gets written in the end"], [7, "what gets written in the end"]];
let verdict = "", ours, now, text, run = 0, worker, frames = [], shown, since, brush = -1, pen = -1, ready = false;

const HINT = "Tap a lit square to put it out. Tap it again to light it.";
const changed = () => now.reduce((n, k, i) => n + (k !== ours[i]), 0);
const number = x => (x < 0 ? "−" : "") + (Math.abs(x) >= 1 ? Math.abs(x).toLocaleString("en-US", { maximumFractionDigits: 1 }) : String(Number(Math.abs(x).toPrecision(3))));
const role = n => { for (const [size, what] of ROLES) { if (n < size) return what; n -= size; } };

function start() {
  run++; frames = []; shown = null; verdict = ""; since = new Int32Array(text.length);
  if (worker) worker.terminate();
  worker = new Worker("worker.js");
  worker.onmessage = e => { if (e.data.id === run) frames.push(e.data); };
  worker.postMessage({ id: run, weights: now.map(k => COLORS[k][0]), text });
  $("state").textContent = "Here it goes.";
  paintMaze();
}

function play() {
  requestAnimationFrame(play);
  if (!frames.length) return;
  shown = frames.length > 240 ? frames.splice(0, 3).pop() : frames.shift();
  shown.cells.forEach((c, i) => { if (c === 2 && !since[i]) since[i] = shown.loop; });
  paintMaze();
  tell();
}

function tell() {
  const loop = `Round ${shown.loop.toLocaleString("en-US")}. `, marks = shown.out.filter((c, i) => c === "o" && text[i] === " ").length, reached = shown.cells.reduce((n, c) => n + (c === 2), 0);
  if (!shown.done) { $("state").textContent = loop + (marks ? "It marks the way." : reached > 1 ? "It searches from the exit, one step per round." : "Every cell is finding out where it is."); return; }
  const j = judge(text, shown.out), k = changed(), but = k ? `With ${k} square${k > 1 ? "s" : ""} changed, ` : "", over = new Set(j.other.map(i => text[i])), some = n => `${n} cell${n > 1 ? "s" : ""}`;
  const line = j.right && !over.size ? [k ? `${but}it still finds the way.` : "It found the way.", `${j.best} steps, and no way is shorter.`]
    : j.right ? [k ? `${but}it still finds the way.` : "It found the way.", `But it wrote over ${over.has("#") || over.has(" ") ? some(j.other.length) : over.has("G") ? over.has("S") ? "the start and the exit" : "the exit" : over.has("S") ? "the start" : "the line breaks"}.`]
    : over.has("#") || over.has(" ") ? [k ? `${but}it lost its mind.` : "It lost its mind.", `It wrote over ${some(j.other.length)} of the maze.`]
    : !j.marks ? [k ? `${but}it doesn't find the way.` : "It didn't find the way.", "It gave the maze back without a single mark."]
    : j.through >= 0 ? [k ? `${but}it gets through, but not cleanly.` : "It got through, but not cleanly.", `${j.marks} marks where ${j.best - 1} would do.`]
    : [k ? `${but}it gets lost.` : "It got lost.", `It marked ${some(j.marks)}, and ${j.marks > 1 ? "they don't" : "it doesn't"} lead to the exit.`];
  verdict = j.right ? "and it still finds the way" : !over.size && !j.marks ? "and it doesn't find the way any more" : over.has("#") || over.has(" ") ? "and it lost its mind" : j.through >= 0 ? "and now it marks too much" : "and it gets lost";
  $("state").innerHTML = "<b></b> <span></span>";
  $("state").firstChild.textContent = line[0]; $("state").lastChild.textContent = line[1];
}

function paintMaze() {
  const v = $("maze"), dots = Math.min(devicePixelRatio || 1, 2), size = Math.max(6, Math.round(v.parentNode.clientWidth * dots / (COLS + 1))), c = v.getContext("2d"), rows = text.split("\n").length;
  if (v.width !== size * (COLS + 1)) { v.width = size * (COLS + 1); v.height = size * (rows + 1); }
  c.fillStyle = "#3b3b47"; c.fillRect(0, 0, v.width, v.height);
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") continue;
    const x = (i % (COLS + 1) + 1) * size, y = (Math.floor(i / (COLS + 1)) + 1) * size, state = shown ? shown.cells[i] : 0, out = shown ? shown.out[i] : text[i];
    let color = text[i] === "#" ? state || i % (COLS + 1) === COLS - 1 || i > text.length - COLS - 1 ? "#3b3b47" : "#25252d" : state ? "#101014" : "#17171c";
    if (state === 2 && text[i] !== "#") { const old = Math.min(1, (shown.loop - since[i]) / 60); color = `rgb(${Math.round(90 - 74 * old)},${Math.round(200 - 130 * old)},${Math.round(255 - 85 * old)})`; }
    if (out === "o" && text[i] === " " || state === 3 && (text[i] === "S" || text[i] === "G")) color = "#ffc231";
    else if (out !== text[i]) color = "#ed264b";
    c.fillStyle = color; c.fillRect(x, y, size, size);
    if (text[i] === "S" || text[i] === "G") { c.fillStyle = text[i] === "S" ? "#ffffff" : "#ed264b"; c.beginPath(); c.arc(x + size / 2, y + size / 2, size * .42, 0, 7); c.fill(); }
  }
}

function paintAI() {
  const v = $("ai"), dots = Math.min(devicePixelRatio || 1, 2);
  draw(v, now, Math.round(Math.min(720, v.parentNode.clientWidth) * dots));
  if (pen >= 0) {
    const s = v.width / FULL[0], c = v.getContext("2d");
    c.strokeStyle = "#fff"; c.lineWidth = 3 * s; c.beginPath(); (c.roundRect || c.rect).call(c, (EDGE + pen % WIDE * SIZE) * s, (EDGE + Math.floor(pen / WIDE) * SIZE) * s, SIZE * s, SIZE * s, 9 * s); c.stroke();
  }
  $("back").hidden = $("link").hidden = $("post").hidden = !changed();
}

const about = n => { $("square").textContent = `Row ${Math.floor(n / WIDE) + 1}, square ${n % WIDE + 1}: ${number(COLORS[now[n]][0])}. It has to do with ${role(n)}.`; };

function touch(n) {
  if (!ready) return;
  const was = now[n];
  now[n] = brush >= 0 ? brush : now[n] ? 0 : ours[n];
  about(n);
  if (now[n] === was) { if (!was && brush < 0) $("square").textContent = "That one is zero already. Most of them are."; return; }
  if (brush < 0) $("square").textContent = now[n] ? `Back on: ${number(COLORS[now[n]][0])}.` : `Out. It was ${number(COLORS[was][0])} and had to do with ${role(n)}.`;
  $("note").textContent = "";
  paintAI(); start();
}

const where = e => { const r = $("ai").getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width * FULL[0] - EDGE) / SIZE), y = Math.floor(((e.clientY - r.top) / r.height * FULL[1] - EDGE) / SIZE); return x >= 0 && x < WIDE && y >= 0 && y < HIGH ? y * WIDE + x : -1; };

// A finger is wider than a square: take the closest one that is lit, or was.
function nearest(e) {
  const r = $("ai").getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * FULL[0] - EDGE) / SIZE - .5, y = ((e.clientY - r.top) / r.height * FULL[1] - EDGE) / SIZE - .5;
  let best = -1, gap = 2.2;
  now.forEach((k, n) => { const d = Math.hypot(n % WIDE - x, Math.floor(n / WIDE) - y); if ((k || ours[n]) && d < gap) { gap = d; best = n; } });
  return best >= 0 ? best : where(e);
}

async function look(blob) {
  let bitmap;
  try { bitmap = await createImageBitmap(blob); } catch { return null; }
  const small = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height)), v = document.createElement("canvas"), c = v.getContext("2d", { willReadFrequently: true });
  v.width = Math.round(bitmap.width * small); v.height = Math.round(bitmap.height * small);
  c.drawImage(bitmap, 0, 0, v.width, v.height);
  return read(c.getImageData(0, 0, v.width, v.height).data, v.width, v.height);
}

async function bring(blob) {
  if (!ready || !blob) return;
  const colors = await look(blob);
  if (!colors) { $("note").textContent = "That picture isn't an AI. Try the one we posted."; return; }
  now = colors;
  const k = changed();
  $("note").textContent = k ? `That's an AI. ${k} square${k > 1 ? "s are" : " is"} different from ours.` : "That's the one. All 928 weights came through.";
  $("square").textContent = HINT;
  paintAI(); start();
  scrollTo({ top: 0, behavior: "smooth" });
}

// A changed AI fits in a link: four signs for each changed square.
const pack = () => now.map((k, n) => k === ours[n] ? "" : ((n * 43 + k) * 7919 + 21101 & 65535).toString(16).padStart(4, "0")).join("");
function unpack(s) {
  if (!/^([0-9a-f]{4}){1,300}$/.test(s)) return;
  const from = new Map();
  for (let v = 0; v < COUNT * 43; v++) from.set(v * 7919 + 21101 & 65535, v);
  for (const code of s.match(/.{4}/g)) { const v = from.get(parseInt(code, 16)); if (v !== undefined) now[Math.floor(v / 43)] = v % 43; }
}

function arrive() {
  now = ours.slice();
  unpack(location.hash.slice(1));
  if (changed()) $("note").textContent = `This one came by link. ${changed()} square${changed() > 1 ? "s are" : " is"} different from ours.`;
  paintAI(); start();
}

let kind = "";
$("ai").addEventListener("pointerdown", e => { kind = e.pointerType; });
$("ai").addEventListener("click", e => { const n = kind === "touch" && brush < 0 ? nearest(e) : where(e); if (n >= 0) { pen = -1; touch(n); } });
$("ai").addEventListener("pointermove", e => { const n = where(e); if (ready && e.pointerType === "mouse" && n >= 0 && now[n]) about(n); });
$("ai").addEventListener("keydown", e => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -WIDE, ArrowDown: WIDE }[e.key];
  if (step) { pen = pen < 0 ? 0 : Math.max(0, Math.min(COUNT - 1, pen + step)); about(pen); paintAI(); e.preventDefault(); }
  else if ((e.key === "Enter" || e.key === " ") && pen >= 0) { touch(pen); e.preventDefault(); }
});
$("another").addEventListener("click", () => { if (ready) { text = newMaze(); start(); } });
$("back").addEventListener("click", () => { now = ours.slice(); history.replaceState(null, "", location.pathname); $("note").textContent = ""; $("square").textContent = "All 928 are as they were."; paintAI(); start(); });
$("brush").addEventListener("click", () => {
  const box = $("paint");
  box.hidden = !box.hidden;
  $("brush").classList.toggle("on", !box.hidden);
  brush = box.hidden ? -1 : 6;
  if (!box.childNodes.length) COLORS.forEach(([x, r, g, b], k) => {
    const chip = document.createElement("button");
    chip.type = "button"; chip.title = number(x); chip.setAttribute("aria-label", number(x)); chip.style.background = `rgb(${r},${g},${b})`;
    chip.addEventListener("click", () => pick(k));
    box.append(chip);
  });
  if (box.hidden) $("square").textContent = HINT; else pick(brush);
});
function pick(k) {
  brush = k;
  [...$("paint").children].forEach((c, i) => c.classList.toggle("on", i === k));
  $("square").textContent = `This color stands for ${number(COLORS[k][0])}. Tap a square to paint it.`;
}
$("save").addEventListener("click", () => {
  const v = document.createElement("canvas");
  draw(v, now, FULL[0]);
  v.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = changed() ? "ai-changed.png" : "ai.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
});
$("link").addEventListener("click", async () => {
  history.replaceState(null, "", "#" + pack());
  try { await navigator.clipboard.writeText(location.href); $("note").textContent = "The link is on your clipboard. Whoever opens it gets this AI, with your changes."; }
  catch { $("note").textContent = "The link is in the address bar now."; }
});
$("post").addEventListener("click", () => {
  const k = changed(), out = now.every((c, i) => c === ours[i] || !c), many = k > 1 ? `${k} squares` : "one square";
  history.replaceState(null, "", "#" + pack());
  window.open("https://x.com/intent/post?" + new URLSearchParams({ text: `I ${out ? "put out" : "changed"} ${many} of this AI${verdict ? ", " + verdict : ""}.`, url: location.href }), "_blank", "noopener");
});
$("file").addEventListener("change", e => { bring(e.target.files[0]); e.target.value = ""; });
addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("over"); });
addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("over"); });
addEventListener("drop", e => { e.preventDefault(); document.body.classList.remove("over"); bring(e.dataTransfer.files[0]); });
addEventListener("paste", e => bring([...e.clipboardData.files][0]));
addEventListener("hashchange", () => { if (ready) arrive(); });
addEventListener("resize", () => { if (ready) { paintAI(); paintMaze(); } });

(async () => {
  ours = await look(await (await fetch("ai.png")).blob());
  if (!ours) { $("state").textContent = "The picture didn't load. Try again in a minute."; return; }
  text = newMaze();
  ready = true;
  arrive();
  requestAnimationFrame(play);
})();

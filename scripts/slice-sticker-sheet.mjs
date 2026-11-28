// Cuts a sticker sheet (many objects on one transparent image) into one
// trimmed, transparent WebP per object.
//
//   node scripts/slice-sticker-sheet.mjs [sheet] [output folder]
//
// Defaults: public/images/stickers/sheet.png → public/images/stickers/
// Files are numbered in reading order (01.webp, 02.webp, …): top row first,
// left to right. Rename them to match the ids in src/lib/stickers.ts, then
// point each sticker's `image` at its file.
//
// It works by finding islands of non-transparent pixels, so the objects need
// clear gaps between them. Two that touch come out as one file.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SHEET = process.argv[2] ?? "public/images/stickers/sheet.png";
const OUT = process.argv[3] ?? "public/images/stickers";
const STEP = 4; // search on a 1/4-size copy: faster, and bridges hairline gaps inside one drawing
const MIN_AREA = 0.002; // ignore specks smaller than 0.2% of the sheet
const PAD = 12; // px of breathing room kept around each sticker
const MAX_SIDE = 512; // stickers show at ~130px, so this is plenty for sharp screens

const sheet = sharp(SHEET).ensureAlpha();
const { width: W, height: H } = await sheet.metadata();
const w = Math.ceil(W / STEP);
const h = Math.ceil(H / STEP);
const alpha = await sheet.clone().extractChannel("alpha").resize(w, h, { fit: "fill", kernel: "nearest" }).raw().toBuffer();

// flood-fill each island of opaque pixels and record its bounding box
const seen = new Uint8Array(w * h);
const boxes = [];
for (let start = 0; start < w * h; start++) {
  if (seen[start] || alpha[start] < 24) continue;
  let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    const y = (i - x) / w;
    area++;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (seen[n] || alpha[n] < 24) continue;
      seen[n] = 1;
      stack.push(n);
    }
  }
  if (area >= MIN_AREA * w * h) boxes.push({ x0, y0, x1, y1 });
}

// reading order: group into rows by vertical overlap, then left to right
boxes.sort((a, b) => a.y0 - b.y0);
const rows = [];
for (const box of boxes) {
  const row = rows.find((r) => box.y0 < r.bottom - (r.bottom - r.top) * 0.4);
  if (row) {
    row.items.push(box);
    row.bottom = Math.max(row.bottom, box.y1);
  } else {
    rows.push({ top: box.y0, bottom: box.y1, items: [box] });
  }
}
const ordered = rows.flatMap((r) => r.items.sort((a, b) => a.x0 - b.x0));

await mkdir(OUT, { recursive: true });
let n = 0;
for (const b of ordered) {
  const left = Math.max(0, b.x0 * STEP - PAD);
  const top = Math.max(0, b.y0 * STEP - PAD);
  const right = Math.min(W, (b.x1 + 1) * STEP + PAD);
  const bottom = Math.min(H, (b.y1 + 1) * STEP + PAD);
  const file = path.join(OUT, `${String(++n).padStart(2, "0")}.webp`);
  await sheet
    .clone()
    .extract({ left, top, width: right - left, height: bottom - top })
    .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(file);
  console.log(`${file}  ${right - left}x${bottom - top} at ${left},${top}`);
}
console.log(`${n} stickers cut from ${SHEET}`);

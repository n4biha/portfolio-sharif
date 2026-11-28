// Turns the colour illustration into a cream line-art sketch on a transparent
// background, for the "drawn live" entrance on the first screen.
//
//   node scripts/make-line-art.mjs
//
// Re-run it whenever public/images/nabiha-illustration.webp is replaced.
import sharp from "sharp";

const SRC = "public/images/nabiha-illustration.webp";
const OUT = "public/images/nabiha-illustration-lines.webp";
const INK = [243, 233, 216]; // --cream
const LOW = Number(process.env.LOW ?? 26); // edge strength where a line starts to show
const HIGH = Number(process.env.HIGH ?? 80); // …and where it is fully inked
const BLUR = Number(process.env.BLUR ?? 1.1); // smooths shading so only real edges survive

const { data, info } = await sharp(SRC).ensureAlpha().blur(BLUR).raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;

// Two maps to find edges in: brightness (over mid-grey, so dark and light areas
// both stand out from the empty background) and the cut-out's own silhouette.
const lum = new Float32Array(w * h);
const alpha = new Float32Array(w * h);
for (let i = 0; i < w * h; i++) {
  const a = data[i * 4 + 3] / 255;
  const l = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  lum[i] = l * a + 128 * (1 - a);
  alpha[i] = a * 255;
}

const sobel = (m, x, y) => {
  const p = (dx, dy) => m[(y + dy) * w + (x + dx)];
  const gx = p(1, -1) + 2 * p(1, 0) + p(1, 1) - p(-1, -1) - 2 * p(-1, 0) - p(-1, 1);
  const gy = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - p(-1, -1) - 2 * p(0, -1) - p(1, -1);
  return Math.hypot(gx, gy);
};

const out = Buffer.alloc(w * h * 4);
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const edge = Math.max(sobel(lum, x, y), sobel(alpha, x, y) * 0.6);
    const t = Math.min(1, Math.max(0, (edge - LOW) / (HIGH - LOW)));
    const i = (y * w + x) * 4;
    out[i] = INK[0];
    out[i + 1] = INK[1];
    out[i + 2] = INK[2];
    out[i + 3] = Math.round(t * t * (3 - 2 * t) * 255);
  }
}

await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toFile(OUT);
console.log(`wrote ${OUT} (${w}x${h})`);

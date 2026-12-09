import { chromium } from 'playwright-core';
import { CHROMIUM } from '../scripts/verify/lib.mjs';
import { writeFileSync } from 'node:fs';

/**
 * The body's stills, rendered from the approved model.
 *
 * A still is a picture of `public/models/momentum-body.glb`, drawn once
 * through the real `BodyViewer` on the dev harness (`#/dev/body`) with its
 * data colours off — one figure in the body's own colour, which says
 * nothing of any group (contract §8) — on a transparent background and
 * encoded as WebP in the browser. It is presentation only, and it is
 * regenerated from here whenever the model, its light or its framing
 * changes, never drawn by hand:
 *
 *   npx vite --port 5173 &
 *   node tools/render-body-preview.mjs <out> <azimuth> 0 0.82 off stage
 *
 * Arguments: [out-path-without-extension] [azimuth°] [width px] [quality] [state] [frame].
 * `state` is `off` — the data colours off, the default — or a fixture of the
 * dev harness (`mixed`, `held`, …), drawn with its colours.
 * A `.png` twin is written beside the WebP for inspection; do not commit it.
 *
 * **The two stills the app uses** (WP4 block 2b) stand on the stage where
 * the body will stand, until its first picture and whenever a lost
 * graphics context is being replaced — from the front, and from the back
 * for the close-up of a group that faces away (`stillWindow.ts`):
 *
 *   node tools/render-body-preview.mjs src/features/body/assets/body-still-front 0 0 0.82 off stage
 *   node tools/render-body-preview.mjs src/features/body/assets/body-still-back 180 0 0.82 off stage
 *
 * `frame` = `stage` renders the viewer in the body's box on the tallest
 * phone the app is checked on, 430 × 526 (430 × 932: the stage 59 % of the
 * height, the box from 8px under its top to 16px over its foot), with the
 * ground under the feet — and the picture keeps the **whole height of the
 * frame**, cropped only at its sides and alike, because the app lays it
 * over the box at the box's full height and in its middle. The camera
 * frames the body the same way in every box (D182), so its head and feet
 * then stand exactly where the canvas draws them, on every phone; and in
 * close-up the picture is shown through the very window the camera takes.
 * (`width px` is ignored there: the picture is as tall as the box drawn at
 * twice its size, 1052px.)
 *
 * Without `stage` the tool crops to the figure and scales it to `width
 * px`: the small preview of the Gym hub of WP3, which left with block 1b.
 */
const OUT = process.argv[2] ?? 'src/features/body/assets/body-still-front';
const AZIMUTH = Number(process.argv[3] ?? 0);
const TARGET_WIDTH = Number(process.argv[4] ?? 240);
const QUALITY = Number(process.argv[5] ?? 0.8);
const STATE = process.argv[6] ?? 'off';
const FRAME = process.argv[7] ?? 'figure';
/** The body's box on the tallest phone the app is checked on (430 × 932). */
const STAGES = {
  stage: { width: 430, height: 526 },
};
const STAGE = STAGES[FRAME] ?? null;

const browser = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 470, height: 1100 }, deviceScaleFactor: STAGE ? 2 : 3, reducedMotion: 'reduce' });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('pageerror', e));
const query = [STATE === 'off' ? '' : `fixture=${STATE}`, STAGE ? `stage=${STAGE.width}x${STAGE.height}` : ''].filter(Boolean).join('&');
await page.goto(`http://127.0.0.1:5173/Momentum-App/${query ? `?${query}` : ''}#/dev/body`, { waitUntil: 'networkidle' });
await page.waitForSelector('.body-viewer canvas', { timeout: 30000 });
await page.waitForTimeout(2500);
if (STATE === 'off') await page.click('[data-action="toggle-tint"]');
await page.waitForTimeout(500);

// Rotate by dragging: 0.55° per px, reduced motion → no coast.
if (AZIMUTH !== 0) {
  const box = await page.locator('.body-viewer canvas').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const px = -AZIMUTH / 0.55;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(cx + (px * i) / 10, cy);
  await page.mouse.up();
  await page.waitForTimeout(800);
}
console.log('angle readout', await page.locator('[data-angle]').textContent(), await page.locator('[data-view-readout]').textContent());

await page.evaluate(() => {
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  document.querySelector('main').style.background = 'transparent';
  document.querySelector('[data-host]').style.background = 'transparent';
  document.querySelector('.body-viewer__views').style.visibility = 'hidden';
  document.querySelector('.body-viewer__reset').style.visibility = 'hidden';
});
await page.waitForTimeout(600);
const canvas = page.locator('.body-viewer canvas');
const raw = await canvas.screenshot({ omitBackground: true, type: 'png' });
console.log('raw png bytes', raw.length);

const result = await page.evaluate(async ({ b64, targetWidth, quality, wholeHeight }) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] > 8) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  const pad = Math.round((maxX - minX) * 0.04);
  minX = Math.max(0, minX - pad); maxX = Math.min(w - 1, maxX + pad);
  minY = Math.max(0, minY - pad); maxY = Math.min(h - 1, maxY + pad);
  if (wholeHeight) {
    // The stage's still: the frame's whole height, and its sides cut alike
    // so the body stays on the picture's middle axis.
    const half = Math.max(w / 2 - minX, maxX + 1 - w / 2);
    minX = Math.max(0, Math.floor(w / 2 - half)); maxX = Math.min(w - 1, Math.ceil(w / 2 + half) - 1);
    minY = 0; maxY = h - 1;
  }
  const cw = maxX - minX + 1, ch = maxY - minY + 1;
  const scale = wholeHeight ? 1 : targetWidth / cw;
  const out = document.createElement('canvas');
  out.width = Math.round(cw * scale); out.height = Math.round(ch * scale);
  const og = out.getContext('2d');
  og.imageSmoothingQuality = 'high';
  og.drawImage(c, minX, minY, cw, ch, 0, 0, out.width, out.height);
  return { webp: out.toDataURL('image/webp', quality), png: out.toDataURL('image/png'), bbox: { minX, minY, cw, ch }, size: { w: out.width, h: out.height } };
}, { b64: raw.toString('base64'), targetWidth: TARGET_WIDTH, quality: QUALITY, wholeHeight: STAGE !== null });

const webp = Buffer.from(result.webp.split(',')[1], 'base64');
const png = Buffer.from(result.png.split(',')[1], 'base64');
writeFileSync(`${OUT}.webp`, webp);
writeFileSync(`${OUT}.png`, png);
console.log(JSON.stringify({ bbox: result.bbox, size: result.size, webpBytes: webp.length, pngBytes: png.length }));
await browser.close();

// Compare the same poses in study.mjs and study-picking.mjs. The sampled
// windows are strictly inside both legs, clear of seams and silhouettes.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { CHROMIUM } from '../../scripts/verify/lib.mjs';

const png = (key) => {
  const file = 'docs/v5/screenshots/body/393x852-de-CH-' + key + '-shorts.png';
  return 'data:image/png;base64,' + readFileSync(file).toString('base64');
};
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const page = await browser.newPage();
  for (const [neutral, tinted, selected] of [
    ['front', 'toene-0', 'touch-quadriceps'],
    ['ruecken', 'toene-2', 'touch-hamstringsGlutes'],
  ]) {
    for (const state of [tinted, selected]) {
      const results = await page.evaluate(
        async (sources) => {
          const [base, active] = await Promise.all(
            sources.map(async (src) => {
              const img = new Image();
              img.src = src;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0);
              return ctx;
            }),
          );
          function difference(x, y, w, h) {
            const a = base.getImageData(x, y, w, h).data;
            const b = active.getImageData(x, y, w, h).data;
            let max = 0;
            let total = 0;
            for (let i = 0; i < a.length; i++) {
              const d = Math.abs(a[i] - b[i]);
              total += d;
              max = Math.max(max, d);
            }
            return { max, mean: total / (w * h * 3) };
          }
          return [297, 379].map((x) => ({
            fabric: difference(x, 468, 44, 76),
            leg: difference(x, 582, 44, 20),
          }));
        },
        [png(neutral), png(state)],
      );
      for (const { fabric, leg } of results) {
        assert.ok(fabric.max <= 1, state + ' tinted the fabric');
        assert.ok(leg.mean > 10, state + ' lost the visible highlight');
      }
      console.log(state, results);
    }
  }
} finally {
  await browser.close();
}

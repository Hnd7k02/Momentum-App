import { chromium } from 'playwright-core';
import { CHROMIUM } from '../scripts/verify/lib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * The pictures a group lights up in (WP4 block 3b, D238).
 *
 * The workout's window on the body is a picture, and so is the body of the
 * closing screen: no second 3D body lies over the held one of the screen
 * beneath (D235). For a group to light up there, this tool draws the body
 * through the real `BodyViewer` on the dev harness — once as it stands with
 * nothing to say, and once for each group in each tone the body has for a
 * state (`?lit=<group>&tone=up|strong|hold|down`: a rise at its full, a fall
 * at its full, «hält» and «neu», a fall as it begins). Where the green
 * differs from the silent body the group lies; that piece is kept of every
 * picture: the group in its tone with the light on it, on a transparent
 * ground, cut to its own box. A pixel on its edge is part the group's and
 * part its neighbour's: it is as opaque as the group's part, in the group's
 * colour, so no pale line runs around a lit muscle on a body that steps
 * back. What holds is the figure's own surface, so its
 * picture is the group as the still has it — to stand out where the still
 * itself steps back.
 *
 * A picture is laid over the body's still (`render-body-preview.mjs`): the
 * same harness, the same stage of 430 × 526, the same crop of the sides. So
 * its place is written down in shares of the still, and it fits on every
 * phone and through every window the still is seen through.
 *
 *   npx vite --port 5173 &
 *   node tools/render-body-lit.mjs
 *
 * writes `src/features/body/assets/lit/<group>-<front|back>-<tone>.webp` for
 * every group that can be seen from that side, and
 * `src/features/body/litRegions.ts` with where each lies. Run it again
 * whenever the stills are made again: the model, its light, the framing or
 * a state's colour on the body changed. `PORT=` names another dev server.
 */
const ROOT = process.env.BODY_OUT ?? 'src/features/body';
const OUT_DIR = `${ROOT}/assets/lit`;
const TABLE = `${ROOT}/litRegions.ts`;
const GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'quadriceps', 'hamstringsGlutes', 'calves', 'forearms'];
const SIDES = [['front', 'Vorne'], ['back', 'Hinten']];
/** The green first: it finds where the group lies. Neighbours differ, so each wait sees its own tone arrive. */
const TONES = ['up', 'strong', 'hold', 'down'];
/** What the body says of itself for a tone (`data-drawn`): a fall is one word at any strength. */
const DRAWN = { up: 'up', strong: 'down', hold: 'hold', down: 'down' };
const STAGE = { width: 430, height: 526 };
const PORT = Number(process.env.PORT ?? 5173);
const QUALITY = Number(process.argv[2] ?? 0.8);
/** A group seen as a sliver from the far side is not worth a picture: at least this share of the still's pixels. */
const WORTH = 0.0015;

mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 470, height: 1100 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
const page = await ctx.newPage();
page.on('pageerror', (error) => { throw error; });
page.on('console', (msg) => {
  if (msg.type() === 'error') throw Error(msg.text());
});

/** The canvas as drawn, on a transparent ground: the body with `lit` in `tone`, from `view`. */
async function draw(lit, view, tone = 'up') {
  if (lit === 'none') {
    await page.goto('about:blank');
    await page.goto(`http://127.0.0.1:${PORT}/Momentum-App/?lit=${lit}&tone=${tone}&stage=${STAGE.width}x${STAGE.height}#/dev/body`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.body-viewer canvas', { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('.body-viewer')?.dataset.state === 'shown', null, { timeout: 30000 });
    await page.waitForTimeout(1500);
    if (view !== 'Vorne') {
      await page.locator('.body-viewer__views').getByRole('button', { name: view }).click();
      await page.waitForTimeout(900);
    }
    await page.evaluate(() => {
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
      document.querySelector('main').style.background = 'transparent';
      document.querySelector('[data-host]').style.background = 'transparent';
      document.querySelector('.body-viewer__views').style.visibility = 'hidden';
      document.querySelector('.body-viewer__reset').style.visibility = 'hidden';
    });
    await page.waitForTimeout(700);
    await page.locator('[data-action="toggle-pause"]').click();
    await page.waitForSelector('.body-viewer[data-held]');
  } else {
    await page.evaluate((detail) => window.dispatchEvent(new CustomEvent('momentum:light', { detail })), { id: lit, tone });
    await page.waitForSelector(`.body-viewer[data-drawn~="${lit}:${DRAWN[tone]}"]`);
  }
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  return (await page.locator('.body-viewer canvas').screenshot({ omitBackground: true, type: 'png' })).toString('base64');
}

/** In the page: the piece of `lit` in which `mark` differs from `base`, cut to its box, with where it lies in the still. */
async function cutOut({ base, mark, lit, quality, worth }) {
  const read = async (b64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return { canvas, context, data: context.getImageData(0, 0, canvas.width, canvas.height) };
  };
  const a = await read(base);
  const m = await read(mark);
  const b = await read(lit);
  const w = a.canvas.width, h = a.canvas.height;
  // The still's own frame: the whole height, the sides cut alike around the body (`render-body-preview.mjs`).
  let minX = w, maxX = -1;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (a.data.data[(y * w + x) * 4 + 3] > 8) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
  }
  const pad = Math.round((maxX - minX) * 0.04);
  minX = Math.max(0, minX - pad); maxX = Math.min(w - 1, maxX + pad);
  const half = Math.max(w / 2 - minX, maxX + 1 - w / 2);
  const frame = { x: Math.max(0, Math.floor(w / 2 - half)), width: 0, height: h };
  frame.width = Math.min(w - 1, Math.ceil(w / 2 + half) - 1) - frame.x + 1;

  // Where the green differs is the group; what is kept is the picture asked for.
  const out = b.context.createImageData(w, h);
  const apart = new Uint16Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const p = i * 4;
    apart[i] = Math.abs(a.data.data[p] - m.data.data[p]) + Math.abs(a.data.data[p + 1] - m.data.data[p + 1]) + Math.abs(a.data.data[p + 2] - m.data.data[p + 2]);
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1, count = 0;
  for (let i = 0; i < w * h; i += 1) {
    if (apart[i] <= 10) continue;
    const p = i * 4, x = i % w, y = (i - x) / w;
    // How much of the pixel is the group's: against the most any pixel beside it differs.
    let most = 0;
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      const at = apart[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
      if (at > most) most = at;
    }
    const share = Math.min(1, apart[i] / (most * 0.88));
    for (let c = 0; c < 3; c += 1) {
      out.data[p + c] = Math.max(0, Math.min(255, Math.round((b.data.data[p + c] - (1 - share) * a.data.data[p + c]) / share)));
    }
    out.data[p + 3] = Math.round(b.data.data[p + 3] * share);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    count += 1;
  }
  if (count < worth * frame.width * frame.height) return { count, frame, skipped: true };
  const cut = document.createElement('canvas');
  cut.width = x1 - x0 + 1; cut.height = y1 - y0 + 1;
  const whole = document.createElement('canvas');
  whole.width = w; whole.height = h;
  whole.getContext('2d').putImageData(out, 0, 0);
  cut.getContext('2d').drawImage(whole, x0, y0, cut.width, cut.height, 0, 0, cut.width, cut.height);
  return {
    count, frame,
    webp: cut.toDataURL('image/webp', quality),
    box: { x: (x0 - frame.x) / frame.width, y: y0 / frame.height, width: cut.width / frame.width, height: cut.height / frame.height },
  };
}

const entries = [];
/** The frame of each side's still: the two are cut alike around their own body, so their widths differ. */
const stills = {};
for (const [side, view] of SIDES) {
  const base = await draw('none', view);
  for (const group of GROUPS) {
    /** Whether the group is seen from this side: decided by the first tone, and the same for every one. */
    let seen = true;
    let mark = null;
    for (const tone of TONES) {
      if (!seen) break;
      const lit = await draw(group, view, tone);
      mark ??= lit;
      const result = await page.evaluate(cutOut, { base, mark, lit, quality: QUALITY, worth: WORTH });
      stills[side] = { width: result.frame.width, height: result.frame.height };
      if (group === GROUPS[0] && tone === TONES[0]) {
        const url = await page.evaluate(async ({ base, frame }) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + base;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = frame.width;
          canvas.height = frame.height;
          canvas.getContext('2d').drawImage(img, -frame.x, 0);
          return canvas.toDataURL('image/webp', 0.9);
        }, { base, frame: result.frame });
        writeFileSync(`${ROOT}/assets/body-still-${side}.webp`, Buffer.from(url.split(',')[1], 'base64'));
      }
      if (result.skipped) {
        if (tone !== TONES[0]) throw Error(`Missing ${tone} frame for ${group} on ${side}`);
        console.log(`${group} from the ${side}: ${result.count} pixels — not seen from there`);
        seen = false;
        continue;
      }
      const file = `${group}-${side}-${tone}.webp`;
      const bytes = Buffer.from(result.webp.split(',')[1], 'base64');
      writeFileSync(`${OUT_DIR}/${file}`, bytes);
      entries.push({ group, side, tone, file, box: result.box, bytes: bytes.length });
      console.log(`${group} from the ${side}, ${tone}: ${result.count} pixels, ${bytes.length} bytes`);
    }
  }
}
await browser.close();

const name = (entry) => `${entry.group}${entry.side === 'front' ? 'Front' : 'Back'}${entry.tone[0].toUpperCase()}${entry.tone.slice(1)}`;
const round = (value) => Math.round(value * 100000) / 100000;
const lines = [
  '// Made by `tools/render-body-lit.mjs` — never by hand. Run it again when the stills are made again.',
  "import type { MuscleGroup } from '../../core/model';",
  ...entries.map((entry) => `import ${name(entry)} from './assets/lit/${entry.file}';`),
  '',
  '/** The tone a group is lit in: a rise at its full, «hält» and «neu», a fall as it begins and at its full. */',
  "export type LitTone = 'up' | 'hold' | 'down' | 'strong';",
  '',
  '/** A group as it lights up, laid over the still of one side: the picture, and where it lies in shares of the still. */',
  'export interface LitRegion {',
  '  src: string;',
  '  x: number;',
  '  y: number;',
  '  width: number;',
  '  height: number;',
  '}',
  '',
  `/** The shape of each side's still, its width over its height: the two are cut around their own body. */`,
  `export const STILL_ASPECT: Readonly<Record<'front' | 'back', number>> = {`,
  `  front: ${stills.front.width} / ${stills.front.height},`,
  `  back: ${stills.back.width} / ${stills.back.height},`,
  `};`,
  '',
  "export const LIT_REGIONS: Readonly<Record<'front' | 'back', Partial<Record<MuscleGroup, Partial<Record<LitTone, LitRegion>>>>>> = {",
  ...['front', 'back'].flatMap((side) => [
    `  ${side}: {`,
    ...GROUPS.filter((group) => entries.some((entry) => entry.side === side && entry.group === group)).flatMap((group) => [
      `    ${group}: {`,
      ...entries.filter((entry) => entry.side === side && entry.group === group).map((entry) =>
        `      ${entry.tone}: { src: ${name(entry)}, x: ${round(entry.box.x)}, y: ${round(entry.box.y)}, width: ${round(entry.box.width)}, height: ${round(entry.box.height)} },`),
      '    },',
    ]),
    '  },',
  ]),
  '};',
  '',
];
writeFileSync(TABLE, lines.join('\n'));
console.log(`${entries.length} pictures, ${entries.reduce((sum, entry) => sum + entry.bytes, 0)} bytes in all; the stills are ${stills.front.width} × ${stills.front.height} and ${stills.back.width} × ${stills.back.height}`);

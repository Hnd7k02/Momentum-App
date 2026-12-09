/**
 * The colours on the body (WP4 block 2b, contract §7, §8; O11 in D205).
 *
 * Read from the picture the viewer draws on its own page (`#/dev/body`,
 * the dev server), in the body's box on the tallest phone (430 × 526), with
 * the fixtures the dev harness keeps for the colour rules. It replaces
 * `farbregeln` and `body-tones` of WP3, whose four-step palette left with
 * this block.
 *
 * **A colour on the body is a material under a light**, so no pixel is the
 * token's hex. What is held is therefore a comparison at one place: the
 * same patch of the chest, the trunk, a thigh and a shoulder, drawn in a
 * state and drawn as the body's own colour. Without a tone mapping (D165)
 * the light scales both alike, and their ratio per channel is the ratio of
 * the two materials — the contract's mix, which this suite computes from
 * `tokens.css` and nothing else.
 *
 * - the body's own colour everywhere where nothing is said, and in the
 *   neutral zone under every fixture;
 * - «hält» and «neu» one light green, «fällt» one amber whatever the
 *   figure, «steigt» from three tenths of the green at +2,1 % to all of it
 *   at +8 %, and a rise fading back to the body's colour;
 * - beside a chosen group everything else in the rest tone;
 * - the shimmer: a rim of green beyond the outline of a group that rises,
 *   and none for any other state — one draw call more, thirteen, and twelve
 *   where nothing rises; the light spot under the feet;
 * - the light on the violet stage: nothing burns out, and the body's
 *   darkest tenth still stands clear of the stage.
 *
 * It also **measures what a frame costs** with and without the shimmer —
 * printed, not held: the session's browser draws in software, and what a
 * frame costs on an iPhone only an iPhone says (the STOP report).
 *
 * Alone: it reads pictures and counts frames.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CHROMIUM, check, summary } from './lib.mjs';

const URL_DEV = process.env.BODY_URL ?? 'http://127.0.0.1:5173/Momentum-App/#/dev/body';
const OUT = process.env.BODY_SHOTS ?? '';
const BOX = { width: 430, height: 526 };

/* ── The contract's colours, from the token file ───────────────────────── */

const TOKENS = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const token = (name) => {
  const match = TOKENS.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`tokens.css does not define ${name}`);
  return match[1].trim();
};
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (from, to, share) => from.map((part, index) => part + (to[index] - part) * share);
const BASE = rgb(token('--body-base'));
const REST = rgb(token('--body-rest'));
const UP = rgb(token('--stage-up'));
const HOLD = rgb(token('--stage-hold'));
const DOWN = rgb(token('--stage-down'));
/** The recipe of `features/body/tokens.ts` (`BODY_MIX`), held there by `tokens.test.ts`. */
const MIX = { risingFrom: 0.3, risingTo: 1, holding: 0.9, falling: 0.7 };
const GLOW = { risingFrom: 0.05, risingTo: 0.15, falling: 0.04 };
/** A rise's place on its scale, +2,1 % to +8,0 %, from the shown tenths. */
const along = (tenths) => Math.max(0, Math.min(1, (tenths - 21) / (80 - 21)));
const mixAt = (tenths) => MIX.risingFrom + (MIX.risingTo - MIX.risingFrom) * along(tenths);
const glowAt = (tenths) => GLOW.risingFrom + (GLOW.risingTo - GLOW.risingFrom) * along(tenths);

/** sRGB to linear light: a ratio of two materials is a ratio of light. */
const linear = (value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const ratio = (colour, against) => colour.map((part, index) => linear(part) / linear(against[index]));
const lab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map(linear);
  const x = (0.4124 * lr + 0.3576 * lg + 0.1805 * lb) / 0.95047;
  const y = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  const z = (0.0193 * lr + 0.1192 * lg + 0.9505 * lb) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};
const deltaE = (a, b) => Math.hypot(...lab(a).map((part, index) => part - lab(b)[index]));
const text = (colour) => colour.map((part) => Math.round(part)).join(',');
const ratios = (values) => values.map((value) => value.toFixed(2)).join(' ');

/* ── The page ──────────────────────────────────────────────────────────── */

const browser = await chromium.launch({ executablePath: CHROMIUM });
const pageErrors = [];

/** Counts the draw calls to a canvas in the document and the frames that fire. */
const INSTRUMENT = () => {
  const w = window;
  w.__probe = { draws: 0, raf: 0 };
  if (w.WebGL2RenderingContext) {
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas && this.canvas.isConnected) w.__probe.draws += 1;
      return draw.apply(this, args);
    };
  }
  const raf = w.requestAnimationFrame.bind(w);
  w.requestAnimationFrame = (cb) => raf((t) => { w.__probe.raf += 1; return cb(t); });
};

async function open(fixture) {
  const ctx = await browser.newContext({ viewport: { width: 470, height: 1100 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript(INSTRUMENT);
  const page = await ctx.newPage();
  page.on('pageerror', (error) => { pageErrors.push(error.message); console.log('  pageerror:', error.message); });
  await page.goto(URL_DEV.replace('#', `?fixture=${fixture}&stage=${BOX.width}x${BOX.height}#`), { waitUntil: 'networkidle' });
  await page.locator('[data-stage-readout]', { hasText: 'shown' }).waitFor({ timeout: 30_000 });
  // The colours ease in from the body's own.
  await page.waitForTimeout(1600);
  // The picture alone: nothing of the page behind the canvas.
  await page.evaluate(() => {
    for (const element of [document.documentElement, document.body, document.querySelector('main'), document.querySelector('[data-host]')]) {
      if (element) element.style.background = 'transparent';
    }
    for (const selector of ['.body-viewer__views', '.body-viewer__reset']) {
      const element = document.querySelector(selector);
      if (element) element.style.visibility = 'hidden';
    }
  });
  await page.waitForTimeout(200);
  return { ctx, page };
}

const selected = async (page) => (await page.locator('[data-selected-readout]').textContent())?.trim();
const canvasBox = (page) => page.locator('.body-viewer canvas').boundingBox();
const probe = (page) => page.evaluate(() => ({ ...window.__probe }));
const resetProbe = (page) => page.evaluate(() => { window.__probe.draws = 0; window.__probe.raf = 0; });

/** The picture as the canvas shows it, with what lies behind it left out. */
async function picture(page, name) {
  const png = await page.locator('.body-viewer canvas').screenshot({ omitBackground: true, type: 'png', ...(OUT && name ? { path: `${OUT}/${name}.png` } : {}) });
  return png.toString('base64');
}

/**
 * Reads a picture: the median colour of the opaque pixels of each patch,
 * how many pixels are covered at all, how many of the opaque ones are burnt
 * out, the lightness of the darkest tenth of them, and — against a second
 * picture — the pixels this one covers beyond it, with their mean colour.
 */
const read = (page, png, patches, against = null) =>
  page.evaluate(async ({ png, patches, against }) => {
    const load = async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      return { data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width, h: canvas.height };
    };
    const median = (values) => {
      const sorted = [...values].sort((a, b) => a - b);
      return sorted.length ? sorted[Math.floor(sorted.length / 2)] : NaN;
    };
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lightness = (r, g, b) => {
      const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
    };
    const { data, w, h } = await load(png);
    const other = against ? await load(against) : null;
    const out = { patches: {}, covered: 0, opaque: 0, burnt: 0, beyond: 0, beyondColour: [0, 0, 0], beyondAlpha: 0 };
    const lights = [];
    for (let at = 0; at < w * h; at += 1) {
      const alpha = data[at * 4 + 3];
      if (alpha > 8) out.covered += 1;
      if (alpha > 250) {
        out.opaque += 1;
        const [r, g, b] = [data[at * 4], data[at * 4 + 1], data[at * 4 + 2]];
        if (r >= 252 && g >= 252 && b >= 252) out.burnt += 1;
        lights.push(lightness(r, g, b));
      }
      if (other && alpha > 8 && other.data[at * 4 + 3] <= 8) {
        out.beyond += 1;
        // Not premultiplied: a PNG's colour is the colour, whatever its alpha.
        out.beyondColour[0] += data[at * 4];
        out.beyondColour[1] += data[at * 4 + 1];
        out.beyondColour[2] += data[at * 4 + 2];
        out.beyondAlpha += alpha;
      }
    }
    if (out.beyond) {
      out.beyondColour = out.beyondColour.map((sum) => sum / out.beyond);
      out.beyondAlpha /= out.beyond;
    }
    lights.sort((a, b) => a - b);
    out.darkTenth = lights.length ? lights[Math.floor(lights.length / 10)] : NaN;
    out.lightMedian = lights.length ? lights[Math.floor(lights.length / 2)] : NaN;
    for (const [name, [fx, fy]] of Object.entries(patches)) {
      const cx = Math.round(fx * w);
      const cy = Math.round(fy * h);
      const channels = [[], [], []];
      for (let y = cy - 4; y <= cy + 4; y += 1) {
        for (let x = cx - 4; x <= cx + 4; x += 1) {
          const at = (y * w + x) * 4;
          if (data[at + 3] <= 250) continue;
          channels[0].push(data[at]);
          channels[1].push(data[at + 1]);
          channels[2].push(data[at + 2]);
        }
      }
      out.patches[name] = channels.map(median);
    }
    return out;
  }, { png, patches, against });

/* ── Where the patches are ─────────────────────────────────────────────── */

/** The first of the places that a tap finds the group at: a patch is where the group is drawn. */
async function find(page, group, places) {
  const box = await canvasBox(page);
  for (const [fx, fy] of places) {
    await page.getByRole('button', { name: 'clear selection' }).click();
    await page.waitForTimeout(360);
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(140);
    if ((await selected(page)) === group) {
      await page.getByRole('button', { name: 'clear selection' }).click();
      await page.waitForTimeout(360);
      return [fx, fy];
    }
  }
  await page.getByRole('button', { name: 'clear selection' }).click();
  return null;
}

const PLACES = {
  chest: [[0.45, 0.3], [0.44, 0.31], [0.46, 0.29]],
  core: [[0.5, 0.42], [0.5, 0.4], [0.5, 0.44]],
  quadriceps: [[0.44, 0.63], [0.44, 0.6], [0.43, 0.66]],
  shoulders: [[0.35, 0.265], [0.34, 0.27], [0.36, 0.26], [0.345, 0.28], [0.33, 0.275]],
};
/** The neutral zone: the forehead, which no state ever reaches. */
const FOREHEAD = [0.5, 0.128];

const pictures = {};
let PATCHES = null;

/* ── Nothing said: the body's own colour ───────────────────────────────── */
{
  const { ctx, page } = await open('empty');
  const found = {};
  for (const [group, places] of Object.entries(PLACES)) found[group] = await find(page, group, places);
  check('a patch is found on the chest, the trunk, a thigh and a shoulder', Object.values(found).every(Boolean), JSON.stringify(found));
  PATCHES = { ...Object.fromEntries(Object.entries(found).filter(([, place]) => place)), forehead: FOREHEAD };
  check('a tap on the forehead chooses nothing: the neutral zone', (await find(page, 'none', [FOREHEAD])) === null);
  await page.waitForTimeout(600);
  pictures.empty = await picture(page, 'empty');
  const empty = await read(page, pictures.empty, PATCHES);
  pictures.emptyRead = empty;
  console.log(`  the body's own colour as drawn: chest ${text(empty.patches.chest)}, trunk ${text(empty.patches.core)}, thigh ${text(empty.patches.quadriceps)}, shoulder ${text(empty.patches.shoulders)}, forehead ${text(empty.patches.forehead)}`);
  console.log(`  light: median L* ${empty.lightMedian.toFixed(1)}, darkest tenth L* ${empty.darkTenth.toFixed(1)}, burnt out ${empty.burnt} of ${empty.opaque} px`);

  // The light on the violet stage (contract §8): the stage's lightest
  // colour, the first of its gradient, reads L* 45.
  const stage = lab(rgb(token('--stage-surface')))[0];
  check('nothing of the body burns out under its light', empty.burnt / empty.opaque < 0.005, `${empty.burnt} of ${empty.opaque} px at white`);
  check('the body\'s own colour is light: the chest reads above L* 80', lab(empty.patches.chest)[0] > 80, lab(empty.patches.chest)[0].toFixed(1));
  check('and its darkest tenth still stands clear of the stage\'s lightest violet', empty.darkTenth - stage > 10, `L* ${empty.darkTenth.toFixed(1)} against ${stage.toFixed(1)}`);
  // One colour: the body says nothing, so no patch has a hue of its own.
  const hues = ['chest', 'core', 'quadriceps', 'shoulders', 'forehead'].map((name) => Math.hypot(lab(empty.patches[name])[1], lab(empty.patches[name])[2]));
  check('with nothing trained the body has no colour of a state anywhere', Math.max(...hues) < 6, hues.map((hue) => hue.toFixed(1)).join(' '));

  // One frame is twelve draw calls where nothing rises.
  await page.getByRole('button', { name: 'pause', exact: true }).click();
  await page.waitForTimeout(400);
  await resetProbe(page);
  await page.locator('[data-muscle="chest"]').first().click();
  await page.waitForTimeout(500);
  const held = await probe(page);
  check('a frame is twelve draw calls where nothing rises', held.draws === 12, `${held.draws} draw calls`);

  // Beside a chosen group everything else stands in the rest tone.
  const chosen = await read(page, await picture(page, 'empty-chest-chosen'), PATCHES);
  const wanted = ratio(REST, BASE);
  for (const name of ['core', 'quadriceps', 'shoulders', 'forehead']) {
    const got = ratio(chosen.patches[name], empty.patches[name]);
    check(`beside a chosen group the ${name} steps back into the rest tone`, got.every((part, index) => Math.abs(part - wanted[index]) < 0.06), `${ratios(got)} for ${ratios(wanted)}`);
  }
  const own = ratio(chosen.patches.chest, empty.patches.chest);
  check('and the chosen group keeps its own', own.every((part) => Math.abs(part - 1) < 0.04), ratios(own));
  await ctx.close();
}

const emptyRead = pictures.emptyRead;
/** A patch against the same patch of the body's own colour. */
const against = (reading, name) => ratio(reading.patches[name], emptyRead.patches[name]);
/**
 * What a patch must read against the body's own colour: the material's
 * mix, which the light scales as it scales the body's colour — and the
 * state's own glow, which no light scales, so it counts for more where the
 * body is darker.
 */
const wantedAt = (name, tint, share, glow = 0) =>
  ratio(mix(BASE, tint, share), BASE).map((part, index) => part + (glow * linear(tint[index])) / linear(emptyRead.patches[name][index]));
/** Whether a ratio is the contract's, within what a highlight on the surface moves it by. */
const near = (got, wanted, by = 0.05) => got.every((part, index) => Math.abs(part - wanted[index]) < by);
const drawn = (page) => page.locator('.body-viewer').getAttribute('data-drawn');
const tones = (said) => Object.fromEntries((said ?? '').split(' ').map((part) => part.split(':')));

/* ── «hält» and «neu»: one light green, and no shimmer ─────────────────── */
let heldRead = null;
{
  const { ctx, page } = await open('held');
  pictures.held = await picture(page, 'held');
  const held = await read(page, pictures.held, PATCHES, pictures.empty);
  heldRead = held;
  for (const name of ['chest', 'core', 'quadriceps', 'shoulders']) {
    const wanted = wantedAt(name, HOLD, MIX.holding);
    check(`«hält» on the ${name} is the light green, nine tenths of it`, near(against(held, name), wanted), `${ratios(against(held, name))} for ${ratios(wanted)}`);
  }
  check('the neutral zone takes no state: the forehead is the body\'s own colour', near(against(held, 'forehead'), [1, 1, 1], 0.03), ratios(against(held, 'forehead')));
  check('«hält» has no shimmer: the picture covers what the body alone covers', held.beyond < 40, `${held.beyond} px beyond the body`);
  const said = tones(await drawn(page));
  check('and the viewer says so of all ten groups', Object.values(said).every((tone) => tone === 'hold') && Object.keys(said).length === 10, JSON.stringify(said));
  await ctx.close();
}

/* ── «steigt»: from three tenths to all of the green, with its shimmer ─── */
{
  const { ctx, page } = await open('greens');
  pictures.greens = await picture(page, 'greens');
  const greens = await read(page, pictures.greens, PATCHES, pictures.empty);
  // Chest and thighs at +2,1 %, trunk and shoulders at +8 %.
  for (const [name, share, glow, figure] of [
    ['chest', MIX.risingFrom, GLOW.risingFrom, '+2,1 %'],
    ['quadriceps', MIX.risingFrom, GLOW.risingFrom, '+2,1 %'],
    ['core', MIX.risingTo, GLOW.risingTo, '+8 %'],
    ['shoulders', MIX.risingTo, GLOW.risingTo, '+8 %'],
  ]) {
    const wanted = wantedAt(name, UP, share, glow);
    check(`«steigt» at ${figure} on the ${name} is ${share === 1 ? 'all' : 'three tenths'} of the green, with its glow`, near(against(greens, name), wanted, 0.06), `${ratios(against(greens, name))} for ${ratios(wanted)}`);
  }
  const greener = (name) => lab(greens.patches[name])[1];
  check('the stronger rise is the greener one', greener('core') < greener('chest') - 15 && greener('chest') < lab(emptyRead.patches.chest)[1] - 5, `a* ${greener('core').toFixed(1)} at +8 %, ${greener('chest').toFixed(1)} at +2,1 %, ${lab(emptyRead.patches.chest)[1].toFixed(1)} unsaid`);
  const said = tones(await drawn(page));
  check('the viewer says «up» of the four that rise and «hold» of the six beside them', ['chest', 'quadriceps', 'core', 'shoulders'].every((id) => said[id] === 'up') && Object.values(said).filter((tone) => tone === 'hold').length === 6, JSON.stringify(said));

  // The shimmer: a rim beyond the outline, in the shimmer's green.
  const shimmer = rgb(token('--body-shimmer'));
  check('a group that rises has a shimmer: a rim beyond the body\'s outline', greens.beyond > 600, `${greens.beyond} px beyond the body`);
  check('and the rim is the shimmer\'s green, running out', deltaE(greens.beyondColour, shimmer) < 12 && greens.beyondAlpha < 90, `${text(greens.beyondColour)} for ${text(shimmer)}, mean alpha ${greens.beyondAlpha.toFixed(0)} of 255`);

  // Thirteen draw calls: the twelve and the one mesh of every shimmer.
  await page.getByRole('button', { name: 'pause', exact: true }).click();
  await page.waitForTimeout(400);
  await resetProbe(page);
  await page.locator('[data-muscle="chest"]').first().click();
  await page.waitForTimeout(500);
  const frame = await probe(page);
  check('a frame is thirteen draw calls where something rises: every shimmer is one mesh', frame.draws === 13, `${frame.draws} draw calls`);
  await ctx.close();

  // What the weakest rise and «hält» differ by on the body: reported, not
  // held — both are light greens by the owner's choice (O11), and the
  // shimmer is what sets a rise apart.
  console.log(`  the weakest rise against «hält» on the chest: ΔE ${deltaE(greens.patches.chest, heldRead.patches.chest).toFixed(1)} (${text(greens.patches.chest)} against ${text(heldRead.patches.chest)})`);
}

/* ── «fällt»: one amber, whatever the figure, and no shimmer ───────────── */
{
  const { ctx, page } = await open('ambers');
  const ambers = await read(page, await picture(page, 'ambers'), PATCHES, pictures.empty);
  // Chest and thighs at −2,1 %, trunk and shoulders at −12 %.
  for (const name of ['chest', 'core', 'quadriceps', 'shoulders']) {
    const wanted = wantedAt(name, DOWN, MIX.falling, GLOW.falling);
    check(`«fällt» on the ${name} is the amber, seven tenths of it`, near(against(ambers, name), wanted, 0.06), `${ratios(against(ambers, name))} for ${ratios(wanted)}`);
  }
  // One tone: the same material on both, so the same mix once the glow is taken off.
  const bare = (name) => against(ambers, name).map((part, index) => part - (GLOW.falling * linear(DOWN[index])) / linear(emptyRead.patches[name][index]));
  const spread = bare('chest').map((part, index) => Math.abs(part - bare('core')[index]));
  check('a fall has one tone: −2,1 % and −12 % are the same amber', Math.max(...spread) < 0.06, ratios(spread));
  check('«fällt» has no shimmer', ambers.beyond < 40, `${ambers.beyond} px beyond the body`);
  const said = tones(await drawn(page));
  check('and the viewer says «down» of the four', ['chest', 'quadriceps', 'core', 'shoulders'].every((id) => said[id] === 'down'), JSON.stringify(said));
  await ctx.close();
}

/* ── A rise fading back to the body's colour ───────────────────────────── */
{
  const { ctx, page } = await open('fading');
  const fading = await read(page, await picture(page, 'fading'), PATCHES, pictures.empty);
  // The chest fresh, the thighs a third gone, the shoulders two thirds, the trunk all the way.
  const green = (name) => lab(emptyRead.patches[name])[1] - lab(fading.patches[name])[1];
  check('a rise fades evenly: fresh, a third gone, two thirds gone, gone', green('chest') > green('quadriceps') + 4 && green('quadriceps') > green('shoulders') + 4 && green('shoulders') > green('core') + 4, ['chest', 'quadriceps', 'shoulders', 'core'].map((name) => green(name).toFixed(1)).join(' > '));
  check('faded all the way it is the body\'s own colour again', near(against(fading, 'core'), [1, 1, 1], 0.03), ratios(against(fading, 'core')));
  // A third gone: a third less of the mix and of the glow.
  const third = wantedAt('quadriceps', UP, mixAt(60) * (1 - 4 / 11), glowAt(60) * (1 - 4 / 11));
  check('a third gone it is the rise\'s own mix, less that third', near(against(fading, 'quadriceps'), third, 0.06), `${ratios(against(fading, 'quadriceps'))} for ${ratios(third)}`);
  await ctx.close();
}

/* ── The light spot under the feet ─────────────────────────────────────── */
{
  const { ctx, page } = await open('empty');
  const png = await picture(page, null);
  const spot = await page.evaluate(async ({ png }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    // Between the feet, on the ground: the disc alone.
    const at = ctx.getImageData(Math.round(canvas.width * 0.5), Math.round(canvas.height * 0.925), 1, 1).data;
    const beside = ctx.getImageData(Math.round(canvas.width * 0.08), Math.round(canvas.height * 0.925), 1, 1).data;
    return { at: [...at], beside: [...beside] };
  }, { png });
  check('under the feet lies a light spot that runs out to nothing', spot.at[3] > 20 && spot.beside[3] <= 8, `alpha ${spot.at[3]} between the feet, ${spot.beside[3]} at the frame's side`);
  await ctx.close();
}

/* ── What a frame costs, with and without the shimmer (printed) ────────── */
{
  const cost = async (fixture) => {
    const ctx = await browser.newContext({ viewport: { width: 470, height: 1100 }, deviceScaleFactor: 2, hasTouch: true });
    await ctx.addInitScript(INSTRUMENT);
    const page = await ctx.newPage();
    await page.goto(URL_DEV.replace('#', `?fixture=${fixture}&stage=${BOX.width}x${BOX.height}#`), { waitUntil: 'networkidle' });
    await page.locator('[data-stage-readout]', { hasText: 'shown' }).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    const box = await canvasBox(page);
    const y = box.y + box.height * 0.5;
    await resetProbe(page);
    const start = Date.now();
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    // A turn of two seconds, a step every 16 ms.
    for (let step = 1; step <= 120; step += 1) {
      await page.mouse.move(box.x + box.width * (0.2 + (0.6 * step) / 120), y);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    const ms = Date.now() - start;
    const counted = await probe(page);
    await ctx.close();
    return { frames: counted.raf, draws: counted.draws, ms };
  };
  const without = await cost('held');
  const withShimmer = await cost('greens');
  const per = (run) => (run.frames ? run.ms / run.frames : NaN);
  console.log(`  a turn of 120 steps (${without.ms} ms) without a shimmer: ${without.frames} frames, ${(without.draws / Math.max(1, without.frames)).toFixed(1)} draw calls a frame, ${per(without).toFixed(1)} ms a frame`);
  console.log(`  a turn of 120 steps (${withShimmer.ms} ms) with four shimmers: ${withShimmer.frames} frames, ${(withShimmer.draws / Math.max(1, withShimmer.frames)).toFixed(1)} draw calls a frame, ${per(withShimmer).toFixed(1)} ms a frame`);
  console.log('  (software rendering: the two are compared with each other, not with a phone)');
  check('a turn draws every frame it runs, with the shimmer and without', without.frames > 20 && withShimmer.frames > 20, `${without.frames} and ${withShimmer.frames} frames`);
}

check('no page of this suite threw an error nothing caught', pageErrors.length === 0, pageErrors.join(' | '));

await browser.close();
process.exit(summary() ? 0 : 1);

/**
 * The colours on the body (contract §7, §8): green for who gets better, red
 * for who gets weaker or neglects a muscle, and neutral in between.
 *
 * Read from the picture the viewer draws on its own page (`#/dev/body`,
 * the dev server), in the body's box on the tallest phone (430 × 526), with
 * the fixtures the dev harness keeps for the colour rules.
 *
 * **A colour on the body is a pigment under a light**, so no pixel is the
 * token's hex, and none is held to one. What is held is what an eye must be
 * able to tell, at one place at a time: the same patch of the chest, the
 * trunk, a thigh and a shoulder, drawn in one state and in another — which
 * hue it has, and which of the two is the stronger one (L*a*b*).
 *
 * - one figure, all of its own surface, where nobody trained anything, and
 *   that surface in the neutral zone under every fixture;
 * - «hält» and «neu» that very surface: nothing marks them off from the head
 *   and the hands; a group nobody trains beside trained ones a shade duller;
 * - «steigt» green, and clearly so from the first figure on: stronger from
 *   +1,8 % to +6 %, softer on first sessions; a rise nobody keeps up goes
 *   back to that neutral;
 * - «fällt» from amber at −2,6 % to red at −8 %, and «überfällig» the same
 *   way from day 15 to day 28;
 * - beside a chosen group everything else in the rest tone;
 * - nothing glows: no state's picture covers more than the figure itself,
 *   and a frame is twelve draw calls whatever rises; the light spot under
 *   the feet;
 * - the light on the violet stage: nothing burns out, and even the cloth of
 *   the shorts, its darkest part, is no violet of the stage.
 *
 * It also **measures what a frame costs** — printed, not held: the session's
 * browser draws in software, and what a frame costs on an iPhone only an
 * iPhone says.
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
/** How much colour there is in it, and which: red 30 to 45, amber 60 to 90, green 140 to 170 degrees. */
const chroma = (colour) => Math.hypot(lab(colour)[1], lab(colour)[2]);
const hue = (colour) => ((Math.atan2(lab(colour)[2], lab(colour)[1]) * 180) / Math.PI + 360) % 360;
const said = (colour) => `${text(colour)}, hue ${hue(colour).toFixed(0)}°, chroma ${chroma(colour).toFixed(0)}`;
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

/**
 * The first of the places that lies on the body and that a tap finds the
 * group at: a patch is where the group is drawn, and a tap reaches a group
 * from twelve pixels beside it.
 */
async function find(page, group, places) {
  const box = await canvasBox(page);
  const drawnAt = (await read(page, await picture(page, null), Object.fromEntries(places.map((place, at) => [at, place])))).patches;
  for (const [fx, fy] of places.filter((_, at) => Number.isFinite(drawnAt[at][0]))) {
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
  shoulders: [[0.37, 0.31], [0.36, 0.3], [0.365, 0.29], [0.355, 0.31], [0.35, 0.29], [0.36, 0.27], [0.35, 0.265]],
};
/** The neutral zone: the forehead, which no state ever reaches. */
const FOREHEAD = [0.5, 0.128];
/** The cloth of the shorts, on the outer thigh. */
const SHORTS = [0.45, 0.545];

const pictures = {};
let PATCHES = null;

/* ── Nothing said: the body's own colour ───────────────────────────────── */
{
  const { ctx, page } = await open('empty');
  const found = {};
  for (const [group, places] of Object.entries(PLACES)) found[group] = await find(page, group, places);
  check('a patch is found on the chest, the trunk, a thigh and a shoulder', Object.values(found).every(Boolean), JSON.stringify(found));
  PATCHES = { ...Object.fromEntries(Object.entries(found).filter(([, place]) => place)), forehead: FOREHEAD, cloth: SHORTS };
  check('a tap on the forehead chooses nothing: the neutral zone', (await find(page, 'none', [FOREHEAD])) === null);
  await page.waitForTimeout(600);
  pictures.empty = await picture(page, 'empty');
  const empty = await read(page, pictures.empty, PATCHES);
  pictures.emptyRead = empty;
  console.log(`  the body's own colour as drawn: chest ${text(empty.patches.chest)}, trunk ${text(empty.patches.core)}, thigh ${text(empty.patches.quadriceps)}, shoulder ${text(empty.patches.shoulders)}, forehead ${text(empty.patches.forehead)}`);
  console.log(`  light: median L* ${empty.lightMedian.toFixed(1)}, darkest tenth L* ${empty.darkTenth.toFixed(1)}, burnt out ${empty.burnt} of ${empty.opaque} px`);

  // The light on the violet stage (contract §8), against the stage's
  // lightest colour, the first of its gradient.
  const stage = rgb(token('--stage-surface'));
  check('nothing of the body burns out under its light', empty.burnt / empty.opaque < 0.005, `${empty.burnt} of ${empty.opaque} px at white`);
  check('the body\'s own colour is light: the chest reads above L* 80', lab(empty.patches.chest)[0] > 80, lab(empty.patches.chest)[0].toFixed(1));
  // The shorts are as dark as the stage, so what sets them off is that they have no colour of it.
  const cloth = empty.patches.cloth;
  check('and the cloth, its darkest part, stands clear of the stage\'s violet', deltaE(cloth, stage) > 40 && chroma(cloth) < 12, `${said(cloth)}, ΔE ${deltaE(cloth, stage).toFixed(0)}`);
  // One colour: the body says nothing, so no patch has a hue of its own.
  const hues = ['chest', 'core', 'quadriceps', 'shoulders', 'forehead'].map((name) => Math.hypot(lab(empty.patches[name])[1], lab(empty.patches[name])[2]));
  check('with nothing trained the body has no colour of a state anywhere', Math.max(...hues) < 6, hues.map((hue) => hue.toFixed(1)).join(' '));

  // One frame is twelve draw calls.
  await page.getByRole('button', { name: 'pause', exact: true }).click();
  await page.waitForTimeout(400);
  await resetProbe(page);
  await page.locator('[data-muscle="chest"]').first().click();
  await page.waitForTimeout(500);
  const held = await probe(page);
  check('a frame is twelve draw calls where nothing rises', held.draws === 12, `${held.draws} draw calls`);

  // Beside a chosen group everything else stands in the rest tone.
  const chosen = await read(page, await picture(page, 'empty-chest-chosen'), PATCHES);
  for (const name of ['core', 'quadriceps', 'shoulders', 'forehead']) {
    // A good quarter darker, and evenly so: a step back, and no colour of a state.
    const got = ratio(chosen.patches[name], empty.patches[name]);
    check(`beside a chosen group the ${name} steps back into the rest tone`, Math.max(...got) < 0.85 && Math.min(...got) > 0.6 && Math.max(...got) - Math.min(...got) < 0.06, ratios(got));
  }
  const own = ratio(chosen.patches.chest, empty.patches.chest);
  check('and the chosen group keeps its own', own.every((part) => Math.abs(part - 1) < 0.04), ratios(own));
  await ctx.close();
}

const emptyRead = pictures.emptyRead;
const FOUR = ['chest', 'core', 'quadriceps', 'shoulders'];
/** A patch against the same patch of the body's own colour, per channel, in light. */
const against = (reading, name) => ratio(reading.patches[name], emptyRead.patches[name]);
const near = (got, wanted, by = 0.05) => got.every((part, index) => Math.abs(part - wanted[index]) < by);
const drawn = (page) => page.locator('.body-viewer').getAttribute('data-drawn');
const tones = (words) => Object.fromEntries((words ?? '').split(' ').map((part) => part.split(':')));
/** The four patches of a fixture, its picture beyond the body, and what the viewer says it draws. */
async function shows(fixture) {
  const { ctx, page } = await open(fixture);
  const png = await picture(page, fixture);
  pictures[fixture] = png;
  const reading = await read(page, png, PATCHES, pictures.empty);
  return { ctx, page, reading, at: (name) => reading.patches[name], words: tones(await drawn(page)) };
}

/* ── «hält» and «neu»: the figure's own surface ────────────────────────── */
let heldRead = null;
{
  const { ctx, reading, at, words } = await shows('held');
  heldRead = reading;
  for (const name of FOUR) {
    check(`«hält» on the ${name} is the figure's own surface: no colour, and nothing that marks it off`, near(against(reading, name), [1, 1, 1], 0.03) && chroma(at(name)) < 6, `${ratios(against(reading, name))}, ${said(at(name))}`);
  }
  check('the neutral zone takes no state: the forehead is the body\'s own colour', near(against(reading, 'forehead'), [1, 1, 1], 0.03), ratios(against(reading, 'forehead')));
  check('«hält» covers what the figure covers: nothing glows', reading.beyond < 40, `${reading.beyond} px beyond the body`);
  check('and the viewer says so of all ten groups', Object.values(words).every((tone) => tone === 'hold') && Object.keys(words).length === 10, JSON.stringify(words));
  await ctx.close();
}

/* ── Nobody trains it: a shade duller, beside what is trained ──────────── */
{
  const { ctx, reading, words } = await shows('study');
  for (const name of ['core', 'quadriceps']) {
    const got = against(reading, name);
    check(`the ${name} nobody trains is a shade duller, evenly so, and no colour of a state`, Math.max(...got) < 0.85 && Math.min(...got) > 0.65 && Math.max(...got) - Math.min(...got) < 0.06, ratios(got));
  }
  check('while the head stays the figure\'s own surface', near(against(reading, 'forehead'), [1, 1, 1], 0.03), ratios(against(reading, 'forehead')));
  check('and the viewer says «base» of both', words.core === 'base' && words.quadriceps === 'base', JSON.stringify(words));
  await ctx.close();
}

/* ── «steigt»: green from the first figure on ──────────────────────────── */
{
  const { ctx, page, reading: greens, at, words } = await shows('greens');
  // Chest and thighs at +1,8 %, trunk and shoulders at +6 %.
  for (const [name, figure] of [['chest', '+1,8 %'], ['quadriceps', '+1,8 %'], ['core', '+6 %'], ['shoulders', '+6 %']]) {
    check(`«steigt» at ${figure} on the ${name} is a green`, hue(at(name)) > 135 && hue(at(name)) < 175, said(at(name)));
    const apart = deltaE(at(name), heldRead.patches[name]);
    check(`and nobody takes it for «hält»`, apart > 20, `ΔE ${apart.toFixed(1)}`);
  }
  check('the stronger rise is the greener one', Math.min(chroma(at('core')), chroma(at('shoulders'))) > Math.max(chroma(at('chest')), chroma(at('quadriceps'))) + 6, FOUR.map((name) => `${name} ${chroma(at(name)).toFixed(0)}`).join(', '));
  check('the viewer says «up» of the five that rise and «hold» of the five beside them', [...FOUR, 'forearms'].every((id) => words[id] === 'up') && Object.values(words).filter((tone) => tone === 'hold').length === 5, JSON.stringify(words));

  // Nothing glows around a muscle, and no draw call is added for a rise.
  check('a group that rises is green on the muscle and nowhere else', greens.beyond < 40, `${greens.beyond} px beyond the body`);
  await page.getByRole('button', { name: 'pause', exact: true }).click();
  await page.waitForTimeout(400);
  await resetProbe(page);
  await page.locator('[data-muscle="chest"]').first().click();
  await page.waitForTimeout(500);
  const frame = await probe(page);
  check('a frame is twelve draw calls where something rises too', frame.draws === 12, `${frame.draws} draw calls`);
  await ctx.close();
}

/* ── «fällt» and «überfällig»: from amber to red ───────────────────────── */
{
  const falling = await shows('ambers');
  const amber = (colour) => hue(colour) > 52 && hue(colour) < 92;
  const red = (colour) => hue(colour) > 18 && hue(colour) < 48;
  // Chest and thighs at −2,6 %, trunk and shoulders at −8 %.
  for (const name of ['chest', 'quadriceps']) {
    check(`«fällt» at −2,6 % on the ${name} is an amber`, amber(falling.at(name)) && chroma(falling.at(name)) > 25, said(falling.at(name)));
  }
  for (const name of ['core', 'shoulders']) {
    check(`«fällt» at −8 % on the ${name} is a red`, red(falling.at(name)) && chroma(falling.at(name)) > 45, said(falling.at(name)));
  }
  check('nothing glows around a fall', falling.reading.beyond < 40, `${falling.reading.beyond} px beyond the body`);
  check('and the viewer says «down» of the five', [...FOUR, 'back'].every((id) => falling.words[id] === 'down'), JSON.stringify(falling.words));

  // The chest on day 15, the thighs on day 21, trunk and shoulders from day 28 on.
  const overdue = await shows('overdue');
  check('«überfällig» begins where a fall begins', deltaE(overdue.at('chest'), falling.at('chest')) < 3, said(overdue.at('chest')));
  check('a week later it is on its way to red', hue(overdue.at('quadriceps')) < hue(falling.at('quadriceps')) - 6 && !red(falling.at('quadriceps')), `${said(overdue.at('quadriceps'))}, from hue ${hue(falling.at('quadriceps')).toFixed(0)}°`);
  for (const [name, day] of [['core', 28], ['shoulders', 60]]) {
    check(`on day ${day} the ${name} is all red`, deltaE(overdue.at(name), falling.at(name)) < 3, said(overdue.at(name)));
  }
  check('nor around a neglect', overdue.reading.beyond < 40, `${overdue.reading.beyond} px beyond the body`);
  check('and the viewer says «down» of the four', FOUR.every((id) => overdue.words[id] === 'down'), JSON.stringify(overdue.words));
  await falling.ctx.close();
  await overdue.ctx.close();
}

/* ── A rise nobody keeps up goes back to neutral ───────────────────────── */
{
  const { ctx, at, words } = await shows('fading');
  // The chest fresh, the thighs a quarter gone, the shoulders three quarters, the trunk all the way.
  const green = (name) => lab(emptyRead.patches[name])[1] - lab(at(name))[1];
  check('a rise fades evenly: fresh, a quarter gone, three quarters gone', green('chest') > green('quadriceps') + 4 && green('quadriceps') > green('shoulders') + 4 && green('shoulders') > 2, ['chest', 'quadriceps', 'shoulders'].map((name) => green(name).toFixed(1)).join(' > '));
  check('faded all the way it is neutral: what «hält» looks like', deltaE(at('core'), heldRead.patches.core) < 3 && words.core === 'hold', `${said(at('core'))}, drawn as ${words.core}`);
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

/* ── What a frame costs (printed) ──────────────────────────────────────── */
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
  const run = await cost('greens');
  console.log(`  a turn of 120 steps (${run.ms} ms): ${run.frames} frames, ${(run.draws / Math.max(1, run.frames)).toFixed(1)} draw calls a frame, ${(run.ms / Math.max(1, run.frames)).toFixed(1)} ms a frame (software rendering, no phone)`);
  check('a turn draws every frame it runs', run.frames > 20, `${run.frames} frames`);
}

check('no page of this suite threw an error nothing caught', pageErrors.length === 0, pageErrors.join(' | '));

await browser.close();
process.exit(summary() ? 0 : 1);

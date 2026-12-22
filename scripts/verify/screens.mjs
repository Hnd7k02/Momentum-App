import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { CHROMIUM, check, summary, onboard, settle, clipped, leaveSearch, smallTargets, startFree, textContrast, typeSet } from './lib.mjs';

/**
 * Every screen at 320, 393 and 430, in German and in English (WP4 block
 * 6, items 1 and 4 of the owner's order of 10 December 2026).
 *
 * The other suites hold a screen where they prove what it does. This one
 * walks all of them in one go, on a preview build that holds the check
 * profile, and holds each to the same six things:
 *
 * - **no wider than the screen**, nothing cut sideways by what clips it;
 * - **no text cut off**: no element's words wider or taller than its box,
 *   none ended by an ellipsis, none running out of the screen;
 * - **every control holds its words and its icons**: no line of its text
 *   past the edge of its own box, no icon pressed out of its size or
 *   shape, nor cut by what clips it inside the control (`controlsInside`);
 * - **nothing overlapping**: no run of text lies over another, and no
 *   control over another — read from the boxes of what is seen, the em
 *   box of a line and not its line box, which is taller than its letters;
 * - **every control a target of 44px** — with the contract's one
 *   exception, seven in a row that never wraps: a mark of the weekly
 *   target and a day of «Letzte 7 Tage» are 44px high and their share of
 *   the row wide where seven of 44px do not fit;
 * - **every text at 4.5:1 at its pixels** (3:1 for large text), down the
 *   page.
 *
 * **And in English nothing is left German.** Every text that is seen or
 * read out — the words on the screen, the names of controls, the text a
 * screen reader gets — is searched for a word that stands in the German
 * catalogue or in a German exercise name and in no English one, and for
 * an umlaut. The words are read from the app's own catalogues, so a new
 * German string is held without a line here. What the device's data says
 * is the data's: the check profile's plan «Beine» is a name somebody
 * typed, and is named below.
 *
 * The screens: Home fresh and filled, top and end; the settings fresh and
 * filled; PR empty and filled; Pläne empty and filled; a group's
 * detail and an exercise's, its comparison folded away and open, from Home
 * and from «Alle Muskelgruppen»; the
 * bodyweight; «Letzte 7 Tage» with and without a workout, on the day
 * with two and on a day whose workout runs, and the workout of a past day; the pause, on and moved; the credits; the question before
 * deleting; the question before an import; a plan, its handle's sheet, the
 * search empty, typed and without a hit, an exercise of one's own; the
 * chooser; the workout with an open row, a record, a row filled by one tap
 * that waits for its check, the question at an implausible set, a row that
 * says what is missing, the other exercises, the bodyweight's card and its
 * sheet over the workout, an exercise's detail over it, and the search as
 * a swap; the closing; the
 * chooser again, with today's ended workout under «Heute»; and
 * «Als Plan speichern» after a free workout. The introduction's pages are
 * `onboarding.mjs`'s, in both languages.
 *
 * **And the dock where it is short**, in both languages, with «Training
 * starten» and with «Training fortsetzen»: its words are the widest on
 * Home. At 320, 360, 375, 393 and 430, at 262 and 250 — a 393 and a 375
 * with the page zoomed to 150 % — and with a least size of type of 16px
 * at 320 to 393 (below, «The dock where it is short»).
 *
 * `WIDTHS`, `DOCK_WIDTHS`, `DOCK_LEAST_TYPE` (0: none), `DOCK_LEAST_TYPE_WIDTHS`
 * and `LANGUAGES` choose (an empty `WIDTHS` walks only the dock);
 * `SHOTS=<dir>` writes a picture of every state. Alone: Home's body draws
 * beneath.
 */
const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const URL_PREVIEW = process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const WIDTHS = (process.env.WIDTHS ?? '320,393,430').split(',').map(Number).filter((width) => width > 0);
const LANGUAGES = (process.env.LANGUAGES ?? 'de,en').split(',');
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const OUT = process.env.SHOTS ?? '';
const DAY = '2026-11-19';
/** The Friday before `DAY`: the check profile's day with two workouts (D250). */
const LAST_FRIDAY = '2026-11-13';
const BODY = 4.5;
const LARGE = 3;
if (OUT) mkdirSync(OUT, { recursive: true });

/** The Zurich noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

/* ── The app's own words ───────────────────────────────────────────────── */

// The catalogues and the exercises' names, read from the source they are
// written in: the words a walk taps, and what counts as German.
const bundled = await build({
  stdin: {
    contents: "export { de } from './src/i18n/de'; export { en } from './src/i18n/en'; export { pr } from './src/i18n/words/pr'; export { EXERCISE_CATALOGUE } from './src/core/gym/catalogue';",
    resolveDir: ROOT,
    loader: 'ts',
  },
  bundle: true, format: 'esm', write: false, platform: 'node', logLevel: 'silent',
});
const source = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
/** The PR room's words stand in a file of their own, German and English in pairs. */
const wordsOfRoom = (at) => Object.fromEntries(Object.entries(source.pr).map(([key, pair]) => [key, pair[at]]));
const CATALOGUE = { de: { ...source.de, ...wordsOfRoom(0) }, en: { ...source.en, ...wordsOfRoom(1) } };
const wordsOf = (text) => String(text).toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
const english = new Set([
  ...Object.values(CATALOGUE.en).flatMap(wordsOf),
  ...source.EXERCISE_CATALOGUE.flatMap((entry) => [...wordsOf(entry.names.en), ...wordsOf(entry.detail?.en ?? '')]),
]);
const germanOnly = [...new Set([
  ...Object.values(CATALOGUE.de).flatMap(wordsOf),
  ...source.EXERCISE_CATALOGUE.flatMap((entry) => [...wordsOf(entry.names.de), ...wordsOf(entry.detail?.de ?? '')]),
])].filter((word) => !english.has(word));
/**
 * What the data says, in whatever language it was typed: the check
 * profile's third plan is called «Beine» (`core/backup/checkProfile.ts`).
 */
const DATA_WORDS = ['beine'];

/* ── What is measured of a screen ──────────────────────────────────────── */

/** Text that does not fit: wider or taller than its box, ended by an ellipsis, or cut by the screen. */
const cutText = (page) => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('button, a, h1, h2, h3, p, span, small, b, strong, label, li, dt, dd, div')) {
    if (el.closest('[inert], [aria-hidden="true"], .visually-hidden, svg')) continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden') continue;
    const own = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== '');
    if (!own) continue;
    const words = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
    const name = String(el.className || el.tagName).split(' ')[0];
    const clips = style.overflowX !== 'visible' || style.overflowY !== 'visible';
    if (clips && style.display !== 'inline' && el.scrollWidth > el.clientWidth + 1) out.push(`wider than its box: «${words}» ${el.scrollWidth}>${el.clientWidth} .${name}`);
    if (clips && style.display !== 'inline' && !/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2) out.push(`taller than its box: «${words}» ${el.scrollHeight}>${el.clientHeight} .${name}`);
    if (box.right > innerWidth + 0.5 || box.left < -0.5) {
      // A row that scrolls sideways is meant to run out.
      let scroller = el.parentElement;
      let scrolls = false;
      while (scroller) {
        const s = getComputedStyle(scroller);
        if (/(auto|scroll)/.test(s.overflowX) && scroller.scrollWidth > scroller.clientWidth) { scrolls = true; break; }
        scroller = scroller.parentElement;
      }
      if (!scrolls) out.push(`cut by the screen: «${words}» ${Math.round(box.left)}..${Math.round(box.right)} .${name}`);
    }
  }
  return [...new Set(out)];
});

/**
 * A word broken inside itself: one that stands on two lines without a
 * hyphen where it breaks. «Körpergewic/ht» is not cut off, and nobody
 * should have to read it. A word with a hyphen of its own, or a soft one,
 * breaks there and is no finding; nor is a number. Where a style asks the
 * browser to hyphenate (`hyphens: auto`, with the document's language),
 * the browser draws its own hyphen at a syllable — «Langhantel-/rudern» —
 * and that is no finding either; the pictures show where it fell.
 */
const brokenWords = (page) => page.evaluate(() => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || parent.closest('[inert], [aria-hidden="true"], .visually-hidden, svg, script, style, .body-readout')) continue;
    const style = getComputedStyle(parent);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    if (style.hyphens === 'auto' || style.webkitHyphens === 'auto') continue;
    const text = node.textContent;
    for (const match of text.matchAll(/[^\s\u00A0]+/g)) {
      const word = match[0];
      if (word.length < 4 || /[-–/\u00AD\u200B]/.test(word) || /^[\d.,+−%×:]+$/.test(word)) continue;
      range.setStart(node, match.index);
      range.setEnd(node, match.index + word.length);
      const tops = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)));
      if (tops.size > 1) out.push(`«${word}» stands on ${tops.size} lines .${String(parent.className || parent.tagName).split(' ')[0]}`);
    }
  }
  return [...new Set(out)];
});

/** Runs of text that lie over one another, and controls that do. */
const overlapping = (page) => page.evaluate(() => {
  /**
   * What an element moves with: a bar that stays while the page moves, or
   * the page that scrolls — whichever is nearest, for the whole app is fixed
   * to the display. A bar lies over the page on purpose — the dock floats,
   * and `wp4-shell.mjs` holds that nothing is left under it at a page's end
   * — so only what moves together is compared.
   */
  const fixedTo = (el) => {
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const position = getComputedStyle(p).position;
      if (position === 'fixed' || position === 'sticky' || p.hasAttribute('data-scroll-port')) return p;
    }
    return null;
  };
  /** What is seen of a box: what its scrolling and clipping ancestors leave of it. A row half under a list's edge ends at that edge. */
  const seenOf = (el, rect) => {
    const box = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const style = getComputedStyle(p);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const clip = p.getBoundingClientRect();
      if (style.overflowX !== 'visible') { box.left = Math.max(box.left, clip.left); box.right = Math.min(box.right, clip.right); }
      if (style.overflowY !== 'visible') { box.top = Math.max(box.top, clip.top); box.bottom = Math.min(box.bottom, clip.bottom); }
    }
    return box;
  };
  const seenAt = (el, x, y) => {
    const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x)), Math.min(innerHeight - 1, Math.max(0, y)));
    return Boolean(top) && (el.contains(top) || top.contains(el));
  };
  const runs = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim();
    if (!text) continue;
    const el = node.parentElement;
    if (!el || el.closest('[inert], .visually-hidden, script, style, svg')) continue;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
    const size = parseFloat(style.fontSize);
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width < 3 || rect.height < 3) continue;
      if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) continue;
      if (!seenAt(el, rect.left + rect.width / 2, rect.top + rect.height / 2)) continue;
      // The letters, not the line: a line box is taller than what stands in it.
      const middle = rect.top + rect.height / 2;
      const seen = seenOf(el, { left: rect.left, right: rect.right, top: middle - size * 0.38, bottom: middle + size * 0.38 });
      runs.push({ el, text: text.slice(0, 24), ...seen, fixed: fixedTo(el) });
    }
  }
  const out = [];
  for (let a = 0; a < runs.length; a += 1) {
    for (let b = a + 1; b < runs.length; b += 1) {
      const A = runs[a];
      const B = runs[b];
      if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el) || A.fixed !== B.fixed) continue;
      const wide = Math.min(A.right, B.right) - Math.max(A.left, B.left);
      const high = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (wide > 2 && high > 2) out.push(`text «${A.text}» over «${B.text}» by ${wide.toFixed(0)}×${high.toFixed(0)}`);
    }
  }
  const controls = [...document.querySelectorAll('button, a[href], input, [role="switch"], [role="radio"]')]
    .filter((el) => !el.closest('[inert], .visually-hidden') && !el.classList.contains('visually-hidden'))
    .map((el) => ({ el, whole: el.getBoundingClientRect(), fixed: fixedTo(el) }))
    .filter(({ el, whole }) => whole.width > 0 && whole.height > 0 && whole.bottom > 0 && whole.top < innerHeight && seenAt(el, whole.left + whole.width / 2, whole.top + whole.height / 2))
    .map((control) => ({ ...control, box: seenOf(control.el, control.whole) }));
  for (let a = 0; a < controls.length; a += 1) {
    for (let b = a + 1; b < controls.length; b += 1) {
      const A = controls[a];
      const B = controls[b];
      if (A.el.contains(B.el) || B.el.contains(A.el) || A.fixed !== B.fixed) continue;
      const wide = Math.min(A.box.right, B.box.right) - Math.max(A.box.left, B.box.left);
      const high = Math.min(A.box.bottom, B.box.bottom) - Math.max(A.box.top, B.box.top);
      const name = (el) => `${String(el.className || el.tagName).split(' ')[0]} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 18)}"`;
      if (wide > 2 && high > 2) out.push(`control ${name(A.el)} over ${name(B.el)} by ${wide.toFixed(0)}×${high.toFixed(0)}`);
    }
  }
  return [...new Set(out)];
});

/**
 * Every control holds its own words and its icons. The dock showed why
 * this is a check of its own: at 320px «Training fortsetzen» ran 5.9px
 * past the edge of its pill and the play icon beside it was pressed to
 * nothing by `flex-shrink` — and since nothing clipped either, none of the
 * checks above saw it. On every control that is seen:
 *
 * - **its words are drawn whole or not at all, and inside its own box**:
 *   every line of every text node in it, by the rectangles of its range,
 *   seen through what clips it inside the control (`clipOf`). A line cut
 *   through by such a clip is a finding, and so is a text some of whose
 *   lines are drawn and others clipped away — «Start» left of «Start
 *   workout» by a row too low for its second line. A text none of whose
 *   lines is drawn is not drawn, and no finding: the dock's sides put their
 *   words out of sight that way where the start needs their room, and the
 *   dock's own walk holds when they may (below). Every line that is drawn
 *   lies inside the control's border box, to half a pixel. Words that are
 *   neither seen nor read are not its words: a reserve that only takes room
 *   (`visibility: hidden`), text for a screen reader alone
 *   (`.visually-hidden`);
 * - **an icon is drawn whole or not at all, and inside its own box**: an
 *   icon that is drawn is no narrower and no lower than 60 % of the size it
 *   is declared at (its `width` and `height`) nor 8px, keeps its own
 *   proportions to 5 % — a play icon 9.9px wide and 14 high is pressed,
 *   however wide — nothing in the control that clips it cuts it, and what
 *   is drawn of it — its shapes with half their stroke (`inkOf`), not the
 *   empty rim of its box: a chevron at a row's end reaches past the row with
 *   that rim, so that its tip ends where the values end — lies inside the
 *   control's border box, to half a pixel: a play icon hanging under its
 *   pill, where the row that was to clip it does not, is drawn over the
 *   dock. An icon that lies wholly outside what
 *   clips it there, or is not laid out, is not drawn and is no finding; one
 *   pressed to no width at all is.
 *
 * What clips the control itself — a list scrolled, a sheet's edge — is the
 * page moving, not the control drawing its words, and is not asked about
 * here. A finding names the control by the words it shows.
 */
const controlsInside = (page, scope = 'body') => page.evaluate((scope) => {
  const out = [];
  const root = document.querySelector(scope);
  if (!root) return out;
  /** A control's name in a finding: its label, or the words it shows — not a reserve it holds unseen. */
  const nameOf = (el) => {
    const shown = [];
    const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = words.nextNode(); node; node = words.nextNode()) {
      if (node.parentElement && getComputedStyle(node.parentElement).visibility !== 'hidden') shown.push(node.textContent);
    }
    return (el.getAttribute('aria-label') || shown.join(' ') || String(el.className || el.tagName)).trim().replace(/\s+/g, ' ').slice(0, 40);
  };
  /** What clips an element inside its control, the control included: the box it can be drawn in there. */
  const clipOf = (el, control) => {
    const box = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    for (let p = el.parentElement; p && control.contains(p); p = p.parentElement) {
      const style = getComputedStyle(p);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const clip = p.getBoundingClientRect();
      if (style.overflowX !== 'visible') { box.left = Math.max(box.left, clip.left); box.right = Math.min(box.right, clip.right); }
      if (style.overflowY !== 'visible') { box.top = Math.max(box.top, clip.top); box.bottom = Math.min(box.bottom, clip.bottom); }
    }
    return box;
  };
  /** Where an icon is drawn: its shapes with half their stroke, and no further than its box where that clips them. */
  const inkOf = (icon, rect) => {
    const scale = rect.width / (icon.viewBox.baseVal?.width || rect.width);
    const ink = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const shape of icon.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon')) {
      if (shape.closest('defs, mask, clipPath, pattern')) continue;
      const style = getComputedStyle(shape);
      const half = style.stroke === 'none' ? 0 : (Number.parseFloat(style.strokeWidth) * scale) / 2;
      const at = shape.getBoundingClientRect();
      ink.left = Math.min(ink.left, at.left - half);
      ink.top = Math.min(ink.top, at.top - half);
      ink.right = Math.max(ink.right, at.right + half);
      ink.bottom = Math.max(ink.bottom, at.bottom + half);
    }
    if (!(ink.left < ink.right)) return rect;
    if (getComputedStyle(icon).overflow === 'visible') return ink;
    return {
      left: Math.max(ink.left, rect.left),
      top: Math.max(ink.top, rect.top),
      right: Math.min(ink.right, rect.right),
      bottom: Math.min(ink.bottom, rect.bottom),
    };
  };
  /** Not seen: no opacity between it and its control. */
  const faded = (el, control) => {
    for (let p = el; p; p = p.parentElement) {
      if (Number(getComputedStyle(p).opacity) === 0) return true;
      if (p === control) break;
    }
    return false;
  };
  const range = document.createRange();
  for (const control of root.querySelectorAll('button, a[href], [role="button"], [role="switch"], [role="radio"], [role="tab"]')) {
    if (control.closest('[inert], .visually-hidden') || control.classList.contains('visually-hidden')) continue;
    const style = getComputedStyle(control);
    if (style.visibility === 'hidden' || faded(control, null)) continue;
    const box = control.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const parent = node.parentElement;
      if (!parent || parent.closest('.visually-hidden, svg')) continue;
      const own = getComputedStyle(parent);
      if (own.visibility === 'hidden' || own.display === 'none' || faded(parent, control)) continue;
      range.selectNodeContents(node);
      const words = node.textContent.trim().replace(/\s+/g, ' ').slice(0, 30);
      const clip = clipOf(node, control);
      const lines = [...range.getClientRects()].filter((rect) => rect.width >= 1 && rect.height >= 1);
      // A line wholly outside what clips it inside the control is not drawn.
      const drawn = lines.filter((rect) => !(rect.right <= clip.left || rect.left >= clip.right || rect.bottom <= clip.top || rect.top >= clip.bottom));
      if (drawn.length === 0) continue;
      if (drawn.length < lines.length) {
        out.push(`«${words}» of «${nameOf(control)}» is cut: ${lines.length - drawn.length} of its ${lines.length} lines clipped away inside the control`);
        continue;
      }
      for (const rect of drawn) {
        const cut = Math.max(clip.left - rect.left, rect.right - clip.right, clip.top - rect.top, rect.bottom - clip.bottom);
        if (cut > 0.5) {
          out.push(`«${words}» of «${nameOf(control)}» is cut by what clips it inside the control: a line ${cut.toFixed(1)}px past it`);
          break;
        }
        const past = Math.max(box.left - rect.left, rect.right - box.right, box.top - rect.top, rect.bottom - box.bottom);
        if (past > 0.5) {
          out.push(`«${words}» lies ${past.toFixed(1)}px past the edge of its control «${nameOf(control)}» (${box.width.toFixed(1)}px wide)`);
          break;
        }
      }
    }
    for (const icon of control.querySelectorAll('svg')) {
      if (icon.parentElement?.closest('svg')) continue;
      const own = getComputedStyle(icon);
      if (own.display === 'none' || own.visibility === 'hidden' || faded(icon, control)) continue;
      const rect = icon.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const clip = clipOf(icon, control);
      // Wholly outside what clips it: not drawn. A rectangle of no width inside it is drawn as nothing — pressed, not hidden.
      if (rect.right <= clip.left || rect.left >= clip.right || rect.bottom <= clip.top || rect.top >= clip.bottom) continue;
      const seenWide = Math.min(rect.right, clip.right) - Math.max(rect.left, clip.left);
      const seenHigh = Math.min(rect.bottom, clip.bottom) - Math.max(rect.top, clip.top);
      const declared = { wide: Number(icon.getAttribute('width')) || rect.width, high: Number(icon.getAttribute('height')) || rect.height };
      const size = `${rect.width.toFixed(1)}×${rect.height.toFixed(1)}`;
      const proportion = (rect.width / rect.height) / (declared.wide / declared.high);
      if (rect.width < declared.wide * 0.6 || rect.height < declared.high * 0.6 || rect.width < 8 || rect.height < 8 || !(Math.abs(proportion - 1) <= 0.05)) {
        out.push(`an icon of «${nameOf(control)}» is squashed: ${size} of ${declared.wide}×${declared.high}`);
      } else if (seenWide < rect.width - 0.5 || seenHigh < rect.height - 0.5) {
        out.push(`an icon of «${nameOf(control)}» is cut by what clips it: ${seenWide.toFixed(1)}×${seenHigh.toFixed(1)} of ${size} seen`);
      } else {
        const ink = inkOf(icon, rect);
        const past = Math.max(box.left - ink.left, ink.right - box.right, box.top - ink.top, ink.bottom - box.bottom);
        if (past > 0.5) out.push(`an icon of «${nameOf(control)}» is drawn ${past.toFixed(1)}px past the edge of its control (${size}, drawn at ${ink.left.toFixed(1)}..${ink.right.toFixed(1)} × ${ink.top.toFixed(1)}..${ink.bottom.toFixed(1)}, the control ${box.left.toFixed(1)}..${box.right.toFixed(1)} × ${box.top.toFixed(1)}..${box.bottom.toFixed(1)})`);
      }
    }
  }
  return [...new Set(out)];
}, scope);

/** Every text that is seen or read out, with the German it holds. */
const germanLeft = (page) => page.evaluate(({ germanOnly, dataWords }) => {
  const german = new Set(germanOnly);
  const data = new Set(dataWords);
  const found = [];
  const read = (text, where) => {
    const words = String(text).toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
    const hits = words.filter((word) => !data.has(word) && (german.has(word) || /[äöüß]/.test(word)));
    if (hits.length > 0) found.push(`${where}: «${String(text).trim().replace(/\s+/g, ' ').slice(0, 60)}» (${[...new Set(hits)].join(', ')})`);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const el = node.parentElement;
    if (!el || !node.textContent.trim() || el.closest('[inert], script, style')) continue;
    if (el.getClientRects().length === 0) continue;
    read(node.textContent, String(el.className || el.tagName).split(' ')[0]);
  }
  for (const el of document.querySelectorAll('[aria-label], [placeholder], [title], [alt]')) {
    if (el.closest('[inert]') || el.getClientRects().length === 0) continue;
    for (const attribute of ['aria-label', 'placeholder', 'title', 'alt']) {
      const value = el.getAttribute(attribute);
      if (value) read(value, `${attribute} of ${String(el.className || el.tagName).split(' ')[0]}`);
    }
  }
  return [...new Set(found)];
}, { germanOnly, dataWords: DATA_WORDS });

/**
 * Seven in a row that never wraps (contract, D163, D240): 44px high everywhere; under 375px its
 * share of the row wide, and 44px wide from there on — the boxes of both rows touch, so a box is
 * always its own share, and only the width of the screen says whether seven of 44 must fit.
 */
const sevenInARow = (page) => page.evaluate(() => {
  const bad = [];
  for (const selector of ['.bubble-row .bubble', '.last-days__day']) {
    const row = [...document.querySelectorAll(selector)].filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0);
    if (row.length !== 7) continue;
    const boxes = row.map((el) => el.getBoundingClientRect());
    const share = (boxes[6].right - boxes[0].left) / 7;
    const wide = window.innerWidth < 375 ? share - 1 : 44 - 0.5;
    for (const box of boxes) {
      if (box.height < 44 - 0.5 || box.width < wide) bad.push(`${selector} ${box.width.toFixed(1)}x${box.height.toFixed(1)} at ${window.innerWidth}px, a share of ${share.toFixed(1)}`);
    }
  }
  return [...new Set(bad)];
});
const SEVEN = /^(bubble|last-days__day)\b/;

const browser = await chromium.launch({ executablePath: CHROMIUM });

for (const language of LANGUAGES) {
  const T = (key) => {
    const text = CATALOGUE[language][key];
    if (typeof text !== 'string') throw new Error(`no such key: ${key}`);
    return text;
  };
  for (const width of WIDTHS) {
    const tag = `${language} ${width}`;
    const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', acceptDownloads: true });
    await ctx.clock.setSystemTime(noon(DAY));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(URL_PREVIEW, { waitUntil: 'networkidle' });
    await onboard(page, { target: 4, unit: 'kg' });

    let screens = 0;
    let runs = 0;
    const found = { wide: [], cut: [], text: [], inside: [], broken: [], over: [], small: [], weak: [], german: [] };
    let lowest = null;

    /** One state of the app, held to the five things — and, in English, to the sixth. */
    const measure = async (name) => {
      await settle(page, 2000);
      if (OUT) await page.screenshot({ path: `${OUT}/${language}-${width}-${name}.png` });
      screens += 1;
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 0) found.wide.push(`${name}: ${wide}px`);
      for (const line of await clipped(page)) found.cut.push(`${name}: ${line}`);
      for (const line of await cutText(page)) found.text.push(`${name}: ${line}`);
      for (const line of await controlsInside(page)) found.inside.push(`${name}: ${line}`);
      for (const line of await brokenWords(page)) found.broken.push(`${name}: ${line}`);
      for (const line of await overlapping(page)) found.over.push(`${name}: ${line}`);
      for (const line of await sevenInARow(page)) found.small.push(`${name}: ${line}`);
      for (const line of (await smallTargets(page, { height: 44, width: 44 })).filter((entry) => !SEVEN.test(entry))) found.small.push(`${name}: ${line}`);
      const rows = await textContrast(page);
      runs += rows.length;
      for (const row of rows) {
        if (lowest === null || row.ratio / (row.large ? LARGE : BODY) < lowest.ratio / (lowest.large ? LARGE : BODY)) lowest = row;
        if (row.ratio < (row.large ? LARGE : BODY)) found.weak.push(`${name}: ${row.className} "${row.text}" ${row.ratio} (${row.size}px)`);
      }
      if (language === 'en') for (const line of await germanLeft(page)) found.german.push(`${name}: ${line}`);
    };
    /** A step of the walk: a screen that cannot be reached is a failed check, and the walk goes on. */
    const step = async (name, run) => {
      try {
        await run();
      } catch (error) {
        check(`${tag}: the walk reaches «${name}»`, false, String(error).split('\n')[0].slice(0, 200));
        if (OUT) await page.screenshot({ path: `${OUT}/${language}-${width}-zz-failed-${name}.png` }).catch(() => undefined);
      }
    };
    const back = async () => { await page.goBack(); await page.waitForTimeout(450); };
    const home = async () => {
      await page.locator('.home').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
      await settle(page);
    };
    const toastGone = async () => {
      // A notice waits for its reader while a pointer rests on it.
      await page.mouse.move(2, 2);
      await page.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => undefined);
    };
    const sheet = () => page.locator('.sheet').last();
    const sheetOpen = async () => { await sheet().waitFor({ state: 'visible' }); await settle(page, 2500); };
    const sheetClosed = async () => { await page.locator('.sheet').waitFor({ state: 'detached', timeout: 6000 }); await page.waitForTimeout(150); };
    const closeSheet = async () => { await sheet().locator('.sheet__close').click(); await page.waitForTimeout(450); };
    const port = () => page.locator('[data-scroll-port]').last();
    const scrollPort = async (to) => { await port().evaluate((el, y) => el.scrollTo(0, y === 'end' ? el.scrollHeight : y), to); await page.waitForTimeout(300); };
    /** A long screen, screen by screen. */
    const measureDown = async (name) => {
      await scrollPort(0);
      for (let at = 0; at < 8; at += 1) {
        await measure(at === 0 ? name : `${name}-${at + 1}`);
        const moved = await port().evaluate((el) => { const before = el.scrollTop; el.scrollTo(0, before + el.clientHeight * 0.8); return el.scrollTop !== before; });
        if (!moved) break;
        await page.waitForTimeout(250);
      }
      await scrollPort(0);
    };
    const openSettings = async () => {
      await page.locator('.home-stage .stage-button, .home').first().waitFor();
      await page.getByRole('button', { name: T('common.settings'), exact: true }).click();
      await page.locator('.settings-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(300);
    };
    const speak = async () => {
      if (language === 'de') return;
      // A device speaks German until it is told otherwise, and a backup brings its language with it.
      await page.getByRole('button', { name: CATALOGUE.de['common.settings'], exact: true }).click();
      await page.locator('.settings-place').waitFor({ state: 'visible' });
      await page.locator('[data-setting="language"]').getByRole('button', { name: 'English' }).click();
      await page.waitForTimeout(400);
      await back();
      await home();
    };

    /* ── A fresh device ───────────────────────────────────────────────── */
    await step('a fresh device', async () => {
      await home();
      await speak();
      await measureDown('a1-home-fresh');
      await openSettings();
      await measureDown('a2-settings-fresh');
      await back();
      await page.getByRole('button', { name: T('home.achievements'), exact: true }).click();
      await page.locator('.achievements-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('a3-achievements-empty');
      await back();
      await page.getByRole('button', { name: T('home.plans'), exact: true }).click();
      await page.locator('.plans-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(400);
      await measure('a4-plans-empty');
      await back();
      await page.getByRole('button', { name: T('home.allMusclesLabel') }).first().click();
      await page.locator('.muscles-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('a5-muscles-empty');
      await back();
      await home();
    });

    /* ── The check profile ────────────────────────────────────────────── */
    await step('the check data', async () => {
      await openSettings();
      await scrollPort('end');
      // The row's own words are no catalogue's (D248).
      await page.getByRole('button', { name: language === 'en' ? /Load check data/ : /Prüfdaten laden/ }).click();
      await sheetOpen();
      await measure('b1-check-data-question');
      await sheet().locator('.button--destructive').click();
      await sheetClosed();
      await page.waitForTimeout(900);
      if ((await page.locator('.home').count()) === 0) await back();
      await home();
      await toastGone();
      await speak();
      await page.waitForFunction(() => /chest:/.test(document.querySelector('.home-stage .body-viewer')?.getAttribute('data-drawn') ?? ''), null, { timeout: 25000 }).catch(() => undefined);
    });

    await step('Home', async () => {
      await measureDown('c1-home');
    });

    await step('a group\'s detail and an exercise\'s', async () => {
      await page.locator('.home-muscles .muscle-row__button').first().click();
      await page.locator('.muscle-sheet').waitFor({ state: 'visible' });
      await page.waitForTimeout(1600);
      await measure('d1-muscle-detail');
      await page.locator('.muscle-sheet__exercise').first().click();
      await page.locator('.gym-detail').waitFor({ state: 'visible' });
      await page.waitForTimeout(700);
      await measureDown('d2-exercise-detail');
      // The comparison is folded away: the days it rests on, and the way to correct one.
      await page.locator('.order-toggle').click();
      await page.locator('.order-track').waitFor({ state: 'visible' });
      await page.waitForTimeout(300);
      await measureDown('d3-exercise-comparison');
      await back();
      await page.locator('.gym-detail').waitFor({ state: 'detached' });
      await back();
      await page.locator('.muscle-sheet').waitFor({ state: 'detached' });
      await home();
    });

    await step('«Alle Muskelgruppen»', async () => {
      await page.getByRole('button', { name: T('home.allMusclesLabel') }).first().click();
      await page.locator('.muscles-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      await measureDown('e1-muscles');
      // A group that states a figure and «uneinheitlich», one that was never trained, and one that is overdue.
      for (const [name, muscle] of [['e2-muscles-detail', 'biceps'], ['e3-muscles-detail-untrained', 'forearms'], ['e4-muscles-detail-overdue', 'quadriceps']]) {
        const row = page.locator(`.muscles-place .muscle-row__button[data-muscle="${muscle}"]`);
        await row.scrollIntoViewIfNeeded();
        await row.click();
        await page.locator('.muscle-sheet').waitFor({ state: 'visible' });
        await page.waitForTimeout(1600);
        await measure(name);
        await back();
        await page.locator('.muscle-sheet').waitFor({ state: 'detached' });
        await page.waitForTimeout(400);
      }
      await back();
      await home();
    });

    await step('the PR room', async () => {
      const tapRoom = async (name) => { await page.getByRole('button', { name: T(name), exact: true }).last().click(); await page.waitForTimeout(500); };
      const heavier = async () => { await page.locator('.pr-dial button').last().click(); await page.waitForTimeout(400); };
      await page.getByRole('button', { name: T('home.achievements'), exact: true }).click();
      // The profile holds three records, so the room still offers what could stand beside them.
      const open = page.locator('.pr-shortcuts .pr-row').first();
      await open.waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      await measureDown('f1-room');
      await open.click();
      await page.locator('.pr-attempt').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('f2-attempt');
      await page.locator('.pr-choice').click();
      await page.locator('.pr-picker').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measure('f3-choose-exercise');
      await back();
      await page.locator('.pr-date input').fill('2026-10-01');
      await tapRoom('prMade');
      await page.locator('.pr-won').waitFor({ state: 'visible' });
      // Three lamps, one after another, and then the weight.
      await page.waitForTimeout(1700);
      await measure('f4-first-pr');
      await tapRoom('prDone');
      await measureDown('f5-room-with-four');
      // A step more, on a later day: the records of this exhibit have a line now.
      await tapRoom('prNew');
      await heavier();
      await measure('f6-attempt-typed');
      await tapRoom('prMade');
      await tapRoom('prDone');
      await page.locator('.pr-slide[aria-current] button').click();
      await page.locator('.pr-stair').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('f7-one-exhibit');
      await page.locator('.pr-history .pr-row').first().click();
      await page.locator('.pr-attempt').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('f8-correct-attempt');
      await back();
      await back();
      await back();
      await home();
    });

    let backupFile = null;
    await step('the settings and their sheets', async () => {
      await openSettings();
      await measureDown('g1-settings');
      await page.getByRole('button', { name: new RegExp(`^${T('settings.bodyweight')}`) }).click();
      await sheetOpen();
      await page.waitForTimeout(400);
      await measure('g2-bodyweight');
      await closeSheet();
      await sheetClosed();

      await page.getByRole('button', { name: new RegExp(T('settings.lastDays')) }).click();
      await sheetOpen();
      await measure('g3-last-days');
      // The profile's last Friday holds two workouts, «Pull» and in the evening a free one (D250).
      await page.locator(`.last-days__day[data-date="${LAST_FRIDAY}"]`).click();
      await page.waitForTimeout(300);
      const twoRows = await page.locator('.last-days [data-session] .plan-choice__name').allInnerTexts();
      check(`${tag}: «Letzte 7 Tage» lists the two workouts of the profile's last Friday, in the order they began`, twoRows.map((name) => name.trim()).join(' | ') === `Pull | ${T('workout.free')}`, twoRows.join(' | '));
      await measure('g3b-last-days-two-workouts');
      await page.locator('.last-days__day[data-has]').last().click();
      await page.waitForTimeout(300);
      await measure('g4-last-days-workout');
      await page.locator('.last-days [data-session]').first().click();
      await page.locator('.workout').waitFor({ state: 'visible' });
      await page.waitForTimeout(900);
      await measureDown('g5-workout-of-a-past-day');
      await back();
      await page.locator('.workout').waitFor({ state: 'detached' });
      await page.waitForTimeout(300);
      if ((await page.locator('.sheet').count()) > 0) { await closeSheet(); await sheetClosed(); }

      await page.getByRole('switch', { name: T('settings.pause') }).click();
      await page.waitForTimeout(500);
      await toastGone();
      await measure('g6-pause-on');
      await page.locator('.pause-setting .segmented__option').filter({ hasText: T('settings.pause.begin.lastWeek') }).first().click();
      await page.waitForTimeout(500);
      await measure('g7-pause-last-week');

      // The backup: its row after a file was written, and the question before one is read.
      const exportRow = page.locator('.settings-place').getByRole('button', { name: new RegExp(T('backup.export')) });
      await exportRow.scrollIntoViewIfNeeded();
      const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), exportRow.click()]);
      backupFile = await download.path();
      await page.waitForTimeout(500);
      await toastGone();
      await measure('g8-backup-written');
      await page.locator('.settings-place input[type="file"]').setInputFiles(backupFile);
      await sheetOpen();
      await measure('g9-import-question');
      await closeSheet();
      await sheetClosed();

      await scrollPort('end');
      const credits = page.locator('.settings-place').getByRole('button', { name: new RegExp(T('settings.credits')) });
      if ((await credits.count()) > 0) {
        await credits.first().click();
        await sheetOpen();
        await measure('g10-credits');
        await closeSheet();
        await sheetClosed();
      }
      await page.locator('.settings-place').getByRole('button', { name: T('settings.deleteData'), exact: true }).click();
      await sheetOpen();
      await measure('g11-delete-question');
      await closeSheet();
      await sheetClosed();
      await back();
      await home();
      await measureDown('g12-home-in-a-pause');
    });

    await step('Pläne, a plan and the search', async () => {
      await page.getByRole('button', { name: T('home.plans'), exact: true }).click();
      await page.locator('.plans-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measureDown('h1-plans');
      await page.locator('.plan-card[data-plan] .plan-card__main').first().click();
      await page.locator('.plan-place').waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      await measureDown('h2-plan');
      await page.locator('.plan-line__grip').nth(1).click();
      await sheetOpen();
      await measure('h3-row-menu');
      await closeSheet();
      await sheetClosed();
      await page.locator('.plan-place__add').first().click();
      await sheetOpen();
      await page.waitForTimeout(400);
      await measure('h4-search');
      const field = sheet().getByRole('textbox', { name: T('gym.picker.search') });
      await field.fill('press');
      await page.waitForTimeout(400);
      await page.locator('.gym-picker__row').nth(1).click().catch(() => undefined);
      await page.waitForTimeout(250);
      await measure('h5-search-typed');
      await field.fill('zzzz');
      await page.waitForTimeout(400);
      await measure('h6-search-without-a-hit');
      await sheet().getByRole('button', { name: new RegExp(T('gym.picker.custom')) }).first().click();
      await page.waitForTimeout(500);
      await measure('h7-own-exercise');
      await page.locator('.sheet__body').last().evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await page.waitForTimeout(300);
      await measure('h8-own-exercise-end');
      await closeSheet();
      if ((await page.locator('.sheet').count()) > 0) await closeSheet();
      await sheetClosed();
      await back();
      await page.locator('.plans-place').waitFor({ state: 'visible' });
      await back();
      await home();
    });

    await step('the chooser and the workout', async () => {
      await page.locator('.dock__start').click();
      await sheetOpen();
      await measure('i1-chooser');
      await page.locator('.plan-choice[data-plan="check_plan_pull"]').click();
      await page.locator('.workout').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(700);
      await measureDown('i2-workout');
      // A row starts empty with last time grey in it (D251): what is stored is typed.
      await typeSet(page, ['70', '5']);
      await page.waitForTimeout(1350);
      await measure('i3-record');
      if ((await page.locator('.workout-set--open').count()) === 0) { await page.locator('.workout-add').click(); await page.waitForTimeout(250); }
      // Filled by one tap, the row waits for its check, and holds «Beenden» once.
      await page.locator('.workout-pill').first().click();
      await page.locator('.workout-end').click();
      await page.locator('.workout-card__missing').waitFor({ state: 'visible' });
      await page.waitForTimeout(400);
      await measure('i3b-a-row-waits-for-its-check');
      await typeSet(page, ['800', '5'], { confirm: false });
      await page.locator('.workout-set__confirm').click();
      await sheetOpen();
      await measure('i4-question-at-a-far-set');
      await sheet().locator('.button--primary').click();
      await sheetClosed();
      await typeSet(page, [undefined, ''], { confirm: false });
      await page.locator('.workout-set__confirm').click();
      await page.waitForTimeout(400);
      await measure('i5-a-row-says-what-is-missing');
      // A row left half-typed keeps the tap that left it (D251): emptied, nothing is typed, and the walk goes on.
      await typeSet(page, ['', ''], { confirm: false });
      await page.locator('.workout-item').filter({ hasText: /Klimmzüge|Pull-up/i }).locator('.workout-row').click();
      await page.waitForTimeout(900);
      await measureDown('i6-bodyweight-exercise');
      await page.locator('.workout-weight .workout-link').click();
      await sheetOpen();
      await measure('i7-bodyweight-over-the-workout');
      await closeSheet();
      await sheetClosed();
      // How the exercise has gone, over the workout; and the search, as a swap.
      await scrollPort(0);
      await page.locator('button.workout-card__last').click();
      await page.locator('.gym-detail').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await measure('i7b-an-exercise-over-the-workout');
      await back();
      await page.locator('.gym-detail').waitFor({ state: 'detached' });
      await page.locator('.workout__under .workout-link').first().click();
      await sheetOpen();
      await measure('i7c-swap');
      await closeSheet();
      await sheetClosed();
      await page.locator('.workout-end').click();
      await page.waitForTimeout(900);
      // A row with something typed and a field empty is asked about before the workout ends.
      if ((await page.locator('.sheet').count()) > 0) { await measure('i8-question-before-the-end'); await sheet().locator('.button').last().click(); await page.waitForTimeout(600); }
      await page.locator('.workout--done').waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
      await measureDown('j1-closing');
      await page.getByRole('button', { name: T('done.finish'), exact: true }).click();
      await page.locator('.workout').waitFor({ state: 'detached' });
      await home();
      // Ended, «Training starten» asks again, with today's «Pull» under «Heute» (D250).
      await page.locator('.dock__start').click();
      await sheetOpen();
      await measure('j2-chooser-with-today');
      await page.locator('.sheet__body').last().evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await page.waitForTimeout(300);
      await measure('j3-chooser-with-today-end');
      const today = await page.locator('.plan-chooser [data-session] .plan-choice__name').allInnerTexts();
      check(`${tag}: the chooser names today's ended «Pull» under «${T('plans.chooser.today')}»`, today.map((name) => name.trim()).join(' | ') === 'Pull'
        && (await page.locator('.plan-chooser .plan-chooser__label').innerText()).trim() === T('plans.chooser.today'), today.join(' | '));
      await closeSheet();
      await sheetClosed();
    });

    await step('a free workout of a past day, and «Als Plan speichern»', async () => {
      await openSettings();
      await page.getByRole('button', { name: new RegExp(T('settings.lastDays')) }).click();
      await sheetOpen();
      const emptyDay = page.locator('.last-days__day:not([data-has])').last();
      const pastDay = await emptyDay.getAttribute('data-date');
      await emptyDay.click();
      await page.waitForTimeout(300);
      await measure('k1-last-days-without-a-workout');
      await page.locator('.last-days .plan-choice--free').click();
      await page.locator('.workout').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
      // Its search stands by itself; closed, the empty page is there.
      await leaveSearch(page);
      await measure('k2-free-workout-empty');
      await page.locator('.workout-add-exercise').click();
      await sheetOpen();
      await measure('k3-search-in-the-workout');
      await page.locator('.gym-picker__row').first().click();
      await page.waitForTimeout(250);
      await sheet().locator('.gym-picker__add, .sheet__footer .button--primary, .button--primary').last().click();
      await sheetClosed();
      await page.waitForTimeout(500);
      const fields = await page.locator('.workout-set--open .workout-set__value').count();
      await typeSet(page, Array.from({ length: fields }, (_, at) => (at === 0 ? '20' : '10')), { confirm: false });
      await page.locator('.workout-set__confirm').click();
      await page.waitForTimeout(900);
      if ((await page.locator('.sheet').count()) > 0) { await sheet().locator('.button').last().click(); await page.waitForTimeout(500); }
      await measure('k4-free-workout-first-set');
      // Left by its own back button, it runs on: over the day's choices «Letzte 7 Tage»
      // says that a choice continues it (D250), and its row opens it again.
      await page.locator('.workout .stage-button').first().click();
      await page.locator('.workout').waitFor({ state: 'detached' });
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: new RegExp(T('settings.lastDays')) }).click();
      await sheetOpen();
      await page.locator(`.last-days__day[data-date="${pastDay}"]`).click();
      await page.waitForTimeout(300);
      const runsLabel = (await page.locator('.last-days .plan-chooser__label').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      check(`${tag}: while the day's workout runs, the words over its choices say that a choice continues it`, runsLabel === T('lastDays.continues'), runsLabel);
      await measure('k4b-last-days-a-workout-running');
      await page.locator('.last-days [data-session]').first().click();
      await page.locator('.workout').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(500);
      await page.locator('.workout-end').click();
      await page.locator('.workout--done').waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
      await measureDown('k5-closing-of-a-free-workout');
      await page.getByRole('button', { name: T('done.savePlan'), exact: true }).click();
      await sheetOpen();
      await measure('k6-save-as-plan');
      await closeSheet();
      await sheetClosed();
      await page.getByRole('button', { name: T('done.finish'), exact: true }).click();
      await page.locator('.workout').waitFor({ state: 'detached' });
    });

    await step('the measuring display', async () => {
      // The walk stands in the settings: a past day's workout was started from there.
      if ((await page.locator('.settings-place').count()) === 0) {
        await home();
        await openSettings();
      }
      const toggle = page.getByRole('switch', { name: T('measure.setting') });
      await toggle.scrollIntoViewIfNeeded();
      await toggle.click();
      await page.waitForTimeout(300);
      await measure('l1-settings-measuring-on');
      await back();
      await home();
      await page.locator('.body-readout').waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(1500);
      await measureDown('l2-home-with-the-measuring-display');
      // A tool beside the body, never over it (D181).
      const apart = await page.evaluate(() => {
        const readout = document.querySelector('.body-readout')?.getBoundingClientRect();
        const body = document.querySelector('.home-stage canvas, .home-stage .body-stage__figure')?.getBoundingClientRect();
        if (!readout || !body) return null;
        return Math.min(readout.right, body.right) - Math.max(readout.left, body.left) <= 0 || Math.min(readout.bottom, body.bottom) - Math.max(readout.top, body.top) <= 0;
      });
      if (apart !== true) found.over.push(`l2-home-with-the-measuring-display: the measuring display lies over the body (${apart})`);
      await openSettings();
      await toggle.scrollIntoViewIfNeeded();
      await toggle.click();
      await back();
      await home();
    });

    const say = (list) => `${list.length}: ${list.slice(0, 6).join(' | ').slice(0, 700)}`;
    check(`${tag}: ${screens} states of the app were measured`, screens >= 45, String(screens));
    check(`${tag}: no screen is wider than the display`, found.wide.length === 0, say(found.wide));
    check(`${tag}: nothing is cut sideways by what clips it`, found.cut.length === 0, say(found.cut));
    check(`${tag}: no text is cut off — none wider or taller than its box, none out of the screen`, found.text.length === 0, say(found.text));
    check(`${tag}: every control holds its words and its icons — no word past its edge or cut, no icon squashed, cut or outside`, found.inside.length === 0, say(found.inside));
    check(`${tag}: no word is broken inside itself — one on two lines breaks at a hyphen`, found.broken.length === 0, say(found.broken));
    check(`${tag}: nothing overlaps — no text over text, no control over a control`, found.over.length === 0, say(found.over));
    check(`${tag}: every control is a target of 44px, seven in a row by their own rule`, found.small.length === 0, say(found.small));
    check(`${tag}: every text reads at 4.5:1 at its pixels (${runs} runs, lowest ${lowest ? `${lowest.ratio} "${lowest.text}"${lowest.large ? ', large' : ''}` : '–'})`, runs > 0 && found.weak.length === 0, say(found.weak));
    if (language === 'en') check(`${tag}: nothing is left German — no word of the German catalogue, no umlaut, in anything seen or read out`, found.german.length === 0, say(found.german));
    check(`${tag}: no error on the page`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

/* ── The dock where it is short: seven widths, and a larger least type ─── */

/**
 * The walk above holds the dock at 320, 393 and 430, and mostly with
 * «Training starten». Its words are the widest on Home, so the dock is held
 * here with both of them — «Training fortsetzen» once a workout of the day
 * has a set and runs — in both languages:
 *
 * - at **320, 360, 375, 393 and 430**, phones at their own zoom, and at
 *   **262 and 250**, a phone of 393 and one of 375 with the page zoomed to
 *   150 % (Safari's «Text size»: the page is zoomed, never locked);
 * - with **a least size of type of 16px** (a browser's «Minimum font
 *   size»), at 320, 360, 375 and 393: the sides' 11px are 16 then, and in
 *   English two sides as wide as «Achievements» once left the start 40px,
 *   under its longest word and under a target.
 *
 * Each time: every control of the dock holds its words and its icons
 * (above); **the start's word is drawn, and every pixel of it inside the
 * pill's round shape** — read from the picture, the word drawn and not
 * drawn, so a line that only touches the round end with its box is no
 * finding and a glyph that leaves it is; **the sides show their words both
 * or neither**, and both wherever the type is at its own size and the
 * screen 320 or wider — where the start needs their room the sides stand
 * with their symbols alone, and say so in the line printed; the start
 * stands in the middle between two sides as wide as each other; each of
 * the three is a target of 44px; and no word has given up its size — the
 * start's is `--type-subhead`, the sides' `--type-caption`, or the least
 * size where that is larger.
 *
 * One page is walked for each language and each size of type, the window
 * set to each width in turn: the dock is laid out by its styles alone, and
 * a width is the window's. The line printed says what the dock did: the
 * widths, whether the sides' words and the play icon are drawn, and on how
 * many lines the start's word stands.
 */
const DOCK_WIDTHS = (process.env.DOCK_WIDTHS ?? '250,262,320,360,375,393,430').split(',').map(Number).filter((width) => width > 0);
const DOCK_LEAST_TYPE = Number(process.env.DOCK_LEAST_TYPE ?? 16);
const DOCK_LEAST_TYPE_WIDTHS = (process.env.DOCK_LEAST_TYPE_WIDTHS ?? '320,360,375,393').split(',').map(Number).filter((width) => width > 0);
/** A phone's height at its width, a zoomed page's too: 375 × 667 and 393 × 852 at 150 %. */
const DOCK_HEIGHT = { ...HEIGHT, 250: 445, 262: 568, 375: 667 };
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

/** The dock as it stands: its three controls, the start's word and its icon, and which words are drawn. */
const dockAsItStands = (page) => page.evaluate(() => {
  const dock = document.querySelector('.dock');
  const start = dock.querySelector('.dock__start');
  const d = dock.getBoundingClientRect();
  const s = start.getBoundingClientRect();
  const items = [...dock.querySelectorAll('.dock__item')];
  const sides = items.map((item) => item.getBoundingClientRect());
  const root = getComputedStyle(document.documentElement);
  const px = (name) => parseFloat(root.getPropertyValue(name));
  /** Whether any line of a text is drawn: inside every box that clips it, below the dock. */
  const drawn = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = [...range.getClientRects()].filter((rect) => rect.width >= 1 && rect.height >= 1);
    return lines.some((rect) => {
      for (let p = node.parentElement; p && p !== dock; p = p.parentElement) {
        const style = getComputedStyle(p);
        const c = p.getBoundingClientRect();
        if (style.overflowX !== 'visible' && (rect.right <= c.left || rect.left >= c.right)) return false;
        if (style.overflowY !== 'visible' && (rect.bottom <= c.top || rect.top >= c.bottom)) return false;
      }
      return true;
    });
  };
  const words = [];
  const walker = document.createTreeWalker(dock, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent.trim() || getComputedStyle(parent).visibility === 'hidden') continue;
    words.push({ text: node.textContent.trim(), start: start.contains(node), size: parseFloat(getComputedStyle(parent).fontSize), node, drawn: drawn(node) });
  }
  const startWord = words.find((word) => word.start);
  const range = document.createRange();
  range.selectNodeContents(startWord.node);
  const lines = new Set([...range.getClientRects()].filter((rect) => rect.width > 1).map((rect) => Math.round(rect.top))).size;
  const icon = start.querySelector('svg');
  let iconDrawn = false;
  if (icon && getComputedStyle(icon).display !== 'none') {
    const r = icon.getBoundingClientRect();
    let seen = r.width > 0 || r.height > 0;
    for (let p = icon.parentElement; p && seen && p !== document.documentElement; p = p.parentElement) {
      const style = getComputedStyle(p);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const c = p.getBoundingClientRect();
      if (r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom) seen = false;
    }
    iconDrawn = seen ? `${r.width.toFixed(1)}×${r.height.toFixed(1)}` : false;
  }
  const sideWords = words.filter((word) => !word.start);
  return {
    word: startWord.text,
    wordDrawn: startWord.drawn,
    lines,
    icon: iconDrawn,
    sideWords: sideWords.map((word) => ({ text: word.text, drawn: word.drawn })),
    start: { wide: s.width, high: s.height },
    sides: sides.map((r) => ({ wide: r.width, high: r.height })),
    offCentre: (s.left + s.right) / 2 - (d.left + d.right) / 2,
    sizes: { start: startWord.size, sides: sideWords.map((word) => word.size), subhead: px('--type-subhead'), caption: px('--type-caption') },
  };
});

/**
 * The start's word against the pill's round shape, at its pixels: the dock
 * pictured with the word, and again with the word transparent; every
 * pixel that differs is the word's, and none of them may lie outside the
 * pill's rounded rectangle. A count of them, and how far the furthest lies.
 */
const inkOutsidePill = async (page) => {
  const pill = await page.evaluate(() => {
    const start = document.querySelector('.dock__start');
    const r = start.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, radius: Math.min(parseFloat(getComputedStyle(start).borderTopLeftRadius), r.width / 2, r.height / 2), view: innerWidth };
  });
  const left = Math.max(0, pill.x - 24);
  const clip = { x: left, y: Math.max(0, pill.y - 8), width: Math.min(pill.view, pill.x + pill.w + 24) - left, height: pill.h + 16 };
  const drawn = (await page.screenshot({ clip })).toString('base64');
  await page.evaluate(() => { document.querySelector('.dock__startWord').style.color = 'transparent'; });
  await frames(page);
  const bare = (await page.screenshot({ clip })).toString('base64');
  await page.evaluate(() => { document.querySelector('.dock__startWord').style.color = ''; });
  await frames(page);
  return page.evaluate(async ({ drawn, bare, clip, pill }) => {
    const load = (src) => new Promise((done, fail) => { const image = new Image(); image.onload = () => done(image); image.onerror = fail; image.src = `data:image/png;base64,${src}`; });
    const [a, b] = await Promise.all([load(drawn), load(bare)]);
    const canvas = document.createElement('canvas');
    canvas.width = a.width;
    canvas.height = a.height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(a, 0, 0);
    const pa = g.getImageData(0, 0, a.width, a.height).data;
    g.clearRect(0, 0, a.width, a.height);
    g.drawImage(b, 0, 0);
    const pb = g.getImageData(0, 0, a.width, a.height).data;
    const scale = a.width / clip.width;
    let ink = 0;
    let outside = 0;
    let furthest = 0;
    for (let y = 0; y < a.height; y += 1) {
      for (let x = 0; x < a.width; x += 1) {
        const k = (y * a.width + x) * 4;
        if (Math.abs(pa[k] - pb[k]) + Math.abs(pa[k + 1] - pb[k + 1]) + Math.abs(pa[k + 2] - pb[k + 2]) < 60) continue;
        ink += 1;
        const px = clip.x + (x + 0.5) / scale;
        const py = clip.y + (y + 0.5) / scale;
        const cx = Math.min(Math.max(px, pill.x + pill.radius), pill.x + pill.w - pill.radius);
        const cy = Math.min(Math.max(py, pill.y + pill.radius), pill.y + pill.h - pill.radius);
        const beyond = Math.hypot(px - cx, py - cy) - pill.radius;
        if (beyond > 0) { outside += 1; furthest = Math.max(furthest, beyond); }
      }
    }
    return { ink, outside, furthest };
  }, { drawn, bare, clip, pill });
};

/** A free workout with one set, left by its own back button: it runs on, and the dock says «fortsetzen». */
const runWorkout = async (page) => {
  // It begins with its search; its first set makes it run.
  await startFree(page);
  await page.locator('.gym-picker__row').first().click();
  await page.waitForTimeout(250);
  await page.locator('.sheet').last().locator('.gym-picker__add, .sheet__footer .button--primary, .button--primary').last().click();
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 6000 });
  await page.waitForTimeout(400);
  const fields = await page.locator('.workout-set--open .workout-set__value').count();
  await typeSet(page, Array.from({ length: fields }, (_, at) => (at === 0 && fields > 1 ? '20' : '10')), { confirm: false });
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(900);
  if ((await page.locator('.sheet').count()) > 0) { await page.locator('.sheet').last().locator('.button').last().click(); await page.waitForTimeout(500); }
  await page.locator('.workout .stage-button').first().click();
  await page.locator('.workout').waitFor({ state: 'detached' });
};

for (const least of [0, DOCK_LEAST_TYPE].filter((size, at) => at === 0 || size > 0)) {
  for (const language of LANGUAGES) {
    const T = (key) => CATALOGUE[language][key];
    const widths = least ? DOCK_LEAST_TYPE_WIDTHS : DOCK_WIDTHS;
    const over = `${language}${least ? `, least type ${least}px,` : ''}`;
    const options = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH' };
    // A least size of type is the browser's own setting, read from its profile when it starts.
    let profile = '';
    let ctx;
    if (least) {
      profile = mkdtempSync(join(tmpdir(), 'momentum-least-type-'));
      mkdirSync(join(profile, 'Default'), { recursive: true });
      writeFileSync(join(profile, 'Default', 'Preferences'), JSON.stringify({ webkit: { webprefs: { minimum_font_size: least, minimum_logical_font_size: least } } }));
      ctx = await chromium.launchPersistentContext(profile, { executablePath: CHROMIUM, ...options });
    } else {
      ctx = await browser.newContext(options);
    }
    await ctx.clock.setSystemTime(noon(DAY));
    const page = ctx.pages()[0] ?? await ctx.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    const home = async () => {
      await page.locator('.home').waitFor({ state: 'visible' });
      await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
      await settle(page, 1500);
    };
    /** The dock with one of its words at every width, held to what the dock must hold. */
    const holdDock = async (key) => {
      const word = T(key);
      for (const width of widths) {
        const tag = `${over} ${width} the dock`;
        const high = DOCK_HEIGHT[width] ?? Math.round((width * 852) / 393);
        await page.setViewportSize({ width, height: high });
        await frames(page);
        await settle(page, 600);
        const at = await dockAsItStands(page);
        if (OUT) await page.screenshot({ path: `${OUT}/${language}${least ? `-least${least}` : ''}-${width}-dock-${key.split('.')[1]}.png`, clip: { x: 0, y: high - 120, width, height: 120 } });
        const [left, right] = at.sides;
        const sidesShown = at.sideWords.every((side) => side.drawn) ? 'shown' : at.sideWords.every((side) => !side.drawn) ? 'symbols alone' : 'one of two shown';
        console.log(`  ${tag} «${at.word}»: sides ${left.wide.toFixed(1)} / ${right.wide.toFixed(1)}, their words ${sidesShown}, start ${at.start.wide.toFixed(1)}, icon ${at.icon || 'not drawn'}, ${at.lines} line${at.lines === 1 ? '' : 's'}`);
        check(`${tag} says «${word}»`, at.word === word, at.word);
        const inside = await controlsInside(page, '.dock');
        check(`${tag} with «${word}»: every control holds its words and its icons — no word past its edge or cut, no icon squashed, cut or outside`, inside.length === 0, inside.join(' | '));
        const ink = await inkOutsidePill(page);
        check(`${tag} with «${word}»: the start's word is drawn, and none of its pixels outside the pill's round shape`,
          at.wordDrawn && ink.ink > 0 && ink.outside === 0, `drawn ${at.wordDrawn}, ${ink.ink} pixels of it, ${ink.outside} outside the pill, the furthest ${ink.furthest.toFixed(2)}px`);
        check(`${tag} with «${word}»: the sides show their words both or neither${least || width < 320 ? '' : ' — here both'}`,
          sidesShown !== 'one of two shown' && (least > 0 || width < 320 || sidesShown === 'shown'), `${sidesShown}: ${JSON.stringify(at.sideWords)}`);
        check(`${tag} with «${word}»: the start stands in the middle, between two sides as wide as each other`,
          Math.abs(at.offCentre) <= 0.5 && Math.abs(left.wide - right.wide) <= 0.5, `off centre ${at.offCentre.toFixed(2)}, sides ${left.wide.toFixed(2)} / ${right.wide.toFixed(2)}`);
        check(`${tag} with «${word}»: each of its three controls is a target of 44px`,
          [left, right, at.start].every((box) => box.wide >= 44 - 0.5 && box.high >= 44 - 0.5), JSON.stringify([left, at.start, right].map((box) => `${box.wide.toFixed(1)}×${box.high.toFixed(1)}`)));
        const startSize = Math.max(at.sizes.subhead, least);
        const sideSize = Math.max(at.sizes.caption, least);
        check(`${tag} with «${word}»: no word gives up its size — the start ${startSize}px, the sides ${sideSize}px`,
          at.sizes.start === startSize && at.sizes.sides.length === 2 && at.sizes.sides.every((size) => size === sideSize), JSON.stringify(at.sizes));
      }
    };
    try {
      await page.goto(URL_PREVIEW, { waitUntil: 'networkidle' });
      await onboard(page, { target: 4, unit: 'kg' });
      await home();
      if (language !== 'de') {
        await page.getByRole('button', { name: CATALOGUE.de['common.settings'], exact: true }).click();
        await page.locator('.settings-place').waitFor({ state: 'visible' });
        await page.locator('[data-setting="language"]').getByRole('button', { name: 'English' }).click();
        await page.waitForTimeout(400);
        await page.goBack();
        await home();
      }
      await holdDock('home.start');
      await page.setViewportSize({ width: 393, height: 852 });
      await frames(page);
      await runWorkout(page);
      await home();
      await holdDock('home.continue');
    } catch (error) {
      check(`${over} the dock: the walk reaches the dock with both of its words`, false, String(error).split('\n')[0].slice(0, 200));
      if (OUT) await page.screenshot({ path: `${OUT}/${language}${least ? `-least${least}` : ''}-zz-failed-dock.png` }).catch(() => undefined);
    }
    check(`${over} the dock: no error on the page`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
    if (profile) rmSync(profile, { recursive: true, force: true });
  }
}

await browser.close();
process.exit(summary() ? 0 : 1);

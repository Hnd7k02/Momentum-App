import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The design tokens are checked, not trusted.
 *
 * Every colour claim in the palette — "this one is safe for text", "this one
 * is only for fills" — is an accessibility promise, and a promise nobody
 * verifies is a promise that quietly breaks the first time a colour is
 * nudged. This suite reads the real token file and does the arithmetic.
 *
 * Since WP4 block 1a there is one set (contract §2.2): the light ground and
 * its white cards, and the stage in the icon's violet at the top of every
 * screen. The two worlds of WP3 (D145) are gone. Every promise is held
 * against the ground it is drawn on — a card's text against white, the
 * stage's against the lightest colour of the stage where text stands. What
 * a calculation cannot see, text over the stage's light and over the moving
 * body, is measured at the rendered pixels in the browser
 * (`scripts/verify/`).
 */

const TOKENS_CSS = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

type Declarations = Map<string, string>;

/**
 * The custom-property declarations of each top-level rule, by selector.
 * At-rules (`@media`, `@supports`) are skipped whole: the reduced-motion
 * block only overrides durations and a fallback block is not a token set.
 */
function rules(css: string): Array<{ selector: string; declarations: Declarations }> {
  const out: Array<{ selector: string; declarations: Declarations }> = [];
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let selector = '';
  let body = '';
  let skipping = 0;
  for (const char of source) {
    if (char === '{') {
      if (depth === 0 && selector.trim().startsWith('@')) skipping = 1;
      else if (skipping) skipping += 1;
      depth += 1;
      if (depth === 1) body = '';
      continue;
    }
    if (char === '}') {
      depth -= 1;
      if (skipping) {
        skipping -= 1;
        if (skipping === 0) selector = '';
        continue;
      }
      if (depth === 0) {
        const declarations: Declarations = new Map();
        // A last declaration may lack its semicolon; it still counts.
        const text = body.trim().endsWith(';') ? body : `${body};`;
        for (const match of text.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
          declarations.set(match[1]!, match[2]!.replace(/\s+/g, ' ').trim());
        }
        out.push({ selector: selector.replace(/\s+/g, ' ').trim(), declarations });
        selector = '';
      }
      continue;
    }
    if (depth === 0) selector += char;
    else if (depth === 1 && !skipping) body += char;
  }
  return out;
}

function declarationsOf(css: string, selector: string): Declarations {
  const rule = rules(css).find((entry) => entry.selector === selector);
  if (!rule) throw new Error(`No rule "${selector}"`);
  return rule.declarations;
}

/** A set is a base with overrides laid on top, `var()` aliases resolved within the set. */
function set(...layers: Declarations[]): Declarations {
  const merged: Declarations = new Map();
  for (const layer of layers) for (const [name, value] of layer) merged.set(name, value);
  const resolved: Declarations = new Map();
  for (const [name, value] of merged) {
    let current = value;
    for (let depth = 0; depth < 6 && current.startsWith('var('); depth += 1) {
      const target = current.slice(4, current.indexOf(')'));
      current = merged.get(target) ?? current;
    }
    resolved.set(name, current);
  }
  return resolved;
}

const ROOT = declarationsOf(TOKENS_CSS, ':root');
const TOKENS = set(ROOT);

function hexIn(tokens: Declarations, name: string): string {
  const value = tokens.get(name);
  if (!value) throw new Error(`Token ${name} is not defined`);
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`Token ${name} is not a plain hex: ${value}`);
  return value.toLowerCase();
}

function channel(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function luminance(color: string): number {
  const r = channel(parseInt(color.slice(1, 3), 16));
  const g = channel(parseInt(color.slice(3, 5), 16));
  const b = channel(parseInt(color.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** WCAG AA: 4.5:1 for body text, 3:1 for large text and graphical objects. */
const BODY = 4.5;
const LARGE = 3;

/** A colour with alpha laid over a solid ground, as the browser paints it. */
function over(value: string, ground: string): string {
  const match = value.match(/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/);
  if (!match) return value.toLowerCase();
  const alpha = Number(match[4]);
  const base = [1, 3, 5].map((start) => parseInt(ground.slice(start, start + 2), 16));
  const mixed = [1, 2, 3].map((index, at) => Math.round(Number(match[index]) * alpha + base[at]! * (1 - alpha)));
  return `#${mixed.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** A point of a two-stop gradient, `at` from 0 to 1. */
function between(from: string, to: string, at: number): string {
  const a = [1, 3, 5].map((start) => parseInt(from.slice(start, start + 2), 16));
  const b = [1, 3, 5].map((start) => parseInt(to.slice(start, start + 2), 16));
  return `#${a.map((part, index) => Math.round(part + (b[index]! - part) * at).toString(16).padStart(2, '0')).join('')}`;
}

const hex = (name: string) => hexIn(TOKENS, name);
const raw = (name: string) => {
  const value = TOKENS.get(name);
  if (!value) throw new Error(`Token ${name} is not defined`);
  return value;
};

/** A card: solid white since WP4 (contract §2.5). */
const CARD = hex('--surface-elevated');
/** The ground beneath the stage and between the cards. */
const GROUND = hex('--surface-base');

describe('one set of tokens (contract §2.2)', () => {
  it('is declared once: no world, no variant', () => {
    const selectors = rules(TOKENS_CSS).map((rule) => rule.selector);
    expect(selectors).toEqual([':root']);
    expect(TOKENS_CSS.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/data-world|data-variant|data-tile/);
  });

  it('a card is white and lifts off the ground', () => {
    expect(CARD).toBe('#ffffff');
    expect(GROUND).toBe('#f4f4f8');
    expect(luminance(CARD)).toBeGreaterThan(luminance(GROUND));
  });
});

describe('text on a card and on the ground', () => {
  it.each(['--text-primary', '--text-secondary', '--text-tertiary', '--accent', '--accent-ink'])(
    '%s is readable on a card and on the ground',
    (name) => {
      expect(contrast(hex(name), CARD)).toBeGreaterThanOrEqual(BODY);
      expect(contrast(hex(name), GROUND)).toBeGreaterThanOrEqual(BODY);
    },
  );

  it.each(['--state-up-ink', '--state-down-ink', '--danger-ink'])('%s, a state\'s text on a card, reads at 4.5:1', (name) => {
    expect(contrast(hex(name), CARD)).toBeGreaterThanOrEqual(BODY);
  });

});

describe('the grey numbers of an empty set field (D251)', () => {
  // Last time stands grey in the open row's fields: on the empty box
  // (`--surface-input`), on the cell that has the focus (`--accent-tint`)
  // and on the open row itself (`--surface-elevated`). It is read like any
  // text, so it reaches 4.5:1 on each.
  it.each(['--surface-input', '--accent-tint', '--surface-elevated'])('--text-secondary reads on %s', (name) => {
    expect(contrast(hex('--text-secondary'), hex(name))).toBeGreaterThanOrEqual(BODY);
  });
});

describe('ink on its own tint', () => {
  it.each([
    ['--accent-ink', '--accent-tint'],
    ['--state-up-ink', '--state-up-tint'],
    ['--state-down-ink', '--state-down-tint'],
    ['--danger-ink', '--danger-tint'],
  ])('%s reads on %s', (ink, tint) => {
    expect(contrast(hex(ink), hex(tint))).toBeGreaterThanOrEqual(BODY);
  });
});

describe('the label on a filled control', () => {
  it.each(['--accent', '--accent-pressed'])('--text-on-accent reads on %s', (name) => {
    expect(contrast(hex('--text-on-accent'), hex(name))).toBeGreaterThanOrEqual(BODY);
  });

  it('--accent carries a graphical control against a card', () => {
    expect(contrast(hex('--accent'), CARD)).toBeGreaterThanOrEqual(LARGE);
  });

  it('the toast\'s text and action read on it', () => {
    for (const name of ['--toast-text', '--toast-action']) {
      expect(contrast(hex(name), hex('--toast-surface')), name).toBeGreaterThanOrEqual(BODY);
    }
  });
});

/**
 * The stage (contract §2.2, addendum §2): the icon's violet, from the top
 * of the display. Its first colour is the lightest; text is held against
 * it and against every stop below it.
 */
describe('the stage', () => {
  const stops = [...raw('--stage-gradient').matchAll(/#[0-9a-f]{6}/gi)].map((match) => match[0].toLowerCase());
  const top = hex('--stage-surface');

  it('begins at its lightest colour, the one `theme-color` names', () => {
    expect(stops).toEqual(['#6858e5', '#5e4fe0', '#4539c8', '#2c2591']);
    expect(stops[0]).toBe(top);
    for (const stop of stops) expect(luminance(stop)).toBeLessThanOrEqual(luminance(top));
  });

  it('is at least as dark as #6F5FE8 where small text stands (addendum §2, rule 1)', () => {
    // The drawing's first colour, #7262EA, carries the secondary white at
    // only 4.09:1; the stage begins one step darker so it clears 4.5:1.
    expect(luminance(top)).toBeLessThanOrEqual(luminance('#6f5fe8'));
  });

  it.each(['--stage-text', '--stage-text-secondary', '--stage-accent'])('%s reads at 4.5:1 on every colour of the stage', (name) => {
    for (const stop of stops) expect(contrast(over(raw(name), stop), stop), `${name} on ${stop}`).toBeGreaterThanOrEqual(BODY);
  });

  it('a state\'s colour stands on the stage only large, in mint (rule 2)', () => {
    // From 24px: 3:1 is the promise for large text.
    for (const stop of stops) expect(contrast(hex('--stage-figure-up'), stop)).toBeGreaterThanOrEqual(LARGE);
    // The body's green and amber would not carry small text on the stage:
    // that is why every small number there is white.
    expect(contrast(hex('--stage-up'), top)).toBeLessThan(BODY);
    expect(contrast(hex('--stage-down'), top)).toBeLessThan(LARGE);
  });

  it('a mark of the week separates from its empty mark', () => {
    // The empty mark is never alone: the count stands beside it (§13).
    const track = over(raw('--stage-track'), top);
    expect(contrast(hex('--stage-accent'), track)).toBeGreaterThanOrEqual(LARGE);
  });

  it('a button on the stage carries its white symbol at 3:1, glass or solid', () => {
    // The glass is a fixed gradient from 26 % to 10 % white: its lightest
    // point is held.
    const glass = over('rgba(255, 255, 255, 0.26)', top);
    expect(raw('--stage-glass')).toMatch(/rgba\(255, 255, 255, 0\.26\)/);
    expect(contrast(hex('--stage-text'), glass)).toBeGreaterThanOrEqual(LARGE);
    expect(contrast(hex('--stage-text'), hex('--stage-glass-solid'))).toBeGreaterThanOrEqual(LARGE);
  });

  it('the solid glass carries white text at 4.5:1, where less transparency is asked for', () => {
    // The view switch on Home is the stage's one button with words on it:
    // under reduced transparency its glass is this solid.
    expect(contrast(hex('--stage-text'), hex('--stage-glass-solid'))).toBeGreaterThanOrEqual(BODY);
  });

  it('«Training starten» reads at 4.5:1 where its label stands', () => {
    // The capsule's gradient from #7466F0 to #5143DC; the label's glyphs
    // stand in its middle half. Its lightest top edge is 4.28:1 and carries
    // no text.
    const [from, to] = [...raw('--stage-primary').matchAll(/#[0-9a-f]{6}/gi)].map((match) => match[0].toLowerCase());
    expect([from, to]).toEqual(['#7466f0', '#5143dc']);
    for (const at of [0.25, 0.5, 0.75]) {
      expect(contrast(hex('--text-on-accent'), between(from!, to!, at)), String(at)).toBeGreaterThanOrEqual(BODY);
    }
  });
});

/** The dark room («Hall of Fame»): off-white, two greys and one green on graphite. */
describe('the PR room', () => {
  it('its ink reads on every surface, and where its lamp is brightest', () => {
    const lamp = raw('--pr-lamp').match(/#[0-9a-f]{6}/i)![0];
    for (const ground of ['--pr-base', '--pr-stage', '--pr-raised', '--pr-knob', '--pr-toast'].map(hex).concat(lamp)) {
      expect(contrast(hex('--pr-ink'), ground), ground).toBeGreaterThanOrEqual(BODY);
    }
    expect(contrast(hex('--pr-on-ink'), hex('--pr-ink'))).toBeGreaterThanOrEqual(BODY);
  });

  it('what is secondary, and an improvement, read where they stand', () => {
    for (const ground of ['--pr-base', '--pr-stage', '--pr-raised']) {
      expect(contrast(hex('--pr-muted'), hex(ground)), ground).toBeGreaterThanOrEqual(BODY);
    }
    expect(contrast(hex('--pr-mint'), hex('--pr-base'))).toBeGreaterThanOrEqual(BODY);
  });

  it('the grey weight of a new attempt, which is large, and the lamp of a miss are seen', () => {
    for (const ground of ['--pr-base', '--pr-stage']) {
      expect(contrast(hex('--iron-steel-3'), hex(ground)), ground).toBeGreaterThanOrEqual(LARGE);
    }
  });
});

/**
 * The state of the data (contract §2.3, §7, block 2b). A rise is green, a
 * fall is amber, a hold and a new group are neutral, and red is no state.
 * The hues are a product decision; everything below is the accessibility
 * half of it.
 */
describe('a state on a card', () => {
  it('a figure in a state\'s ink reads on a card, on the ground and in a row', () => {
    for (const name of ['--state-up-ink', '--state-down-ink']) {
      for (const ground of [CARD, GROUND, hex('--surface-secondary')]) {
        expect(contrast(hex(name), ground), `${name} on ${ground}`).toBeGreaterThanOrEqual(BODY);
      }
    }
  });

  it('a chip carries its word: green on its tint, red on its tint, neutral on the row\'s grey', () => {
    expect(contrast(hex('--state-up-ink'), hex('--state-up-tint'))).toBeGreaterThanOrEqual(BODY);
    expect(contrast(hex('--state-down-ink'), hex('--state-down-tint'))).toBeGreaterThanOrEqual(BODY);
    // «hält», «neu» and «nicht trainiert»: no colour of a state.
    expect(contrast(hex('--text-secondary'), hex('--surface-secondary'))).toBeGreaterThanOrEqual(BODY);
  });

  it('the fills never carry text: that is what the inks are for', () => {
    expect(contrast(hex('--state-up'), CARD)).toBeLessThan(BODY);
    expect(contrast(hex('--state-down'), CARD)).toBeLessThan(BODY);
    // As the end point of a line a fall is seen: a red, not the pale amber of before.
    expect(contrast(hex('--state-down'), CARD)).toBeGreaterThanOrEqual(LARGE);
  });

  it('a rise, a fall and what destroys are three colours, as fill and as ink', () => {
    expect(new Set([hex('--state-up'), hex('--state-down'), hex('--danger-ink')]).size).toBe(3);
    expect(new Set([hex('--state-up-ink'), hex('--state-down-ink'), hex('--danger-ink')]).size).toBe(3);
  });
});

/**
 * A muscle's own colour (contract §2.4): which group, never how it does.
 * It is a dot, a line and a bar beside the group's name — never text, and
 * never alone, because not every one of the ten reaches 3:1 on white.
 */
describe('the ten muscle colours', () => {
  const MUSCLES = [
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'core',
    'quadriceps',
    'hamstrings-glutes',
    'calves',
    'forearms',
  ];

  it('are ten distinct colours, and none is a state\'s', () => {
    const colours = MUSCLES.map((muscle) => hex(`--muscle-${muscle}`));
    expect(new Set(colours).size).toBe(10);
    for (const state of ['--state-up', '--state-down', '--stage-up', '--stage-hold', '--stage-down', '--stage-down-strong', '--danger-ink']) {
      expect(colours).not.toContain(hex(state));
    }
  });

  it('which of them carry a mark at 3:1 on a card is written down, so the name always stands beside', () => {
    const below = MUSCLES.filter((muscle) => contrast(hex(`--muscle-${muscle}`), CARD) < LARGE);
    // A change of a colour that moves this list is a change to look at.
    expect(below).toEqual(['core', 'calves']);
  });

  it('every one is seen against a card as a line: 2:1 and more', () => {
    for (const muscle of MUSCLES) {
      expect(contrast(hex(`--muscle-${muscle}`), CARD), muscle).toBeGreaterThanOrEqual(2);
    }
  });
});

/**
 * The three macros (D256): one colour each for an arc, a bar or a dot, a
 * deeper one on a card and a lighter one on the stage — never text, and
 * never without the name beside it.
 */
describe('the three macro colours', () => {
  const MACROS = ['protein', 'carbs', 'fat'];
  const stops = [...raw('--stage-gradient').matchAll(/#[0-9a-f]{6}/gi)].map((match) => match[0].toLowerCase());

  it.each(['--macro', '--stage-macro'])('%s-*: three colours, and none is the accent\'s or a state\'s', (row) => {
    const colours = MACROS.map((macro) => hex(`${row}-${macro}`));
    expect(new Set(colours).size).toBe(3);
    for (const other of ['--accent', '--state-up', '--state-down', '--stage-up', '--stage-hold', '--stage-down', '--danger-ink'])
      expect(colours).not.toContain(hex(other));
  });

  it('carry a mark at 3:1 on a card', () => {
    for (const macro of MACROS) expect(contrast(hex(`--macro-${macro}`), CARD), macro).toBeGreaterThanOrEqual(LARGE);
  });

  it('carry a mark at 3:1 on the stage from its second colour on, where the ring begins', () => {
    for (const macro of MACROS)
      for (const stop of stops.slice(1))
        expect(contrast(hex(`--stage-macro-${macro}`), stop), `${macro} on ${stop}`).toBeGreaterThanOrEqual(LARGE);
    // At the very top the pink falls short: nothing of it stands there.
    expect(contrast(hex('--stage-macro-fat'), stops[0]!)).toBeLessThan(LARGE);
  });
});

describe('surfaces', () => {
  it('lifts a selected option off its track', () => {
    expect(luminance(hex('--surface-selected'))).toBeGreaterThan(luminance(hex('--surface-input')));
  });

  it('a segment\'s words read, the chosen one on white and the others on the track', () => {
    expect(contrast(hex('--accent-ink'), hex('--surface-selected'))).toBeGreaterThanOrEqual(BODY);
    expect(contrast(hex('--text-secondary'), hex('--surface-input'))).toBeGreaterThanOrEqual(BODY);
  });

  it('a field on a card, grey on white, holds its text and its placeholder', () => {
    for (const name of ['--text-primary', '--text-secondary']) {
      expect(contrast(hex(name), hex('--surface-secondary')), name).toBeGreaterThanOrEqual(BODY);
    }
  });

  it('the dock is solid: nothing that scrolls beneath it shines through its words', () => {
    expect(contrast(hex('--text-secondary'), hex('--dock-surface'))).toBeGreaterThanOrEqual(BODY);
  });
});

describe('the families the contract removed stay removed (D154, D160, contract §2.6)', () => {
  it.each(['mint', 'lilac', 'rose', 'peach', 'sand', 'domain', 'glass', 'status', 'sky', 'data'])('no --%s-* token is declared', (family) => {
    expect([...ROOT.keys()].filter((name) => name.startsWith(`--${family}-`))).toEqual([]);
  });
});

describe('a sheet with two heights', () => {
  it('its grabber is a control one has to find: 3:1 on the sheet', () => {
    expect(contrast(hex('--sheet-grabber'), CARD)).toBeGreaterThanOrEqual(LARGE);
  });

  it('opens at two thirds and is dragged to 92 %', () => {
    expect(Number(TOKENS.get('--sheet-detent-lower'))).toBeCloseTo(2 / 3, 3);
    expect(Number(TOKENS.get('--sheet-detent-upper'))).toBe(0.92);
  });
});

/**
 * The introduction (addendum §3, variant A): the icon's gradient, lighter
 * than the stage at its top, with white text and glass cards. What a
 * calculation can hold is held here; where a line stands on the gradient,
 * and what the blur makes of the ground behind a card, is measured at the
 * rendered pixels (`scripts/verify/onboarding.mjs`).
 */
describe('the introduction', () => {
  const stops = [...raw('--onboarding-gradient').matchAll(/#[0-9a-f]{6}/gi)].map((match) => match[0].toLowerCase());
  const text = hex('--onboarding-text');

  it('begins lighter than the stage, in the icon\'s violet', () => {
    expect(stops).toEqual(['#9c88f4', '#6a5ae6', '#5645df', '#4a3fcf', '#2f2899']);
    expect(luminance(stops[0]!)).toBeGreaterThan(luminance(hex('--stage-surface')));
  });

  it('is deep enough for small white text from its second stop on (addendum §2, rule 1)', () => {
    // The light of the icon is the first 150px, where no text stands.
    expect(raw('--onboarding-gradient')).toMatch(/#9c88f4 0px, #6a5ae6 150px, #5645df 230px/);
    for (const stop of stops.slice(1)) {
      expect(luminance(stop)).toBeLessThanOrEqual(luminance('#6f5fe8'));
      expect(contrast(text, stop), stop).toBeGreaterThanOrEqual(BODY);
    }
  });

  it('carries small white text in a glass card from its third stop on', () => {
    // White at 14 % over the ground: the card's own colour before the blur.
    for (const stop of stops.slice(2)) {
      expect(contrast(text, over(raw('--onboarding-glass'), stop)), stop).toBeGreaterThanOrEqual(BODY);
    }
    // And on the solid tone a card has where there is no blur.
    expect(contrast(text, hex('--onboarding-glass-solid'))).toBeGreaterThanOrEqual(BODY);
  });

  it('all of its text is white: there is no softer second tone to fall short', () => {
    expect(text).toBe('#ffffff');
    expect([...ROOT.keys()].filter((name) => /^--onboarding-text-/.test(name))).toEqual([]);
  });

  it('the button reads in the icon\'s violet on its white, and what is chosen likewise', () => {
    // White at 94 % over the darkest and over the lightest ground it stands on.
    for (const ground of [stops[stops.length - 1]!, stops[1]!]) {
      const surface = over(raw('--onboarding-chosen-surface'), ground);
      expect(contrast(hex('--onboarding-chosen-ink'), surface)).toBeGreaterThanOrEqual(BODY);
      expect(contrast(hex('--onboarding-chosen-ink-secondary'), surface)).toBeGreaterThanOrEqual(BODY);
    }
    expect(contrast(hex('--onboarding-chosen-ink'), hex('--onboarding-chosen'))).toBeGreaterThanOrEqual(BODY);
  });

  it('the waiting button keeps its word readable: it is not greyed out', () => {
    // It stands at the foot of the page, on the gradient's last third.
    for (const stop of stops.slice(3)) {
      expect(contrast(hex('--onboarding-waiting-ink'), over(raw('--onboarding-waiting'), stop))).toBeGreaterThanOrEqual(BODY);
    }
  });

  it('the one icon in a state\'s colour reads as a symbol on its disc', () => {
    const disc = over(raw('--onboarding-disc'), over(raw('--onboarding-glass'), stops[2]!));
    expect(contrast(hex('--onboarding-up'), disc)).toBeGreaterThanOrEqual(LARGE);
  });
});

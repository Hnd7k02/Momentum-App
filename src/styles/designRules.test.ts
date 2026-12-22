import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The visual contract's rules that a search can hold (`docs/wp4/vertrag.md`
 * §16; WP3's contract §14 before it).
 *
 * `contrast.test.ts` does the arithmetic on the token file. This walks the
 * source tree, the way `statusPalette.test.ts` does for the four status
 * fills, and holds what the token file cannot hold by itself: that it is
 * the *only* place a colour, a font size, a layer or a duration is written.
 * A rule that lives in a document is a rule until the first busy afternoon;
 * these fail the build instead.
 *
 * What a search cannot see — whether text reads on the glass it is drawn
 * on, whether a screen is wider than a phone — is held in the browser by
 * `scripts/verify/design-system.mjs`.
 */

const SRC = fileURLToPath(new URL('..', import.meta.url));
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx|css)$/.test(entry)) out.push(path);
  }
  return out;
}

const relative = (path: string) => path.slice(SRC.length).split('\\').join('/');
const isTest = (path: string) => /\.test\.tsx?$/.test(path);

/**
 * Source with its comments blanked out, line for line: a comment may name a
 * colour or a size while explaining one, and only what ships counts. Line
 * numbers survive, so a failure points at the right place.
 */
function code(text: string): string {
  const blank = (match: string) => match.replace(/[^\n]/g, ' ');
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    // A line comment, but not the `//` of a URL inside a string.
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (match, lead: string) => lead + blank(match.slice(lead.length)));
}

interface Hit {
  file: string;
  line: number;
  text: string;
}

function scan(files: string[], pattern: RegExp, source: (path: string) => string = (path) => code(readFileSync(path, 'utf8'))): Hit[] {
  const hits: Hit[] = [];
  for (const path of files) {
    const lines = source(path).split('\n');
    lines.forEach((line, index) => {
      const found = line.match(pattern);
      if (found) hits.push({ file: relative(path), line: index + 1, text: found[0] });
    });
  }
  return hits;
}

const describeHits = (hits: Hit[]) => hits.map((hit) => `${hit.file}:${hit.line} ${hit.text}`);

const ALL = sourceFiles(SRC).filter((path) => !isTest(path));
const CSS = ALL.filter((path) => path.endsWith('.css'));
const TOKENS = join(SRC, 'styles', 'tokens.css');
const TOKENS_CSS = code(readFileSync(TOKENS, 'utf8'));

/**
 * The contract's exception (§2.7), by file. Nothing else may carry a
 * colour of its own.
 *
 * - `BodyDevPage.tsx` — the developer harness for the 3D body. It is not a
 *   product screen and exists only on the dev server.
 *
 * The rank badge, the other exception until WP4 block 1b, went with the
 * rank. The app icon is a fixed graphic too (D198), and its colours stand
 * in its files under `public/`, outside `src/`.
 */
const COLOUR_EXCEPTIONS = ['features/body/BodyDevPage.tsx'];

describe('a colour is written in tokens.css and nowhere else (contract §2, §14)', () => {
  const files = ALL.filter((path) => path !== TOKENS && !COLOUR_EXCEPTIONS.includes(relative(path)));

  it('no hex colour outside the token file', () => {
    // #rgb, #rgba, #rrggbb, #rrggbbaa — as a CSS value or a string in code.
    // A hash route ("#/areas") and an element id ("#plan-name") are not hex.
    expect(describeHits(scan(files, /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])/i))).toEqual([]);
  });

  it('no rgb(), hsl() or other colour function outside the token file', () => {
    expect(describeHits(scan(files, /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*[\d.]/i))).toEqual([]);
  });

  it('no numeric colour for WebGL outside the token file', () => {
    // three.js takes 0xrrggbb; the body reads its colours through tokens.ts.
    expect(describeHits(scan(files, /\b0x[0-9a-f]{6}\b/i))).toEqual([]);
  });

  it('no named colour in a stylesheet', () => {
    const named = /:\s*[^;{}]*\b(?:white|black|red|green|blue|yellow|orange|purple|pink|gr[ae]y|silver|gold|navy|teal|maroon|olive|lime|aqua|fuchsia|indigo|violet|cyan|magenta)\b/i;
    expect(describeHits(scan(CSS.filter((path) => path !== TOKENS), named))).toEqual([]);
  });

  it('keeps the exception to the one file the contract names', () => {
    // If it stops carrying a colour, the exception is stale and comes off
    // the list rather than staying as an open door.
    expect(COLOUR_EXCEPTIONS).toEqual(['features/body/BodyDevPage.tsx']);
    for (const file of COLOUR_EXCEPTIONS) {
      const text = code(readFileSync(join(SRC, file), 'utf8'));
      expect(/#[0-9a-f]{3,8}\b/i.test(text), file).toBe(true);
    }
  });

  it('ties the colour a browser needs before any stylesheet to the stage (contract §8)', () => {
    // `index.html` and the web manifest cannot read a custom property. Every
    // screen begins with the stage, so a browser with a bar of its own
    // begins violet too: the top colour of the stage's gradient, since
    // `theme-color` knows no gradient (addendum §2). It may not drift.
    const token = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];
    const stage = token('--stage-surface');
    expect(TOKENS_CSS.match(/--stage-gradient:\s*linear-gradient\(160deg,\s*(#[0-9a-f]{6})/i)?.[1]).toBe(stage);
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    expect(html.match(/<meta name="theme-color" content="([^"]+)"/)?.[1]).toBe(stage);
    // The status bar lies over the stage, its text white (K13).
    expect(html).toMatch(/<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
    const manifest = JSON.parse(readFileSync(join(ROOT, 'public', 'manifest.webmanifest'), 'utf8')) as Record<string, string>;
    expect(manifest.theme_color).toBe(stage);
    expect(manifest.background_color).toBe(stage);
  });
});

describe('colour has three jobs: what the contract removed stays removed (D154, D160)', () => {
  it.each(['mint', 'lilac', 'rose', 'peach', 'sand', 'domain'])('nothing reads or declares a --%s-* token', (family) => {
    expect(describeHits(scan(ALL, new RegExp(`--${family}-[a-z-]+`)))).toEqual([]);
  });

  it('there is one system: no design variant and no dark tile on a light screen', () => {
    expect(describeHits(scan(ALL, /data-variant|data-tile|stage6-variant/))).toEqual([]);
    expect(readdirSync(join(SRC, 'styles')).filter((name) => name.endsWith('.css')).sort()).toEqual(['global.css', 'tokens.css']);
  });

  it('there is one set of tokens: the two worlds are gone (WP4 block 1a, contract §2.2)', () => {
    // No screen declares a world and no token block redefines one.
    expect(describeHits(scan(ALL, /data-world|useWorld/))).toEqual([]);
    expect(TOKENS_CSS).not.toMatch(/\[data-world/);
  });

  it('nothing blurs but the introduction (contract §2.5, addendum §3)', () => {
    // A card is solid white, a sheet is solid, and the stage's glass is a
    // fixed gradient. The one named exception is the introduction: no body
    // runs beneath it, so nothing moving is blurred there.
    const elsewhere = CSS.filter((path) => !relative(path).startsWith('features/onboarding/'));
    expect(describeHits(scan(elsewhere, /backdrop-filter/))).toEqual([]);
    expect(TOKENS_CSS).not.toMatch(/--glass-|--ground:/);
    // And it is there: an exception nobody uses comes off the contract.
    const own = CSS.filter((path) => relative(path).startsWith('features/onboarding/'));
    expect(scan(own, /-webkit-backdrop-filter:\s*blur\(/).length).toBeGreaterThan(0);
    expect(scan(own, /^\s*backdrop-filter:\s*blur\(/).length).toBeGreaterThan(0);
    // With a way out where there is no blur, and where less transparency is asked for.
    const sheet = own.map((path) => code(readFileSync(path, 'utf8'))).join('\n');
    expect(sheet).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/);
    expect(sheet).toMatch(/@media \(prefers-reduced-transparency: reduce\)/);
  });

  it('what went with the rank, the Boss and the old introduction stays gone (contract §2.6)', () => {
    const gone = /--stage-ground|--stage-ground-hero|--stage-flash|--stage-sheen|--stage-text-tertiary|--stage-chip|--stage-data-(?:ink|track)|--shadow-stage|--onboarding-line|--tab-bar-|--surface-tinted|--data-track|--data-met|--status-track|--shadow-raised|--shadow-figure|--meter-height/;
    expect(describeHits(scan(ALL, gone))).toEqual([]);
  });

  it('the four-step palette, the blue, the data ink and the body\'s three greys stay gone (block 2b, contract §2.6)', () => {
    // Their successors are the state colours (`--state-*`, `--stage-*`,
    // `--danger-*`), a muscle's own colour for a line, and the body's base
    // and rest tone. No file names one of the old ones again — not a
    // stylesheet, and not a string in TypeScript.
    const gone = /--status-|--sky-|--data-ink|--body-held|--body-dimmed|--body-inert|STATUS_PALETTE|STATUS_KEYS|STATUS_IDS/;
    expect(describeHits(scan(ALL, gone))).toEqual([]);
    expect(TOKENS_CSS.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(gone);
  });

  it('a muscle colour says which group: a dot, a line, a chart, a bar — never the body (contract §2.4)', () => {
    // The ten hues stand in the token file and reach the screen as the
    // name of a token in an inline style (`identityToken`), never through a
    // rule of a stylesheet: a rule would give a colour to a class, and a
    // class is not a group.
    expect(describeHits(scan(CSS.filter((path) => path !== TOKENS), /--muscle-/))).toEqual([]);
    const readers = ALL.filter((path) => /IDENTITY_COLOR|identityToken/.test(code(readFileSync(path, 'utf8'))))
      .map(relative)
      .sort();
    expect(readers).toEqual([
      // The dev harness, which is no interface, and the one definition.
      'features/body/BodyDevPage.tsx',
      'features/body/tokens.ts',
      // The dot, the detail's volume bars, a row's line and the chart of a
      // group and of an exercise.
      'features/gym/MuscleRows.tsx',
      'features/gym/MuscleSheet.tsx',
      'features/gym/Sparkline.tsx',
      'features/gym/TrendChart.tsx',
    ]);
    // The body carries only state colours: nothing that draws it knows a group's own.
    const body = ALL.filter((path) => {
      const name = relative(path);
      return (
        (name.startsWith('features/body/') || name.startsWith('components/BodyRenderer/')) &&
        !['features/body/BodyDevPage.tsx', 'features/body/tokens.ts'].includes(name)
      );
    });
    expect(body.length).toBeGreaterThan(5);
    expect(describeHits(scan(body, /IDENTITY_COLOR|identityToken|--muscle-/))).toEqual([]);
    // And a figure never takes it: what rates is a state's ink.
    const figures = CSS.map((path) => code(readFileSync(path, 'utf8'))).join('\n');
    expect(figures).not.toMatch(/__(?:figure|change|value)[^{]*\{[^}]*--muscle-/);
  });
});

describe('a font size is a token, and none is under 11px (contract §3, §14)', () => {
  it('every font-size in a stylesheet reads a --type-* token', () => {
    const literal = /font-size:(?!\s*(?:var\(--type-[a-z-]+\)|inherit)\s*;)[^;]+;/;
    expect(describeHits(scan(CSS.filter((path) => path !== TOKENS), literal))).toEqual([]);
  });

  it('the font shorthand is only ever used to inherit', () => {
    expect(describeHits(scan(CSS, /\bfont:(?!\s*inherit\s*;)[^;]+;/))).toEqual([]);
  });

  it('no component sets a font size of its own', () => {
    const files = ALL.filter((path) => !path.endsWith('.css') && relative(path) !== 'features/body/BodyDevPage.tsx');
    expect(describeHits(scan(files, /fontSize|font-size|\bfont:/))).toEqual([]);
  });

  it('no size on the scale is under 11px', () => {
    const sizes = [...TOKENS_CSS.matchAll(/(--type-[a-z-]+):\s*([\d.]+)px;/g)].map((match) => [match[1]!, Number(match[2])] as const);
    // The scale and the three figure steps (contract §3): the hero figure of
    // Home's stage, 40px, the tile's and the strip's — ten tokens, all in
    // pixels. The step of 34px went with WP4 block 1a.
    expect(sizes.map(([name]) => name).sort()).toEqual([
      '--type-body', '--type-caption', '--type-figure-hero', '--type-figure-l', '--type-figure-m',
      '--type-footnote', '--type-headline', '--type-large-title', '--type-pr', '--type-subhead', '--type-title',
    ]);
    for (const [name, size] of sizes) expect(size, name).toBeGreaterThanOrEqual(11);
    expect(Math.min(...sizes.map(([, size]) => size))).toBe(11);
    // And no --type-* token is declared in any other unit that would slip by.
    expect(TOKENS_CSS.match(/--type-[a-z-]+:\s*[^;]+;/g)).toHaveLength(sizes.length);
  });
});

describe('the introduction keeps its exception to itself (addendum §3)', () => {
  const ONBOARDING = (path: string) => relative(path).startsWith('features/onboarding/');

  it('only the introduction reads its tokens', () => {
    const own = /--(?:shadow-)?onboarding-[a-z-]*\b/;
    const readers = scan(ALL.filter((path) => path !== TOKENS && !ONBOARDING(path)), own);
    expect(describeHits(readers)).toEqual([]);
    // And it reads them: tokens nothing reads come off the file.
    const used = new Set(
      ALL.filter(ONBOARDING).flatMap((path) =>
        [...code(readFileSync(path, 'utf8')).matchAll(/--(?:shadow-)?onboarding-[a-z-]+/g)].map((match) => match[0]),
      ),
    );
    const declared = [...TOKENS_CSS.matchAll(/(--(?:shadow-)?onboarding-[a-z-]+):/g)].map((match) => match[1]!);
    const inTokens = new Set([...TOKENS_CSS.matchAll(/var\((--(?:shadow-)?onboarding-[a-z-]+)\)/g)].map((match) => match[1]!));
    expect(declared.filter((name) => !used.has(name) && !inTokens.has(name))).toEqual([]);
  });

  it('speaks in the system font, like the app (D191, addendum §1)', () => {
    // DM Sans came and went in block 7E: the first screens are to read like
    // everything after them. No stylesheet loads a face, none but the
    // shell's sets a family, and no font file lies in the source.
    const sheets = CSS.filter((path) => path !== TOKENS);
    expect(describeHits(scan(sheets, /@font-face/))).toEqual([]);
    const families = scan(sheets.filter((path) => relative(path) !== 'styles/global.css'), /font-family:(?!\s*inherit\s*;)[^;]+;/);
    expect(describeHits(families)).toEqual([]);
    const fonts = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const path = join(dir, entry);
        return statSync(path).isDirectory() ? fonts(path) : /\.(woff2?|ttf|otf)$/i.test(entry) ? [path] : [];
      });
    expect([...fonts(SRC), ...fonts(join(ROOT, 'public'))].map((path) => path.slice(ROOT.length))).toEqual([]);
    expect(TOKENS_CSS).not.toMatch(/--font-/);
  });

  it('the app keeps the system font', () => {
    const global = code(readFileSync(join(SRC, 'styles', 'global.css'), 'utf8'));
    expect(global).toMatch(/font-family:\s*system-ui/);
  });
});

describe('the dark room of the Hall of Fame keeps its light to itself (D264, D276)', () => {
  it('a rule for whatever stands in it begins at what scrolls in it: a workout opened from there is not the room', () => {
    const css = code(readFileSync(join(SRC, 'features/pr/pr.css'), 'utf8'));
    // `.pr h2`, `.pr button`, `.pr :focus-visible`: an element or a state, not a class of the room's own.
    expect(css.match(/^\.pr\s+[a-z:*>][^{]*/gm) ?? []).toEqual([]);
  });
});

describe('layers and motion are tokens (contract §10)', () => {
  it('every z-index reads a --layer-* token', () => {
    expect(describeHits(scan(CSS.filter((path) => path !== TOKENS), /z-index:(?!\s*var\(--layer-[a-z-]+\)\s*;)[^;]+;/))).toEqual([]);
  });

  it('no duration is written outside the token file', () => {
    // The two idioms that are not durations of the design: the reduced-motion
    // reset (0.001ms, which keeps `transitionend` firing) and a zero.
    const literal = /(?<![\w.-])(?!0(?:\.001)?m?s\b)\d*\.?\d+m?s\b/;
    expect(describeHits(scan(CSS.filter((path) => path !== TOKENS), literal))).toEqual([]);
  });

  it('names four durations and one curve', () => {
    const value = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];
    expect(value('--duration-fast')).toBe('130ms');
    expect(value('--duration-base')).toBe('240ms');
    expect(value('--duration-sheet')).toBe('320ms');
    // The fourth left with the rank in block 1b and is back with the record
    // of block 3b (contract §11): the one thing that takes this long.
    expect(value('--duration-reveal')).toBe('900ms');
    expect([...new Set(TOKENS_CSS.match(/--duration-[a-z-]+(?=:)/g))]).toEqual([
      '--duration-fast',
      '--duration-base',
      '--duration-sheet',
      '--duration-reveal',
    ]);
    expect(TOKENS_CSS.match(/--ease-[a-z-]+:/g)).toEqual(['--ease-standard:']);
  });
});

describe('density is one set of numbers (contract §4)', () => {
  const value = (name: string) => TOKENS_CSS.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];

  it('one side margin of 16px, a card inset of 16px, a row of 54px', () => {
    expect(value('--page-gutter')).toBe('16px');
    expect(value('--card-pad')).toBe('16px');
    expect(value('--radius-card')).toBe('26px');
    expect(value('--row-height')).toBe('54px');
    expect(value('--touch-min')).toBe('44px');
  });

  it('only the shell and the gutter read the safe-area insets for a side margin', () => {
    // `--gutter-left/right` already carry the inset. A screen, a scroll port
    // or a bar that adds `--safe-left` to a padding of its own stands at a
    // different margin from every other screen — the workout did, at 36px.
    // What a search cannot hold is a margin written without the inset; that
    // one is measured on the rendered screens (`geometry.mjs`, 16px on every
    // screen, and `design-system.mjs` on the workout).
    const own = /(?:padding|margin)(?:-left|-right|-inline)?:[^;]*var\(--safe-(?:left|right)\)/;
    const hits = scan(CSS.filter((path) => path !== TOKENS), own).map((hit) => `${hit.file} ${hit.text}`);
    // With the tab bar gone (WP4 block 1a) nothing does.
    expect(hits).toEqual([]);
    // And the gutter is the inset plus the one margin, on both sides.
    expect(value('--gutter-left')).toBe('calc(var(--safe-left) + var(--page-gutter))');
    expect(value('--gutter-right')).toBe('calc(var(--safe-right) + var(--page-gutter))');
  });
});

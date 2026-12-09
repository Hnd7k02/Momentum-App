import tokensCss from './tokens.css?raw';

/**
 * The token file, read rather than restated.
 *
 * `src/styles/tokens.css` is the one place a colour is written (D123). CSS
 * consumes the tokens as `var(--…)`; anything that needs a value as a
 * string or a number — the WebGL body, an inline style — gets it from here,
 * where it is parsed out of the same file at module load. Two definitions
 * would drift, and a drifted signal colour is the kind of bug nobody files.
 *
 * The parser is deliberately strict: a missing or malformed token throws
 * when the module loads, which every test that imports it turns into a
 * failure. Until block 2b this file also built the four-step status palette
 * of WP2 and WP3; the states of the contract are plain tokens
 * (`--state-*`, `--stage-*`), read where they are used.
 */

const DECLARATION = /(--[\w-]+):\s*([^;]+);/g;

function readTokens(css: string): Map<string, string> {
  const found = new Map<string, string>();
  // Comments describe tokens and may quote a declaration; only real ones count.
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(DECLARATION)) {
    // First declaration wins: `:root` is defined once, and a later media
    // block (reduced motion) only ever overrides durations.
    if (!found.has(match[1]!)) found.set(match[1]!, match[2]!.trim());
  }
  return found;
}

const TOKENS = readTokens(tokensCss);

/** A token's value, with `var(--x)` aliases followed, as a six-digit hex. */
export function cssToken(name: string): string {
  let value = TOKENS.get(name);
  for (let depth = 0; depth < 4 && value?.startsWith('var('); depth += 1) {
    value = TOKENS.get(value.slice(4, value.indexOf(')')));
  }
  if (!value) throw new Error(`tokens.css does not define ${name}`);
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${name} is not a plain hex colour: ${value}`);
  return value.toLowerCase();
}

/** A token's raw text, with `var(--x)` aliases followed. */
function rawToken(name: string): string {
  let value = TOKENS.get(name);
  for (let depth = 0; depth < 4 && value?.startsWith('var('); depth += 1) {
    value = TOKENS.get(value.slice(4, value.indexOf(')')));
  }
  if (!value) throw new Error(`tokens.css does not define ${name}`);
  return value;
}

/**
 * A token that is a plain number — the strength of a light, a roughness.
 * As strict as `cssToken`: anything but a number throws at module load.
 */
export function cssNumber(name: string): number {
  const value = rawToken(name);
  if (!/^-?\d+(\.\d+)?$/.test(value)) throw new Error(`${name} is not a plain number: ${value}`);
  return Number(value);
}

/** A token that is three numbers, "x y z" — the place of a light. */
export function cssVector(name: string): readonly [number, number, number] {
  const parts = rawToken(name).split(/\s+/);
  if (parts.length !== 3 || parts.some((part) => !/^-?\d+(\.\d+)?$/.test(part))) {
    throw new Error(`${name} is not three plain numbers: ${rawToken(name)}`);
  }
  return [Number(parts[0]), Number(parts[1]), Number(parts[2])];
}

/** A token that is one of a few words. */
export function cssKeyword<const T extends string>(name: string, allowed: readonly T[]): T {
  const value = rawToken(name);
  if (!(allowed as readonly string[]).includes(value)) {
    throw new Error(`${name} is none of ${allowed.join(', ')}: ${value}`);
  }
  return value as T;
}

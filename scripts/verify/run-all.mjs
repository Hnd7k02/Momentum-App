import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, createWriteStream } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Every browser suite, by one command (block 9, step 1).
 *
 *   npm run verify                 build everything, serve it, run every suite
 *   npm run verify -- --no-build   use the builds that are there
 *   ONLY=onboarding,release npm run verify   a selection, for a quick look
 *
 * What it does, in order:
 *
 * 1. **Builds** the app (`npm run build`), the preview build with a database
 *    of its own (`dist-preview`, for the introduction's rehearsal) and the
 *    live state `f42823f` — the default branch's head, the app as it is
 *    live until WP4 goes live (D204), the build the update to the Gym app
 *    starts from; "live" in the suites means that state — in a directory
 *    outside the repository (`LIVE_DIR`, default
 *    `<tmp>/momentum-live-f42823f`), from `git archive`, with `npm ci`. It
 *    needs the repository's whole history, not a shallow clone. The live
 *    state is built once and kept; `--rebuild-live` builds it again.
 * 2. **Serves** them, as GitHub Pages serves a site (`pages-server.mjs`,
 *    since the tidy-up): the app on 4173, the preview build on 4174, the
 *    live state on 4273 — and Vite's dev server on 5173 (`body.mjs` needs
 *    its harness page). A port already taken fails the run rather than
 *    testing whatever is listening there.
 * 3. **Runs every suite** — every script directly under `scripts/verify/`
 *    that counts checks; the suites of WP3 are all rebuilt or gone since
 *    block 6 (README, "What became of the suites of WP3") — the ordinary
 *    ones `JOBS` at a time (default 2), then
 *    the 3D suites **one by one, with nothing else running**: they count frames
 *    and wait for a rotation to settle, and a busy machine says nothing about
 *    the code (README, "Running them"). Each suite writes its pictures into
 *    the run's directory under `.artifacts/verify/`, never into `docs/`.
 * 4. **Prints the table** — suite, passed of total, duration — writes it as
 *    `table.md` and `results.json` beside the logs, stops the servers, and
 *    **exits 1 if anything failed**, a build, a server or a single check.
 *
 * **There is no known red check** since the tidy-up. Until then
 * `release-proof.mjs` "offline, Gym still shows the 3D body" had failed
 * since before Stage 6b (D163): the suites read the build from `vite
 * preview`, which answers with `Vary: Origin`, and the worker's cache then
 * refused the body's chunk to its own import. The builds are now served as
 * GitHub Pages serves them (`pages-server.mjs`), and the check is green.
 * `KNOWN_RED` stays as the place a known red check would be named — the
 * table would mark it, and the run would still exit 1 while it failed.
 *
 * `BROWSER=webkit` runs the suites that can launch WebKit there (block 9,
 * step 3; the list is `WEBKIT_SUITES` in `lib.mjs`) and nothing else.
 * `CHROMIUM_PATH` and `WEBKIT_PATH` name the browsers to launch.
 */

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const args = new Set(process.argv.slice(2));
const BUILD = !args.has('--no-build');
const REBUILD_LIVE = args.has('--rebuild-live');
const LIVE_COMMIT = 'f42823f';
const LIVE_DIR = process.env.LIVE_DIR ?? join(tmpdir(), `momentum-live-${LIVE_COMMIT}`);
const JOBS = Number(process.env.JOBS ?? Math.max(1, Math.min(2, cpus().length - 1)));
const SUITE_TIMEOUT = Number(process.env.SUITE_TIMEOUT_MS ?? 30 * 60 * 1000);
const BROWSER = process.env.BROWSER ?? 'chromium';
const RUN = process.env.RUN_DIR ?? join(ROOT, '.artifacts', 'verify', new Date().toISOString().replace(/[:.]/g, '-'));

/** The database the preview build of this block opens (`docs/wp4/plan.md`, «Die Datenbanken der Vorschau»). */
const PREVIEW_DB = 'momentum-gym-preview-rc2';
const PORT = { app: 4173, preview: 4174, live: 4273, dev: 5173 };
const ADDRESS = {
  app: `http://127.0.0.1:${PORT.app}/Momentum-App/`,
  preview: `http://127.0.0.1:${PORT.preview}/Momentum-App/`,
  live: `http://127.0.0.1:${PORT.live}/Momentum-App/`,
  dev: `http://127.0.0.1:${PORT.dev}/Momentum-App/`,
};

/**
 * Every suite. `alone`: a 3D suite, run with nothing beside it. `needs`: the
 * servers it reads besides the app.
 */
const SUITES = [
  // WP4 block 1b: the introduction — every page in every state at four
  // widths, the text at its pixels, nothing chosen, nothing written until
  // the end — and its rehearsal on a preview build.
  { name: 'onboarding', needs: ['preview'] },
  // The search of the exercise catalogue (K9), in the workout and in a plan.
  { name: 'exercise-search' },
  // WP4 block 1b: the update from the live state. The old database stays
  // byte for byte, the app starts fresh, the old data leaves as the file
  // the live build wrote, and an old backup is refused. On its own port
  // (4295) from both builds.
  { name: 'update-in-place', needs: ['live'] },
  // The 3D suites, one by one.
  // WP4 block 1a: the shell — Home with its stage and dock, the places, the
  // two-tap table, the body without WebGL and before its model. Alone: it
  // waits for the body to turn.
  { name: 'wp4-shell', alone: true },
  // WP4 block 3a: the workout — nothing written before the first set, one
  // tap confirms, undo, kg and lb at the set, the three kinds, Back as a
  // layer, the four widths at their pixels. It lies over Home's body and
  // counts what that draws beneath it, so it runs alone.
  { name: 'workout', alone: true },
  // WP4 block 4: Pläne, a plan, the choice of a plan — sorting and swiping
  // with a finger and without, undo, Back through plan, Pläne and Home, a
  // plan of six exercises, the four widths at their pixels. It starts a
  // workout over Home's body, so it runs alone.
  { name: 'plans', alone: true },
  // WP4 block 5: Einstellungen — the pause as a switch and what it stores,
  // «Letzte 7 Tage», a workout over midnight, the bodyweight, deleting this
  // app's data — in place of `phase8`, `phase8-a11y` and `wp3-midnight` of
  // WP3. It starts workouts over Home's body, so it runs alone.
  { name: 'settings', alone: true },
  // WP4 block 5: Erfolge empty and on the check profile, a milestone
  // reached and taken away again, and what the profile shows of blocks 4
  // and 5. Over Home's body, so alone.
  { name: 'achievements', alone: true, needs: ['preview'] },
  // D250: the owner's walk — two workouts on one day. A plan and a free
  // workout after it, each its own session and its own closing; the day
  // counted once on Home and Erfolge; the chooser's «Heute» and «Letzte 7
  // Tage» the next day; the backup's question and its import byte for
  // byte; the words once more in English. Over Home's body, so alone.
  { name: 'two-workouts', alone: true },
  // A grid of taps 12px apart, each opening and closing a sheet since 7C.
  // On Home's stage since block 2b: 1066 taps at 320px to 1708 at 430px,
  // 5464 in all, forty minutes in the cloud session (two hours on the stage
  // of WP3). Its own limit, not a coarser grid.
  { name: 'body-reach', alone: true, timeout: 3 * 60 * 60 * 1000 },
  { name: 'body', alone: true, needs: ['dev'] },
  // D236: the body stands whole again after a detail on Home — closed by
  // the cross, the disc, a tap on the stage, Back, a swipe and Escape, at
  // rest and on the way, after two fingers and after a turn, with a finger
  // on it meanwhile. Touches as a phone sends them, and the picture itself.
  { name: 'body-return', alone: true },
  // WP4 block 2b: the colours on the body, read from its picture — the
  // contract's states, the shimmer, the light spot, the light on the stage.
  { name: 'body-colours', alone: true, needs: ['dev'] },
  // WP4 block 2b: one number and one state — the body, the rows, the
  // muscle detail and Home, for all ten groups on the check profile. It
  // draws the body on Home and under every detail, so it runs alone.
  { name: 'muscles', alone: true, needs: ['preview'] },
  // WP4 block 6: the release candidate — what the files of the two builds
  // hold (no check data in the live build, D248; the worker's list), a cold
  // start, a whole journey and a reload, the same offline, the backup byte
  // for byte on a second device, and «Daten dieser App löschen». In place
  // of `release` and `release-proof` of WP3. It waits for the body to draw
  // offline, so it runs alone; it reads the preview build's files.
  { name: 'release', alone: true, needs: ['preview'] },
  // WP4 block 6: every screen at 320, 393 and 430, in German and in
  // English, on the check profile — nothing wider than the display, no text
  // cut off, no word broken inside itself, nothing overlapping, targets
  // of 44px, every text at its
  // pixels, and in English nothing left German. Home's body draws beneath.
  { name: 'screens', alone: true, needs: ['preview'] },
];

/**
 * Checks that are red and known, by suite: the table says so, the exit code
 * does not forgive them. None since the tidy-up: the offline check of
 * `release-proof.mjs`, red since before Stage 6b, was the test server's
 * (D163, `pages-server.mjs`).
 */
const KNOWN_RED = {};

/* ── Helpers ───────────────────────────────────────────────────────────── */

const children = new Set();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const seconds = (ms) => `${(ms / 1000).toFixed(0)} s`;

function run(command, commandArgs, { cwd = ROOT, env = {}, log, timeout = SUITE_TIMEOUT } = {}) {
  return new Promise((done) => {
    const started = Date.now();
    const child = spawn(command, commandArgs, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    children.add(child);
    const out = log ? createWriteStream(log) : null;
    let text = '';
    const take = (chunk) => { text += chunk; out?.write(chunk); };
    child.stdout.on('data', take);
    child.stderr.on('data', take);
    const timer = setTimeout(() => { take(`\n[run-all] timed out after ${seconds(timeout)}\n`); child.kill('SIGKILL'); }, timeout);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      children.delete(child);
      out?.end();
      done({ code: code ?? (signal ? 1 : 0), text, ms: Date.now() - started });
    });
  });
}

function serve(name, commandArgs, cwd, command = 'npx') {
  const log = join(RUN, `server-${name}.log`);
  const child = spawn(command, commandArgs, { cwd, env: process.env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  children.add(child);
  const out = createWriteStream(log);
  child.stdout.pipe(out);
  child.stderr.pipe(out);
  child.on('close', () => children.delete(child));
  return child;
}

async function reachable(url, { timeout = 60000 } = {}) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try {
      const response = await fetch(url);
      if (response.ok) return true;
    } catch { /* not up yet */ }
    await sleep(300);
  }
  return false;
}

function signal(child, name) {
  try { process.kill(-child.pid, name); } catch { try { child.kill(name); } catch { /* gone */ } }
}

/** Stops every server and suite still running, and waits until they have gone. */
async function stopAll() {
  const waiting = [...children].map((child) => new Promise((done) => {
    if (child.exitCode !== null || child.signalCode !== null) return done();
    child.once('close', done);
    signal(child, 'SIGTERM');
    setTimeout(() => { signal(child, 'SIGKILL'); done(); }, 5000);
  }));
  await Promise.all(waiting);
}
process.on('SIGINT', () => { stopAll().then(() => process.exit(130)); });
process.on('SIGTERM', () => { stopAll().then(() => process.exit(143)); });

/** "N/M checks passed" — the last one a suite prints; the FAIL lines beside it. */
function readResult(text) {
  const counts = [...text.matchAll(/^(\d+)\/(\d+) checks passed/gm)].at(-1);
  const failed = [...text.matchAll(/^FAIL\s+(.*?)(?:\s+—|$)/gm)].map((m) => m[1].trim());
  return counts ? { passed: Number(counts[1]), total: Number(counts[2]), failed } : { passed: null, total: null, failed };
}

/* ── 1. Builds ─────────────────────────────────────────────────────────── */

mkdirSync(RUN, { recursive: true });
const rows = [];
let broken = false;
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const webkitList = BROWSER === 'webkit' ? (await import('./lib.mjs')).WEBKIT_SUITES : null;
const chosen = SUITES.filter((suite) => (!only || only.has(suite.name)) && (!webkitList || webkitList.includes(suite.name)));
const needed = new Set(['app', ...chosen.flatMap((suite) => suite.needs ?? [])]);
// A selection that runs nothing is no green run: a name not in the list, or
// a choice the WebKit list leaves empty, ends the run before it starts.
const unknownNames = only ? [...only].filter((name) => !SUITES.some((suite) => suite.name === name)) : [];
if (unknownNames.length > 0 || chosen.length === 0) {
  console.log(`[run-all] nothing to run${unknownNames.length ? ` — no suite named ${unknownNames.join(', ')}` : ''}`);
  process.exit(1);
}

async function step(label, command, commandArgs, options) {
  console.log(`[run-all] ${label} …`);
  const result = await run(command, commandArgs, { ...options, log: join(RUN, `${label.replace(/\W+/g, '-')}.log`) });
  rows.push({ name: label, kind: 'build', ok: result.code === 0, ms: result.ms });
  if (result.code !== 0) { broken = true; console.log(`[run-all] ${label} failed — see ${RUN}`); }
  return result.code === 0;
}

if (BUILD) {
  await step('build: app', 'npm', ['run', 'build']);
  if (needed.has('preview')) {
    await step('build: preview', 'npx', ['vite', 'build', '--outDir', 'dist-preview', '--emptyOutDir'], { env: { VITE_MOMENTUM_DB: PREVIEW_DB, VITE_MOMENTUM_PREVIEW: '1' } });
  }
}
if (needed.has('live') && (REBUILD_LIVE || !existsSync(join(LIVE_DIR, 'dist', 'index.html')))) {
  rmSync(LIVE_DIR, { recursive: true, force: true });
  mkdirSync(LIVE_DIR, { recursive: true });
  const archive = spawnSync('sh', ['-c', `git -C "${ROOT}" archive ${LIVE_COMMIT} | tar -x -C "${LIVE_DIR}"`]);
  if (archive.status !== 0) { broken = true; rows.push({ name: `build: live ${LIVE_COMMIT}`, kind: 'build', ok: false, ms: 0 }); console.log(String(archive.stderr)); }
  else if (await step(`build: live ${LIVE_COMMIT} (npm ci)`, 'npm', ['ci', '--no-audit', '--no-fund'], { cwd: LIVE_DIR })) {
    await step(`build: live ${LIVE_COMMIT}`, 'npm', ['run', 'build'], { cwd: LIVE_DIR, env:{VITE_MOMENTUM_DB:''} });
  }
}

/* ── 2. Servers ────────────────────────────────────────────────────────── */

if (!broken) {
  for (const [name, port] of Object.entries(PORT)) {
    if (!needed.has(name)) continue;
    // Anything that answers there, with whatever status, is in the way.
    if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) {
      broken = true;
      console.log(`[run-all] port ${port} is taken: stop whatever serves it, so that the suites test this build`);
    }
  }
}
if (!broken) {
  // On the address the suites ask for: `localhost` is IPv6 alone on some
  // machines (a GitHub runner among them), and 127.0.0.1 then finds nobody.
  const host = ['--host', '127.0.0.1'];
  // The three builds are served as GitHub Pages serves them
  // (`pages-server.mjs`, the tidy-up, D163) — not by `vite preview`, whose
  // `Vary: Origin` kept the offline check red for months: a cache does not
  // hand a response stored under that header to a request that sends
  // another `Origin`, and Pages sends no such header. The dev server is
  // Vite's own: it serves source, and only `body.mjs` reads it.
  const pages = (name, dir) => serve(name, [join(ROOT, 'scripts/verify/pages-server.mjs'), '--dir', dir, '--port', String(PORT[name]), ...host], ROOT, 'node');
  pages('app', join(ROOT, 'dist'));
  if (needed.has('preview')) pages('preview', join(ROOT, 'dist-preview'));
  if (needed.has('live')) pages('live', join(LIVE_DIR, 'dist'));
  if (needed.has('dev')) serve('dev', ['vite', '--port', String(PORT.dev), '--strictPort', ...host], ROOT);
  for (const name of needed) {
    if (!(await reachable(ADDRESS[name]))) { broken = true; console.log(`[run-all] the ${name} server did not answer at ${ADDRESS[name]}`); }
  }
}

/* ── 3. Suites ─────────────────────────────────────────────────────────── */

async function runSuite(suite) {
  const out = join(RUN, suite.name);
  mkdirSync(join(out, 'tmp'), { recursive: true });
  const env = {
    OUT: out, SHOTS: out, BODY_SHOTS: out, RELEASE_TMP: join(out, 'tmp'),
    URL_APP: ADDRESS.app, URL_PREVIEW: ADDRESS.preview, DB_PREVIEW: PREVIEW_DB, LIVE_URL: ADDRESS.live, LIVE_DIR, BODY_URL: `${ADDRESS.dev}#/dev/body`,
    // The two builds as files: `release.mjs` reads what each holds.
    DIST_APP: join(ROOT, 'dist'), DIST_PREVIEW: join(ROOT, 'dist-preview'),
    // The runner's choice of suites is never a suite's own choice of
    // anything: no suite is handed it.
    ONLY: '',
    BROWSER,
    ...(BROWSER === 'webkit' ? (suite.webkitEnv ?? {}) : {}),
  };
  console.log(`[run-all] ${suite.name} …`);
  const result = await run('node', [join('scripts', 'verify', `${suite.name}.mjs`)], { env, log: join(RUN, `${suite.name}.log`), ...(suite.timeout ? { timeout: suite.timeout } : {}) });
  const read = readResult(result.text);
  const known = KNOWN_RED[suite.name] ?? [];
  const unknown = read.failed.filter((name) => !known.some((entry) => name.startsWith(entry.check)));
  const row = {
    name: suite.name,
    kind: suite.alone ? '3D, alone' : 'suite',
    ok: result.code === 0 && read.total !== null && read.total > 0 && read.passed === read.total,
    passed: read.passed,
    total: read.total,
    ms: result.ms,
    failed: read.failed,
    // Known red only when the suite ran to its end and nothing else failed:
    // a suite that crashed or was stopped after its known check is red.
    knownOnly: result.code !== 0 && read.total !== null && read.failed.length > 0 && unknown.length === 0 && read.total - read.passed === read.failed.length,
  };
  rows.push(row);
  console.log(`[run-all] ${suite.name}: ${read.passed ?? '?'}/${read.total ?? '?'} in ${seconds(result.ms)}${row.ok ? '' : row.knownOnly ? ' — known red only' : ' — FAILED'}`);
  // A red suite says why where its log is read: on GitHub, the job's output
  // is the one place that needs no download.
  if (!row.ok) for (const line of result.text.split('\n').filter((l) => l.startsWith('FAIL')).slice(0, 12)) console.log(`[run-all]   ${line.slice(0, 400)}`);
  // What a suite has to say even when it is green (`NOTE …`): into the job's log, which is all a session can read of a run on GitHub.
  for (const line of result.text.split('\n').filter((l) => l.startsWith('NOTE')).slice(0, 6)) console.log(`[run-all]   ${line.slice(0, 400)}`);
}

if (!broken) {
  const parallel = chosen.filter((suite) => !suite.alone);
  const queue = [...parallel];
  await Promise.all(Array.from({ length: JOBS }, async () => {
    while (queue.length) await runSuite(queue.shift());
  }));
  for (const suite of chosen.filter((s) => s.alone)) await runSuite(suite);
}
await stopAll();

/* ── 4. The table ──────────────────────────────────────────────────────── */

const lines = [
  `| Suite | Kind | Passed | Duration | Result |`,
  `|---|---|---|---|---|`,
  ...rows.map((row) => `| ${row.name} | ${row.kind} | ${row.total === undefined ? '—' : `${row.passed ?? '?'}/${row.total ?? '?'}`} | ${seconds(row.ms)} | ${row.ok ? 'green' : row.knownOnly ? `red, known: ${row.failed.join('; ')}` : `**red**${row.failed?.length ? `: ${row.failed.slice(0, 3).join('; ')}` : ''}`} |`),
];
const suites = rows.filter((row) => row.kind !== 'build');
const passed = suites.reduce((sum, row) => sum + (row.passed ?? 0), 0);
const total = suites.reduce((sum, row) => sum + (row.total ?? 0), 0);
const unknownRed = rows.filter((row) => !row.ok && !row.knownOnly);
const knownRed = rows.filter((row) => row.knownOnly);
const verdict = broken
  ? 'The run could not start every part: see the lines above.'
  : `${suites.length} suites, ${passed}/${total} checks in ${BROWSER}; ${unknownRed.length} red beyond the known, ${knownRed.length} known red.`;
const table = `${lines.join('\n')}\n\n${verdict}\n`;
writeFileSync(join(RUN, 'table.md'), table);
writeFileSync(join(RUN, 'results.json'), `${JSON.stringify({ browser: BROWSER, rows, passed, total, broken }, null, 2)}\n`);
console.log(`\n${table}\n[run-all] logs and pictures: ${RUN}`);
process.exit(broken || rows.some((row) => !row.ok) ? 1 : 0);

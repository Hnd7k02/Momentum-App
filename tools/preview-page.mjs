#!/usr/bin/env node
/**
 * Make a preview build into one folder a private page can hold (D258).
 *
 *   VITE_MOMENTUM_PREVIEW=1 VITE_MOMENTUM_DB=<name> npx vite build --base=./ --outDir <dir>
 *   node tools/preview-page.mjs <dir>
 *
 * Nothing of the app changes. On a phone the page is the app. In a window
 * wider than a phone the page shows the app in a phone's size — itself, in
 * a frame of 393 by 852 — because a layout made for one hand says nothing
 * about itself on a monitor, and without the bar a mouse gives a page. The
 * maps and the worker stay out: a private page has no use for either.
 *
 * The body goes along as text: a private page hands no .glb on, and the
 * stage would keep its still for good (found in the real viewer).
 */
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dir = resolve(process.argv[2] ?? 'dist-preview');
const page = join(dir, 'index.html');
let html = readFileSync(page, 'utf8');
const app = html.match(/<script type="module"[^>]*src="(\.\/assets\/[^"]+\.js)"><\/script>/);
if (!app) throw new Error(`${page} does not load the app from ./assets — was it built with --base=./ ?`);

const MODEL = 'models/momentum-body';
writeFileSync(join(dir, `${MODEL}.json`), JSON.stringify(readFileSync(join(dir, `${MODEL}.glb`)).toString('base64')));
rmSync(join(dir, `${MODEL}.glb`));

const SHELL = `<style>
.as-phone{color-scheme:light;height:100%;background:#e9e8f4}
.as-phone body{margin:0;min-height:100%;display:grid;place-items:center;overflow:auto}
.as-phone #root{display:none}
.phone{width:393px;height:min(852px,calc(100dvh - 48px));margin:24px;border:0;border-radius:44px;
  background:#5b4ede;box-shadow:0 0 0 10px #1c1b29,0 30px 70px rgba(28,27,60,.35)}
*{scrollbar-width:none}
</style>
<script type="module">
const load = window.fetch;
window.fetch = async (asked, how) => {
  const url = String(asked.url ?? asked);
  if (!url.endsWith('${MODEL}.glb')) return load(asked, how);
  const text = await (await load(url.replace(/glb$/, 'json'))).json();
  return new Response(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)));
};
if (innerWidth > 700) {
  document.documentElement.classList.add('as-phone');
  const phone = document.createElement('iframe');
  phone.className = 'phone';
  phone.title = 'Momentum';
  phone.src = './index.html';
  document.body.append(phone);
} else {
  import(${JSON.stringify(app[1])});
}
</script>`;
html = html
  .replace(app[0], SHELL)
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/<title>[^<]*<\/title>/, `<title>Momentum · Vorschau</title>
    <meta name="claude:search" content="Preview of Momentum, a German phone app for strength training and food: a 3D body coloured by progress, workouts, plans, personal records and a food diary. Opens as a phone screen; data stays in the viewer's browser.">`);
writeFileSync(page, html);

let bytes = 0;
let files = 0;
for (const name of readdirSync(dir, { recursive: true })) {
  const path = join(dir, name);
  if (!statSync(path).isFile()) continue;
  if (/\.map$/.test(name) || name === 'sw.js' || name === 'manifest.webmanifest') { rmSync(path); continue; }
  bytes += statSync(path).size;
  files += 1;
}
console.log(`${files} files, ${(bytes / 1e6).toFixed(1)} MB in ${dir}`);

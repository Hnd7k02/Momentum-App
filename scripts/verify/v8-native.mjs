// Negative boundary test. No native services are emulated. Loading the
// iOS bundle from an ordinary origin must fail closed, even after setup.
import { resolve } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { launch, phone, onboard } from './lib.mjs';
import { servePages } from './pages-server.mjs';

const js = root => readdirSync(root + '/assets')
  .filter(f => f.endsWith('.js'))
  .map(f => readFileSync(root + '/assets/' + f, 'utf8')).join('\n');

const dir = resolve('ios/Web');
const pwa = resolve(process.env.DIST_APP ?? 'dist');
assert.match(js(dir), /momentum-local:/);
assert.match(js(dir), /momentum-gym-ios-prototype/);
assert.doesNotMatch(js(pwa), /momentum-local:|momentum:access|Apple Health|momentum:open/);
for (const root of [dir, pwa]) {
  assert.doesNotMatch(js(root), /momentum-gym-v8-lab|Testprofil öffnen|Wochen auswerten|Confirm macro change/);
}
assert.deepEqual(readFileSync(dir + '/models/momentum-body.glb'), readFileSync(pwa + '/models/momentum-body.glb'));
const server = await servePages({dir, base: '/', port: 4426});
const browser = await launch({args: ['--disable-webgl']});
try {
  const page = await browser.newPage({...phone, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4426/index.html');
  await onboard(page);
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  const message = page.getByText('Verbindung nicht verfügbar.', { exact: true });
  await message.scrollIntoViewIfNeeded();
  await message.waitFor();
  await page.screenshot({path: '.artifacts/native-unavailable.png'});
  assert.equal(await page.getByRole('switch', { name: 'Gewicht aus Apple Health' }).count(), 0);
  assert.equal(await page.getByRole('switch', { name: 'Zahlen in Widgets' }).count(), 0);
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  assert.deepEqual(errors, []);
  console.log('No native controls in PWA, no bridge outside the local app, model identical.');
} finally {
  await browser.close();
  server.close();
}

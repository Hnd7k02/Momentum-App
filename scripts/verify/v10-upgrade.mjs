/** Two production preview builds, same base, isolated database, real service worker.
 * V9_DIR and DIST_PREVIEW must point at V9 and V10 built with VITE_MOMENTUM_PREVIEW=1
 * and the same VITE_MOMENTUM_DB as DB_NAME. Only synthetic data, no remote server.
 */
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, dumpDatabase } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import { resolve } from 'node:path';

const { V9_DIR, DIST_PREVIEW } = process.env;
assert.ok(V9_DIR && DIST_PREVIEW && V9_DIR !== DIST_PREVIEW);
assert.match(DB, /^momentum-gym-.+/);
const port = 4398;
const url = 'http://127.0.0.1:' + port + '/Momentum-App/';
const browser = await launch({args:['--disable-webgl']});
let server;
const errors = [];
const device = async () => {
  const page = await browser.newPage({...phone, locale:'de-CH', timezoneId:'Europe/Zurich', reducedMotion:'reduce'});
  page.setDefaultTimeout(25000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, {waitUntil:'networkidle'});
  await onboard(page);
  await page.getByRole('button', {name:'Einstellungen',exact:true}).click();
  return page;
};
const stop = async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
};
try {
  server = await servePages({dir:resolve(V9_DIR),port});
  const p = await device();
  await p.getByText('Prüfdaten laden').click();
  await p.getByRole('button',{name:'Ersetzen',exact:true}).click();
  await p.getByText('Prüfdaten geladen.').waitFor();
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  const download = p.waitForEvent('download');
  await p.getByRole('button',{name:/Backup exportieren/}).click();
  const file = await (await download).path();
  await p.waitForTimeout(800);
  const before = await dumpDatabase(p);
  assert.ok(before.stores.gymSets.length && before.stores.foodEntries.length);
  console.log('V9 backup ready',before.stores.gymSets.length,'sets',before.stores.foodEntries.length,'entries');
  await stop();
  server = await servePages({dir:resolve(DIST_PREVIEW),port});
  await p.reload({waitUntil:'networkidle'});
  await p.getByText('Neue Version verfügbar').waitFor();
  assert.ok(await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting));
  await Promise.all([p.waitForEvent('load'),p.getByRole('button',{name:'Neu laden',exact:true}).click()]);
  await p.locator('.home').waitFor();
  assert.deepEqual(await dumpDatabase(p),before);
  console.log('Update confirmed, all stores unchanged');
  await p.context().setOffline(true);
  await p.reload({waitUntil:'load'});
  await p.locator('.home').waitFor();
  await p.getByRole('button',{name:'Food',exact:true}).click();
  await p.locator('.food-ring__of').waitFor();
  assert.deepEqual(await dumpDatabase(p),before);
  console.log('Offline restart OK');
  const fresh = await device();
  await fresh.locator('.settings-place input[type=file]').setInputFiles(file);
  await fresh.getByRole('button',{name:'Ersetzen',exact:true}).click();
  await fresh.waitForTimeout(1600);
  assert.deepEqual(await dumpDatabase(fresh),before);
  assert.deepEqual(errors,[]);
  console.log('V9 backup imported on fresh V10 device, all stores unchanged');
} finally {
  await browser.close();
  if (server?.listening) await stop();
}

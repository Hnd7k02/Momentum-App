// iOS draws the status-bar material outside the DOM. Verify the clearance
// underneath it, usable controls and matching geometry on both pages.
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4432 });
const browser = await launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ ...phone, locale: 'de-CH', deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4432/v8/');
  await onboard(page);
  for (const [width, height, top] of [[393,852,59],[375,812,44],[320,568,20],[852,393,0]]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom: top > 20 ? 34 : 0 } });
    let position, dock;
    for (const area of ['Gym','Food']) {
      const current = page.getByRole('button', { name: area, exact: true });
      if (await current.getAttribute('aria-pressed') !== 'true') await current.tap();
      const header = page.locator('.home-stage__top:visible');
      await header.locator('button[aria-pressed="true"]').filter({hasText:area}).waitFor();
      if (area === 'Gym') await page.locator('.home .body-viewer[data-state=shown] canvas').waitFor();
      await page.waitForTimeout(250);
      const buttons = await header.locator('button').evaluateAll(els => els.map(el => {
        const r = el.getBoundingClientRect();
        return { y: r.top, hit: el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)) };
      }));
      const switchBox = await header.locator('.areas').boundingBox();
      assert.ok(switchBox.width >= 126 && switchBox.height >= 44);
      if (position) assert.deepEqual(switchBox, position);
      position = switchBox;
      // The dock stands still between the two: its button, and the words beside it on one line.
      const start = await page.locator('.dock__start:visible').boundingBox();
      const words = await page.locator('.dock__label:visible').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
      // On a narrow display «Training starten» takes two lines, and its side the room it needs.
      if (dock && width >= 375) assert.deepEqual({ start, words }, dock, `${width}: the dock moved between Gym and Food`);
      dock = { start, words };
      console.log(width, area, top, buttons);
      await page.screenshot({ path: (process.env.SHOTS ?? '.artifacts/area') + '/' + width + area + '.png' });
      assert.equal(buttons.length, 3);
      assert.ok(buttons.every(b => b.hit));
      assert.equal(Math.min(...buttons.map(b => b.y)), top + (top ? 20 : 8));
    }
  }
  await page.setViewportSize({ width: 393, height: 852 });
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } });
  const active = async area => {
    await page.locator('.areas button[aria-pressed=true]').filter({ hasText: area }).waitFor();
    assert.equal(await page.locator('.areas:visible').count(), 1);
  };
  const swipe = async (fraction, dx, dy, abort = false, onModel = false) => {
    const rect = await page.locator(onModel ? '.home .body-viewer canvas' : '.areas').boundingBox();
    const x = rect.x + rect.width * fraction;
    const y = rect.y + rect.height / 2;
    const move = (type, i) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: i == null ? [] : [{ x: x + dx*i/6, y: y + dy*i/6 }],
    });
    await move('touchStart', 0);
    for(let i=1;i<=6;i++) await move('touchMove',i);
    await move(abort ? 'touchCancel' : 'touchEnd');
    await page.waitForTimeout(250);
  };
  await active('Food');
  await swipe(0.75,-75,2);
  await active('Gym');
  await page.locator('.home .body-viewer[data-state=shown] canvas').waitFor();
  await swipe(.25,55,0,true);
  await active('Gym');
  await swipe(.24,60,40);
  await active('Gym');
  await swipe(.50,-55,0,false,true);
  await active('Gym');
  await swipe(.23,66,3);
  await active('Food');
  await swipe(.7,2,-74);
  await active('Food');
  const port = page.locator('.food .place__scroll').first();
  assert.ok(await port.evaluate(el => el.scrollTop > 0));
  await port.evaluate(el => el.scrollTo(0,0));
  // Back from one of Food's pages nothing slides: the mark moved when the area did.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.areas button').first().tap();
  await active('Gym');
  await page.locator('.areas button').last().tap();
  await active('Food');
  await page.waitForFunction(() => document.querySelector('.areas').getAnimations({ subtree: true }).length === 0);
  await page.locator('.dock__start:visible').tap();
  await page.locator('.food-search').waitFor();
  await page.goBack();
  await page.locator('.food-stage:visible').waitFor();
  assert.equal(await page.locator('.areas').evaluate(el => el.getAnimations({ subtree: true }).length), 0, 'the mark slides although nobody changed the area');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(400);
  await page.locator('.areas button').first().tap();
  await active('Gym');
  // The title and the way to Food come before the body's buttons, in the document as on the screen.
  assert.equal(await page.evaluate(() => document.querySelector('.home button').textContent.trim()), 'Gym');
  await page.locator('.areas button').last().press('Enter');
  await active('Food');
  // Chosen with the keyboard, the word keeps the focus: it does not fall out of the page.
  const word = () => page.evaluate(() => document.activeElement.textContent.trim());
  assert.equal(await word(), 'Food');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await active('Gym');
  assert.equal(await word(), 'Gym');
  await page.locator('.areas button').last().press('Enter');
  await active('Food');
  console.log('Swipe both ways, cancelled and diagonal motion, body drag, scroll, tap, keyboard OK');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}

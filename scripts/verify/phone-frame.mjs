// Test the installed CSS on Chromium as well as the regular browser path.
// For an external status bar, actually shrink the viewport (including
// fixed layers, hit testing and window scrolling). Only large vh units
// still refer to the full screen. In the overlay case iOS supplies an inset.
import { strict as assert } from 'node:assert';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, phone, DB } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const base = '/v8/';
const port = 4408;
const out = process.env.SHOTS ?? '.artifacts/phone-frame';
mkdirSync(out, { recursive: true });
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base, port });
const browser = await launch({ args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
const failures = [];
try {
  for (const installed of [true, false]) {
    const page = await browser.newPage({
      ...phone,
      locale: 'de-CH',
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    page.on('pageerror', (e) => failures.push(String(e)));
    const cdp = await page.context().newCDPSession(page);
    const mode = installed ? 'installed' : 'browser';
    let shortened = false;
    if (installed)
      await page.route('**/*.css', async (route) => {
        const response = await route.fetch();
        const original = await response.text();
        const body = original
          .replace(/\(display-mode:\s*standalone\)/g, '(min-width:0px)')
          .replace(/\(display-mode:\s*browser\)/g, '(max-width:1px)')
          .replace(/(-?\d+)vh\b/g, (_, n) => `calc(${n}vh + var(--test-external-bar, 0px) * ${n / 100})`)
          .replace(/html,body,#root\{height:100%\}/, '$&html{height:calc(100vh - var(--safe-top))}');
        if (body.includes('html{height:calc(100vh - var(--safe-top))}')) shortened = true;
        await route.fulfill({ response, body });
      });
    const frames = installed
      ? [
          [320, 568, 20, 0],
          [375, 667, 20, 0],
          [360, 780, 44, 34],
          [390, 844, 47, 34],
          [430, 932, 59, 34],
          [393, 852, 59, 34],
        ]
      : [
          [320, 568, 0, 0],
          [390, 664, 0, 0],
          [393, 852, 59, 34],
        ];
    const outside = ([width, height, top, bottom]) => [width, height - top, 0, bottom, top];
    const size = async ([width, height, top, bottom, reserved = 0]) => {
      await page.setViewportSize({ width, height });
      if (installed)
        await page.evaluate(px => document.documentElement.style.setProperty('--test-external-bar', px + 'px'), reserved);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
      await page.waitForTimeout(100);
    };
    const shot = async (key) => {
      const { width, height } = page.viewportSize();
      await page.screenshot({ path: out + '/' + width + 'x' + height + '-' + mode + '-' + key + '.png' });
    };
    const tap = (name) => page.getByRole('button', { name, exact: true }).tap();
    const l = (selector) => page.locator(selector);
    const next = () => l('.onboarding__button').tap();
    await page.goto('http://127.0.0.1:' + port + base);
    await l('.onboarding').waitFor();
    if (installed) assert.ok(shortened, 'Root-height simulation was not applied');
    const check = async (stage, frame) => {
      const [width, height, , bottom] = frame;
      await size(frame);
      const info = await page.evaluate(() => {
        window.scrollTo(0, document.scrollingElement.scrollHeight);
        const shell = document.querySelector('.onboarding,.app');
        const control = document.querySelector('.onboarding__button,.dock__start');
        const button = control.getBoundingClientRect();
        const scroll = document.querySelector('.onboarding__scroll');
        return {
          height: shell.getBoundingClientRect().bottom,
          documentHeight: document.documentElement.getBoundingClientRect().height,
          position: getComputedStyle(shell).position,
          offset: window.scrollY,
          windowRoom: document.scrollingElement.scrollHeight - innerHeight,
          extra: scroll ? scroll.scrollHeight - scroll.clientHeight : 0,
          right: document.documentElement.scrollWidth - innerWidth,
          foot: innerHeight - button.bottom,
          hit: control.contains(document.elementFromPoint(button.left + button.width / 2, button.bottom - 4)),
          painted: shell.contains(document.elementFromPoint(3, innerHeight - 2)),
        };
      });
      console.log(mode, stage, width, height, JSON.stringify(info));

      if (
        info.offset !== 0 ||
        info.windowRoom > 0 ||
        info.height !== height ||
        info.documentHeight !== height ||
        info.position !== (installed ? 'relative' : 'fixed') ||
        !info.painted ||
        info.right > 1 ||
        info.extra > 1 ||
        !info.hit ||
        info.foot < bottom - 1
      )
        failures.push([stage, width, height, info]);
      await shot(stage);
    };
    for (const frame of frames) await check('welcome', frame);
    const setup = installed ? outside(frames.at(-1)) : frames.at(-1);
    if (installed) await check('welcome-reserved', setup);

    const name = l('.onboarding__name');
    await name.tap();
    await name.fill('Alex');
    const style = await name.evaluate((e) => [
      getComputedStyle(e).borderRadius,
      getComputedStyle(e.parentElement).borderRadius,
      getComputedStyle(e.parentElement).boxShadow,
    ]);
    assert.ok(style.slice(0, 2).every((value) => parseFloat(value) > 25) && style[2] !== 'none', style.join(' '));
    await shot('focus');
    // A keyboard can shrink just the visible area and pan it by a few
    // pixels, without changing the layout viewport at all.
    await page.evaluate(() => {
      Object.defineProperties(visualViewport, {
        height: { configurable: true, value: 455 },
        offsetTop: { configurable: true, value: 12 },
      });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    const visible = await l('.onboarding__button').boundingBox();
    assert.ok(visible.y + visible.height <= 467);
    assert.ok((await name.boundingBox()).y >= 12);
    assert.equal(await l('.onboarding-points').isVisible(), false);
    await page.evaluate(() => {
      delete visualViewport.height;
      delete visualViewport.offsetTop;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    assert.equal(await l('.onboarding-points').isVisible(), true);
    await size([393, 455, 59, 0]);
    assert.equal(await l('.onboarding-points').isVisible(), false);
    await shot('typing');
    await size(setup);
    assert.equal(await l('.onboarding-points').isVisible(), true);
    await size([393, 455, 59, 0]);
    await next();
    await l('.onboarding[data-step=target]').waitFor({ timeout: 5000 });
    await check('target', setup);
    if (installed) {
      await size(outside(frames[0]));
      // The waiting button is aria-disabled but still explains what to choose.
      await l('.onboarding__button').tap({ force: true });
      await l('.onboarding__hint:not(:empty)').waitFor();
      await check('target-hint', outside(frames[0]));
    }
    await tap('4 pro Woche');
    if (installed) {
      await check('target-selected', frames[0]);
      await check('target-selected', outside(frames[0]));
    }
    await size(setup);
    await next();
    await check('unit', setup);
    await tap('kg Kilogramm');
    await next();
    await check('ready', setup);
    await next();
    await l('.home .dock').waitFor();
    if (installed) {
      // Compare physical positions. The same controls must be visible
      // whether the first 59px are inside or outside the web view.
      const layout = (reserved = 0) => page.evaluate(origin => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const controls = [...document.querySelectorAll('.home-stage__top button')];
        return {
          top: origin + rect('.areas').top,
          controls: controls.map(button => {
            const { left, top, width, height } = button.getBoundingClientRect();
            return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
          }),
          bandEnd: origin + rect('.stage-band').bottom,
          figures: origin + rect('.home-figures').top,
          stage: origin + rect('.home-stage').bottom,
          dock: origin + rect('.dock').bottom,
        };
      }, reserved);
      for (const frame of [[393, 852, 59, 34], [430, 932, 59, 34]]) {
        const top = frame[2];
        await size(frame);
        const reference = await layout();
        assert.equal(reference.top, top + 20);
        assert.equal(reference.bandEnd, top);
        assert.deepEqual(reference.controls, [true, true, true]);
        await check('gym-reserved', outside(frame));
        assert.deepEqual(await layout(top), reference, 'The external bar must not cover the title or move the dock');
        await size(frame);
        assert.deepEqual(await layout(), reference, 'Returning insets must not double the clearance');
      }
      await size(frames.at(-1));
    }
    if (process.env.GL) {
      await l('.home .body-viewer[data-state=shown] canvas').waitFor({ timeout: 150000 });
      await check('gym-webgl', frames.at(-1));
      await page.close();
      break;
    }
    for (const frame of frames) await check('gym', frame);
    await tap('Food');
    await l('.food .dock').waitFor();
    // With reduced motion the reused placeholder must lose its padding
    // immediately, even on the first frame WebKit paints after loading.
    assert.equal(await l('.food').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    await check('food', frames.at(-1));
    if (installed) await check('food-reserved', setup);
    await tap('Gym');
    await l('.home .dock').waitFor();
    if (process.env.GL) {
      await l('.home .body-viewer[data-state=shown] canvas').waitFor({ timeout: 150000 });
      await check('gym-webgl', frames.at(-1));
      await page.close();
      break;
    }
    await check('rotate', [852, 393, 0, 21]);
    await check('return', frames.at(-1));
    await page.close();
  }
  assert.deepEqual(failures, []);
  console.log(process.env.GL ? 'Installed WebGL dock OK' : 'Installed root, onboarding, dock and rotation OK');
} finally {
  await browser.close();
  server.close();
}

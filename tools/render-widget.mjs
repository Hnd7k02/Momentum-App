import { build } from 'vite';
import { launch } from '../scripts/verify/lib.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const lib = { entry: 'tools/body/widget.ts', name: 'WidgetPortrait', formats: ['iife'] };
const [bundle] = await build({ configFile: false, build: { lib, write: false } });
const browser = await launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await browser.newPage();
  page.on('console', m => { if (m.type() === 'error') throw Error(m.text()); });
  await page.addScriptTag({ content: bundle.output[0].code });
  const source = readFileSync('public/models/momentum-body.glb').toString('base64');
  const url = await page.evaluate(data => window.WidgetPortrait.render(data), source);
  writeFileSync('ios/Widgets/Portrait.png', Buffer.from(url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

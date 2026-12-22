// @vitest-environment happy-dom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { mount, type Mounted } from '../test/dom';
import { GIVES_WAY, useDoubleTap } from './useDoubleTap';

/** Where the button at the foot was a moment ago stands something else after the first tap. */
let mounted: Mounted, heard: string[], time: number;
function Page({ foot = 'food-foot' }: { foot?: string }) {
  const doubleTap = useDoubleTap();
  return (
    <div {...doubleTap}>
      <div className={foot}>
        <button onClick={() => heard.push('foot')} />
      </div>
      <button onClick={() => heard.push('next')} />
      <input />
    </div>
  );
}
const tap = (which: number, x = 200, y = 780, detail = 1) =>
  act(async () => {
    const event = new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail });
    Object.defineProperty(event, 'timeStamp', { value: time });
    mounted.container.querySelectorAll('button')[which]!.dispatchEvent(event);
  });
beforeEach(async () => {
  heard = [];
  time = 1000;
  mounted = await mount(<Page />);
});
afterEach(async () => {
  await mounted.unmount();
});

it('takes a double tap on the button at the foot for one, whatever stands there by then', async () => {
  await tap(0);
  time += 120;
  await tap(1, 204, 776);
  time += 120;
  await tap(1);
  expect(heard).toEqual(['foot']);
  time += 400;
  await tap(1);
  expect(heard).toEqual(['foot', 'next']);
});

it.each(GIVES_WAY)('does so for %s', async (foot) => {
  await mounted.unmount();
  mounted = await mount(<Page foot={foot} />);
  await tap(0);
  time += 120;
  await tap(1);
  expect(heard).toEqual(['foot']);
});

it('knows them by the names the screens give them', () => {
  const read = (folder: string): string =>
    readdirSync(folder, { withFileTypes: true })
      .map((entry) =>
        entry.isDirectory()
          ? read(join(folder, entry.name))
          : entry.name.endsWith('.tsx') && !entry.name.includes('.test.')
            ? readFileSync(join(folder, entry.name), 'utf8')
            : '',
      )
      .join('');
  const screens = read(join(process.cwd(), 'src'));
  expect(GIVES_WAY.filter((name) => !new RegExp(`className=[^>]*["'\`]${name}[ "'\`]`).test(screens))).toEqual([]);
});

it('lets through a tap elsewhere, one after a typed digit, and a key', async () => {
  await tap(0);
  await tap(1, 200, 300);
  await tap(0);
  await act(async () => {
    mounted.container.querySelector('input')!.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await tap(1);
  await tap(0);
  await tap(1, 0, 0, 0);
  expect(heard).toEqual(['foot', 'next', 'foot', 'next', 'foot', 'next']);
});

it('never swallows two quick taps anywhere else', async () => {
  await tap(1);
  await tap(1);
  expect(heard).toEqual(['next', 'next']);
});

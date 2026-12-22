// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../../test/dom';
import { useFootTap } from './useFootTap';

/** Where the button at the foot was a moment ago stands something else after the first tap. */
let mounted: Mounted, heard: string[], time: number;
function Page({ foot = 'food-foot' }: { foot?: string }) {
  const footTap = useFootTap();
  return (
    <div {...footTap}>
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
    mounted.container
      .querySelectorAll('button')
      [which]!.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail }));
  });
beforeEach(async () => {
  heard = [];
  time = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  mounted = await mount(<Page />);
});
afterEach(async () => {
  vi.restoreAllMocks();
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

it.each(['goal-foot', 'food-bar', 'sheet__footer'])('does so for %s: twice on «Fertig» opened the favourites', async (foot) => {
  await mounted.unmount();
  mounted = await mount(<Page foot={foot} />);
  await tap(0);
  time += 120;
  await tap(1);
  expect(heard).toEqual(['foot']);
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

// @vitest-environment happy-dom
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/I18nProvider';
import { mount, type Mounted } from '../test/dom';
import { NumberField } from './NumberField';
import { WeightUnitProvider } from '../app/useWeights';
import { RulerField } from './RulerField';
import { WeightRuler, endsIn } from './WeightRuler';

/**
 * A number between − and + with a ruler under it: nothing is chosen by
 * itself, a finger on the ruler writes the number, and a number that was
 * typed or stepped moves the ruler and writes nothing back.
 */
const TICK = 9;
let mounted: Mounted | null = null;
let written: (number | null)[] = [];
beforeEach(() => {
  written = [];
  vi.useFakeTimers();
});
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  vi.useRealTimers();
});

function Height({ start }: { start: number | null }) {
  const [value, setValue] = useState(start);
  return (
    <I18nProvider language="de" setLanguage={() => undefined}>
      <RulerField
        label="Grösse"
        unit="cm"
        min={140}
        max={215}
        step={1}
        major={10}
        rest={175}
        value={value}
        onChange={(next) => {
          written.push(next);
          setValue(next);
        }}
      />
    </I18nProvider>
  );
}
function Weight({ start }: { start: number | null }) {
  const [value, setValue] = useState(start);
  return (
    <I18nProvider language="de" setLanguage={() => undefined}>
      <RulerField label="Gewicht" unit="kg" min={60} max={90} step={0.1} major={10} rest={78.8} ghost value={value} onChange={(next) => { written.push(next); setValue(next); }} />
    </I18nProvider>
  );
}
const input = () => document.querySelector('input')!;
const port = () => document.querySelector<HTMLElement>('.ruler__port')!;
const button = (name: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const click = (name: string) => act(async () => button(name).click());
const fire = (target: Element, type: string) => act(async () => void target.dispatchEvent(new Event(type, { bubbles: type !== 'scroll' })));
const enter = () => act(async () => void input().dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
/** Into the field, and a number. */
async function type(text: string) {
  await enter();
  await write(text);
}
async function write(text: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), text);
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const leave = () => act(async () => void input().dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
async function scrollTo(line: number) {
  port().scrollLeft = line * TICK;
  await fire(port(), 'scroll');
}
const rest = () => act(async () => void vi.advanceTimersByTime(400));

describe('RulerField', () => {
  it('rests on a line and chooses nothing by itself', async () => {
    mounted = await mount(<Height start={null} />);
    expect(input().value).toBe('');
    expect(input().placeholder).toBe('–');
    expect(port().scrollLeft).toBe(35 * TICK);
    // The browser reports the scroll the code itself made.
    await fire(port(), 'scroll');
    await rest();
    expect(written).toEqual([]);
  });

  it('− and + begin where it rests, go one step at a time and end at the ends', async () => {
    mounted = await mount(<Height start={null} />);
    await click('Grösse: mehr');
    expect(written).toEqual([175]);
    await click('Grösse: mehr');
    await click('Grösse: weniger');
    await click('Grösse: weniger');
    expect(written).toEqual([175, 176, 175, 174]);
    expect(port().scrollLeft).toBe(34 * TICK);
    await type('215');
    await leave();
    await click('Grösse: mehr');
    expect(written[written.length - 1]).toBe(215);
  });

  it('a finger writes the number, and only a finger does', async () => {
    mounted = await mount(<Height start={180} />);
    await fire(port(), 'touchstart');
    await scrollTo(43);
    await fire(port(), 'touchend');
    // It runs on after the finger has gone.
    await scrollTo(45);
    expect(written).toEqual([183, 185]);
    await rest();
    expect(port().scrollLeft).toBe(45 * TICK);
    await scrollTo(10);
    expect(written).toEqual([183, 185]);
  });

  it('a number that is typed while the ruler still runs is the one that counts', async () => {
    mounted = await mount(<Height start={180} />);
    await fire(port(), 'touchstart');
    await scrollTo(43);
    await fire(port(), 'touchend');
    await type('170');
    await scrollTo(46);
    expect(written).toEqual([183, 170]);
    // The ruler goes where the number is once it has come to rest.
    await rest();
    expect(port().scrollLeft).toBe(30 * TICK);
  });

  it('shows and reads tenths with a comma, and last time in grey', async () => {
    mounted = await mount(<Weight start={null} />);
    expect(input().placeholder).toBe('78,8');
    await click('Gewicht: weniger');
    expect(written).toEqual([78.7]);
    expect(input().value).toBe('78,7');
    await type('78,45');
    expect(written[written.length - 1]).toBe(78.45);
    await leave();
    // Between two lines: the next step lands on one.
    await click('Gewicht: mehr');
    expect(written[written.length - 1]).toBe(78.5);
  });
});

describe('NumberField', () => {
  function Host({ clears }: { clears: boolean }) {
    const [value, setValue] = useState<number | null>(133);
    return <NumberField label="Protein" digits={6} clears={clears} value={value} onChange={(next) => { written.push(next); setValue(next); }} write={String} />;
  }
  it('turns grey with the focus, and the first digit replaces the number', async () => {
    mounted = await mount(<Host clears={false} />);
    await enter();
    expect(input().value).toBe('');
    expect(input().placeholder).toBe('133');
    await write('14');
    expect(written).toEqual([14]);
  });

  it('left without a number, it stands again', async () => {
    mounted = await mount(<Host clears={false} />);
    await type('14');
    await write('');
    await leave();
    expect(input().value).toBe('133');
    expect(written[written.length - 1]).toBe(133);
  });

  it('is empty where it may be: typed and deleted again, or deleted at once', async () => {
    mounted = await mount(<Host clears />);
    await type('14');
    await write('');
    await leave();
    expect(written).toEqual([14, null]);
    expect(input().value).toBe('');
    expect(input().placeholder).toBe('–');
  });
});

it('in pounds the first tap on − or + stays inside the ends it names', async () => {
  // The weight itself is the end of the range: 79,2 kg are 174,606 lb, and the range ends at 174,6.
  const range = { min: 67.5, max: 79.2 };
  function Goal() {
    const [value, setValue] = useState<number | null>(null);
    return (
      <I18nProvider language="de" setLanguage={() => undefined}>
        <WeightUnitProvider unit="lb">
          <WeightRuler label="Gewicht" {...range} rest={79.2} value={value} onChange={setValue} />
        </WeightUnitProvider>
      </I18nProvider>
    );
  }
  mounted = await mount(<Goal />);
  const less = [...document.querySelectorAll<HTMLButtonElement>('button')][0]!;
  await act(async () => less.click());
  const shown = Number(input().value.replace(',', '.'));
  const ends = endsIn('lb', range);
  expect(shown).toBeGreaterThanOrEqual(ends.min);
  expect(shown).toBeLessThanOrEqual(ends.max);
});

// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import { mount, type Mounted } from '../../test/dom';
import { AreaHeader } from './AreaHeader';

/**
 * The mark under «Gym» and «Food» slides over once, when the area changes
 * (D256). Food's day is hidden under each of its pages and stands there again
 * after Back: a mark that stayed ready to slide slid at every return, from a
 * word the user had not been at.
 */
let mounted: Mounted | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

const show = async (food: boolean) => {
  await mounted?.unmount();
  mounted = await mount(
    <I18nProvider language="de" setLanguage={async () => undefined}>
      <AreaHeader food={food} change={() => undefined} settings={() => undefined} />
    </I18nProvider>,
  );
  return document.querySelector<HTMLElement>('.areas')!;
};
const ended = (box: HTMLElement, animationName: string) =>
  act(async () => {
    box.lastElementChild!.dispatchEvent(Object.assign(new Event('animationend', { bubbles: true }), { animationName }));
  });

describe('the mark under Gym and Food', () => {
  it('slides when the area changed, and not when the app opens', async () => {
    expect((await show(false)).dataset.came).toBeUndefined();
    expect((await show(true)).dataset.came).toBe('');
    expect((await show(true)).dataset.came).toBeUndefined();
  });

  it('is done once it has arrived, and not when the words have faded', async () => {
    const box = await show(false);
    await ended(box, 'area-front');
    expect(box.dataset.came).toBe('');
    await ended(box, 'area-mark');
    expect(box.dataset.came).toBeUndefined();
  });
});

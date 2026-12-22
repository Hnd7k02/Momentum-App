// @vitest-environment happy-dom
import { act, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../i18n/I18nProvider';
import { mount, type Mounted } from '../test/dom';
import { Sheet } from './index';

/**
 * A sheet came with a rise and went between two frames. It goes the way it
 * came now, and nothing waits for that: the sheet is closed at once, and
 * what fades is a picture nobody can touch, read or find by its role.
 */
let mounted: Mounted | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

function Host() {
  const [open, setOpen] = useState(true);
  return (
    <I18nProvider language="de" setLanguage={async () => undefined}>
      <Sheet open={open} title="Blatt" onClose={() => setOpen(false)}>
        <p>Inhalt</p>
      </Sheet>
    </I18nProvider>
  );
}
const scrims = () => [...document.querySelectorAll<HTMLElement>('.sheet-scrim')];
const close = () => act(async () => document.querySelector<HTMLElement>('.sheet__close')!.click());

describe('a sheet on its way out', () => {
  it('is closed at once, and a picture of it fades and goes', async () => {
    document.documentElement.style.setProperty('--duration-fast', '600ms');
    mounted = await mount(<Host />);
    const sheet = scrims()[0]!;
    await close();
    expect(sheet.isConnected).toBe(false);
    const [picture] = scrims();
    expect(picture?.textContent).toContain('Inhalt');
    expect(picture?.hasAttribute('inert')).toBe(true);
    expect(picture?.getAttribute('aria-hidden')).toBe('true');
    expect(picture?.hasAttribute('data-picture')).toBe(true);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(scrims()).toEqual([]);
  });

  it('leaves nothing behind where motion is reduced', async () => {
    document.documentElement.style.setProperty('--duration-fast', '0ms');
    mounted = await mount(<Host />);
    await close();
    expect(scrims()).toEqual([]);
  });
});

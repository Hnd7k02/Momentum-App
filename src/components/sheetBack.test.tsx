// @vitest-environment happy-dom
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { layerDepth, resetBackLayers } from '../app/backLayer';
import { ExercisePicker } from '../features/gym/ExercisePicker';
import { I18nProvider } from '../i18n/I18nProvider';
import { mount, type Mounted } from '../test/dom';
import { FakeHistory } from '../test/history';
import { Sheet } from './index';
import { forgetDrafts } from './sheetDraft';

/**
 * Back closes every sheet, and a sheet with fields loses nothing typed
 * (the tidy-up of WP3, D187).
 *
 * A sheet owns a history entry with the address of the screen it lies on,
 * so Back closes the sheet and leaves the screen. Its own ways out take
 * the entry with them. And where a sheet has fields, what was typed when
 * Back closed it stands there again the next time it opens for the same
 * thing — while its cross still discards, as it always did.
 */

let history: FakeHistory;
const realHistory = window.history;
let mounted: Mounted | null = null;

/** Lets the microtask that reconciles, and any traversal it asked for, land. */
async function landed(): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1));
    });
  }
}

beforeEach(() => {
  history = new FakeHistory();
  history.entries[0]!.url = '#/muscles';
  Object.defineProperty(window, 'history', { value: history, configurable: true });
  resetBackLayers();
  forgetDrafts();
});

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  await landed();
  document.body.innerHTML = '';
  Object.defineProperty(window, 'history', { value: realHistory, configurable: true });
});

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const field = (id: string) => document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;

/** Types as a person does: the field's value, and the event React listens for. */
async function type(id: string, value: string): Promise<void> {
  const element = field(id)!;
  const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function back(): Promise<void> {
  history.back();
  await landed();
}

async function press(element: Element | null | undefined): Promise<void> {
  await act(async () => {
    (element as HTMLElement).click();
  });
  await landed();
}

let open: (value: boolean) => void = () => undefined;

describe('a sheet and Back', () => {
  let events: string[] = [];

  function Host({ hostsBack = false }: { hostsBack?: boolean }) {
    const [isOpen, setOpen] = useState(false);
    open = setOpen;
    return (
      <I18nProvider language="de" setLanguage={() => undefined}>
        <Sheet
          open={isOpen}
          title="Legende"
          hostsBack={hostsBack}
          onBack={() => events.push('back')}
          onClose={() => {
            events.push('close');
            setOpen(false);
          }}
        >
          <p>Inhalt</p>
        </Sheet>
      </I18nProvider>
    );
  }

  beforeEach(() => {
    events = [];
  });

  it('owns one history entry with the address of the screen it lies on', async () => {
    mounted = await mount(<Host />);
    expect(history.length).toBe(1);
    await act(async () => open(true));
    await landed();
    expect(dialog()).not.toBeNull();
    expect(history.length).toBe(2);
    expect(layerDepth(history.state)).toBe(1);
    // A sheet is not a place: the address is the screen's.
    expect(history.url).toBe('#/muscles');
  });

  it('is closed by Back, which says so first, and the screen stays', async () => {
    mounted = await mount(<Host />);
    await act(async () => open(true));
    await landed();
    await back();
    expect(events).toEqual(['back', 'close']);
    expect(dialog()).toBeNull();
    expect(history.index).toBe(0);
    expect(history.url).toBe('#/muscles');
  });

  it('closed by its cross takes its entry with it, and that is not Back', async () => {
    mounted = await mount(<Host />);
    await act(async () => open(true));
    await landed();
    await press(document.querySelector('.sheet__close'));
    expect(events).toEqual(['close']);
    expect(dialog()).toBeNull();
    expect(history.index).toBe(0);
    expect(layerDepth(history.state)).toBe(0);
  });

  it('adds no entry where its host owns the layer', async () => {
    mounted = await mount(<Host hostsBack />);
    await act(async () => open(true));
    await landed();
    expect(dialog()).not.toBeNull();
    expect(history.length).toBe(1);
  });
});

describe('a sheet with fields loses nothing typed when Back closes it', () => {
  it('the exercise picker: the search stands again after Back, and is empty after the cross', async () => {
    function Picker() {
      const [isOpen, setOpen] = useState(false);
      open = setOpen;
      return (
        <I18nProvider language="de" setLanguage={() => undefined}>
          <ExercisePicker
            open={isOpen}
            exercises={[]}
            onClose={() => setOpen(false)}
            onPick={() => setOpen(false)}
            onCreate={() => setOpen(false)}
          />
        </I18nProvider>
      );
    }
    mounted = await mount(<Picker />);
    await act(async () => open(true));
    await landed();
    await type('exercise-search', 'Kabelzug');
    await back();
    expect(dialog()).toBeNull();

    await act(async () => open(true));
    await landed();
    expect(field('exercise-search')!.value).toBe('Kabelzug');

    await press(document.querySelector('.sheet__close'));
    await act(async () => open(true));
    await landed();
    expect(field('exercise-search')!.value).toBe('');
  });
});

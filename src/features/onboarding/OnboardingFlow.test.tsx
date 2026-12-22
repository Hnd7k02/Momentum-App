// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n/I18nProvider';
import type { Language } from '../../i18n';
import type { OnboardingSelection } from '../../storage/services/configurationService';
import { mount, until, type Mounted } from '../../test/dom';
import { FakeHistory } from '../../test/history';
import { heldFrom } from '../../core/streaks';
import { OnboardingFlow } from './OnboardingFlow';

/**
 * The introduction, walked (WP4 block 1b, addendum §3, variant A).
 *
 * Four pages and two questions. Nothing is chosen for the user, the button
 * of a question waits and says why, and the two choices are handed over
 * once, at the end. The words are the owner's and are held here word for
 * word.
 */

let mounted: Mounted | null = null;
let finished: OnboardingSelection[] = [];

async function open(language: Language = 'de', failed = false): Promise<void> {
  finished = [];
  mounted = await mount(
    <I18nProvider language={language} setLanguage={() => undefined}>
      <OnboardingFlow onFinish={(selection) => finished.push(selection)} failed={failed} />
    </I18nProvider>,
  );
}

afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
  document.body.innerHTML = '';
});

const step = () => document.querySelector('.onboarding')?.getAttribute('data-step');
const text = (selector: string) => document.querySelector(selector)?.textContent ?? null;
const button = () => document.querySelector<HTMLButtonElement>('.onboarding__button')!;
const hint = () => text('.onboarding__hint');
const marks = () => [...document.querySelectorAll<HTMLButtonElement>('.onboarding-mark')];
const units = () => [...document.querySelectorAll<HTMLButtonElement>('.onboarding-unit')];

async function tap(element: Element | null | undefined): Promise<void> {
  await act(async () => {
    (element as HTMLElement).click();
  });
}

describe('the welcome page', () => {
  it('says what the owner wrote, word for word', async () => {
    await open();
    expect(step()).toBe('welcome');
    expect(text('h1')).toBe('Willkommen bei Momentum');
    expect([...document.querySelectorAll('.onboarding-point')].map((point) => [
      point.querySelector('.onboarding-point__title')?.textContent,
      point.querySelector('.onboarding-point__body')?.textContent,
    ])).toEqual([
      ['Fortschritt tracken', 'Visualisiert an deinem Körper, Muskel für Muskel.'],
      ['Schnell und einfach', 'Die Werte vom letzten Mal stehen schon da.'],
      ['Woche für Woche', 'Streak und Rekorde halten dich dran.'],
    ]);
    expect(text('.onboarding__note')).toBe('Alles bleibt auf deinem iPhone.');
    expect(button().textContent).toBe('Weiter');
  });

  it('has nothing to wait for, no way back and no marks', async () => {
    await open();
    expect(button().hasAttribute('data-waiting')).toBe(false);
    expect(button().getAttribute('aria-disabled')).toBeNull();
    expect(document.querySelector('.onboarding__back')).toBeNull();
    expect(document.querySelector('.onboarding__dots')).toBeNull();
  });

  it('draws the star as decoration and no 3D body', async () => {
    await open();
    expect(document.querySelectorAll('svg.onboarding-star[aria-hidden="true"]')).toHaveLength(1);
    expect(document.querySelector('canvas')).toBeNull();
  });
});

describe('Frage 1: the weekly target', () => {
  async function toTarget() {
    await open();
    await tap(button());
  }

  it('asks in the owner\'s words, with seven marks and none chosen', async () => {
    await toTarget();
    expect(step()).toBe('target');
    expect(text('.onboarding__count')).toBe('Frage 1 von 2');
    expect(text('h1')).toBe('Wie oft trainierst du pro Woche?');
    expect(text('.onboarding__lead')).toBe('Dein Wochenziel. Jederzeit änderbar.');
    expect(marks().map((mark) => mark.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(marks().every((mark) => mark.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(text('.onboarding-target__held')).toBe('Nichts ist vorausgewählt.');
    expect(marks()[3]!.getAttribute('aria-label')).toBe('4 pro Woche');
  });

  it('«Weiter» waits: it can be tapped, says why, and does not go on', async () => {
    await toTarget();
    expect(button().hasAttribute('data-waiting')).toBe(true);
    // Never disabled: a button that cannot be tapped cannot say why.
    expect(button().disabled).toBe(false);
    expect(button().getAttribute('aria-disabled')).toBe('true');
    // The reason is the button's description before any tap, for a reader that does not see its look.
    expect(document.getElementById(button().getAttribute('aria-describedby')!)?.textContent).toBe('Wähle zuerst ein Wochenziel.');
    expect(hint()).toBe('');

    await tap(button());
    expect(step()).toBe('target');
    expect(hint()).toBe('Wähle zuerst ein Wochenziel.');
    expect(document.querySelector('.onboarding__hint')?.getAttribute('role')).toBe('status');
    expect(finished).toEqual([]);
  });

  it('says what the number will mean, and stops waiting once one is chosen', async () => {
    await toTarget();
    await tap(button());
    await tap(marks()[3]);
    expect(marks().map((mark) => mark.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'false', 'true', 'false', 'false', 'false']);
    expect(text('.onboarding-target__held')).toBe('Ab 2 Trainings ist die Woche gehalten, mit 4 voll.');
    expect(hint()).toBe('');
    expect(button().hasAttribute('data-waiting')).toBe(false);
    expect(button().getAttribute('aria-disabled')).toBeNull();
    expect(button().getAttribute('aria-describedby')).toBeNull();
  });

  it('names held and full for every target, in words that fit the number', async () => {
    await toTarget();
    const said: string[] = [];
    for (const mark of marks()) {
      await tap(mark);
      said.push(text('.onboarding-target__held')!);
    }
    expect(said).toEqual([
      'Mit einem Training ist die Woche voll.',
      'Ab einem Training ist die Woche gehalten, mit 2 voll.',
      'Ab 2 Trainings ist die Woche gehalten, mit 3 voll.',
      'Ab 2 Trainings ist die Woche gehalten, mit 4 voll.',
      'Ab 3 Trainings ist die Woche gehalten, mit 5 voll.',
      'Ab 3 Trainings ist die Woche gehalten, mit 6 voll.',
      'Ab 4 Trainings ist die Woche gehalten, mit 7 voll.',
    ]);
    // Held is half the target, rounded up (K4) — the core's rule, which the
    // sentence reads (`core/streaks`): the introduction computes none of its own.
    expect([1, 2, 3, 4, 5, 6, 7].map(heldFrom)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  });

  it('puts the sentence in as a new element when it changes: glass never repaints one in place (D199)', async () => {
    await toTarget();
    const before = document.querySelector('.onboarding-target__held');
    await tap(marks()[2]);
    const after = document.querySelector('.onboarding-target__held');
    expect(after).not.toBe(before);
    expect(before?.isConnected).toBe(false);
  });

  it('goes back to the welcome page, and keeps what was chosen', async () => {
    await toTarget();
    await tap(marks()[4]);
    await tap(document.querySelector('.onboarding__back'));
    expect(step()).toBe('welcome');
    await tap(button());
    expect(marks()[4]!.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Frage 2: the unit', () => {
  async function toUnit() {
    await open();
    await tap(button());
    await tap(marks()[3]);
    await tap(button());
  }

  it('asks in the owner\'s words, with kg and lb and neither chosen', async () => {
    await toUnit();
    expect(step()).toBe('unit');
    expect(text('.onboarding__count')).toBe('Frage 2 von 2');
    expect(text('h1')).toBe('In welcher Einheit?');
    expect(text('.onboarding__lead')).toBe('Am Gerät schaltest du pro Satz um.');
    expect(units().map((unit) => [unit.querySelector('.onboarding-unit__symbol')?.textContent, unit.querySelector('.onboarding-unit__name')?.textContent])).toEqual([
      ['kg', 'Kilogramm'],
      ['lb', 'Pfund'],
    ]);
    expect(units().every((unit) => unit.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(button().textContent).toBe('Los geht’s');
  });

  it('«Los geht’s» waits and says why', async () => {
    await toUnit();
    expect(button().hasAttribute('data-waiting')).toBe(true);
    await tap(button());
    expect(step()).toBe('unit');
    expect(hint()).toBe('Wähle zuerst eine Einheit.');
    await tap(units()[1]);
    expect(hint()).toBe('');
    expect(button().hasAttribute('data-waiting')).toBe(false);
    expect(finished).toEqual([]);
  });
});

describe('«Alles bereit»', () => {
  async function toDone(target = 4, unit: 'kg' | 'lb' = 'kg') {
    await open();
    await tap(button());
    await tap(marks()[target - 1]);
    await tap(button());
    await tap(units()[unit === 'kg' ? 0 : 1]);
    await tap(button());
  }

  it('says what was chosen and what comes next, and writes nothing yet', async () => {
    await toDone(4, 'kg');
    expect(step()).toBe('done');
    expect(text('h1')).toBe('Alles bereit.');
    expect(text('.onboarding__summary')).toBe('Wochenziel 4× · Kilogramm');
    expect(text('.onboarding__lead')).toBe('Trag dein erstes Training ein. Ab dem zweiten Mal zeigt dein Körper, wo du stärker wirst.');
    expect(button().textContent).toBe('Zu Home');
    expect(finished).toEqual([]);
  });

  it('hands the two choices over once, with «Zu Home»', async () => {
    await toDone(5, 'lb');
    await tap(button());
    expect(finished).toEqual([{ weeklyTarget: 5, weightUnit: 'lb' }]);
  });

  it('says so when the setup could not be saved, and can be tried again', async () => {
    await open('de', true);
    await tap(button());
    await tap(marks()[2]);
    await tap(button());
    await tap(units()[0]);
    await tap(button());
    expect(hint()).toBe('Das liess sich nicht speichern. Versuch es noch einmal.');
    await tap(button());
    expect(finished).toEqual([{ weeklyTarget: 3, weightUnit: 'kg' }]);
  });
});

describe('every page', () => {
  it('has one heading, which takes the focus when the page changes', async () => {
    await open();
    for (const expected of ['target', 'unit', 'done'] as const) {
      if (expected === 'unit') await tap(marks()[0]);
      if (expected === 'done') await tap(units()[0]);
      await tap(button());
      expect(step()).toBe(expected);
      expect(document.querySelectorAll('h1')).toHaveLength(1);
      expect(document.activeElement).toBe(document.querySelector('h1'));
    }
  });

  it('is one step of the browser\'s Back, which never leaves from the middle of them', async () => {
    const real = window.history;
    const walked = new FakeHistory();
    Object.defineProperty(window, 'history', { value: walked, configurable: true });
    try {
      await open();
      await tap(button());
      await tap(marks()[2]);
      await tap(button());
      await tap(units()[0]);
      await tap(button());
      await until(() => walked.index === 3);
      for (const expected of ['unit', 'target', 'welcome']) {
        walked.back();
        await until(() => step() === expected);
      }
      expect(walked.index).toBe(0);
      // What was chosen on the way still stands, and the page's own way back takes its entry with it.
      await tap(button());
      expect(marks()[2]!.getAttribute('aria-pressed')).toBe('true');
      await until(() => walked.index === 1);
      await tap(document.querySelector('.onboarding__back'));
      await until(() => walked.index === 0);
      expect(step()).toBe('welcome');
    } finally {
      await mounted!.unmount();
      mounted = null;
      Object.defineProperty(window, 'history', { value: real, configurable: true });
    }
  });

  it('marks the document while it is mounted, so the ground reaches an overscroll', async () => {
    await open();
    expect(document.documentElement.hasAttribute('data-onboarding')).toBe(true);
    await mounted!.unmount();
    mounted = null;
    expect(document.documentElement.hasAttribute('data-onboarding')).toBe(false);
  });

  it('reads in English after the app\'s pattern', async () => {
    await open('en');
    expect(text('h1')).toBe('Welcome to Momentum');
    await tap(button());
    expect(text('.onboarding__count')).toBe('Question 1 of 2');
    await tap(button());
    expect(hint()).toBe('Choose a weekly target first.');
    await tap(marks()[1]);
    expect(text('.onboarding-target__held')).toBe('From one workout the week is held, with 2 it is full.');
  });
});

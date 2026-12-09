// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { forgetPress, pressBeganIn } from './pressOrigin';

/** A scrim with a sheet in it, and something beside both. */
function stage() {
  document.body.innerHTML = '<div id="scrim"><span id="disc"></span><div id="sheet"><button id="inside"></button></div></div><canvas id="body"></canvas>';
  const get = (id: string) => document.getElementById(id)!;
  return { scrim: get('scrim'), disc: get('disc'), sheet: get('sheet'), inside: get('inside'), body: get('body') };
}
const press = (on: Element) => on.dispatchEvent(new Event('pointerdown', { bubbles: true }));

describe('where a press began (D236)', () => {
  afterEach(forgetPress);

  it('a click nobody pressed for has no beginning to disagree with', () => {
    const { scrim, sheet } = stage();
    expect(pressBeganIn(scrim, sheet)).toBe(true);
  });

  it('a press on the ground, or on something drawn on it, is the ground\'s', () => {
    const { scrim, disc, sheet } = stage();
    press(scrim);
    expect(pressBeganIn(scrim, sheet)).toBe(true);
    press(disc);
    expect(pressBeganIn(scrim, sheet)).toBe(true);
  });

  it('a press that began on the body is not — its click finds the scrim the tap has just opened', () => {
    const { scrim, sheet, body } = stage();
    press(body);
    expect(pressBeganIn(scrim, sheet)).toBe(false);
  });

  it('nor one that began in the sheet and ended beside it', () => {
    const { scrim, sheet, inside } = stage();
    press(inside);
    expect(pressBeganIn(scrim, sheet)).toBe(false);
  });

  it('a press is forgotten once its click has been delivered', async () => {
    const { scrim, sheet, body } = stage();
    press(body);
    body.dispatchEvent(new Event('click', { bubbles: true }));
    await new Promise((done) => setTimeout(done, 0));
    expect(pressBeganIn(scrim, sheet)).toBe(true);
  });

  it('and when the browser takes the gesture', () => {
    const { scrim, sheet, body } = stage();
    press(body);
    body.dispatchEvent(new Event('pointercancel', { bubbles: true }));
    expect(pressBeganIn(scrim, sheet)).toBe(true);
  });
});

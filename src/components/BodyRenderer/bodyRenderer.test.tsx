import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MUSCLE_GROUPS } from '../../core/model';
import { MUSCLE_STATE_IDS } from '../../core/gym/state';
import { de } from '../../i18n/de';
import { translate } from '../../i18n';
import { BodyRenderer, MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS, type MuscleView } from './index';

const render = (node: React.ReactNode) => renderToStaticMarkup(<>{node}</>);

const views = (overrides: Partial<Record<string, MuscleView['state']>> = {}): MuscleView[] =>
  MUSCLE_GROUPS.map((muscle) => ({ muscle, state: overrides[muscle] ?? 'untrained' }));

/**
 * The flat figure stands in for the 3D body where none can be drawn. It is
 * a picture: the rows beneath the stage say everything it shows, in words.
 */

describe('the flat figure', () => {
  it('draws one figure per side, and keeps both out of the accessibility tree', () => {
    const html = render(<BodyRenderer muscles={views()} />);
    const figures = html.match(/<svg[^>]*>/g) ?? [];
    expect(figures).toHaveLength(2);
    expect(figures.every((tag) => tag.includes('aria-hidden="true"'))).toBe(true);
    expect(html).not.toContain('<button');
  });

  it('draws a group in its state, on both figures where it is seen from both', () => {
    const html = render(<BodyRenderer muscles={views({ shoulders: 'rising', chest: 'falling' })} />);
    // Shoulders appear on the front and on the back, left and right.
    expect(html.split('body-renderer__muscle--rising').length - 1).toBe(4);
    expect(html.split('body-renderer__muscle--falling').length - 1).toBe(1);
    expect(html).toContain('body-renderer__muscle--untrained');
  });

  it('sets everything but the chosen group back', () => {
    const html = render(<BodyRenderer muscles={views({ chest: 'rising' })} selected="chest" />);
    expect(html.split('body-renderer__muscle--chosen').length - 1).toBe(1);
    expect(html.split('body-renderer__muscle--rest').length - 1).toBe(18);
    expect(render(<BodyRenderer muscles={views()} />)).not.toContain('body-renderer__muscle--rest');
  });
});

describe('the words of the states and the groups', () => {
  it('has a word for each of the five states of the rule, and no other', () => {
    expect(Object.keys(MUSCLE_STATE_KEYS).sort()).toEqual([...MUSCLE_STATE_IDS].sort());
    const words = MUSCLE_STATE_IDS.map((state) => translate('de', MUSCLE_STATE_KEYS[state]));
    expect(new Set(words).size).toBe(words.length);
  });

  it('says them as the contract does (§7)', () => {
    expect(de['muscle.state.rising']).toBe('steigt');
    expect(de['muscle.state.holding']).toBe('hält');
    expect(de['muscle.state.falling']).toBe('fällt');
    expect(de['muscle.state.new']).toBe('neu');
  });

  it('names every group', () => {
    for (const muscle of MUSCLE_GROUPS) expect(translate('de', MUSCLE_LABEL_KEYS[muscle])).not.toBe('');
  });
});

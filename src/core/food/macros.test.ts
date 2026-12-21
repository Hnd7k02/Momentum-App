import { describe, expect, it } from 'vitest';
import type { Product, Values } from '../model/v5';
import { macroShares } from './macros';
const food = (values: Values): Product => ({ id: 'x', name: 'x', values, base: 100, unit: 'g', source: 'own', version: '1' });
const of = (...list: Values[]) => macroShares(list.map((values) => ({ food: food(values), amount: 100 })));
describe('what the calories are made of', () => {
  it('splits the energy 4 / 4 / 9 and fills the whole where the macros explain it', () => {
    const { known, parts, rest } = of({ kcal: 168, protein: 10, carbs: 10, fat: 10 });
    expect(known).toBe(true);
    expect(parts.protein + parts.carbs + parts.fat).toBeCloseTo(1);
    expect(parts.fat).toBeCloseTo(90 / 170);
    expect(rest).toBeCloseTo(0);
  });
  it('leaves what alcohol brings unexplained', () => {
    const { parts, rest } = of({ kcal: 100, protein: 0, carbs: 5, fat: 0 });
    expect(parts.carbs).toBeCloseTo(0.2);
    expect(rest).toBeCloseTo(0.8);
  });
  it('never takes a missing macro for a zero', () => {
    const { known, rest } = of({ kcal: 100, protein: 10, carbs: 10 });
    expect(known).toBe(false);
    expect(rest).toBeCloseTo(0.2);
  });
  it('never fills more than the whole where a label contradicts itself', () => {
    const { parts, rest } = of({ kcal: 50, protein: 20, carbs: 20, fat: 0 });
    expect(parts.protein + parts.carbs).toBeCloseTo(1);
    expect(rest).toBeCloseTo(0);
  });
  it('says nothing of a day without energy', () => {
    expect(of()).toEqual({ known: false, parts: { protein: 0, carbs: 0, fat: 0 }, rest: 0 });
  });
});

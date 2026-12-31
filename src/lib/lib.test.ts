import { describe, expect, it } from 'vitest';
import { SUPPLEMENTS } from '../data';
import type { Supplement } from '../schema/supplement';
import { EMPTY_FILTERS, filterSupplements } from './filter';
import { analyzeStack, stackToText } from './stack';

const [creatine, magnesium] = ['creatine-monohydrate', 'magnesium'].map((id) => SUPPLEMENTS.find((s) => s.id === id)!);
const fake = (id: string, patch: Partial<Supplement>): Supplement => ({ ...magnesium, id, name: id, aliases: [], ...patch });

const pool = [
  creatine,
  magnesium,
  fake('citrulline', { categories: ['endurance'], primary_tags: ['Vasodilator'] }),
  fake('caffeine', { categories: ['cognitive', 'endurance'], primary_tags: ['Stimulant', 'Vasoconstrictor'] }),
];
const ids = (f: Partial<typeof EMPTY_FILTERS>) =>
  filterSupplements(pool, { ...EMPTY_FILTERS, ...f }).map((s) => s.id).sort();

describe('filters', () => {
  it('shows crossover products in every aisle they are tagged with', () => {
    expect(ids({ aisle: 'cognitive' })).toEqual(['caffeine', 'creatine-monohydrate']);
    expect(ids({ aisle: 'muscle' })).toEqual(['creatine-monohydrate']);
  });
  it('requires every goal but any mechanism', () => {
    expect(ids({ goals: ['endurance', 'cognitive'] })).toEqual(['caffeine', 'creatine-monohydrate']);
    expect(ids({ mechanisms: ['Vasoconstrictor', 'ATP/Power'] })).toEqual(['caffeine', 'creatine-monohydrate']);
  });
  it('combines facets', () => {
    expect(ids({ aisle: 'endurance', mechanisms: ['Vasodilator'] })).toEqual(['citrulline']);
    expect(ids({ tiers: ['Tier A (Strong Human RCTs)'] })).toEqual(['creatine-monohydrate']);
  });
  it('searches forms and aliases, needs every word, and ranks name hits first', () => {
    expect(ids({ query: 'ethyl ESTER' })).toEqual(['creatine-monohydrate']);
    expect(ids({ query: 'creatine zebra' })).toEqual([]);
    expect(filterSupplements(pool, { ...EMPTY_FILTERS, query: 'magnesium' })[0].id).toBe('magnesium');
  });
});

describe('stack analysis', () => {
  const titles = (...s: Supplement[]) => analyzeStack(s).alerts.map((a) => a.title);

  it('places items in their time slots', () => {
    const { schedule } = analyzeStack([creatine, magnesium]);
    expect(schedule['With Meals'].map((e) => e.supplement.id)).toEqual(['creatine-monohydrate']);
    expect(schedule.Evening.map((e) => e.supplement.id)).toEqual(['magnesium']);
  });
  it('raises nothing for a single item or an unrelated pair', () => {
    expect(titles(magnesium)).toEqual([]);
    expect(titles(creatine, magnesium)).toEqual([]);
  });
  it('flags doubled and opposed vascular effects', () => {
    expect(titles(magnesium, pool[2])).toEqual(['2 products tagged Vasodilator: Magnesium and citrulline']);
    expect(titles(pool[2], pool[3])).toEqual(['Opposing effects: citrulline and caffeine']);
  });
  it('raises interactions listed in the data', () => {
    expect(titles(creatine, pool[3])).toEqual(['Creatine Monohydrate with caffeine']);
  });
  it('puts the most serious alert first', () => {
    const a = fake('a', { primary_tags: ['Serotonergic', 'Cholinergic'] });
    const b = fake('b', { primary_tags: ['Serotonergic', 'Cholinergic'] });
    expect(analyzeStack([a, b]).alerts.map((x) => x.level)).toEqual(['avoid', 'note']);
  });
  it('lists shared mechanisms', () => {
    expect(analyzeStack([magnesium, pool[2]]).overlaps.map((o) => o.label)).toContain('Nitric oxide & blood flow');
  });
  it('exports as text', () => {
    expect(stackToText([magnesium])).toContain('Evening\n- Magnesium: 200 mg elemental.');
  });
});

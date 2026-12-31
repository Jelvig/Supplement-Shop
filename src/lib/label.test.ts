import { describe, expect, it } from 'vitest';
import { SUPPLEMENTS, supplementById } from '../data';
import { AVOID_IDS, DOSE_RANKS, EXTRA_TERMS, FORM_MATTERS, FORM_RULES, LIMITS, MINERALS, STUDIED_MG } from '../data/label_rules';
import shopping from '../data/shopping.json';
import { checkLabel } from './label';
import { amazonLink, noLinkReason } from './shopping';

const only = (text: string, servings?: number) => {
  const { items } = checkLabel(text, servings);
  expect(items).toHaveLength(1);
  return items[0];
};
const statuses = (text: string) => Object.fromEntries(checkLabel(text).items.map((i) => [i.supplement.id, i.status]));

describe('label rules agree with the data', () => {
  it('names only products that exist', () => {
    const ids = [EXTRA_TERMS, FORM_RULES, DOSE_RANKS, LIMITS, STUDIED_MG].flatMap(Object.keys).concat(AVOID_IDS, FORM_MATTERS, MINERALS);
    expect(ids.filter((id) => !supplementById.has(id))).toEqual([]);
  });
  it('points only at forms that exist', () => {
    const ranks = [
      ...Object.entries(FORM_RULES).flatMap(([id, rules]) => rules.map(([, rank]) => [id, rank] as const)),
      ...Object.entries(DOSE_RANKS).map(([id, { rank }]) => [id, rank] as const),
    ];
    expect(ranks.filter(([id, rank]) => !supplementById.get(id)!.best_forms.some((f) => f.rank === rank))).toEqual([]);
  });
  it('recognizes every product by its own name', () => {
    const missed = SUPPLEMENTS.filter((s) => s.id !== 'multivitamin')
      .filter((s) => !checkLabel(`${s.name.replace(/,/g, '')} 1 mg`).items.some((i) => i.supplement.id === s.id))
      .map((s) => s.id);
    expect(missed).toEqual([]);
  });
});

describe('store links', () => {
  it('gives every product a search or a reason for having none', () => {
    expect(SUPPLEMENTS.filter((s) => !amazonLink(s.id) === !noLinkReason(s.id)).map((s) => s.id)).toEqual([]);
    expect([...Object.keys(shopping.search), ...Object.keys(shopping.none)]).toHaveLength(SUPPLEMENTS.length);
  });
  it('never links to something the checker says to avoid', () => {
    expect(AVOID_IDS.filter(amazonLink)).toEqual([]);
  });
});

describe('label checker', () => {
  it('ranks the form', () => {
    expect(only('Magnesium (as magnesium oxide) 200 mg')).toMatchObject({ status: 'better', better: 'Magnesium citrate' });
    expect(only('Magnesium (as magnesium citrate) 200 mg').status).toBe('good');
  });
  it('compares the daily amount with the limit', () => {
    expect(only('Zinc (as zinc picolinate) 50 mg').status).toBe('avoid');
    expect(only('Zinc (as zinc picolinate) 15 mg').status).toBe('good');
    expect(only('Zinc (as zinc picolinate) 15 mg', 3).status).toBe('avoid');
  });
  it('reads IU, folate equivalents and elemental amounts', () => {
    expect(only('Vitamin D3 5,000 IU').mg).toBeCloseTo(0.125);
    expect(only('Folate 680 mcg DFE (400 mcg folic acid)').mg).toBeCloseTo(0.4);
    expect(only('Magnesium glycinate 2,000 mg (200 mg elemental)').mg).toBe(200);
  });
  it('spots doses below the studied range', () => {
    expect(only('Ashwagandha 50 mg').reasons.join()).toContain('Too little');
  });
  it('reads one long pasted line', () => {
    const text = 'Vitamin C (as Ascorbic Acid) 90 mg 100% Vitamin D3 (as Cholecalciferol) 25 mcg (1,000 IU) 125% Zinc (as Zinc Gluconate) 11 mg 100%';
    expect(statuses(text)).toEqual({ 'vitamin-c': 'good', 'vitamin-d3': 'good', zinc: 'good' });
  });
  it('reads a table whose amounts are on their own lines', () => {
    expect(only('Vitamin C (as ascorbic acid)\n90 mg\n100%').mg).toBe(90);
  });
  it('flags hidden blends, banned stimulants and fillers', () => {
    const r = checkLabel('Energy blend 500 mg: caffeine, DMAA\nOther ingredients: titanium dioxide, magnesium stearate');
    expect(r.blends).toEqual(['Energy blend 500 mg']);
    expect(r.flags.map((f) => f.level)).toEqual(['avoid', 'note']);
    expect(r.items.map((i) => [i.supplement.id, i.hidden])).toEqual([['caffeine', true]]);
  });
  it('forgives a small typo and lists what it does not know', () => {
    expect(only('ashwaganda 600 mg').supplement.id).toBe('ashwagandha');
    expect(checkLabel('L-Threonine 50 mg').items).toEqual([]);
    expect(checkLabel('Magnesium stearate 5 mg').items).toEqual([]);
    expect(checkLabel('Elderberry 100 mg').unknown).toEqual(['Elderberry 100 mg']);
  });
  it('warns about risky pairs and dangerous products', () => {
    const r = checkLabel("5-HTP 100 mg, St. John's Wort 300 mg, kratom 2 g");
    expect(r.alerts.some((a) => a.level === 'avoid')).toBe(true);
    expect(r.items[0]).toMatchObject({ supplement: { id: 'kratom' }, status: 'avoid' });
  });
});

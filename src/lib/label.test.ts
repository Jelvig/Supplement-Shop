import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUPPLEMENTS, supplementById } from '../data';
import { AVOID_IDS, DAILY_NEED, DOSE_RANKS, EXTRA_TERMS, FORM_RULES, LIMITS, METHYL, MINERALS, STUDIED_MG } from '../data/label_rules';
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
    const ids = [EXTRA_TERMS, FORM_RULES, DOSE_RANKS, LIMITS, STUDIED_MG, DAILY_NEED, METHYL].flatMap(Object.keys).concat(AVOID_IDS, MINERALS);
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
    expect(only('Ashwagandha 50 mg').dose!.verdict).toBe('low');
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

describe('facts panels and ingredients lists', () => {
  const byId = (text: string) => Object.fromEntries(checkLabel(text).items.map((i) => [i.supplement.id, i]));

  it('judges the dose when the panel names no form', () => {
    const r = byId('Supplement Facts\nVitamin D 25 mcg 125%\nVitamin B 6 2 mg\nMagnesium 100 mg 24%\nVitamin K 120 mcg');
    expect(Object.keys(r).sort()).toEqual(['magnesium', 'vitamin-b6', 'vitamin-d3', 'vitamin-k']);
    expect(r['vitamin-d3'].dose!.verdict).toBe('good');
    expect(r.magnesium).toMatchObject({ status: 'check', mg: 100, form: { verdict: 'unstated' }, dose: { verdict: 'good' } });
  });
  it('judges the form when the list gives no doses', () => {
    const r = byId('INGREDIENTS: Magnesium Oxide, Ascorbic Acid (Vitamin C), Corn Starch, Zinc Bisglycinate. Contains less than 2% of: Folic Acid');
    expect(r.magnesium).toMatchObject({ status: 'better', form: { verdict: 'weak' }, dose: { verdict: 'missing' } });
    expect(r.zinc.form!.verdict).toBe('best');
    expect(Object.keys(r)).toHaveLength(4);
  });
  it('joins a panel with the ingredients list below it, and skips directions', () => {
    const r = checkLabel(
      'Magnesium 100 mg\nZinc 15 mg\n\nIngredients: magnesium citrate, zinc oxide, rice flour\nDirections: take 1 daily with 100 mg vitamin C\nWarning: keep away from children',
    );
    expect(r.items.map((i) => [i.supplement.id, i.mg, i.form!.verdict])).toEqual([['zinc', 15, 'weak'], ['magnesium', 100, 'best']]);
    expect(r.unknown).toEqual([]);
  });
  it('finds a form that is named only under other ingredients, in either order', () => {
    expect(byId('Other ingredients: gelatin, magnesium oxide\nSupplement Facts\nMagnesium 200 mg').magnesium).toMatchObject({ mg: 200, form: { verdict: 'weak' } });
    expect(Object.keys(byId('Zinc 15 mg\nOther ingredients: magnesium oxide'))).toEqual(['zinc']);
  });
  it('reads a table that was copied column by column, and says so when it cannot', () => {
    const r = checkLabel('Vitamin C\nVitamin D3\nZinc\n90 mg\n25 mcg\n11 mg\n100%\n125%\n100%');
    expect(Object.fromEntries(r.items.map((i) => [i.supplement.id, i.mg]))).toEqual({ 'vitamin-c': 90, 'vitamin-d3': 0.025, zinc: 11 });
    const broken = checkLabel('Vitamin C\nVitamin D3\nZinc\n90 mg\n25 mcg');
    expect([broken.loose, broken.items.every((i) => i.mg === null)]).toEqual([true, true]);
  });
  it('keeps the first ingredient when everything is on one line', () => {
    const r = byId('Supplement Facts Serving Size 2 Capsules Amount Per Serving %DV Vitamin B6 (as P-5-P) 5 mg 294% Zinc 15 mg 136%');
    expect(Object.keys(r).sort()).toEqual(['vitamin-b6', 'zinc']);
  });
  it('tells methylated folate and B12 from the rest', () => {
    const state = (text: string) => only(text).methyl!.state;
    expect(state('Folic acid 400 mcg')).toBe('no');
    expect(state('Folate 680 mcg DFE (400 mcg folic acid)')).toBe('no');
    expect(state('Folate (as (6S)-5-methyltetrahydrofolic acid [Quatrefolic]) 680 mcg DFE')).toBe('yes');
    expect(state('Vitamin B12 (as cyanocobalamin) 6 mcg')).toBe('no');
    expect(state('Vitamin B12 (as methylcobalamin) 6 mcg')).toBe('yes');
    expect(state('Vitamin B12 (methylcobalamin and adenosylcobalamin) 6 mcg')).toBe('mixed');
    expect(state('Vitamin B12 6 mcg')).toBe('unstated');
  });
  it('does not let the preference change the evidence ranking', () => {
    expect(only('Vitamin B12 (as cyanocobalamin) 500 mcg')).toMatchObject({ status: 'good', form: { verdict: 'best' } });
  });
});

describe('text copied from a photo', () => {
  const photo = readFileSync('src/lib/fixtures/photo-label.txt', 'utf8');
  /** The real amounts, in mg. Lutein and zeaxanthin share one entry. */
  const truth: Record<string, number> = {
    'vitamin-b5': 10, choline: 25, iodine: 0.15, zinc: 25, 'vitamin-a': 1.125, selenium: 0.07, manganese: 2, 'vitamin-c': 180, chromium: 0.2,
    molybdenum: 0.075, 'vitamin-d3': 0.05, 'vitamin-e': 20, 'vitamin-b1': 3, boron: 1, inositol: 25, coq10: 50, 'vitamin-b2': 3, 'vitamin-b3': 20,
    'vitamin-b6': 4, 'alpha-lipoic-acid': 50, 'vitamin-b9': 0.4, 'lutein-zeaxanthin': 3.5, 'vitamin-b12': 0.5, lycopene: 0.5, 'vitamin-b7': 0.3,
  };
  const wrong = (text: string) =>
    checkLabel(text)
      .items.filter((i) => i.mg !== null && Math.abs(i.mg / truth[i.supplement.id] - 1) > 0.02)
      .map((i) => `${i.supplement.id} ${i.mg}`);

  it('puts all the shuffled amounts back on the right names', () => {
    const r = checkLabel(photo);
    expect(Object.fromEntries(r.items.map((i) => [i.supplement.id, Number(i.mg!.toFixed(4))]))).toEqual(truth);
    expect([r.unknown, r.loose]).toEqual([[], false]);
  });
  it('marks amounts that were matched, and reads forms through scanning errors', () => {
    const r = Object.fromEntries(checkLabel(photo).items.map((i) => [i.supplement.id, i]));
    expect([r['vitamin-d3'].matched, r.iodine.matched]).toEqual(['percent', 'order']);
    expect(r.chromium.dose!.text).toContain('check the bottle');
    expect([r.selenium.form!.verdict, r.manganese.form!.verdict, r['vitamin-b12'].methyl!.state]).toEqual(['best', 'unranked', 'yes']);
  });
  it('leaves a gap instead of a wrong dose when any name or amount is missing', () => {
    const lines = photo.split('\n');
    const bad = lines.flatMap((line, i) => {
      // Losing a % leaves only the order to go by. Those items tell the reader to check the bottle.
      if (/^[\d.,]+ ?%$/.test(line)) return [];
      return wrong(lines.filter((_, j) => j !== i).join('\n')).map((w) => `without "${line}": ${w}`);
    });
    expect(bad).toEqual([]);
  });
});

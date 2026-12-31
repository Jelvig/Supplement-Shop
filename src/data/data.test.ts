import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CATEGORY_IDS } from '../schema/constants';
import { supplementSchema } from '../schema/supplement';
import { DATA_FILES, MISFILED, SUPPLEMENTS } from './index';

describe.each(CATEGORY_IDS)('%s aisle', (category) => {
  it('matches the schema, and holds only entries whose home aisle is this one', () => {
    const result = z.array(supplementSchema).safeParse(DATA_FILES[category]);
    expect(result.success, result.error && z.prettifyError(result.error)).toBe(true);
    expect(result.data!.filter((s) => s.categories[0] !== category).map((s) => s.id)).toEqual([]);
  });
});

it('no entry in the shared cognition and mood file is lost', () => expect(MISFILED).toEqual([]));

it('ids are unique across all files', () => {
  const ids = SUPPLEMENTS.map((s) => s.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

it('every product named in an interaction exists', () => {
  const ids = new Set(SUPPLEMENTS.map((s) => s.id));
  const missing = SUPPLEMENTS.flatMap((s) =>
    s.safety_and_interactions.interactions
      .flatMap((i) => i.matches_ids)
      .filter((id) => !ids.has(id))
      .map((id) => `${s.id} → ${id}`),
  );
  expect(missing).toEqual([]);
});

describe('schema guards', () => {
  const base = SUPPLEMENTS.find((s) => s.id === 'magnesium')!;
  const rejects = (patch: object) => expect(supplementSchema.safeParse({ ...base, ...patch }).success).toBe(false);

  it('rejects unknown fields', () => rejects({ price: 10 }));
  it('rejects a vascular flag that contradicts the tags', () => rejects({ primary_tags: ['Electrolyte'] }));
  it('rejects a dangling reference', () => rejects({ references: base.references.slice(1) }));
  it('rejects a dangling reference in the dose and safety sections', () => {
    const { typical_dosage: dose, safety_and_interactions: safety } = base;
    const bad = ['no-such-study'];
    rejects({ typical_dosage: { ...dose, range_refs: bad } });
    rejects({ safety_and_interactions: { ...safety, upper_limit_refs: bad } });
    for (const key of ['side_effects', 'interactions', 'who_should_avoid'] as const) {
      rejects({ safety_and_interactions: { ...safety, [key]: [{ ...safety[key][0], refs: bad }] } });
    }
  });
  it('rejects a vitamin with no low-tier form', () => rejects({ best_forms: base.best_forms.slice(0, 2) }));
});

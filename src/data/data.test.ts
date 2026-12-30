import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CATEGORY_IDS } from '../schema/constants';
import { supplementSchema } from '../schema/supplement';
import { DATA_FILES, SUPPLEMENTS } from './index';

describe.each(CATEGORY_IDS)('%s.json', (category) => {
  it('matches the schema, and holds only entries whose home aisle is this file', () => {
    const result = z.array(supplementSchema).safeParse(DATA_FILES[category]);
    expect(result.success, result.error && z.prettifyError(result.error)).toBe(true);
    expect(result.data!.filter((s) => s.categories[0] !== category).map((s) => s.id)).toEqual([]);
  });
});

it('ids are unique across all files', () => {
  const ids = SUPPLEMENTS.map((s) => s.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

describe('schema guards', () => {
  const base = SUPPLEMENTS.find((s) => s.id === 'magnesium')!;
  const rejects = (patch: object) => expect(supplementSchema.safeParse({ ...base, ...patch }).success).toBe(false);

  it('rejects unknown fields', () => rejects({ price: 10 }));
  it('rejects a vascular flag that contradicts the tags', () => rejects({ primary_tags: ['Electrolyte'] }));
  it('rejects a dangling reference', () => rejects({ references: base.references.slice(1) }));
  it('rejects a vitamin with no low-tier form', () => rejects({ best_forms: base.best_forms.slice(0, 2) }));
});

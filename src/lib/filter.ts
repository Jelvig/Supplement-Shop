import { EVIDENCE_TIERS, type CategoryId, type EvidenceTier, type MechanismTag } from '../schema/constants';
import type { Supplement } from '../schema/supplement';

export interface Filters {
  query: string;
  /** The storefront being browsed; null means all aisles. */
  aisle: CategoryId | null;
  /** Match any selected tier. */
  tiers: EvidenceTier[];
  /** Match every selected goal, which finds crossover products. */
  goals: CategoryId[];
  /** Match any selected mechanism. */
  mechanisms: MechanismTag[];
}

export const EMPTY_FILTERS: Filters = { query: '', aisle: null, tiers: [], goals: [], mechanisms: [] };

export type SortKey = 'relevance' | 'evidence' | 'name';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Fields in descending weight. A term scores by the best field it appears in. */
function searchFields(s: Supplement): [weight: number, text: string][] {
  return [
    [10, s.name],
    [8, s.aliases.join(' | ')],
    [5, [...s.primary_tags, ...s.best_forms.map((f) => f.form)].join(' | ')],
    [3, [...s.proven_uses, ...s.anecdotal_uses].map((u) => u.use).join(' | ')],
    [1, [s.mechanism_of_action.plain_english, s.mechanism_of_action.physiology].join(' | ')],
  ];
}

/** 0 means no match. Every word of the query must appear somewhere in the entry. */
export function searchScore(s: Supplement, query: string): number {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return 1;
  const fields = searchFields(s).map(([w, t]) => [w, normalize(t)] as const);
  let total = 0;
  for (const term of terms) {
    const hit = fields.find(([, t]) => t.includes(term));
    if (!hit) return 0;
    total += hit[0];
  }
  return total;
}

const anyOf = <T>(selected: T[], has: (v: T) => boolean) => selected.length === 0 || selected.some(has);

export function matches(s: Supplement, f: Filters): boolean {
  return (
    (f.aisle === null || s.categories.includes(f.aisle)) &&
    anyOf(f.tiers, (t) => s.evidence_tier === t) &&
    f.goals.every((g) => s.categories.includes(g)) &&
    anyOf(f.mechanisms, (m) => s.primary_tags.includes(m)) &&
    searchScore(s, f.query) > 0
  );
}

export function filterSupplements(all: Supplement[], f: Filters, sort: SortKey = 'relevance'): Supplement[] {
  const byName = (a: Supplement, b: Supplement) => a.name.localeCompare(b.name);
  const byTier = (a: Supplement, b: Supplement) =>
    EVIDENCE_TIERS.indexOf(a.evidence_tier) - EVIDENCE_TIERS.indexOf(b.evidence_tier);
  const compare = {
    name: byName,
    evidence: (a: Supplement, b: Supplement) => byTier(a, b) || byName(a, b),
    relevance: (a: Supplement, b: Supplement) =>
      searchScore(b, f.query) - searchScore(a, f.query) || byTier(a, b) || byName(a, b),
  }[sort];
  return all.filter((s) => matches(s, f)).sort(compare);
}

export const toggle = <T>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

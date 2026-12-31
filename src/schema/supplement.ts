import { z } from 'zod';
import {
  CATEGORY_IDS,
  EVIDENCE_STRENGTHS,
  EVIDENCE_TIERS,
  FOOD_TIMING,
  FORM_RATINGS,
  INTERACTION_LEVELS,
  PATHWAYS,
  PRIMARY_TAGS,
  TIME_SLOTS,
  VASCULAR_EFFECTS,
} from './constants';

/**
 * The strict contract for every compound. Unknown keys, unlisted tags and dangling
 * reference ids all fail `npm run validate:data`, which also runs before each build.
 * UI code must import only *types* from this file, to keep Zod out of the bundle.
 */

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case');
/** A safety statement. Empty `refs` means nothing listed backs it, and the page says so. */
const cited = z.strictObject({ text, refs: z.array(slug) });

export const supplementSchema = z
  .strictObject({
    id: slug,
    name: text,
    aliases: z.array(text),
    /** The first category is the home aisle: it sets the card color and the data file the entry lives in. */
    categories: z.array(z.enum(CATEGORY_IDS)).min(1),
    primary_tags: z.array(z.enum(PRIMARY_TAGS)).min(1),
    evidence_tier: z.enum(EVIDENCE_TIERS),
    /** "sample" entries are Phase 1 seeds that still need the full research pass. */
    research_status: z.enum(['sample', 'reviewed']),

    proven_uses: z.array(
      z.strictObject({
        use: text,
        finding: text,
        strength: z.enum(EVIDENCE_STRENGTHS),
        refs: z.array(slug).min(1),
      }),
    ),
    anecdotal_uses: z.array(z.strictObject({ use: text, reality: text, refs: z.array(slug) })),

    mechanism_of_action: z.strictObject({
      plain_english: text,
      physiology: text,
      vascular_effect: z.strictObject({ type: z.enum(VASCULAR_EFFECTS), note: text }),
      pathways: z.array(z.strictObject({ pathway: z.enum(PATHWAYS), effect: text })).min(1),
    }),

    best_forms: z
      .array(
        z.strictObject({
          rank: z.int().positive(),
          form: text,
          rating: z.enum(FORM_RATINGS),
          bioavailability: text,
          why: text,
          refs: z.array(slug),
        }),
      )
      .min(1),

    typical_dosage: z.strictObject({
      range: text,
      range_refs: z.array(slug),
      food: z.enum(FOOD_TIMING),
      timing_notes: text,
      timing_refs: z.array(slug),
      /** Default placement in the stack builder's daily schedule. */
      schedule: z.array(z.strictObject({ slot: z.enum(TIME_SLOTS), dose: text, note: text })).min(1),
    }),

    safety_and_interactions: z.strictObject({
      side_effects: z.array(cited).min(1),
      upper_limit: text,
      upper_limit_refs: z.array(slug),
      /**
       * `matches_ids` / `matches_tags` let the stack builder raise this interaction when a
       * matching product is in the same stack. Leave both empty for drug interactions.
       */
      interactions: z.array(
        z.strictObject({
          with: text,
          level: z.enum(INTERACTION_LEVELS),
          effect: text,
          refs: z.array(slug),
          matches_ids: z.array(slug),
          matches_tags: z.array(z.enum(PRIMARY_TAGS)),
        }),
      ),
      who_should_avoid: z.array(cited),
      cycling: text,
    }),

    quality_checklist: z.array(text).min(1),
    references: z.array(z.strictObject({ id: slug, citation: text, url: z.url({ protocol: /^https$/ }) })).min(1),
  })
  .superRefine((s, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

    for (const key of ['categories', 'primary_tags'] as const) {
      if (new Set<string>(s[key]).size !== s[key].length) issue([key], 'contains duplicates');
    }

    // The vascular flag and the filterable tags must never disagree.
    const dilates = s.primary_tags.includes('Vasodilator');
    const constricts = s.primary_tags.includes('Vasoconstrictor');
    const agrees = {
      vasodilator: dilates && !constricts,
      vasoconstrictor: constricts && !dilates,
      mixed: dilates || constricts,
      neutral: !dilates && !constricts,
    }[s.mechanism_of_action.vascular_effect.type];
    if (!agrees) issue(['mechanism_of_action', 'vascular_effect', 'type'], 'disagrees with primary_tags');

    s.best_forms.forEach((f, i) => {
      if (f.rank !== i + 1) issue(['best_forms', i, 'rank'], 'ranks must run 1, 2, 3… in order');
      if (i > 0 && FORM_RATINGS.indexOf(f.rating) < FORM_RATINGS.indexOf(s.best_forms[i - 1].rating)) {
        issue(['best_forms', i, 'rating'], 'is rated above a better-ranked form');
      }
    });

    // The vitamin & mineral aisle exists to compare forms, so both ends are required.
    if (s.categories.includes('vitamins')) {
      for (const rating of ['Top-Tier', 'Avoid / Low-Bioavailability'] as const) {
        if (!s.best_forms.some((f) => f.rating === rating)) issue(['best_forms'], `vitamins need a "${rating}" form`);
      }
    }

    const refIds = s.references.map((r) => r.id);
    if (new Set(refIds).size !== refIds.length) issue(['references'], 'contains duplicate ids');
    const checkRefs = (path: (string | number)[], refs: string[]) =>
      refs.forEach((r) => {
        if (!refIds.includes(r)) issue(path, `unknown reference "${r}"`);
      });
    for (const key of ['proven_uses', 'anecdotal_uses', 'best_forms'] as const) {
      s[key].forEach((u, i) => checkRefs([key, i, 'refs'], u.refs));
    }
    const { typical_dosage: dose, safety_and_interactions: safety } = s;
    checkRefs(['typical_dosage', 'range_refs'], dose.range_refs);
    checkRefs(['typical_dosage', 'timing_refs'], dose.timing_refs);
    checkRefs(['safety_and_interactions', 'upper_limit_refs'], safety.upper_limit_refs);
    for (const key of ['side_effects', 'interactions', 'who_should_avoid'] as const) {
      safety[key].forEach((x, i) => checkRefs(['safety_and_interactions', key, i, 'refs'], x.refs));
    }
  });

export type Supplement = z.infer<typeof supplementSchema>;

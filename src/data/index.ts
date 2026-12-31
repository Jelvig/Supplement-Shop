import type { CategoryId } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import cognitionMood from './cognition_mood.json';
import endurance from './endurance.json';
import health from './longevity_health.json';
import muscle from './muscle.json';
import vitamins from './vitamins_minerals.json';

/** The focus aisle and the mood aisle share cognition_mood.json, split here by first category. */
const fromCognitionMood = (home: CategoryId) => cognitionMood.filter((s) => s.categories[0] === home);

/** Entries in the shared file that belong to neither of its aisles, and so would vanish. A test keeps this empty. */
export const MISFILED = cognitionMood.filter((s) => !['cognitive', 'mood'].includes(s.categories[0])).map((s) => s.id);

/**
 * The home entries of each aisle. A compound lives in one file only, under its first category;
 * its other categories make it appear in those aisles too. The cast is safe because
 * data.test.ts validates every entry against the schema.
 */
export const DATA_FILES: Record<CategoryId, unknown[]> = {
  muscle,
  endurance,
  health,
  vitamins,
  cognitive: fromCognitionMood('cognitive'),
  mood: fromCognitionMood('mood'),
};

export const SUPPLEMENTS = Object.values(DATA_FILES).flat() as Supplement[];

export const supplementById = new Map(SUPPLEMENTS.map((s) => [s.id, s]));

import type { CategoryId } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import cognitive from './cognitive.json';
import endurance from './endurance.json';
import health from './longevity_health.json';
import mood from './mood.json';
import muscle from './muscle.json';
import vitamins from './vitamins_minerals.json';

/**
 * One file per aisle. A compound lives only in the file of its first category; its other
 * categories make it appear in those aisles too. The cast is safe because data.test.ts
 * validates every file against the schema.
 */
export const DATA_FILES: Record<CategoryId, unknown[]> = { muscle, endurance, health, vitamins, cognitive, mood };

export const SUPPLEMENTS = Object.values(DATA_FILES).flat() as Supplement[];

export const supplementById = new Map(SUPPLEMENTS.map((s) => [s.id, s]));

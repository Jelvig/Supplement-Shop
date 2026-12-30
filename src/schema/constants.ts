/**
 * Controlled vocabularies shared by the Zod schema, the data files and the UI.
 * This file has no runtime dependencies, so the browser bundle never ships Zod.
 * To add a tag or pathway, add it here first; data validation rejects anything unlisted.
 */

export const CATEGORY_IDS = ['muscle', 'endurance', 'health', 'vitamins', 'cognitive', 'mood'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const EVIDENCE_TIERS = [
  'Tier A (Strong Human RCTs)',
  'Tier B (Moderate/Mixed)',
  'Tier C (Preliminary/Anecdotal)',
] as const;
export type EvidenceTier = (typeof EVIDENCE_TIERS)[number];

/** Tags describing how a compound acts. These drive the Mechanism filter and the stack rules. */
export const MECHANISM_TAGS = [
  'Vasodilator',
  'Vasoconstrictor',
  'Stimulant',
  'ATP/Power',
  'Sedative',
  'Adaptogen',
  'Antioxidant',
  'Anti-inflammatory',
  'Cholinergic',
  'Serotonergic',
  'GABAergic',
  'Dopaminergic',
  'Blood Thinning',
  'Glucose Lowering',
  'Electrolyte',
  'pH Buffer',
  'Cell Volumizer',
  'Enzyme Cofactor',
] as const;

/** Tags describing what it is for, or what kind of ingredient it is. */
export const DESCRIPTOR_TAGS = [
  'Muscle Building',
  'Endurance',
  'Cognitive',
  'Sleep',
  'Mood',
  'Longevity',
  'Heart Health',
  'Joint & Skin',
  'Bone Health',
  'Gut Health',
  'Immune Support',
  'Protein Source',
  'Fatty Acid',
  'Methylated Form',
] as const;

export const PRIMARY_TAGS = [...MECHANISM_TAGS, ...DESCRIPTOR_TAGS] as const;
export type MechanismTag = (typeof MECHANISM_TAGS)[number];
export type PrimaryTag = (typeof PRIMARY_TAGS)[number];

/** Physiological pathways, used to find overlap between items in a stack. */
export const PATHWAYS = [
  'Nitric oxide & blood flow',
  'Neurotransmitter modulation',
  'ATP & phosphocreatine buffering',
  'mTOR signaling',
  'Cell membrane integrity',
  'HPA axis modulation',
  'Antioxidant defense',
  'Inflammation signaling',
  'Ion channels & electrolytes',
  'Enzyme cofactor',
  'Methylation',
  'Cell hydration',
  'Acid buffering',
  'Mitochondrial function',
  'Glucose & AMPK signaling',
  'Hormonal signaling',
  'Gene transcription',
  'Structural protein synthesis',
  'Gut microbiome',
] as const;
export type Pathway = (typeof PATHWAYS)[number];

export const VASCULAR_EFFECTS = ['vasodilator', 'vasoconstrictor', 'mixed', 'neutral'] as const;
export type VascularEffect = (typeof VASCULAR_EFFECTS)[number];

export const FORM_RATINGS = ['Top-Tier', 'Good', 'Situational', 'Avoid / Low-Bioavailability'] as const;
export type FormRating = (typeof FORM_RATINGS)[number];

export const TIME_SLOTS = ['Morning', 'Pre-Workout', 'With Meals', 'Evening'] as const;
export type TimeSlot = (typeof TIME_SLOTS)[number];

export const FOOD_TIMING = ['With food', 'With fat', 'Fasted', 'With or without food'] as const;
export const EVIDENCE_STRENGTHS = ['Strong', 'Moderate', 'Limited'] as const;
export const INTERACTION_LEVELS = ['avoid', 'caution', 'note'] as const;
export type InteractionLevel = (typeof INTERACTION_LEVELS)[number];

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  blurb: string;
  /** Aisle fill color, and the text color that is readable on it. */
  color: string;
  on: string;
}

export const CATEGORIES: Category[] = [
  {
    id: 'muscle',
    name: 'Muscle Building & Strength',
    short: 'Muscle & strength',
    blurb: 'Hypertrophy, power output and recovery from resistance training.',
    color: '#cf3a1d',
    on: '#ffffff',
  },
  {
    id: 'endurance',
    name: 'Endurance, Work Capacity & Pumps',
    short: 'Endurance & pumps',
    blurb: 'Blood flow, acid buffering, hydration and repeated efforts.',
    color: '#1b55c4',
    on: '#ffffff',
  },
  {
    id: 'health',
    name: 'Overall Health, Longevity & Structural Support',
    short: 'Health & longevity',
    blurb: 'Heart, metabolic, joint, skin and healthy-aging support.',
    color: '#14704a',
    on: '#ffffff',
  },
  {
    id: 'vitamins',
    name: 'Vitamins & Minerals',
    short: 'Vitamins & minerals',
    blurb: 'Vitamins and minerals, with their forms ranked from best to worst on absorption, evidence and safety.',
    color: '#f7b500',
    on: '#141414',
  },
  {
    id: 'cognitive',
    name: 'Cognitive Enhancement',
    short: 'Focus & cognition',
    blurb: 'Memory, attention and mental energy.',
    color: '#5f3dba',
    on: '#ffffff',
  },
  {
    id: 'mood',
    name: 'Mood, Stress, Sleep & Adaptogens',
    short: 'Mood, stress & sleep',
    blurb: 'Stress resilience, relaxation and sleep quality.',
    color: '#b32c74',
    on: '#ffffff',
  },
];

export const categoryById = (id: CategoryId): Category => CATEGORIES.find((c) => c.id === id)!;

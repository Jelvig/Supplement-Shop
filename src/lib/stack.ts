import {
  INTERACTION_LEVELS,
  MECHANISM_TAGS,
  PATHWAYS,
  TIME_SLOTS,
  type InteractionLevel,
  type MechanismTag,
  type TimeSlot,
} from '../schema/constants';
import type { Supplement } from '../schema/supplement';

export interface ScheduleEntry {
  supplement: Supplement;
  dose: string;
  note: string;
}
export interface Overlap {
  label: string;
  names: string[];
}
export interface StackAlert {
  level: InteractionLevel;
  title: string;
  detail: string;
}
export interface StackAnalysis {
  schedule: Record<TimeSlot, ScheduleEntry[]>;
  /** Mechanism tags and pathways shared by two or more items. */
  overlaps: Overlap[];
  alerts: StackAlert[];
}

/** Raised when two or more items carry the same tag. */
const DOUBLED: Partial<Record<MechanismTag, Omit<StackAlert, 'title'>>> = {
  Serotonergic: {
    level: 'avoid',
    detail: 'Combining products that raise serotonin can cause serotonin syndrome. The risk is higher with antidepressants.',
  },
  Stimulant: {
    level: 'caution',
    detail: 'Stimulants add up. Count total caffeine, and expect a higher heart rate, jitters and worse sleep.',
  },
  Vasodilator: {
    level: 'caution',
    detail: 'Blood-pressure-lowering effects can add up. Watch for dizziness, especially if you take blood pressure or erectile dysfunction medicine.',
  },
  Vasoconstrictor: { level: 'caution', detail: 'Both narrow blood vessels, which can raise blood pressure.' },
  Sedative: { level: 'caution', detail: 'Drowsiness can add up. Do not drive after taking them, and avoid alcohol.' },
  'Blood Thinning': {
    level: 'caution',
    detail: 'Bleeding risk can add up. Check with a clinician before surgery or if you take a blood thinner.',
  },
  'Glucose Lowering': {
    level: 'caution',
    detail: 'Blood sugar effects can add up, which matters most if you take diabetes medicine.',
  },
  Cholinergic: { level: 'note', detail: 'Too much choline activity can cause headache, nausea or low mood.' },
};

/** Raised when one item carries the first tag and a different item carries the second. */
const OPPOSED: { tags: [MechanismTag, MechanismTag]; detail: string }[] = [
  {
    tags: ['Vasodilator', 'Vasoconstrictor'],
    detail: 'One widens blood vessels and the other narrows them, so the pump effect may be reduced.',
  },
  { tags: ['Stimulant', 'Sedative'], detail: 'These work against each other. Keep them at opposite ends of the day.' },
];

const list = new Intl.ListFormat('en', { type: 'conjunction' });
const names = (items: Supplement[]) => items.map((s) => s.name);

function findAlerts(stack: Supplement[]): StackAlert[] {
  const alerts: StackAlert[] = [];
  const tagged = (tag: MechanismTag) => stack.filter((s) => s.primary_tags.includes(tag));

  for (const tag of MECHANISM_TAGS) {
    const rule = DOUBLED[tag];
    const items = tagged(tag);
    if (rule && items.length > 1) {
      alerts.push({ ...rule, title: `${items.length} products tagged ${tag}: ${list.format(names(items))}` });
    }
  }

  for (const { tags, detail } of OPPOSED) {
    const [a, b] = tags.map(tagged);
    if (a.some((x) => b.some((y) => x.id !== y.id))) {
      const items = stack.filter((s) => a.includes(s) || b.includes(s));
      alerts.push({ level: 'note', title: `Opposing effects: ${list.format(names(items))}`, detail });
    }
  }

  // Interactions written into the entries themselves. A pair listed from both sides with the
  // same text is reported once.
  const seen = new Set<string>();
  for (const s of stack) {
    for (const i of s.safety_and_interactions.interactions) {
      for (const other of stack) {
        if (other.id === s.id) continue;
        const hit = i.matches_ids.includes(other.id) || i.matches_tags.some((t) => other.primary_tags.includes(t));
        const key = [s.id, other.id].sort().join('+') + i.effect;
        if (!hit || seen.has(key)) continue;
        seen.add(key);
        alerts.push({ level: i.level, title: `${s.name} with ${other.name}`, detail: i.effect });
      }
    }
  }

  return alerts.sort((a, b) => INTERACTION_LEVELS.indexOf(a.level) - INTERACTION_LEVELS.indexOf(b.level));
}

export function analyzeStack(stack: Supplement[]): StackAnalysis {
  const schedule = Object.fromEntries(
    TIME_SLOTS.map((slot) => [
      slot,
      stack.flatMap((supplement) =>
        supplement.typical_dosage.schedule
          .filter((e) => e.slot === slot)
          .map(({ dose, note }) => ({ supplement, dose, note })),
      ),
    ]),
  ) as Record<TimeSlot, ScheduleEntry[]>;

  const shared = (label: string, has: (s: Supplement) => boolean): Overlap[] => {
    const items = stack.filter(has);
    return items.length > 1 ? [{ label, names: names(items) }] : [];
  };
  const overlaps = [
    ...PATHWAYS.flatMap((p) => shared(p, (s) => s.mechanism_of_action.pathways.some((x) => x.pathway === p))),
    ...MECHANISM_TAGS.flatMap((t) => shared(t, (s) => s.primary_tags.includes(t))),
  ].filter((o, i, all) => all.findIndex((x) => x.label.toLowerCase() === o.label.toLowerCase()) === i);

  return { schedule, overlaps, alerts: findAlerts(stack) };
}

export function stackToText(stack: Supplement[]): string {
  const { schedule, alerts } = analyzeStack(stack);
  const lines = ['My supplement stack', ''];
  for (const slot of TIME_SLOTS) {
    if (schedule[slot].length === 0) continue;
    lines.push(slot, ...schedule[slot].map((e) => `- ${e.supplement.name}: ${e.dose}. ${e.note}`), '');
  }
  if (alerts.length > 0) lines.push('Check before taking', ...alerts.map((a) => `- ${a.title}: ${a.detail}`), '');
  lines.push('Educational information, not medical advice.');
  return lines.join('\n');
}

import { useState } from 'react';
import { SUPPLEMENTS } from '../data';
import { matches, toggle, type Filters } from '../lib/filter';
import { CATEGORIES, EVIDENCE_TIERS, MECHANISM_TAGS } from '../schema/constants';

function PillGroup<T extends string>({
  legend,
  options,
  selected,
  onToggle,
  count,
}: {
  legend: string;
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
  count: (value: T) => number;
}) {
  return (
    <fieldset className="border-t-4 border-ink pt-3">
      <legend className="float-left mb-2 w-full text-base font-bold">{legend}</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {options.map(({ value, label }) => {
          const on = selected.includes(value);
          const n = count(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(value)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-left text-sm font-semibold lg:min-h-9 lg:px-3 ${
                on ? 'border-ink bg-ink text-paper' : `hover:border-ink ${n ? 'border-line' : 'border-dashed border-line text-soft'}`
              }`}
            >
              {label}
              <span className="font-normal tabular-nums">{n}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function FilterPanel({ filters, onChange }: { filters: Filters; onChange: (patch: Partial<Filters>) => void }) {
  const [expanded, setExpanded] = useState(false);
  const active = filters.tiers.length + filters.goals.length + filters.mechanisms.length;

  // Each count answers "how many products would this pill show", given the other groups.
  const countWith = (patch: Partial<Filters>) => SUPPLEMENTS.filter((s) => matches(s, { ...filters, ...patch })).length;

  return (
    <aside aria-label="Filters">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="filter-groups"
        onClick={() => setExpanded(!expanded)}
        className="flex min-h-11 w-full items-center justify-between border-2 border-ink px-4 font-bold lg:hidden"
      >
        Filters{active > 0 && ` (${active} on)`}
        <span aria-hidden>{expanded ? '−' : '+'}</span>
      </button>
      <div id="filter-groups" className={`${expanded ? 'grid' : 'hidden'} gap-6 pt-5 lg:grid lg:pt-0`}>
        <PillGroup
          legend="Evidence"
          options={EVIDENCE_TIERS.map((t) => ({ value: t, label: t.replace(/\s*\((.*)\)/, ': $1') }))}
          selected={filters.tiers}
          onToggle={(t) => onChange({ tiers: toggle(filters.tiers, t) })}
          count={(t) => countWith({ tiers: [t] })}
        />
        <PillGroup
          legend="Mechanism"
          options={MECHANISM_TAGS.map((t) => ({ value: t, label: t }))}
          selected={filters.mechanisms}
          onToggle={(m) => onChange({ mechanisms: toggle(filters.mechanisms, m) })}
          count={(m) => countWith({ mechanisms: [m] })}
        />
        <PillGroup
          legend={filters.aisle ? 'Also helps with' : 'Helps with all of'}
          options={CATEGORIES.filter((c) => c.id !== filters.aisle).map((c) => ({ value: c.id, label: c.short }))}
          selected={filters.goals}
          onToggle={(g) => onChange({ goals: toggle(filters.goals, g) })}
          count={(g) => countWith({ goals: [...filters.goals, g] })}
        />
      </div>
    </aside>
  );
}

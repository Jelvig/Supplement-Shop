import { SUPPLEMENTS } from '../data';
import { CATEGORIES, type CategoryId } from '../schema/constants';
import { Jar } from './Jar';

/** The storefront: six colored bays that double as the tabs. */
export function Aisles({ current, onChange }: { current: CategoryId | null; onChange: (a: CategoryId | null) => void }) {
  return (
    <nav aria-label="Aisles" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
      {CATEGORIES.map((c) => {
        const count = SUPPLEMENTS.filter((s) => s.categories.includes(c.id)).length;
        const active = current === c.id;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : c.id)}
            className={`group relative flex min-w-0 items-end gap-1 overflow-hidden px-4 pt-3 pb-4 text-left outline-offset-[-6px] focus-visible:outline-current lg:h-64 lg:flex-col lg:items-start lg:justify-between lg:pt-5 ${
              current && !active ? 'brightness-70 hover:brightness-100' : ''
            }`}
            style={{ background: c.color, color: c.on }}
          >
            <Jar aisle={c.id} className="w-14 shrink-0 lg:w-28 lg:self-center" />
            <span className="min-w-0 pb-1">
              <span className="label-type block text-lg lg:text-xl">{c.short}</span>
              <span className="text-sm font-medium">
                {count} {count === 1 ? 'product' : 'products'}
              </span>
            </span>
            {active && <span className="absolute inset-x-0 bottom-0 h-2 bg-current" />}
          </button>
        );
      })}
    </nav>
  );
}

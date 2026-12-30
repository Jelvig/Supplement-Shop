import { categoryById } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import { Jar } from './Jar';
import { Button, NO_PROVEN_USE, Tag, TierBadge } from './ui';

export interface ProductActions {
  inStack: (id: string) => boolean;
  toggleStack: (id: string) => void;
  inCompare: (id: string) => boolean;
  toggleCompare: (id: string) => void;
  compareFull: boolean;
  open: (id: string) => void;
}

export function ProductCard({ item, actions }: { item: Supplement; actions: ProductActions }) {
  const home = item.categories[0];
  const stacked = actions.inStack(item.id);
  const comparing = actions.inCompare(item.id);
  return (
    <article className="group relative flex flex-col border-2 border-ink">
      <div className="grid h-52 place-items-center" style={{ background: categoryById(home).color }}>
        <Jar aisle={home} name={item.name} className="h-44" />
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t-2 border-ink p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="label-type text-2xl">
            {/* The stretched pseudo-element makes the whole card open the facts panel. */}
            <button type="button" onClick={() => actions.open(item.id)} className="text-left after:absolute after:inset-0">
              {item.name}
            </button>
          </h3>
          <TierBadge tier={item.evidence_tier} />
        </div>
        <ul className="divide-y divide-line border-y border-line">
          {item.proven_uses.length === 0 && <li className="py-1.5 leading-snug">{NO_PROVEN_USE}</li>}
          {item.proven_uses.slice(0, 3).map((u) => (
            <li key={u.use} className="flex justify-between gap-3 py-1.5 leading-snug">
              {u.use}
              <span className="shrink-0 text-sm font-bold">{u.strength}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-1.5">
          {item.primary_tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </div>
        <div className="relative z-10 mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button primary={!stacked} aria-pressed={stacked} onClick={() => actions.toggleStack(item.id)} className="px-2!">
            {stacked ? 'In stack ✓' : 'Add to stack'}
          </Button>
          <Button
            aria-pressed={comparing}
            disabled={!comparing && actions.compareFull}
            title={!comparing && actions.compareFull ? 'You can compare up to 3. Remove one first.' : undefined}
            onClick={() => actions.toggleCompare(item.id)}
            className="px-2!"
          >
            {comparing ? 'Comparing ✓' : 'Compare'}
          </Button>
        </div>
      </div>
    </article>
  );
}

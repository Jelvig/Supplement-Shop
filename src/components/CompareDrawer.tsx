import type { ReactNode } from 'react';
import { categoryById } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import { LEVEL_LABEL, VASCULAR_LABEL } from './DetailPanel';
import { RatingChip } from './FormTiers';
import { Dialog, NO_PROVEN_USE, TierBadge } from './ui';

export const MAX_COMPARE = 3;

const lines = (items: ReactNode[]) => (
  <ul className="space-y-1.5">
    {items.map((x, i) => (
      <li key={i}>{x}</li>
    ))}
  </ul>
);

const ROWS: [string, (s: Supplement) => ReactNode][] = [
  ['Evidence', (s) => <TierBadge tier={s.evidence_tier} long />],
  ['Supported uses', (s) => s.proven_uses.length ? lines(s.proven_uses.map((u) => <>{u.use} <b>({u.strength.toLowerCase()})</b></>)) : NO_PROVEN_USE],
  ['How it works', (s) => s.mechanism_of_action.plain_english],
  ['Blood vessels', (s) => VASCULAR_LABEL[s.mechanism_of_action.vascular_effect.type]],
  ['Pathways', (s) => lines(s.mechanism_of_action.pathways.map((p) => p.pathway))],
  ['Forms, ranked', (s) => lines(s.best_forms.map((f) => <><RatingChip rating={f.rating} /> {f.form}</>))],
  ['Dose', (s) => s.typical_dosage.range],
  ['When', (s) => `${s.typical_dosage.schedule.map((e) => e.slot).join(', ')}. ${s.typical_dosage.food}.`],
  ['Upper limit', (s) => s.safety_and_interactions.upper_limit],
  ['Interactions', (s) => lines(s.safety_and_interactions.interactions.map((i) => <><b>{LEVEL_LABEL[i.level]}:</b> {i.with}</>))],
];

export function CompareDrawer({
  items,
  onRemove,
  open,
  onClose,
}: {
  items: Supplement[];
  onRemove: (id: string) => void;
  open: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title="Compare" placement="bottom" onClose={onClose}>
      {items.length === 0 ? (
        <p className="p-8 text-lg">Nothing to compare yet. Choose Compare on up to {MAX_COMPARE} products.</p>
      ) : (
        <div className="overflow-x-auto p-5 sm:p-8">
          {items.length === 1 && <p className="mb-4">Add one or two more products to see them side by side.</p>}
          <table className="w-full table-fixed border-collapse text-left" style={{ minWidth: 112 + items.length * 220 }}>
            <thead>
              <tr className="align-bottom">
                <td className="w-28" />
                {items.map((s) => {
                  const home = categoryById(s.categories[0]);
                  return (
                    <th key={s.id} scope="col" className="p-3" style={{ background: home.color, color: home.on }}>
                      <button type="button" onClick={() => open(s.id)} className="label-type min-h-11 text-left text-2xl focus-visible:outline-current">
                        {s.name}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${s.name} from comparison`}
                        onClick={() => onRemove(s.id)}
                        className="block min-h-11 text-base font-medium underline focus-visible:outline-current"
                      >
                        Remove
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, render]) => (
                <tr key={label} className="border-b border-line align-top">
                  <th scope="row" className="py-3 pr-3 font-bold">
                    {label}
                  </th>
                  {items.map((s) => (
                    <td key={s.id} className="p-3 leading-snug">
                      {render(s)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Dialog>
  );
}

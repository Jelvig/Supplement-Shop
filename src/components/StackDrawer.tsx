import { useState } from 'react';
import { analyzeStack, stackToText } from '../lib/stack';
import { categoryById, TIME_SLOTS } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import { LEVEL_LABEL } from './DetailPanel';
import { Button, Dialog } from './ui';

export const LEVEL_STYLE = {
  avoid: 'bg-[#b3261e] text-white',
  caution: 'bg-[#ffe08a] text-[#332600]',
  note: 'bg-raised text-ink',
};

export function StackDrawer({
  items,
  onRemove,
  onClear,
  open,
  onClose,
}: {
  items: Supplement[];
  onRemove: (id: string) => void;
  onClear: () => void;
  open: (id: string) => void;
  onClose: () => void;
}) {
  const [copyState, setCopyState] = useState('Copy stack');
  const { schedule, overlaps, alerts } = analyzeStack(items);

  const copy = () =>
    navigator.clipboard.writeText(stackToText(items)).then(
      () => setCopyState('Copied'),
      () => setCopyState('Copy failed'),
    );

  return (
    <Dialog title={`Your stack (${items.length})`} placement="right" onClose={onClose}>
      {items.length === 0 ? (
        <p className="p-8 text-lg">Your stack is empty. Add products to see a daily schedule, shared mechanisms and interaction checks.</p>
      ) : (
        <div className="grid gap-8 p-5 sm:p-8">
          <section>
            <h3 className="label-type mb-3 text-2xl">Daily schedule</h3>
            {TIME_SLOTS.map((slot) => (
              <div key={slot} className="border-t-4 border-ink py-3">
                <h4 className="font-bold">{slot}</h4>
                {schedule[slot].length === 0 && <p className="text-soft">Nothing scheduled</p>}
                <ul>
                  {schedule[slot].map((e, i) => {
                    const home = categoryById(e.supplement.categories[0]);
                    return (
                      <li key={i} className="mt-2 flex gap-3">
                        <span className="w-3 shrink-0" style={{ background: home.color }} />
                        <div className="min-w-0 flex-1">
                          <button type="button" onClick={() => open(e.supplement.id)} className="text-left text-lg font-bold underline">
                            {e.supplement.name}
                          </button>
                          <p>
                            <b>{e.dose}.</b> {e.note}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${e.supplement.name} from stack`}
                          onClick={() => onRemove(e.supplement.id)}
                          className="min-h-11 self-start underline"
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>

          <section>
            <h3 className="label-type mb-3 text-2xl">Checks</h3>
            {alerts.length === 0 ? (
              <p>No conflicts found between these products. This does not cover medicines you take; those are listed on each product.</p>
            ) : (
              <ul className="grid gap-2">
                {alerts.map((a) => (
                  <li key={a.title + a.detail} className={`p-4 ${LEVEL_STYLE[a.level]}`}>
                    <p className="font-bold">
                      {LEVEL_LABEL[a.level]}: {a.title}
                    </p>
                    <p>{a.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3 className="label-type mb-3 text-2xl">Shared mechanisms</h3>
            {overlaps.length === 0 ? (
              <p>{items.length < 2 ? 'Add a second product to check for overlap.' : 'None. These products work in different ways.'}</p>
            ) : (
              <dl className="divide-y divide-line border-y border-line">
                {overlaps.map((o) => (
                  <div key={o.label} className="py-2">
                    <dt className="font-bold">{o.label}</dt>
                    <dd>{o.names.join(', ')}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <div className="flex flex-wrap gap-2">
            <Button primary onClick={copy}>
              <span aria-live="polite">{copyState}</span>
            </Button>
            <Button onClick={onClear}>Empty stack</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

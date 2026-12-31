import { useDeferredValue, useMemo, useState } from 'react';
import { useSavedText } from '../lib/hooks';
import { checkLabel, LABEL_STATUSES, type LabelItem, type LabelStatus } from '../lib/label';
import { amazonLink } from '../lib/shopping';
import { LEVEL_LABEL } from './DetailPanel';
import { LEVEL_STYLE } from './StackDrawer';
import { Button, ButtonLink, Dialog, TierBadge } from './ui';

const GROUP: Record<LabelStatus, { title: string; short: string; fill: string }> = {
  avoid: { title: 'Avoid, or ask a doctor first', short: 'to avoid', fill: 'bg-[#b3261e] text-white' },
  better: { title: 'Could be better', short: 'could be better', fill: 'bg-[#ffe08a] text-[#332600]' },
  weak: { title: 'Little proof it works', short: 'with little proof', fill: 'bg-raised text-ink' },
  good: { title: 'Good', short: 'good', fill: 'bg-[#14704a] text-white' },
};

const EXAMPLE = `Vitamin D3 (as cholecalciferol) 25 mcg (1,000 IU)
Vitamin B6 (as pyridoxine HCl) 50 mg
Magnesium (as magnesium oxide) 250 mg
Zinc (as zinc bisglycinate) 15 mg
Ashwagandha root extract (KSM-66) 600 mg
Turmeric extract 50 mg
Energy blend 400 mg: caffeine anhydrous, L-theanine, yohimbe bark extract
Other ingredients: cellulose, silica, titanium dioxide`;

function Item({ item, open }: { item: LabelItem; open: (id: string) => void }) {
  const store = item.status === 'better' && amazonLink(item.supplement.id);
  return (
    <li className="py-4">
      <div className="flex items-start justify-between gap-4">
        <button type="button" onClick={() => open(item.supplement.id)} className="min-h-11 text-left text-lg font-bold underline">
          {item.supplement.name}
        </button>
        <TierBadge tier={item.supplement.evidence_tier} />
      </div>
      <p className="text-[15px] wrap-anywhere text-soft">On the label: {item.text}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {item.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {item.better && (
        <p className="mt-2">
          <b>Look for instead:</b> {item.better}
        </p>
      )}
      {store && (
        <div className="mt-3">
          <ButtonLink href={store}>Search Amazon</ButtonLink>
        </div>
      )}
    </li>
  );
}

export function LabelChecker({
  open,
  inStack,
  onStack,
  onClose,
}: {
  open: (id: string) => void;
  inStack: (id: string) => boolean;
  onStack: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useSavedText('supplement-shop:label');
  const [servings, setServings] = useState(1);
  const slowText = useDeferredValue(text);
  const { items, blends, flags, alerts, unknown } = useMemo(() => checkLabel(slowText, servings), [slowText, servings]);

  const of = (status: LabelStatus) => items.filter((i) => i.status === status);
  const serious = alerts.filter((a) => a.level !== 'note');
  const minor = alerts.filter((a) => a.level === 'note');
  /** "Avoid" lines that no product in the shop matches, which means they are about medicines or conditions. */
  const medicines = items.flatMap(({ supplement: s }) =>
    s.safety_and_interactions.interactions
      .filter((i) => i.level === 'avoid' && i.matches_ids.length + i.matches_tags.length === 0)
      .map((i) => ({ key: s.id + i.with, name: s.name, ...i })),
  );
  const addable = items.filter((i) => i.status !== 'avoid' && !inStack(i.supplement.id)).map((i) => i.supplement.id);

  return (
    <Dialog title="Check a label" placement="modal" onClose={onClose}>
      <div className="grid gap-8 p-5 leading-relaxed sm:p-8">
        <div className="grid gap-4">
          <p className="max-w-[68ch] text-lg">
            Paste the ingredients of any product, or type a list. You will see what is good, what is weak and what to avoid.
          </p>
          <label className="grid gap-1">
            <span className="font-bold">Ingredients and amounts</span>
            <textarea
              id="label-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              spellCheck={false}
              placeholder={'Magnesium (as magnesium oxide) 250 mg\nVitamin D3 1,000 IU\nAshwagandha 600 mg'}
              className="w-full border-2 border-ink bg-paper p-3 text-base placeholder:text-soft"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="mr-2 flex items-center gap-2">
              <span className="font-bold">Servings a day</span>
              <select
                id="label-servings"
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="h-11 border-2 border-ink bg-paper px-2 text-base"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            {text ? <Button onClick={() => setText('')}>Clear</Button> : <Button onClick={() => setText(EXAMPLE)}>Try an example</Button>}
          </div>
          <p className="max-w-[68ch] text-[15px] text-soft">
            If the label is only a picture, most phones let you press and hold the words in it to copy them. Your text stays in this
            browser.
          </p>
        </div>

        {text.trim() !== '' && (
          <>
            <p className="label-type border-t-8 border-ink pt-3 text-2xl" aria-live="polite">
              {items.length + flags.length === 0
                ? 'Nothing here matches the shop yet'
                : `${items.length} recognized: ${LABEL_STATUSES.filter((s) => of(s).length)
                    .map((s) => `${of(s).length} ${GROUP[s].short}`)
                    .join(', ')}`}
            </p>

            {(flags.length > 0 || blends.length > 0) && (
              <ul className="grid gap-2">
                {flags.map((f) => (
                  <li key={f.name} className={`p-4 ${LEVEL_STYLE[f.level === 'avoid' ? 'avoid' : 'caution']}`}>
                    <p className="font-bold">
                      {f.level === 'avoid' ? 'Do not buy' : 'Worth knowing'}: contains {f.name}
                    </p>
                    <p>
                      {f.why}{' '}
                      <a href={f.url} target="_blank" rel="noreferrer" className="underline">
                        Source
                      </a>
                    </p>
                  </li>
                ))}
                {blends.map((b) => (
                  <li key={b} className={`p-4 ${LEVEL_STYLE.caution}`}>
                    <p className="font-bold">Hidden amounts: {b}</p>
                    <p>A blend lists what is inside, but not how much of each. Prefer products that state every dose.</p>
                  </li>
                ))}
              </ul>
            )}

            {LABEL_STATUSES.filter((s) => of(s).length > 0).map((s) => (
              <section key={s}>
                <h3 className={`px-3 py-2 text-lg font-bold ${GROUP[s].fill}`}>
                  {GROUP[s].title} ({of(s).length})
                </h3>
                <ul className="divide-y divide-line px-3">
                  {of(s).map((i) => (
                    <Item key={i.supplement.id} item={i} open={open} />
                  ))}
                </ul>
              </section>
            ))}

            {items.length > 1 && (
              <section className="border-t-8 border-ink pt-3">
                <h3 className="label-type mb-3 text-2xl">Taken together</h3>
                {serious.length === 0 && <p>No serious conflicts found between these ingredients.</p>}
                <ul className="grid gap-2">
                  {serious.map((a) => (
                    <li key={a.title + a.detail} className={`p-4 ${LEVEL_STYLE[a.level]}`}>
                      <p className="font-bold">
                        {LEVEL_LABEL[a.level]}: {a.title}
                      </p>
                      <p>{a.detail}</p>
                    </li>
                  ))}
                </ul>
                {minor.length > 0 && (
                  <details className="mt-3">
                    <summary className="min-h-11 cursor-pointer py-2 font-bold">Smaller notes ({minor.length})</summary>
                    <ul className="list-disc space-y-1 pl-5">
                      {minor.map((a) => (
                        <li key={a.title + a.detail}>
                          <b>{a.title}.</b> {a.detail}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            )}

            {medicines.length > 0 && (
              <section className="border-t-8 border-ink pt-3">
                <h3 className="label-type mb-1 text-2xl">If you take medicine</h3>
                <p>These ingredients should not be mixed with some medicines. Each product page lists milder cautions too.</p>
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 font-bold">Show the {medicines.length} to check</summary>
                  <ul className="list-disc space-y-1 pl-5">
                    {medicines.map((m) => (
                      <li key={m.key}>
                        <b>
                          {m.name} with {m.with}.
                        </b>{' '}
                        {m.effect}
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
            )}

            {unknown.length > 0 && (
              <section className="border-t-8 border-ink pt-3">
                <h3 className="label-type mb-1 text-2xl">Not checked</h3>
                <p>The shop has no entry for these, so they are neither good nor bad here:</p>
                <p className="wrap-anywhere">{unknown.join('; ')}</p>
              </section>
            )}

            {addable.length > 0 && (
              <div>
                <Button primary onClick={() => onStack(addable)}>
                  Add {addable.length} to my stack
                </Button>
              </div>
            )}
            <p className="border-t border-line pt-4 text-[15px] text-soft">
              This reads the words on the label. It cannot tell whether the product really contains them. For that, look for a USP, NSF or
              Informed Sport seal. Educational information, not medical advice.
            </p>
          </>
        )}
      </div>
    </Dialog>
  );
}

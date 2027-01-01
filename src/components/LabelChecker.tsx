import { useDeferredValue, useMemo, useState } from 'react';
import { useSavedText } from '../lib/hooks';
import { METHYL } from '../data/label_rules';
import { checkLabel, LABEL_STATUSES, type DoseVerdict, type FormVerdict, type LabelItem, type LabelStatus } from '../lib/label';
import { amazonLink, amazonSearch } from '../lib/shopping';
import { LEVEL_LABEL } from './DetailPanel';
import { LEVEL_STYLE } from './StackDrawer';
import { Button, ButtonLink, Dialog, TierBadge } from './ui';

const GROUP: Record<LabelStatus, { title: string; short: string; fill: string }> = {
  avoid: { title: 'Avoid, or ask a doctor first', short: 'to avoid', fill: 'bg-[#b3261e] text-white' },
  better: { title: 'Could be better', short: 'could be better', fill: 'bg-[#ffe08a] text-[#332600]' },
  check: { title: 'Form not stated, so check it', short: 'to check', fill: 'bg-raised text-ink' },
  weak: { title: 'Little proof it works', short: 'with little proof', fill: 'bg-raised text-ink' },
  good: { title: 'Good', short: 'good', fill: 'bg-[#14704a] text-white' },
};

const GREEN = 'bg-[#14704a] text-white';
const PALE_GREEN = 'bg-[#bfe3cf] text-[#0d2b1e]';
const YELLOW = 'bg-[#ffe08a] text-[#332600]';
const RED = 'bg-[#b3261e] text-white';
const GREY = 'bg-raised text-ink';
/** Its own color, because this marks a preference and not a verdict. */
const BLUE = 'bg-[#1b4fb8] text-white';

const FORM: Record<FormVerdict, [string, string]> = {
  best: ['Top tier', GREEN],
  good: ['Good', PALE_GREEN],
  sometimes: ['Situational', YELLOW],
  weak: ['Weak', RED],
  unranked: ['Not ranked', GREY],
  unstated: ['Not stated', GREY],
};
const DOSE: Record<DoseVerdict, [string, string]> = {
  good: ['Good', GREEN],
  small: ['Small', PALE_GREEN],
  extra: ['More than needed', YELLOW],
  low: ['Too low', YELLOW],
  high: ['High', YELLOW],
  over: ['Over the limit', RED],
  hidden: ['Hidden', YELLOW],
  missing: ['Not given', GREY],
  compare: ['Compare', GREY],
};

const EXAMPLE = `Supplement Facts
Vitamin D  25 mcg (1,000 IU)  125%
Vitamin B6  50 mg  2,941%
Folate  680 mcg DFE  170%
Vitamin B12  500 mcg  20,833%
Magnesium  100 mg  24%
Zinc  15 mg  136%
Ashwagandha root extract (KSM-66)  600 mg

Ingredients: magnesium oxide, zinc bisglycinate, pyridoxine HCl, folic acid, cyanocobalamin, cholecalciferol, titanium dioxide`;

function Verdict({ name, chip, text }: { name: string; chip: [string, string]; text: string }) {
  return (
    <div className="grid gap-x-4 gap-y-1 py-2 sm:grid-cols-[12rem_1fr]">
      <dt className="flex items-start gap-2 font-bold">
        {name} <span className={`px-2 text-sm leading-6 font-bold ${chip[1]}`}>{chip[0]}</span>
      </dt>
      <dd>{text}</dd>
    </div>
  );
}

const METHYL_LABEL = { no: 'Not methylated', mixed: 'Partly methylated', unstated: 'May not be methylated', yes: 'Methylated' };

function Item({ item, open, methyl }: { item: LabelItem; open: (id: string) => void; methyl: boolean }) {
  const { supplement: s } = item;
  const rule = methyl && item.methyl ? METHYL[s.id] : undefined;
  const swap = rule && item.methyl!.state !== 'yes';
  const store = swap ? amazonSearch(rule.search) : ['better', 'check'].includes(item.status) && amazonLink(s.id);
  return (
    <li className="py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3">
          <button type="button" onClick={() => open(s.id)} className="min-h-11 text-left text-lg font-bold underline">
            {s.name}
          </button>
          {rule && <span className={`px-2 text-sm leading-6 font-bold ${swap ? BLUE : PALE_GREEN}`}>{METHYL_LABEL[item.methyl!.state]}</span>}
        </div>
        <TierBadge tier={s.evidence_tier} />
      </div>
      <p className="text-[15px] wrap-anywhere text-soft">
        You pasted: {item.text}
        {item.matched === 'percent' && ' (amount matched by its % daily value)'}
        {item.matched === 'order' && ' (amount matched by its place in the list)'}
      </p>
      {item.form && item.dose && (
        <dl className="mt-2 divide-y divide-line border-y border-line">
          <Verdict name="Form" chip={FORM[item.form.verdict]} text={item.form.text} />
          <Verdict name="Dose" chip={DOSE[item.dose.verdict]} text={item.dose.text} />
        </dl>
      )}
      {item.reasons.map((r) => (
        <p key={r} className="mt-2">
          {r}
        </p>
      ))}
      {item.better && (
        <p className="mt-2">
          <b>Look for instead:</b> {item.better}
        </p>
      )}
      {store && (
        <div className="mt-3">
          <ButtonLink href={store}>{swap ? 'Find methylated' : 'Search Amazon'}</ButtonLink>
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
  const [methylPref, setMethylPref] = useSavedText('supplement-shop:methylated');
  const methyl = methylPref !== 'off';
  const [servings, setServings] = useState(1);
  const slowText = useDeferredValue(text);
  const { items, blends, flags, alerts, unknown, loose } = useMemo(() => checkLabel(slowText, servings), [slowText, servings]);

  const of = (status: LabelStatus) => items.filter((i) => i.status === status);
  const guessed = items.filter((i) => i.matched === 'order').length;
  const swaps = methyl ? items.filter((i) => i.methyl && i.methyl.state !== 'yes') : [];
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
            Paste the facts panel to check the doses, the ingredients list to check the forms, or both together for the full answer.
          </p>
          <label className="grid gap-1">
            <span className="font-bold">Facts panel, ingredients list, or both</span>
            <textarea
              id="label-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              spellCheck={false}
              placeholder={'Magnesium 250 mg\nVitamin B12 500 mcg\nIngredients: magnesium oxide, methylcobalamin'}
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
          <label className="flex min-h-11 items-center gap-3">
            <input
              id="label-methylated"
              type="checkbox"
              checked={methyl}
              onChange={(e) => setMethylPref(e.target.checked ? '' : 'off')}
              className="size-5 shrink-0 accent-ink"
            />
            <span>
              <b>I prefer methylated vitamins.</b> Highlight folate and B12 that are not.
            </span>
          </label>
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

            {guessed > 0 && (
              <p className={`p-4 ${YELLOW}`}>
                <b>Check the amounts against the bottle.</b> The names and amounts arrived out of step, as often happens with text copied from a
                photo. We put them back together, but {guessed} could only be matched by their place in the list. Each one is marked below.
              </p>
            )}
            {loose && (
              <p className={`p-4 ${YELLOW}`}>
                <b>Some doses are missing.</b> The number of names and amounts does not match, so we left out the doses we were not sure of. Put each
                amount next to its name, such as “Zinc 15 mg”.
              </p>
            )}
            {of('check').length > 1 && (
              <p className="bg-raised p-4">
                <b>Want the forms checked too?</b> This text does not name the form of {of('check').length} nutrients. Paste the ingredients
                list below the panel to find out.
              </p>
            )}

            {swaps.length > 0 && (
              <section>
                <h3 className={`px-3 py-2 text-lg font-bold ${BLUE}`}>Your preference: methylated ({swaps.length} to look at)</h3>
                <ul className="divide-y divide-line px-3">
                  {swaps.map(({ supplement: s, methyl: m }) => (
                    <li key={s.id} className="py-3">
                      <p>
                        <b>
                          {s.name}: {METHYL_LABEL[m!.state].toLowerCase()}
                          {m!.written && ` (${m!.written})`}.
                        </b>{' '}
                        {m!.state === 'unstated' && 'The label does not say. '}Look for {METHYL[s.id].look}.
                      </p>
                      <p className="text-soft">{METHYL[s.id].evidence}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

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
                    <Item key={i.supplement.id} item={i} open={open} methyl={methyl} />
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

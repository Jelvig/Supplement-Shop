import type { ReactNode } from 'react';
import { categoryById, type VascularEffect } from '../schema/constants';
import type { Supplement } from '../schema/supplement';
import { amazonLink, amazonTerms, noLinkReason } from '../lib/shopping';
import { RatingChip } from './FormTiers';
import { Jar } from './Jar';
import type { ProductActions } from './ProductCard';
import { Button, ButtonLink, Dialog, NO_PROVEN_USE, Tag, TierBadge } from './ui';

export const VASCULAR_LABEL: Record<VascularEffect, string> = {
  vasodilator: 'Vasodilator: widens blood vessels',
  vasoconstrictor: 'Vasoconstrictor: narrows blood vessels',
  mixed: 'Mixed vascular effect',
  neutral: 'No meaningful vascular effect',
};
export const LEVEL_LABEL = { avoid: 'Avoid', caution: 'Caution', note: 'Good to know' };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t-8 border-ink pt-3">
      <h3 className="label-type mb-2 text-2xl">{title}</h3>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-x-6 py-2 sm:grid-cols-[11rem_1fr]">
          <dt className="font-bold">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((t, i) => (
      <li key={i}>{t}</li>
    ))}
  </ul>
);

export function DetailPanel({ item, actions, onClose }: { item: Supplement; actions: ProductActions; onClose: () => void }) {
  const { mechanism_of_action: moa, typical_dosage: dose, safety_and_interactions: safety } = item;
  const home = categoryById(item.categories[0]);
  const stacked = actions.inStack(item.id);
  const comparing = actions.inCompare(item.id);
  const store = amazonLink(item.id);

  const cite = (refs: string[]) =>
    refs.length > 0 && (
      <span className="text-sm whitespace-nowrap">
        {' '}
        [
        {refs.map((id, i) => {
          const n = item.references.findIndex((r) => r.id === id);
          return (
            <span key={id}>
              {i > 0 && ', '}
              <a href={item.references[n].url} target="_blank" rel="noreferrer" title={item.references[n].citation} className="underline">
                {n + 1}
              </a>
            </span>
          );
        })}
        ]
      </span>
    );

  /** For doses and safety, where a missing source matters, say so instead of leaving a gap. */
  const citeOrFlag = (refs: string[]) => cite(refs) || <span className="text-sm text-soft"> (no study cited)</span>;
  const citedList = (items: { text: string; refs: string[] }[]) => (
    <Bullets
      items={items.map((x) => (
        <>
          {x.text}
          {citeOrFlag(x.refs)}
        </>
      ))}
    />
  );

  return (
    <Dialog title="Supplement facts" placement="modal" onClose={onClose}>
      <header className="flex items-end gap-5 px-5 pt-6 sm:px-8" style={{ background: home.color, color: home.on }}>
        <Jar aisle={home.id} name={item.name} className="w-28 shrink-0 sm:w-40" />
        <div className="min-w-0 self-center pb-6">
          <p className="label-type text-3xl sm:text-5xl">{item.name}</p>
          <p className="mt-2">Also sold as {item.aliases.join(', ')}</p>
        </div>
      </header>

      <div className="grid gap-8 p-5 leading-relaxed sm:p-8">
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <TierBadge tier={item.evidence_tier} long />
            <div className="flex flex-wrap gap-1.5">
              {item.primary_tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
          <p>
            <b>Found in: </b>
            {item.categories.map((c) => categoryById(c).short).join(', ')}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button primary={!stacked} aria-pressed={stacked} onClick={() => actions.toggleStack(item.id)}>
              {stacked ? 'In stack ✓' : 'Add to stack'}
            </Button>
            <Button aria-pressed={comparing} disabled={!comparing && actions.compareFull} onClick={() => actions.toggleCompare(item.id)}>
              {comparing ? 'Comparing ✓' : 'Compare'}
            </Button>
            {store && <ButtonLink href={store}>Search Amazon</ButtonLink>}
          </div>
        </div>

        <Section title="What studies support">
          {item.proven_uses.length === 0 && <p>{NO_PROVEN_USE}</p>}
          <ul className="divide-y divide-line">
            {item.proven_uses.map((u) => (
              <li key={u.use} className="py-3 first:pt-0">
                <p className="flex justify-between gap-4 font-bold">
                  {u.use} <span className="shrink-0">{u.strength}</span>
                </p>
                <p>
                  {u.finding}
                  {cite(u.refs)}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="What people use it for without good evidence">
          <Rows
            rows={item.anecdotal_uses.map((u) => [
              u.use,
              <>
                {u.reality}
                {cite(u.refs)}
              </>,
            ])}
          />
        </Section>

        <Section title="How it works">
          <p className="max-w-[68ch] text-lg">{moa.plain_english}</p>
          <div className="my-4 bg-raised p-4">
            <p className="font-bold">{VASCULAR_LABEL[moa.vascular_effect.type]}</p>
            <p>{moa.vascular_effect.note}</p>
          </div>
          <p className="mb-3 max-w-[72ch]">{moa.physiology}</p>
          <Rows rows={moa.pathways.map((p) => [p.pathway, p.effect])} />
        </Section>

        <Section title="Forms, ranked">
          <ol className="divide-y divide-line">
            {item.best_forms.map((f) => (
              <li key={f.form} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[7rem_1fr]">
                <div>
                  <RatingChip rating={f.rating} />
                </div>
                <div>
                  <p className="font-bold">
                    {f.rank}. {f.form}
                  </p>
                  <p>{f.bioavailability}.</p>
                  <p className="text-soft">
                    {f.why}
                    {cite(f.refs)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Typical dose">
          <Rows
            rows={[
              ['Studied range', <>{dose.range}{citeOrFlag(dose.range_refs)}</>],
              ['Food', dose.food],
              ['Timing', <>{dose.timing_notes}{cite(dose.timing_refs)}</>],
              ['Suggested slot', dose.schedule.map((e) => `${e.slot}: ${e.dose}. ${e.note}`).join(' ')],
              ['Cycling', safety.cycling],
            ]}
          />
        </Section>

        <Section title="Safety and interactions">
          <p className="mb-2 max-w-[68ch] text-soft">
            Numbers link to the study or official opinion behind a line. “No study cited” means we have not linked evidence for that
            line yet. Still take those warnings seriously. Official US daily amounts and limits are
            often cited through papers that restate them.
          </p>
          <Rows
            rows={[
              ['Side effects', citedList(safety.side_effects)],
              ['Upper limit', <>{safety.upper_limit}{citeOrFlag(safety.upper_limit_refs)}</>],
              ['Who should avoid it', citedList(safety.who_should_avoid)],
              ...safety.interactions.map((i): [string, ReactNode] => [
                i.with,
                <>
                  <b>{LEVEL_LABEL[i.level]}.</b> {i.effect}
                  {citeOrFlag(i.refs)}
                </>,
              ]),
            ]}
          />
        </Section>

        <Section title="Buying it">
          <p className="mb-1 font-bold">What to look for on the label</p>
          <Bullets items={item.quality_checklist} />
          {store ? (
            <div className="mt-4 grid justify-items-start gap-2">
              <ButtonLink href={store}>Search Amazon</ButtonLink>
              <p className="max-w-[68ch] text-[15px] text-soft">
                Opens a search for “{amazonTerms(item.id)}”. We do not choose or test the products it shows, and we earn nothing from
                them. Copy the ingredients of any you like into “Check a label”.
              </p>
            </div>
          ) : (
            <p className="mt-4">{noLinkReason(item.id)}</p>
          )}
        </Section>

        <Section title="References">
          <ol className="list-decimal space-y-2 pl-6 text-[15px]">
            {item.references.map((r) => (
              <li key={r.id} className="wrap-anywhere">
                <a href={r.url} target="_blank" rel="noreferrer" className="underline">
                  {r.citation}
                </a>
              </li>
            ))}
          </ol>
        </Section>

        <p className="border-t border-line pt-4 text-[15px] text-soft">
          {item.research_status === 'sample' && 'Sample entry: it has not had its full research pass yet. '}
          Educational information, not medical advice.
        </p>
      </div>
    </Dialog>
  );
}

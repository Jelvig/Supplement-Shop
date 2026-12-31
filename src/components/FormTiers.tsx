import { FORM_RATINGS, type FormRating } from '../schema/constants';
import type { Supplement } from '../schema/supplement';

const SHORT: Record<FormRating, string> = {
  'Top-Tier': 'Top tier',
  Good: 'Good',
  Situational: 'Situational',
  'Avoid / Low-Bioavailability': 'Avoid',
};
const FILL: Record<FormRating, string> = {
  'Top-Tier': 'bg-[#14704a] text-white',
  Good: 'bg-[#bfe3cf] text-[#0d2b1e]',
  Situational: 'bg-[#ffe08a] text-[#332600]',
  'Avoid / Low-Bioavailability': 'bg-[#b3261e] text-white',
};

export function RatingChip({ rating }: { rating: FormRating }) {
  return <span className={`inline-block px-2 py-0.5 text-sm font-bold ${FILL[rating]}`}>{SHORT[rating]}</span>;
}

/** Bioavailability tier list: one row per nutrient, one column per rating. */
export function FormTierList({ items, open }: { items: Supplement[]; open: (id: string) => void }) {
  return (
    <div className="grid gap-8">
      {items.map((s) => (
        <section key={s.id} aria-label={`${s.name} forms`} className="border-t-8 border-ink">
          <button
            type="button"
            onClick={() => open(s.id)}
            className="label-type min-h-11 py-2 text-left text-2xl underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            {s.name}
          </button>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4">
            {FORM_RATINGS.map((rating) => {
              const forms = s.best_forms.filter((f) => f.rating === rating);
              return (
                <div key={rating} className={`min-w-0 ${forms.length ? '' : 'hidden xl:block'}`}>
                  <h4 className={`px-3 py-2 font-bold ${FILL[rating]}`}>{SHORT[rating]}</h4>
                  <ul className="divide-y divide-line px-3 pb-4">
                    {forms.map((f) => (
                      <li key={f.form} className="py-3">
                        <p className="leading-snug font-bold">
                          {f.rank}. {f.form}
                        </p>
                        <p className="mt-1 text-[15px] leading-snug text-soft">{f.bioavailability}</p>
                      </li>
                    ))}
                    {forms.length === 0 && <li className="py-3 text-soft">None listed</li>}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

import { useState } from 'react';
import { Aisles } from './components/Aisles';
import { CompareDrawer, MAX_COMPARE } from './components/CompareDrawer';
import { DetailPanel } from './components/DetailPanel';
import { FilterPanel } from './components/FilterPanel';
import { FormTierList } from './components/FormTiers';
import { LabelChecker } from './components/LabelChecker';
import { ProductCard, type ProductActions } from './components/ProductCard';
import { StackDrawer } from './components/StackDrawer';
import { Button } from './components/ui';
import { SUPPLEMENTS, supplementById } from './data';
import { EMPTY_FILTERS, filterSupplements, toggle, type Filters, type SortKey } from './lib/filter';
import { useRoute, useSavedIds } from './lib/hooks';
import { categoryById, type CategoryId } from './schema/constants';

const lookup = (ids: string[]) => ids.map((id) => supplementById.get(id)!);

export function App() {
  const { aisle, openId, goToAisle, open } = useRoute();
  const [facets, setFacets] = useState<Omit<Filters, 'aisle'>>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>('relevance');
  const [vitaminView, setVitaminView] = useState<'tiers' | 'shelf'>('tiers');
  const [stackIds, setStackIds] = useSavedIds('supplement-shop:stack');
  const [compareIds, setCompareIds] = useSavedIds('supplement-shop:compare');
  const [drawer, setDrawer] = useState<'stack' | 'compare' | 'label' | null>(null);

  const filters: Filters = { ...facets, aisle };
  const patch = (p: Partial<Filters>) => setFacets((f) => ({ ...f, ...p }));
  const results = filterSupplements(SUPPLEMENTS, filters, sort);
  const category = aisle && categoryById(aisle);
  const narrowed = facets.query.trim() !== '' || facets.tiers.length + facets.goals.length + facets.mechanisms.length > 0;
  const showTiers = aisle === 'vitamins' && vitaminView === 'tiers';

  const changeAisle = (next: CategoryId | null) => {
    goToAisle(next);
    // "Also helps with" cannot name the aisle you are already in.
    setFacets((f) => ({ ...f, goals: f.goals.filter((g) => g !== next) }));
  };

  const actions: ProductActions = {
    inStack: (id) => stackIds.includes(id),
    toggleStack: (id) => setStackIds((ids) => toggle(ids, id)),
    inCompare: (id) => compareIds.includes(id),
    toggleCompare: (id) =>
      setCompareIds((ids) => (ids.includes(id) || ids.length < MAX_COMPARE ? toggle(ids, id) : ids)),
    compareFull: compareIds.length >= MAX_COMPARE,
    open,
  };
  const openItem = openId ? supplementById.get(openId) : undefined;

  return (
    <>
      <header className="sticky top-0 z-20 border-b-8 border-ink bg-paper">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
          <h1 className="label-type mr-auto text-lg sm:text-3xl">Supplement shop</h1>
          <div className="flex gap-2 lg:order-3">
            <Button onClick={() => setDrawer('compare')} className="max-sm:px-2.5! max-sm:text-sm!">
              Compare <span className="tabular-nums">{compareIds.length}</span>
            </Button>
            <Button primary onClick={() => setDrawer('stack')} className="max-sm:px-2.5! max-sm:text-sm!">
              Stack <span className="tabular-nums">{stackIds.length}</span>
            </Button>
          </div>
          <div className="flex w-full gap-2 lg:order-2 lg:w-[36rem]">
            <input
              id="search"
              type="search"
              aria-label="Search supplements"
              placeholder="Search a name, form, use or mechanism"
              value={facets.query}
              onChange={(e) => patch({ query: e.target.value })}
              className="h-11 min-w-0 flex-1 border-2 border-ink bg-paper px-3 text-base placeholder:text-soft"
            />
            <Button onClick={() => setDrawer('label')} className="shrink-0 max-sm:px-2.5! max-sm:text-sm!">
              Check a label
            </Button>
          </div>
        </div>
      </header>

      <Aisles current={aisle} onChange={changeAisle} />

      <main className="mx-auto grid max-w-[1400px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
        <FilterPanel filters={filters} onChange={patch} />

        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="label-type text-3xl sm:text-4xl">{category ? category.name : 'All aisles'}</h2>
              <p className="mt-2 max-w-[60ch]">
                {category ? category.blurb : 'Products that help with more than one goal are stocked in every aisle they belong to.'}
              </p>
              <p className="mt-1 text-soft" aria-live="polite">
                {results.length} {results.length === 1 ? 'product' : 'products'}
                {narrowed && (
                  <button type="button" onClick={() => setFacets(EMPTY_FILTERS)} className="ml-3 text-ink underline">
                    Clear search and filters
                  </button>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {category && <Button onClick={() => changeAisle(null)}>All aisles</Button>}
              {aisle === 'vitamins' && (
                <Button onClick={() => setVitaminView(showTiers ? 'shelf' : 'tiers')}>
                  {showTiers ? 'Show products' : 'Show form tier list'}
                </Button>
              )}
              <label className="flex items-center gap-2">
                <span className="font-bold">Sort</span>
                <select
                  id="sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="h-11 border-2 border-ink bg-paper px-2 text-base"
                >
                  <option value="relevance">Best match</option>
                  <option value="evidence">Strongest evidence</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>
          </div>

          {results.length === 0 ? (
            <p className="border-2 border-dashed border-line p-8 text-lg">
              {narrowed ? 'No products match. Try removing a filter.' : 'This aisle is not stocked yet.'}
            </p>
          ) : showTiers ? (
            <FormTierList items={results} open={open} />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-6">
              {results.map((s) => (
                <ProductCard key={s.id} item={s} actions={actions} />
              ))}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t-8 border-ink">
        <div className="mx-auto max-w-[1400px] px-4 py-6 text-[15px] text-soft sm:px-6">
          <p>Nothing here is for sale. Amazon links open a plain search that we earn nothing from. This is educational information, not medical advice; check with a clinician before starting a supplement.</p>
          {SUPPLEMENTS.some((s) => s.research_status === 'sample') && <p className="mt-1">This database is still being filled. Entries that have not had a full research pass say so at the end of their facts panel.</p>}
        </div>
      </footer>

      {drawer === 'compare' && (
        <CompareDrawer items={lookup(compareIds)} onRemove={actions.toggleCompare} open={open} onClose={() => setDrawer(null)} />
      )}
      {drawer === 'stack' && (
        <StackDrawer
          items={lookup(stackIds)}
          onRemove={actions.toggleStack}
          onClear={() => setStackIds([])}
          open={open}
          onClose={() => setDrawer(null)}
        />
      )}
      {drawer === 'label' && (
        <LabelChecker
          open={open}
          inStack={actions.inStack}
          onStack={(ids) => setStackIds((old) => [...new Set([...old, ...ids])])}
          onClose={() => setDrawer(null)}
        />
      )}
      {/* Last, so it opens above either drawer. */}
      {openItem && <DetailPanel key={openItem.id} item={openItem} actions={actions} onClose={() => goToAisle(aisle)} />}
    </>
  );
}

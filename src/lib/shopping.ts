import shopping from '../data/shopping.json';

/** Why a product has no store link. */
export const NO_LINK_REASON = {
  avoid: 'No store link: this needs a doctor, or is not something we suggest buying.',
  weak: 'No store link: it has not been shown to work well enough to be worth the money.',
  food: 'No store link: normal food covers this for nearly everyone.',
};

const search: Record<string, string> = shopping.search;
const none = shopping.none as Record<string, keyof typeof NO_LINK_REASON>;

/**
 * An Amazon search aimed at the best-ranked form. It is a search and not a pick: live prices
 * and ratings need Amazon's partner API and a server that keeps its keys secret.
 */
export function amazonLink(id: string): string | null {
  return search[id] ? amazonSearch(search[id]) : null;
}
export const amazonSearch = (words: string) => `https://www.amazon.com/s?${new URLSearchParams({ k: words })}`;
export const amazonTerms = (id: string) => search[id];
export const noLinkReason = (id: string) => (none[id] ? NO_LINK_REASON[none[id]] : null);

import { useCallback, useEffect, useState } from 'react';
import { supplementById } from '../data';
import { CATEGORY_IDS, type CategoryId } from '../schema/constants';

/** A list of supplement ids kept in this browser. Unknown ids are dropped on load. */
export function useSavedIds(key: string) {
  const [ids, setIds] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(saved) ? saved.filter((id) => supplementById.has(id)) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // Storage can be blocked; the list still works for this visit.
    }
  }, [key, ids]);
  return [ids, setIds] as const;
}

/** Text kept in this browser, so that a reload does not wipe what was pasted. */
export function useSavedText(key: string) {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, text);
    } catch {
      // Storage can be blocked; the text still works for this visit.
    }
  }, [key, text]);
  return [text, setText] as const;
}

interface Route {
  aisle: CategoryId | null;
  /** The supplement whose facts panel is open. */
  openId: string | null;
}

/** `#aisle-muscle` selects an aisle and `#magnesium` opens a product, so both can be linked. */
function readHash(previousAisle: CategoryId | null): Route {
  const hash = window.location.hash.slice(1);
  if (supplementById.has(hash)) return { aisle: previousAisle, openId: hash };
  return { aisle: CATEGORY_IDS.find((id) => hash === `aisle-${id}`) ?? null, openId: null };
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => readHash(null));
  useEffect(() => {
    const sync = () => setRoute((r) => readHash(r.aisle));
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const goToAisle = useCallback((aisle: CategoryId | null) => {
    window.location.hash = aisle ? `aisle-${aisle}` : 'shop';
  }, []);
  const open = useCallback((id: string) => {
    window.location.hash = id;
  }, []);
  return { ...route, goToAisle, open };
}

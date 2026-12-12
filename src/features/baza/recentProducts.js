// Ostatnio oglądane produkty, trzymane w localStorage (klucz w konwencji foodlab.*)
import { useCallback, useEffect, useState } from 'react';

export const RECENT_KEY = 'foodlab.baza.ostatnie';
export const MAX_RECENT = 6;

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((p) => p?.id && p?.name).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

// Najnowszy produkt idzie na początek, bez powtórzeń, najwyżej MAX_RECENT pozycji
export function addRecent(list, product) {
  return [product, ...list.filter((p) => p.id !== product.id)].slice(0, MAX_RECENT);
}

export function useRecentProducts() {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(items));
    } catch {
      /* brak miejsca albo zablokowany localStorage: lista zostaje w pamięci */
    }
  }, [items]);

  const add = useCallback((product) => setItems((list) => addRecent(list, product)), []);
  const remove = useCallback((id) => setItems((list) => list.filter((p) => p.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);
  return { items, add, remove, clear };
}

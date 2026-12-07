/* =========================================================
   Lista zakupów: czysta logika + hook z zapisem w localStorage.
   Pozycja: { id, name, amount, unit, checked, recipes: [tytuły] }
   ========================================================= */
import { useCallback, useEffect, useState } from 'react';
import { normalize, toBase, tokens } from './ingredients.js';

export const SHOPPING_KEY = 'foodlab.zakupy';

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadList() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SHOPPING_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x) => x && x.name) : [];
  } catch {
    return [];
  }
}

// Ten sam produkt i ta sama jednostka = jedna pozycja (ilości się sumują)
const sameEntry = (a, b) =>
  [...tokens(a.name)].sort().join(' ') === [...tokens(b.name)].sort().join(' ') &&
  normalize(a.unit) === normalize(b.unit) &&
  tokens(a.name).size > 0;

const round = (n) => Math.round(n * 100) / 100;

/*
  Dopisuje braki z przepisu. rows = wiersze analizy ze statusem 'missing' albo 'partial'.
  Dla 'partial' do listy trafia tylko brakująca różnica (shortfall), dla 'missing' cała ilość.
*/
export function addMissing(list, recipeTitle, rows) {
  let next = list;
  for (const row of rows) {
    const { ingredient, status, shortfall } = row;
    const amount = status === 'partial' ? shortfall.amount : Number(ingredient.amount) || 0;
    const entry = { name: ingredient.name, nameEn: ingredient.nameEn, amount, unit: ingredient.unit ?? '' };
    const existing = next.find((x) => sameEntry(x, entry));
    if (existing) {
      next = next.map((x) =>
        x.id === existing.id
          ? {
              ...x,
              nameEn: x.nameEn ?? entry.nameEn,
              amount: round(x.amount + amount),
              checked: false,
              recipes: x.recipes.includes(recipeTitle) ? x.recipes : [...x.recipes, recipeTitle],
            }
          : x,
      );
    } else {
      next = [...next, { id: newId(), ...entry, amount: round(amount), checked: false, recipes: [recipeTitle] }];
    }
  }
  return next;
}

/* ---------- ręczne dopisywanie (formularz na liście zakupów) ---------- */

export const MANUAL_UNITS = ['szt', 'g', 'kg', 'ml', 'l', 'opak'];
export const MAX_NAME = 60;
export const MAX_AMOUNT = 10000;

/*
  Walidacja formularza. form = { name, amount (tekst z pola), unit }.
  Zwraca { errors, entry }: errors = { name?, amount?, unit? }, entry tylko wtedy, gdy nie ma błędów.
*/
export function validateManual(form) {
  const errors = {};
  const name = String(form.name ?? '').trim().replace(/\s+/g, ' ');
  if (!name) errors.name = 'Wpisz nazwę produktu.';
  else if (name.length > MAX_NAME) errors.name = `Nazwa może mieć najwyżej ${MAX_NAME} znaków.`;
  else if (!/\p{L}/u.test(name)) errors.name = 'Nazwa musi zawierać litery.';

  const raw = String(form.amount ?? '').trim().replace(',', '.');
  const amount = Number(raw);
  if (!raw) errors.amount = 'Podaj ilość.';
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Ilość musi być liczbą większą od zera.';
  else if (amount > MAX_AMOUNT) errors.amount = `Ilość może wynosić najwyżej ${MAX_AMOUNT}.`;

  if (!MANUAL_UNITS.includes(form.unit)) errors.unit = 'Wybierz jednostkę.';

  const ok = Object.keys(errors).length === 0;
  return { errors, entry: ok ? { name, amount: round(amount), unit: form.unit } : null };
}

// Czy taki produkt (ta sama nazwa i jednostka) już jest na liście
export const isOnList = (list, entry) => list.some((x) => sameEntry(x, entry));

// Dopisuje pozycję z formularza. Ten sam produkt i jednostka = ilości się sumują, jak przy brakach z przepisów.
export function addManual(list, entry) {
  const existing = list.find((x) => sameEntry(x, entry));
  if (existing) {
    return list.map((x) => (x.id === existing.id ? { ...x, amount: round((Number(x.amount) || 0) + entry.amount), checked: false } : x));
  }
  return [...list, { id: newId(), name: entry.name, amount: entry.amount, unit: entry.unit, checked: false, recipes: [] }];
}

/* ---------- przyciski − / + przy pozycji ---------- */

// Krok zależny od jednostki, jak w spiżarni: g i ml po 100, kg i l po 0,5, reszta (szt, opak, łyżki...) po 1
const STEPS = { g: 100, ml: 100, kg: 0.5, l: 0.5 };
export const amountStep = (unit) => STEPS[normalize(unit)] ?? 1;

// Minus nie schodzi poniżej jednego kroku (do usuwania jest ×), plus nie przekracza MAX_AMOUNT
export const canDecrease = (item) => (Number(item.amount) || 0) > amountStep(item.unit);
export const canIncrease = (item) => (Number(item.amount) || 0) + amountStep(item.unit) <= MAX_AMOUNT;

// Zmienia ilość pozycji o jeden krok (direction: 1 = plus, -1 = minus).
// Zmieniona pozycja wraca do "do kupienia", tak jak przy dopisaniu braków z przepisu.
export function changeAmount(list, id, direction) {
  return list.map((x) => {
    if (x.id !== id) return x;
    if (direction < 0 ? !canDecrease(x) : !canIncrease(x)) return x;
    const step = amountStep(x.unit);
    const next = Math.max(step, (Number(x.amount) || 0) + direction * step);
    return { ...x, amount: round(next), checked: false };
  });
}

// Czy wszystkie braki z tego przepisu są już na liście (żeby nie dodawać ich drugi raz)
export function allOnList(list, rows) {
  return rows.length > 0 && rows.every((r) => list.some((x) => sameEntry(x, { name: r.ingredient.name, unit: r.ingredient.unit ?? '' })));
}

export function useShoppingList() {
  const [items, setItems] = useState(loadList);

  useEffect(() => {
    try {
      localStorage.setItem(SHOPPING_KEY, JSON.stringify(items));
    } catch {
      /* brak miejsca albo zablokowany localStorage: lista zostaje w pamięci */
    }
  }, [items]);

  // zmiana w innej karcie przeglądarki
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SHOPPING_KEY) setItems(loadList());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addRows = useCallback((title, rows) => setItems((l) => addMissing(l, title, rows)), []);
  const add = useCallback((entry) => setItems((l) => addManual(l, entry)), []);
  const toggle = useCallback((id) => setItems((l) => l.map((x) => (x.id === id ? { ...x, checked: !x.checked } : x))), []);
  const remove = useCallback((id) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const changeBy = useCallback((id, direction) => setItems((l) => changeAmount(l, id, direction)), []);
  const removeMany = useCallback((ids) => setItems((l) => l.filter((x) => !ids.includes(x.id))), []);
  const clear = useCallback(() => setItems([]), []);

  return { items, addRows, add, toggle, remove, removeMany, clear, changeAmount: changeBy };
}

// Kupione rzeczy wędrują do spiżarni: jednostkę sprowadzamy do tych, które zna spiżarnia (szt, g, ml)
export function toPantryEntry(item) {
  // nameEn tylko wtedy, gdy znamy prawdziwą angielską nazwę (z API); polska nazwa w nameEn psuje zapytania do Spoonacular
  const nameEn = item.nameEn || undefined;
  const base = toBase(item.amount, item.unit);
  if (!base) return { name: item.name, nameEn, quantity: 1, unit: 'szt' };
  const unit = base.kind === 'mass' ? 'g' : base.kind === 'volume' ? 'ml' : 'szt';
  return { name: item.name, nameEn, quantity: Math.max(1, Math.round(base.value)), unit };
}

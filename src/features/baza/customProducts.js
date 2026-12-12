// Produkty dodane ręcznie, trzymane w localStorage (klucz w konwencji foodlab.*)
import { useCallback, useEffect, useState } from 'react';

export const CUSTOM_KEY = 'foodlab.baza.wlasne';

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CUSTOM_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((p) => p?.name) : [];
  } catch {
    return [];
  }
}

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `own-${crypto.randomUUID()}`;
  return `own-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// limity na 100 g: czysty tłuszcz ma 900 kcal, a makroskładniki nie mogą ważyć więcej niż sam produkt
export const MAX_KCAL = 900;
export const MAX_MACROS = 100;

export const toNum = (v) => {
  const n = Number(String(v).trim().replace(',', '.'));
  return String(v).trim() !== '' && Number.isFinite(n) ? n : NaN;
};

// Produkt -> wartości formularza (do edycji)
export const toForm = (p) => ({
  name: p.name,
  brand: p.brand ?? '',
  barcode: p.barcode ?? '',
  kcal: p.nutrition?.kcal ?? '',
  protein: p.nutrition?.protein ?? '',
  fat: p.nutrition?.fat ?? '',
  carbs: p.nutrition?.carbs ?? '',
});

const NUTRITION = [['kcal', 'kalorie'], ['protein', 'białko'], ['fat', 'tłuszcze'], ['carbs', 'węglowodany']];
// wartości odżywcze są opcjonalne, ale jeśli wpisano choć jedną, trzeba podać wszystkie
const noNutrition = (form) => NUTRITION.every(([key]) => String(form[key] ?? '').trim() === '');

// Sprawdza formularz ręcznego dodania. Zwraca { pole: komunikat }, a pusty obiekt, gdy wszystko jest dobrze.
// Klucz "macros" to wspólny błąd sumy białka, tłuszczów i węglowodanów.
export function validateCustomProduct(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Wpisz nazwę produktu.';
  const barcode = form.barcode?.trim() ?? '';
  if (barcode && !/^\d{8,14}$/.test(barcode)) errors.barcode = 'Kod kreskowy to 8 do 14 cyfr albo zostaw puste pole.';
  if (noNutrition(form)) return errors;

  let macros = 0;
  for (const [key, label] of NUTRITION) {
    const n = toNum(form[key]);
    if (Number.isNaN(n) || n < 0) errors[key] = `Podaj ${label} jako liczbę (0 lub więcej).`;
    else if (key === 'kcal' && n > MAX_KCAL) errors.kcal = `Najwyżej ${MAX_KCAL} kcal na 100 g.`;
    else if (key !== 'kcal') macros += n;
  }
  // zaokrąglenie usuwa błąd dodawania ułamków w JS (np. 0.1 + 0.2 = 0.30000000000000004)
  macros = Math.round(macros * 1000) / 1000;
  if (macros > MAX_MACROS) {
    errors.macros = `Białko, tłuszcze i węglowodany mają razem ${macros.toLocaleString('pl-PL')} g, a mogą mieć najwyżej ${MAX_MACROS} g na 100 g.`;
  }
  return errors;
}

// Zwraca { errors } albo { product }.
export function buildCustomProduct(form) {
  const errors = validateCustomProduct(form);
  if (Object.keys(errors).length > 0) return { errors };
  const nutrition = noNutrition(form)
    ? null
    : Object.fromEntries(NUTRITION.map(([key]) => [key, Math.round(toNum(form[key]) * 10) / 10]));
  return {
    product: {
      id: newId(),
      name: form.name.trim(),
      brand: form.brand?.trim() ?? '',
      barcode: form.barcode?.trim() ?? '',
      image: '',
      pack: null,
      nutrition,
      source: 'reczne',
      addedAt: new Date().toISOString(),
    },
  };
}

export function useCustomProducts() {
  const [items, setItems] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(items));
    } catch {
      /* brak miejsca albo zablokowany localStorage: lista zostaje w pamięci */
    }
  }, [items]);

  const add = useCallback((product) => setItems((list) => [product, ...list]), []);
  const remove = useCallback((id) => setItems((list) => list.filter((p) => p.id !== id)), []);
  // id i data dodania zostają stare, reszta z formularza
  const update = useCallback(
    (id, product) => setItems((list) => list.map((p) => (p.id === id ? { ...product, id, addedAt: p.addedAt } : p))),
    [],
  );
  return { items, add, update, remove };
}

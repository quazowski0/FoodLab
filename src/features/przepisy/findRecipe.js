/* =========================================================
   Szukanie przepisu po id dla strony /przepisy/:id.
   Najpierw to, co już jest w przeglądarce (bez zużywania limitu API):
   szczegóły z cache, ulubione, zapisane propozycje, przepisy demo.
   Dopiero gdy nigdzie go nie ma, pytamy Spoonacular.
   ========================================================= */
import { LOCAL_RECIPES } from './localRecipes.js';
import { getFavorites } from './favorites.js';
import { HAS_KEY, RecipeApiError, fetchRecipeDetails, getCachedDetails, getSuggestionById } from './spoonacular.js';

// Id przepisu ze Spoonacular to liczba. Wszystko inne (np. "demo-99", literówka) nie ma sensu wysyłać do API.
export const isApiId = (id) => /^\d{1,9}$/.test(String(id));

// Przepis zapisany w przeglądarce albo null. Synchronicznie, więc strona może go pokazać od razu.
export function findLocalRecipe(id) {
  const key = String(id);
  return (
    getCachedDetails(key)?.recipe ??
    getFavorites().find((r) => String(r.id) === key) ??
    getSuggestionById(key) ??
    LOCAL_RECIPES.find((r) => r.id === key) ??
    null
  );
}

/*
  Przepis po id: z przeglądarki albo ze Spoonacular.
  Zwraca przepis albo null, gdy takiego przepisu nie ma (zły adres, usunięty przepis).
  Rzuca RecipeApiError, gdy nie da się sprawdzić (brak klucza, limit, brak internetu).
*/
export async function loadRecipe(id, { signal } = {}) {
  const local = findLocalRecipe(id);
  if (local) return local;
  if (!isApiId(id)) return null;
  if (!HAS_KEY) throw new RecipeApiError('nokey', 'Brak klucza API Spoonacular');
  try {
    return await fetchRecipeDetails(Number(id), { signal });
  } catch (err) {
    if (err instanceof RecipeApiError && err.kind === 'notfound') return null;
    throw err;
  }
}

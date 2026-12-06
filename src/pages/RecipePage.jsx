import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { usePantry } from '../features/spizarnia';
import { findLocalRecipe, loadRecipe } from '../features/przepisy/findRecipe.js';
import { useFavorites } from '../features/przepisy/favorites.js';
import { useShoppingList } from '../features/przepisy/shoppingList.js';
import RecipeDetail from '../features/przepisy/components/RecipeDetail.jsx';
import '../features/przepisy/przepisy.css';

const ERRORS = {
  nokey: 'Tego przepisu nie ma zapisanego w przeglądarce, a bez klucza Spoonacular nie możemy go pobrać.',
  key: 'Klucz API Spoonacular jest nieprawidłowy. Sprawdź plik .env.local.',
  limit: 'Dzienny limit zapytań do Spoonacular został wykorzystany, więc nie wczytamy tego przepisu. Spróbuj jutro.',
  quota: 'Limit zapytań Spoonacular został wyczerpany, więc nie wczytamy tego przepisu. Spróbuj jutro.',
  timeout: 'Spoonacular nie odpowiada. Spróbuj za chwilę.',
  offline: 'Nie udało się wczytać przepisu. Sprawdź internet.',
  http: 'Spoonacular zwróciło błąd. Spróbuj za chwilę.',
};
const CAN_RETRY = ['timeout', 'offline', 'http'];

const EMPTY_RESULT = { id: null, recipe: null, error: null };

// Strona /przepisy/:id (Krzysiek): szczegóły przepisu pod własnym adresem, działa po odświeżeniu i z linku
export default function RecipePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { available } = usePantry();
  const shopping = useShoppingList();
  const favorites = useFavorites();

  // przepis zapisany w przeglądarce pokazujemy od razu, bez wczytywania i bez zapytania do API
  const local = useMemo(() => findLocalRecipe(id), [id]);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (local) return undefined;
    const ctrl = new AbortController();
    loadRecipe(id, { signal: ctrl.signal })
      .then((recipe) => {
        if (!ctrl.signal.aborted) setResult({ id, recipe, error: null });
      })
      .catch((error) => {
        if (!ctrl.signal.aborted) setResult({ id, recipe: null, error });
      });
    return () => ctrl.abort();
  }, [id, local, attempt]);

  // wynik dotyczy innego id = jeszcze się wczytuje (bez setState na starcie efektu)
  const mine = result.id === id ? result : null;
  const recipe = local ?? mine?.recipe ?? null;
  const loading = !local && !mine;

  const retry = () => {
    setResult(EMPTY_RESULT);
    setAttempt((n) => n + 1);
  };

  // z listy propozycji wracamy krokiem wstecz (historia przeglądarki zostaje porządna),
  // z linku albo po odświeżeniu po prostu na listę
  const back = () => (location.state?.from === 'list' ? navigate(-1) : navigate('/przepisy'));

  if (loading) {
    return (
      <div className="rc" aria-busy="true" aria-label="Wczytywanie przepisu">
        <div className="rc-skeleton rc-skeleton--card" />
        <div className="rc-skeleton" /><div className="rc-skeleton" /><div className="rc-skeleton" />
      </div>
    );
  }

  if (mine?.error) {
    const kind = mine.error.kind;
    return (
      <Missing text={ERRORS[kind] ?? ERRORS.offline}>
        {CAN_RETRY.includes(kind) && (
          <button type="button" className="rc-btn rc-btn--ghost" onClick={retry}>Spróbuj ponownie</button>
        )}
      </Missing>
    );
  }

  if (!recipe) {
    return <Missing text="Nie ma takiego przepisu. Link może być niepełny albo przepis został usunięty." />;
  }

  return (
    <div className="rc">
      <section className="rc-panel">
        <RecipeDetail
          key={recipe.id}
          base={recipe}
          pantry={available}
          list={shopping.items}
          onBack={back}
          onAddToList={shopping.addRows}
          favorite={favorites.isFavorite(recipe.id)}
          onToggleFavorite={favorites.toggle}
          onUpdateFavorite={favorites.update}
        />
      </section>
    </div>
  );
}

function Missing({ text, children }) {
  return (
    <div className="rc">
      <section className="rc-empty rc-missing" role="alert">
        <p>{text}</p>
        {children}
        <Link to="/przepisy" className="rc-btn rc-btn--primary">Wróć do propozycji</Link>
      </section>
    </div>
  );
}

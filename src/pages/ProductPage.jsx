import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePantry } from '../features/spizarnia';
import { fetchByBarcode, toPantryItem } from '../features/baza';
import ProductDetail from '../features/baza/components/ProductDetail.jsx';
import '../features/baza/baza.css';

const ERRORS = {
  offline: 'Nie udało się połączyć z Open Food Facts. Sprawdź internet.',
  timeout: 'Open Food Facts nie odpowiada. Spróbuj za chwilę.',
  http: 'Open Food Facts zwróciło błąd. Spróbuj za chwilę.',
};

const EMPTY_RESULT = { kod: null, product: null, error: '' };

// Strona /produkt/:kod: szczegóły produktu po kodzie kreskowym, do udostępnienia linkiem
export default function ProductPage() {
  const { kod = '' } = useParams();
  const valid = /^\d{8,14}$/.test(kod);
  const { addItem } = usePantry();
  const [result, setResult] = useState(EMPTY_RESULT);
  const [attempt, setAttempt] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!valid) return undefined;
    const ctrl = new AbortController();
    fetchByBarcode(kod, { signal: ctrl.signal })
      .then((product) => setResult({ kod, product, error: '' }))
      .catch((err) => {
        if (!ctrl.signal.aborted) setResult({ kod, product: null, error: ERRORS[err.kind] ?? ERRORS.offline });
      });
    return () => ctrl.abort();
  }, [kod, valid, attempt]);

  // czyścimy stary błąd, żeby przy ponownej próbie było widać wczytywanie
  const retry = () => {
    setResult(EMPTY_RESULT);
    setAttempt((n) => n + 1);
  };

  // wynik dotyczy innego kodu = jeszcze się wczytuje (bez setState na starcie efektu)
  const loading = valid && result.kod !== kod;

  if (!valid) return <Message text={`„${kod}” to nie jest kod kreskowy (8–14 cyfr).`} />;
  if (loading) return <div className="pd-skeleton" aria-busy="true" aria-label="Wczytywanie produktu" />;
  if (result.error) {
    return (
      <Message text={result.error}>
        <button type="button" className="pd-btn pd-btn--ghost" onClick={retry}>Spróbuj ponownie</button>
      </Message>
    );
  }
  if (!result.product) return <Message text={`Nie ma produktu o kodzie ${kod} w Open Food Facts.`} />;

  return (
    <section className="pd">
      <Link to="/spizarnia?zakladka=baza" className="pd-link">&larr; Wróć do wyszukiwarki</Link>
      <ProductDetail
        product={result.product}
        added={added}
        onAdd={(product, item) => {
          addItem(item ?? toPantryItem(product));
          setAdded(true);
        }}
      />
    </section>
  );
}

function Message({ text, children }) {
  return (
    <section className="page page--center">
      <p>{text}</p>
      {children}
      <Link to="/spizarnia?zakladka=baza" className="pd-btn pd-btn--primary">Szukaj w bazie</Link>
    </section>
  );
}

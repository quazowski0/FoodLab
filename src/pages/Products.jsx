import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePantry } from '../features/spizarnia';
import { searchProducts, toPantryItem, useCustomProducts } from '../features/baza';
import { searchBasic } from '../features/baza/basicProducts.js';
import { searchUsda } from '../features/baza/usda.js';
import { toForm } from '../features/baza/customProducts.js';
import { useRecentProducts } from '../features/baza/recentProducts.js';
import ProductRow from '../features/baza/components/ProductRow.jsx';
import ProductDetail from '../features/baza/components/ProductDetail.jsx';
import CompareTable from '../features/baza/components/CompareTable.jsx';
import ManualProductForm from '../features/baza/components/ManualProductForm.jsx';
import BarcodeLookup from '../features/baza/components/BarcodeLookup.jsx';
import RecentProducts from '../features/baza/components/RecentProducts.jsx';
import '../features/baza/baza.css';

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').trim();

const MAX_COMPARE = 3;

const ERRORS = {
  offline: 'Nie udało się połączyć z Open Food Facts. Sprawdź internet i spróbuj jeszcze raz.',
  timeout: 'Open Food Facts nie odpowiada. Spróbuj za chwilę.',
  http: 'Open Food Facts zwróciło błąd. Spróbuj za chwilę.',
};

// Część "Szukaj w bazie" na stronie /spizarnia (Michał): wyszukiwanie produktów, skaner kodu,
// ręczne dodawanie i przekazanie do spiżarni (z ilością i datą ważności).
// onShowPantry = przejście do listy "Moje produkty".
export default function Products({ onShowPantry }) {
  const { addItem } = usePantry();
  const custom = useCustomProducts();
  const recent = useRecentProducts();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState({ status: 'idle', term: '', results: [], error: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [fromRecent, setFromRecent] = useState(false); // szczegóły otwarte z listy "Ostatnio oglądane"
  const [added, setAdded] = useState(() => new Set());
  const [form, setForm] = useState({ open: false, n: 0, defaults: null, editId: null });
  // całe produkty, nie same id: porównanie zostaje po kolejnym wyszukiwaniu, gdy lista jest już inna
  const [compare, setCompare] = useState([]);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runSearch = useCallback(async (term) => {
    const q = term.trim();
    if (q.length < 2) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setSearch({ status: 'loading', term: q, results: [], usda: [], error: '' });
    setSelectedId(null);
    // Open Food Facts i USDA równolegle; błąd USDA nie przeszkadza (to tylko dodatkowe źródło)
    const [off, usda] = await Promise.allSettled([
      searchProducts(q, { signal: ctrl.signal }),
      searchUsda(q, { signal: ctrl.signal }),
    ]);
    if (ctrl.signal.aborted) return;
    const usdaResults = usda.status === 'fulfilled' ? usda.value : [];
    if (off.status === 'fulfilled') {
      setSearch({ status: 'done', term: q, results: off.value, usda: usdaResults, error: '' });
    } else {
      setSearch({ status: 'error', term: q, results: [], usda: usdaResults, error: ERRORS[off.reason?.kind] ?? ERRORS.offline });
    }
  }, []);

  // wyszukiwanie w trakcie pisania: 600 ms po ostatnim znaku, minimum 3 znaki
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || q === search.term) return undefined;
    const t = setTimeout(() => runSearch(q), 600);
    return () => clearTimeout(t); // kolejny znak kasuje poprzedni timer
  }, [query, search.term, runSearch]);

  const onSubmit = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  // własne produkty pasujące do wyszukiwania idą na górę listy
  const ownMatches = useMemo(() => {
    const q = norm(search.term);
    return q ? custom.items.filter((p) => norm(`${p.name} ${p.brand}`).includes(q)) : [];
  }, [custom.items, search.term]);
  // produkty podstawowe (owoce, warzywa...), których Open Food Facts zwykle nie ma
  const basicMatches = useMemo(() => searchBasic(search.term), [search.term]);
  const list = [...ownMatches, ...basicMatches, ...(search.usda ?? []), ...search.results];

  // własny produkt mógł zostać zmieniony po zapisaniu, więc bierzemy jego aktualną wersję
  const current = (p) => custom.items.find((c) => c.id === p.id) ?? p;
  const recentItems = recent.items.map(current);

  const selected = (fromRecent ? recentItems : [...list, ...custom.items]).find((p) => p.id === selectedId) ?? null;
  // szczegóły pokazujemy tylko w tym panelu, w którym jest wybrany produkt
  const inSearch = Boolean(selected) && !fromRecent && list.some((p) => p.id === selected.id);
  const inOwn = Boolean(selected) && !fromRecent && !inSearch && selected.source === 'reczne';

  const compared = compare.map(current);

  // otwiera szczegóły i zapisuje produkt w "Ostatnio oglądanych"
  const openProduct = (product, isRecent = false) => {
    setSelectedId(product.id);
    setFromRecent(isRecent);
    recent.add(product);
  };

  const clearRecent = () => {
    recent.clear();
    if (fromRecent) setSelectedId(null);
  };

  // zaznacza albo odznacza produkt do porównania
  const toggleCompare = (product) =>
    setCompare((items) => {
      if (items.some((p) => p.id === product.id)) return items.filter((p) => p.id !== product.id);
      return items.length < MAX_COMPARE ? [...items, product] : items;
    });

  const addToPantry = (product, pantryItem) => {
    addItem(pantryItem ?? toPantryItem(product));
    setAdded((s) => new Set(s).add(product.id));
  };

  const showScanResult = (product) => {
    abortRef.current?.abort(); // trwające wyszukiwanie nie może nadpisać wyniku skanu
    setSearch({ status: 'done', term: product.barcode, results: [product], usda: [], error: '' });
    setQuery('');
    openProduct(product);
  };

  const openForm = (defaults = null, editId = null) => setForm((f) => ({ open: true, n: f.n + 1, defaults, editId }));

  const saveCustom = (product) => {
    if (form.editId) custom.update(form.editId, product);
    else custom.add(product);
    setForm((f) => ({ ...f, open: false, editId: null }));
    setSelectedId(form.editId ?? product.id);
    setFromRecent(false);
  };

  const removeCustom = (product) => {
    custom.remove(product.id);
    recent.remove(product.id);
    setCompare((items) => items.filter((p) => p.id !== product.id));
    // usunięto produkt, który był właśnie edytowany: zamykamy formularz, bo nie ma czego zapisać
    if (form.editId === product.id) setForm((f) => ({ ...f, open: false, editId: null }));
    if (selectedId === product.id) setSelectedId(null);
  };

  const { status } = search;
  const showResults = status === 'done' || status === 'error' || ownMatches.length > 0 || basicMatches.length > 0;

  return (
    <div className="pd">
      <section className="pd-panel" aria-labelledby="pd-search-title">
        <h2 className="pd-h2" id="pd-search-title">Wyszukiwarka</h2>
        <p className="pd-muted">
          Znajdź produkt po nazwie albo kodzie kreskowym i zobacz kalorie oraz makroskładniki na 100 g. Czego nie ma w bazie, dodasz sam.
        </p>
        <form className="pd-search" onSubmit={onSubmit} role="search">
          <input
            className="pd-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="np. jogurt naturalny, płatki owsiane"
            aria-label="Nazwa produktu"
            autoComplete="off"
          />
          <button type="submit" className="pd-btn pd-btn--primary" disabled={status === 'loading' || query.trim().length < 2}>
            {status === 'loading' ? 'Szukam...' : 'Szukaj'}
          </button>
        </form>
        <BarcodeLookup onResult={showScanResult} onMissing={(code) => openForm({ barcode: code })} />

        {recentItems.length > 0 && (
          <RecentProducts products={recentItems} selectedId={fromRecent ? selectedId : null} onSelect={(p) => openProduct(p, true)} onClear={clearRecent}>
            {fromRecent && selected && (
              <ProductDetail
                key={JSON.stringify(selected)}
                product={selected}
                added={added.has(selected.id)}
                onAdd={addToPantry} onShowPantry={onShowPantry}
                onCompleteManually={(p) => openForm({ name: p.name, brand: p.brand, barcode: p.barcode })}
                onClose={() => setSelectedId(null)}
              />
            )}
          </RecentProducts>
        )}

        {status === 'loading' && (
          <ul className="pd-list" aria-busy="true" aria-label="Wczytywanie wyników">
            {[0, 1, 2, 3].map((i) => <li key={i} className="pd-skeleton" />)}
          </ul>
        )}

        {status === 'error' && (
          <div className={`pd-notice ${list.length ? 'pd-notice--warn' : 'pd-notice--error'}`} role="alert">
            <span>{list.length ? 'Open Food Facts chwilowo nie odpowiada, więc pokazujemy wyniki z pozostałych źródeł.' : search.error}</span>
            <button type="button" className="pd-btn pd-btn--ghost pd-btn--sm" onClick={() => runSearch(search.term)}>Spróbuj ponownie</button>
          </div>
        )}

        {status !== 'loading' && showResults && (
          <div className={`pd-results ${inSearch ? 'has-detail' : ''}`}>
            <div className="pd-results__list">
              {list.length > 0 ? (
                <>
                  <p className="pd-muted pd-count">{list.length === 1 ? '1 wynik' : `${list.length} wyników`} dla „{search.term}”</p>
                  <ul className="pd-list">
                    {list.map((p) => {
                      const isCompared = compare.some((c) => c.id === p.id);
                      return (
                        <ProductRow key={p.id} product={p} selected={!fromRecent && p.id === selectedId} onSelect={() => openProduct(p)}
                          compared={isCompared} compareDisabled={!isCompared && compare.length >= MAX_COMPARE} onCompare={toggleCompare} />
                      );
                    })}
                  </ul>
                </>
              ) : (
                status === 'done' && (
                  <div className="pd-empty">
                    <p>Nie znaleziono produktu „{search.term}”.</p>
                    <button type="button" className="pd-btn pd-btn--ghost" onClick={() => openForm({ name: search.term })}>
                      Dodaj go ręcznie
                    </button>
                  </div>
                )
              )}
            </div>
            {inSearch && (
              <ProductDetail
                key={JSON.stringify(selected)} // po edycji karta wczytuje się z nowymi danymi
                product={selected}
                added={added.has(selected.id)}
                onAdd={addToPantry} onShowPantry={onShowPantry}
                onCompleteManually={(p) => openForm({ name: p.name, brand: p.brand, barcode: p.barcode })}
                onClose={() => setSelectedId(null)}
              />
            )}
          </div>
        )}

        {compared.length > 0 && (
          <CompareTable products={compared} max={MAX_COMPARE} onRemove={toggleCompare} onClear={() => setCompare([])} />
        )}

        {status === 'idle' && ownMatches.length === 0 && basicMatches.length === 0 && (
          <p className="pd-empty pd-empty--idle">Wpisz nazwę produktu albo zeskanuj kod, żeby zobaczyć wartości odżywcze.</p>
        )}
      </section>

      <section className="pd-panel" aria-labelledby="pd-own-title">
        <div className="pd-toolbar">
          <h2 className="pd-h2" id="pd-own-title">Własne produkty</h2>
          {!form.open && (
            <button type="button" className="pd-btn pd-btn--ghost" onClick={() => openForm()}>Dodaj produkt ręcznie</button>
          )}
        </div>
        {form.open && (
          <ManualProductForm key={form.n} defaults={form.defaults} onSave={saveCustom} onCancel={() => setForm((f) => ({ ...f, open: false }))} />
        )}
        {custom.items.length > 0 ? (
          <div className={`pd-results ${inOwn ? 'has-detail' : ''}`}>
            <ul className="pd-list">
              {custom.items.map((p) => (
                <ProductRow key={p.id} product={p} selected={!fromRecent && p.id === selectedId} onSelect={() => openProduct(p)}
                  onRemove={removeCustom} onEdit={(prod) => openForm(toForm(prod), prod.id)} />
              ))}
            </ul>
            {inOwn && (
              <ProductDetail key={JSON.stringify(selected)} product={selected} added={added.has(selected.id)} onAdd={addToPantry} onShowPantry={onShowPantry} onClose={() => setSelectedId(null)} />
            )}
          </div>
        ) : (
          !form.open && <p className="pd-empty pd-empty--idle">Nie dodano jeszcze żadnych własnych produktów. Zapisują się w tej przeglądarce.</p>
        )}
      </section>
    </div>
  );
}

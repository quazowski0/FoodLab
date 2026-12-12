const fmt = (n) => Number(n).toLocaleString('pl-PL', { maximumFractionDigits: 1 });

// "Ostatnio oglądane" pod wyszukiwarką. Kliknięcie otwiera szczegóły (children) pod listą.
export default function RecentProducts({ products, selectedId, onSelect, onClear, children }) {
  return (
    <section className="pd-recent" aria-labelledby="pd-recent-title">
      <div className="pd-toolbar">
        <h3 className="pd-recent__title" id="pd-recent-title">Ostatnio oglądane</h3>
        <button type="button" className="pd-btn pd-btn--ghost pd-btn--sm" onClick={onClear} aria-label="Wyczyść ostatnio oglądane">Wyczyść</button>
      </div>
      <ul className="pd-recent__list">
        {products.map((p) => (
          <li key={p.id}>
            <button type="button" className="pd-recent__item" aria-current={p.id === selectedId} onClick={() => onSelect(p)}>
              <span className="pd-recent__name">{p.name}</span>
              <small>{p.nutrition ? `${fmt(p.nutrition.kcal)} kcal` : 'brak danych'}</small>
            </button>
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

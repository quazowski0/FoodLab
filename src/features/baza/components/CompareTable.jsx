import { energyValue, useSettings } from '../../makro/settings.js';

const MACROS = [
  { key: 'protein', label: 'Białko' },
  { key: 'fat', label: 'Tłuszcz' },
  { key: 'carbs', label: 'Węglowodany' },
];

const fmt = (n) => Number(n).toLocaleString('pl-PL', { maximumFractionDigits: 1 });

// Porównanie 2-3 produktów: każdy produkt to kolumna, każda wartość odżywcza to wiersz
export default function CompareTable({ products, max, onRemove, onClear }) {
  const { energy } = useSettings(); // kcal albo kJ, zależnie od ustawień użytkownika

  const rows = [
    { key: 'kcal', label: 'Kalorie', show: (n) => `${energyValue(n.kcal, energy).toLocaleString('pl-PL')} ${energy}` },
    ...MACROS.map(({ key, label }) => ({ key, label, show: (n) => `${fmt(n[key])} g` })),
  ];

  return (
    <section className="pd-compare" aria-labelledby="pd-compare-title">
      <div className="pd-toolbar">
        <h3 className="pd-compare__title" id="pd-compare-title">Porównanie ({products.length} z {max})</h3>
        <button type="button" className="pd-btn pd-btn--ghost pd-btn--sm" onClick={onClear}>Wyczyść porównanie</button>
      </div>
      {products.length < 2 ? (
        <p className="pd-muted">Wybrano: {products[0].name}. Zaznacz jeszcze co najmniej jeden produkt, żeby zobaczyć tabelę.</p>
      ) : (
        <div className="pd-compare__scroll">
          <table className="pd-compare__table">
            <thead>
              <tr>
                <th scope="col">Na 100 g</th>
                {products.map((p) => (
                  <th key={p.id} scope="col">
                    <span className="pd-compare__name">{p.name}</span>
                    {p.brand && <small>{p.brand}</small>}
                    <button type="button" className="pd-link" onClick={() => onRemove(p)} aria-label={`Usuń z porównania: ${p.name}`}>Usuń</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.label}</th>
                  {products.map((p) => (
                    <td key={p.id}>{p.nutrition ? row.show(p.nutrition) : <small>brak danych</small>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

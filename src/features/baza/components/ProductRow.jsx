import Thumb from './Thumb.jsx';

const fmt = (n) => Number(n).toLocaleString('pl-PL', { maximumFractionDigits: 1 });

// Jeden wynik na liście wyników. Pole "Porównaj" jest tylko tam, gdzie przekazano onCompare.
export default function ProductRow({ product, selected, onSelect, onRemove, onEdit, compared = false, compareDisabled = false, onCompare }) {
  const n = product.nutrition;
  return (
    <li className="pd-row-wrap">
      <button type="button" className="pd-row" aria-current={selected} onClick={() => onSelect(product.id)}>
        <Thumb src={product.image} name={product.name} />
        <span className="pd-row__main">
          <span className="pd-row__name">{product.name}</span>
          <span className="pd-row__meta">
            {product.brand && <span>{product.brand}</span>}
            {product.source === 'reczne' && <span className="pd-tag">Własny</span>}
            {product.source === 'podstawowe' && <span className="pd-tag">Podstawowy</span>}
            {product.source === 'usda' && <span className="pd-tag">USDA</span>}
          </span>
        </span>
        <span className="pd-row__kcal">
          {n ? (
            <>
              <b>{fmt(n.kcal)}</b> <small>kcal</small>
            </>
          ) : (
            <small>brak danych</small>
          )}
        </span>
      </button>
      {onCompare && (
        <label className="pd-compare-check" title={compareDisabled ? 'Możesz porównać najwyżej 3 produkty' : undefined}>
          <input type="checkbox" checked={compared} disabled={compareDisabled} onChange={() => onCompare(product)} aria-label={`Porównaj: ${product.name}`} />
          <span>Porównaj</span>
        </label>
      )}
      {onEdit && (
        <button type="button" className="pd-icon-btn" onClick={() => onEdit(product)} aria-label={`Edytuj: ${product.name}`} title="Edytuj">
          ✎
        </button>
      )}
      {onRemove && (
        <button type="button" className="pd-icon-btn pd-icon-btn--danger" onClick={() => onRemove(product)} aria-label={`Usuń: ${product.name}`} title="Usuń">
          ×
        </button>
      )}
    </li>
  );
}

import { Link } from 'react-router-dom';
import { formatAmount } from '../ingredients.js';
import ShoppingForm from './ShoppingForm.jsx';
import { canDecrease, canIncrease } from '../shoppingList.js';

// Lista zakupów: ręczne dopisywanie, zmiana ilości (− / +), odhaczanie kupionych, przeniesienie ich do spiżarni
export default function ShoppingList({ items, onAdd, onChangeAmount, onToggle, onRemove, onClear, onMoveToPantry, onRemoveChecked, moved }) {
  const checked = items.filter((x) => x.checked);
  const form = onAdd ? <ShoppingForm items={items} onAdd={onAdd} /> : null;

  if (!items.length) {
    return (
      <div className="rc-shop">
        {form}
        <div className="rc-empty">
          <p>Lista zakupów jest pusta.</p>
          <p className="rc-muted">Otwórz przepis i dodaj brakujące składniki jednym kliknięciem albo dopisz coś powyżej.</p>
          {moved > 0 && (
            <p className="rc-note rc-note--ok" role="status">
              Przeniesiono do spiżarni: {moved}. <Link to="/spizarnia" className="rc-link">Zobacz spiżarnię</Link>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rc-shop">
      {/* formularz na tej samej pozycji co przy pustej liście: React go nie przemontowuje i komunikat zostaje */}
      {form}
      <p className="rc-muted" aria-live="polite">
        {items.length - checked.length === 0 ? 'Wszystko kupione.' : `Do kupienia: ${items.length - checked.length} z ${items.length}`}
      </p>
      <ul className="rc-shop__list">
        {items.map((item) => (
          <li key={item.id} className={`rc-shop__item ${item.checked ? 'is-checked' : ''}`}>
            <label className="rc-shop__check">
              <input type="checkbox" checked={item.checked} onChange={() => onToggle(item.id)} />
              <span className="rc-shop__main">
                <span className="rc-shop__name">{item.name}</span>
                <span className="rc-muted">
                  {[formatAmount(item.amount, item.unit), item.recipes.join(', ')].filter(Boolean).join(' · ')}
                </span>
              </span>
            </label>
            {onChangeAmount && (
              <span className="rc-qty" role="group" aria-label={`Ilość: ${item.name}`}>
                <button type="button" onClick={() => onChangeAmount(item.id, -1)} disabled={!canDecrease(item)} aria-label={`Mniej: ${item.name}`}>−</button>
                <button type="button" onClick={() => onChangeAmount(item.id, 1)} disabled={!canIncrease(item)} aria-label={`Więcej: ${item.name}`}>+</button>
              </span>
            )}
            <button type="button" className="rc-icon-btn" onClick={() => onRemove(item.id)} aria-label={`Usuń z listy: ${item.name}`} title="Usuń">×</button>
          </li>
        ))}
      </ul>

      <div className="rc-shop__actions">
        <button type="button" className="rc-btn rc-btn--primary" onClick={onMoveToPantry} disabled={!checked.length}>
          Kupione do spiżarni{checked.length ? ` (${checked.length})` : ''}
        </button>
        <button type="button" className="rc-btn rc-btn--ghost" onClick={onRemoveChecked} disabled={!checked.length}>Usuń zaznaczone</button>
        <button type="button" className="rc-btn rc-btn--ghost" onClick={onClear}>Wyczyść listę</button>
      </div>
      {moved > 0 && (
        <p className="rc-note rc-note--ok" role="status">
          Przeniesiono do spiżarni: {moved}. <Link to="/spizarnia" className="rc-link">Zobacz spiżarnię</Link>
        </p>
      )}
    </div>
  );
}

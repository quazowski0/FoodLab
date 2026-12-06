import { useId, useRef, useState } from 'react';
import { MANUAL_UNITS, MAX_NAME, isOnList, validateManual } from '../shoppingList.js';

const UNIT_LABEL = { szt: 'szt.', opak: 'opak.' };
const EMPTY = { name: '', amount: '1', unit: 'szt' };

// Ręczne dopisywanie do listy zakupów: rzeczy spoza przepisów (np. papier do pieczenia)
export default function ShoppingForm({ items, onAdd }) {
  const uid = useId();
  const nameRef = useRef(null);
  const amountRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined })); // błąd znika, gdy użytkownik poprawia pole
    setStatus('');
  };

  const submit = (e) => {
    e.preventDefault();
    const { errors: found, entry } = validateManual(form);
    setErrors(found);
    if (!entry) {
      (found.name ? nameRef : amountRef).current?.focus();
      return;
    }
    const merged = isOnList(items, entry);
    onAdd(entry);
    setStatus(merged ? `${entry.name}: zwiększono ilość na liście.` : `Dodano do listy: ${entry.name}.`);
    setForm((f) => ({ ...EMPTY, unit: f.unit }));
    nameRef.current?.focus();
  };

  const err = (key) => (errors[key] ? `${uid}-${key}-err` : undefined);

  return (
    <form className="rc-add" onSubmit={submit} noValidate aria-labelledby={`${uid}-title`}>
      <h3 className="rc-add__title" id={`${uid}-title`}>Dopisz do listy</h3>
      <div className="rc-add__fields">
        <label className="rc-field rc-field--name">
          <span className="rc-field__label">Produkt</span>
          <input
            ref={nameRef}
            className="rc-input"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="np. papier do pieczenia"
            maxLength={MAX_NAME}
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={err('name')}
          />
          {errors.name && <span className="rc-field__error" id={err('name')}>{errors.name}</span>}
        </label>

        <label className="rc-field">
          <span className="rc-field__label">Ilość</span>
          <input
            ref={amountRef}
            className="rc-input"
            inputMode="decimal"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={err('amount')}
          />
          {errors.amount && <span className="rc-field__error" id={err('amount')}>{errors.amount}</span>}
        </label>

        <label className="rc-field">
          <span className="rc-field__label">Jednostka</span>
          <select className="rc-input" value={form.unit} onChange={(e) => set('unit', e.target.value)}>
            {MANUAL_UNITS.map((u) => (
              <option key={u} value={u}>{UNIT_LABEL[u] ?? u}</option>
            ))}
          </select>
        </label>

        <button type="submit" className="rc-btn rc-btn--primary rc-add__btn">Dodaj</button>
      </div>
      {status && <p className="rc-note rc-note--ok" role="status">{status}</p>}
    </form>
  );
}

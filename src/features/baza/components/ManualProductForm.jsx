import { useId, useState } from 'react';
import { buildCustomProduct, validateCustomProduct } from '../customProducts.js';

const EMPTY = { name: '', brand: '', barcode: '', kcal: '', protein: '', fat: '', carbs: '' };
const MACRO_KEYS = ['protein', 'fat', 'carbs'];

// Ręczne dodanie produktu, którego nie ma w Open Food Facts (wartości na 100 g)
export default function ManualProductForm({ defaults, onSave, onCancel }) {
  const uid = useId();
  const [form, setForm] = useState(() => ({ ...EMPTY, ...defaults }));
  const [submitted, setSubmitted] = useState(false);
  // błędy pokazujemy od pierwszej próby zapisu, potem zmieniają się na bieżąco w trakcie poprawiania
  const errors = submitted ? validateCustomProduct(form) : {};
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const { errors: found, product } = buildCustomProduct(form);
    if (found) {
      setSubmitted(true);
      // kursor trafia do pierwszego błędnego pola; suma makro nie ma własnego pola, więc zaczynamy od białka
      const first = Object.keys(found)[0];
      e.currentTarget.elements.namedItem(first === 'macros' ? 'protein' : first)?.focus();
      return;
    }
    onSave(product);
    setForm(EMPTY);
    setSubmitted(false);
  };

  // wspólne atrybuty pola: wartość, oznaczenie błędu i powiązanie z komunikatem
  const inputProps = (key) => {
    const sumError = MACRO_KEYS.includes(key) && errors.macros;
    const ids = [errors[key] && `${uid}-${key}-error`, sumError && `${uid}-macros-error`].filter(Boolean);
    return {
      id: `${uid}-${key}`,
      name: key,
      className: 'pd-input',
      value: form[key],
      onChange: (e) => set(key, e.target.value),
      'aria-invalid': ids.length > 0,
      'aria-describedby': ids.join(' ') || undefined,
    };
  };

  const label = (key, text) => <label className="pd-field__label" htmlFor={`${uid}-${key}`}>{text}</label>;
  const message = (key) => errors[key] && <p className="pd-field__error" id={`${uid}-${key}-error`} role="alert">{errors[key]}</p>;

  const num = (key, text, unit) => (
    <div className="pd-field">
      {label(key, text)}
      <span className="pd-input-unit">
        <input {...inputProps(key)} inputMode="decimal" placeholder="0" />
        <span>{unit}</span>
      </span>
      {message(key)}
    </div>
  );

  return (
    <form className="pd-form" onSubmit={submit} noValidate>
      <div className="pd-form__grid">
        <div className="pd-field pd-field--wide">
          {label('name', 'Nazwa produktu')}
          <input {...inputProps('name')} placeholder="np. Domowy hummus" maxLength={80} autoComplete="off" />
          {message('name')}
        </div>
        <div className="pd-field">
          {label('brand', 'Marka (opcjonalnie)')}
          <input {...inputProps('brand')} maxLength={40} autoComplete="off" />
        </div>
        <div className="pd-field">
          {label('barcode', 'Kod kreskowy (opcjonalnie)')}
          <input {...inputProps('barcode')} inputMode="numeric" onChange={(e) => set('barcode', e.target.value.replace(/\D/g, ''))} maxLength={14} />
          {message('barcode')}
        </div>
      </div>

      <fieldset className="pd-fieldset">
        <legend>Wartości odżywcze na 100 g (opcjonalnie)</legend>
        <div className="pd-form__nums">
          {num('kcal', 'Kalorie', 'kcal')}
          {num('protein', 'Białko', 'g')}
          {num('fat', 'Tłuszcze', 'g')}
          {num('carbs', 'Węglowodany', 'g')}
        </div>
        {message('macros')}
      </fieldset>

      <div className="pd-form__actions">
        {onCancel && <button type="button" className="pd-btn pd-btn--ghost" onClick={onCancel}>Anuluj</button>}
        <button type="submit" className="pd-btn pd-btn--primary">Zapisz produkt</button>
      </div>
    </form>
  );
}

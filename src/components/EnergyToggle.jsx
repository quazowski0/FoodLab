import { useSettings } from '../features/makro/settings.js';

// Przełącznik kcal / kJ w górnym pasku, obok motywu. Zmienia jednostkę w całej aplikacji.
export default function EnergyToggle() {
  const { energy, set } = useSettings();
  const next = energy === 'kJ' ? 'kcal' : 'kJ';

  return (
    <button
      type="button"
      className="energy-toggle"
      onClick={() => set('energy', next)}
      aria-label={`Pokazuj energię w ${next}`}
      title={`Przełącz na ${next}`}
    >
      {energy}
    </button>
  );
}

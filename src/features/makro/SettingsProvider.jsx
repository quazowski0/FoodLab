import { useCallback, useEffect, useMemo } from 'react';
import { ENERGY_UNITS, SettingsContext, THEMES } from './settings.js';
import { useLocalStorage } from './storage.js';

const STORAGE_KEY = 'foodlab.ustawienia';
const OLD_THEME_KEY = 'foodlab-theme'; // tu motyw był zapisany, zanim trafił do ustawień

// Pierwsze uruchomienie: motyw ze starego klucza, a jak go nie ma, z ustawień systemu
function startSettings() {
  let theme = null;
  try {
    theme = localStorage.getItem(OLD_THEME_KEY);
  } catch {
    // localStorage może być zablokowany (tryb prywatny)
  }
  if (!THEMES.includes(theme)) {
    theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return { theme, energy: 'kcal' };
}

// Ze schowka mogą przyjść stare albo ręcznie zmienione dane, więc nieznane wartości zastępujemy domyślnymi
const clean = (s) => ({
  theme: THEMES.includes(s?.theme) ? s.theme : 'light',
  energy: ENERGY_UNITS.includes(s?.energy) ? s.energy : 'kcal',
});

// Globalny stan ustawień. Owija całą aplikację w src/App.jsx.
export default function SettingsProvider({ children }) {
  const [stored, setStored] = useLocalStorage(STORAGE_KEY, startSettings);
  const settings = useMemo(() => clean(stored), [stored]);

  // motyw ustawiamy na <html data-theme="...">, z tego korzystają zmienne CSS
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    // pasek przeglądarki na telefonie w kolorze tła wybranego trybu
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.removeAttribute('media');
      meta.setAttribute('content', settings.theme === 'dark' ? '#121311' : '#e9e6df');
    });
  }, [settings.theme]);

  // set('theme', 'dark') albo set('energy', 'kJ'); useCallback, żeby funkcja się nie zmieniała przy każdym renderze
  const set = useCallback((key, value) => setStored((s) => ({ ...clean(s), [key]: value })), [setStored]);

  // useMemo: nowy obiekt tylko gdy zmieni się ustawienie, inaczej każdy render odświeżałby wszystkie komponenty z useSettings()
  const value = useMemo(() => ({ ...settings, set }), [settings, set]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

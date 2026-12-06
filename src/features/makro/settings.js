import { createContext, useContext } from 'react';

// Ustawienia widoczne w całej aplikacji: motyw i jednostka energii.
// Stan trzyma <SettingsProvider> (SettingsProvider.jsx), komponenty czytają go przez useSettings().
export const SettingsContext = createContext(null);

export const THEMES = ['light', 'dark'];
export const ENERGY_UNITS = ['kcal', 'kJ'];

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings() musi być użyty wewnątrz <SettingsProvider> (patrz src/App.jsx).');
  return ctx;
}

// 1 kcal = 4,184 kJ. W danych zawsze trzymamy kcal, przeliczamy dopiero przy wyświetlaniu.
export const KJ_PER_KCAL = 4.184;

// Sama liczba w wybranej jednostce, zaokrąglona, np. energyValue(500, 'kJ') -> 2092
export const energyValue = (kcal, unit) => Math.round(unit === 'kJ' ? kcal * KJ_PER_KCAL : kcal);

// Liczba z jednostką, np. formatEnergy(500, 'kJ') -> "2 092 kJ"
export const formatEnergy = (kcal, unit) =>
  `${energyValue(kcal, unit).toLocaleString('pl-PL')} ${unit === 'kJ' ? 'kJ' : 'kcal'}`;

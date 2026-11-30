// Poziom trudności przepisu liczony z trzech sygnałów ze Spoonacular.
// Każdy sygnał daje 0, 1 albo 2 punkty; suma 0-1 = łatwe, 2-3 = średnie, 4+ = trudne.
// Wartość skrajna w jednym sygnale (np. 5 godzin albo 25 składników) daje od razu
// EXTREME_POINTS, więc przepis jest trudny niezależnie od pozostałych sygnałów.
export const DIFFICULTY_THRESHOLDS = {
  time: [20, 45, 120], // readyInMinutes: łatwe / średnie / powyżej = skrajne
  ingredients: [6, 10, 20], // liczba składników
  steps: [5, 10, 15], // liczba kroków instrukcji
};

const HARD_FROM = 4;
const EXTREME_POINTS = HARD_FROM;

export const DIFFICULTY_LABELS = { easy: 'Łatwe', mid: 'Średnie', hard: 'Trudne' };
export const DIFFICULTY_LEVELS = ['easy', 'mid', 'hard'];

const points = (value, [low, high, extreme]) =>
  value > extreme ? EXTREME_POINTS : value <= low ? 0 : value <= high ? 1 : 2;

export function getDifficulty(recipe) {
  const time = points(recipe.readyInMinutes, DIFFICULTY_THRESHOLDS.time);
  const ingredients = points(recipe.ingredientsCount, DIFFICULTY_THRESHOLDS.ingredients);
  const steps = points(recipe.stepsCount, DIFFICULTY_THRESHOLDS.steps);
  const total = time + ingredients + steps;
  const level = total >= HARD_FROM ? 'hard' : total >= 2 ? 'mid' : 'easy';
  return { level, total, time, ingredients, steps };
}

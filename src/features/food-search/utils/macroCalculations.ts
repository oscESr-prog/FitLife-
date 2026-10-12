import { MacroNutrients } from '../../../types/food';

/**
 * Rounds a number to a specific number of decimal places.
 */
export function roundToDecimals(value: number, decimals: number = 1): number {
  if (isNaN(value) || !isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculates proportional macronutrients for a given weight in grams,
 * based on standard reference values per 100g.
 */
export function calculateMacrosForServing(
  macrosPer100g: MacroNutrients,
  grams: number
): MacroNutrients {
  const safeGrams = Math.max(0, isNaN(grams) ? 0 : grams);
  const ratio = safeGrams / 100;

  return {
    calories: roundToDecimals(macrosPer100g.calories * ratio, 0),
    proteinG: roundToDecimals(macrosPer100g.proteinG * ratio, 1),
    carbsG: roundToDecimals(macrosPer100g.carbsG * ratio, 1),
    fatG: roundToDecimals(macrosPer100g.fatG * ratio, 1),
  };
}

/**
 * Aggregates a list of items with macronutrients into total daily sums.
 */
export function sumMacroNutrients(
  items: Array<{ calories: number; proteinG: number; carbsG: number; fatG: number }>
): MacroNutrients {
  return items.reduce<MacroNutrients>(
    (acc, item) => ({
      calories: roundToDecimals(acc.calories + (item.calories || 0), 0),
      proteinG: roundToDecimals(acc.proteinG + (item.proteinG || 0), 1),
      carbsG: roundToDecimals(acc.carbsG + (item.carbsG || 0), 1),
      fatG: roundToDecimals(acc.fatG + (item.fatG || 0), 1),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}

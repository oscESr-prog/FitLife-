export type Nom051SealId =
  | 'EXCESO_CALORIAS'
  | 'EXCESO_AZUCARES'
  | 'EXCESO_GRASAS_SATURADAS'
  | 'EXCESO_SODIO';

export interface Nom051Seal {
  id: Nom051SealId;
  line1: string;
  line2: string;
  reason: string;
}

export interface NutrientsPer100 {
  calories: number;
  protein: number;
  carbs: number;
  sugars: number;
  fat: number;
  satFat: number;
  fiber: number;
  sodiumMg: number;
  isLiquid?: boolean;
}

export interface ScaledNutrients {
  grams: number;
  calories: number;
  kilojoules: number;
  protein: number;
  carbs: number;
  sugars: number;
  fat: number;
  satFat: number;
  fiber: number;
  sodiumMg: number;
}

/**
 * Calcula los sellos de advertencia inspirados en la norma mexicana NOM-051-SCFI/SSA1
 * por cada 100 g (sólidos) o 100 ml (líquidos).
 */
export function calculateNom051Seals(n: NutrientsPer100): Nom051Seal[] {
  const seals: Nom051Seal[] = [];
  const isLiquid = Boolean(n.isLiquid);
  const kcal = Math.max(0, n.calories);

  // 1. Exceso Calorías: >= 275 kcal/100g sólidos | >= 70 kcal/100ml líquidos
  const calThreshold = isLiquid ? 70 : 275;
  if (kcal >= calThreshold) {
    seals.push({
      id: 'EXCESO_CALORIAS',
      line1: 'EXCESO',
      line2: 'CALORÍAS',
      reason: `${Math.round(kcal)} kcal por 100 ${isLiquid ? 'ml' : 'g'} (umbral ≥ ${calThreshold} kcal)`,
    });
  }

  // 2. Exceso Azúcares: >= 10% del total de energía proveniente de azúcares
  const sugarKcal = Math.max(0, n.sugars) * 4;
  if (n.sugars > 0 && kcal > 0 && sugarKcal / kcal >= 0.1) {
    const pct = Math.round((sugarKcal / kcal) * 100);
    seals.push({
      id: 'EXCESO_AZUCARES',
      line1: 'EXCESO',
      line2: 'AZÚCARES',
      reason: `${n.sugars} g (${pct}% de la energía total; umbral ≥ 10%)`,
    });
  }

  // 3. Exceso Grasas Saturadas: >= 10% del total de energía proveniente de grasas saturadas
  const satFatKcal = Math.max(0, n.satFat) * 9;
  if (n.satFat > 0 && kcal > 0 && satFatKcal / kcal >= 0.1) {
    const pct = Math.round((satFatKcal / kcal) * 100);
    seals.push({
      id: 'EXCESO_GRASAS_SATURADAS',
      line1: 'EXCESO',
      line2: 'GRASAS SATURADAS',
      reason: `${n.satFat} g (${pct}% de la energía total; umbral ≥ 10%)`,
    });
  }

  // 4. Exceso Sodio: >= 300 mg/100g sólidos; líquidos sin calorías >= 45 mg o calóricos >= 300 mg
  const sodiumThreshold = isLiquid && kcal < 10 ? 45 : 300;
  if (n.sodiumMg >= sodiumThreshold) {
    seals.push({
      id: 'EXCESO_SODIO',
      line1: 'EXCESO',
      line2: 'SODIO',
      reason: `${Math.round(n.sodiumMg)} mg por 100 ${isLiquid ? 'ml' : 'g'} (umbral ≥ ${sodiumThreshold} mg)`,
    });
  }

  return seals;
}

export function scaleNutrients(per100: NutrientsPer100, grams: number): ScaledNutrients {
  const safeGrams = Math.max(0, grams);
  const factor = safeGrams / 100;
  const round1 = (v: number) => Math.round(v * 10) / 10;
  const calories = Math.round(per100.calories * factor);

  return {
    grams: Math.round(safeGrams),
    calories,
    kilojoules: Math.round(calories * 4.184),
    protein: round1(per100.protein * factor),
    carbs: round1(per100.carbs * factor),
    sugars: round1(per100.sugars * factor),
    fat: round1(per100.fat * factor),
    satFat: round1(per100.satFat * factor),
    fiber: round1(per100.fiber * factor),
    sodiumMg: Math.round(per100.sodiumMg * factor),
  };
}

export interface CartNutritionSummary {
  totalPriceMxn: number;
  totalWeightG: number;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  costPer100gProteinMxn: number | null;
  calorieCoverageDays: number;
  proteinCoverageDays: number;
}

export function calculateCartCoverage(
  items: {
    packageWeightG: number;
    units: number;
    estimatedPriceMxn: number;
    calories100g: number;
    protein100g: number;
    carbs100g: number;
    fat100g: number;
  }[],
  dailyCalorieGoal: number,
  dailyProteinGoal: number
): CartNutritionSummary {
  let totalPriceMxn = 0;
  let totalWeightG = 0;
  let totalCalories = 0;
  let totalProteinG = 0;
  let totalCarbsG = 0;
  let totalFatG = 0;

  for (const item of items) {
    const qty = Math.max(0, item.units);
    const weight = item.packageWeightG * qty;
    const factor = weight / 100;
    totalPriceMxn += item.estimatedPriceMxn * qty;
    totalWeightG += weight;
    totalCalories += item.calories100g * factor;
    totalProteinG += item.protein100g * factor;
    totalCarbsG += item.carbs100g * factor;
    totalFatG += item.fat100g * factor;
  }

  const costPer100gProteinMxn =
    totalProteinG > 0 ? Math.round((totalPriceMxn / (totalProteinG / 100)) * 100) / 100 : null;

  const calGoal = Math.max(1000, dailyCalorieGoal || 2000);
  const protGoal = Math.max(40, dailyProteinGoal || 150);

  return {
    totalPriceMxn: Math.round(totalPriceMxn * 100) / 100,
    totalWeightG: Math.round(totalWeightG),
    totalCalories: Math.round(totalCalories),
    totalProteinG: Math.round(totalProteinG * 10) / 10,
    totalCarbsG: Math.round(totalCarbsG * 10) / 10,
    totalFatG: Math.round(totalFatG * 10) / 10,
    costPer100gProteinMxn,
    calorieCoverageDays: Math.round((totalCalories / calGoal) * 10) / 10,
    proteinCoverageDays: Math.round((totalProteinG / protGoal) * 10) / 10,
  };
}

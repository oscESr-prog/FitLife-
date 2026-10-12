export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high';
export type FitnessGoal = 'cut' | 'maintain' | 'bulk';

export interface UserBiometrics {
  gender: Gender;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: ActivityLevel;
  fitness_goal: FitnessGoal;
}

export interface NutritionGoals {
  daily_calorie_goal: number;
  daily_protein_goal: number;
  daily_carbs_goal: number;
  daily_fats_goal: number;
}

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

export const GOAL_MULTIPLIERS: Record<FitnessGoal, number> = {
  cut: 0.8,      // -20%
  maintain: 1.0, // 0%
  bulk: 1.15,    // +15%
};

/**
 * Calculates daily caloric requirements and macronutrient breakdown
 * based on the Mifflin-St Jeor formula and fitness objectives.
 *
 * @param data UserBiometrics (gender, age, height, weight, activity level, fitness goal)
 * @returns NutritionGoals with integer rounded targets for calories, protein, carbs and fats.
 */
export function calculateNutritionTargets(data: UserBiometrics): NutritionGoals {
  const { gender, age, height_cm, weight_kg, activity_level, fitness_goal } = data;

  const safeWeight = Math.max(1, weight_kg || 0);
  const safeHeight = Math.max(1, height_cm || 0);
  const safeAge = Math.max(1, age || 0);

  // 1. Tasa Metabólica Basal (TMB / BMR) con Mifflin-St Jeor
  const baseBMR = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  const bmr = gender === 'male' ? baseBMR + 5 : baseBMR - 161;

  // 2. Gasto Energético Total Diario (TDEE - Mantenimiento)
  const activityFactor = ACTIVITY_MULTIPLIERS[activity_level] || 1.2;
  const tdee = bmr * activityFactor;

  // 3. Ajuste según objetivo (Cut / Maintain / Bulk)
  const goalFactor = GOAL_MULTIPLIERS[fitness_goal] || 1.0;
  const dailyCalories = Math.max(1000, tdee * goalFactor);

  // 4. Reparto de macronutrientes:
  // - Proteínas: 2.0g por kg de peso (4 kcal/g)
  const proteinGrams = 2.0 * safeWeight;
  const proteinCalories = proteinGrams * 4;

  // - Grasas: 0.9g por kg de peso (9 kcal/g)
  const fatGrams = 0.9 * safeWeight;
  const fatCalories = fatGrams * 9;

  // - Carbohidratos: Restante calórico dividido por 4 kcal/g
  const remainingCaloriesForCarbs = Math.max(0, dailyCalories - proteinCalories - fatCalories);
  const carbsGrams = remainingCaloriesForCarbs / 4;

  return {
    daily_calorie_goal: Math.round(dailyCalories),
    daily_protein_goal: Math.round(proteinGrams),
    daily_carbs_goal: Math.round(carbsGrams),
    daily_fats_goal: Math.round(fatGrams),
  };
}

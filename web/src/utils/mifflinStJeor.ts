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
  cut: 0.8,
  maintain: 1.0,
  bulk: 1.15,
};

export function calculateBMR(
  gender: Gender,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const safeWeight = Math.max(1, weightKg || 0);
  const safeHeight = Math.max(1, heightCm || 0);
  const safeAge = Math.max(1, age || 0);
  const base = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  return gender === 'male' ? base + 5 : base - 161;
}

export function calculateTDEE(data: Pick<UserBiometrics, 'gender' | 'age' | 'height_cm' | 'weight_kg' | 'activity_level'>): number {
  const bmr = calculateBMR(data.gender, data.weight_kg, data.height_cm, data.age);
  const multiplier = ACTIVITY_MULTIPLIERS[data.activity_level] ?? 1.2;
  return Math.round(bmr * multiplier);
}

export function calculateNutritionTargets(data: UserBiometrics): NutritionGoals {
  const safeWeight = Math.max(1, data.weight_kg || 0);
  const tdee = calculateTDEE(data);
  const goalFactor = GOAL_MULTIPLIERS[data.fitness_goal] ?? 1.0;
  const dailyCalories = Math.max(1000, tdee * goalFactor);

  const proteinGrams = 2.0 * safeWeight;
  const fatGrams = 0.9 * safeWeight;
  const remainingForCarbs = Math.max(0, dailyCalories - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = remainingForCarbs / 4;

  return {
    daily_calorie_goal: Math.round(dailyCalories),
    daily_protein_goal: Math.round(proteinGrams),
    daily_carbs_goal: Math.round(carbsGrams),
    daily_fats_goal: Math.round(fatGrams),
  };
}

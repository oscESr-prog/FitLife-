export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MacroNutrients {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface FoodSearchResult {
  externalId: string;
  name: string;
  brand?: string;
  servingSizeG: number; // Porción estándar o de referencia (habitualmente 100g)
  macrosPer100g: MacroNutrients;
}

// Sprint 1 Snapshot Entity
export interface FoodLogEntry {
  id: string;
  userId: string;
  name: string;
  brand?: string | null;
  externalFoodId?: string | null;
  mealType: MealType;
  servingSizeG: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedDate: string; // YYYY-MM-DD
  consumedAt: string; // ISO String
  createdAt: string;
}

export interface CreateFoodLogInput {
  name: string;
  brand?: string;
  externalFoodId?: string;
  mealType: MealType;
  servingSizeG: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedDate: string; // YYYY-MM-DD
}

export interface DailyNutritionTotals extends MacroNutrients {
  totalItems: number;
}

// ==============================================================================
// SPRINT 2: DOMAIN MODELS (Normalized meals & meal_items + Profile Goals)
// ==============================================================================

export interface MealItem {
  id: string;
  mealId: string;
  name: string;
  brand?: string | null;
  quantity: number; // Gramos o cantidad
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
}

export interface MealWithItems {
  id: string;
  userId: string;
  date: string;
  type: MealType;
  items: MealItem[];
  totalCalories: number;
}

export interface ProfileGoals {
  calorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
}

export interface DailySummaryData {
  date: string;
  profileGoals: ProfileGoals;
  totals: MacroNutrients;
  meals: Record<MealType, MealItem[]>;
  totalItems: number;
}

export interface AddMealItemInput {
  mealType: MealType;
  date: string;
  name: string;
  brand?: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

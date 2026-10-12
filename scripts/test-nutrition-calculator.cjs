// Test suite for Mifflin-St Jeor Nutrition Calculator
function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Test failed: ${message}`);
    process.exit(1);
  }
  console.log(`✅ Passed: ${message}`);
}

console.log('--- Corriendo Pruebas del Motor de Cálculo Nutricional ---');

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
};

const GOAL_MULTIPLIERS = {
  cut: 0.8,
  maintain: 1.0,
  bulk: 1.15,
};

function calculateNutritionTargets(data) {
  const { gender, age, height_cm, weight_kg, activity_level, fitness_goal } = data;
  const safeWeight = Math.max(1, weight_kg || 0);
  const safeHeight = Math.max(1, height_cm || 0);
  const safeAge = Math.max(1, age || 0);

  // 1. BMR
  const baseBMR = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  const bmr = gender === 'male' ? baseBMR + 5 : baseBMR - 161;

  // 2. TDEE
  const activityFactor = ACTIVITY_MULTIPLIERS[activity_level] || 1.2;
  const tdee = bmr * activityFactor;

  // 3. Goal
  const goalFactor = GOAL_MULTIPLIERS[fitness_goal] || 1.0;
  const dailyCalories = Math.max(1000, tdee * goalFactor);

  // 4. Macros
  const proteinGrams = 2.0 * safeWeight;
  const proteinCalories = proteinGrams * 4;

  const fatGrams = 0.9 * safeWeight;
  const fatCalories = fatGrams * 9;

  const remainingCaloriesForCarbs = Math.max(0, dailyCalories - proteinCalories - fatCalories);
  const carbsGrams = remainingCaloriesForCarbs / 4;

  return {
    daily_calorie_goal: Math.round(dailyCalories),
    daily_protein_goal: Math.round(proteinGrams),
    daily_carbs_goal: Math.round(carbsGrams),
    daily_fats_goal: Math.round(fatGrams),
  };
}

// Caso 1: Hombre 80kg, 180cm, 25 años, moderado, cut (-20%)
const maleCut = calculateNutritionTargets({
  gender: 'male',
  age: 25,
  height_cm: 180,
  weight_kg: 80,
  activity_level: 'moderate',
  fitness_goal: 'cut',
});

// BMR = 1805, TDEE = 2797.75, Cut = 2238 kcal
assert(maleCut.daily_calorie_goal === 2238, `Male cut calories expected 2238, got ${maleCut.daily_calorie_goal}`);
assert(maleCut.daily_protein_goal === 160, `Male cut protein expected 160, got ${maleCut.daily_protein_goal}`);
assert(maleCut.daily_fats_goal === 72, `Male cut fats expected 72, got ${maleCut.daily_fats_goal}`);
assert(maleCut.daily_carbs_goal === 238, `Male cut carbs expected 238, got ${maleCut.daily_carbs_goal}`);

// Caso 2: Mujer 60kg, 165cm, 30 años, ligera, maintain (0%)
const femaleMaintain = calculateNutritionTargets({
  gender: 'female',
  age: 30,
  height_cm: 165,
  weight_kg: 60,
  activity_level: 'light',
  fitness_goal: 'maintain',
});

// BMR = 1320.25, TDEE = 1815.34, Maintain = 1815 kcal
assert(femaleMaintain.daily_calorie_goal === 1815, `Female maintain calories expected 1815, got ${femaleMaintain.daily_calorie_goal}`);
assert(femaleMaintain.daily_protein_goal === 120, `Female maintain protein expected 120, got ${femaleMaintain.daily_protein_goal}`);
assert(femaleMaintain.daily_fats_goal === 54, `Female maintain fats expected 54, got ${femaleMaintain.daily_fats_goal}`);
assert(femaleMaintain.daily_carbs_goal === 212, `Female maintain carbs expected 212, got ${femaleMaintain.daily_carbs_goal}`);

// Caso 3: Hombre 75kg, 175cm, 22 años, alto, bulk (+15%)
const maleBulk = calculateNutritionTargets({
  gender: 'male',
  age: 22,
  height_cm: 175,
  weight_kg: 75,
  activity_level: 'high',
  fitness_goal: 'bulk',
});

// BMR = 1738.75, TDEE = 2999.34, Bulk = 3449 kcal
assert(maleBulk.daily_calorie_goal === 3449, `Male bulk calories expected 3449, got ${maleBulk.daily_calorie_goal}`);
assert(maleBulk.daily_protein_goal === 150, `Male bulk protein expected 150, got ${maleBulk.daily_protein_goal}`);
assert(maleBulk.daily_fats_goal === 68, `Male bulk fats expected 68, got ${maleBulk.daily_fats_goal}`);
assert(maleBulk.daily_carbs_goal === 560, `Male bulk carbs expected 560, got ${maleBulk.daily_carbs_goal}`);

// Validar que todos los valores son enteros (sin decimales)
[maleCut, femaleMaintain, maleBulk].forEach((target, index) => {
  assert(Number.isInteger(target.daily_calorie_goal), `Test ${index} calories is integer`);
  assert(Number.isInteger(target.daily_protein_goal), `Test ${index} protein is integer`);
  assert(Number.isInteger(target.daily_carbs_goal), `Test ${index} carbs is integer`);
  assert(Number.isInteger(target.daily_fats_goal), `Test ${index} fats is integer`);
});

console.log('\n🎉 ¡Todas las pruebas del Motor de Cálculo Nutricional pasaron con éxito!');

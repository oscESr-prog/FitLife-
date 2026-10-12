// Test suite for Sprint 2 logic
function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Test failed: ${message}`);
    process.exit(1);
  }
  console.log(`✅ Passed: ${message}`);
}

console.log('--- Corriendo Pruebas Unitarias del Sprint 2 ---');

function roundToDecimals(value, decimals = 1) {
  if (isNaN(value) || !isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function calculateUpdatedMacros(current, newQty) {
  if (newQty <= 0) throw new Error('Porción inválida');
  const oldQty = current.quantity;
  const ratio = newQty / oldQty;

  return {
    quantity: newQty,
    calories: Math.max(0, roundToDecimals(current.calories * ratio, 0)),
    protein: Math.max(0, roundToDecimals(current.protein * ratio, 1)),
    carbs: Math.max(0, roundToDecimals(current.carbs * ratio, 1)),
    fat: Math.max(0, roundToDecimals(current.fat * ratio, 1)),
  };
}

const originalItem = {
  id: 'item-1',
  name: 'Avena con Proteína',
  quantity: 100,
  calories: 375,
  protein: 24.5,
  carbs: 58.2,
  fat: 7.1,
};

// Test recalculation for 150g (1.5x)
const updated150g = calculateUpdatedMacros(originalItem, 150);
assert(updated150g.calories === 563, `150g calories expected 563, got ${updated150g.calories}`);
assert(updated150g.protein === 36.8, `150g protein expected 36.8, got ${updated150g.protein}`);
assert(updated150g.carbs === 87.3, `150g carbs expected 87.3, got ${updated150g.carbs}`);
assert(updated150g.fat === 10.6, `150g fat expected 10.6, got ${updated150g.fat}`);

// Test recalculation for 50g (0.5x)
const updated50g = calculateUpdatedMacros(originalItem, 50);
assert(updated50g.calories === 188, `50g calories expected 188, got ${updated50g.calories}`);
assert(updated50g.protein === 12.3, `50g protein expected 12.3, got ${updated50g.protein}`);
assert(updated50g.carbs === 29.1, `50g carbs expected 29.1, got ${updated50g.carbs}`);
assert(updated50g.fat === 3.6, `50g fat expected 3.6, got ${updated50g.fat}`);

// 2. Test MacroProgressBar visual clamp and percentage calculations
function getProgressBarMetrics(current, goal) {
  const safeGoal = goal > 0 ? goal : 1;
  const rawPercentage = (current / safeGoal) * 100;
  const percentage = Math.round(rawPercentage);
  const isOverGoal = percentage > 100;
  const clampedWidth = Math.min(100, Math.max(0, percentage));

  return { percentage, isOverGoal, clampedWidth };
}

// Normal case: 1400 / 2000 kcal
const metricsNormal = getProgressBarMetrics(1400, 2000);
assert(metricsNormal.percentage === 70, 'Normal percentage is 70%');
assert(metricsNormal.clampedWidth === 70, 'Clamped width is 70%');
assert(!metricsNormal.isOverGoal, 'Not over goal');

// Exceeded case: 2400 / 2000 kcal (120%)
const metricsOver = getProgressBarMetrics(2400, 2000);
assert(metricsOver.percentage === 120, 'Over goal percentage is 120%');
assert(metricsOver.clampedWidth === 100, 'Clamped width stays at 100% to avoid visual overflow');
assert(metricsOver.isOverGoal, 'Correctly flagged as over goal');

// Zero division protection
const metricsZeroGoal = getProgressBarMetrics(50, 0);
assert(Number.isFinite(metricsZeroGoal.percentage), 'Zero goal returns finite percentage without NaN');

// 3. Test cascading parent deletion rule simulation
function simulateDeleteMealItem(db, itemId) {
  const item = db.meal_items.find((i) => i.id === itemId);
  if (!item) throw new Error('Item not found');

  const mealId = item.meal_id;

  // Delete item
  db.meal_items = db.meal_items.filter((i) => i.id !== itemId);

  // Check remaining items for this meal
  const remaining = db.meal_items.filter((i) => i.meal_id === mealId);
  if (remaining.length === 0) {
    db.meals = db.meals.filter((m) => m.id !== mealId);
  }
}

const mockDb = {
  meals: [
    { id: 'meal-1', type: 'breakfast' },
    { id: 'meal-2', type: 'lunch' },
  ],
  meal_items: [
    { id: 'item-a', meal_id: 'meal-1', name: 'Huevo' },
    { id: 'item-b', meal_id: 'meal-1', name: 'Pan tostado' },
    { id: 'item-c', meal_id: 'meal-2', name: 'Pollo' },
  ],
};

// Delete item-a (meal-1 still has item-b, so meal-1 must NOT be deleted)
simulateDeleteMealItem(mockDb, 'item-a');
assert(mockDb.meal_items.length === 2, 'Item-a removed from meal_items');
assert(mockDb.meals.find((m) => m.id === 'meal-1') !== undefined, 'Meal-1 persists because item-b remains');

// Delete item-b (meal-1 has 0 items remaining, so meal-1 MUST be deleted)
simulateDeleteMealItem(mockDb, 'item-b');
assert(mockDb.meal_items.length === 1, 'Item-b removed from meal_items');
assert(mockDb.meals.find((m) => m.id === 'meal-1') === undefined, 'Meal-1 deleted automatically when empty');

// Meal-2 still exists
assert(mockDb.meals.find((m) => m.id === 'meal-2') !== undefined, 'Meal-2 unaffected');

console.log('\n🎉 ¡Todas las pruebas unitarias del Sprint 2 pasaron con éxito!');

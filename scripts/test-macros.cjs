// Test runner for nutritional calculation formulas
function roundToDecimals(value, decimals = 1) {
  if (isNaN(value) || !isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function calculateMacrosForServing(macrosPer100g, grams) {
  const safeGrams = Math.max(0, isNaN(grams) ? 0 : grams);
  const ratio = safeGrams / 100;

  return {
    calories: roundToDecimals(macrosPer100g.calories * ratio, 0),
    proteinG: roundToDecimals(macrosPer100g.proteinG * ratio, 1),
    carbsG: roundToDecimals(macrosPer100g.carbsG * ratio, 1),
    fatG: roundToDecimals(macrosPer100g.fatG * ratio, 1),
  };
}

function sumMacroNutrients(items) {
  return items.reduce(
    (acc, item) => ({
      calories: roundToDecimals(acc.calories + (item.calories || 0), 0),
      proteinG: roundToDecimals(acc.proteinG + (item.proteinG || 0), 1),
      carbsG: roundToDecimals(acc.carbsG + (item.carbsG || 0), 1),
      fatG: roundToDecimals(acc.fatG + (item.fatG || 0), 1),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Test failed: ${message}`);
    process.exit(1);
  }
  console.log(`✅ Passed: ${message}`);
}

console.log('--- Corriendo Pruebas de Recálculo de Macronutrientes ---');

const base100g = {
  calories: 389,
  proteinG: 16.9,
  carbsG: 66.3,
  fatG: 6.9,
};

// 1. Base 100g
const res100g = calculateMacrosForServing(base100g, 100);
assert(res100g.calories === 389, '100g calories match base');
assert(res100g.proteinG === 16.9, '100g protein matches base');
assert(res100g.carbsG === 66.3, '100g carbs match base');
assert(res100g.fatG === 6.9, '100g fat matches base');

// 2. 250g serving
const res250g = calculateMacrosForServing(base100g, 250);
assert(res250g.calories === 973, `250g calories expected 973, got ${res250g.calories}`);
assert(res250g.proteinG === 42.3, `250g protein expected 42.3, got ${res250g.proteinG}`);
assert(res250g.carbsG === 165.8, `250g carbs expected 165.8, got ${res250g.carbsG}`);
assert(res250g.fatG === 17.3, `250g fat expected 17.3, got ${res250g.fatG}`);

// 3. Edge cases
const res0g = calculateMacrosForServing(base100g, 0);
assert(res0g.calories === 0 && res0g.proteinG === 0, '0g serving yields 0');

const resNeg = calculateMacrosForServing(base100g, -100);
assert(resNeg.calories === 0 && resNeg.proteinG === 0, 'Negative grams safely treated as 0');

// 4. Aggregations
const items = [
  { calories: 250, proteinG: 15.5, carbsG: 30.2, fatG: 5.1 },
  { calories: 400, proteinG: 25.0, carbsG: 45.0, fatG: 12.4 },
  { calories: 150, proteinG: 5.2, carbsG: 20.1, fatG: 3.0 },
];
const totals = sumMacroNutrients(items);
assert(totals.calories === 800, `Aggregated calories expected 800, got ${totals.calories}`);
assert(totals.proteinG === 45.7, `Aggregated protein expected 45.7, got ${totals.proteinG}`);
assert(totals.carbsG === 95.3, `Aggregated carbs expected 95.3, got ${totals.carbsG}`);
assert(totals.fatG === 20.5, `Aggregated fat expected 20.5, got ${totals.fatG}`);

console.log('\n🎉 ¡Todas las pruebas unitarias pasaron con éxito!');

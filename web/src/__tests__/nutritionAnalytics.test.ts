import { describe, expect, it } from 'vitest';
import { calculateNutritionTargets, calculateTDEE } from '../utils/mifflinStJeor';
import {
  buildDailySeries,
  calculateNutritionalScore,
  computePredictions,
  computeTopFoods,
  computeWeightedLinearRegression,
  type HistoricalMealItem,
  type WeightLogPoint,
} from '../utils/nutritionAnalytics';
import { DEMO_PROFILE } from '../stores/useAuthStore';

describe('Mifflin-St Jeor & Nutrition Analytics Engine', () => {
  it('calculates TDEE and targets identically to FitLife+ mobile', () => {
    const goals = calculateNutritionTargets({
      gender: 'male',
      age: 28,
      height_cm: 180,
      weight_kg: 80,
      activity_level: 'moderate',
      fitness_goal: 'cut',
    });
    // BMR = 10*80 + 6.25*180 - 5*28 + 5 = 1790; TDEE = 2774.5 -> 2775; cut 0.8 = 2220
    expect(goals.daily_protein_goal).toBe(160);
    expect(goals.daily_fats_goal).toBe(72);
    expect(goals.daily_calorie_goal).toBeGreaterThan(2100);
  });

  it('scores an ideal adherent day as Excelente (>= 90 pts) across 4 pillars', () => {
    const items: HistoricalMealItem[] = [
      { id: '1', meal_id: 'm1', date: '2026-11-20', mealType: 'breakfast', name: 'Avena', brand: null, quantity: 80, calories: 700, protein: 52, carbs: 74, fat: 22 },
      { id: '2', meal_id: 'm2', date: '2026-11-20', mealType: 'lunch', name: 'Pollo', brand: null, quantity: 200, calories: 750, protein: 58, carbs: 75, fat: 24 },
      { id: '3', meal_id: 'm3', date: '2026-11-20', mealType: 'dinner', name: 'Atún', brand: null, quantity: 150, calories: 700, protein: 48, carbs: 73, fat: 24 },
    ];
    const daily = buildDailySeries(items, '2026-11-20', '2026-11-20', DEMO_PROFILE);
    const score = calculateNutritionalScore(daily, DEMO_PROFILE);

    expect(score.total).toBeGreaterThanOrEqual(95);
    expect(score.tier).toBe('Excelente');
    expect(score.pillars).toHaveLength(4);
    expect(score.pillars.reduce((a, p) => a + p.maxScore, 0)).toBe(100);
  });

  it('activates calibration state when fewer than 3 logged days exist', () => {
    const items: HistoricalMealItem[] = [
      { id: '1', meal_id: 'm1', date: '2026-11-20', mealType: 'lunch', name: 'Pollo', brand: null, quantity: 200, calories: 1900, protein: 140, carbs: 180, fat: 60 },
      { id: '2', meal_id: 'm2', date: '2026-11-21', mealType: 'lunch', name: 'Pollo', brand: null, quantity: 200, calories: 2000, protein: 150, carbs: 190, fat: 65 },
    ];
    const daily = buildDailySeries(items, '2026-11-18', '2026-11-21', DEMO_PROFILE);
    const pred = computePredictions(daily, [], DEMO_PROFILE);

    expect(pred.calibrating).toBe(true);
    expect(pred.loggedDays).toBe(2);
    expect(pred.minRequiredDays).toBe(3);
  });

  it('computes energetic 14/30/60d projections and weighted linear regression', () => {
    const items: HistoricalMealItem[] = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21'].map(
      (date, i) => ({
        id: `m-${i}`,
        meal_id: `meal-${i}`,
        date,
        mealType: 'lunch',
        name: 'Comida completa',
        brand: null,
        quantity: 500,
        calories: 2000,
        protein: 155,
        carbs: 200,
        fat: 65,
      })
    );
    const weights: WeightLogPoint[] = [
      { id: 'w1', logged_date: '2026-11-01', weight_kg: 80.0, source: 'mobile_sync' },
      { id: 'w2', logged_date: '2026-11-10', weight_kg: 79.2, source: 'web' },
      { id: 'w3', logged_date: '2026-11-21', weight_kg: 78.4, source: 'mobile_sync' },
    ];

    const daily = buildDailySeries(items, '2026-11-18', '2026-11-21', DEMO_PROFILE);
    const pred = computePredictions(daily, weights, DEMO_PROFILE, 74);

    expect(pred.calibrating).toBe(false);
    expect(pred.horizons).toHaveLength(3);
    const tdee = calculateTDEE(DEMO_PROFILE);
    const expected30dDelta = Math.round((((2000 - tdee) * 30) / 7700) * 100) / 100;
    expect(pred.horizons[1].energeticDeltaKg).toBe(expected30dDelta);
    expect(pred.regressionSlopeKgPerWeek).not.toBeNull();
    expect(pred.regressionSlopeKgPerWeek!).toBeLessThan(0);

    const reg = computeWeightedLinearRegression([
      { dayIndex: 0, weightKg: 80 },
      { dayIndex: 10, weightKg: 79 },
      { dayIndex: 20, weightKg: 78 },
    ]);
    expect(reg).not.toBeNull();
    expect(reg!.slopePerDay).toBeCloseTo(-0.1, 3);
  });

  it('normalizes names and ranks Top Foods across frequency, grams, calories, and protein', () => {
    const items: HistoricalMealItem[] = [
      { id: '1', meal_id: 'm1', date: '2026-11-20', mealType: 'lunch', name: 'Pechuga de Pollo', brand: null, quantity: 200, calories: 330, protein: 62, carbs: 0, fat: 7 },
      { id: '2', meal_id: 'm2', date: '2026-11-21', mealType: 'lunch', name: '  pechuga de pollo ', brand: null, quantity: 180, calories: 297, protein: 55.8, carbs: 0, fat: 6.5 },
      { id: '3', meal_id: 'm3', date: '2026-11-21', mealType: 'breakfast', name: 'Arroz blanco', brand: null, quantity: 600, calories: 780, protein: 16.2, carbs: 169, fat: 1.8 },
    ];

    const byFreq = computeTopFoods(items, 'frequency');
    expect(byFreq[0].name.toLowerCase()).toBe('pechuga de pollo');
    expect(byFreq[0].frequency).toBe(2);

    const byGrams = computeTopFoods(items, 'grams');
    expect(byGrams[0].name).toBe('Arroz blanco');

    const byProtein = computeTopFoods(items, 'protein');
    expect(byProtein[0].name.toLowerCase()).toBe('pechuga de pollo');
    expect(byProtein[0].totalProtein).toBeCloseTo(117.8, 1);
  });
});

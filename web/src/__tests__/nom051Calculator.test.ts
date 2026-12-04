import { describe, expect, it } from 'vitest';
import {
  calculateCartCoverage,
  calculateNom051Seals,
  scaleNutrients,
} from '../utils/nom051Calculator';

describe('NOM-051 Nutrition Label & Mexico Shopping Cart Math', () => {
  it('awards 0 seals to lean single-ingredient chicken breast', () => {
    const seals = calculateNom051Seals({
      calories: 120,
      protein: 22.5,
      carbs: 0,
      sugars: 0,
      fat: 2.6,
      satFat: 0.7,
      fiber: 0,
      sodiumMg: 65,
      isLiquid: false,
    });
    expect(seals).toHaveLength(0);
  });

  it('triggers EXCESO CALORÍAS, AZÚCARES, GRASAS SATURADAS and SODIO accurately', () => {
    const seals = calculateNom051Seals({
      calories: 450,
      protein: 6,
      carbs: 55,
      sugars: 25, // 100 kcal -> 22% >= 10%
      fat: 22,
      satFat: 10, // 90 kcal -> 20% >= 10%
      fiber: 1,
      sodiumMg: 520, // >= 300 mg
      isLiquid: false,
    });

    const ids = seals.map((s) => s.id);
    expect(ids).toContain('EXCESO_CALORIAS');
    expect(ids).toContain('EXCESO_AZUCARES');
    expect(ids).toContain('EXCESO_GRASAS_SATURADAS');
    expect(ids).toContain('EXCESO_SODIO');
  });

  it('scales nutrients proportionally and calculates kJ accurately', () => {
    const scaled = scaleNutrients(
      {
        calories: 120,
        protein: 22.5,
        carbs: 0,
        sugars: 0,
        fat: 2.6,
        satFat: 0.7,
        fiber: 0,
        sodiumMg: 65,
      },
      2500
    );
    expect(scaled.calories).toBe(3000);
    expect(scaled.kilojoules).toBe(Math.round(3000 * 4.184));
    expect(scaled.protein).toBe(562.5);
  });

  it('computes MXN budget, cost per 100g protein, and diet coverage days', () => {
    const summary = calculateCartCoverage(
      [
        {
          packageWeightG: 2500,
          units: 1,
          estimatedPriceMxn: 299,
          calories100g: 120,
          protein100g: 22.5,
          carbs100g: 0,
          fat100g: 2.6,
        },
        {
          packageWeightG: 1000,
          units: 1,
          estimatedPriceMxn: 40,
          calories100g: 389,
          protein100g: 16.9,
          carbs100g: 66.3,
          fat100g: 6.9,
        },
      ],
      2000,
      150
    );

    expect(summary.totalPriceMxn).toBe(339);
    expect(summary.totalProteinG).toBeCloseTo(731.5, 1);
    expect(summary.costPer100gProteinMxn).toBeCloseTo(46.34, 1);
    expect(summary.calorieCoverageDays).toBeCloseTo(3.4, 1);
    expect(summary.proteinCoverageDays).toBeCloseTo(4.9, 1);
  });
});

import { describe, expect, it } from 'vitest';
import {
  generateHealthyRecipe,
  UNHEALTHY_REJECTION_MESSAGE,
} from '../features/recipes/healthyRecipeService';
import { DEMO_PROFILE } from '../stores/useAuthStore';

describe('Healthy Recipe Generator & Strict Rejection Rules', () => {
  it('rejects unhealthy ultraprocessed combinations with the exact normalized Spanish message', async () => {
    const res = await generateHealthyRecipe(
      ['Refresco', 'Frituras', 'Tocino', 'Azúcar'],
      DEMO_PROFILE
    );
    expect(res.canCreateHealthyRecipe).toBe(false);
    if (!res.canCreateHealthyRecipe) {
      expect(res.message).toBe('Ups... No puedo generar una combinación sana');
      expect(res.message).toBe(UNHEALTHY_REJECTION_MESSAGE);
      expect(res.suggestedHealthyAdditions.length).toBeGreaterThan(0);
    }
  });

  it('rejects non-edible items, single ingredients, condiments-only, and incoherent sweet-fish combos', async () => {
    const single = await generateHealthyRecipe(['Pollo'], DEMO_PROFILE);
    expect(single.canCreateHealthyRecipe).toBe(false);

    const nonEdible = await generateHealthyRecipe(['Pollo', 'Detergente', 'Arroz'], DEMO_PROFILE);
    expect(nonEdible.canCreateHealthyRecipe).toBe(false);

    const condimentsOnly = await generateHealthyRecipe(['Sal', 'Aceite de oliva', 'Agua'], DEMO_PROFILE);
    expect(condimentsOnly.canCreateHealthyRecipe).toBe(false);

    const sweetFish = await generateHealthyRecipe(
      ['Atún en agua', 'Proteína Whey', 'Fresas', 'Chocolate'],
      DEMO_PROFILE
    );
    expect(sweetFish.canCreateHealthyRecipe).toBe(false);
    if (!sweetFish.canCreateHealthyRecipe) {
      expect(sweetFish.message).toBe('Ups... No puedo generar una combinación sana');
    }
  });

  it('generates a complete savory healthy recipe with accurate positive macros', async () => {
    const res = await generateHealthyRecipe(
      ['Pechuga de pollo', 'Arroz blanco o integral', 'Brócoli', 'Aguacate Hass'],
      DEMO_PROFILE
    );
    expect(res.canCreateHealthyRecipe).toBe(true);
    if (res.canCreateHealthyRecipe) {
      expect(res.recipe.title.length).toBeGreaterThan(5);
      expect(res.recipe.ingredients).toHaveLength(4);
      expect(res.recipe.steps.length).toBeGreaterThanOrEqual(3);
      expect(res.recipe.macrosPerServing.calories).toBeGreaterThan(250);
      expect(res.recipe.macrosPerServing.protein).toBeGreaterThan(30);
    }
  });

  it('generates a healthy sweet bowl recipe when given yogurt, oats, and fruit', async () => {
    const res = await generateHealthyRecipe(
      ['Yogur griego 0% sin azúcar', 'Avena en hojuelas', 'Fresas o arándanos', 'Plátano maduro'],
      DEMO_PROFILE,
      { calories: 420, protein: 32, carbs: 45, fat: 12 }
    );
    expect(res.canCreateHealthyRecipe).toBe(true);
    if (res.canCreateHealthyRecipe) {
      expect(res.recipe.title).toContain('Bowl Proteico');
      expect(res.recipe.macrosPerServing.protein).toBeGreaterThan(15);
      expect(res.recipe.goalAlignment).toContain('420 kcal');
    }
  });
});

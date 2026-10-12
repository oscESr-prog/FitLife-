import { FoodSearchResult } from '../../../types/food';
import {
  NutritionServiceAdapter,
  OpenFoodFactsProduct,
  OpenFoodFactsSearchResponse,
} from '../types';

export class OpenFoodFactsAdapter implements NutritionServiceAdapter {
  private baseUrl = 'https://world.openfoodfacts.org/cgi/search.pl';

  async searchFoods(query: string): Promise<FoodSearchResult[]> {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      return [];
    }

    const searchUrl = new URL(this.baseUrl);
    searchUrl.searchParams.set('search_terms', trimmed);
    searchUrl.searchParams.set('search_simple', '1');
    searchUrl.searchParams.set('action', 'process');
    searchUrl.searchParams.set('json', '1');
    searchUrl.searchParams.set('page_size', '25');
    searchUrl.searchParams.set(
      'fields',
      'code,product_name,product_name_es,brands,serving_size,nutriments'
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(searchUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent': 'FitLifePlusMobileApp/1.0 (contact@fitlifeplus.app)',
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`OpenFoodFacts error: HTTP ${response.status}`);
      }

      const data: OpenFoodFactsSearchResponse = await response.json();

      if (!data.products || !Array.isArray(data.products)) {
        return [];
      }

      return data.products
        .map(this.mapProductToSearchResult)
        .filter((item): item is FoodSearchResult => item !== null);
    } catch (error) {
      clearTimeout(timeoutId);
      console.warn('[OpenFoodFactsAdapter] Search failed:', error);
      throw error;
    }
  }

  private mapProductToSearchResult(
    product: OpenFoodFactsProduct
  ): FoodSearchResult | null {
    const name = product.product_name_es || product.product_name;
    if (!name || !name.trim()) {
      return null;
    }

    const nutriments = product.nutriments || {};

    // Energy: check kcal_100g, then fallback to energy_100g (kJ) converted to kcal
    let calories = nutriments['energy-kcal_100g'] ?? nutriments['energy-kcal'];
    if (calories === undefined && nutriments['energy_100g']) {
      calories = nutriments['energy_100g'] / 4.184;
    }
    calories = Math.max(0, Math.round(calories || 0));

    const protein = Math.max(
      0,
      Math.round((nutriments.proteins_100g ?? nutriments.proteins ?? 0) * 10) / 10
    );
    const carbs = Math.max(
      0,
      Math.round((nutriments.carbohydrates_100g ?? nutriments.carbohydrates ?? 0) * 10) / 10
    );
    const fat = Math.max(
      0,
      Math.round((nutriments.fat_100g ?? nutriments.fat ?? 0) * 10) / 10
    );

    // Filter out items that have zero data on all 4 macros
    if (calories === 0 && protein === 0 && carbs === 0 && fat === 0) {
      return null;
    }

    return {
      externalId: product.code || Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      brand: product.brands ? product.brands.trim() : undefined,
      servingSizeG: 100, // Standard baseline per 100g
      macrosPer100g: {
        calories,
        proteinG: protein,
        carbsG: carbs,
        fatG: fat,
      },
    };
  }
}

export const nutritionAdapter: NutritionServiceAdapter = new OpenFoodFactsAdapter();

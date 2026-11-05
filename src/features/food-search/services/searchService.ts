import { FoodSearchResult } from '../../../types/food';
import { verifiedNutritionAdapter } from '../../../api/nutrition/adapters/VerifiedFoodsAdapter';

export const searchService = {
  async search(query: string): Promise<FoodSearchResult[]> {
    return verifiedNutritionAdapter.searchFoods(query);
  },

  getPopular(category?: string): FoodSearchResult[] {
    return verifiedNutritionAdapter.getPopularFoods(category);
  },

  getCategories(): string[] {
    return verifiedNutritionAdapter.getCategories();
  },
};

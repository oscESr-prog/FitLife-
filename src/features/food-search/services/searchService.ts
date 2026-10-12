import { FoodSearchResult } from '../../../types/food';
import { nutritionAdapter } from '../../../api/nutrition/adapters/OpenFoodFactsAdapter';

export const searchService = {
  async search(query: string): Promise<FoodSearchResult[]> {
    return nutritionAdapter.searchFoods(query);
  },
};

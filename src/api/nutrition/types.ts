import { FoodSearchResult } from '../../types/food';

export interface OpenFoodFactsNutriments {
  'energy-kcal_100g'?: number;
  'energy-kcal'?: number;
  'energy_100g'?: number; // kJ
  proteins_100g?: number;
  proteins?: number;
  carbohydrates_100g?: number;
  carbohydrates?: number;
  fat_100g?: number;
  fat?: number;
}

export interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: OpenFoodFactsNutriments;
}

export interface OpenFoodFactsSearchResponse {
  count: number;
  page: number;
  page_size: number;
  products: OpenFoodFactsProduct[];
}

export interface NutritionServiceAdapter {
  searchFoods(query: string): Promise<FoodSearchResult[]>;
}

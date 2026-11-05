import { FoodSearchResult } from '../../../types/food';
import { NutritionServiceAdapter } from '../types';
import { VERIFIED_FOODS, VerifiedFoodItem } from '../data/verifiedFoods';
import { supabase } from '../../supabase/client';

/**
 * Normaliza un texto quitando tildes, diacríticos y pasándolo a minúsculas.
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export class VerifiedFoodsAdapter implements NutritionServiceAdapter {
  /**
   * Búsqueda inteligente de alimentos verificados con ordenamiento por relevancia.
   */
  async searchFoods(query: string): Promise<FoodSearchResult[]> {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      return this.getPopularFoods();
    }

    const normalizedQuery = normalizeText(trimmed);
    const queryWords = normalizedQuery.split(/\s+/).filter(Boolean);

    // 1. Puntuación y filtrado en catálogo verificado local
    const scoredMatches: { item: VerifiedFoodItem; score: number }[] = [];

    for (const food of VERIFIED_FOODS) {
      const normalizedName = normalizeText(food.name);
      const normalizedCategory = normalizeText(food.category);
      const normalizedKeywords = food.keywords.map(normalizeText);

      let score = 0;

      // Coincidencia exacta
      if (normalizedName === normalizedQuery) {
        score += 100;
      } else if (normalizedName.startsWith(normalizedQuery)) {
        score += 80;
      }

      // Comprobar palabras del query
      let allWordsMatch = true;
      for (const word of queryWords) {
        const inName = normalizedName.includes(word);
        const inKeywords = normalizedKeywords.some((k) => k.includes(word) || word.includes(k));
        const inCategory = normalizedCategory.includes(word);

        if (inName || inKeywords || inCategory) {
          if (inName) score += 40;
          if (inKeywords) score += 30;
          if (inCategory) score += 15;

          // Bonificación si alguna palabra del nombre comienza con la palabra buscada
          const nameWords = normalizedName.split(/\s+/);
          if (nameWords.some((nw) => nw.startsWith(word))) {
            score += 25;
          }
        } else {
          allWordsMatch = false;
        }
      }

      if (score > 0 && allWordsMatch) {
        scoredMatches.push({ item: food, score });
      }
    }

    // Ordenar de mayor a menor relevancia
    scoredMatches.sort((a, b) => b.score - a.score);

    const localResults: FoodSearchResult[] = scoredMatches.map(({ item }) =>
      this.mapVerifiedFoodToSearchResult(item)
    );

    // 2. Consulta opcional a Supabase 'verified_foods' (si la tabla existe y está online)
    try {
      const { data: dbData } = await supabase
        .from('verified_foods')
        .select('*')
        .ilike('name', `%${trimmed}%`)
        .limit(20);

      if (dbData && dbData.length > 0) {
        const existingIds = new Set(localResults.map((r) => r.externalId));

        for (const row of dbData) {
          if (!existingIds.has(row.id)) {
            localResults.push({
              externalId: row.id,
              name: row.name,
              brand: row.brand || 'Verificado',
              servingSizeG: Number(row.serving_size_g) || 100,
              macrosPer100g: {
                calories: Number(row.calories) || 0,
                proteinG: Number(row.protein) || 0,
                carbsG: Number(row.carbs) || 0,
                fatG: Number(row.fat) || 0,
              },
            });
            existingIds.add(row.id);
          }
        }
      }
    } catch {
      // Si Supabase aún no tiene la tabla creada, el catálogo local resuelve al 100%
    }

    return localResults;
  }

  /**
   * Alimentos populares recomendados cuando el usuario recién abre el buscador.
   */
  getPopularFoods(category?: string): FoodSearchResult[] {
    let items = VERIFIED_FOODS;
    if (category && category !== 'Todos') {
      items = items.filter((f) => f.category === category);
    }

    return items.slice(0, 25).map((item) => this.mapVerifiedFoodToSearchResult(item));
  }

  /**
   * Retorna las categorías disponibles en el catálogo verificado.
   */
  getCategories(): string[] {
    const categories = new Set(VERIFIED_FOODS.map((f) => f.category));
    return ['Todos', ...Array.from(categories)];
  }

  private mapVerifiedFoodToSearchResult(item: VerifiedFoodItem): FoodSearchResult {
    return {
      externalId: item.id,
      name: item.name,
      brand: item.brand || item.category,
      servingSizeG: item.servingSizeG,
      macrosPer100g: {
        calories: item.calories,
        proteinG: item.proteinG,
        carbsG: item.carbsG,
        fatG: item.fatG,
      },
    };
  }
}

export const verifiedNutritionAdapter = new VerifiedFoodsAdapter();
export const nutritionAdapter: NutritionServiceAdapter = verifiedNutritionAdapter;

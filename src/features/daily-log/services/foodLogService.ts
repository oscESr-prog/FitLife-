import { supabase } from '../../../api/supabase/client';
import { CreateFoodLogInput, FoodLogEntry } from '../../../types/food';

export const foodLogService = {
  /**
   * Saves a new food log with numeric macro snapshots to Supabase.
   */
  async createFoodLog(userId: string, input: CreateFoodLogInput): Promise<FoodLogEntry> {
    const { data, error } = await supabase
      .from('food_logs')
      .insert({
        user_id: userId,
        name: input.name,
        brand: input.brand || null,
        external_food_id: input.externalFoodId || null,
        meal_type: input.mealType,
        serving_size_g: input.servingSizeG,
        calories: input.calories,
        protein_g: input.proteinG,
        carbs_g: input.carbsG,
        fat_g: input.fatG,
        logged_date: input.loggedDate,
      })
      .select()
      .single();

    if (error) {
      console.error('[foodLogService.createFoodLog] Supabase error:', error);
      throw error;
    }

    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      brand: data.brand,
      externalFoodId: data.external_food_id,
      mealType: data.meal_type,
      servingSizeG: Number(data.serving_size_g),
      calories: Number(data.calories),
      proteinG: Number(data.protein_g),
      carbsG: Number(data.carbs_g),
      fatG: Number(data.fat_g),
      loggedDate: data.logged_date,
      consumedAt: data.consumed_at,
      createdAt: data.created_at,
    };
  },

  /**
   * Fetches all food logs for a given user and date.
   */
  async getDailyFoodLogs(userId: string, date: string): Promise<FoodLogEntry[]> {
    const { data, error } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('logged_date', date)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[foodLogService.getDailyFoodLogs] Supabase error:', error);
      throw error;
    }

    return (data || []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      brand: row.brand,
      externalFoodId: row.external_food_id,
      mealType: row.meal_type,
      servingSizeG: Number(row.serving_size_g),
      calories: Number(row.calories),
      proteinG: Number(row.protein_g),
      carbsG: Number(row.carbs_g),
      fatG: Number(row.fat_g),
      loggedDate: row.logged_date,
      consumedAt: row.consumed_at,
      createdAt: row.created_at,
    }));
  },

  /**
   * Deletes a food log entry by id.
   */
  async deleteFoodLog(logId: string): Promise<void> {
    const { error } = await supabase
      .from('food_logs')
      .delete()
      .eq('id', logId);

    if (error) {
      console.error('[foodLogService.deleteFoodLog] Supabase error:', error);
      throw error;
    }
  },
};

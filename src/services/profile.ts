import { supabase } from '../api/supabase/client';
import { NutritionGoals, UserBiometrics } from '../utils/nutritionCalculator';

export interface UserProfileData {
  id: string;
  email: string;
  fullName?: string | null;
  gender?: 'male' | 'female' | null;
  age?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  activity_level?: string | null;
  fitness_goal?: string | null;
  calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
}

export const profileService = {
  /**
   * Obtiene el perfil del usuario autenticado en Supabase.
   */
  async getUserProfile(): Promise<UserProfileData | null> {
    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData?.session?.user?.id;

    if (!userId) {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData.user) return null;
      userId = authData.user.id;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('[profileService.getUserProfile] error:', error);
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      gender: data.gender,
      age: data.age,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      activity_level: data.activity_level,
      fitness_goal: data.fitness_goal,
      calorie_goal: data.daily_calorie_goal ?? data.calorie_goal ?? 2000,
      protein_goal: Number(data.daily_protein_goal ?? data.protein_goal) || 150,
      carbs_goal: Number(data.daily_carbs_goal ?? data.carbs_goal) || 250,
      fat_goal: Number(data.daily_fats_goal ?? data.fat_goal) || 70,
    };
  },

  /**
   * Actualiza el perfil con los datos biométricos y las metas calculadas.
   */
  async updateUserProfile(
    biometrics: UserBiometrics,
    goals: NutritionGoals
  ): Promise<UserProfileData> {
    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData?.session?.user?.id;

    if (!userId) {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData.user) {
        throw new Error('Usuario no autenticado.');
      }
      userId = authData.user.id;
    }

    const updatePayload = {
      gender: biometrics.gender,
      age: biometrics.age,
      height_cm: biometrics.height_cm,
      weight_kg: biometrics.weight_kg,
      activity_level: biometrics.activity_level,
      fitness_goal: biometrics.fitness_goal,
      // Sincronizamos ambas nomenclaturas para máxima compatibilidad
      calorie_goal: goals.daily_calorie_goal,
      protein_goal: goals.daily_protein_goal,
      carbs_goal: goals.daily_carbs_goal,
      fat_goal: goals.daily_fats_goal,
      daily_calorie_goal: goals.daily_calorie_goal,
      daily_protein_goal: goals.daily_protein_goal,
      daily_carbs_goal: goals.daily_carbs_goal,
      daily_fats_goal: goals.daily_fats_goal,
    };

    const { data, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) {
      console.error('[profileService.updateUserProfile] error:', error);
      throw error || new Error('No se pudo actualizar el perfil.');
    }

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      gender: data.gender,
      age: data.age,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      activity_level: data.activity_level,
      fitness_goal: data.fitness_goal,
      calorie_goal: data.daily_calorie_goal ?? data.calorie_goal ?? goals.daily_calorie_goal,
      protein_goal: Number(data.daily_protein_goal ?? data.protein_goal) || goals.daily_protein_goal,
      carbs_goal: Number(data.daily_carbs_goal ?? data.carbs_goal) || goals.daily_carbs_goal,
      fat_goal: Number(data.daily_fats_goal ?? data.fat_goal) || goals.daily_fats_goal,
    };
  },

  /**
   * Actualiza únicamente el peso del usuario en el perfil.
   */
  async updateWeight(newWeightKg: number): Promise<void> {
    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData?.session?.user?.id;

    if (!userId) {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData.user) throw new Error('Usuario no autenticado.');
      userId = authData.user.id;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ weight_kg: newWeightKg })
      .eq('id', userId);

    if (error) {
      console.error('[profileService.updateWeight] error:', error);
      throw error;
    }
  },
};

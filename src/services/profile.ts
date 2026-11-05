import { supabase } from '../api/supabase/client';
import { NutritionGoals, UserBiometrics } from '../utils/nutritionCalculator';
import { ExpoSecureStoreAdapter } from '../api/supabase/storage';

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

    // Cargar respaldo biométrico local
    let localBio: Partial<UserBiometrics> = {};
    try {
      const raw = await ExpoSecureStoreAdapter.getItem(`user_biometrics_${userId}`);
      if (raw) localBio = JSON.parse(raw);
    } catch {
      // Ignorar fallo de parseo
    }

    if (!data) return null;

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      gender: data.gender ?? localBio.gender ?? 'male',
      age: data.age ?? localBio.age ?? 25,
      height_cm: data.height_cm ?? localBio.height_cm ?? 175,
      weight_kg: data.weight_kg ?? localBio.weight_kg ?? 75.0,
      activity_level: data.activity_level ?? localBio.activity_level ?? 'moderate',
      fitness_goal: data.fitness_goal ?? localBio.fitness_goal ?? 'maintain',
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

    // 1. Guardar siempre localmente como respaldo inmediato
    try {
      await ExpoSecureStoreAdapter.setItem(
        `user_biometrics_${userId}`,
        JSON.stringify(biometrics)
      );
    } catch (e) {
      console.warn('[profileService.updateUserProfile] Error local store:', e);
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

    let { data, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select()
      .maybeSingle();

    // Fallback: Si faltan columnas extendidas en profiles en Supabase (error PGRST204 / 42703),
    // actualizar las metas nutricionales garantizadas en la base de datos
    if (
      error &&
      (error.code === 'PGRST204' ||
        error.code === '42703' ||
        error.message?.includes('schema cache') ||
        error.message?.includes('column'))
    ) {
      console.warn(
        '[profileService.updateUserProfile] Columnas biométricas no detectadas en Supabase. Actualizando metas base:',
        error.message
      );
      const safeGoalsPayload = {
        calorie_goal: goals.daily_calorie_goal,
        protein_goal: goals.daily_protein_goal,
        carbs_goal: goals.daily_carbs_goal,
        fat_goal: goals.daily_fats_goal,
      };
      const res = await supabase
        .from('profiles')
        .update(safeGoalsPayload)
        .eq('id', userId)
        .select()
        .maybeSingle();
      data = res.data;
      error = res.error;
    }

    if (error) {
      console.error('[profileService.updateUserProfile] error:', error);
      throw error;
    }

    return {
      id: data?.id || userId,
      email: data?.email || '',
      fullName: data?.full_name || null,
      gender: biometrics.gender,
      age: biometrics.age,
      height_cm: biometrics.height_cm,
      weight_kg: biometrics.weight_kg,
      activity_level: biometrics.activity_level,
      fitness_goal: biometrics.fitness_goal,
      calorie_goal: goals.daily_calorie_goal,
      protein_goal: goals.daily_protein_goal,
      carbs_goal: goals.daily_carbs_goal,
      fat_goal: goals.daily_fats_goal,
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

    // 1. Guardar localmente de inmediato para garantizar persistencia y reactividad en la app
    try {
      const raw = await ExpoSecureStoreAdapter.getItem(`user_biometrics_${userId}`);
      const bio = raw ? JSON.parse(raw) : {};
      bio.weight_kg = newWeightKg;
      await ExpoSecureStoreAdapter.setItem(
        `user_biometrics_${userId}`,
        JSON.stringify(bio)
      );
    } catch (e) {
      console.warn('[profileService.updateWeight] Error saving locally:', e);
    }

    // 2. Intentar actualizar en Supabase si la columna existe
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ weight_kg: newWeightKg })
        .eq('id', userId);

      if (error) {
        // Si la columna weight_kg no existe aún en Supabase (PGRST204 / 42703),
        // se maneja elegantemente ya que quedó guardado en el almacenamiento local seguro.
        if (
          error.code === 'PGRST204' ||
          error.code === '42703' ||
          error.message?.includes('schema cache') ||
          error.message?.includes('weight_kg')
        ) {
          console.warn(
            '[profileService.updateWeight] Columna weight_kg ausente en Supabase. Peso persistido localmente:',
            error.message
          );
          return;
        }
        throw error;
      }
    } catch (err: any) {
      if (
        err?.code === 'PGRST204' ||
        err?.code === '42703' ||
        err?.message?.includes('schema cache') ||
        err?.message?.includes('weight_kg')
      ) {
        console.warn(
          '[profileService.updateWeight] Columna weight_kg ausente en Supabase. Peso persistido localmente.'
        );
        return;
      }
      throw err;
    }
  },
};

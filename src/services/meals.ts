import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../api/supabase/client';
import {
  AddMealItemInput,
  DailySummaryData,
  MealItem,
  MealType,
  ProfileGoals,
} from '../types/food';
import { useSessionStore } from '../stores/useSessionStore';
import { roundToDecimals } from '../features/food-search/utils/macroCalculations';

// ==============================================================================
// SERVICIOS CRUD DIRECTOS CON SUPABASE
// ==============================================================================

export const mealsService = {
  /**
   * Consulta el resumen diario del usuario: metas del perfil, comidas y alimentos del día.
   */
  async getDailySummary(date: string): Promise<DailySummaryData> {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      throw new Error('Usuario no autenticado.');
    }
    const userId = authData.user.id;

    // 1. Obtener objetivos nutricionales del perfil (con valores por defecto seguros)
    const { data: profile } = await supabase
      .from('profiles')
      .select('calorie_goal, protein_goal, carbs_goal, fat_goal')
      .eq('id', userId)
      .maybeSingle();

    const profileGoals: ProfileGoals = {
      calorieGoal: profile?.calorie_goal ?? 2000,
      proteinGoal: Number(profile?.protein_goal) || 150,
      carbsGoal: Number(profile?.carbs_goal) || 250,
      fatGoal: Number(profile?.fat_goal) || 70,
    };

    // 2. Obtener comidas (meals) de la fecha
    const { data: mealsData, error: mealsError } = await supabase
      .from('meals')
      .select('id, user_id, date, type')
      .eq('user_id', userId)
      .eq('date', date);

    if (mealsError) {
      console.error('[mealsService.getDailySummary] mealsError:', mealsError);
      throw mealsError;
    }

    const mealsMap: Record<MealType, MealItem[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };

    if (!mealsData || mealsData.length === 0) {
      return {
        date,
        profileGoals,
        totals: { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
        meals: mealsMap,
        totalItems: 0,
      };
    }

    // 3. Obtener ítems de las comidas encontradas
    const mealIds = mealsData.map((m) => m.id);
    const { data: itemsData, error: itemsError } = await supabase
      .from('meal_items')
      .select('*')
      .in('meal_id', mealIds)
      .order('created_at', { ascending: true });

    if (itemsError) {
      console.error('[mealsService.getDailySummary] itemsError:', itemsError);
      throw itemsError;
    }

    const mealIdToType = new Map<string, MealType>();
    mealsData.forEach((m) => {
      mealIdToType.set(m.id, m.type as MealType);
    });

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let totalItems = 0;

    (itemsData || []).forEach((row) => {
      const type = mealIdToType.get(row.meal_id);
      if (type && mealsMap[type]) {
        const item: MealItem = {
          id: row.id,
          mealId: row.meal_id,
          name: row.name,
          brand: row.brand,
          quantity: Number(row.quantity),
          calories: Number(row.calories),
          protein: Number(row.protein),
          carbs: Number(row.carbs),
          fat: Number(row.fat),
          createdAt: row.created_at,
        };
        mealsMap[type].push(item);

        totalCalories += item.calories;
        totalProtein += item.protein;
        totalCarbs += item.carbs;
        totalFat += item.fat;
        totalItems++;
      }
    });

    return {
      date,
      profileGoals,
      totals: {
        calories: roundToDecimals(totalCalories, 0),
        proteinG: roundToDecimals(totalProtein, 1),
        carbsG: roundToDecimals(totalCarbs, 1),
        fatG: roundToDecimals(totalFat, 1),
      },
      meals: mealsMap,
      totalItems,
    };
  },

  /**
   * Elimina un ítem de meal_items.
   * Si la comida padre (meals) queda sin ítems restantes, elimina también la fila padre.
   */
  async deleteMealItem(itemId: string): Promise<void> {
    // 1. Obtener meal_id del ítem antes de eliminarlo
    const { data: item, error: fetchErr } = await supabase
      .from('meal_items')
      .select('meal_id')
      .eq('id', itemId)
      .single();

    if (fetchErr || !item) {
      throw new Error('No se encontró el alimento a eliminar.');
    }

    const mealId = item.meal_id;

    // 2. Eliminar el ítem
    const { error: deleteErr } = await supabase
      .from('meal_items')
      .delete()
      .eq('id', itemId);

    if (deleteErr) {
      console.error('[mealsService.deleteMealItem] deleteErr:', deleteErr);
      throw deleteErr;
    }

    // 3. Comprobar si quedan ítems en la comida padre
    const { count, error: countErr } = await supabase
      .from('meal_items')
      .select('id', { count: 'exact', head: true })
      .eq('meal_id', mealId);

    if (!countErr && (count === 0 || count === null)) {
      // 4. Si quedó vacía, eliminar la fila padre en meals
      await supabase.from('meals').delete().eq('id', mealId);
    }
  },

  /**
   * Recalcula proporcionalmente y actualiza la cantidad y macros de un meal_item.
   */
  async updateMealItemQuantity(itemId: string, newQty: number): Promise<MealItem> {
    if (newQty <= 0) {
      throw new Error('La porción debe ser mayor a 0 gramos.');
    }

    // 1. Consultar valores actuales del ítem
    const { data: current, error: fetchErr } = await supabase
      .from('meal_items')
      .select('*')
      .eq('id', itemId)
      .single();

    if (fetchErr || !current) {
      throw new Error('No se encontró el alimento a actualizar.');
    }

    const oldQty = Number(current.quantity);
    if (oldQty <= 0) {
      throw new Error('La porción previa es inválida.');
    }

    // 2. Recálculo proporcional estricto
    const ratio = newQty / oldQty;
    const newCalories = Math.max(0, roundToDecimals(Number(current.calories) * ratio, 0));
    const newProtein = Math.max(0, roundToDecimals(Number(current.protein) * ratio, 1));
    const newCarbs = Math.max(0, roundToDecimals(Number(current.carbs) * ratio, 1));
    const newFat = Math.max(0, roundToDecimals(Number(current.fat) * ratio, 1));

    // 3. Persistir actualización en Supabase
    const { data: updated, error: updateErr } = await supabase
      .from('meal_items')
      .update({
        quantity: newQty,
        calories: newCalories,
        protein: newProtein,
        carbs: newCarbs,
        fat: newFat,
      })
      .eq('id', itemId)
      .select()
      .single();

    if (updateErr || !updated) {
      console.error('[mealsService.updateMealItemQuantity] updateErr:', updateErr);
      throw updateErr;
    }

    return {
      id: updated.id,
      mealId: updated.meal_id,
      name: updated.name,
      brand: updated.brand,
      quantity: Number(updated.quantity),
      calories: Number(updated.calories),
      protein: Number(updated.protein),
      carbs: Number(updated.carbs),
      fat: Number(updated.fat),
      createdAt: updated.created_at,
    };
  },

  /**
   * Añade un alimento creando o reutilizando la comida (meals) padre.
   */
  async addMealItem(input: AddMealItemInput): Promise<MealItem> {
    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData?.session?.user?.id;

    if (!userId) {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authData.user) {
        throw new Error('Usuario no autenticado.');
      }
      userId = authData.user.id;
    }

    // 1. Buscar si ya existe la comida para esta fecha y tipo
    const { data: existingMeal } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', userId)
      .eq('date', input.date)
      .eq('type', input.mealType)
      .maybeSingle();

    let mealId = existingMeal?.id;

    // 2. Si no existe, crear la comida padre
    if (!mealId) {
      const { data: newMeal, error: createMealErr } = await supabase
        .from('meals')
        .insert({
          user_id: userId,
          date: input.date,
          type: input.mealType,
        })
        .select('id')
        .single();

      if (createMealErr || !newMeal) {
        if (createMealErr?.message?.includes('row-level security')) {
          console.error(
            '[mealsService.addMealItem] Error de políticas RLS en Supabase: ' +
            'Ejecuta el script "fix-rls-meals.sql" en el SQL Editor de tu proyecto Supabase.'
          );
        }
        throw createMealErr || new Error('No se pudo crear la comida.');
      }
      mealId = newMeal.id;
    }

    // 3. Insertar el ítem
    const { data: newItem, error: itemErr } = await supabase
      .from('meal_items')
      .insert({
        meal_id: mealId,
        name: input.name,
        brand: input.brand || null,
        quantity: input.quantity,
        calories: input.calories,
        protein: input.protein,
        carbs: input.carbs,
        fat: input.fat,
      })
      .select()
      .single();

    if (itemErr || !newItem) {
      throw itemErr || new Error('No se pudo registrar el alimento.');
    }

    return {
      id: newItem.id,
      mealId: newItem.meal_id,
      name: newItem.name,
      brand: newItem.brand,
      quantity: Number(newItem.quantity),
      calories: Number(newItem.calories),
      protein: Number(newItem.protein),
      carbs: Number(newItem.carbs),
      fat: Number(newItem.fat),
      createdAt: newItem.created_at,
    };
  },

  /**
   * Alias de getDailySummary para cumplir especificación de Sprint 3.
   */
  fetchDailyLog(date: string): Promise<DailySummaryData> {
    return this.getDailySummary(date);
  },

  /**
   * Alias de updateMealItemQuantity para cumplir especificación de Sprint 3.
   */
  updateMealItem(itemId: string, newQty: number): Promise<MealItem> {
    return this.updateMealItemQuantity(itemId, newQty);
  },
};

// ==============================================================================
// HOOKS DE TANSTACK QUERY
// ==============================================================================

export function useDailySummary(date: string) {
  const user = useSessionStore((state) => state.user);

  return useQuery<DailySummaryData, Error>({
    queryKey: ['daily-summary', user?.id, date],
    queryFn: () => mealsService.getDailySummary(date),
    enabled: Boolean(user?.id && date),
    staleTime: 1000 * 60 * 5, // 5 minutos de caché fresca
  });
}

export function useUpdateMealItem(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<MealItem, Error, { itemId: string; newQty: number }>({
    mutationFn: ({ itemId, newQty }) =>
      mealsService.updateMealItemQuantity(itemId, newQty),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

export function useDeleteMealItem(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<void, Error, string>({
    mutationFn: (itemId) => mealsService.deleteMealItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

export function useAddMealItem(date: string) {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);

  return useMutation<MealItem, Error, AddMealItemInput>({
    mutationFn: (input) => mealsService.addMealItem(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['daily-summary', user?.id, date],
      });
      queryClient.invalidateQueries({
        queryKey: ['daily-logs', user?.id, date],
      });
    },
  });
}

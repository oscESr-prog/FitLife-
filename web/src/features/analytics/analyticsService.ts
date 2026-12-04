import type { MealType } from '../../api/database.types';
import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { idbGet, idbSet } from '../../offline/indexedDb';
import { createMutationId } from '../../offline/syncQueue';
import { useSyncStore } from '../../stores/useSyncStore';
import type { HistoricalMealItem, WeightLogPoint } from '../../utils/nutritionAnalytics';

export interface AnalyticsDataset {
  mealItems: HistoricalMealItem[];
  weightLogs: WeightLogPoint[];
}

// Estado en memoria solo cuando VITE_ENABLE_DEMO=true
let demoWeightAdditions: WeightLogPoint[] = [];
let demoMealAdditions: HistoricalMealItem[] = [];

export function addDemoMealItem(item: Omit<HistoricalMealItem, 'id' | 'meal_id'>) {
  demoMealAdditions.push({
    ...item,
    id: `demo-added-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    meal_id: `demo-meal-${item.date}-${item.mealType}`,
  });
}

function formatIsoDateOffset(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return dt.toISOString().slice(0, 10);
}

export function generateDemoAnalyticsData(startDate: string, endDate: string): AnalyticsDataset {
  const mealItems: HistoricalMealItem[] = [];
  const weightLogs: WeightLogPoint[] = [];

  for (let daysAgo = 44; daysAgo >= 0; daysAgo--) {
    const date = formatIsoDateOffset(daysAgo);
    const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
    const isWeekend = dow === 0 || dow === 6;

    if (daysAgo === 13 || daysAgo === 27 || daysAgo === 38) continue;

    if (daysAgo % 2 === 0) {
      mealItems.push(
        { id: `demo-${date}-b1`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Huevo entero revuelto', brand: 'San Juan', quantity: 150, calories: 249, protein: 16.5, carbs: 2.4, fat: 18.0 },
        { id: `demo-${date}-b2`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Claras de huevo pasteurizadas', brand: 'San Juan', quantity: 120, calories: 62, protein: 13.2, carbs: 0.8, fat: 0.2 },
        { id: `demo-${date}-b3`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Avena en hojuelas', brand: 'Quaker', quantity: 60, calories: 233, protein: 10.1, carbs: 39.8, fat: 4.1 }
      );
    } else {
      mealItems.push(
        { id: `demo-${date}-b1`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Yogur griego natural 0% grasa', brand: 'Oikos / Fage', quantity: 220, calories: 130, protein: 22.4, carbs: 7.9, fat: 0.9 },
        { id: `demo-${date}-b2`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Plátano maduro', brand: 'Genérico', quantity: 120, calories: 107, protein: 1.3, carbs: 27.4, fat: 0.4 },
        { id: `demo-${date}-b3`, meal_id: `m-${date}-b`, date, mealType: 'breakfast', name: 'Avena en hojuelas', brand: 'Quaker', quantity: 55, calories: 214, protein: 9.3, carbs: 36.5, fat: 3.8 }
      );
    }

    const lunchProtein =
      daysAgo % 3 === 0
        ? { name: 'Filete de salmón a la plancha', qty: 180, cal: 371, p: 39.6, c: 0, f: 22.1 }
        : daysAgo % 3 === 1
          ? { name: 'Carne molida de res magra (90/10)', qty: 190, cal: 334, p: 49.4, c: 0, f: 19.0 }
          : { name: 'Pechuga de pollo a la plancha', qty: 210, cal: 347, p: 65.1, c: 0, f: 7.6 };

    mealItems.push(
      { id: `demo-${date}-l1`, meal_id: `m-${date}-l`, date, mealType: 'lunch', name: lunchProtein.name, brand: 'Bachoco', quantity: lunchProtein.qty, calories: lunchProtein.cal, protein: lunchProtein.p, carbs: lunchProtein.c, fat: lunchProtein.f },
      { id: `demo-${date}-l2`, meal_id: `m-${date}-l`, date, mealType: 'lunch', name: daysAgo % 2 === 0 ? 'Arroz blanco cocido' : 'Tortilla de maíz nixtamalizado', brand: 'Genérico', quantity: daysAgo % 2 === 0 ? 220 : 120, calories: daysAgo % 2 === 0 ? 286 : 262, protein: daysAgo % 2 === 0 ? 5.9 : 6.8, carbs: daysAgo % 2 === 0 ? 62.0 : 54.0, fat: daysAgo % 2 === 0 ? 0.7 : 3.4 },
      { id: `demo-${date}-l3`, meal_id: `m-${date}-l`, date, mealType: 'lunch', name: 'Aguacate Hass', brand: 'Genérico', quantity: 70, calories: 112, protein: 1.4, carbs: 6.0, fat: 10.3 },
      { id: `demo-${date}-l4`, meal_id: `m-${date}-l`, date, mealType: 'lunch', name: 'Brócoli cocido al vapor', brand: 'Genérico', quantity: 140, calories: 49, protein: 3.4, carbs: 10.1, fat: 0.6 }
    );

    if (daysAgo > 0) {
      mealItems.push(
        { id: `demo-${date}-d1`, meal_id: `m-${date}-d`, date, mealType: 'dinner', name: daysAgo % 2 === 0 ? 'Atún en agua enlatado' : 'Pechuga de pollo a la plancha', brand: 'Dolores', quantity: daysAgo % 2 === 0 ? 150 : 160, calories: daysAgo % 2 === 0 ? 174 : 264, protein: daysAgo % 2 === 0 ? 39.0 : 49.6, carbs: 0, fat: daysAgo % 2 === 0 ? 1.5 : 5.8 },
        { id: `demo-${date}-d2`, meal_id: `m-${date}-d`, date, mealType: 'dinner', name: 'Frijoles negros cocidos', brand: 'Genérico', quantity: 140, calories: 185, protein: 12.5, carbs: 33.2, fat: 0.7 }
      );
    }

    if (isWeekend && daysAgo > 0) {
      mealItems.push({ id: `demo-${date}-s1`, meal_id: `m-${date}-s`, date, mealType: 'snack', name: 'Crema de cacahuate natural con pan integral', brand: 'Natural', quantity: 130, calories: 460, protein: 18.0, carbs: 44.0, fat: 24.0 });
    } else if (daysAgo > 0 && daysAgo % 2 === 0) {
      mealItems.push({ id: `demo-${date}-s1`, meal_id: `m-${date}-s`, date, mealType: 'snack', name: 'Proteína Whey Aislada', brand: 'Optimum Nutrition', quantity: 32, calories: 118, protein: 28.8, carbs: 0.5, fat: 0.3 });
    }
  }

  const weightMilestones = [
    { daysAgo: 42, kg: 81.1 },
    { daysAgo: 35, kg: 80.6 },
    { daysAgo: 28, kg: 80.2 },
    { daysAgo: 21, kg: 79.7 },
    { daysAgo: 14, kg: 79.3 },
    { daysAgo: 9, kg: 78.9 },
    { daysAgo: 4, kg: 78.6 },
    { daysAgo: 1, kg: 78.4 },
  ];

  weightMilestones.forEach((m, idx) => {
    weightLogs.push({
      id: `demo-w-${idx}`,
      logged_date: formatIsoDateOffset(m.daysAgo),
      weight_kg: m.kg,
      source: idx % 2 === 0 ? 'mobile_sync' : 'web',
    });
  });

  const mergedWeights = new Map<string, WeightLogPoint>();
  for (const w of [...weightLogs, ...demoWeightAdditions]) {
    mergedWeights.set(w.logged_date, w);
  }

  return {
    mealItems: [...mealItems, ...demoMealAdditions].filter(
      (it) => it.date >= startDate && it.date <= endDate
    ),
    weightLogs: Array.from(mergedWeights.values()).sort((a, b) =>
      a.logged_date.localeCompare(b.logged_date)
    ),
  };
}

export async function fetchAnalyticsData(
  userId: string,
  startDate: string,
  endDate: string,
  isDemo: boolean
): Promise<AnalyticsDataset> {
  if (isDemo || !isSupabaseConfigured()) {
    return generateDemoAnalyticsData(startDate, endDate);
  }

  const cacheKey = `cache_analytics_${userId}_${startDate}_${endDate}`;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = await idbGet<AnalyticsDataset>(cacheKey);
    if (cached) return cached;
  }

  try {
    const { data: mealsData } = await supabase
      .from('meals')
      .select('id, date, type')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });

    const mealMap = new Map<string, { date: string; type: MealType }>();
    (mealsData || []).forEach((m) => mealMap.set(m.id, { date: m.date, type: m.type }));

    const mealIds = Array.from(mealMap.keys());
    let mealItems: HistoricalMealItem[] = [];

    if (mealIds.length > 0) {
      const { data: itemsData } = await supabase
        .from('meal_items')
        .select('id, meal_id, name, brand, quantity, calories, protein, carbs, fat')
        .in('meal_id', mealIds);

      mealItems = (itemsData || [])
        .map((row) => {
          const parent = mealMap.get(row.meal_id);
          if (!parent) return null;
          return {
            id: row.id,
            meal_id: row.meal_id,
            date: parent.date,
            mealType: parent.type,
            name: row.name,
            brand: row.brand,
            quantity: Number(row.quantity),
            calories: Number(row.calories),
            protein: Number(row.protein),
            carbs: Number(row.carbs),
            fat: Number(row.fat),
          };
        })
        .filter((x): x is HistoricalMealItem => x !== null);
    }

    let weightLogs: WeightLogPoint[] = [];
    const { data: weightsData, error: weightsErr } = await supabase
      .from('weight_logs')
      .select('id, logged_date, weight_kg, source')
      .eq('user_id', userId)
      .order('logged_date', { ascending: true });

    if (!weightsErr && weightsData) {
      weightLogs = weightsData.map((w) => ({
        id: w.id,
        logged_date: w.logged_date,
        weight_kg: Number(w.weight_kg),
        source: w.source,
      }));
    }

    const result: AnalyticsDataset = { mealItems, weightLogs };
    await idbSet(cacheKey, result);
    return result;
  } catch {
    const cached = await idbGet<AnalyticsDataset>(cacheKey);
    if (cached) return cached;
    return { mealItems: [], weightLogs: [] };
  }
}

export async function recordWeightLog(
  userId: string,
  weightKg: number,
  isDemo: boolean
): Promise<{ entry: WeightLogPoint; queuedOffline: boolean }> {
  const today = new Date().toISOString().slice(0, 10);

  if (isDemo || !isSupabaseConfigured()) {
    const entry: WeightLogPoint = {
      id: `demo-w-${Date.now()}`,
      logged_date: today,
      weight_kg: weightKg,
      source: 'web',
    };
    demoWeightAdditions = [
      ...demoWeightAdditions.filter((w) => w.logged_date !== today),
      entry,
    ];
    return { entry, queuedOffline: false };
  }

  const queueAndReturn = async () => {
    const mutId = createMutationId('weight');
    await useSyncStore.getState().enqueue({
      id: mutId,
      type: 'weight_log',
      userId,
      payload: { weightKg, loggedDate: today },
    });
    return {
      entry: { id: mutId, logged_date: today, weight_kg: weightKg, source: 'web' as const },
      queuedOffline: true,
    };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return queueAndReturn();
  }

  try {
    await supabase.from('profiles').update({ weight_kg: weightKg }).eq('id', userId);
    const { data, error } = await supabase
      .from('weight_logs')
      .upsert(
        { user_id: userId, weight_kg: weightKg, logged_date: today, source: 'web' },
        { onConflict: 'user_id,logged_date' }
      )
      .select('id, logged_date, weight_kg, source')
      .single();

    if (error || !data) throw error || new Error('Error guardando peso');
    return {
      entry: {
        id: data.id,
        logged_date: data.logged_date,
        weight_kg: Number(data.weight_kg),
        source: data.source,
      },
      queuedOffline: false,
    };
  } catch {
    return queueAndReturn();
  }
}

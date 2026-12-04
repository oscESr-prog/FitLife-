import type { MealType } from '../api/database.types';
import type { FitLifeProfile } from '../stores/useAuthStore';
import { calculateTDEE } from './mifflinStJeor';

export interface HistoricalMealItem {
  id: string;
  meal_id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  brand: string | null;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface WeightLogPoint {
  id: string;
  logged_date: string; // YYYY-MM-DD
  weight_kg: number;
  source: 'mobile_sync' | 'web';
}

export interface DailyNutritionPoint {
  date: string;
  label: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealTypesLogged: MealType[];
  byMealType: Record<MealType, number>;
  itemCount: number;
  score: number;
}

export interface ScorePillar {
  key: 'calories' | 'protein' | 'balance' | 'consistency';
  label: string;
  score: number;
  maxScore: number;
  detail: string;
  tip: string;
}

export interface NutritionalScoreBreakdown {
  total: number;
  tier: 'Excelente' | 'Medio' | 'Bajo';
  pillars: ScorePillar[];
  dailySeries: { date: string; label: string; score: number }[];
  tomorrowTips: { title: string; gainPts: number; action: string }[];
}

export type TopFoodMetric = 'frequency' | 'grams' | 'calories' | 'protein';

export interface TopFoodEntry {
  key: string;
  name: string;
  brand: string | null;
  frequency: number;
  totalGrams: number;
  totalCalories: number;
  caloriesPct: number;
  totalProtein: number;
  proteinPct: number;
  avgPortionG: number;
}

export interface WeightProjectionHorizon {
  days: 14 | 30 | 60;
  energeticDeltaKg: number;
  energeticProjectedKg: number;
  regressionProjectedKg: number | null;
}

export interface WeeklyPatternInsight {
  weekdayAvgKcal: number;
  weekendAvgKcal: number;
  weekdayAvgProtein: number;
  weekendAvgProtein: number;
  deltaWeekendKcal: number;
  headline: string;
  recommendation: string;
  monthlyImpactKg: number;
}

export interface PredictionSummary {
  calibrating: boolean;
  loggedDays: number;
  minRequiredDays: number;
  tdee: number;
  avgDailyCalories: number;
  avgDailyBalanceKcal: number;
  currentWeightKg: number;
  horizons: WeightProjectionHorizon[];
  regressionSlopeKgPerWeek: number | null;
  estimatedGoalArrivalDate: string | null;
  weightSeries: {
    date: string;
    label: string;
    actualWeight?: number;
    projectedWeight?: number;
  }[];
  weeklyPattern: WeeklyPatternInsight | null;
}

export function normalizeFoodKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const m = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  return `${parseInt(parts[2], 10)} ${months[m]}`;
}

export function computeSingleDayScore(
  day: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    mealTypesCount: number;
  },
  goals: {
    calorie_goal: number;
    protein_goal: number;
    carbs_goal: number;
    fat_goal: number;
  }
): {
  caloriesPts: number;
  proteinPts: number;
  balancePts: number;
  distributionPts: number;
  total: number;
} {
  if (day.calories <= 0 && day.protein <= 0) {
    return { caloriesPts: 0, proteinPts: 0, balancePts: 0, distributionPts: 0, total: 0 };
  }

  // 1. Precisión Calórica (max 35 pts): óptimo dentro de ±5%, decae hasta 0 en >= 45% de desviación
  const calGoal = Math.max(1000, goals.calorie_goal || 2000);
  const calDiffPct = Math.abs(day.calories - calGoal) / calGoal;
  let caloriesPts = 35;
  if (calDiffPct > 0.05) {
    const excess = Math.min(0.4, calDiffPct - 0.05);
    caloriesPts = Math.max(0, 35 * (1 - excess / 0.4));
  }

  // 2. Meta de Proteína (max 30 pts): óptimo 90% - 115%
  const protGoal = Math.max(40, goals.protein_goal || 150);
  const protRatio = day.protein / protGoal;
  let proteinPts = 30;
  if (protRatio < 0.9) {
    proteinPts = Math.max(0, (protRatio / 0.9) * 30);
  } else if (protRatio > 1.15) {
    const over = Math.min(0.5, protRatio - 1.15);
    proteinPts = Math.max(12, 30 * (1 - over));
  }

  // 3. Equilibrio Carbos / Grasas (max 20 pts)
  const carbsGoal = Math.max(50, goals.carbs_goal || 220);
  const fatGoal = Math.max(30, goals.fat_goal || 70);
  const carbsErr = Math.min(1, Math.abs(day.carbs - carbsGoal) / carbsGoal);
  const fatErr = Math.min(1, Math.abs(day.fat - fatGoal) / fatGoal);
  const balancePts = Math.max(0, 20 * (1 - (carbsErr * 0.5 + fatErr * 0.5)));

  // 4. Reparto diario (hasta 6 pts dentro del pilar de 15 pts de Constancia y Reparto)
  const distributionPts = Math.min(6, (Math.min(3, day.mealTypesCount) / 3) * 6);

  return {
    caloriesPts: Math.round(caloriesPts * 10) / 10,
    proteinPts: Math.round(proteinPts * 10) / 10,
    balancePts: Math.round(balancePts * 10) / 10,
    distributionPts: Math.round(distributionPts * 10) / 10,
    total: Math.min(100, Math.round(caloriesPts + proteinPts + balancePts + distributionPts + 9)),
  };
}

export function buildDailySeries(
  items: HistoricalMealItem[],
  startDate: string,
  endDate: string,
  profile: FitLifeProfile
): DailyNutritionPoint[] {
  const byDate = new Map<string, HistoricalMealItem[]>();
  for (const item of items) {
    if (item.date < startDate || item.date > endDate) continue;
    const list = byDate.get(item.date) ?? [];
    list.push(item);
    byDate.set(item.date, list);
  }

  const dates: string[] = [];
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);
  const cursor = new Date(start);
  while (cursor <= end && dates.length <= 180) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates.map((date) => {
    const dayItems = byDate.get(date) ?? [];
    const byMealType: Record<MealType, number> = {
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      snack: 0,
    };
    const mealTypeSet = new Set<MealType>();
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    for (const it of dayItems) {
      calories += it.calories;
      protein += it.protein;
      carbs += it.carbs;
      fat += it.fat;
      byMealType[it.mealType] += it.calories;
      mealTypeSet.add(it.mealType);
    }

    const dayScore = computeSingleDayScore(
      {
        calories,
        protein,
        carbs,
        fat,
        mealTypesCount: mealTypeSet.size,
      },
      profile
    );

    return {
      date,
      label: formatShortDate(date),
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      mealTypesLogged: Array.from(mealTypeSet),
      byMealType: {
        breakfast: Math.round(byMealType.breakfast),
        lunch: Math.round(byMealType.lunch),
        dinner: Math.round(byMealType.dinner),
        snack: Math.round(byMealType.snack),
      },
      itemCount: dayItems.length,
      score: dayItems.length > 0 ? dayScore.total : 0,
    };
  });
}

export function calculateNutritionalScore(
  dailySeries: DailyNutritionPoint[],
  profile: FitLifeProfile
): NutritionalScoreBreakdown {
  const activeDays = dailySeries.filter((d) => d.itemCount > 0);
  const totalDays = Math.max(1, dailySeries.length);

  if (activeDays.length === 0) {
    return {
      total: 0,
      tier: 'Bajo',
      pillars: [
        {
          key: 'calories',
          label: 'Precisión Calórica',
          score: 0,
          maxScore: 35,
          detail: 'Sin registros en este periodo.',
          tip: `Registra tus comidas apuntando a ${profile.calorie_goal} kcal (±5%).`,
        },
        {
          key: 'protein',
          label: 'Meta de Proteína',
          score: 0,
          maxScore: 30,
          detail: `Meta diaria: ${profile.protein_goal} g.`,
          tip: 'Incluye una fuente proteica en desayuno, comida y cena.',
        },
        {
          key: 'balance',
          label: 'Equilibrio Carbos / Grasas',
          score: 0,
          maxScore: 20,
          detail: `Meta: ${profile.carbs_goal} g C · ${profile.fat_goal} g G.`,
          tip: 'Combina carbohidratos complejos con grasas insaturadas.',
        },
        {
          key: 'consistency',
          label: 'Constancia y Reparto',
          score: 0,
          maxScore: 15,
          detail: '0 días registrados.',
          tip: 'Registra al menos 3 tiempos de comida al día.',
        },
      ],
      dailySeries: dailySeries.map((d) => ({ date: d.date, label: d.label, score: d.score })),
      tomorrowTips: [
        {
          title: 'Registra tu primer día completo',
          gainPts: 35,
          action: 'Añade desayuno, comida y cena desde tu app móvil FitLife+ o desde una receta web.',
        },
      ],
    };
  }

  let sumCalPts = 0;
  let sumProtPts = 0;
  let sumBalPts = 0;
  let sumDistPts = 0;

  for (const d of activeDays) {
    const res = computeSingleDayScore(
      {
        calories: d.calories,
        protein: d.protein,
        carbs: d.carbs,
        fat: d.fat,
        mealTypesCount: d.mealTypesLogged.length,
      },
      profile
    );
    sumCalPts += res.caloriesPts;
    sumProtPts += res.proteinPts;
    sumBalPts += res.balancePts;
    sumDistPts += res.distributionPts;
  }

  const calScore = Math.round((sumCalPts / activeDays.length) * 10) / 10;
  const protScore = Math.round((sumProtPts / activeDays.length) * 10) / 10;
  const balScore = Math.round((sumBalPts / activeDays.length) * 10) / 10;

  const loggingRatio = Math.min(1, activeDays.length / totalDays);
  const regularityPts = loggingRatio * 9;
  const avgDistPts = sumDistPts / activeDays.length;
  const consistencyScore = Math.round((regularityPts + avgDistPts) * 10) / 10;

  const total = Math.min(100, Math.round(calScore + protScore + balScore + consistencyScore));
  const tier: NutritionalScoreBreakdown['tier'] =
    total >= 80 ? 'Excelente' : total >= 45 ? 'Medio' : 'Bajo';

  const avgCal = Math.round(
    activeDays.reduce((acc, d) => acc + d.calories, 0) / activeDays.length
  );
  const avgProt = Math.round(
    activeDays.reduce((acc, d) => acc + d.protein, 0) / activeDays.length
  );
  const avgMealsPerDay =
    Math.round(
      (activeDays.reduce((acc, d) => acc + d.mealTypesLogged.length, 0) / activeDays.length) * 10
    ) / 10;

  const pillars: ScorePillar[] = [
    {
      key: 'calories',
      label: 'Precisión Calórica',
      score: Math.min(35, calScore),
      maxScore: 35,
      detail: `Promedio ${avgCal} kcal vs meta de ${profile.calorie_goal} kcal`,
      tip:
        avgCal > profile.calorie_goal
          ? `Reduce ~${avgCal - profile.calorie_goal} kcal diarias cambiando snacks densos por fruta y yogur griego.`
          : `Suma ~${Math.max(80, profile.calorie_goal - avgCal)} kcal de carbohidratos complejos para evitar déficit excesivo.`,
    },
    {
      key: 'protein',
      label: 'Meta de Proteína',
      score: Math.min(30, protScore),
      maxScore: 30,
      detail: `Promedio ${avgProt} g vs meta de ${profile.protein_goal} g`,
      tip: `Añade +${Math.max(15, Math.round(profile.protein_goal - avgProt))} g de proteína (ej. 100 g pechuga o 200 g yogur griego 0%).`,
    },
    {
      key: 'balance',
      label: 'Equilibrio Carbos / Grasas',
      score: Math.min(20, balScore),
      maxScore: 20,
      detail: `Metas: ${profile.carbs_goal} g C · ${profile.fat_goal} g G`,
      tip: 'Cuida porciones de aceites/aderezos y prioriza avena, arroz o tortilla de maíz.',
    },
    {
      key: 'consistency',
      label: 'Constancia y Reparto',
      score: Math.min(15, consistencyScore),
      maxScore: 15,
      detail: `${activeDays.length}/${totalDays} días registrados · ${avgMealsPerDay} tiempos/día`,
      tip: 'Mantén al menos 3 tiempos de comida registrados sin saltarte el fin de semana.',
    },
  ];

  const tomorrowTips = pillars
    .map((p) => ({
      title: p.label,
      gainPts: Math.max(1, Math.round(p.maxScore - p.score)),
      action: p.tip,
      gap: p.maxScore - p.score,
    }))
    .filter((t) => t.gap >= 1.5)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3)
    .map(({ title, gainPts, action }) => ({ title, gainPts, action }));

  return {
    total,
    tier,
    pillars,
    dailySeries: dailySeries.map((d) => ({ date: d.date, label: d.label, score: d.score })),
    tomorrowTips,
  };
}

export function computeTopFoods(
  items: HistoricalMealItem[],
  metric: TopFoodMetric = 'frequency',
  limit = 10
): TopFoodEntry[] {
  if (items.length === 0) return [];

  const totalPeriodCalories = Math.max(
    1,
    items.reduce((acc, it) => acc + it.calories, 0)
  );
  const totalPeriodProtein = Math.max(
    1,
    items.reduce((acc, it) => acc + it.protein, 0)
  );

  const grouped = new Map<
    string,
    {
      name: string;
      brand: string | null;
      frequency: number;
      totalGrams: number;
      totalCalories: number;
      totalProtein: number;
    }
  >();

  for (const it of items) {
    const key = normalizeFoodKey(it.name);
    if (!key) continue;
    const current = grouped.get(key);
    if (!current) {
      grouped.set(key, {
        name: it.name.trim(),
        brand: it.brand,
        frequency: 1,
        totalGrams: it.quantity,
        totalCalories: it.calories,
        totalProtein: it.protein,
      });
    } else {
      current.frequency += 1;
      current.totalGrams += it.quantity;
      current.totalCalories += it.calories;
      current.totalProtein += it.protein;
    }
  }

  const entries: TopFoodEntry[] = Array.from(grouped.entries()).map(([key, g]) => ({
    key,
    name: g.name,
    brand: g.brand,
    frequency: g.frequency,
    totalGrams: Math.round(g.totalGrams),
    totalCalories: Math.round(g.totalCalories),
    caloriesPct: Math.round((g.totalCalories / totalPeriodCalories) * 1000) / 10,
    totalProtein: Math.round(g.totalProtein * 10) / 10,
    proteinPct: Math.round((g.totalProtein / totalPeriodProtein) * 1000) / 10,
    avgPortionG: Math.round(g.totalGrams / g.frequency),
  }));

  entries.sort((a, b) => {
    switch (metric) {
      case 'grams':
        return b.totalGrams - a.totalGrams;
      case 'calories':
        return b.totalCalories - a.totalCalories;
      case 'protein':
        return b.totalProtein - a.totalProtein;
      case 'frequency':
      default:
        return b.frequency - a.frequency || b.totalCalories - a.totalCalories;
    }
  });

  return entries.slice(0, limit);
}

/**
 * Regresión lineal ponderada (mayor peso a los registros más recientes).
 * Retorna pendiente en kg/día e intercepto referido a dayIndex = 0.
 */
export function computeWeightedLinearRegression(
  points: { dayIndex: number; weightKg: number }[]
): { slopePerDay: number; intercept: number } | null {
  if (points.length < 3) return null;

  let sumW = 0;
  let sumWX = 0;
  let sumWY = 0;
  let sumWXX = 0;
  let sumWXY = 0;

  points.forEach((p, idx) => {
    // Ponderación lineal creciente: registros recientes pesan más
    const w = 1 + idx * 0.35;
    sumW += w;
    sumWX += w * p.dayIndex;
    sumWY += w * p.weightKg;
    sumWXX += w * p.dayIndex * p.dayIndex;
    sumWXY += w * p.dayIndex * p.weightKg;
  });

  const denom = sumW * sumWXX - sumWX * sumWX;
  if (Math.abs(denom) < 1e-8) return null;

  const slopePerDay = (sumW * sumWXY - sumWX * sumWY) / denom;
  const intercept = (sumWY - slopePerDay * sumWX) / sumW;

  return { slopePerDay, intercept };
}

export function computePredictions(
  dailySeries: DailyNutritionPoint[],
  weightLogs: WeightLogPoint[],
  profile: FitLifeProfile,
  targetWeightKg?: number
): PredictionSummary {
  const activeDays = dailySeries.filter((d) => d.itemCount > 0);
  const tdee = calculateTDEE({
    gender: profile.gender,
    age: profile.age,
    height_cm: profile.height_cm,
    weight_kg: profile.weight_kg,
    activity_level: profile.activity_level,
  });

  const sortedWeights = [...weightLogs].sort((a, b) =>
    a.logged_date.localeCompare(b.logged_date)
  );
  const currentWeightKg =
    sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weight_kg
      : profile.weight_kg;

  const avgDailyCalories =
    activeDays.length > 0
      ? Math.round(activeDays.reduce((acc, d) => acc + d.calories, 0) / activeDays.length)
      : 0;
  const avgDailyBalanceKcal = avgDailyCalories - tdee;

  if (activeDays.length < 3) {
    return {
      calibrating: true,
      loggedDays: activeDays.length,
      minRequiredDays: 3,
      tdee,
      avgDailyCalories,
      avgDailyBalanceKcal,
      currentWeightKg,
      horizons: [],
      regressionSlopeKgPerWeek: null,
      estimatedGoalArrivalDate: null,
      weightSeries: sortedWeights.map((w) => ({
        date: w.logged_date,
        label: formatShortDate(w.logged_date),
        actualWeight: w.weight_kg,
      })),
      weeklyPattern: null,
    };
  }

  // Regresión lineal ponderada si hay >= 3 registros de peso
  let regression: { slopePerDay: number; intercept: number } | null = null;
  let baseEpochMs = Date.now();
  let lastDayIndex = 0;

  if (sortedWeights.length >= 3) {
    baseEpochMs = new Date(`${sortedWeights[0].logged_date}T12:00:00Z`).getTime();
    const pts = sortedWeights.map((w) => {
      const ms = new Date(`${w.logged_date}T12:00:00Z`).getTime();
      return {
        dayIndex: Math.round((ms - baseEpochMs) / 86_400_000),
        weightKg: w.weight_kg,
      };
    });
    lastDayIndex = pts[pts.length - 1].dayIndex;
    regression = computeWeightedLinearRegression(pts);
  }

  const horizons: WeightProjectionHorizon[] = ([14, 30, 60] as const).map((days) => {
    const energeticDeltaKg = Math.round(((avgDailyBalanceKcal * days) / 7700) * 100) / 100;
    const energeticProjectedKg = Math.round((currentWeightKg + energeticDeltaKg) * 10) / 10;
    const regressionProjectedKg = regression
      ? Math.round((regression.intercept + regression.slopePerDay * (lastDayIndex + days)) * 10) /
        10
      : null;

    return {
      days,
      energeticDeltaKg,
      energeticProjectedKg,
      regressionProjectedKg,
    };
  });

  // Fecha estimada de llegada al peso objetivo
  const effectiveGoalWeight =
    targetWeightKg ??
    (profile.fitness_goal === 'cut'
      ? Math.max(45, Math.round((currentWeightKg - 4) * 10) / 10)
      : profile.fitness_goal === 'bulk'
        ? Math.round((currentWeightKg + 4) * 10) / 10
        : currentWeightKg);

  const effectiveDailySlope = regression
    ? regression.slopePerDay
    : avgDailyBalanceKcal / 7700;

  let estimatedGoalArrivalDate: string | null = null;
  const remainingKg = effectiveGoalWeight - currentWeightKg;
  if (
    Math.abs(remainingKg) > 0.2 &&
    Math.abs(effectiveDailySlope) > 0.005 &&
    Math.sign(remainingKg) === Math.sign(effectiveDailySlope)
  ) {
    const daysNeeded = Math.ceil(remainingKg / effectiveDailySlope);
    if (daysNeeded > 0 && daysNeeded <= 730) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + daysNeeded);
      estimatedGoalArrivalDate = new Intl.DateTimeFormat('es-MX', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(targetDate);
    }
  }

  // Serie histórica + línea punteada proyectada (hasta +30 días)
  const weightSeries: PredictionSummary['weightSeries'] = sortedWeights.map((w) => ({
    date: w.logged_date,
    label: formatShortDate(w.logged_date),
    actualWeight: w.weight_kg,
  }));

  const anchorDate =
    sortedWeights.length > 0
      ? new Date(`${sortedWeights[sortedWeights.length - 1].logged_date}T12:00:00Z`)
      : new Date();

  if (weightSeries.length > 0) {
    weightSeries[weightSeries.length - 1].projectedWeight = currentWeightKg;
  } else {
    const todayIso = anchorDate.toISOString().slice(0, 10);
    weightSeries.push({
      date: todayIso,
      label: formatShortDate(todayIso),
      actualWeight: currentWeightKg,
      projectedWeight: currentWeightKg,
    });
  }

  for (const futureDay of [7, 14, 21, 30, 45, 60]) {
    const dt = new Date(anchorDate);
    dt.setUTCDate(dt.getUTCDate() + futureDay);
    const iso = dt.toISOString().slice(0, 10);
    const projected = regression
      ? Math.round(
          (regression.intercept + regression.slopePerDay * (lastDayIndex + futureDay)) * 10
        ) / 10
      : Math.round((currentWeightKg + (avgDailyBalanceKcal * futureDay) / 7700) * 10) / 10;

    weightSeries.push({
      date: iso,
      label: formatShortDate(iso),
      projectedWeight: projected,
    });
  }

  // Detección de patrones semanales (Lunes-Viernes vs Sábado-Domingo)
  const weekdays = activeDays.filter((d) => {
    const dow = new Date(`${d.date}T12:00:00Z`).getUTCDay();
    return dow >= 1 && dow <= 5;
  });
  const weekends = activeDays.filter((d) => {
    const dow = new Date(`${d.date}T12:00:00Z`).getUTCDay();
    return dow === 0 || dow === 6;
  });

  let weeklyPattern: WeeklyPatternInsight | null = null;
  if (weekdays.length >= 2 && weekends.length >= 1) {
    const weekdayAvgKcal = Math.round(
      weekdays.reduce((acc, d) => acc + d.calories, 0) / weekdays.length
    );
    const weekendAvgKcal = Math.round(
      weekends.reduce((acc, d) => acc + d.calories, 0) / weekends.length
    );
    const weekdayAvgProtein = Math.round(
      weekdays.reduce((acc, d) => acc + d.protein, 0) / weekdays.length
    );
    const weekendAvgProtein = Math.round(
      weekends.reduce((acc, d) => acc + d.protein, 0) / weekends.length
    );

    const deltaWeekendKcal = weekendAvgKcal - weekdayAvgKcal;
    const monthlyKcalImpact = Math.abs(deltaWeekendKcal) * 8; // ~8 días de fin de semana al mes
    const monthlyImpactKg = Math.round((monthlyKcalImpact / 7700) * 100) / 100;

    if (deltaWeekendKcal >= 180) {
      weeklyPattern = {
        weekdayAvgKcal,
        weekendAvgKcal,
        weekdayAvgProtein,
        weekendAvgProtein,
        deltaWeekendKcal,
        headline: `Superávit recurrente en fin de semana (+${deltaWeekendKcal} kcal/día)`,
        recommendation: `Nivelar tus fines de semana con tu promedio entre semana evitaría ~${monthlyImpactKg.toFixed(2)} kg de desviación al mes.`,
        monthlyImpactKg,
      };
    } else if (weekdayAvgProtein - weekendAvgProtein >= 18) {
      weeklyPattern = {
        weekdayAvgKcal,
        weekendAvgKcal,
        weekdayAvgProtein,
        weekendAvgProtein,
        deltaWeekendKcal,
        headline: `Caída de proteína en fines de semana (-${weekdayAvgProtein - weekendAvgProtein} g/día)`,
        recommendation:
          'Asegurar un desayuno alto en proteína sábado y domingo elevará tu Score semanal y protegerá tu masa muscular.',
        monthlyImpactKg,
      };
    } else {
      weeklyPattern = {
        weekdayAvgKcal,
        weekendAvgKcal,
        weekdayAvgProtein,
        weekendAvgProtein,
        deltaWeekendKcal,
        headline: 'Ritmo semanal muy estable entre semana y fin de semana',
        recommendation:
          'Tu variación entre semana y fin de semana es baja; mantener esta constancia acelera la llegada a tu objetivo.',
        monthlyImpactKg,
      };
    }
  }

  return {
    calibrating: false,
    loggedDays: activeDays.length,
    minRequiredDays: 3,
    tdee,
    avgDailyCalories,
    avgDailyBalanceKcal,
    currentWeightKg,
    horizons,
    regressionSlopeKgPerWeek: regression
      ? Math.round(regression.slopePerDay * 7 * 100) / 100
      : null,
    estimatedGoalArrivalDate,
    weightSeries,
    weeklyPattern,
  };
}

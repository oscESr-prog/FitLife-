import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import type { FitLifeProfile } from '../../stores/useAuthStore';
import type { NutritionalScoreBreakdown, PredictionSummary } from '../../utils/nutritionAnalytics';

export interface CoachAiInsights {
  headline: string;
  diagnosis: string;
  actions: { title: string; impact: string; detail: string }[];
  habitFocus: string;
  source: 'gemini_edge' | 'local_coach';
}

export interface CartOptimizationResult {
  summary: string;
  healthGrade: 'A' | 'B' | 'C' | 'D';
  suggestions: { targetProduct: string; swapIdea: string; benefit: string }[];
  source: 'gemini_edge' | 'local_coach';
}

export async function generateCoachAiInsights(
  profile: FitLifeProfile,
  score: NutritionalScoreBreakdown,
  prediction: PredictionSummary,
  isDemo: boolean
): Promise<CoachAiInsights> {
  // 1. Intentar Supabase Edge Function segura fitlife-ai (Gemini) cuando hay sesión real y red
  if (!isDemo && isSupabaseConfigured() && (typeof navigator === 'undefined' || navigator.onLine)) {
    try {
      const { data, error } = await supabase.functions.invoke('fitlife-ai', {
        body: {
          action: 'coach_insights',
          summary: {
            goal: profile.fitness_goal,
            calorieGoal: profile.calorie_goal,
            proteinGoal: profile.protein_goal,
            scoreTotal: score.total,
            scoreTier: score.tier,
            pillars: score.pillars.map((p) => ({
              label: p.label,
              score: p.score,
              max: p.maxScore,
              detail: p.detail,
            })),
            avgDailyCalories: prediction.avgDailyCalories,
            tdee: prediction.tdee,
            weeklyPattern: prediction.weeklyPattern,
          },
        },
      });
      if (!error && data?.headline && Array.isArray(data.actions)) {
        return {
          headline: data.headline,
          diagnosis: data.diagnosis,
          actions: data.actions,
          habitFocus: data.habitFocus,
          source: 'gemini_edge',
        };
      }
    } catch {
      // fallback limpio si la Edge Function aún no está desplegada
    }
  }

  // 2. Diagnóstico determinista personalizado basado 100% en los datos reales del usuario
  const weakest = [...score.pillars].sort(
    (a, b) => a.score / a.maxScore - b.score / b.maxScore
  );

  const patternNote = prediction.weeklyPattern
    ? prediction.weeklyPattern.headline
    : `Promedio real de ${prediction.avgDailyCalories} kcal frente a tu meta de ${profile.calorie_goal} kcal.`;

  return {
    headline:
      score.total >= 80
        ? `Buen ritmo (${score.total}/100): afina ${weakest[0]?.label.toLowerCase()} para rozar la excelencia`
        : `Oportunidad clave en ${weakest[0]?.label}: puedes recuperar hasta +${Math.round(
            (weakest[0]?.maxScore ?? 20) - (weakest[0]?.score ?? 0)
          )} pts`,
    diagnosis: `${patternNote} Tu pilar con mayor margen de mejora en este periodo es ${weakest[0]?.label} (${weakest[0]?.score.toFixed(1)}/${weakest[0]?.maxScore} pts).`,
    actions: weakest.slice(0, 3).map((p) => ({
      title: p.label,
      impact: `+${Math.max(1, Math.round(p.maxScore - p.score))} pts potenciales`,
      detail: p.tip,
    })),
    habitFocus:
      prediction.weeklyPattern?.recommendation ||
      'Asegura tu proteína desde el desayuno y mantén actualizada Mi Despensa para evitar improvisar cenas.',
    source: 'local_coach',
  };
}

export async function optimizeShoppingCartWithAi(
  cartItems: {
    name: string;
    storeName: string;
    priceMxn: number;
    packageWeightG: number;
    units: number;
    protein100g: number;
    calories100g: number;
    sealsCount: number;
  }[],
  profile: FitLifeProfile,
  isDemo: boolean
): Promise<CartOptimizationResult> {
  if (!isDemo && isSupabaseConfigured() && (typeof navigator === 'undefined' || navigator.onLine)) {
    try {
      const { data, error } = await supabase.functions.invoke('fitlife-ai', {
        body: {
          action: 'optimize_cart',
          cart: cartItems,
          profile: {
            fitness_goal: profile.fitness_goal,
            calorie_goal: profile.calorie_goal,
            protein_goal: profile.protein_goal,
          },
        },
      });
      if (!error && data?.summary && Array.isArray(data.suggestions)) {
        return {
          summary: data.summary,
          healthGrade: data.healthGrade || 'B',
          suggestions: data.suggestions,
          source: 'gemini_edge',
        };
      }
    } catch {
      // fallback limpio
    }
  }

  const highSealItems = cartItems.filter((c) => c.sealsCount >= 2);
  const lowProteinCount = cartItems.filter((c) => c.protein100g < 8).length;
  const totalItems = Math.max(1, cartItems.length);
  const healthGrade: CartOptimizationResult['healthGrade'] =
    highSealItems.length === 0 ? 'A' : highSealItems.length <= 1 ? 'B' : 'C';

  const suggestions: CartOptimizationResult['suggestions'] = [];

  if (highSealItems.length > 0) {
    suggestions.push({
      targetProduct: highSealItems[0].name,
      swapIdea: 'Busca versión sin azúcar añadida o reducida en sodio en tu misma tienda',
      benefit: `Reduce sellos NOM-051 (actualmente ${highSealItems[0].sealsCount} sellos)`,
    });
  }
  if (lowProteinCount / totalItems > 0.6) {
    suggestions.push({
      targetProduct: 'Balance proteico del carrito',
      swapIdea: 'Suma claras pasteurizadas, pechuga de pollo, atún en agua o yogur griego 0%',
      benefit: `Acércate a tu meta de ${profile.protein_goal} g de proteína diarios a menor costo`,
    });
  }
  suggestions.push({
    targetProduct: 'Optimización de formato',
    swapIdea: 'Compara presentaciones familiares (Costco / Sam’s / City Club) para básicos secos y proteína congelada',
    benefit: 'Ahorro habitual de 15% a 30% por cada 100 g de proteína',
  });

  return {
    summary:
      healthGrade === 'A'
        ? 'Carrito excelente: predominan alimentos base con 0 sellos NOM-051 y buena relación calidad-precio.'
        : 'Tu carrito tiene buena base, pero detectamos oportunidades para bajar sellos NOM-051 y optimizar costo por proteína.',
    healthGrade,
    suggestions: suggestions.slice(0, 3),
    source: 'local_coach',
  };
}

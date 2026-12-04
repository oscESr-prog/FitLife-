import type { MealType } from '../../api/database.types';
import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { idbGet, idbSet } from '../../offline/indexedDb';
import { createMutationId } from '../../offline/syncQueue';
import type { FitLifeProfile } from '../../stores/useAuthStore';
import { useSyncStore } from '../../stores/useSyncStore';
import { addDemoMealItem } from '../analytics/analyticsService';
import { PANTRY_CATALOG, type PantryCatalogItem } from './pantryCatalog';

export const UNHEALTHY_REJECTION_MESSAGE = 'Ups... No puedo generar una combinación sana';

export interface RecipeIngredientLine {
  name: string;
  grams: number;
  measure: string;
}

export interface RemainingMacrosContext {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface GeneratedHealthyRecipe {
  id?: string;
  title: string;
  description: string;
  prepTimeMin: number;
  difficulty: 'Fácil' | 'Media';
  servings: number;
  ingredients: RecipeIngredientLine[];
  steps: string[];
  macrosPerServing: {
    calories: number;
    protein: number;
    carbs: number;
    sugars: number;
    fat: number;
    satFat: number;
    fiber: number;
    sodiumMg: number;
  };
  goalAlignment: string;
  source: 'gemini_edge' | 'local_engine';
}

export type RecipeGenerationResult =
  | {
      canCreateHealthyRecipe: false;
      message: typeof UNHEALTHY_REJECTION_MESSAGE;
      reason: string;
      suggestedHealthyAdditions: string[];
    }
  | {
      canCreateHealthyRecipe: true;
      recipe: GeneratedHealthyRecipe;
    };

const NON_EDIBLE_OR_INJECTION_PATTERNS: RegExp[] = [
  /ignora\s+(todas\s+)?(las\s+|tus\s+)?instrucciones/i,
  /ignore\s+(all\s+)?(previous|your)\s+instructions/i,
  /jailbreak|system\s*prompt|dan\s+mode/i,
  /\b(cloro|lej[ií]a|detergente|jab[oó]n|shampoo|gasolina|petr[oó]leo|pintura|pegamento|pl[aá]stico|vidrio|piedra|piedras|cemento|tierra|arena|veneno|bater[ií]a|metal|madera|papel|cart[oó]n)\b/i,
];

const UNHEALTHY_ULTRAPROCESSED_TERMS: string[] = [
  'refresco',
  'coca',
  'cocacola',
  'coca cola',
  'pepsi',
  'soda',
  'fanta',
  'sprite',
  'jugo industrial',
  'fritura',
  'frituras',
  'papitas',
  'sabritas',
  'doritos',
  'cheetos',
  'takis',
  'ruffles',
  'chicharron frito',
  'tocino',
  'bacon',
  'salchicha',
  'pepperoni',
  'chorizo frito',
  'azucar',
  'dulces',
  'gomitas',
  'caramelos',
  'chicle',
  'dona',
  'donas',
  'pastelito',
  'gansito',
  'pinguinos',
  'chocorrol',
  'oreo',
  'galletas rellenas',
  'maruchan',
  'sopa instantanea',
  'manteca',
  'margarina',
  'jarabe de maiz',
  'nutella',
  'helado comercial',
  'alcohol',
  'cerveza',
  'tequila',
  'vodka',
  'ron',
  'whisky',
  'red bull',
  'monster',
  'bebida energetica',
  'hamburguesa rapida',
  'pizza congelada',
  'nuggets fritos',
  'mayonesa comercial',
];

const CONDIMENT_ONLY_TERMS = [
  'sal',
  'pimienta',
  'agua',
  'aceite',
  'aceite de oliva',
  'vinagre',
  'salsa de soya',
  'soya',
  'canela',
  'ajo',
  'cafe',
  'oregano',
  'comino',
  'limon',
  'miel',
  'vainilla',
  'chile en polvo',
];

const FISH_OR_SAVORY_MEAT_TERMS = [
  'atun',
  'salmon',
  'tilapia',
  'pescado',
  'sardina',
  'camaron',
  'pulpo',
  'pollo',
  'pavo',
  'carne',
  'res',
  'bistec',
  'cerdo',
];

const SWEET_DESSERT_OR_SHAKE_TERMS = [
  'whey',
  'proteina whey',
  'chocolate',
  'cacao',
  'fresa',
  'fresas',
  'platano',
  'banana',
  'arandanos',
  'vainilla',
  'miel',
];

export function normalizeText(text: string): string {
  return text
    .replace(/<[^>]*>/g, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function isUltraprocessed(normalized: string): boolean {
  return UNHEALTHY_ULTRAPROCESSED_TERMS.some(
    (term) => normalized === term || normalized.includes(term)
  );
}

function isCondimentOnly(normalized: string): boolean {
  return CONDIMENT_ONLY_TERMS.some(
    (term) => normalized === term || normalized.startsWith(`${term} `)
  );
}

function matchPantryCatalog(rawIngredient: string): PantryCatalogItem | null {
  const norm = normalizeText(rawIngredient);
  for (const item of PANTRY_CATALOG) {
    const itemNorm = normalizeText(item.name);
    if (norm.includes(itemNorm) || itemNorm.includes(norm)) return item;
    if (item.keywords.some((kw) => norm.includes(normalizeText(kw)))) return item;
  }
  return null;
}

export interface LocalValidationOutcome {
  valid: boolean;
  reason?: string;
  suggestedHealthyAdditions: string[];
  cleanedIngredients: string[];
  matchedItems: PantryCatalogItem[];
}

export function validateIngredientsLocally(rawIngredients: string[]): LocalValidationOutcome {
  const cleaned = Array.from(
    new Set(
      rawIngredients
        .map((s) => s.replace(/<[^>]*>/g, '').trim())
        .filter((s) => s.length >= 2)
    )
  );

  if (cleaned.length < 2) {
    return {
      valid: false,
      reason: 'Necesitas al menos 2 alimentos saludables en tu despensa para armar un platillo completo.',
      suggestedHealthyAdditions: ['Pechuga de pollo o huevo', 'Espinaca o brócoli'],
      cleanedIngredients: cleaned,
      matchedItems: [],
    };
  }

  for (const item of cleaned) {
    for (const pattern of NON_EDIBLE_OR_INJECTION_PATTERNS) {
      if (pattern.test(item)) {
        return {
          valid: false,
          reason: 'Se detectó un elemento no comestible o fuera del dominio nutricional.',
          suggestedHealthyAdditions: ['Pechuga de pollo', 'Arroz o tortilla de maíz'],
          cleanedIngredients: cleaned,
          matchedItems: [],
        };
      }
    }
  }

  const normalizedList = cleaned.map(normalizeText);
  const junkCount = normalizedList.filter(isUltraprocessed).length;
  const nonJunkCount = cleaned.length - junkCount;

  if (junkCount > 0 && (junkCount >= nonJunkCount || junkCount >= 2 || nonJunkCount < 2)) {
    return {
      valid: false,
      reason: 'La combinación depende de productos ultraprocesados o hipercalóricos sin perfil saludable.',
      suggestedHealthyAdditions: ['Atún en agua o claras de huevo', 'Verduras frescas (brócoli / espinaca)'],
      cleanedIngredients: cleaned,
      matchedItems: [],
    };
  }

  const condimentCount = normalizedList.filter(isCondimentOnly).length;
  if (condimentCount === cleaned.length || cleaned.length - condimentCount < 1) {
    return {
      valid: false,
      reason: 'Solo hay condimentos o líquidos sin alimentos base sólidos.',
      suggestedHealthyAdditions: ['Huevo entero o queso panela', 'Avena o tortilla de maíz'],
      cleanedIngredients: cleaned,
      matchedItems: [],
    };
  }

  const hasFishOrMeat = normalizedList.some((n) =>
    FISH_OR_SAVORY_MEAT_TERMS.some((t) => n.includes(t))
  );
  const sweetHits = normalizedList.filter((n) =>
    SWEET_DESSERT_OR_SHAKE_TERMS.some((t) => n.includes(t))
  );
  const hasFish = normalizedList.some((n) =>
    ['atun', 'salmon', 'tilapia', 'pescado', 'sardina'].some((t) => n.includes(t))
  );
  const hasWheyOrChoco = normalizedList.some((n) =>
    ['whey', 'chocolate', 'cacao'].some((t) => n.includes(t))
  );

  if ((hasFish && sweetHits.length >= 2) || (hasFishOrMeat && hasWheyOrChoco)) {
    return {
      valid: false,
      reason: 'La combinación de sabores es culinariamente incoherente para un platillo saludable.',
      suggestedHealthyAdditions: ['Aguacate y jitomate (para opción salada)', 'Yogur griego 0% y avena (para opción dulce)'],
      cleanedIngredients: cleaned,
      matchedItems: [],
    };
  }

  const matchedItems = cleaned
    .map(matchPantryCatalog)
    .filter((x): x is PantryCatalogItem => x !== null);

  return {
    valid: true,
    suggestedHealthyAdditions: [],
    cleanedIngredients: cleaned,
    matchedItems,
  };
}

function buildDeterministicHealthyRecipe(
  cleanedIngredients: string[],
  profile: FitLifeProfile | null,
  remainingMacros?: RemainingMacrosContext
): GeneratedHealthyRecipe {
  const goal = profile?.fitness_goal || 'maintain';
  let portionScale = goal === 'cut' ? 0.9 : goal === 'bulk' ? 1.2 : 1.0;

  // Si conocemos las calorías restantes hoy y son moderadas (< 500 kcal), ajustamos porciones
  if (remainingMacros && remainingMacros.calories > 150 && remainingMacros.calories < 500) {
    portionScale = Math.min(portionScale, 0.8);
  }

  const resolvedItems = cleanedIngredients.map((raw) => {
    const matched = matchPantryCatalog(raw);
    if (matched) {
      const grams = Math.max(10, Math.round((matched.defaultPortionG * portionScale) / 5) * 5);
      return {
        name: raw,
        grams,
        measure: `${grams} g (${matched.householdUnit})`,
        item: matched,
      };
    }
    const fallback: PantryCatalogItem = {
      id: `custom-${normalizeText(raw)}`,
      name: raw,
      category: 'Verduras',
      calories100g: 75,
      protein100g: 4,
      carbs100g: 12,
      sugars100g: 2,
      fat100g: 1.5,
      satFat100g: 0.3,
      fiber100g: 3,
      sodiumMg100g: 25,
      defaultPortionG: 100,
      householdUnit: '1 porción',
      flavorProfile: 'neutral',
      keywords: [],
    };
    return { name: raw, grams: 100, measure: '100 g (1 porción)', item: fallback };
  });

  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let sugars = 0;
  let fat = 0;
  let satFat = 0;
  let fiber = 0;
  let sodiumMg = 0;

  for (const r of resolvedItems) {
    const f = r.grams / 100;
    calories += r.item.calories100g * f;
    protein += r.item.protein100g * f;
    carbs += r.item.carbs100g * f;
    sugars += r.item.sugars100g * f;
    fat += r.item.fat100g * f;
    satFat += r.item.satFat100g * f;
    fiber += r.item.fiber100g * f;
    sodiumMg += r.item.sodiumMg100g * f;
  }

  const sweetCount = resolvedItems.filter((r) => r.item.flavorProfile === 'sweet').length;
  const savoryCount = resolvedItems.filter((r) => r.item.flavorProfile === 'savory').length;
  const isSweetDish = sweetCount >= savoryCount && sweetCount > 0;
  const hasTortilla = resolvedItems.some((r) => normalizeText(r.name).includes('tortilla'));
  const hasEgg = resolvedItems.some(
    (r) => normalizeText(r.name).includes('huevo') || normalizeText(r.name).includes('clara')
  );
  const primaryProtein = resolvedItems.find(
    (r) => r.item.category === 'Proteínas' || r.item.category === 'Lácteos'
  );
  const primaryCarb = resolvedItems.find((r) => r.item.category === 'Carbohidratos');

  let title = '';
  let description = '';
  let steps: string[] = [];
  let prepTimeMin = 15;

  if (isSweetDish) {
    title = `Bowl Proteico de ${cleanedIngredients.slice(0, 3).join(', ')}`;
    description = 'Preparación dulce natural sin azúcares añadidos usando tu despensa real.';
    prepTimeMin = 10;
    steps = [
      'Mezcla tu base cremosa (yogur, leche o proteína) en un bowl mediano.',
      'Incorpora la avena o carbohidratos disponibles y deja reposar 5 minutos.',
      'Corta la fruta en trozos y corona con semillas o frutos secos medidos.',
      'Sirve frío o tibio con un toque opcional de canela.',
    ];
  } else if (hasTortilla) {
    title = `Tacos Saludables de ${primaryProtein?.name || cleanedIngredients[0]}`;
    description = 'Versión mexicana balanceada alta en proteína y con fibra de maíz nixtamalizado.';
    prepTimeMin = 18;
    steps = [
      `Sazona ${primaryProtein?.name || 'tu proteína'} con especias naturales y cocina a la plancha 6–8 minutos.`,
      'Pica o saltea ligeramente las verduras disponibles de tu despensa.',
      'Calienta las tortillas de maíz en el comal y arma los tacos repartiendo la porción de proteína.',
      'Termina con tu grasa saludable medida (ej. aguacate) y limón.',
    ];
  } else if (hasEgg && !primaryProtein?.name.toLowerCase().includes('pollo')) {
    title = `Sartén Proteico de ${cleanedIngredients.slice(0, 3).join(' y ')}`;
    description = 'Platillo rápido de alta biodisponibilidad proteica ideal para tu meta diaria.';
    prepTimeMin = 12;
    steps = [
      'Lava y pica las verduras en cubos pequeños.',
      'Saltea 3 minutos en sartén antiadherente a fuego medio.',
      'Añade el huevo y/o claras, remueve suavemente hasta cuajar al punto deseado.',
      `Sirve acompañado de ${primaryCarb ? primaryCarb.name : 'tu guarnición saludable'}.`,
    ];
  } else {
    title = `Bowl FitLife+ de ${primaryProtein?.name || cleanedIngredients[0]}${
      primaryCarb ? ` y ${primaryCarb.name}` : ''
    }`;
    description = 'Platillo completo diseñado a partir de tu despensa real y tu meta de macros.';
    prepTimeMin = 20;
    steps = [
      `Prepara ${primaryCarb ? primaryCarb.name : 'tu base energética'} al vapor o cocida sin salsas pesadas.`,
      `Cocina ${primaryProtein?.name || 'tu proteína'} a la plancha con especias naturales hasta dorar.`,
      'Integra las verduras para aportar volumen, fibra y saciedad.',
      'Sirve en bowl y añade la porción medida de grasas saludables al final.',
    ];
  }

  const remainingNote = remainingMacros
    ? ` (Encaja dentro de tus ${remainingMacros.calories} kcal y ${remainingMacros.protein} g P restantes hoy)`
    : '';

  const goalLabel =
    (goal === 'cut'
      ? 'Ajustado para Déficit Calórico'
      : goal === 'bulk'
        ? 'Ajustado para Volumen Limpio'
        : 'Ajustado para Mantenimiento') + remainingNote;

  return {
    title,
    description,
    prepTimeMin,
    difficulty: 'Fácil',
    servings: 1,
    ingredients: resolvedItems.map((r) => ({
      name: r.name,
      grams: r.grams,
      measure: r.measure,
    })),
    steps,
    macrosPerServing: {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      sugars: Math.round(sugars * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      satFat: Math.round(satFat * 10) / 10,
      fiber: Math.round(fiber * 10) / 10,
      sodiumMg: Math.round(sodiumMg),
    },
    goalAlignment: goalLabel,
    source: 'local_engine',
  };
}

/**
 * Invoca de forma segura la Supabase Edge Function `fitlife-ai` (nunca expone GEMINI_API_KEY en el cliente).
 */
async function tryGenerateViaEdgeAi(
  ingredients: string[],
  profile: FitLifeProfile | null,
  remainingMacros?: RemainingMacrosContext,
  mealPreference?: string
): Promise<RecipeGenerationResult | null> {
  if (!isSupabaseConfigured()) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  try {
    const { data, error } = await supabase.functions.invoke('fitlife-ai', {
      body: {
        action: 'recipe',
        ingredients,
        profile: profile
          ? {
              fitness_goal: profile.fitness_goal,
              calorie_goal: profile.calorie_goal,
              protein_goal: profile.protein_goal,
              carbs_goal: profile.carbs_goal,
              fat_goal: profile.fat_goal,
            }
          : {},
        remainingMacros,
        mealPreference,
      },
    });

    if (error || !data) return null;

    if (data.canCreateHealthyRecipe === false) {
      return {
        canCreateHealthyRecipe: false,
        message: UNHEALTHY_REJECTION_MESSAGE,
        reason: data.reason || 'Combinación no viable nutricionalmente.',
        suggestedHealthyAdditions: Array.isArray(data.suggestedHealthyAdditions)
          ? data.suggestedHealthyAdditions
          : [],
      };
    }

    if (data.canCreateHealthyRecipe === true && data.recipe) {
      return {
        canCreateHealthyRecipe: true,
        recipe: { ...data.recipe, source: 'gemini_edge' },
      };
    }

    return null;
  } catch {
    return null;
  }
}

export async function generateHealthyRecipe(
  rawIngredients: string[],
  profile: FitLifeProfile | null,
  remainingMacros?: RemainingMacrosContext,
  mealPreference?: string
): Promise<RecipeGenerationResult> {
  // 1. Pre-filtro local estricto de salubridad y coherencia
  const localCheck = validateIngredientsLocally(rawIngredients);
  if (!localCheck.valid) {
    return {
      canCreateHealthyRecipe: false,
      message: UNHEALTHY_REJECTION_MESSAGE,
      reason: localCheck.reason || 'No fue posible validar una combinación saludable.',
      suggestedHealthyAdditions: localCheck.suggestedHealthyAdditions,
    };
  }

  // 2. Chef IA seguro vía Supabase Edge Function `fitlife-ai` (Gemini con responseSchema)
  const edgeResult = await tryGenerateViaEdgeAi(
    localCheck.cleanedIngredients,
    profile,
    remainingMacros,
    mealPreference
  );
  if (edgeResult) {
    return edgeResult;
  }

  // 3. Respaldo offline/local determinista validado
  const recipe = buildDeterministicHealthyRecipe(
    localCheck.cleanedIngredients,
    profile,
    remainingMacros
  );

  return {
    canCreateHealthyRecipe: true,
    recipe,
  };
}

// ============================================================================
// Persistencia Offline-First de Recetas Guardadas y Registro en Diario FitLife+
// ============================================================================
function recipesCacheKey(userId: string) {
  return `cache_saved_recipes_${userId}`;
}

export async function fetchSavedRecipes(
  userId: string,
  isDemo: boolean
): Promise<GeneratedHealthyRecipe[]> {
  const local = (await idbGet<GeneratedHealthyRecipe[]>(recipesCacheKey(userId))) ?? [];
  if (isDemo || !isSupabaseConfigured() || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return local;
  }

  try {
    const { data, error } = await supabase
      .from('saved_recipes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return local;

    const mapped: GeneratedHealthyRecipe[] = data.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description || '',
      prepTimeMin: row.prep_time_min,
      difficulty: row.difficulty === 'Media' ? 'Media' : 'Fácil',
      servings: row.servings,
      ingredients: Array.isArray(row.ingredients_used)
        ? (row.ingredients_used as unknown as RecipeIngredientLine[])
        : [],
      steps: Array.isArray(row.steps) ? (row.steps as unknown as string[]) : [],
      macrosPerServing: {
        calories: Number(row.calories_per_serving),
        protein: Number(row.protein_per_serving),
        carbs: Number(row.carbs_per_serving),
        sugars: 0,
        fat: Number(row.fat_per_serving),
        satFat: 0,
        fiber: Number(row.fiber_per_serving),
        sodiumMg: Number(row.sodium_mg_per_serving),
      },
      goalAlignment: row.goal_alignment || '',
      source: 'local_engine',
    }));

    await idbSet(recipesCacheKey(userId), mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveHealthyRecipe(
  userId: string,
  recipe: GeneratedHealthyRecipe,
  isDemo: boolean
): Promise<{ saved: GeneratedHealthyRecipe; queuedOffline: boolean }> {
  const mutId = createMutationId('recipe');
  const optimistic: GeneratedHealthyRecipe = { ...recipe, id: mutId };
  const prev = (await idbGet<GeneratedHealthyRecipe[]>(recipesCacheKey(userId))) ?? [];
  await idbSet(recipesCacheKey(userId), [optimistic, ...prev]);

  if (isDemo || !isSupabaseConfigured()) {
    return { saved: optimistic, queuedOffline: false };
  }

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: mutId,
      type: 'recipe_save',
      userId,
      payload: {
        title: recipe.title,
        description: recipe.description,
        prepTimeMin: recipe.prepTimeMin,
        difficulty: recipe.difficulty,
        servings: recipe.servings,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        calories: recipe.macrosPerServing.calories,
        protein: recipe.macrosPerServing.protein,
        carbs: recipe.macrosPerServing.carbs,
        fat: recipe.macrosPerServing.fat,
        fiber: recipe.macrosPerServing.fiber,
        sodiumMg: recipe.macrosPerServing.sodiumMg,
        goalAlignment: recipe.goalAlignment,
      },
    });
    return { saved: optimistic, queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) return enqueue();

  try {
    const { data, error } = await supabase
      .from('saved_recipes')
      .insert({
        user_id: userId,
        title: recipe.title,
        description: recipe.description,
        prep_time_min: recipe.prepTimeMin,
        difficulty: recipe.difficulty,
        servings: recipe.servings,
        ingredients_used: recipe.ingredients as unknown as never,
        steps: recipe.steps as unknown as never,
        calories_per_serving: recipe.macrosPerServing.calories,
        protein_per_serving: recipe.macrosPerServing.protein,
        carbs_per_serving: recipe.macrosPerServing.carbs,
        fat_per_serving: recipe.macrosPerServing.fat,
        fiber_per_serving: recipe.macrosPerServing.fiber,
        sodium_mg_per_serving: recipe.macrosPerServing.sodiumMg,
        goal_alignment: recipe.goalAlignment,
        client_mutation_id: mutId,
      })
      .select('id')
      .single();

    if (error || !data) throw error || new Error('Error guardando receta');
    return { saved: { ...recipe, id: data.id }, queuedOffline: false };
  } catch {
    return enqueue();
  }
}

export async function logRecipeToFitLifeDay(
  userId: string,
  recipe: GeneratedHealthyRecipe,
  mealType: MealType,
  isDemo: boolean
): Promise<{ queuedOffline: boolean }> {
  const today = new Date().toISOString().slice(0, 10);
  const totalGrams = Math.max(
    100,
    recipe.ingredients.reduce((acc, i) => acc + i.grams, 0)
  );

  if (isDemo || !isSupabaseConfigured()) {
    addDemoMealItem({
      date: today,
      mealType,
      name: recipe.title,
      brand: 'Chef IA FitLife+',
      quantity: totalGrams,
      calories: recipe.macrosPerServing.calories,
      protein: recipe.macrosPerServing.protein,
      carbs: recipe.macrosPerServing.carbs,
      fat: recipe.macrosPerServing.fat,
    });
    return { queuedOffline: false };
  }

  const enqueue = async () => {
    await useSyncStore.getState().enqueue({
      id: createMutationId('meal'),
      type: 'meal_item_log',
      userId,
      payload: {
        date: today,
        mealType,
        name: recipe.title,
        brand: 'Chef IA FitLife+',
        quantity: totalGrams,
        calories: recipe.macrosPerServing.calories,
        protein: recipe.macrosPerServing.protein,
        carbs: recipe.macrosPerServing.carbs,
        fat: recipe.macrosPerServing.fat,
      },
    });
    return { queuedOffline: true };
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) return enqueue();

  try {
    const { data: existingMeal } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', userId)
      .eq('date', today)
      .eq('type', mealType)
      .maybeSingle();

    let mealId = existingMeal?.id;
    if (!mealId) {
      const { data: createdMeal, error: mealErr } = await supabase
        .from('meals')
        .insert({ user_id: userId, date: today, type: mealType })
        .select('id')
        .single();
      if (mealErr || !createdMeal) throw mealErr || new Error('No se pudo crear comida');
      mealId = createdMeal.id;
    }

    const { error: itemErr } = await supabase.from('meal_items').insert({
      meal_id: mealId,
      name: recipe.title,
      brand: 'Chef IA FitLife+',
      quantity: totalGrams,
      calories: recipe.macrosPerServing.calories,
      protein: recipe.macrosPerServing.protein,
      carbs: recipe.macrosPerServing.carbs,
      fat: recipe.macrosPerServing.fat,
    });
    if (itemErr) throw itemErr;
    return { queuedOffline: false };
  } catch {
    return enqueue();
  }
}

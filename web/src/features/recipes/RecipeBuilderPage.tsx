import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Bot,
  CalendarPlus,
  Camera,
  ChefHat,
  Clock,
  Loader2,
  Lock,
  Package,
  Plus,
  Share2,
  ShoppingCart,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import type { MealType } from '../../api/database.types';
import { useAuthStore } from '../../stores/useAuthStore';
import { useShoppingDraftStore } from '../../stores/useShoppingDraftStore';
import {
  requestScreenWakeLock,
  shareOrCopyText,
  vibrateDevice,
} from '../../services/deviceHardwareService';
import { sendFitLifeNotification } from '../../services/notificationService';
import { usePeriodAnalytics } from '../analytics/usePeriodAnalytics';
import { fetchUserPantry } from '../pantry/pantryService';
import {
  fetchSavedRecipes,
  generateHealthyRecipe,
  logRecipeToFitLifeDay,
  saveHealthyRecipe,
  type GeneratedHealthyRecipe,
  type RecipeGenerationResult,
} from './healthyRecipeService';
import { NutritionFactsLabel } from '../../components/nutrition/NutritionFactsLabel';

const MEAL_TYPE_OPTIONS: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: 'Desayuno' },
  { id: 'lunch', label: 'Comida' },
  { id: 'dinner', label: 'Cena' },
  { id: 'snack', label: 'Snack' },
];

export const RecipeBuilderPage: React.FC = () => {
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile)!;
  const isDemo = useAuthStore((s) => s.isDemo);
  const shoppingItems = useShoppingDraftStore((s) => s.items);
  const { todayStats } = usePeriodAnalytics();

  // CERO ingredientes quemados: inicia vacío y se alimenta de Mi Despensa real
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [pantrySyncedOnce, setPantrySyncedOnce] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [mealPreference, setMealPreference] = useState<MealType>('lunch');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<RecipeGenerationResult | null>(null);
  const [actionStatus, setActionStatus] = useState('');
  const [savingRecipe, setSavingRecipe] = useState(false);
  const [loggingRecipe, setLoggingRecipe] = useState(false);
  const [cookingWakeLock, setCookingWakeLock] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const customInputId = useId();

  useEffect(() => {
    document.title = 'Chef IA y Recetas Saludables | FitLife+';
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
      }
    };
  }, []);

  const { data: pantryItems = [], isLoading: loadingPantry } = useQuery({
    queryKey: ['user-pantry', profile.id, isDemo],
    queryFn: () => fetchUserPantry(profile.id, isDemo),
  });

  const availablePantry = useMemo(
    () => pantryItems.filter((i) => i.status === 'available' || i.status === 'low'),
    [pantryItems]
  );

  // Sincronizar automáticamente los ingredientes REALES disponibles en Mi Despensa
  useEffect(() => {
    if (!loadingPantry && !pantrySyncedOnce && availablePantry.length > 0) {
      setSelectedIngredients(availablePantry.slice(0, 8).map((i) => i.name));
      setPantrySyncedOnce(true);
    }
  }, [loadingPantry, pantrySyncedOnce, availablePantry]);

  const { data: savedRecipes = [] } = useQuery({
    queryKey: ['saved-recipes', profile.id, isDemo],
    queryFn: () => fetchSavedRecipes(profile.id, isDemo),
  });

  const addIngredient = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setSelectedIngredients((prev) =>
      prev.some((x) => x.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
  };

  const removeIngredient = (name: string) => {
    setSelectedIngredients((prev) => prev.filter((x) => x !== name));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    customInput
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach(addIngredient);
    setCustomInput('');
  };

  const handleLoadFromShopping = () => {
    if (shoppingItems.length === 0) {
      setActionStatus('Tu lista en Compras MX está vacía.');
      return;
    }
    setSelectedIngredients(shoppingItems.map((i) => i.name));
    setActionStatus(`Cargados ${shoppingItems.length} productos desde Compras MX.`);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setActionStatus('');
    try {
      const mealLabel =
        MEAL_TYPE_OPTIONS.find((m) => m.id === mealPreference)?.label || 'Comida';
      const res = await generateHealthyRecipe(
        selectedIngredients,
        profile,
        todayStats.remaining,
        mealLabel
      );
      setResult(res);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveRecipe = async (recipe: GeneratedHealthyRecipe) => {
    setSavingRecipe(true);
    setActionStatus('');
    try {
      const { queuedOffline } = await saveHealthyRecipe(profile.id, recipe, isDemo);
      await queryClient.invalidateQueries({ queryKey: ['saved-recipes'] });
      vibrateDevice('success');
      void sendFitLifeNotification({
        title: 'Receta guardada en FitLife+',
        body: `"${recipe.title}" (${recipe.macrosPerServing.calories} kcal) ya está en tu recetario.`,
        tag: 'fitlife-recipe-saved',
        url: '/app/recetas',
      });
      setActionStatus(
        queuedOffline
          ? 'Receta guardada localmente (se sincronizará al reconectar).'
          : 'Receta guardada en tu recetario personal de FitLife+.'
      );
    } finally {
      setSavingRecipe(false);
    }
  };

  const handleToggleCookingWakeLock = async () => {
    if (cookingWakeLock && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setCookingWakeLock(false);
      return;
    }
    const sentinel = await requestScreenWakeLock();
    if (sentinel) {
      wakeLockRef.current = sentinel;
      setCookingWakeLock(true);
      vibrateDevice('tap');
      sentinel.addEventListener('release', () => setCookingWakeLock(false));
      setActionStatus('Modo Cocina activado: la pantalla permanecerá encendida mientras preparas.');
    } else {
      setActionStatus('Screen Wake Lock no disponible en este navegador.');
    }
  };

  const handleShareRecipe = async (recipe: GeneratedHealthyRecipe) => {
    const res = await shareOrCopyText({
      title: `Receta FitLife+: ${recipe.title}`,
      text: `${recipe.description}\nMacros por porción: ${recipe.macrosPerServing.calories} kcal · ${recipe.macrosPerServing.protein}g P · ${recipe.macrosPerServing.carbs}g C · ${recipe.macrosPerServing.fat}g G`,
      url: window.location.href,
    });
    setActionStatus(
      res === 'shared'
        ? 'Receta compartida mediante el selector nativo del dispositivo.'
        : res === 'copied'
          ? 'Receta copiada al portapapeles.'
          : 'No se pudo compartir la receta.'
    );
  };

  const handleLogToToday = async (recipe: GeneratedHealthyRecipe) => {
    setLoggingRecipe(true);
    setActionStatus('');
    try {
      const { queuedOffline } = await logRecipeToFitLifeDay(
        profile.id,
        recipe,
        mealPreference,
        isDemo
      );
      await queryClient.invalidateQueries({ queryKey: ['analytics-dataset'] });
      const label = MEAL_TYPE_OPTIONS.find((m) => m.id === mealPreference)?.label ?? 'Comida';
      setActionStatus(
        queuedOffline
          ? `"${recipe.title}" guardada localmente para tu ${label} de hoy (se sincronizará al reconectar).`
          : `"${recipe.title}" registrada en tu ${label} de hoy en FitLife+.`
      );
    } finally {
      setLoggingRecipe(false);
    }
  };

  const totalRecipeWeightG = (recipe: GeneratedHealthyRecipe) =>
    Math.max(
      100,
      recipe.ingredients.reduce((acc, i) => acc + i.grams, 0)
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0 flex items-center gap-2.5">
            <Bot size={28} className="text-[var(--fl-carbs)]" aria-hidden="true" />
            Chef IA &amp; Recetas Saludables
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Conectado directamente a <strong>Mi Despensa</strong> real y a tus{' '}
            <strong>macros restantes de hoy</strong>. Si la combinación no es saludable, te lo
            indicará sin inventar recetas forzadas.
          </p>
        </div>

        {/* Contexto en vivo de macros restantes del día */}
        <div className="fl-card px-4 py-2.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-[var(--fl-text-muted)]">Te restan hoy:</span>
          <strong className="tabular-nums">{todayStats.remaining.calories} kcal</strong>
          <strong className="tabular-nums text-[var(--fl-protein)]">
            {todayStats.remaining.protein}g P
          </strong>
          <strong className="tabular-nums text-[var(--fl-carbs)]">
            {todayStats.remaining.carbs}g C
          </strong>
          <strong className="tabular-nums text-[var(--fl-fat)]">
            {todayStats.remaining.fat}g G
          </strong>
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Panel Izquierdo: Despensa Real del Usuario */}
        <section aria-labelledby="real-pantry-heading" className="xl:col-span-5 fl-card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="real-pantry-heading" className="text-lg font-extrabold m-0">
              Tu Despensa Real ({availablePantry.length})
            </h2>
            <Link
              to="/app/despensa"
              className="text-xs font-bold text-[var(--fl-fat)] no-underline hover:underline"
            >
              Gestionar despensa →
            </Link>
          </div>

          {availablePantry.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[var(--fl-surface-elevated)] border border-dashed border-[var(--fl-border)] space-y-3 text-center">
              <Package size={30} className="mx-auto text-[var(--fl-text-muted)]" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold m-0">
                  Aún no has cargado alimentos en Mi Despensa
                </h3>
                <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                  Para crear recetas basadas en lo que realmente tienes, escanea tu refri/ticket,
                  importa desde Compras MX o escribe los ingredientes abajo.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  to="/app/despensa"
                  className="fl-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 no-underline"
                >
                  <Camera size={14} aria-hidden="true" />
                  <span>Cargar Mi Despensa</span>
                </Link>
                {shoppingItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleLoadFromShopping}
                    className="fl-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingCart size={14} aria-hidden="true" />
                    <span>Traer de Compras ({shoppingItems.length})</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                Activa o desactiva los productos reales disponibles en tu casa:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                {availablePantry.map((item) => {
                  const active = selectedIngredients.some(
                    (x) => x.toLowerCase() === item.name.toLowerCase()
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        active ? removeIngredient(item.name) : addIngredient(item.name)
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        active
                          ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)] border-[var(--fl-carbs)]'
                          : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Entrada manual puntual */}
          <form onSubmit={handleAddCustom} className="space-y-1.5 pt-2 border-t border-[var(--fl-border)]">
            <label
              htmlFor={customInputId}
              className="block text-xs font-semibold text-[var(--fl-text-secondary)]"
            >
              Agregar ingredientes para esta receta (separados por coma)
            </label>
            <div className="flex gap-2">
              <input
                id={customInputId}
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Ej: huevo, espinaca, tortilla de maíz..."
                className="flex-1 px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm"
              />
              <button
                type="submit"
                className="fl-btn-secondary px-3.5 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Añadir</span>
              </button>
            </div>
          </form>

          {/* Selección actual + tiempo de comida */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">Ingredientes a combinar ({selectedIngredients.length})</span>
              {selectedIngredients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIngredients([])}
                  className="text-[var(--fl-danger)] font-semibold bg-transparent border-0 cursor-pointer hover:underline"
                >
                  Limpiar
                </button>
              )}
            </div>

            {selectedIngredients.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedIngredients.map((ing) => (
                  <span
                    key={ing}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] text-xs font-bold"
                  >
                    <span>{ing}</span>
                    <button
                      type="button"
                      aria-label={`Quitar ${ing}`}
                      onClick={() => removeIngredient(ing)}
                      className="inline-flex bg-transparent border-0 text-inherit cursor-pointer p-0"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-semibold text-[var(--fl-text-secondary)]">Para:</span>
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={mealPreference === opt.id}
                  onClick={() => setMealPreference(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    mealPreference === opt.id
                      ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                      : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerate()}
            className="fl-btn-primary w-full py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                <span>Chef IA creando tu receta...</span>
              </>
            ) : (
              <>
                <Sparkles size={17} aria-hidden="true" />
                <span>Generar Receta Saludable con IA</span>
              </>
            )}
          </button>
        </section>

        {/* Panel Derecho: Resultado + Recetario */}
        <div className="xl:col-span-7 space-y-6">
          {actionStatus && (
            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-xl bg-[var(--fl-carbs)]/15 border border-[var(--fl-carbs)]/40 text-xs font-bold text-[var(--fl-carbs)]"
            >
              {actionStatus}
            </div>
          )}

          {!result && (
            <div className="fl-card p-10 text-center space-y-3">
              <ChefHat size={40} className="mx-auto text-[var(--fl-carbs)]" aria-hidden="true" />
              <h2 className="text-lg font-extrabold m-0">Chef IA listo para cocinar contigo</h2>
              <p className="text-sm text-[var(--fl-text-secondary)] max-w-md mx-auto m-0">
                Selecciona los ingredientes reales que tienes en casa a la izquierda y pulsa{' '}
                <strong>Generar Receta Saludable con IA</strong>. Adaptaremos porciones a tus{' '}
                <strong>{todayStats.remaining.calories} kcal restantes</strong> del día.
              </p>
            </div>
          )}

          {result && !result.canCreateHealthyRecipe && (
            <section
              role="alert"
              className="fl-card p-8 border-[var(--fl-danger)]/50 bg-[var(--fl-danger)]/10 text-center space-y-4"
            >
              <AlertTriangle size={40} className="mx-auto text-[var(--fl-danger)]" aria-hidden="true" />
              <h2 className="text-2xl font-black text-[var(--fl-text-primary)] m-0">
                {result.message}
              </h2>
              <p className="text-sm text-[var(--fl-text-secondary)] max-w-lg mx-auto m-0">
                {result.reason}
              </p>
              {result.suggestedHealthyAdditions.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-bold text-[var(--fl-text-primary)] m-0">
                    Ingredientes saludables que desbloquearían una gran receta:
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {result.suggestedHealthyAdditions.map((sug) => (
                      <Link
                        key={sug}
                        to={`/app/compras?q=${encodeURIComponent(sug.split(' ')[0])}`}
                        className="px-3 py-1.5 rounded-full bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] text-xs font-bold text-[var(--fl-carbs)] no-underline hover:underline"
                      >
                        + Buscar {sug} en Compras MX
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {result && result.canCreateHealthyRecipe && (
            <article className="fl-card p-6 space-y-6">
              <header className="space-y-2 border-b border-[var(--fl-border)] pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="px-2.5 py-1 rounded-full bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)]">
                    {result.recipe.source === 'gemini_edge'
                      ? 'Receta Creada con Gemini IA'
                      : 'Combinación Sana Validada'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--fl-text-muted)]">
                    <Clock size={13} aria-hidden="true" />
                    {result.recipe.prepTimeMin} min · {result.recipe.difficulty}
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold m-0">{result.recipe.title}</h2>
                <p className="text-sm text-[var(--fl-text-secondary)] m-0">
                  {result.recipe.description}
                </p>
                <p className="text-xs font-semibold text-[var(--fl-fat)] m-0">
                  {result.recipe.goalAlignment}
                </p>
              </header>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
                  <span className="text-xs text-[var(--fl-text-muted)] block">Calorías</span>
                  <strong className="text-xl font-black">
                    {result.recipe.macrosPerServing.calories} kcal
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
                  <span className="text-xs text-[var(--fl-text-muted)] block">Proteína</span>
                  <strong className="text-xl font-black text-[var(--fl-protein)]">
                    {result.recipe.macrosPerServing.protein} g
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
                  <span className="text-xs text-[var(--fl-text-muted)] block">Carbohidratos</span>
                  <strong className="text-xl font-black text-[var(--fl-carbs)]">
                    {result.recipe.macrosPerServing.carbs} g
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
                  <span className="text-xs text-[var(--fl-text-muted)] block">Grasas</span>
                  <strong className="text-xl font-black text-[var(--fl-fat)]">
                    {result.recipe.macrosPerServing.fat} g
                  </strong>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold m-0">Cantidades sugeridas (1 porción)</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--fl-text-secondary)]">
                    {result.recipe.ingredients.map((ing) => (
                      <li key={ing.name}>
                        <strong className="text-[var(--fl-text-primary)]">{ing.name}:</strong>{' '}
                        {ing.measure}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold m-0">Preparación paso a paso</h3>
                  <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--fl-text-secondary)]">
                    {result.recipe.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={cookingWakeLock}
                    onClick={() => void handleToggleCookingWakeLock()}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      cookingWakeLock
                        ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)] border-[var(--fl-carbs)]'
                        : 'bg-[var(--fl-surface)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                    }`}
                  >
                    {cookingWakeLock ? <Lock size={13} aria-hidden="true" /> : <Unlock size={13} aria-hidden="true" />}
                    <span>{cookingWakeLock ? 'Modo Cocina ON' : 'Mantener pantalla'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareRecipe(result.recipe)}
                    className="fl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 size={13} aria-hidden="true" />
                    <span>Compartir</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingRecipe}
                  onClick={() => void handleSaveRecipe(result.recipe)}
                  className="fl-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bookmark size={14} aria-hidden="true" />
                  <span>{savingRecipe ? 'Guardando...' : 'Guardar Receta'}</span>
                </button>
                <button
                  type="button"
                  disabled={loggingRecipe}
                  onClick={() => void handleLogToToday(result.recipe)}
                  className="fl-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarPlus size={14} aria-hidden="true" />
                  <span>
                    {loggingRecipe
                      ? 'Registrando...'
                      : `+ Registrar en mi ${
                          MEAL_TYPE_OPTIONS.find((m) => m.id === mealPreference)?.label
                        } de hoy`}
                  </span>
                </button>
                </div>
              </div>

              <div className="pt-2">
                {(() => {
                  const weight = totalRecipeWeightG(result.recipe);
                  const factor = 100 / weight;
                  return (
                    <NutritionFactsLabel
                      productName={result.recipe.title}
                      brand="Chef IA FitLife+"
                      packageLabel={`1 porción (${weight} g aprox.)`}
                      packageWeightG={weight}
                      defaultPortionG={weight}
                      nutrientsPer100={{
                        calories: Math.round(result.recipe.macrosPerServing.calories * factor),
                        protein: Math.round(result.recipe.macrosPerServing.protein * factor * 10) / 10,
                        carbs: Math.round(result.recipe.macrosPerServing.carbs * factor * 10) / 10,
                        sugars: Math.round(result.recipe.macrosPerServing.sugars * factor * 10) / 10,
                        fat: Math.round(result.recipe.macrosPerServing.fat * factor * 10) / 10,
                        satFat: Math.round(result.recipe.macrosPerServing.satFat * factor * 10) / 10,
                        fiber: Math.round(result.recipe.macrosPerServing.fiber * factor * 10) / 10,
                        sodiumMg: Math.round(result.recipe.macrosPerServing.sodiumMg * factor),
                      }}
                    />
                  );
                })()}
              </div>
            </article>
          )}

          {/* Recetas guardadas */}
          <section aria-labelledby="saved-recipes-heading" className="fl-card p-5 space-y-3">
            <h2 id="saved-recipes-heading" className="text-base font-extrabold m-0 flex items-center gap-2">
              <BookmarkCheck size={17} className="text-[var(--fl-carbs)]" aria-hidden="true" />
              Mis recetas guardadas ({savedRecipes.length})
            </h2>
            {savedRecipes.length === 0 ? (
              <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                Tus recetas guardadas aparecerán aquí (disponibles también sin conexión).
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {savedRecipes.map((rec, idx) => (
                  <div
                    key={rec.id || idx}
                    className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-2"
                  >
                    <h3 className="text-sm font-bold m-0 leading-snug">{rec.title}</h3>
                    <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                      {rec.macrosPerServing.calories} kcal · {rec.macrosPerServing.protein}g P ·{' '}
                      {rec.macrosPerServing.carbs}g C · {rec.macrosPerServing.fat}g G
                    </p>
                    <button
                      type="button"
                      onClick={() => setResult({ canCreateHealthyRecipe: true, recipe: rec })}
                      className="fl-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                    >
                      Ver ficha completa
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

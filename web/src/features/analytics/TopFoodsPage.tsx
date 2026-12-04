import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Flame, PackagePlus, Repeat, Scale, ShoppingCart, Trophy } from 'lucide-react';
import {
  computeTopFoods,
  type TopFoodEntry,
  type TopFoodMetric,
} from '../../utils/nutritionAnalytics';
import { PeriodSelectorBar, usePeriodAnalytics } from './usePeriodAnalytics';
import { addPantryItem } from '../pantry/pantryService';

const METRICS: { id: TopFoodMetric; label: string; icon: React.ComponentType<{ size?: number }> }[] =
  [
    { id: 'frequency', label: 'Por frecuencia', icon: Repeat },
    { id: 'grams', label: 'Por volumen (g)', icon: Scale },
    { id: 'calories', label: 'Impacto calórico', icon: Flame },
    { id: 'protein', label: 'Aporte proteico', icon: Trophy },
  ];

export const TopFoodsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, isDemo, isLoading, mealItems } = usePeriodAnalytics();
  const [metric, setMetric] = useState<TopFoodMetric>('frequency');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    document.title = 'Top Alimentos Consumidos | FitLife+';
  }, []);

  const topFoods = useMemo(() => computeTopFoods(mealItems, metric, 10), [mealItems, metric]);

  const maxMetricVal = useMemo(() => {
    if (topFoods.length === 0) return 1;
    return Math.max(
      1,
      ...topFoods.map((f) => {
        if (metric === 'grams') return f.totalGrams;
        if (metric === 'calories') return f.totalCalories;
        if (metric === 'protein') return f.totalProtein;
        return f.frequency;
      })
    );
  }, [topFoods, metric]);

  const handleSearchInCompras = (foodName: string) => {
    const keyword = foodName.split(/[/(,]/)[0].trim();
    navigate(`/app/compras?q=${encodeURIComponent(keyword)}`);
  };

  const handleAddToPantry = async (food: TopFoodEntry) => {
    const factor = 100 / Math.max(1, food.totalGrams);
    await addPantryItem(
      profile.id,
      {
        name: food.name,
        brand: food.brand,
        quantity_g: Math.max(100, food.avgPortionG),
        unit_label: `${Math.max(100, food.avgPortionG)} g`,
        category: 'General',
        status: 'available',
        source: 'manual',
        nutrition_per_100g: {
          calories: Math.round(food.totalCalories * factor),
          protein: Math.round(food.totalProtein * factor * 10) / 10,
          carbs: 0,
          fat: 0,
        },
      },
      isDemo
    );
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setFeedback(`"${food.name}" añadido a Mi Despensa como disponible.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Top 10 Alimentos Consumidos
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Ranking real de tus comidas registradas. Busca precios actuales en tiendas MX o añádelos a tu despensa.
          </p>
        </div>
        <PeriodSelectorBar />
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--fl-carbs)]/15 border border-[var(--fl-carbs)]/40 text-xs font-bold text-[var(--fl-carbs)]"
        >
          {feedback}
        </div>
      )}

      <section aria-labelledby="top-list-heading" className="fl-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="top-list-heading" className="text-lg font-extrabold m-0">
            Ordenar ranking por
          </h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Criterio de ranking">
            {METRICS.map((m) => {
              const Icon = m.icon;
              const active = metric === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMetric(m.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                      : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)] hover:text-[var(--fl-text-primary)]'
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-[var(--fl-text-secondary)] animate-pulse">
            Analizando tu historial de alimentos...
          </div>
        ) : topFoods.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] text-sm text-[var(--fl-text-secondary)]">
            Aún no hay alimentos registrados en el periodo seleccionado.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="top-foods-table-caption"
            className="fl-table-wrapper"
          >
            <table className="fl-table fl-table--stack">
              <caption id="top-foods-table-caption" className="visually-hidden">
                Top 10 alimentos más consumidos ordenados por {metric}
              </caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Alimento</th>
                  <th scope="col">Métrica</th>
                  <th scope="col">Resumen</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {topFoods.map((food, idx) => {
                  const rawVal =
                    metric === 'grams'
                      ? food.totalGrams
                      : metric === 'calories'
                        ? food.totalCalories
                        : metric === 'protein'
                          ? food.totalProtein
                          : food.frequency;
                  const widthPct = Math.max(8, Math.round((rawVal / maxMetricVal) * 100));
                  const barColor =
                    metric === 'protein'
                      ? 'var(--fl-protein)'
                      : metric === 'calories'
                        ? 'var(--fl-warning)'
                        : metric === 'grams'
                          ? 'var(--fl-fat)'
                          : 'var(--fl-carbs)';

                  const primaryDisplay =
                    metric === 'grams'
                      ? `${food.totalGrams.toLocaleString('es-MX')} g`
                      : metric === 'calories'
                        ? `${food.totalCalories.toLocaleString('es-MX')} kcal (${food.caloriesPct}%)`
                        : metric === 'protein'
                          ? `${food.totalProtein.toFixed(1)} g P (${food.proteinPct}%)`
                          : `${food.frequency} registros`;

                  return (
                    <tr key={food.key}>
                      <td data-label="Posición" className="font-extrabold text-[var(--fl-text-muted)]">
                        {idx + 1}
                      </td>
                      <th scope="row">
                        <div className="font-bold text-[var(--fl-text-primary)]">{food.name}</div>
                        <div className="text-[11px] font-normal text-[var(--fl-text-muted)]">
                          {food.brand ? `${food.brand} · ` : ''}~{food.avgPortionG} g/toma
                        </div>
                      </th>
                      <td data-label="Métrica" className="min-w-44">
                        <div className="space-y-1.5 w-full">
                          <div className="text-xs font-bold tabular-nums">{primaryDisplay}</div>
                          <div className="h-2 w-full rounded-full bg-[var(--fl-surface-secondary)] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                            />
                          </div>
                        </div>
                      </td>
                      <td data-label="Totales" className="text-xs text-[var(--fl-text-secondary)]">
                        {food.totalCalories.toLocaleString('es-MX')} kcal · {food.totalProtein}g P ·{' '}
                        {food.frequency}x
                      </td>
                      <td data-label="Acciones">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSearchInCompras(food.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] hover:bg-[var(--fl-surface-secondary)] text-xs font-semibold text-[var(--fl-text-primary)] cursor-pointer whitespace-nowrap"
                          >
                            <ShoppingCart size={13} aria-hidden="true" />
                            <span>Compras MX</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleAddToPantry(food)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] hover:bg-[var(--fl-surface-secondary)] text-xs font-semibold text-[var(--fl-carbs)] cursor-pointer whitespace-nowrap"
                          >
                            <PackagePlus size={13} aria-hidden="true" />
                            <span>A Despensa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

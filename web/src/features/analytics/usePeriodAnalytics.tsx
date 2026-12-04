import React, { useMemo } from 'react';
import { create } from 'zustand';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/useAuthStore';
import {
  buildDailySeries,
  calculateNutritionalScore,
  computePredictions,
} from '../../utils/nutritionAnalytics';
import { fetchAnalyticsData } from './analyticsService';

export type PeriodPreset = '7d' | '30d' | '90d' | 'custom';

function getDateNDaysAgo(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().slice(0, 10);
}

interface PeriodStoreState {
  preset: PeriodPreset;
  customStart: string;
  customEnd: string;
  setPreset: (p: PeriodPreset) => void;
  setCustomStart: (d: string) => void;
  setCustomEnd: (d: string) => void;
}

export const useAnalyticsPeriodStore = create<PeriodStoreState>((set) => ({
  preset: '30d',
  customStart: getDateNDaysAgo(14),
  customEnd: getDateNDaysAgo(0),
  setPreset: (preset) => set({ preset }),
  setCustomStart: (customStart) => set({ customStart }),
  setCustomEnd: (customEnd) => set({ customEnd }),
}));

export function usePeriodAnalytics(targetWeightKg?: number) {
  const profile = useAuthStore((s) => s.profile)!;
  const isDemo = useAuthStore((s) => s.isDemo);
  const preset = useAnalyticsPeriodStore((s) => s.preset);
  const customStart = useAnalyticsPeriodStore((s) => s.customStart);
  const customEnd = useAnalyticsPeriodStore((s) => s.customEnd);

  const { startDate, endDate } = useMemo(() => {
    const today = getDateNDaysAgo(0);
    if (preset === '7d') return { startDate: getDateNDaysAgo(6), endDate: today };
    if (preset === '30d') return { startDate: getDateNDaysAgo(29), endDate: today };
    if (preset === '90d') return { startDate: getDateNDaysAgo(89), endDate: today };
    return {
      startDate: customStart <= customEnd ? customStart : customEnd,
      endDate: customStart <= customEnd ? customEnd : customStart,
    };
  }, [preset, customStart, customEnd]);

  const query = useQuery({
    queryKey: ['analytics-dataset', profile.id, startDate, endDate, isDemo],
    queryFn: () => fetchAnalyticsData(profile.id, startDate, endDate, isDemo),
    staleTime: 1000 * 60 * 3,
  });

  const mealItems = query.data?.mealItems ?? [];
  const weightLogs = query.data?.weightLogs ?? [];

  const dailySeries = useMemo(
    () => buildDailySeries(mealItems, startDate, endDate, profile),
    [mealItems, startDate, endDate, profile]
  );

  const scoreBreakdown = useMemo(
    () => calculateNutritionalScore(dailySeries, profile),
    [dailySeries, profile]
  );

  const prediction = useMemo(
    () => computePredictions(dailySeries, weightLogs, profile, targetWeightKg),
    [dailySeries, weightLogs, profile, targetWeightKg]
  );

  const todayIso = getDateNDaysAgo(0);
  const todayStats = useMemo(() => {
    const todayItems = mealItems.filter((it) => it.date === todayIso);
    const consumedCalories = Math.round(todayItems.reduce((a, i) => a + i.calories, 0));
    const consumedProtein = Math.round(todayItems.reduce((a, i) => a + i.protein, 0) * 10) / 10;
    const consumedCarbs = Math.round(todayItems.reduce((a, i) => a + i.carbs, 0) * 10) / 10;
    const consumedFat = Math.round(todayItems.reduce((a, i) => a + i.fat, 0) * 10) / 10;

    return {
      consumed: {
        calories: consumedCalories,
        protein: consumedProtein,
        carbs: consumedCarbs,
        fat: consumedFat,
      },
      remaining: {
        calories: Math.max(0, Math.round(profile.calorie_goal - consumedCalories)),
        protein: Math.max(0, Math.round((profile.protein_goal - consumedProtein) * 10) / 10),
        carbs: Math.max(0, Math.round((profile.carbs_goal - consumedCarbs) * 10) / 10),
        fat: Math.max(0, Math.round((profile.fat_goal - consumedFat) * 10) / 10),
      },
    };
  }, [mealItems, todayIso, profile]);

  return {
    profile,
    isDemo,
    startDate,
    endDate,
    isLoading: query.isLoading,
    mealItems,
    weightLogs,
    dailySeries,
    scoreBreakdown,
    prediction,
    todayStats,
  };
}

export const PeriodSelectorBar: React.FC = () => {
  const preset = useAnalyticsPeriodStore((s) => s.preset);
  const customStart = useAnalyticsPeriodStore((s) => s.customStart);
  const customEnd = useAnalyticsPeriodStore((s) => s.customEnd);
  const setPreset = useAnalyticsPeriodStore((s) => s.setPreset);
  const setCustomStart = useAnalyticsPeriodStore((s) => s.setCustomStart);
  const setCustomEnd = useAnalyticsPeriodStore((s) => s.setCustomEnd);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] p-1 gap-1">
        {(
          [
            { id: '7d', label: '7 días' },
            { id: '30d', label: '30 días' },
            { id: '90d', label: '90 días' },
            { id: 'custom', label: 'Personalizado' },
          ] as { id: PeriodPreset; label: string }[]
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={preset === opt.id}
            onClick={() => setPreset(opt.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              preset === opt.id
                ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
                : 'text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="period-start" className="visually-hidden">
            Fecha inicio
          </label>
          <input
            id="period-start"
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
          />
          <span aria-hidden="true">–</span>
          <label htmlFor="period-end" className="visually-hidden">
            Fecha fin
          </label>
          <input
            id="period-end"
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
          />
        </div>
      )}
    </div>
  );
};

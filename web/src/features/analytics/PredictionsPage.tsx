import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/useAuthStore';
import { recordWeightLog } from './analyticsService';
import { PeriodSelectorBar, usePeriodAnalytics } from './usePeriodAnalytics';
import { PredictionSection } from './PredictionSection';

export const PredictionsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile)!;
  const updateLocalWeight = useAuthStore((s) => s.updateLocalWeight);

  const defaultTargetWeight =
    profile.fitness_goal === 'cut'
      ? Math.max(45, Math.round((profile.weight_kg - 4) * 10) / 10)
      : profile.fitness_goal === 'bulk'
        ? Math.round((profile.weight_kg + 4) * 10) / 10
        : profile.weight_kg;

  const [targetWeightKg, setTargetWeightKg] = useState(defaultTargetWeight);
  const { isDemo, isLoading, prediction } = usePeriodAnalytics(targetWeightKg);

  useEffect(() => {
    document.title = 'Predicciones de Peso y Patrones | FitLife+';
  }, []);

  const handleLogWeight = async (newKg: number) => {
    await recordWeightLog(profile.id, newKg, isDemo);
    updateLocalWeight(newKg);
    await queryClient.invalidateQueries({ queryKey: ['analytics-dataset'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Predicciones y Tendencia Corporal
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Proyección a 14, 30 y 60 días basada en tu balance energético real, regresión lineal y hábitos semanales.
          </p>
        </div>
        <PeriodSelectorBar />
      </div>

      {isLoading ? (
        <div className="fl-card p-10 text-center text-sm text-[var(--fl-text-secondary)] animate-pulse">
          Calculando proyecciones...
        </div>
      ) : (
        <PredictionSection
          prediction={prediction}
          targetWeightKg={targetWeightKg}
          onTargetWeightChange={setTargetWeightKg}
          onLogWeight={handleLogWeight}
        />
      )}
    </div>
  );
};

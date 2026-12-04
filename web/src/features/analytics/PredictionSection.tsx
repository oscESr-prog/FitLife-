import React, { useId, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarClock,
  Info,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { PredictionSummary } from '../../utils/nutritionAnalytics';

interface PredictionSectionProps {
  prediction: PredictionSummary;
  targetWeightKg: number;
  onTargetWeightChange: (val: number) => void;
  onLogWeight: (weightKg: number) => Promise<void>;
}

export const PredictionSection: React.FC<PredictionSectionProps> = ({
  prediction,
  targetWeightKg,
  onTargetWeightChange,
  onLogWeight,
}) => {
  const [weightInput, setWeightInput] = useState(prediction.currentWeightKg.toFixed(1));
  const [savingWeight, setSavingWeight] = useState(false);
  const [weightFeedback, setWeightFeedback] = useState('');
  const weightFieldId = useId();
  const goalFieldId = useId();

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (Number.isNaN(parsed) || parsed < 25 || parsed > 300) {
      setWeightFeedback('Ingresa un peso válido entre 25 y 300 kg.');
      return;
    }
    setSavingWeight(true);
    setWeightFeedback('');
    try {
      await onLogWeight(Math.round(parsed * 10) / 10);
      setWeightFeedback(`Peso ${parsed.toFixed(1)} kg registrado y sincronizado.`);
    } catch (err) {
      setWeightFeedback(err instanceof Error ? err.message : 'No se pudo guardar el peso.');
    } finally {
      setSavingWeight(false);
    }
  };

  return (
    <section aria-labelledby="predictions-heading" className="fl-card p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 id="predictions-heading" className="text-xl font-extrabold m-0">
            Motor de Predicciones Inteligentes (14, 30 y 60 días)
          </h2>
          <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
            Combina balance energético Mifflin-St Jeor (TDEE: <strong>{prediction.tdee} kcal</strong>) y regresión lineal ponderada sobre tu historial de peso.
          </p>
        </div>

        {/* Registro rápido de peso hoy */}
        <form onSubmit={handleSaveWeight} className="flex flex-wrap items-end gap-2">
          <div>
            <label
              htmlFor={weightFieldId}
              className="block text-[11px] font-semibold text-[var(--fl-text-secondary)] mb-1"
            >
              Registrar peso hoy (kg)
            </label>
            <input
              id={weightFieldId}
              name="weight_kg"
              type="number"
              step="0.1"
              min="25"
              max="300"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-28 px-3 py-2 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm font-bold text-[var(--fl-text-primary)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingWeight}
            className="fl-btn-primary px-3.5 py-2.5 text-xs cursor-pointer disabled:opacity-60"
          >
            {savingWeight ? 'Guardando...' : 'Guardar peso'}
          </button>
        </form>
      </div>

      {weightFeedback && (
        <p role="status" aria-live="polite" className="text-xs font-semibold text-[var(--fl-carbs)] m-0">
          {weightFeedback}
        </p>
      )}

      {prediction.calibrating ? (
        <div className="p-6 rounded-2xl bg-[var(--fl-surface-elevated)] border border-dashed border-[var(--fl-border)] flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <Info size={24} className="text-[var(--fl-warning)] shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-base font-bold m-0">
              Calibrando predicciones ({prediction.loggedDays}/{prediction.minRequiredDays} días registrados)
            </h3>
            <p className="text-sm text-[var(--fl-text-secondary)] m-0">
              Necesitamos al menos 3 días con comidas registradas para evitar proyecciones
              engañosas. Registra tus comidas en la app móvil FitLife+ o desde el Generador de
              Recetas.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Tarjetas 14 / 30 / 60 días */}
          <div className="grid sm:grid-cols-3 gap-4">
            {prediction.horizons.map((h) => {
              const isLoss = h.energeticDeltaKg < 0;
              const Icon = isLoss ? TrendingDown : TrendingUp;
              return (
                <div
                  key={h.days}
                  className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--fl-text-muted)]">
                    <span>Proyección a {h.days} días</span>
                    <Icon
                      size={16}
                      style={{ color: isLoss ? 'var(--fl-carbs)' : 'var(--fl-fat)' }}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="text-2xl font-black tabular-nums">
                    {h.energeticProjectedKg.toFixed(1)} kg
                  </div>
                  <div className="text-xs text-[var(--fl-text-secondary)]">
                    Balance energético:{' '}
                    <strong className="text-[var(--fl-text-primary)]">
                      {h.energeticDeltaKg > 0 ? '+' : ''}
                      {h.energeticDeltaKg.toFixed(2)} kg
                    </strong>
                  </div>
                  {h.regressionProjectedKg !== null && (
                    <div className="text-[11px] text-[var(--fl-text-muted)] pt-1 border-t border-[var(--fl-border)]">
                      Tendencia regresión lineal: <strong>{h.regressionProjectedKg.toFixed(1)} kg</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Gráfica de Curva de Peso + Recta Proyectada + Peso Objetivo */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <figure className="lg:col-span-8 m-0 space-y-2">
              <figcaption className="text-sm font-bold text-[var(--fl-text-primary)]">
                Curva de peso corporal y proyección a 60 días (línea punteada)
              </figcaption>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={prediction.weightSeries}
                    margin={{ top: 8, right: 16, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--fl-border)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }}
                      tickLine={false}
                    />
                    <YAxis
                      width={56}
                      domain={['dataMin - 1.5', 'dataMax + 1.5']}
                      tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }}
                      tickLine={false}
                      unit=" kg"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--fl-surface-elevated)',
                        borderColor: 'var(--fl-border)',
                        borderRadius: '0.75rem',
                        fontSize: '0.8rem',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                    <Line
                      type="monotone"
                      dataKey="actualWeight"
                      name="Peso registrado (kg)"
                      stroke="#0A84FF"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="projectedWeight"
                      name="Tendencia proyectada (kg)"
                      stroke="#30D158"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </figure>

            <div className="lg:col-span-4 space-y-4">
              {/* Fecha estimada de meta */}
              <div className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <CalendarClock size={17} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                  <span>Fecha estimada de llegada</span>
                </div>

                <div>
                  <label
                    htmlFor={goalFieldId}
                    className="block text-xs text-[var(--fl-text-secondary)] mb-1"
                  >
                    Tu peso objetivo (kg)
                  </label>
                  <input
                    id={goalFieldId}
                    type="number"
                    step="0.5"
                    min="35"
                    max="250"
                    value={targetWeightKg}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v) && v > 20) onTargetWeightChange(v);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-sm font-bold"
                  />
                </div>

                <div className="pt-2 border-t border-[var(--fl-border)]">
                  {prediction.estimatedGoalArrivalDate ? (
                    <>
                      <div className="text-lg font-black text-[var(--fl-carbs)]">
                        {prediction.estimatedGoalArrivalDate}
                      </div>
                      <p className="text-xs text-[var(--fl-text-secondary)] m-0 mt-0.5">
                        Ritmo actual:{' '}
                        {prediction.regressionSlopeKgPerWeek !== null
                          ? `${prediction.regressionSlopeKgPerWeek > 0 ? '+' : ''}${prediction.regressionSlopeKgPerWeek} kg/semana`
                          : `${prediction.avgDailyBalanceKcal > 0 ? '+' : ''}${prediction.avgDailyBalanceKcal} kcal/día vs TDEE`}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                      Tu tendencia actual es de mantenimiento o en dirección opuesta al peso
                      objetivo ingresado ({targetWeightKg} kg).
                    </p>
                  )}
                </div>
              </div>

              {/* Patrón Semanal Detectado */}
              {prediction.weeklyPattern && (
                <div className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fl-warning)]">
                    <Scale size={14} aria-hidden="true" />
                    <span>Patrón semanal detectado</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--fl-text-primary)] m-0">
                    {prediction.weeklyPattern.headline}
                  </p>
                  <p className="text-xs text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                    {prediction.weeklyPattern.recommendation}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-[var(--fl-surface)]">
                      <span className="text-[var(--fl-text-muted)] block">Lun–Vie</span>
                      <strong>
                        {prediction.weeklyPattern.weekdayAvgKcal} kcal ·{' '}
                        {prediction.weeklyPattern.weekdayAvgProtein}g P
                      </strong>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--fl-surface)]">
                      <span className="text-[var(--fl-text-muted)] block">Sáb–Dom</span>
                      <strong>
                        {prediction.weeklyPattern.weekendAvgKcal} kcal ·{' '}
                        {prediction.weeklyPattern.weekendAvgProtein}g P
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import type { NutritionalScoreBreakdown } from '../../utils/nutritionAnalytics';

const PILLAR_COLORS: Record<string, string> = {
  calories: 'var(--fl-text-primary)',
  protein: 'var(--fl-protein)',
  balance: 'var(--fl-fat)',
  consistency: 'var(--fl-carbs)',
};

export const ScoreBreakdownCard: React.FC<{ breakdown: NutritionalScoreBreakdown }> = ({
  breakdown,
}) => {
  const tierColor =
    breakdown.tier === 'Excelente'
      ? 'var(--fl-success)'
      : breakdown.tier === 'Medio'
        ? 'var(--fl-warning)'
        : 'var(--fl-danger)';

  // SVG Radial progress circle math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (breakdown.total / 100) * circumference;

  return (
    <section aria-labelledby="score-breakdown-heading" className="fl-card p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="score-breakdown-heading" className="text-xl font-extrabold m-0 flex items-center gap-2">
            <Award size={20} style={{ color: tierColor }} aria-hidden="true" />
            Desglose del Score Nutricional
          </h2>
          <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
            Auditoría transparente de 4 pilares (0–100 pts) compatible con los niveles de FitLife+ móvil.
          </p>
        </div>

        <span
          className="px-3 py-1 rounded-full text-xs font-extrabold border"
          style={{ color: tierColor, borderColor: tierColor }}
        >
          Nivel: {breakdown.tier}
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-center">
        {/* Radial gauge */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg
              viewBox="0 0 140 140"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label={`Score Nutricional total: ${breakdown.total} de 100 puntos, nivel ${breakdown.tier}`}
            >
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="var(--fl-border)"
                strokeWidth="12"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={tierColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-black leading-none">{breakdown.total}</span>
              <span className="text-xs font-semibold text-[var(--fl-text-muted)] mt-1">
                de 100 pts
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center text-[11px]">
            <div className="p-1.5 rounded-lg bg-[var(--fl-surface)]">
              <span className="block font-bold text-[var(--fl-success)]">≥ 80</span>
              <span className="text-[var(--fl-text-muted)]">Excelente</span>
            </div>
            <div className="p-1.5 rounded-lg bg-[var(--fl-surface)]">
              <span className="block font-bold text-[var(--fl-warning)]">45–79</span>
              <span className="text-[var(--fl-text-muted)]">Medio</span>
            </div>
            <div className="p-1.5 rounded-lg bg-[var(--fl-surface)]">
              <span className="block font-bold text-[var(--fl-danger)]">&lt; 45</span>
              <span className="text-[var(--fl-text-muted)]">Bajo</span>
            </div>
          </div>
        </div>

        {/* 4 Pillars */}
        <div className="lg:col-span-8 space-y-4">
          {breakdown.pillars.map((pillar) => {
            const pct = Math.min(100, Math.round((pillar.score / pillar.maxScore) * 100));
            return (
              <div key={pillar.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-bold text-[var(--fl-text-primary)]">{pillar.label}</span>
                  <span className="font-extrabold tabular-nums">
                    {pillar.score.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-[var(--fl-text-muted)]">
                      / {pillar.maxScore} pts
                    </span>
                  </span>
                </div>
                <div
                  className="h-2.5 w-full rounded-full bg-[var(--fl-surface-secondary)] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={Math.round(pillar.score)}
                  aria-valuemin={0}
                  aria-valuemax={pillar.maxScore}
                  aria-label={pillar.label}
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: PILLAR_COLORS[pillar.key],
                    }}
                  />
                </div>
                <p className="text-xs text-[var(--fl-text-secondary)] m-0">{pillar.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Evolución del Score en el tiempo */}
      {breakdown.dailySeries.some((d) => d.score > 0) && (
        <figure className="m-0 pt-2 space-y-2">
          <figcaption className="text-sm font-bold text-[var(--fl-text-primary)]">
            Evolución diaria del Score Nutricional
          </figcaption>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={breakdown.dailySeries}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#30D158" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#30D158" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--fl-border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--fl-surface-elevated)',
                    borderColor: 'var(--fl-border)',
                    borderRadius: '0.75rem',
                    fontSize: '0.8rem',
                  }}
                  formatter={(v: number) => [`${v} / 100 pts`, 'Score']}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#30D158"
                  strokeWidth={2.2}
                  fill="url(#scoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </figure>
      )}

      {/* Tarjetas: Cómo ganar +pts mañana */}
      {breakdown.tomorrowTips.length > 0 && (
        <div className="pt-4 border-t border-[var(--fl-border)] space-y-3">
          <h3 className="text-sm font-extrabold m-0 flex items-center gap-1.5">
            <Sparkles size={15} className="text-[var(--fl-carbs)]" aria-hidden="true" />
            Cómo ganar +pts mañana
          </h3>
          <div className="grid md:grid-cols-3 gap-3">
            {breakdown.tomorrowTips.map((tip) => (
              <div
                key={tip.title}
                className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--fl-text-primary)]">
                    {tip.title}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--fl-carbs)]">
                    <CheckCircle2 size={12} aria-hidden="true" />+{tip.gainPts} pts
                  </span>
                </div>
                <p className="text-xs text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                  {tip.action}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

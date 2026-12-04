import React, { useEffect, useState } from 'react';
import { Bot, Loader2, Sparkles } from 'lucide-react';
import { PeriodSelectorBar, usePeriodAnalytics } from './usePeriodAnalytics';
import { ScoreBreakdownCard } from './ScoreBreakdownCard';
import { generateCoachAiInsights, type CoachAiInsights } from './aiCoachService';

export const ScorePage: React.FC = () => {
  const { profile, isDemo, isLoading, scoreBreakdown, prediction } = usePeriodAnalytics();
  const [coachInsights, setCoachInsights] = useState<CoachAiInsights | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    document.title = 'Score Nutricional y Coach IA | FitLife+';
  }, []);

  const handleAnalyzeWithCoach = async () => {
    setLoadingAi(true);
    try {
      const res = await generateCoachAiInsights(profile, scoreBreakdown, prediction, isDemo);
      setCoachInsights(res);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Score Nutricional
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Auditoría de los 4 pilares de tu alimentación y recomendaciones personalizadas con Coach IA.
          </p>
        </div>
        <PeriodSelectorBar />
      </div>

      {isLoading ? (
        <div className="fl-card p-10 text-center text-sm text-[var(--fl-text-secondary)] animate-pulse">
          Evaluando tu Score Nutricional...
        </div>
      ) : (
        <>
          <ScoreBreakdownCard breakdown={scoreBreakdown} />

          {/* Módulo Coach Nutricional IA */}
          <section aria-labelledby="coach-ai-heading" className="fl-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 id="coach-ai-heading" className="text-lg font-extrabold m-0 flex items-center gap-2">
                  <Bot size={20} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                  Coach Nutricional IA
                </h2>
                <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
                  Diagnostica tu historial real de comidas, fines de semana y brechas en tus 4 pilares.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingAi}
                onClick={() => void handleAnalyzeWithCoach()}
                className="fl-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 self-start"
              >
                {loadingAi ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    <span>Analizando tu historial...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} aria-hidden="true" />
                    <span>{coachInsights ? 'Actualizar diagnóstico IA' : 'Generar diagnóstico IA'}</span>
                  </>
                )}
              </button>
            </div>

            {coachInsights && (
              <div className="space-y-4 pt-3 border-t border-[var(--fl-border)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold m-0">{coachInsights.headline}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--fl-surface-secondary)] text-[var(--fl-text-secondary)]">
                      {coachInsights.source === 'gemini_edge' ? 'Gemini IA' : 'Motor FitLife+'}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                    {coachInsights.diagnosis}
                  </p>
                </div>

                <div className="grid md:grid-cols-3 gap-3">
                  {coachInsights.actions.map((act, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span>{act.title}</span>
                        <span className="text-[var(--fl-carbs)]">{act.impact}</span>
                      </div>
                      <p className="text-xs text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                        {act.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--fl-carbs)]/10 border border-[var(--fl-carbs)]/30 text-xs text-[var(--fl-text-primary)]">
                  <strong>Foco de hábito recomendado:</strong> {coachInsights.habitFocus}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

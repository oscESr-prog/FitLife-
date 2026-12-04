import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Award,
  CalendarDays,
  ChefHat,
  Flame,
  Package,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import type { DailyNutritionPoint } from '../../utils/nutritionAnalytics';
import { PeriodSelectorBar, usePeriodAnalytics } from './usePeriodAnalytics';

const CalorieTooltip: React.FC<{
  active?: boolean;
  payload?: { payload: DailyNutritionPoint }[];
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="p-3 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] shadow-xl text-xs space-y-1.5">
      <div className="font-extrabold text-[var(--fl-text-primary)]">
        {pt.label} · {pt.calories} kcal
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[var(--fl-text-secondary)]">
        <span>Desayuno:</span>
        <strong className="text-end">{pt.byMealType.breakfast} kcal</strong>
        <span>Comida:</span>
        <strong className="text-end">{pt.byMealType.lunch} kcal</strong>
        <span>Cena:</span>
        <strong className="text-end">{pt.byMealType.dinner} kcal</strong>
        <span>Snack:</span>
        <strong className="text-end">{pt.byMealType.snack} kcal</strong>
      </div>
    </div>
  );
};

export const SummaryChartsPage: React.FC = () => {
  const { profile, isLoading, dailySeries, scoreBreakdown, todayStats } = usePeriodAnalytics();

  useEffect(() => {
    document.title = 'Resumen y Gráficas | FitLife+';
  }, []);

  const activeDays = useMemo(() => dailySeries.filter((d) => d.itemCount > 0), [dailySeries]);
  const avgKcal = useMemo(
    () =>
      activeDays.length > 0
        ? Math.round(activeDays.reduce((a, d) => a + d.calories, 0) / activeDays.length)
        : 0,
    [activeDays]
  );
  const avgProtein = useMemo(
    () =>
      activeDays.length > 0
        ? Math.round(activeDays.reduce((a, d) => a + d.protein, 0) / activeDays.length)
        : 0,
    [activeDays]
  );

  const toleranceLow = Math.round(profile.calorie_goal * 0.95);
  const toleranceHigh = Math.round(profile.calorie_goal * 1.05);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Resumen &amp; Gráficas
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Hola, <strong>{profile.fullName || 'Atleta FitLife+'}</strong>. Hoy te restan{' '}
            <strong>{todayStats.remaining.calories} kcal</strong> y{' '}
            <strong>{todayStats.remaining.protein} g de proteína</strong> para tu meta diaria.
          </p>
        </div>

        <PeriodSelectorBar />
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fl-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--fl-text-muted)]">
            <span>Calorías promedio</span>
            <Flame size={15} className="text-[var(--fl-warning)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black tabular-nums">{avgKcal.toLocaleString('es-MX')}</div>
          <div className="text-xs text-[var(--fl-text-secondary)]">
            Meta: {profile.calorie_goal.toLocaleString('es-MX')} kcal/día
          </div>
        </div>

        <div className="fl-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--fl-text-muted)]">
            <span>Proteína promedio</span>
            <Target size={15} className="text-[var(--fl-protein)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black tabular-nums">{avgProtein} g</div>
          <div className="text-xs text-[var(--fl-text-secondary)]">
            Meta: {profile.protein_goal} g/día
          </div>
        </div>

        <div className="fl-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--fl-text-muted)]">
            <span>Constancia</span>
            <CalendarDays size={15} className="text-[var(--fl-fat)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black tabular-nums">
            {activeDays.length} / {dailySeries.length}
          </div>
          <div className="text-xs text-[var(--fl-text-secondary)]">
            {Math.round((activeDays.length / Math.max(1, dailySeries.length)) * 100)}% días con registro
          </div>
        </div>

        <Link
          to="/app/score"
          className="fl-card p-4 space-y-1.5 no-underline text-inherit hover:border-[var(--fl-text-muted)] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--fl-text-muted)]">
            <span>Score FitLife+</span>
            <Award size={15} className="text-[var(--fl-carbs)]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black tabular-nums">{scoreBreakdown.total} / 100</div>
          <div className="text-xs text-[var(--fl-carbs)] font-semibold flex items-center gap-1">
            <span>Ver desglose ({scoreBreakdown.tier})</span>
            <ArrowRight size={12} aria-hidden="true" />
          </div>
        </Link>
      </div>

      {isLoading ? (
        <div className="fl-card p-10 text-center text-sm text-[var(--fl-text-secondary)] animate-pulse">
          Cargando tus gráficas desde FitLife+...
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-6">
            <section aria-labelledby="cal-chart-heading" className="fl-card p-6 space-y-4">
              <div>
                <h2 id="cal-chart-heading" className="text-lg font-extrabold m-0">
                  Evolución calórica vs. meta diaria
                </h2>
                <p className="text-xs text-[var(--fl-text-secondary)] mt-0.5 mb-0">
                  Banda de tolerancia saludable ±5% ({toleranceLow}–{toleranceHigh} kcal).
                </p>
              </div>
              <figure className="m-0">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={dailySeries}
                      margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="kcalFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0A84FF" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--fl-border)" />
                      <XAxis dataKey="label" tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }} tickLine={false} />
                      <YAxis tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }} tickLine={false} />
                      <Tooltip content={<CalorieTooltip />} />
                      <ReferenceArea y1={toleranceLow} y2={toleranceHigh} fill="#30D158" fillOpacity={0.14} />
                      <ReferenceLine y={profile.calorie_goal} stroke="#30D158" strokeDasharray="4 4" strokeWidth={1.5} />
                      <Area type="monotone" dataKey="calories" name="Calorías reales" stroke="#0A84FF" strokeWidth={2.3} fill="url(#kcalFill)" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <figcaption className="visually-hidden">
                  Calorías diarias comparadas con la meta de {profile.calorie_goal} kcal.
                </figcaption>
              </figure>
            </section>

            <section aria-labelledby="macros-chart-heading" className="fl-card p-6 space-y-4">
              <div>
                <h2 id="macros-chart-heading" className="text-lg font-extrabold m-0">
                  Balance histórico de macronutrientes (g)
                </h2>
                <p className="text-xs text-[var(--fl-text-secondary)] mt-0.5 mb-0">
                  Metas: <strong style={{ color: 'var(--fl-protein)' }}>{profile.protein_goal}g Proteína</strong> ·{' '}
                  <strong style={{ color: 'var(--fl-carbs)' }}>{profile.carbs_goal}g Carbos</strong> ·{' '}
                  <strong style={{ color: 'var(--fl-fat)' }}>{profile.fat_goal}g Grasas</strong>
                </p>
              </div>
              <figure className="m-0">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySeries} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--fl-border)" />
                      <XAxis dataKey="label" tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }} tickLine={false} />
                      <YAxis tick={{ fill: 'var(--fl-text-muted)', fontSize: 11 }} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--fl-surface-elevated)',
                          borderColor: 'var(--fl-border)',
                          borderRadius: '0.75rem',
                          fontSize: '0.8rem',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                      <Bar dataKey="protein" stackId="a" name="Proteína (g)" fill="#FF453A" />
                      <Bar dataKey="carbs" stackId="a" name="Carbohidratos (g)" fill="#30D158" />
                      <Bar dataKey="fat" stackId="a" name="Grasas (g)" fill="#0A84FF" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <figcaption className="visually-hidden">
                  Barras apiladas diarias de proteína, carbohidratos y grasas.
                </figcaption>
              </figure>
            </section>
          </div>

          {/* Mapa de Constancia */}
          <section aria-labelledby="streak-heading" className="fl-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="streak-heading" className="text-base font-extrabold m-0 flex items-center gap-2">
                <Activity size={17} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                Mapa de constancia de registro
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-[var(--fl-text-muted)]">
                <span>Sin registro</span>
                <span className="w-3 h-3 rounded bg-[var(--fl-surface-secondary)] inline-block" />
                <span className="w-3 h-3 rounded bg-[#F5BA13]/70 inline-block" />
                <span className="w-3 h-3 rounded bg-[#30D158]/60 inline-block" />
                <span className="w-3 h-3 rounded bg-[#30D158] inline-block" />
                <span>Score ≥ 80</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Constancia por día">
              {dailySeries.map((day) => {
                const bg =
                  day.itemCount === 0
                    ? 'var(--fl-surface-secondary)'
                    : day.score >= 80
                      ? '#30D158'
                      : day.score >= 55
                        ? 'rgba(48, 209, 88, 0.55)'
                        : 'rgba(245, 186, 19, 0.7)';
                return (
                  <div
                    key={day.date}
                    role="listitem"
                    title={`${day.label}: ${day.itemCount > 0 ? `${day.calories} kcal · Score ${day.score}` : 'Sin registro'}`}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold"
                    style={{
                      backgroundColor: bg,
                      color: day.itemCount > 0 && day.score >= 55 ? '#000000' : 'var(--fl-text-muted)',
                    }}
                  >
                    {day.date.slice(8)}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Accesos rápidos a las secciones dedicadas */}
          <section aria-labelledby="shortcuts-heading" className="space-y-3">
            <h2 id="shortcuts-heading" className="text-base font-extrabold m-0">
              Explora tus módulos dedicados
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { to: '/app/predicciones', icon: TrendingUp, title: 'Predicciones', desc: 'Curva de peso a 14, 30 y 60 días + patrones.' },
                { to: '/app/top-alimentos', icon: Trophy, title: 'Top Alimentos', desc: 'Tus 10 alimentos reales por frecuencia o proteína.' },
                { to: '/app/despensa', icon: Package, title: 'Mi Despensa', desc: 'Tu inventario real en casa + escáner de ticket IA.' },
                { to: '/app/recetas', icon: ChefHat, title: 'Chef IA & Recetas', desc: 'Cocina con lo que tienes y tus macros restantes.' },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.to}
                    to={card.to}
                    className="fl-card p-4 no-underline text-inherit hover:border-[var(--fl-text-muted)] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Icon size={18} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                      <ArrowRight size={14} className="text-[var(--fl-text-muted)]" aria-hidden="true" />
                    </div>
                    <div className="text-sm font-bold">{card.title}</div>
                    <p className="text-xs text-[var(--fl-text-secondary)] m-0">{card.desc}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

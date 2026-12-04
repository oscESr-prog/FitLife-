import React from 'react';
import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  Bot,
  ChefHat,
  Clock,
  Dumbbell,
  Package,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

/**
 * Insignia informativa unificada en todo el sitio (sin contradicción botón vs estático).
 */
export const PlayStoreComingSoonBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs sm:text-sm font-bold text-[var(--fl-text-primary)] select-none ${className}`}
  >
    <Clock size={16} className="text-[var(--fl-warning)] shrink-0" aria-hidden="true" />
    <span>App Móvil · Pronto en Play Store</span>
  </div>
);

export const FitLifePromoSection: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const profile = useAuthStore((s) => s.profile);

  const mobileFeatures = [
    {
      icon: Bot,
      title: 'Pequeño Fit / Pequeña Fit',
      desc: 'Asistente nutricional inteligente con guardrails fisiológicos en tu bolsillo.',
    },
    {
      icon: Activity,
      title: 'Registro diario en segundos',
      desc: 'Catálogo verificado y cálculo automático de calorías y macros por gramo.',
    },
    {
      icon: Dumbbell,
      title: 'Rutinas de entrenamiento',
      desc: 'Explora ejercicios por grupo muscular y arma tus sesiones semanales.',
    },
    {
      icon: Users,
      title: 'Comunidad FitLife+',
      desc: 'Comparte recetas, avances y hábitos reales con otros miembros.',
    },
  ];

  const webHighlights = [
    { icon: Activity, label: 'Gráficas, Score y Predicciones 14/30/60d' },
    { icon: ShoppingCart, label: 'Buscador real en tiendas MX + NOM-051' },
    { icon: Package, label: 'Mi Despensa sincronizada + Escáner IA' },
    { icon: ChefHat, label: 'Chef IA conectado a tus macros restantes' },
  ];

  if (compact) {
    return (
      <aside className="fl-card-elevated p-6 flex flex-col justify-between gap-5 w-full">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--fl-surface-secondary)] text-xs font-bold text-[var(--fl-text-primary)]">
            <Smartphone size={14} aria-hidden="true" />
            <span>Móvil + Web Sincronizados</span>
          </div>

          <div className="flex items-center gap-3">
            <img
              src="/fitlife-logo.png"
              alt="App FitLife+"
              width={52}
              height={52}
              className="w-13 h-13 rounded-2xl bg-black p-1.5 border border-[var(--fl-border)]"
            />
            <div>
              <h2 className="text-xl font-extrabold m-0 text-[var(--fl-text-primary)]">
                FitLife<span className="text-[var(--fl-carbs)]">+</span>
              </h2>
              <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                Tu misma cuenta sincronizada en tiempo real
              </p>
            </div>
          </div>

          <p className="text-sm text-[var(--fl-text-secondary)] m-0 leading-relaxed">
            Registra comidas al instante en tu celular con <strong>Pequeño Fit</strong> y desbloquea
            en la web tus predicciones, Mi Despensa, búsqueda real en tiendas MX y Chef IA.
          </p>

          <ul className="list-none p-0 m-0 space-y-2">
            {webHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--fl-text-primary)]"
                >
                  <Icon size={15} className="text-[var(--fl-carbs)] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[var(--fl-border)]">
          <Link
            to={profile ? '/app/resumen' : '/login'}
            className="fl-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm no-underline"
          >
            <span>{profile ? 'Abrir mi Portal FitLife+' : 'Entrar con mi cuenta FitLife+'}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <PlayStoreComingSoonBadge className="w-full" />
        </div>
      </aside>
    );
  }

  return (
    <section
      aria-labelledby="promo-fitlife-heading"
      className="fl-card p-6 sm:p-10 relative overflow-hidden"
    >
      <div className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--fl-surface-secondary)] text-xs font-bold text-[var(--fl-text-primary)]">
            <Sparkles size={14} className="text-[var(--fl-carbs)]" aria-hidden="true" />
            <span>Ecosistema FitLife+</span>
          </div>

          <h2
            id="promo-fitlife-heading"
            className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--fl-text-primary)] m-0"
          >
            Lleva tu nutrición del celular a la analítica inteligente
          </h2>

          <p className="text-base text-[var(--fl-text-secondary)] m-0 max-w-2xl leading-relaxed">
            Todo lo que registras cada día en <strong>FitLife+</strong> se convierte automáticamente
            en gráficas históricas, predicciones fisiológicas, búsquedas en tiendas mexicanas y
            recetas creadas con IA a partir de tu despensa real.
          </p>

          <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
            {mobileFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-[var(--fl-surface-secondary)] flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-[var(--fl-text-primary)]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--fl-text-primary)] m-0">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 fl-card-elevated p-6 sm:p-7 space-y-5 text-center">
          <img
            src="/fitlife-logo.png"
            alt="Ícono oficial de FitLife+"
            width={84}
            height={84}
            className="w-21 h-21 mx-auto rounded-3xl border border-[var(--fl-border)] shadow-lg"
          />

          <div className="space-y-1.5">
            <h3 className="text-xl font-extrabold text-[var(--fl-text-primary)] m-0">
              ¿Ya usas FitLife+?
            </h3>
            <p className="text-sm text-[var(--fl-text-secondary)] m-0">
              Accede al portal web con tu mismo correo y contraseña. Sin registros duplicados.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              to={profile ? '/app/resumen' : '/login'}
              className="fl-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm no-underline"
            >
              <span>{profile ? 'Ir a mi Portal FitLife+' : 'Iniciar Sesión en FitLife+'}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <PlayStoreComingSoonBadge className="w-full py-3" />
          </div>

          <p className="text-xs text-[var(--fl-text-muted)] m-0">
            Sincronización automática entre tu cuenta móvil y tu navegador, incluso sin conexión.
          </p>
        </div>
      </div>
    </section>
  );
};

import React, { useId, useRef } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BarChart3,
  BookOpen,
  ChefHat,
  CheckCircle2,
  CloudOff,
  LogOut,
  MoreHorizontal,
  Package,
  RefreshCw,
  ShoppingCart,
  Smartphone,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSyncStore } from '../../stores/useSyncStore';
import { ThemeToggle } from '../ui/ThemeToggle';

const ANALYTICS_NAV = [
  { to: '/app/resumen', label: 'Resumen & Gráficas', shortLabel: 'Resumen', icon: BarChart3 },
  { to: '/app/predicciones', label: 'Predicciones', shortLabel: 'Predicción', icon: TrendingUp },
  { to: '/app/score', label: 'Score Nutricional', shortLabel: 'Score', icon: Award },
  { to: '/app/top-alimentos', label: 'Top Alimentos', shortLabel: 'Top 10', icon: Trophy },
];

const PLANNING_NAV = [
  { to: '/app/compras', label: 'Compras MX', shortLabel: 'Compras', icon: ShoppingCart },
  { to: '/app/despensa', label: 'Mi Despensa', shortLabel: 'Despensa', icon: Package },
  { to: '/app/recetas', label: 'Chef IA & Recetas', shortLabel: 'Recetas', icon: ChefHat },
  { to: '/app/dispositivo', label: 'Dispositivo & Alertas', shortLabel: 'Alertas', icon: Smartphone },
];

const MOBILE_PRIMARY_NAV = [
  ANALYTICS_NAV[0], // Resumen
  PLANNING_NAV[0], // Compras
  PLANNING_NAV[1], // Despensa
  PLANNING_NAV[2], // Recetas
];

const MOBILE_MORE_NAV = [
  ANALYTICS_NAV[1], // Predicciones
  ANALYTICS_NAV[2], // Score Nutricional
  ANALYTICS_NAV[3], // Top Alimentos
  PLANNING_NAV[3], // Dispositivo & Alertas
];

export const AppShell: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const isOnline = useSyncStore((s) => s.isOnline);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const isSyncing = useSyncStore((s) => s.isSyncing);

  const morePopoverId = useId();
  const morePopoverRef = useRef<HTMLDivElement>(null);

  const closeMorePopover = () => {
    const el = morePopoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    if (el?.hidePopover) {
      try {
        el.hidePopover();
      } catch {
        // already closed
      }
    }
  };

  const handleLogout = async () => {
    await signOut();
    queryClient.clear();
    navigate('/', { replace: true });
  };

  const renderNavLink = (item: (typeof ANALYTICS_NAV)[number], onClick?: () => void) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClick}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold no-underline transition-colors ${
            isActive
              ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
              : 'text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface-secondary)]'
          }`
        }
      >
        <Icon size={17} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
      <a href="#portal-contenido" className="skip-link">
        Saltar al contenido del panel
      </a>

      {/* Desktop Sidebar dividida en 2 grupos y 7 secciones */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 shrink-0 border-e border-[var(--fl-border)] bg-[var(--fl-surface)] p-5 justify-between sticky top-0 h-dvh overflow-y-auto">
        <div className="space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 no-underline text-[var(--fl-text-primary)]"
          >
            <img
              src="/fitlife-logo.png"
              alt="Logotipo de FitLife+"
              width={36}
              height={36}
              className="w-9 h-9 rounded-xl bg-black p-1 border border-[var(--fl-border)]"
            />
            <div>
              <div className="font-extrabold text-lg leading-none">
                FitLife<span className="text-[var(--fl-carbs)]">+</span>
              </div>
              <span className="text-[11px] font-semibold text-[var(--fl-text-muted)]">
                Portal Nutricional
              </span>
            </div>
          </Link>

          <nav aria-label="Secciones de FitLife+" className="space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fl-text-muted)] px-3 mb-1.5 mt-0">
                Analítica &amp; Progreso
              </p>
              {ANALYTICS_NAV.map((item) => renderNavLink(item))}
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fl-text-muted)] px-3 mb-1.5 mt-0">
                Despensa, Compras &amp; IA
              </p>
              {PLANNING_NAV.map((item) => renderNavLink(item))}
            </div>

            <div className="pt-3 border-t border-[var(--fl-border)]">
              <Link
                to="/"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface-secondary)] no-underline transition-colors"
              >
                <BookOpen size={17} aria-hidden="true" />
                <span>Blog Editorial</span>
              </Link>
            </div>
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[var(--fl-border)]">
          {profile && (
            <div className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-1">
              <div className="text-sm font-bold truncate">
                {profile.fullName || 'Usuario FitLife+'}
              </div>
              <p className="text-xs text-[var(--fl-text-muted)] m-0 truncate">{profile.email}</p>
              <p className="text-[11px] font-semibold text-[var(--fl-text-secondary)] m-0 pt-1">
                Meta: {profile.calorie_goal} kcal · {profile.protein_goal}g P
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--fl-border)] bg-transparent text-sm font-semibold text-[var(--fl-text-secondary)] hover:text-[var(--fl-danger)] hover:border-[var(--fl-danger)]/40 transition-colors cursor-pointer"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--fl-border)] bg-[var(--fl-bg)]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2 no-underline text-inherit">
              <img
                src="/fitlife-logo.png"
                alt="FitLife+"
                width={30}
                height={30}
                className="w-7.5 h-7.5 rounded-lg bg-black p-0.5 border border-[var(--fl-border)]"
              />
              <span className="font-extrabold text-base">
                FitLife<span className="text-[var(--fl-carbs)]">+</span>
              </span>
            </Link>
          </div>

          {/* Estado discreto de sincronización */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--fl-text-secondary)]">
            {!isOnline ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--fl-warning)] font-semibold">
                <CloudOff size={14} aria-hidden="true" />
                Sin conexión · cambios locales activos
              </span>
            ) : isSyncing ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--fl-fat)] font-semibold">
                <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                Sincronizando...
              </span>
            ) : pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--fl-warning)] font-semibold">
                <RefreshCw size={14} aria-hidden="true" />
                {pendingCount} pendiente{pendingCount > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                <span>
                  Sincronizado · <strong>{profile?.email}</strong>
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Cerrar sesión"
              className="lg:hidden inline-flex items-center justify-center min-w-10 min-h-10 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-[var(--fl-text-primary)] cursor-pointer"
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main
          id="portal-contenido"
          tabIndex={-1}
          className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 outline-none"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation + Popover "Más" */}
      <nav
        aria-label="Navegación móvil del portal"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--fl-border)] bg-[var(--fl-surface)]/95 backdrop-blur-md px-2 py-1.5"
      >
        <ul className="list-none m-0 p-0 grid grid-cols-5 gap-1">
          {MOBILE_PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold no-underline ${
                      isActive
                        ? 'text-[var(--fl-text-primary)] bg-[var(--fl-surface-secondary)]'
                        : 'text-[var(--fl-text-muted)]'
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.shortLabel}</span>
                </NavLink>
              </li>
            );
          })}
          <li className="flex items-center justify-center">
            <button
              type="button"
              aria-controls={morePopoverId}
              {...({ popovertarget: morePopoverId, popovertargetaction: 'toggle' } as Record<
                string,
                string
              >)}
              className="w-full flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold text-[var(--fl-text-muted)] bg-transparent border-0 cursor-pointer"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
              <span>Más</span>
            </button>
          </li>
        </ul>

        <div
          ref={morePopoverRef}
          id={morePopoverId}
          className="fl-mobile-popover"
          style={{ insetBlockStart: 'auto', insetBlockEnd: '4.75rem' }}
          {...({ popover: 'auto' } as Record<string, string>)}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--fl-text-muted)] px-2 mb-1 mt-0">
            Más secciones
          </p>
          {MOBILE_MORE_NAV.map((item) => renderNavLink(item, closeMorePopover))}
          <div className="pt-2 mt-1 border-t border-[var(--fl-border)]">
            <Link
              to="/"
              onClick={closeMorePopover}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[var(--fl-text-secondary)] no-underline hover:bg-[var(--fl-surface)]"
            >
              <BookOpen size={17} aria-hidden="true" />
              <span>Blog Editorial</span>
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
};

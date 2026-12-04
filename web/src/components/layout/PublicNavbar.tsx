import React, { useEffect, useId, useRef } from 'react';
import { Link, NavLink } from 'react-router';
import { ArrowRight, Menu, User } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useAuthStore } from '../../stores/useAuthStore';

const PUBLIC_NAV_ITEMS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/alimentacion', label: 'Alimentación', end: false },
  { to: '/recomendaciones', label: 'Recomendaciones', end: false },
  { to: '/fitlife', label: 'App FitLife+', end: false },
];

export const PublicNavbar: React.FC = () => {
  const profile = useAuthStore((s) => s.profile);
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof HTMLElement !== 'undefined' && !Object.hasOwn(HTMLElement.prototype, 'popover')) {
      import('@oddbird/popover-polyfill').catch(() => {});
    }
  }, []);

  const closePopover = () => {
    const el = popoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    if (el?.hidePopover) {
      try {
        el.hidePopover();
      } catch {
        // already closed
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--fl-border)] bg-[var(--fl-bg)]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 no-underline text-[var(--fl-text-primary)] shrink-0"
        >
          <img
            src="/fitlife-logo.png"
            alt="Logotipo de FitLife+"
            width={34}
            height={34}
            className="w-8.5 h-8.5 rounded-lg object-contain bg-black p-0.5 border border-[var(--fl-border)]"
          />
          <span className="font-extrabold text-lg tracking-tight">
            FitLife<span className="text-[var(--fl-carbs)]">+</span>
          </span>
        </Link>

        {/* Un solo árbol semántico de navegación con rutas reales por sección */}
        <nav aria-label="Principal" className="flex items-center gap-2 sm:gap-3">
          <ul className="hidden md:flex items-center gap-1 list-none m-0 p-0">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-xl text-sm font-semibold no-underline transition-colors ${
                      isActive
                        ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
                        : 'text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <a
                href="/ssr"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold no-underline text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface)] transition-colors"
              >
                Portal SSR
              </a>
            </li>
          </ul>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            {profile ? (
              <Link
                to="/app/resumen"
                className="fl-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 text-xs sm:text-sm no-underline"
              >
                <User size={16} aria-hidden="true" />
                <span>Mi Portal</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="fl-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 min-h-10 text-xs sm:text-sm no-underline"
              >
                <span>Iniciar Sesión</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}

            {/* Menú popover móvil */}
            <button
              type="button"
              aria-controls={popoverId}
              {...({ popovertarget: popoverId, popovertargetaction: 'toggle' } as Record<
                string,
                string
              >)}
              className="md:hidden inline-flex items-center justify-center gap-1 min-w-10 min-h-10 px-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-[var(--fl-text-primary)] cursor-pointer"
            >
              <Menu size={18} aria-hidden="true" />
              <span className="visually-hidden">Menú</span>
            </button>

            <div
              ref={popoverRef}
              id={popoverId}
              className="fl-mobile-popover"
              {...({ popover: 'auto' } as Record<string, string>)}
            >
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--fl-text-muted)] px-2 mb-1 mt-0">
                Secciones
              </p>
              <ul className="list-none m-0 p-0 flex flex-col gap-1">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={closePopover}
                      className={({ isActive }) =>
                        `block px-3 py-2.5 rounded-xl text-sm font-semibold no-underline ${
                          isActive
                            ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
                            : 'text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface)]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
                <li>
                  <a
                    href="/ssr"
                    onClick={closePopover}
                    className="block px-3 py-2.5 rounded-xl text-sm font-semibold no-underline text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface)]"
                  >
                    Portal SSR (Servidor)
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
};

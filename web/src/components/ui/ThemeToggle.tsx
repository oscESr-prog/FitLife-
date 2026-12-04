import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../../stores/useThemeStore';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const resolved = useThemeStore((s) => s.resolved);
  const toggle = useThemeStore((s) => s.toggle);

  const isDark = resolved === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className={`inline-flex items-center justify-center gap-1.5 min-w-10 min-h-10 px-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-[var(--fl-text-primary)] hover:bg-[var(--fl-surface-secondary)] transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
      <span className="visually-hidden">
        {isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      </span>
    </button>
  );
};

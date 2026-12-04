import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

export const ProtectedRoute: React.FC = () => {
  const location = useLocation();
  const profile = useAuthStore((s) => s.profile);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
        <Loader2 size={28} className="animate-spin text-[var(--fl-carbs)]" aria-hidden="true" />
        <p className="text-sm text-[var(--fl-text-secondary)] m-0">
          Sincronizando tu sesión de FitLife+...
        </p>
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};

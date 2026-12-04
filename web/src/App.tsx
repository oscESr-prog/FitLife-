import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useThemeStore } from './stores/useThemeStore';
import { useAuthStore } from './stores/useAuthStore';
import { NetworkSyncManager } from './components/layout/NetworkSyncManager';
import { BlogLandingPage } from './features/blog/BlogLandingPage';
import { BlogSectionPage } from './features/blog/BlogSectionPage';
import { ArticleDetailPage } from './features/blog/ArticleDetailPage';
import { LoginPage } from './features/auth/LoginPage';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';

const SummaryChartsPage = lazy(() =>
  import('./features/analytics/SummaryChartsPage').then((m) => ({
    default: m.SummaryChartsPage,
  }))
);
const PredictionsPage = lazy(() =>
  import('./features/analytics/PredictionsPage').then((m) => ({
    default: m.PredictionsPage,
  }))
);
const ScorePage = lazy(() =>
  import('./features/analytics/ScorePage').then((m) => ({
    default: m.ScorePage,
  }))
);
const TopFoodsPage = lazy(() =>
  import('./features/analytics/TopFoodsPage').then((m) => ({
    default: m.TopFoodsPage,
  }))
);
const ShoppingSimulatorPage = lazy(() =>
  import('./features/shopping/ShoppingSimulatorPage').then((m) => ({
    default: m.ShoppingSimulatorPage,
  }))
);
const PantryPage = lazy(() =>
  import('./features/pantry/PantryPage').then((m) => ({
    default: m.PantryPage,
  }))
);
const RecipeBuilderPage = lazy(() =>
  import('./features/recipes/RecipeBuilderPage').then((m) => ({
    default: m.RecipeBuilderPage,
  }))
);
const DeviceAndNotificationsPage = lazy(() =>
  import('./features/device/DeviceAndNotificationsPage').then((m) => ({
    default: m.DeviceAndNotificationsPage,
  }))
);

const PageFallback: React.FC = () => (
  <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--fl-text-secondary)]">
    <Loader2 size={24} className="animate-spin text-[var(--fl-carbs)]" aria-hidden="true" />
    <span className="text-sm">Cargando sección de FitLife+...</span>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  const initThemeListeners = useThemeStore((s) => s.initListeners);
  const initializeAuth = useAuthStore((s) => s.initialize);

  useEffect(() => {
    const cleanup = initThemeListeners();
    void initializeAuth();
    return cleanup;
  }, [initThemeListeners, initializeAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <NetworkSyncManager />
        <Routes>
          {/* Capa Pública — Secciones Reales Independientes */}
          <Route path="/" element={<BlogLandingPage />} />
          <Route path="/alimentacion" element={<BlogSectionPage category="alimentacion" />} />
          <Route path="/recomendaciones" element={<BlogSectionPage category="recomendaciones" />} />
          <Route path="/fitlife" element={<BlogSectionPage category="fitlife" />} />
          <Route path="/blog/:slug" element={<ArticleDetailPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Portal Privado FitLife+ — 7 Secciones Dedicadas */}
          <Route element={<ProtectedRoute />}>
            <Route path="/app" element={<AppShell />}>
              <Route index element={<Navigate to="/app/resumen" replace />} />
              <Route
                path="resumen"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <SummaryChartsPage />
                  </Suspense>
                }
              />
              <Route
                path="predicciones"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <PredictionsPage />
                  </Suspense>
                }
              />
              <Route
                path="score"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <ScorePage />
                  </Suspense>
                }
              />
              <Route
                path="top-alimentos"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <TopFoodsPage />
                  </Suspense>
                }
              />
              <Route
                path="compras"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <ShoppingSimulatorPage />
                  </Suspense>
                }
              />
              <Route
                path="despensa"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <PantryPage />
                  </Suspense>
                }
              />
              <Route
                path="recetas"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <RecipeBuilderPage />
                  </Suspense>
                }
              />
              <Route
                path="dispositivo"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <DeviceAndNotificationsPage />
                  </Suspense>
                }
              />

              {/* Alias retrocompatibles */}
              <Route path="dashboard" element={<Navigate to="/app/resumen" replace />} />
              <Route path="shopping-list" element={<Navigate to="/app/compras" replace />} />
              <Route path="recipes" element={<Navigate to="/app/recetas" replace />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;

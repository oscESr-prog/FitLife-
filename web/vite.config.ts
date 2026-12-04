import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.ico',
        'favicon.png',
        'apple-touch-icon.png',
        'fitlife-logo.png',
        'icon-192x192.png',
        'icon-512x512.png',
        'icon-maskable-512x512.png',
        'sw-notifications.js',
        'screenshots/desktop-wide.png',
        'screenshots/mobile-narrow.png',
      ],
      manifest: {
        id: '/',
        name: 'FitLife+ — Nutrición, Progreso y Compras',
        short_name: 'FitLife+',
        description:
          'FitLife+: alimentación basada en datos, gráficas históricas, predicciones de peso, compras reales en tiendas de México con etiquetas NOM-051, tu despensa y recetas saludables con IA.',
        lang: 'es-MX',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#000000',
        background_color: '#000000',
        categories: ['health', 'fitness', 'food', 'lifestyle'],
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Resumen y Gráficas',
            short_name: 'Resumen',
            description: 'Gráficas de calorías, macros y constancia',
            url: '/app/resumen',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Compras MX',
            short_name: 'Compras',
            description: 'Buscador real de precios en tiendas de México y NOM-051',
            url: '/app/compras',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Mi Despensa',
            short_name: 'Despensa',
            description: 'Inventario real de alimentos en casa y escáner IA',
            url: '/app/despensa',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Chef IA y Recetas',
            short_name: 'Recetas',
            description: 'Recetas saludables creadas con tu despensa real',
            url: '/app/recetas',
            icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        screenshots: [
          {
            src: '/screenshots/desktop-wide.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'FitLife+ — Analítica nutricional, Compras MX y Chef IA',
          },
          {
            src: '/screenshots/mobile-narrow.png',
            sizes: '540x960',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'FitLife+ — Experiencia móvil sincronizada',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        importScripts: ['/sw-notifications.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/ssr(\/.*)?$/,
          /^\/sw\.js$/,
          /^\/sw-notifications\.js$/,
          /^\/registerSW\.js$/,
          /^\/workbox-.*\.js$/,
          /^\/manifest\.webmanifest$/,
        ],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/ssr(\/.*)?$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'fitlife-ssr-pages',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 25,
                maxAgeSeconds: 60 * 60 * 24,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/rest\/v1\/(blog_posts|verified_foods|product_price_cache)/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'fitlife-public-catalogs',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/rest\/v1\/(profiles|meals|meal_items|weight_logs|user_pantry_items|shopping_lists|shopping_list_items|saved_recipes|ai_insights_cache)/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'fitlife-user-data',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 3,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    target: 'esnext',
  },
});

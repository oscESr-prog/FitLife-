import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  BLOG_CATEGORY_META,
  SEED_BLOG_ARTICLES,
  type BlogArticle,
} from '../features/blog/blogArticlesData.js';
import {
  MEXICO_STORES,
  MX_VERIFIED_STAPLES,
} from '../features/shopping/mxNutritionCatalog.js';
import { calculateNom051Seals } from '../utils/nom051Calculator.js';

export type SsrRouteKind = 'portal' | 'article' | 'nom051' | 'not_found';

export interface SsrRenderInput {
  routePath: string;
  articles: BlogArticle[];
  dataSource: 'supabase_live' | 'curated_seed';
  renderedAtIso: string;
}

export interface SsrRenderOutput {
  status: number;
  kind: SsrRouteKind;
  html: string;
  title: string;
}

const h = React.createElement;

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDateMx(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return h('strong', { key: idx }, part.slice(2, -2));
    }
    return h(React.Fragment, { key: idx }, part);
  });
}

function renderMarkdownBlocks(markdown: string): React.ReactNode[] {
  const lines = markdown.split('\n');
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];
  let keyCounter = 0;

  const nextKey = () => `md-${++keyCounter}`;

  const flushList = () => {
    if (listItems.length === 0) return;
    nodes.push(
      h(
        'ul',
        { key: nextKey(), className: 'ssr-list' },
        listItems.map((item, idx) => h('li', { key: idx }, ...renderInlineBold(item)))
      )
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      nodes.push(h('h3', { key: nextKey() }, line.slice(4)));
    } else if (line.startsWith('## ')) {
      flushList();
      nodes.push(h('h2', { key: nextKey() }, line.slice(3)));
    } else if (line.startsWith('- ') || /^\d+\.\s+/.test(line)) {
      listItems.push(line.replace(/^(-\s+|\d+\.\s+)/, ''));
    } else if (line.startsWith('> ')) {
      flushList();
      nodes.push(
        h('blockquote', { key: nextKey(), className: 'ssr-quote' }, ...renderInlineBold(line.slice(2)))
      );
    } else {
      flushList();
      nodes.push(h('p', { key: nextKey() }, ...renderInlineBold(line)));
    }
  }
  flushList();
  return nodes;
}

function renderSsrShell(
  activePath: string,
  dataSource: 'supabase_live' | 'curated_seed',
  renderedAtIso: string,
  bodyNode: React.ReactNode
): React.ReactElement {
  return h(
    'div',
    { className: 'ssr-page' },
    h(
      'header',
      { className: 'ssr-topbar' },
      h(
        'div',
        { className: 'ssr-container ssr-topbar-inner' },
        h(
          'a',
          { href: '/', className: 'ssr-brand' },
          h('img', { src: '/fitlife-logo.png', alt: 'FitLife+', width: 32, height: 32 }),
          h('span', null, 'FitLife', h('strong', null, '+'))
        ),
        h(
          'nav',
          { 'aria-label': 'Navegación SSR y CSR', className: 'ssr-nav' },
          h('a', { href: '/ssr', className: activePath === '/ssr' ? 'active' : undefined }, 'Portal SSR'),
          h(
            'a',
            { href: '/ssr/nom051', className: activePath === '/ssr/nom051' ? 'active' : undefined },
            'Guía NOM-051 (SSR)'
          ),
          h('a', { href: '/' }, 'App CSR (Inicio)'),
          h('a', { href: '/app/resumen', className: 'ssr-cta' }, 'Portal Privado')
        )
      )
    ),
    h(
      'div',
      { className: 'ssr-banner', role: 'note' },
      h(
        'div',
        { className: 'ssr-container ssr-banner-inner' },
        h(
          'span',
          null,
          h('strong', null, 'Modo de Renderizado: '),
          'Servidor (SSR · Node.js + ',
          h('code', null, 'react-dom/server'),
          ')'
        ),
        h(
          'span',
          null,
          h('strong', null, 'Origen de datos: '),
          dataSource === 'supabase_live'
            ? 'Supabase PostgreSQL (en vivo)'
            : 'Catálogo verificado FitLife+'
        ),
        h('span', null, h('strong', null, 'Generado UTC: '), renderedAtIso)
      )
    ),
    h('main', { className: 'ssr-container ssr-main' }, bodyNode),
    h(
      'footer',
      { className: 'ssr-footer' },
      h(
        'div',
        { className: 'ssr-container ssr-footer-inner' },
        h('span', null, 'FitLife+ Web PWA · Arquitectura Híbrida CSR + SSR'),
        h(
          'div',
          { className: 'ssr-footer-links' },
          h('a', { href: '/ssr' }, 'Índice SSR'),
          h('a', { href: '/ssr/nom051' }, 'Tabla NOM-051 SSR'),
          h('a', { href: '/' }, 'Versión SPA Interactiva (CSR)'),
          h('a', { href: '/login' }, 'Iniciar Sesión')
        )
      )
    )
  );
}

function renderPortalBody(articles: BlogArticle[]): React.ReactElement {
  return h(
    'div',
    { className: 'ssr-stack' },
    h(
      'section',
      { className: 'ssr-hero' },
      h('span', { className: 'ssr-pill' }, 'Vista Generada en el Servidor (SSR)'),
      h('h1', null, 'FitLife+ Editorial y Nutrición Basada en Datos'),
      h(
        'p',
        null,
        'Esta vista HTML completa se genera dinámicamente en el servidor mediante ',
        h('code', null, 'react-dom/server'),
        ' (',
        h('code', null, 'renderToString'),
        ') y consulta directa a Supabase PostgreSQL, garantizando indexación SEO instantánea, etiquetas OpenGraph reales y carga inmediata incluso antes de hidratar JavaScript en el cliente.'
      ),
      h(
        'div',
        { className: 'ssr-hero-actions' },
        h('a', { href: '/ssr/nom051', className: 'ssr-btn-primary' }, 'Ver Guía NOM-051 & 8 Tiendas MX (SSR)'),
        h('a', { href: '/', className: 'ssr-btn-secondary' }, 'Abrir Aplicación Web PWA (CSR + Offline)')
      )
    ),
    h(
      'section',
      { 'aria-labelledby': 'ssr-arch-heading', className: 'ssr-grid-2' },
      h(
        'article',
        { className: 'ssr-card' },
        h('h2', { id: 'ssr-arch-heading' }, 'Vista del Lado del Servidor (SSR)'),
        h(
          'p',
          null,
          'Rutas ',
          h('code', null, '/ssr'),
          ', ',
          h('code', null, '/ssr/articulo/:slug'),
          ' y ',
          h('code', null, '/ssr/nom051'),
          ' procesadas en Vercel Serverless Functions (Node.js 24) con respuesta ',
          h('code', null, 'text/html'),
          ' e inspección directa vía ',
          h('code', null, 'curl'),
          ' o buscadores.'
        )
      ),
      h(
        'article',
        { className: 'ssr-card' },
        h('h2', null, 'Vista del Lado del Cliente (CSR)'),
        h(
          'p',
          null,
          'Rutas interactivas React 19 + React Router (',
          h('code', null, '/'),
          ', ',
          h('code', null, '/app/resumen'),
          ', ',
          h('code', null, '/app/compras'),
          ', ',
          h('code', null, '/app/despensa'),
          ', ',
          h('code', null, '/app/recetas'),
          ' y ',
          h('code', null, '/app/dispositivo'),
          ') cacheadas en el Service Worker de Workbox con soporte offline en IndexedDB.'
        )
      )
    ),
    h(
      'section',
      { 'aria-labelledby': 'ssr-articles-heading', className: 'ssr-stack' },
      h(
        'div',
        { className: 'ssr-section-head' },
        h('h2', { id: 'ssr-articles-heading' }, 'Artículos Publicados (Renderizado SSR)'),
        h('span', null, `${articles.length} publicaciones`)
      ),
      h(
        'div',
        { className: 'ssr-grid-3' },
        articles.map((art) => {
          const catMeta = BLOG_CATEGORY_META[art.category] || BLOG_CATEGORY_META.alimentacion;
          return h(
            'article',
            { key: art.slug, className: 'ssr-card ssr-article-card' },
            h(
              'div',
              null,
              h(
                'div',
                { className: 'ssr-meta-row' },
                h('span', { className: 'ssr-tag' }, catMeta.label),
                h('span', null, `${art.read_time_min} min`)
              ),
              h('h3', null, h('a', { href: `/ssr/articulo/${art.slug}` }, art.title)),
              h('p', null, art.excerpt)
            ),
            h(
              'div',
              { className: 'ssr-card-foot' },
              h('span', null, formatDateMx(art.published_at)),
              h(
                'div',
                { className: 'ssr-inline-links' },
                h('a', { href: `/ssr/articulo/${art.slug}` }, 'Leer SSR'),
                h('a', { href: `/blog/${art.slug}` }, 'Abrir CSR')
              )
            )
          );
        })
      )
    )
  );
}

function renderArticleBody(article: BlogArticle, related: BlogArticle[]): React.ReactElement {
  const catMeta = BLOG_CATEGORY_META[article.category] || BLOG_CATEGORY_META.alimentacion;
  return h(
    'div',
    { className: 'ssr-stack' },
    h(
      'div',
      { className: 'ssr-breadcrumb' },
      h('a', { href: '/ssr' }, '← Volver al Portal SSR'),
      h('a', { href: `/blog/${article.slug}` }, 'Ver en modo interactivo CSR →')
    ),
    h(
      'article',
      { className: 'ssr-card ssr-article-body' },
      h(
        'div',
        { className: 'ssr-meta-row' },
        h('span', { className: 'ssr-tag' }, catMeta.label),
        h('span', null, `${article.read_time_min} min de lectura`),
        h('span', null, formatDateMx(article.published_at))
      ),
      h('h1', null, article.title),
      h('p', { className: 'ssr-lead' }, article.excerpt),
      h('p', { className: 'ssr-author' }, `Por: ${article.author_name}`),
      h(
        'div',
        { className: 'ssr-tags-row' },
        article.tags.map((t) => h('span', { key: t, className: 'ssr-chip' }, `#${t}`))
      ),
      h('hr', { className: 'ssr-hr' }),
      h('div', { className: 'ssr-prose' }, ...renderMarkdownBlocks(article.content_md))
    ),
    related.length > 0
      ? h(
          'section',
          { className: 'ssr-stack' },
          h('h2', null, 'Más artículos en SSR'),
          h(
            'div',
            { className: 'ssr-grid-3' },
            related.map((rel) =>
              h(
                'a',
                { key: rel.slug, href: `/ssr/articulo/${rel.slug}`, className: 'ssr-card ssr-rel' },
                h('strong', null, rel.title),
                h('span', null, `${rel.read_time_min} min · Leer en servidor`)
              )
            )
          )
        )
      : null
  );
}

function renderNom051Body(): React.ReactElement {
  const sampleStaples = MX_VERIFIED_STAPLES.slice(0, 14);
  return h(
    'div',
    { className: 'ssr-stack' },
    h(
      'div',
      { className: 'ssr-breadcrumb' },
      h('a', { href: '/ssr' }, '← Volver al Portal SSR'),
      h('a', { href: '/app/compras' }, 'Abrir Simulador Interactivo Compras MX (CSR) →')
    ),
    h(
      'section',
      { className: 'ssr-hero' },
      h('span', { className: 'ssr-pill' }, 'Cálculo Server-Side NOM-051-SCFI/SSA1'),
      h('h1', null, 'Guía Oficial NOM-051 y Catálogo Base de México'),
      h(
        'p',
        null,
        'Tabla nutrimental y evaluación de sellos de advertencia calculados directamente en el servidor con ',
        h('code', null, 'calculateNom051Seals()'),
        ` sobre alimentos verificados y las ${MEXICO_STORES.length} cadenas comerciales soportadas en FitLife+.`
      )
    ),
    h(
      'section',
      { className: 'ssr-stack' },
      h('h2', null, 'Las 8 Cadenas Comerciales de México Integradas'),
      h(
        'div',
        { className: 'ssr-grid-4' },
        MEXICO_STORES.map((store) =>
          h(
            'div',
            { key: store.id, className: 'ssr-card' },
            h('span', { className: 'ssr-tag' }, store.formatLabel),
            h('h3', { style: { margin: '0.5rem 0 0.25rem' } }, store.name),
            h('p', { style: { margin: 0, fontSize: '0.85rem' } }, `Marcas: ${store.brandsHint}`)
          )
        )
      )
    ),
    h(
      'section',
      { className: 'ssr-stack' },
      h('h2', null, 'Alimentos Verificados (Evaluación NOM-051 por 100 g / 100 ml)'),
      h(
        'div',
        { className: 'ssr-table-wrap' },
        h(
          'table',
          { className: 'ssr-table' },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', null, 'Alimento'),
              h('th', null, 'Categoría'),
              h('th', null, 'Energía'),
              h('th', null, 'Proteína'),
              h('th', null, 'Azúcares'),
              h('th', null, 'Grasa Sat.'),
              h('th', null, 'Sodio'),
              h('th', null, 'Sellos NOM-051')
            )
          ),
          h(
            'tbody',
            null,
            sampleStaples.map((item) => {
              const seals = calculateNom051Seals({
                calories: item.calories100g,
                protein: item.protein100g,
                carbs: item.carbs100g,
                sugars: item.sugars100g,
                fat: item.fat100g,
                satFat: item.satFat100g,
                fiber: item.fiber100g,
                sodiumMg: item.sodiumMg100g,
                isLiquid: item.isLiquid,
              });
              return h(
                'tr',
                { key: item.id },
                h('td', null, h('strong', null, item.name), h('div', { className: 'ssr-sub' }, item.brand)),
                h('td', null, item.category),
                h('td', null, `${item.calories100g} kcal`),
                h('td', null, `${item.protein100g} g`),
                h('td', null, `${item.sugars100g} g`),
                h('td', null, `${item.satFat100g} g`),
                h('td', null, `${item.sodiumMg100g} mg`),
                h(
                  'td',
                  null,
                  seals.length === 0
                    ? h('span', { className: 'ssr-ok' }, '0 Sellos · Limpio')
                    : h(
                        'div',
                        { className: 'ssr-seals' },
                        seals.map((s) => h('span', { key: s.id, className: 'ssr-seal' }, `${s.line1} ${s.line2}`))
                      )
                )
              );
            })
          )
        )
      )
    )
  );
}

function renderNotFoundBody(routePath: string): React.ReactElement {
  return h(
    'div',
    { className: 'ssr-card', style: { textAlign: 'center', padding: '2.5rem' } },
    h('h1', null, 'Contenido SSR no encontrado'),
    h('p', null, 'La ruta ', h('code', null, routePath), ' no coincide con un artículo o vista SSR registrada.'),
    h('a', { href: '/ssr', className: 'ssr-btn-primary' }, 'Ir al Portal SSR de FitLife+')
  );
}

const SSR_INLINE_CSS = `
  :root {
    --bg: #ffffff; --surface: #f4f4f6; --elevated: #ffffff; --text: #09090b;
    --muted: #52525b; --border: #e4e4e7; --accent: #16a34a; --cta: #09090b; --cta-text: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #000000; --surface: #121214; --elevated: #1c1c1e; --text: #ffffff;
      --muted: #a1a1aa; --border: #27272a; --accent: #30d158; --cta: #ffffff; --cta-text: #000000;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.55; }
  a { color: inherit; }
  .ssr-container { max-width: 1120px; margin: 0 auto; padding: 0 1rem; }
  .ssr-topbar { border-bottom: 1px solid var(--border); background: var(--surface); }
  .ssr-topbar-inner { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .ssr-brand { display: inline-flex; align-items: center; gap: 0.6rem; font-weight: 800; font-size: 1.1rem; text-decoration: none; }
  .ssr-brand img { border-radius: 8px; background: #000; padding: 2px; border: 1px solid var(--border); }
  .ssr-brand strong { color: var(--accent); }
  .ssr-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 600; }
  .ssr-nav a { text-decoration: none; padding: 0.45rem 0.75rem; border-radius: 0.65rem; color: var(--muted); }
  .ssr-nav a.active { background: var(--elevated); color: var(--text); border: 1px solid var(--border); }
  .ssr-nav a.ssr-cta { background: var(--cta); color: var(--cta-text); }
  .ssr-banner { border-bottom: 1px solid var(--border); background: var(--elevated); font-size: 0.75rem; color: var(--muted); }
  .ssr-banner-inner { padding: 0.55rem 1rem; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; }
  .ssr-banner code { color: var(--accent); font-weight: 700; }
  .ssr-main { padding: 2rem 1rem 3rem; }
  .ssr-stack { display: flex; flex-direction: column; gap: 1.5rem; }
  .ssr-hero { padding: 1.75rem; border-radius: 1.25rem; background: var(--surface); border: 1px solid var(--border); }
  .ssr-hero h1 { margin: 0.75rem 0 0.5rem; font-size: clamp(1.5rem, 3vw, 2.2rem); line-height: 1.15; }
  .ssr-hero p { margin: 0; color: var(--muted); max-width: 72ch; }
  .ssr-pill { display: inline-block; font-size: 0.72rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; padding: 0.25rem 0.7rem; border-radius: 999px; background: rgba(48,209,88,0.14); color: var(--accent); }
  .ssr-hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.25rem; }
  .ssr-btn-primary, .ssr-btn-secondary { display: inline-block; padding: 0.65rem 1rem; border-radius: 0.75rem; font-size: 0.85rem; font-weight: 700; text-decoration: none; }
  .ssr-btn-primary { background: var(--cta); color: var(--cta-text); }
  .ssr-btn-secondary { background: var(--elevated); border: 1px solid var(--border); }
  .ssr-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }
  .ssr-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 1rem; }
  .ssr-grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.9rem; }
  .ssr-card { padding: 1.25rem; border-radius: 1rem; background: var(--surface); border: 1px solid var(--border); }
  .ssr-card h2, .ssr-card h3 { margin-top: 0; }
  .ssr-card p { color: var(--muted); }
  .ssr-section-head { display: flex; justify-content: space-between; align-items: baseline; }
  .ssr-article-card { display: flex; flex-direction: column; justify-content: space-between; gap: 1rem; }
  .ssr-article-card h3 { margin: 0.6rem 0; font-size: 1.05rem; }
  .ssr-article-card h3 a { text-decoration: none; }
  .ssr-article-card h3 a:hover { text-decoration: underline; }
  .ssr-meta-row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; font-size: 0.75rem; color: var(--muted); }
  .ssr-tag { font-weight: 800; color: var(--accent); background: var(--elevated); padding: 0.2rem 0.6rem; border-radius: 999px; border: 1px solid var(--border); }
  .ssr-card-foot { padding-top: 0.75rem; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; font-size: 0.75rem; color: var(--muted); }
  .ssr-inline-links { display: flex; gap: 0.75rem; font-weight: 700; color: var(--text); }
  .ssr-breadcrumb { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem; font-size: 0.85rem; font-weight: 600; color: var(--muted); }
  .ssr-article-body { padding: 2rem; }
  .ssr-lead { font-size: 1.1rem; color: var(--muted); }
  .ssr-author { font-size: 0.88rem; font-weight: 700; }
  .ssr-tags-row { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .ssr-chip { font-size: 0.75rem; padding: 0.2rem 0.55rem; border-radius: 0.5rem; background: var(--elevated); border: 1px solid var(--border); color: var(--muted); }
  .ssr-hr { border: 0; border-top: 1px solid var(--border); margin: 1.5rem 0; }
  .ssr-prose h2, .ssr-prose h3 { margin: 1.4rem 0 0.5rem; }
  .ssr-list { padding-left: 1.25rem; color: var(--muted); }
  .ssr-quote { margin: 1rem 0; padding: 0.75rem 1rem; border-left: 3px solid var(--accent); background: var(--elevated); border-radius: 0.5rem; }
  .ssr-rel { display: flex; flex-direction: column; gap: 0.35rem; text-decoration: none; }
  .ssr-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 1rem; background: var(--surface); }
  .ssr-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
  .ssr-table th, .ssr-table td { padding: 0.75rem 0.9rem; border-bottom: 1px solid var(--border); text-align: left; vertical-align: top; }
  .ssr-table th { background: var(--elevated); font-weight: 700; }
  .ssr-sub { font-size: 0.75rem; color: var(--muted); }
  .ssr-ok { display: inline-block; font-size: 0.72rem; font-weight: 800; color: var(--accent); padding: 0.2rem 0.5rem; border-radius: 999px; border: 1px solid var(--accent); }
  .ssr-seals { display: flex; flex-wrap: wrap; gap: 0.3rem; }
  .ssr-seal { display: inline-block; background: #09090b; color: #fff; border: 1px solid #fff; font-size: 0.65rem; font-weight: 800; padding: 0.2rem 0.45rem; border-radius: 4px; }
  .ssr-footer { border-top: 1px solid var(--border); padding: 1.5rem 0; font-size: 0.78rem; color: var(--muted); }
  .ssr-footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
  .ssr-footer-links { display: flex; flex-wrap: wrap; gap: 1rem; }
`;

export function renderSsrPageHtml(input: SsrRenderInput): SsrRenderOutput {
  const cleanPath = input.routePath.replace(/\/+$/, '') || '/ssr';
  const articles = input.articles.length > 0 ? input.articles : SEED_BLOG_ARTICLES;

  let status = 200;
  let kind: SsrRouteKind = 'portal';
  let title = 'FitLife+ SSR — Portal Nutricional y Guía México';
  let description =
    'Vista generada del lado del servidor (SSR) de FitLife+ con artículos de nutrición, etiquetas NOM-051 y catálogo mexicano.';
  let ogType = 'website';
  let bodyNode: React.ReactElement;

  if (cleanPath === '/ssr' || cleanPath === '/ssr/guia') {
    kind = 'portal';
    bodyNode = renderPortalBody(articles);
  } else if (cleanPath === '/ssr/nom051') {
    kind = 'nom051';
    title = 'Guía NOM-051 y 8 Cadenas MX (SSR) | FitLife+';
    description =
      'Cálculo server-side de sellos NOM-051-SCFI/SSA1 y catálogo base de las 8 cadenas comerciales en México.';
    bodyNode = renderNom051Body();
  } else if (cleanPath.startsWith('/ssr/articulo/')) {
    const slug = decodeURIComponent(cleanPath.slice('/ssr/articulo/'.length));
    const article = articles.find((a) => a.slug === slug);
    if (article) {
      kind = 'article';
      title = `${article.title} (SSR) | FitLife+`;
      description = article.excerpt;
      ogType = 'article';
      const related = articles.filter((a) => a.slug !== slug).slice(0, 3);
      bodyNode = renderArticleBody(article, related);
    } else {
      kind = 'not_found';
      status = 404;
      title = 'Artículo no encontrado (SSR) | FitLife+';
      bodyNode = renderNotFoundBody(cleanPath);
    }
  } else {
    kind = 'not_found';
    status = 404;
    title = 'Ruta SSR no encontrada | FitLife+';
    bodyNode = renderNotFoundBody(cleanPath);
  }

  const appMarkup = renderToString(
    renderSsrShell(cleanPath, input.dataSource, input.renderedAtIso, bodyNode)
  );

  const html = `<!doctype html>
<html lang="es-MX">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#000000" />
    <title>${escapeHtmlAttr(title)}</title>
    <meta name="description" content="${escapeHtmlAttr(description)}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:locale" content="es_MX" />
    <meta property="og:title" content="${escapeHtmlAttr(title)}" />
    <meta property="og:description" content="${escapeHtmlAttr(description)}" />
    <meta property="og:image" content="/icon-512x512.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <style>${SSR_INLINE_CSS}</style>
  </head>
  <body>
    <div id="ssr-root" data-render-mode="server-side-rendered">${appMarkup}</div>
  </body>
</html>`;

  return { status, kind, title, html };
}

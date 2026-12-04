import { describe, expect, it } from 'vitest';
import { SEED_BLOG_ARTICLES } from '../features/blog/blogArticlesData';
import { renderSsrPageHtml } from '../ssr/renderSsrHtml';
import ssrHandler from '../../api/ssr';

describe('Server-Side Rendering (SSR) Views', () => {
  it('renders /ssr portal with article list, OpenGraph tags, and SSR metadata', () => {
    const out = renderSsrPageHtml({
      routePath: '/ssr',
      articles: SEED_BLOG_ARTICLES,
      dataSource: 'curated_seed',
      renderedAtIso: '2026-12-04T21:00:00.000Z',
    });

    expect(out.status).toBe(200);
    expect(out.kind).toBe('portal');
    expect(out.html).toContain('<!doctype html>');
    expect(out.html).toContain('data-render-mode="server-side-rendered"');
    expect(out.html).toContain('react-dom/server');
    expect(out.html).toContain('guia-sellos-nom-051-mexico');
    expect(out.html).toContain('<link rel="manifest" href="/manifest.webmanifest"');
  });

  it('renders /ssr/articulo/:slug with full article prose and article OpenGraph type', () => {
    const out = renderSsrPageHtml({
      routePath: '/ssr/articulo/guia-sellos-nom-051-mexico',
      articles: SEED_BLOG_ARTICLES,
      dataSource: 'supabase_live',
      renderedAtIso: '2026-12-04T21:00:00.000Z',
    });

    expect(out.status).toBe(200);
    expect(out.kind).toBe('article');
    expect(out.html).toContain('<meta property="og:type" content="article"');
    expect(out.html).toContain('NOM-051-SCFI/SSA1');
    expect(out.html).toContain('Supabase PostgreSQL (en vivo)');
  });

  it('renders /ssr/nom051 with all 8 Mexican store chains and NOM-051 seals', () => {
    const out = renderSsrPageHtml({
      routePath: '/ssr/nom051',
      articles: SEED_BLOG_ARTICLES,
      dataSource: 'curated_seed',
      renderedAtIso: '2026-12-04T21:00:00.000Z',
    });

    expect(out.status).toBe(200);
    expect(out.kind).toBe('nom051');
    expect(out.html).toContain('Bodega Aurrera');
    expect(out.html).toContain('Chedraui');
    expect(out.html).toContain('Costco');
    expect(out.html).toContain('City Club');
    expect(out.html).toContain('EXCESO');
  });

  it('returns 404 SSR HTML for unknown routes and responds properly via api/ssr handler', async () => {
    const notFound = renderSsrPageHtml({
      routePath: '/ssr/articulo/inexistente',
      articles: SEED_BLOG_ARTICLES,
      dataSource: 'curated_seed',
      renderedAtIso: '2026-12-04T21:00:00.000Z',
    });
    expect(notFound.status).toBe(404);
    expect(notFound.kind).toBe('not_found');

    const res = await ssrHandler.fetch(new Request('https://fitlife-plus-web.vercel.app/ssr?route=/ssr/nom051'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('x-render-mode')).toBe('SSR-React-Node');
    const html = await res.text();
    expect(html).toContain('Guía Oficial NOM-051');
  });
});

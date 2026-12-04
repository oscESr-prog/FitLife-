import {
  SEED_BLOG_ARTICLES,
  type BlogArticle,
} from '../src/features/blog/blogArticlesData.js';
import { renderSsrPageHtml } from '../src/ssr/renderSsrHtml.js';

async function fetchLiveArticlesFromSupabase(): Promise<{
  articles: BlogArticle[];
  dataSource: 'supabase_live' | 'curated_seed';
}> {
  const baseUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!baseUrl || !anonKey || baseUrl.includes('placeholder')) {
    return { articles: SEED_BLOG_ARTICLES, dataSource: 'curated_seed' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    const endpoint = `${baseUrl.replace(/\/$/, '')}/rest/v1/blog_posts?select=id,slug,title,category,excerpt,content_md,read_time_min,author_name,tags,featured,published_at&order=published_at.desc`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return { articles: SEED_BLOG_ARTICLES, dataSource: 'curated_seed' };
    }

    const rows = (await res.json()) as BlogArticle[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return { articles: SEED_BLOG_ARTICLES, dataSource: 'curated_seed' };
    }

    return { articles: rows, dataSource: 'supabase_live' };
  } catch {
    return { articles: SEED_BLOG_ARTICLES, dataSource: 'curated_seed' };
  } finally {
    clearTimeout(timer);
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const reqUrl = new URL(request.url);
    const routeParam = reqUrl.searchParams.get('route');
    let routePath = routeParam || reqUrl.pathname || '/ssr';
    if (!routePath.startsWith('/')) {
      routePath = `/${routePath}`;
    }
    if (routePath === '/api/ssr') {
      routePath = '/ssr';
    } else if (routePath.startsWith('/api/ssr/')) {
      routePath = `/ssr/${routePath.slice('/api/ssr/'.length)}`;
    }

    const { articles, dataSource } = await fetchLiveArticlesFromSupabase();
    const rendered = renderSsrPageHtml({
      routePath,
      articles,
      dataSource,
      renderedAtIso: new Date().toISOString(),
    });

    return new Response(request.method === 'HEAD' ? null : rendered.html, {
      status: rendered.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Render-Mode': 'SSR-React-Node',
        'X-FitLife-Data-Source': dataSource,
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  },
};

import { isSupabaseConfigured, supabase } from '../../api/supabaseClient';
import { idbGet, idbSet } from '../../offline/indexedDb';
import {
  BLOG_CATEGORY_META,
  SEED_BLOG_ARTICLES,
  type BlogArticle,
} from './blogArticlesData';

export { BLOG_CATEGORY_META, SEED_BLOG_ARTICLES, type BlogArticle };

const BLOG_CACHE_KEY = 'cache_blog_posts_v2';

export async function fetchBlogPosts(): Promise<BlogArticle[]> {
  if (!isSupabaseConfigured()) {
    return SEED_BLOG_ARTICLES;
  }
  try {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('published_at', { ascending: false });

    if (error || !data || data.length === 0) {
      const cached = await idbGet<BlogArticle[]>(BLOG_CACHE_KEY);
      return cached && cached.length > 0 ? cached : SEED_BLOG_ARTICLES;
    }

    const mapped: BlogArticle[] = data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      excerpt: row.excerpt,
      content_md: row.content_md,
      read_time_min: row.read_time_min,
      author_name: row.author_name,
      tags: row.tags || [],
      featured: row.featured,
      published_at: row.published_at,
    }));
    await idbSet(BLOG_CACHE_KEY, mapped);
    return mapped;
  } catch {
    const cached = await idbGet<BlogArticle[]>(BLOG_CACHE_KEY);
    return cached && cached.length > 0 ? cached : SEED_BLOG_ARTICLES;
  }
}

export async function fetchBlogPostBySlug(slug: string): Promise<BlogArticle | null> {
  const all = await fetchBlogPosts();
  return all.find((a) => a.slug === slug) ?? null;
}

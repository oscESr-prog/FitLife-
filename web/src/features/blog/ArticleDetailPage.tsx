import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Clock, Tag } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import {
  BLOG_CATEGORY_META,
  fetchBlogPostBySlug,
  fetchBlogPosts,
  SEED_BLOG_ARTICLES,
} from './blogSeed';
import { MarkdownRenderer } from './MarkdownRenderer';
import { FitLifePromoSection } from './FitLifePromoSection';
import { PublicFooter } from './BlogLandingPage';

export const ArticleDetailPage: React.FC = () => {
  const { slug = '' } = useParams();

  const { data: article, isLoading } = useQuery({
    queryKey: ['blog-post', slug],
    queryFn: () => fetchBlogPostBySlug(slug),
    initialData: () => SEED_BLOG_ARTICLES.find((a) => a.slug === slug) ?? undefined,
  });

  const { data: allArticles = SEED_BLOG_ARTICLES } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: fetchBlogPosts,
    initialData: SEED_BLOG_ARTICLES,
  });

  useEffect(() => {
    if (article) {
      document.title = `${article.title} | FitLife+`;
    } else {
      document.title = 'Artículo no encontrado | FitLife+';
    }
    window.scrollTo({ top: 0 });
  }, [article]);

  const related = allArticles.filter((a) => a.slug !== slug).slice(0, 3);
  const backRoute = article ? BLOG_CATEGORY_META[article.category].route : '/';
  const backLabel = article
    ? `Volver a ${BLOG_CATEGORY_META[article.category].label}`
    : 'Volver a Inicio';

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
      <a href="#articulo-contenido" className="skip-link">
        Saltar al artículo
      </a>

      <PublicNavbar />

      <main
        id="articulo-contenido"
        tabIndex={-1}
        className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10 outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={backRoute}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] no-underline"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
          {article && (
            <a
              href={`/ssr/articulo/${article.slug}`}
              className="text-xs font-semibold text-[var(--fl-text-muted)] hover:text-[var(--fl-text-primary)] no-underline px-3 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)]"
            >
              Ver vista SSR (Servidor)
            </a>
          )}
        </div>

        {isLoading && !article ? (
          <div className="fl-card p-8 animate-pulse space-y-4">
            <div className="h-6 w-32 bg-[var(--fl-surface-secondary)] rounded" />
            <div className="h-10 w-3/4 bg-[var(--fl-surface-secondary)] rounded" />
            <div className="h-4 w-full bg-[var(--fl-surface-secondary)] rounded" />
          </div>
        ) : !article ? (
          <div className="fl-card p-10 text-center space-y-4">
            <h1 className="text-2xl font-bold m-0">Artículo no encontrado</h1>
            <p className="text-sm text-[var(--fl-text-secondary)] m-0">
              La publicación que buscas pudo haberse movido o no existe.
            </p>
            <Link to="/" className="fl-btn-primary inline-flex px-5 py-2.5 text-sm no-underline">
              Ir a Inicio
            </Link>
          </div>
        ) : (
          <article className="space-y-8">
            <header className="space-y-4 border-b border-[var(--fl-border)] pb-6">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <Link
                  to={BLOG_CATEGORY_META[article.category].route}
                  className="px-3 py-1 rounded-full bg-[var(--fl-surface-secondary)] no-underline"
                  style={{ color: BLOG_CATEGORY_META[article.category].colorVar }}
                >
                  {BLOG_CATEGORY_META[article.category].label}
                </Link>
                <span className="inline-flex items-center gap-1 text-[var(--fl-text-muted)]">
                  <Clock size={13} aria-hidden="true" />
                  {article.read_time_min} min de lectura
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--fl-text-muted)]">
                  <Calendar size={13} aria-hidden="true" />
                  {new Intl.DateTimeFormat('es-MX', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(new Date(article.published_at))}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fl-text-primary)] m-0 leading-tight">
                {article.title}
              </h1>

              <p className="text-lg text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                {article.excerpt}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-semibold text-[var(--fl-text-primary)]">
                  {article.author_name}
                </span>
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-[var(--fl-surface)] border border-[var(--fl-border)] text-[var(--fl-text-secondary)]"
                    >
                      <Tag size={11} aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </header>

            <MarkdownRenderer content={article.content_md} />
          </article>
        )}

        <FitLifePromoSection />

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="space-y-4 pt-4">
            <h2 id="related-heading" className="text-xl font-extrabold m-0">
              Sigue leyendo
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to={`/blog/${item.slug}`}
                  className="fl-card p-4 no-underline text-inherit hover:border-[var(--fl-text-muted)] transition-colors flex flex-col justify-between gap-2"
                >
                  <span
                    className="text-xs font-bold"
                    style={{ color: BLOG_CATEGORY_META[item.category].colorVar }}
                  >
                    {BLOG_CATEGORY_META[item.category].label}
                  </span>
                  <span className="text-sm font-bold text-[var(--fl-text-primary)] leading-snug">
                    {item.title}
                  </span>
                  <span className="text-xs text-[var(--fl-text-muted)]">
                    {item.read_time_min} min de lectura
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
};

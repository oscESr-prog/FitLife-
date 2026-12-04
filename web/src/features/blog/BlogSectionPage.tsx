import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import type { BlogCategory } from '../../api/database.types';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { BLOG_CATEGORY_META, fetchBlogPosts, SEED_BLOG_ARTICLES } from './blogSeed';
import { ArticleCard, PublicFooter } from './BlogLandingPage';
import { FitLifePromoSection } from './FitLifePromoSection';

export const BlogSectionPage: React.FC<{ category: BlogCategory }> = ({ category }) => {
  const [queryText, setQueryText] = useState('');
  const meta = BLOG_CATEGORY_META[category];

  useEffect(() => {
    document.title = `${meta.label} | FitLife+`;
    window.scrollTo({ top: 0 });
    setQueryText('');
  }, [category, meta.label]);

  const { data: articles = SEED_BLOG_ARTICLES } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: fetchBlogPosts,
    initialData: SEED_BLOG_ARTICLES,
    staleTime: 1000 * 60 * 10,
  });

  const sectionArticles = useMemo(() => {
    const q = queryText
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return articles.filter((a) => {
      if (a.category !== category) return false;
      if (!q) return true;
      const hay = `${a.title} ${a.excerpt} ${a.tags.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [articles, category, queryText]);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
      <a href="#seccion-contenido" className="skip-link">
        Saltar al contenido de {meta.label}
      </a>

      <PublicNavbar />

      <main
        id="seccion-contenido"
        tabIndex={-1}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10 outline-none"
      >
        <div className="space-y-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] no-underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Volver a Inicio</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--fl-border)] pb-6">
            <div className="space-y-2 max-w-2xl">
              <span
                className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--fl-surface)] border border-[var(--fl-border)]"
                style={{ color: meta.colorVar }}
              >
                Sección · {meta.label}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight m-0">
                {meta.headline}
              </h1>
              <p className="text-sm sm:text-base text-[var(--fl-text-secondary)] m-0">
                {meta.description}
              </p>
            </div>

            <search className="w-full md:w-72">
              <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
                <label htmlFor="section-search" className="visually-hidden">
                  Buscar en {meta.label}
                </label>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="absolute start-3.5 text-[var(--fl-text-muted)] pointer-events-none"
                />
                <input
                  id="section-search"
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder={`Buscar en ${meta.label}...`}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="w-full ps-10 pe-4 py-2.5 min-h-11 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-sm"
                />
              </form>
            </search>
          </div>
        </div>

        {/* En la sección App FitLife+, destacamos primero el ecosistema completo */}
        {category === 'fitlife' && <FitLifePromoSection />}

        <section aria-labelledby="section-list-heading" className="space-y-5">
          <h2 id="section-list-heading" className="text-xl font-extrabold m-0">
            Artículos de {meta.label} ({sectionArticles.length})
          </h2>

          {sectionArticles.length === 0 ? (
            <div className="fl-card p-10 text-center space-y-3">
              <p className="font-bold m-0">
                No hay publicaciones en {meta.label} que coincidan con &ldquo;{queryText}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQueryText('')}
                className="fl-btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                Ver todos los artículos de {meta.label}
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sectionArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </section>

        {category !== 'fitlife' && <FitLifePromoSection />}
      </main>

      <PublicFooter />
    </div>
  );
};

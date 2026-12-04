import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Calendar, Clock, Search, Tag } from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import {
  BLOG_CATEGORY_META,
  fetchBlogPosts,
  SEED_BLOG_ARTICLES,
  type BlogArticle,
} from './blogSeed';
import { FitLifePromoSection } from './FitLifePromoSection';

export function formatDateEs(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const ArticleCard: React.FC<{ article: BlogArticle }> = ({ article }) => {
  const meta = BLOG_CATEGORY_META[article.category];
  return (
    <article className="fl-card p-6 flex flex-col justify-between gap-5 hover:border-[var(--fl-text-muted)] transition-colors">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <Link
            to={meta.route}
            className="font-bold px-2.5 py-1 rounded-full bg-[var(--fl-surface-secondary)] no-underline hover:opacity-85"
            style={{ color: meta.colorVar }}
          >
            {meta.label}
          </Link>
          <span className="inline-flex items-center gap-1 text-[var(--fl-text-muted)]">
            <Clock size={12} aria-hidden="true" />
            {article.read_time_min} min
          </span>
        </div>

        <h3 className="text-lg font-bold text-[var(--fl-text-primary)] m-0 leading-snug">
          <Link
            to={`/blog/${article.slug}`}
            className="block no-underline text-inherit hover:underline"
          >
            {article.title}
          </Link>
        </h3>

        <p className="text-sm text-[var(--fl-text-secondary)] m-0 line-clamp-3 leading-relaxed">
          {article.excerpt}
        </p>
      </div>

      <div className="pt-4 border-t border-[var(--fl-border)] flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--fl-text-muted)]">
          {formatDateEs(article.published_at)}
        </span>
        <Link
          to={`/blog/${article.slug}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--fl-text-primary)] no-underline hover:underline"
        >
          <span>Leer artículo</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};

export const PublicFooter: React.FC = () => (
  <footer className="border-t border-[var(--fl-border)] py-8 mt-12">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--fl-text-muted)]">
      <div className="flex items-center gap-2">
        <img
          src="/fitlife-logo.png"
          alt=""
          width={22}
          height={22}
          className="w-5.5 h-5.5 rounded bg-black p-0.5"
        />
        <span className="font-semibold text-[var(--fl-text-secondary)]">FitLife+</span>
        <span>· Nutrición Inteligente México</span>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Link to="/alimentacion" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          Alimentación
        </Link>
        <Link to="/recomendaciones" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          Recomendaciones
        </Link>
        <Link to="/fitlife" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          App FitLife+
        </Link>
        <a href="/ssr" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          Portal SSR
        </a>
        <a href="/ssr/nom051" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          Guía NOM-051 (SSR)
        </a>
        <Link to="/login" className="text-[var(--fl-text-secondary)] no-underline hover:underline">
          Acceso Usuarios
        </Link>
        <span className="font-semibold text-[var(--fl-text-primary)]">Pronto en Play Store</span>
      </div>
    </div>
  </footer>
);

export const BlogLandingPage: React.FC = () => {
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    document.title = 'FitLife+ — Blog de Alimentación, Recomendaciones y Progreso';
    window.scrollTo({ top: 0 });
  }, []);

  const { data: articles = SEED_BLOG_ARTICLES } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: fetchBlogPosts,
    initialData: SEED_BLOG_ARTICLES,
    staleTime: 1000 * 60 * 10,
  });

  const featuredArticle = useMemo(
    () => articles.find((a) => a.featured) ?? articles[0],
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const normalizedQ = queryText
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (!normalizedQ) return articles;
    return articles.filter((article) => {
      const haystack = `${article.title} ${article.excerpt} ${article.tags.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return haystack.includes(normalizedQ);
    });
  }, [articles, queryText]);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      <PublicNavbar />

      <main
        id="contenido-principal"
        tabIndex={-1}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12 outline-none"
      >
        {/* Hero Editorial + Tarjeta FitLife+ */}
        <section aria-labelledby="hero-heading" className="space-y-6">
          <div className="flex flex-col gap-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--fl-carbs)]">
              <BookOpen size={14} aria-hidden="true" />
              Portal Editorial FitLife+
            </span>
            <h1
              id="hero-heading"
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--fl-text-primary)] m-0 leading-tight"
            >
              Nutrición basada en datos, compras reales y progreso medible.
            </h1>
            <p className="text-base sm:text-lg text-[var(--fl-text-secondary)] m-0">
              Explora nuestras secciones de <strong>Alimentación</strong>,{' '}
              <strong>Recomendaciones</strong> y el ecosistema <strong>FitLife+</strong>, o inicia
              sesión con tu cuenta para acceder a tu panel inteligente.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {featuredArticle && (
              <article className="lg:col-span-8 fl-card p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] font-bold">
                      Artículo destacado
                    </span>
                    <Link
                      to={BLOG_CATEGORY_META[featuredArticle.category].route}
                      className="px-2.5 py-1 rounded-full bg-[var(--fl-surface-secondary)] text-[var(--fl-text-primary)] no-underline hover:opacity-85"
                    >
                      {BLOG_CATEGORY_META[featuredArticle.category].label}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-[var(--fl-text-muted)]">
                      <Clock size={13} aria-hidden="true" />
                      {featuredArticle.read_time_min} min de lectura
                    </span>
                  </div>

                  <Link
                    to={`/blog/${featuredArticle.slug}`}
                    className="block no-underline group space-y-3"
                  >
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fl-text-primary)] m-0 leading-snug group-hover:underline">
                      {featuredArticle.title}
                    </h2>
                    <p className="text-base text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                      {featuredArticle.excerpt}
                    </p>
                  </Link>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {featuredArticle.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] text-[var(--fl-text-secondary)]"
                      >
                        <Tag size={11} aria-hidden="true" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--fl-border)]">
                  <div className="text-xs text-[var(--fl-text-muted)] flex items-center gap-3">
                    <span className="font-semibold text-[var(--fl-text-secondary)]">
                      {featuredArticle.author_name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} aria-hidden="true" />
                      {formatDateEs(featuredArticle.published_at)}
                    </span>
                  </div>

                  <Link
                    to={`/blog/${featuredArticle.slug}`}
                    className="fl-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-sm no-underline"
                  >
                    <span>Leer artículo completo</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )}

            <div className="lg:col-span-4 flex">
              <FitLifePromoSection compact />
            </div>
          </div>
        </section>

        {/* Acceso directo a las 3 secciones editoriales */}
        <section aria-labelledby="sections-heading" className="space-y-4">
          <h2 id="sections-heading" className="text-xl font-extrabold m-0">
            Explorar por sección
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {(['alimentacion', 'recomendaciones', 'fitlife'] as const).map((cat) => {
              const meta = BLOG_CATEGORY_META[cat];
              const count = articles.filter((a) => a.category === cat).length;
              return (
                <Link
                  key={cat}
                  to={meta.route}
                  className="fl-card p-5 no-underline text-inherit hover:border-[var(--fl-text-muted)] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <span
                      className="text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: meta.colorVar }}
                    >
                      {meta.label} · {count} publicación{count === 1 ? '' : 'es'}
                    </span>
                    <h3 className="text-base font-bold text-[var(--fl-text-primary)] m-0">
                      {meta.headline}
                    </h3>
                    <p className="text-xs text-[var(--fl-text-secondary)] m-0 leading-relaxed">
                      {meta.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--fl-text-primary)]">
                    Abrir sección <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Últimas publicaciones + Buscador */}
        <section aria-labelledby="feed-heading" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2
                id="feed-heading"
                className="text-2xl font-extrabold tracking-tight text-[var(--fl-text-primary)] m-0"
              >
                Todas las publicaciones
              </h2>
              <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
                Busca cualquier tema de alimentación, compras en México o herramientas de FitLife+.
              </p>
            </div>

            <search className="w-full md:w-80">
              <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
                <label htmlFor="blog-search-input" className="visually-hidden">
                  Buscar artículos del blog
                </label>
                <Search
                  size={17}
                  aria-hidden="true"
                  className="absolute start-3.5 text-[var(--fl-text-muted)] pointer-events-none"
                />
                <input
                  id="blog-search-input"
                  name="q"
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Buscar: NOM-051, proteína, cacahuates..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="w-full ps-10 pe-4 py-2.5 min-h-12 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-[var(--fl-text-primary)] placeholder:text-[var(--fl-text-muted)]"
                />
              </form>
            </search>
          </div>

          {filteredArticles.length === 0 ? (
            <div className="fl-card p-10 text-center space-y-3">
              <p className="text-base font-bold text-[var(--fl-text-primary)] m-0">
                No encontramos artículos con &ldquo;{queryText}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQueryText('')}
                className="fl-btn-secondary px-4 py-2 text-sm cursor-pointer"
              >
                Limpiar búsqueda
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}
        </section>

        <FitLifePromoSection />
      </main>

      <PublicFooter />
    </div>
  );
};

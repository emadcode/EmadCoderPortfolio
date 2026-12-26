import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BezelPanel } from '../components/BezelPanel.js';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

type FilterId = 'all' | 'live' | 'systems';

export function ProjectsPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const t = translations[language].common;
  const [filter, setFilter] = useState<FilterId>('all');

  const { data } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });
  const allProjects = data?.projects ?? [];

  const projects = allProjects.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'live') return Boolean(p.live_url);
    return !p.live_url || p.visibility === 'private_showcase';
  });

  const filters: Array<{ id: FilterId; en: string; ar: string }> = [
    { id: 'all', en: 'All', ar: 'الكل' },
    { id: 'live', en: 'Live Web', ar: 'منشورة' },
    { id: 'systems', en: 'Systems & Architecture', ar: 'أنظمة ومعمارية' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:py-16">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--hairline)] pb-10">
        <div className="max-w-2xl space-y-3">
          <SplitHeading
            as="h1"
            trigger="mount"
            className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-5xl lg:text-6xl"
          >
            {isAr ? 'المشاريع ودراسات الحالة' : 'Engineered Systems & Case Studies'}
          </SplitHeading>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'لقطات حقيقية من المشاريع المنشورة مع مخطط معماري معتمد للأنظمة الخاصة.'
              : 'Real screenshots captured directly from live deployments, alongside safe architectural overviews for private systems.'}
          </p>
        </div>

        <div role="group" aria-label={isAr ? 'تصفية المشاريع' : 'Filter projects'} className="flex items-center gap-5">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`min-h-11 border-b-2 font-mono-tech text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? f.ar : f.en}
              </button>
            );
          })}
        </div>
      </header>

      <div className="space-y-20">
        {projects.map((p, idx) => {
          const techs = Array.isArray(p.technologies) ? p.technologies : [];
          const reverse = idx % 2 === 1;
          return (
            <article
              key={String(p.slug)}
              className="grid items-center gap-10 border-b border-[var(--hairline)] pb-16 last:border-b-0 lg:grid-cols-12"
            >
              <div className={`lg:col-span-7 ${reverse ? 'lg:order-2' : ''}`}>
                {p.slug === 'smart-cash-gateway' ? (
                  <SmartCashArchitectureVisual />
                ) : p.slug === 'larose-js' ? (
                  <LaRoseLibraryVisual />
                ) : !p.previewImage ? (
                  <SmartCashArchitectureVisual />
                ) : (
                  <BezelPanel coreClassName="overflow-hidden p-0">
                    <Link
                      to={`/projects/${String(p.slug)}`}
                      className="group block overflow-hidden bg-[#0A0E17]"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 bg-[#111520] px-4 py-2 font-mono-tech text-[10px] text-[#8B93A1]">
                        <span className="truncate">{String(p.live_url || p.repo_url)}</span>
                        <span className="shrink-0 text-[#10B981]">LIVE</span>
                      </div>
                      <img
                        src={`${baseUrl}${String(p.previewImage).replace(/^\//, '')}`}
                        alt={String(p.title_en)}
                        loading="lazy"
                        className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </Link>
                  </BezelPanel>
                )}
              </div>

              <div className={`space-y-5 lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
                <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs">
                  <span className="num text-base font-bold text-[var(--accent-text)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="uppercase text-[var(--text-muted)]">
                    {String(p.project_status || 'active')}
                  </span>
                  {p.visibility === 'private_showcase' && (
                    <span className="inline-flex items-center gap-1 text-[var(--accent-secondary)]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.privateShowcase}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
                  {isAr ? String(p.title_ar) : String(p.title_en)}
                </h2>
                <p className="max-w-prose text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(p.summary_ar) : String(p.summary_en)}
                </p>

                <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                  {techs.join(' · ')}
                </p>

                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <Link
                    to={`/projects/${String(p.slug)}`}
                    className="group inline-flex min-h-11 items-center gap-2 border-b-2 border-[var(--accent)] text-sm font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent-text)]"
                  >
                    <span>{t.viewDetails}</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                  </Link>
                  {p.live_url ? (
                    <a
                      href={String(p.live_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent-text)]"
                    >
                      <span>{t.liveDemo}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                  {p.repo_url ? (
                    <a
                      href={String(p.repo_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent-text)]"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

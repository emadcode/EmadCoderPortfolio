import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

export function ProjectsPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const t = translations[language].common;
  const { data } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });
  const projects = data?.projects ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
          SOFTWARE LIBRARY // REAL CASE STUDIES
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {isAr ? 'المشاريع ودراسات الحالة' : 'Engineered Systems & Case Studies'}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isAr
            ? 'لقطات حقيقية من المشاريع المنشورة مع مخطط معماري معتمد للأنظمة الخاصة.'
            : 'Real screenshots captured directly from live deployments, alongside safe architectural overviews for private systems.'}
        </p>
      </header>

      <div className="space-y-20">
        {projects.map((p, idx) => {
          const techs = Array.isArray(p.technologies) ? p.technologies : [];
          const reverse = idx % 2 === 1;
          return (
            <article
              key={String(p.slug)}
              className="grid items-center gap-10 border-t border-[var(--border-subtle)] pt-12 lg:grid-cols-12"
            >
              <div className={`lg:col-span-7 ${reverse ? 'lg:order-2' : ''}`}>
                {p.slug === 'smart-cash-gateway' ? (
                  <SmartCashArchitectureVisual />
                ) : p.slug === 'larose-js' ? (
                  <LaRoseLibraryVisual />
                ) : !p.previewImage ? (
                  <SmartCashArchitectureVisual />
                ) : (
                  <Link
                    to={`/projects/${String(p.slug)}`}
                    className="group block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#0A0E17] shadow-2xl transition hover:border-[#377DFF]/60"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[#111520] px-4 py-2 font-mono-tech text-[10px] text-[#8B93A1]">
                      <span>{String(p.live_url || p.repo_url)}</span>
                      <span className="text-[#10B981]">LIVE CAPTURE</span>
                    </div>
                    <img
                      src={`${baseUrl}${String(p.previewImage).replace(/^\//, '')}`}
                      alt={String(p.title_en)}
                      className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </Link>
                )}
              </div>

              <div className={`space-y-4 lg:col-span-5 ${reverse ? 'lg:order-1' : ''}`}>
                <div className="flex items-center gap-3 font-mono-tech text-xs">
                  <span className="text-lg font-bold text-[#377DFF]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="uppercase text-[var(--text-muted)]">
                    {String(p.project_status || 'active')}
                  </span>
                  {p.visibility === 'private_showcase' && (
                    <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {t.privateShowcase}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-3xl font-bold">
                  {isAr ? String(p.title_ar) : String(p.title_en)}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(p.summary_ar) : String(p.summary_en)}
                </p>

                <div className="flex flex-wrap gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                  {techs.map((tech: string) => (
                    <span key={tech} className="rounded border border-[var(--border-subtle)] px-2 py-0.5">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={`/projects/${String(p.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#377DFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF]"
                  >
                    <span>{t.viewDetails}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  {p.live_url ? (
                    <a
                      href={String(p.live_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium hover:border-[#377DFF]"
                    >
                      {t.liveDemo} ↗
                    </a>
                  ) : null}
                  {p.repo_url ? (
                    <a
                      href={String(p.repo_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium hover:border-[#377DFF]"
                    >
                      GitHub ↗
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

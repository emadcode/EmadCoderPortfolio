import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

export function ProjectsPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const t = translations[language].common;
  const { data } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });
  const projects = data?.projects ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
          SOFTWARE LIBRARY // CASE STUDIES
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {isAr ? 'المشاريع ودراسات الحالة' : 'Engineered Systems & Case Studies'}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isAr
            ? 'مشاريع حقيقية من مستودعات GitHub العامة مع نظرة عامة معتمدة للأنظمة الخاصة.'
            : 'Real public platforms, Telegram bots, UI libraries, and approved overviews of private architecture.'}
        </p>
      </header>

      <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
        {projects.map((p, idx) => {
          const techs = Array.isArray(p.technologies) ? p.technologies : [];
          return (
            <article
              key={String(p.slug)}
              className="grid items-start gap-6 py-8 transition hover:bg-[var(--bg-surface)]/60 md:grid-cols-12 md:px-4"
            >
              <div className="flex items-center gap-3 md:col-span-2">
                <span className="font-mono-tech text-2xl font-bold text-[#377DFF]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-mono-tech text-[11px] uppercase text-[var(--text-muted)]">
                  {String(p.project_status || 'active')}
                </span>
              </div>

              <div className="space-y-2 md:col-span-4">
                <h2 className="font-display text-2xl font-bold">
                  {isAr ? String(p.title_ar) : String(p.title_en)}
                </h2>
                {p.visibility === 'private_showcase' && (
                  <span className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[#F59E0B]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t.privateShowcase}
                  </span>
                )}
              </div>

              <div className="space-y-3 md:col-span-4">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(p.summary_ar) : String(p.summary_en)}
                </p>
                <div className="flex flex-wrap gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                  {techs.map((tech: string) => (
                    <span key={tech}>#{tech}</span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 md:col-span-2 md:justify-end">
                <Link
                  to={`/projects/${String(p.slug)}`}
                  className="inline-flex items-center gap-1 font-mono-tech text-xs font-semibold text-[#377DFF] hover:underline"
                >
                  <span>{t.viewDetails}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                {p.repo_url ? (
                  <a
                    href={String(p.repo_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-tech text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    GitHub ↗
                  </a>
                ) : null}
                {p.live_url ? (
                  <a
                    href={String(p.live_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-tech text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Live ↗
                  </a>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ShieldCheck } from 'lucide-react';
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
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6">
      <div>
        <p className="font-mono-tech text-xs uppercase text-[#377DFF]">SOFTWARE LIBRARY</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
          {isAr ? 'المشاريع ودراسات الحالة' : 'Projects & Case Studies'}
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const techs = Array.isArray(p.technologies) ? p.technologies : [];
          return (
            <article key={String(p.slug)} className="surface-panel flex flex-col justify-between rounded-xl p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs uppercase text-[#377DFF]">
                    {String(p.project_status || 'active')}
                  </span>
                  {p.visibility === 'private_showcase' && (
                    <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px]">
                      <ShieldCheck className="h-3 w-3 text-[#377DFF]" />
                      {t.privateShowcase}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 font-display text-xl font-bold">
                  {isAr ? String(p.title_ar) : String(p.title_en)}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {isAr ? String(p.summary_ar) : String(p.summary_en)}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {techs.map((tech: string) => (
                    <span
                      key={tech}
                      className="rounded border border-[var(--border-subtle)] px-2 py-0.5 font-mono-tech text-[11px]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Link
                  to={`/projects/${String(p.slug)}`}
                  className="text-sm font-semibold text-[#377DFF] hover:underline"
                >
                  {t.viewDetails} →
                </Link>
                <div className="flex items-center gap-3 text-xs">
                  {p.repo_url ? (
                    <a
                      href={String(p.repo_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      GitHub <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                  {p.live_url ? (
                    <a
                      href={String(p.live_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {t.liveDemo} <ExternalLink className="h-3 w-3" />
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

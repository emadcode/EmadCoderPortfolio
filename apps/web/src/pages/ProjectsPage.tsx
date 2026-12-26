import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SplitHeading } from '../components/SplitHeading.js';
import { fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

type FilterId = 'all' | 'live' | 'systems';

export function ProjectsPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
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
    { id: 'systems', en: 'Repositories', ar: 'مستودعات' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:py-16">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--hairline)] pb-8">
        <div className="space-y-2">
          <SplitHeading
            as="h1"
            trigger="mount"
            className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-5xl"
          >
            {isAr ? 'المشاريع' : 'Projects'}
          </SplitHeading>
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

      <ul className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        {projects.map((p) => {
          const slug = String(p.slug);
          const isPrivate = p.visibility === 'private_showcase';
          return (
            <li
              key={slug}
              className="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {isAr ? String(p.title_ar) : String(p.title_en)}
              </h2>
              <div className="flex flex-wrap items-center gap-5 font-mono-tech text-xs">
                <Link
                  to={`/projects/${slug}`}
                  className="inline-flex min-h-10 items-center gap-1 font-semibold text-[var(--text-primary)] underline-offset-4 hover:text-[var(--accent-text)] hover:underline"
                >
                  <span>{t.viewDetails}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {!isPrivate && p.live_url ? (
                  <a
                    href={String(p.live_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1 font-medium text-[var(--accent-text)] hover:underline"
                  >
                    <span>{t.liveDemo}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
                {!isPrivate && p.repo_url ? (
                  <a
                    href={String(p.repo_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 items-center gap-1 font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

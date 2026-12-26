import { ArrowUpRight } from 'lucide-react';
import { SplitHeading } from '../components/SplitHeading.js';
import { PUBLIC_PROJECTS, getVisibleProjects } from '../data/projects.js';
import { useAppStore } from '../store/useAppStore.js';

export function ProjectsPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const projects = getVisibleProjects(PUBLIC_PROJECTS);

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:py-16">
      <header className="pb-2">
        <SplitHeading
          as="h1"
          trigger="mount"
          className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-5xl"
        >
          {isAr ? 'المشاريع' : 'Projects'}
        </SplitHeading>
      </header>

      <ul className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        {projects.map((p) => {
          const displayName = isAr ? p.nameAr || p.name : p.name;
          return (
            <li
              key={p.id}
              className="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {displayName}
              </h2>
              {p.demoUrl ? (
                <a
                  href={p.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 font-mono-tech text-xs font-semibold text-[var(--accent-text)] underline-offset-4 hover:underline"
                >
                  <span>{isAr ? 'رابط مباشر' : 'Live demo'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                  {isAr ? 'لا يوجد رابط عام' : 'No public link'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

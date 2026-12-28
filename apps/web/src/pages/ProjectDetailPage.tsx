import { VERIFIED_PROJECTS } from '@emadcoder/shared/core';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { BezelPanel } from '../components/BezelPanel.js';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { apiFetch, fetchProjectsWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

export function ProjectDetailPage() {
  const { slug } = useParams();
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;

  const { data } = useQuery({
    queryKey: ['project', slug],
    queryFn: async () => {
      try {
        return await apiFetch<{ ok: boolean; project: Record<string, unknown> }>(`/api/v1/projects/${slug}`);
      } catch {
        const list = await fetchProjectsWithFallback();
        const found = list.projects.find((p) => p.slug === slug);
        return { ok: Boolean(found), project: found };
      }
    },
  });

  const p = data?.project;
  if (!p) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="font-display text-xl font-semibold">
          {isAr ? 'المشروع غير موجود.' : 'Project not found.'}
        </p>
        <Link to="/projects" className="mt-4 inline-block text-sm text-[var(--accent-text)] hover:underline">
          {isAr ? '← العودة للمشاريع' : '← Back to Projects'}
        </Link>
      </div>
    );
  }

  const seedMatch = VERIFIED_PROJECTS.find((x) => x.slug === p.slug);
  const previewImage = String(p.previewImage || seedMatch?.previewImage || '');
  const techs = Array.isArray(p.technologies) ? p.technologies : [];

  const narrativeSections = [
    {
      index: '01',
      titleEn: 'Problem Statement',
      titleAr: 'المشكلة',
      body: isAr ? String(p.problem_ar) : String(p.problem_en),
    },
    {
      index: '02',
      titleEn: 'Proposed Solution',
      titleAr: 'الحل المقترح',
      body: isAr ? String(p.solution_ar) : String(p.solution_en),
    },
    {
      index: '03',
      titleEn: 'Technical Challenges',
      titleAr: 'التحديات التقنية',
      body: isAr ? String(p.challenges_ar) : String(p.challenges_en),
    },
    {
      index: '04',
      titleEn: 'Verified Outcomes',
      titleAr: 'النتائج الموثقة',
      body: isAr ? String(p.results_ar) : String(p.results_en),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 lg:py-16">
      <Link
        to="/projects"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        <span>{isAr ? 'العودة للمشاريع' : 'Back to Projects'}</span>
      </Link>

      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs">
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-medium uppercase text-[var(--accent-text)]">
            {String(p.project_status || 'active')}
          </span>
          {p.visibility === 'private_showcase' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-secondary)]/35 bg-[var(--accent-secondary-soft)] px-3 py-1 text-[var(--accent-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? 'مشروع خاص — عرض آمن بدون بيانات حساسة' : 'Private Project — Approved Public Overview Only'}
            </span>
          )}
        </div>

        <SplitHeading
          as="h1"
          trigger="mount"
          className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] sm:text-5xl lg:text-6xl"
        >
          {isAr ? String(p.title_ar) : String(p.title_en)}
        </SplitHeading>

        <p className="max-w-3xl text-base leading-relaxed text-[var(--text-secondary)]">
          {isAr ? String(p.summary_ar) : String(p.summary_en)}
        </p>

        <div className="flex flex-wrap gap-2 font-mono-tech text-xs text-[var(--text-muted)]">
          {techs.map((t: string) => (
            <span key={t} className="rounded-full border border-[var(--hairline-strong)] px-3 py-1">
              {t}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {p.live_url ? (
            <a
              href={String(p.live_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <span>{isAr ? 'معاينة مباشرة' : 'Live Demo'}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
          {p.repo_url ? (
            <a
              href={String(p.repo_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-6 py-2.5 text-sm font-medium transition hover:border-[var(--accent)]"
            >
              <span>{isAr ? 'مستودع GitHub' : 'GitHub Repository'}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </header>

      {/* Visual Showcase */}
      {p.slug === 'smart-cash-gateway' ? (
        <SmartCashArchitectureVisual />
      ) : p.slug === 'larose-js' ? (
        <LaRoseLibraryVisual />
      ) : !previewImage ? (
        <SmartCashArchitectureVisual />
      ) : (
        <BezelPanel coreClassName="overflow-hidden p-0">
          <div className="bg-[#0A0E17]">
            <img
              src={`${baseUrl}${previewImage.replace(/^\//, '')}`}
              alt={String(p.title_en)}
              className="w-full object-cover object-top"
            />
          </div>
        </BezelPanel>
      )}

      {/* Editorial Numbered Case Study Dossier (No 2x2 Boxed Card Grid) */}
      <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        {narrativeSections.map((sec) => (
          <section
            key={sec.index}
            className="grid gap-4 py-10 md:grid-cols-12 md:gap-8"
          >
            <div className="flex items-baseline gap-3 md:col-span-4 md:sticky md:top-24 md:self-start">
              <span className="num font-mono-tech text-xs font-semibold text-[var(--accent-text)]">
                {sec.index}
              </span>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {isAr ? sec.titleAr : sec.titleEn}
              </h2>
            </div>
            <p className="max-w-prose text-base leading-relaxed text-[var(--text-secondary)] md:col-span-8">
              {sec.body}
            </p>
          </section>
        ))}
      </div>

      {p.architecture_mermaid ? (
        <BezelPanel coreClassName="space-y-4 p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {isAr ? 'معمارية النظام' : 'System Architecture'}
          </h2>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[#07090D] p-5 font-mono-tech text-xs leading-relaxed text-[#C8CDD4]"
          >
            {String(p.architecture_mermaid)}
          </pre>
        </BezelPanel>
      ) : null}
    </div>
  );
}

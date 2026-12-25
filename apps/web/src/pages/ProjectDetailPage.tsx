import { VERIFIED_PROJECTS } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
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
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg font-semibold">Project not found.</p>
        <Link to="/projects" className="mt-4 inline-block text-sm text-[#377DFF] hover:underline">
          ← Back to Projects
        </Link>
      </div>
    );
  }

  const seedMatch = VERIFIED_PROJECTS.find((x) => x.slug === p.slug);
  const previewImage = String(p.previewImage || seedMatch?.previewImage || '');
  const techs = Array.isArray(p.technologies) ? p.technologies : [];

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-[#377DFF] hover:underline">
        <ArrowLeft className="h-4 w-4" />
        <span>{isAr ? 'العودة للمشاريع' : 'Back to Projects'}</span>
      </Link>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-[#377DFF]/15 px-2.5 py-0.5 font-mono-tech text-xs uppercase text-[#377DFF]">
            {String(p.project_status || 'active')}
          </span>
          {p.visibility === 'private_showcase' && (
            <span className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-0.5 text-xs text-[#F59E0B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isAr ? 'مشروع خاص — عرض آمن بدون كشف بيانات حساسة' : 'Private Project — Approved Public Overview Only'}
            </span>
          )}
        </div>
        <h1 className="font-display text-3xl font-bold sm:text-5xl">
          {isAr ? String(p.title_ar) : String(p.title_en)}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isAr ? String(p.summary_ar) : String(p.summary_en)}
        </p>
        <div className="flex flex-wrap gap-2">
          {techs.map((t: string) => (
            <span key={t} className="rounded border border-[var(--border-subtle)] px-2.5 py-1 font-mono-tech text-xs">
              {t}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          {p.repo_url ? (
            <a
              href={String(p.repo_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium hover:border-[#377DFF]"
            >
              GitHub Repository <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
          {p.live_url ? (
            <a
              href={String(p.live_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#377DFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5390FF]"
            >
              Live Demo <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
        </div>
      </header>

      {/* Large Visual Preview */}
      {p.slug === 'smart-cash-gateway' ? (
        <SmartCashArchitectureVisual />
      ) : p.slug === 'larose-js' ? (
        <LaRoseLibraryVisual />
      ) : !previewImage ? (
        <SmartCashArchitectureVisual />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#0A0E17] shadow-2xl">
          <img
            src={`${baseUrl}${previewImage.replace(/^\//, '')}`}
            alt={String(p.title_en)}
            className="w-full object-cover object-top"
          />
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="surface-panel rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#377DFF]">
            {isAr ? 'المشكلة' : 'Problem Statement'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr ? String(p.problem_ar) : String(p.problem_en)}
          </p>
        </div>
        <div className="surface-panel rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#377DFF]">
            {isAr ? 'الحل المقترح' : 'Proposed Solution'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr ? String(p.solution_ar) : String(p.solution_en)}
          </p>
        </div>
        <div className="surface-panel rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#377DFF]">
            {isAr ? 'التحديات' : 'Challenges'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr ? String(p.challenges_ar) : String(p.challenges_en)}
          </p>
        </div>
        <div className="surface-panel rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#377DFF]">
            {isAr ? 'النتائج' : 'Verified Results'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr ? String(p.results_ar) : String(p.results_en)}
          </p>
        </div>
      </div>

      {p.architecture_mermaid ? (
        <div className="surface-panel rounded-xl p-6">
          <h2 className="font-display text-lg font-bold">
            {isAr ? 'معمارية النظام' : 'System Architecture'}
          </h2>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-[#08090C] p-4 font-mono-tech text-xs text-[#C8CDD4]">
            {String(p.architecture_mermaid)}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

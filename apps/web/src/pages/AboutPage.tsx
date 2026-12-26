import { SKILL_CATEGORY_META, VERIFIED_TIMELINE, computeVerifiedAge } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Download, GitBranch, GraduationCap, MessageSquare, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BezelPanel } from '../components/BezelPanel.js';
import { InteractiveJourneyTimeline, type JourneyStage } from '../components/InteractiveJourneyTimeline.js';
import { SiliconIdentityGraphic } from '../components/SiliconIdentityGraphic.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { SocialBrandIcon, TechLogo } from '../components/TechLogo.js';
import {
  apiFetch,
  fetchEducationWithFallback,
  fetchProfileWithFallback,
  fetchSkillsWithFallback,
  fetchTimelineWithFallback,
  hasLiveBackend,
} from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

function parseStageHighlights(raw: unknown): { en: string[]; ar: string[] } {
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as { en?: unknown; ar?: unknown };
      return {
        en: Array.isArray(parsed.en) ? parsed.en.map(String) : [],
        ar: Array.isArray(parsed.ar) ? parsed.ar.map(String) : [],
      };
    } catch {
      return { en: [], ar: [] };
    }
  }
  return { en: [], ar: [] };
}

function parseRelatedTech(raw: unknown): string[] {
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function AboutPage() {
  const { language, reducedMotion, pendingAboutFocus, setPendingAboutFocus, requestOpenEco } = useAppStore();
  const isAr = language === 'ar';

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: skillsData } = useQuery({ queryKey: ['skills'], queryFn: fetchSkillsWithFallback });
  const { data: timelineData } = useQuery({ queryKey: ['timeline'], queryFn: fetchTimelineWithFallback });
  const { data: eduData } = useQuery({ queryKey: ['education'], queryFn: fetchEducationWithFallback });
  const { data: ghData } = useQuery({
    queryKey: ['github'],
    queryFn: () =>
      hasLiveBackend()
        ? apiFetch<{ ok: boolean; github: any }>('/api/v1/github').catch(() => ({
          ok: false,
          github: {
            username: 'emadcode',
            source: 'fallback',
            languages: [],
            repositories: [],
            recentEvents: [],
          },
        }))
        : Promise.resolve({
          ok: false,
          github: {
            username: 'emadcode',
            source: 'fallback',
            languages: [],
            repositories: [],
            recentEvents: [],
          },
        }),
  });

  const profile = profileData?.profile;
  const skills = skillsData?.skills ?? [];
  const education = eduData?.education ?? [];
  const socialLinks = profileData?.socialLinks ?? [];
  const github = ghData?.github;

  const stages: JourneyStage[] = useMemo(() => {
    const rawEvents = timelineData?.events ?? [];
    if (rawEvents.length === 0) {
      return VERIFIED_TIMELINE.map((e) => ({
        slug: e.slug,
        stageLabel: e.stageLabel,
        domainAr: e.domainAr,
        titleEn: e.titleEn,
        titleAr: e.titleAr,
        descriptionEn: e.descriptionEn,
        descriptionAr: e.descriptionAr,
        highlightsEn: [...e.highlightsEn],
        highlightsAr: [...e.highlightsAr],
        relatedTech: [...e.relatedTech],
        objectType: e.objectType,
      }));
    }
    return rawEvents.map((ev) => {
      const fallback = VERIFIED_TIMELINE.find((t) => t.slug === String(ev.slug));
      const hl = parseStageHighlights(ev.highlights_json);
      const rt = parseRelatedTech(ev.related_tech_json);
      return {
        slug: String(ev.slug),
        stageLabel: String(ev.stage_label || fallback?.stageLabel || ''),
        domainAr: fallback?.domainAr,
        titleEn: String(ev.title_en || fallback?.titleEn || ''),
        titleAr: String(ev.title_ar || fallback?.titleAr || ''),
        descriptionEn: String(ev.description_en || fallback?.descriptionEn || ''),
        descriptionAr: String(ev.description_ar || fallback?.descriptionAr || ''),
        highlightsEn: hl.en.length > 0 ? hl.en : fallback ? [...fallback.highlightsEn] : [],
        highlightsAr: hl.ar.length > 0 ? hl.ar : fallback ? [...fallback.highlightsAr] : [],
        relatedTech: rt.length > 0 ? rt : fallback ? [...fallback.relatedTech] : [],
        objectType: String(ev.object_type || 'cpu'),
      };
    });
  }, [timelineData?.events]);

  const [activeStageSlug, setActiveStageSlug] = useState<string | null>(
    stages[0]?.slug ?? 'computer-hardware',
  );
  const [skillFilter, setSkillFilter] = useState<string>('all');

  useEffect(() => {
    if (!activeStageSlug && stages.length > 0) {
      setActiveStageSlug(stages[0].slug);
    }
  }, [activeStageSlug, stages]);

  // Synchronize E.C.O focus_about_section navigation & stage expansion
  useEffect(() => {
    if (!pendingAboutFocus) return;
    const { section, stageSlug } = pendingAboutFocus;
    if (stageSlug && stages.some((s) => s.slug === stageSlug)) {
      setActiveStageSlug(stageSlug);
    }
    const targetId =
      section === 'journey' && stageSlug
        ? `stage-${stageSlug}`
        : `about-${section}`;
    window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        const prefersReduced =
          reducedMotion ||
          (typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      }
    }, 90);
    setPendingAboutFocus(null);
  }, [pendingAboutFocus, stages, reducedMotion, setPendingAboutFocus]);

  const activeStageIndex = Math.max(
    0,
    stages.findIndex((s) => s.slug === activeStageSlug),
  );

  const computedAge = computeVerifiedAge(
    Number(profile?.age ?? 24),
    typeof profile?.birth_date === 'string' ? profile.birth_date : undefined,
  );
  const cvUrl = typeof profile?.cv_url === 'string' && profile.cv_url.trim() ? profile.cv_url.trim() : '';

  const visibleCategories = useMemo(() => {
    const groups = SKILL_CATEGORY_META.map((cat) => ({
      ...cat,
      items: skills.filter((s) => String(s.category_slug || '') === cat.slug),
    })).filter((g) => g.items.length > 0);
    return skillFilter === 'all' ? groups : groups.filter((g) => g.slug === skillFilter);
  }, [skills, skillFilter]);

  const activeCategoryTabs = useMemo(
    () =>
      SKILL_CATEGORY_META.filter((cat) =>
        skills.some((s) => String(s.category_slug || '') === cat.slug),
      ),
    [skills],
  );

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-4 py-10 sm:px-6 lg:space-y-28 lg:py-16">
      {/* 1. First-Person Editorial Story (Single Personal Photo Rule: portrait stays in Hero only) */}
      <section id="about-story" className="scroll-mt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-8 lg:col-span-7">
            <div className="space-y-5">
              <SplitHeading
                as="h1"
                trigger="mount"
                className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl lg:text-6xl"
              >
                {isAr
                  ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                  : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
              </SplitHeading>

              <p className="max-w-prose text-base leading-[1.85] text-[var(--text-secondary)] sm:text-lg">
                {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
              </p>
            </div>

            {/* Quiet Editorial Experience Typography (zero dashboard stat cards) */}
            <dl className="flex flex-wrap items-baseline gap-x-10 gap-y-4 border-y border-[var(--hairline)] py-5">
              <div className="space-y-0.5">
                <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'الهاردوير' : 'Hardware'}</dt>
                <dd className="num font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                  {Number(profile?.hardware_years ?? 10)}{' '}
                  <span className="text-sm font-normal text-[var(--text-muted)]">
                    {isAr ? 'سنوات' : 'years'}
                  </span>
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'البرمجة' : 'Software'}</dt>
                <dd className="num font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                  {Number(profile?.programming_years ?? 3)}{' '}
                  <span className="text-sm font-normal text-[var(--text-muted)]">
                    {isAr ? 'سنوات' : 'years'}
                  </span>
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-xs text-[var(--text-muted)]">
                  {isAr ? 'العمر' : 'Age'}
                  {computedAge.isDynamic && (
                    <span className="ms-1 text-[10px] text-[var(--text-muted)]">·</span>
                  )}
                </dt>
                <dd className="num font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                  {computedAge.age}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'الموقع' : 'Based in'}</dt>
                <dd className="font-display text-lg font-medium text-[var(--text-primary)]">
                  {isAr ? String(profile?.location_ar || 'القاهرة، مصر') : String(profile?.location_en || 'Cairo, Egypt')}
                </dd>
              </div>
            </dl>

            {/* Quick Story & E.C.O Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  requestOpenEco(
                    isAr ? 'عرفني على خلفية عماد وخبرته' : 'Tell me about Emad’s background and experience',
                  )
                }
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{isAr ? 'اسأل E.C.O عن قصتي' : 'Ask E.C.O about my background'}</span>
              </button>

              <a
                href="#about-journey"
                className="inline-flex min-h-10 items-center px-2 text-xs font-medium text-[var(--text-secondary)] underline-offset-4 transition hover:text-[var(--accent-text)] hover:underline"
              >
                {isAr ? 'استكشف الرحلة التقنية ↓' : 'Explore the journey ↓'}
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SiliconIdentityGraphic isAr={isAr} activeStageIndex={activeStageIndex} />
          </div>
        </div>
      </section>

      {/* 2. Interactive 7-Stage Career Journey */}
      <section id="about-journey" className="scroll-mt-24 space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="max-w-2xl space-y-3">
          <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {isAr ? 'من الهاردوير إلى البرمجة والذكاء الاصطناعي' : 'From Hardware to Software'}
          </SplitHeading>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {isAr
              ? 'مسار تطوّر حقيقي من فتح الأجهزة وصيانتها إلى تطوير الويب وبوتات تيليجرام والتطوير المدعوم بالذكاء الاصطناعي. اضغط على أي مرحلة لاستكشاف تفاصيلها.'
              : 'Seven real stages tracing how curiosity about physical machines grew into systems diagnostics, web engineering, automation, and AI-assisted development.'}
          </p>
        </div>

        <InteractiveJourneyTimeline
          stages={stages}
          activeSlug={activeStageSlug}
          onSelectSlug={setActiveStageSlug}
          isAr={isAr}
        />
      </section>

      {/* 3. Verified Technical Skills — 10 Domains with Brand Logos (Zero % Bars) */}
      <section id="about-skills" className="scroll-mt-24 space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {isAr ? 'المهارات والتقنيات' : 'Technical Skills'}
            </SplitHeading>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'الأدوات والتقنيات التي أستخدمها فعلياً عبر 10 مجالات — بدون نسب مئوية مصطنعة.'
                : 'Technologies I actually work with across ten domains—no fabricated proficiency percentages.'}
            </p>
          </div>
        </div>

        {/* Clean domain filter pills */}
        <div
          role="tablist"
          aria-label={isAr ? 'تصفية المهارات حسب المجال' : 'Filter skills by domain'}
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={skillFilter === 'all'}
            onClick={() => setSkillFilter('all')}
            className={`min-h-8 rounded-full border px-3 py-1 text-xs font-medium transition ${
              skillFilter === 'all'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--hairline-strong)]'
            }`}
          >
            {isAr ? 'الكل' : 'All'}
          </button>
          {activeCategoryTabs.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              role="tab"
              aria-selected={skillFilter === cat.slug}
              onClick={() => setSkillFilter(cat.slug)}
              className={`min-h-8 rounded-full border px-3 py-1 text-xs font-medium transition ${
                skillFilter === cat.slug
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--hairline-strong)]'
              }`}
            >
              {isAr ? cat.nameAr : cat.nameEn}
            </button>
          ))}
        </div>

        {/* Hairline specification ledger */}
        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {visibleCategories.map((cat) => (
            <div
              key={cat.slug}
              className="grid gap-4 py-6 md:grid-cols-12 md:items-start md:gap-8"
            >
              <div className="md:col-span-4">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {isAr ? cat.nameAr : cat.nameEn}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2 md:col-span-8">
                {cat.items.map((sk) => (
                  <span
                    key={String(sk.slug)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <TechLogo slug={String(sk.slug)} className="h-4 w-4 shrink-0" />
                    <span>{isAr ? String(sk.name_ar) : String(sk.name_en)}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Education & Credentials */}
      <section id="about-education" className="scroll-mt-24 space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-6 w-6 text-[var(--accent-text)]" aria-hidden="true" />
          <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {isAr ? 'التعليم' : 'Education'}
          </SplitHeading>
        </div>

        <BezelPanel coreClassName="divide-y divide-[var(--hairline)] p-6 sm:p-8">
          {education.map((ed) => (
            <div
              key={String(ed.id)}
              className="grid gap-4 py-6 first:pt-0 last:pb-0 md:grid-cols-12 md:gap-8"
            >
              <div className="space-y-1.5 md:col-span-4">
                <p className="font-display text-sm font-semibold text-[var(--accent-text)]">
                  {isAr ? String(ed.institution_ar) : String(ed.institution_en)}
                </p>
                <span className="inline-block rounded-full border border-[var(--hairline-strong)] px-2.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {String(ed.verification_status) === 'completed'
                    ? isAr ? 'مكتمل' : 'Completed'
                    : String(ed.verification_status) === 'in_verification'
                      ? isAr ? 'قيد التأكيد' : 'Pending Verification'
                      : String(ed.verification_status).replace(/_/g, ' ')}
                </span>
              </div>
              <div className="max-w-2xl space-y-2 md:col-span-8">
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {isAr ? String(ed.degree_ar) : String(ed.degree_en)}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(ed.description_ar) : String(ed.description_en)}
                </p>
              </div>
            </div>
          ))}
        </BezelPanel>
      </section>

      {/* 5. Social Links & Honest CV Availability */}
      <section id="about-social" className="scroll-mt-24 space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {isAr ? 'التواصل والسيرة الذاتية' : 'Connect & CV'}
            </SplitHeading>
            <p className="text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'حساباتي الرسمية الموثقة وطريقة التواصل المباشر.'
                : 'Verified public profiles and direct ways to reach me.'}
            </p>
          </div>

          {cvUrl ? (
            <a
              href={cvUrl}
              target="_blank"
              rel="noreferrer"
              download
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'تحميل السيرة الذاتية (PDF)' : 'Download CV (PDF)'}</span>
            </a>
          ) : (
            <Link
              to="/contact"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
            >
              <span>{isAr ? 'السيرة الذاتية متاحة عند الطلب' : 'CV available upon request'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {socialLinks.map((s: any) => (
            <a
              key={String(s.platform)}
              href={String(s.url)}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between gap-4 py-4 transition hover:bg-[var(--accent-soft)]/35 hover:px-3"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition group-hover:border-[var(--accent)] group-hover:text-[var(--accent-text)]">
                  <SocialBrandIcon platform={String(s.platform)} className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {String(s.platform)}
                  </p>
                  {s.handle && (
                    <p dir="ltr" className="text-start font-mono-tech text-xs text-[var(--text-muted)]">
                      {String(s.handle)}
                    </p>
                  )}
                </div>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:text-[var(--accent-text)]"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </section>

      {/* 6. Live GitHub Activity */}
      <section id="about-github" className="scroll-mt-24 space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            <bdi dir="ltr">@{github?.username || 'emadcode'}</bdi>
          </SplitHeading>
          {github?.syncedAt && (
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              {github.source} · {new Date(github.syncedAt).toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BezelPanel coreClassName="flex h-full min-h-[220px] flex-col justify-center gap-3 p-6">
              <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'توزيع اللغات البرمجية' : 'Language Distribution'}
              </p>
              {(github?.languages ?? []).length > 0 ? (
                (() => {
                  const langs = (github?.languages ?? []) as Array<{ name: string; count: number }>;
                  const maxCount = Math.max(1, ...langs.map((x) => Number(x.count) || 0));
                  return langs.slice(0, 6).map((l) => (
                    <div key={l.name} className="space-y-1">
                      <div className="flex justify-between font-mono-tech text-xs">
                        <span className="text-[var(--text-primary)]">{l.name}</span>
                        <span className="num text-[var(--accent-text)]">{l.count} repos</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--hairline)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${Math.max(8, Math.round((Number(l.count) / maxCount) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ));
                })()
              ) : (
                <div className="space-y-2 text-xs text-[var(--text-secondary)]">
                  <p>
                    {isAr
                      ? 'استعرض أحدث المستودعات والنشاط البرمجي مباشرة على GitHub.'
                      : 'Browse live public repositories and commits directly on GitHub.'}
                  </p>
                  <a
                    href="https://github.com/emadcode"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center gap-1 font-mono-tech font-semibold text-[var(--accent-text)] hover:underline"
                  >
                    <span>github.com/emadcode</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </BezelPanel>
          </div>

          <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] lg:col-span-7">
            {(github?.repositories ?? []).slice(0, 6).map((repo: any) => (
              <a
                key={repo.name}
                href={repo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-4 py-4 transition hover:bg-[var(--accent-soft)]/40 hover:px-3"
              >
                <div className="min-w-0">
                  <p className="font-mono-tech text-sm font-semibold text-[var(--accent-text)] group-hover:underline">
                    {repo.name}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                    {repo.description || (isAr ? 'مستودع عام على GitHub' : 'Public repository')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono-tech text-xs text-[var(--text-muted)]">
                  <span className="hidden sm:inline">{repo.language || 'Code'}</span>
                  <span className="num inline-flex items-center gap-1">
                    <Star className="h-3 w-3 text-[var(--accent-secondary)]" aria-hidden="true" />
                    {repo.stars}
                  </span>
                  <span className="num inline-flex items-center gap-1">
                    <GitBranch className="h-3 w-3" aria-hidden="true" />
                    {repo.forks}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

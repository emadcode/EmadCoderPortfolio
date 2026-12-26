import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, GitBranch, GraduationCap, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BezelPanel } from '../components/BezelPanel.js';
import { InteractivePortrait } from '../components/InteractivePortrait.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { GitHubMatrixScene } from '../components/three/GitHubMatrixScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import {
  apiFetch,
  fetchEducationWithFallback,
  fetchProfileWithFallback,
  fetchSkillsWithFallback,
  fetchTimelineWithFallback,
} from '../lib/api.js';
import { registerMotion, ScrollTrigger } from '../lib/motion.js';
import { useAppStore } from '../store/useAppStore.js';

export function AboutPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const stageRef = useRef<HTMLElement>(null);
  const portraitProgressRef = useRef(0);
  const [stageStep, setStageStep] = useState(0);

  useEffect(() => {
    registerMotion();
    const el = stageRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: () => {
        const stage = el.querySelector<HTMLElement>('[data-portrait-stage]');
        const inset = stage ? parseFloat(getComputedStyle(stage).top) || 0 : 0;
        return `top ${inset}px`;
      },
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        portraitProgressRef.current = self.progress;
        const nextStep = self.progress < 0.2 ? 0 : self.progress < 0.5 ? 1 : self.progress < 0.78 ? 2 : 3;
        setStageStep((prev) => (prev === nextStep ? prev : nextStep));
      },
    });
    portraitProgressRef.current = st.progress;
    setStageStep(st.progress < 0.2 ? 0 : st.progress < 0.5 ? 1 : st.progress < 0.78 ? 2 : 3);
    return () => st.kill();
  }, []);

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: skillsData } = useQuery({ queryKey: ['skills'], queryFn: fetchSkillsWithFallback });
  const { data: timelineData } = useQuery({ queryKey: ['timeline'], queryFn: fetchTimelineWithFallback });
  const { data: eduData } = useQuery({ queryKey: ['education'], queryFn: fetchEducationWithFallback });
  const { data: ghData } = useQuery({
    queryKey: ['github'],
    queryFn: () =>
      apiFetch<{ ok: boolean; github: any }>('/api/v1/github').catch(() => ({
        ok: false,
        github: {
          username: 'emadcode',
          source: 'fallback',
          languages: [],
          repositories: [],
          recentEvents: [],
        },
      })),
  });

  const profile = profileData?.profile;
  const skills = skillsData?.skills ?? [];
  const events = timelineData?.events ?? [];
  const education = eduData?.education ?? [];
  const github = ghData?.github;

  const skillTiers = [
    {
      id: 'core' as const,
      titleEn: 'Core Confirmed',
      titleAr: 'المهارات الأساسية',
      noteEn: 'Daily hands-on capability',
      noteAr: 'ممارسة عملية مستمرة',
    },
    {
      id: 'project' as const,
      titleEn: 'Project Stack',
      titleAr: 'تقنيات المشاريع',
      noteEn: 'Shipped across web & automation',
      noteAr: 'مستخدمة في مشاريع فعلية',
    },
    {
      id: 'learning' as const,
      titleEn: 'Currently Deepening',
      titleAr: 'قيد التعميق',
      noteEn: 'Active engineering focus',
      noteAr: 'تطوير وتعلم مستمر',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-24 px-4 py-10 sm:px-6 lg:py-14">
      {/* Scroll-Driven Full-Width Editorial Identity Stage (Zero Public Portrait Controls) */}
      <section ref={stageRef} className="relative min-h-[160vh] lg:min-h-[210vh]">
        <div
          data-portrait-stage
          className="sticky top-16 flex min-h-[calc(100vh-4rem)] items-center py-8 lg:top-20 lg:min-h-[calc(100vh-5rem)]"
        >
          <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-6">
              <SplitHeading
                as="h1"
                trigger="mount"
                className="font-display text-4xl font-bold leading-[1.03] tracking-[-0.03em] sm:text-5xl lg:text-6xl"
              >
                {isAr
                  ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                  : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
              </SplitHeading>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
              </p>

              <dl className="flex flex-wrap gap-x-10 gap-y-4 border-y border-[var(--hairline)] py-5">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'العمر' : 'Age'}</dt>
                  <dd className="num mt-0.5 font-display text-3xl font-bold">
                    {Number(profile?.age ?? 24)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'خبرة الهاردوير' : 'Hardware'}</dt>
                  <dd className="num mt-0.5 font-display text-3xl font-bold">
                    {Number(profile?.hardware_years ?? 10)}{' '}
                    <span className="text-sm font-normal text-[var(--text-muted)]">
                      {isAr ? 'سنوات' : 'yrs'}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{isAr ? 'خبرة البرمجة' : 'Programming'}</dt>
                  <dd className="num mt-0.5 font-display text-3xl font-bold">
                    {Number(profile?.programming_years ?? 3)}{' '}
                    <span className="text-sm font-normal text-[var(--text-muted)]">
                      {isAr ? 'سنوات' : 'yrs'}
                    </span>
                  </dd>
                </div>
              </dl>

              {/* Scroll-synced concise chapter progression */}
              <ol className="space-y-2.5 pt-1 text-xs">
                {[
                  { en: 'Curiosity in hardware & PC architecture', ar: 'شغف الطفولة بالهاردوير ومعمارية الكمبيوتر' },
                  { en: '10 years diagnostics, Windows & custom builds', ar: '10 سنوات في التشخيص والتجميع والأنظمة' },
                  { en: 'B.Sc. Information Systems', ar: 'بكالوريوس نظم المعلومات' },
                  { en: 'Web platforms, automation & AI-assisted code', ar: 'تطوير الويب والأتمتة والذكاء الاصطناعي' },
                ].map((item, idx) => (
                  <li
                    key={idx}
                    className={`flex items-center gap-3 transition-colors duration-300 ${stageStep >= idx ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-50'
                      }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${stageStep >= idx ? 'bg-[var(--accent)]' : 'bg-[var(--hairline-strong)]'
                        }`}
                    />
                    <span>{isAr ? item.ar : item.en}</span>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {(profileData?.socialLinks ?? []).map((s: any) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    <span>{s.platform}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center lg:col-span-6">
              <InteractivePortrait scrollProgressRef={portraitProgressRef} size="editorial" />
            </div>
          </div>
        </div>
      </section>

      {/* Skills Specification Ledger (No repetitive 3-box card grid) */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="max-w-2xl space-y-2">
          <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {isAr ? 'المهارات والتقنيات' : 'Capabilities & Stack'}
          </SplitHeading>
          <p className="text-sm text-[var(--text-secondary)]">
            {isAr
              ? 'مهارات مؤكدة بدون نسب مئوية مصطنعة — مرتبة حسب عمق الاستخدام الفعلي.'
              : 'Verified capabilities organized by hands-on depth, without fabricated percentage bars.'}
          </p>
        </div>

        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {skillTiers.map((tier) => {
            const items = skills.filter((s) => s.tier === tier.id);
            return (
              <div
                key={tier.id}
                className="grid gap-4 py-7 md:grid-cols-12 md:items-start md:gap-8"
              >
                <div className="md:col-span-4">
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {isAr ? tier.titleAr : tier.titleEn}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {isAr ? tier.noteAr : tier.noteEn}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 md:col-span-8">
                  {items.map((sk) => (
                    <span
                      key={String(sk.slug)}
                      className="rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)]"
                    >
                      {isAr ? String(sk.name_ar) : String(sk.name_en)}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal & Technical Journey — Vertical Architectural Timeline */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-16">
        <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {isAr ? 'الرحلة التقنية' : 'Journey'}
        </SplitHeading>

        <ol className="relative space-y-0 border-s border-[var(--hairline-strong)] ps-6 sm:ps-8">
          {events.map((ev) => (
            <li
              key={String(ev.slug)}
              className="relative grid gap-2 border-b border-[var(--hairline)] py-7 last:border-b-0 md:grid-cols-12 md:gap-8"
            >
              <span
                aria-hidden="true"
                className="absolute -start-[29px] top-8 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-primary)] bg-[var(--accent)] sm:-start-[37px]"
              />
              <div className="md:col-span-3">
                <span className="num font-mono-tech text-xs font-semibold text-[var(--accent-text)]">
                  {String(ev.stage_label)}
                </span>
              </div>
              <div className="max-w-2xl space-y-1.5 md:col-span-9">
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {isAr ? String(ev.title_ar) : String(ev.title_en)}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(ev.description_ar) : String(ev.description_en)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Education & Qualifications — Double-Bezel Specification Datasheet */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-16">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-6 w-6 text-[var(--accent-text)]" aria-hidden="true" />
          <SplitHeading as="h2" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {isAr ? 'التعليم والشهادات' : 'Education & Credentials'}
          </SplitHeading>
        </div>

        <BezelPanel coreClassName="divide-y divide-[var(--hairline)] p-6 sm:p-8">
          {education.map((ed) => (
            <div
              key={String(ed.id)}
              className="grid gap-4 py-6 first:pt-0 last:pb-0 md:grid-cols-12 md:gap-8"
            >
              <div className="space-y-1.5 md:col-span-4">
                <p className="font-mono-tech text-xs font-semibold text-[var(--accent-text)]">
                  {isAr ? String(ed.institution_ar) : String(ed.institution_en)}
                </p>
                <span className="inline-block rounded-full border border-[var(--hairline-strong)] px-2.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {String(ed.verification_status) === 'completed'
                    ? isAr ? 'مكتمل' : 'Completed'
                    : String(ed.verification_status) === 'in_verification'
                      ? isAr ? 'قيد التحقق' : 'Pending Verification'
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

      {/* Live GitHub Monitor — 3D Matrix + Hairline Repository Index */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-16">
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
            <SceneContainer
              className="h-[290px] w-full"
              cameraPosition={[0, 1.8, 4.5]}
              ariaLabel="3D GitHub Language Distribution"
              fallback={
                <BezelPanel coreClassName="flex h-full flex-col justify-center gap-2.5 p-5">
                  {(github?.languages ?? []).map((l: any) => (
                    <div key={l.name} className="flex justify-between font-mono-tech text-xs">
                      <span>{l.name}</span>
                      <span className="num text-[var(--accent-text)]">{l.count} repos</span>
                    </div>
                  ))}
                </BezelPanel>
              }
            >
              <GitHubMatrixScene languages={github?.languages ?? []} />
            </SceneContainer>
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

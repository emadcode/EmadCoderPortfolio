import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ExternalLink, GitBranch, GraduationCap, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InteractivePortrait } from '../components/InteractivePortrait.js';
import { GitHubMatrixScene } from '../components/three/GitHubMatrixScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import {
  apiFetch,
  fetchEducationWithFallback,
  fetchProfileWithFallback,
  fetchSkillsWithFallback,
  fetchTimelineWithFallback,
} from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

gsap.registerPlugin(ScrollTrigger);

export function AboutPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const stageRef = useRef<HTMLElement>(null);
  const portraitProgressRef = useRef(0);
  const [stageStep, setStageStep] = useState(0);

  useEffect(() => {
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
    // Sync immediately from current scroll position (supports direct navigation / refresh)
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
          languages: [
            { name: 'JavaScript', count: 10 },
            { name: 'HTML', count: 6 },
            { name: 'CSS', count: 4 },
            { name: 'Python', count: 2 },
          ],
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

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6">
      {/* Scroll-Driven Full-Width Editorial Identity Stage (Zero Public Portrait Controls) */}
      <section ref={stageRef} className="relative min-h-[160vh] lg:min-h-[210vh]">
        <div data-portrait-stage className="sticky top-16 flex min-h-[calc(100vh-4rem)] items-center py-8 lg:top-20 lg:min-h-[calc(100vh-5rem)]">
          <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#377DFF]">
                {isAr ? '01 / الهوية الشخصية' : '01 / IDENTITY'}
              </p>
              <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
                {isAr
                  ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                  : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
              </p>

              <div className="flex flex-wrap gap-x-8 gap-y-4 border-y border-[var(--border-subtle)] py-5">
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? 'العمر' : 'Age'}
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-bold">{Number(profile?.age ?? 24)}</p>
                </div>
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? 'خبرة الهاردوير' : 'Hardware'}
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-bold">
                    {Number(profile?.hardware_years ?? 10)}{' '}
                    <span className="text-sm font-normal text-[var(--text-muted)]">
                      {isAr ? 'سنوات' : 'yrs'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? 'خبرة البرمجة' : 'Programming'}
                  </p>
                  <p className="mt-0.5 font-display text-2xl font-bold">
                    {Number(profile?.programming_years ?? 3)}{' '}
                    <span className="text-sm font-normal text-[var(--text-muted)]">
                      {isAr ? 'سنوات' : 'yrs'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Scroll-synced concise chapter highlights */}
              <div className="space-y-2 pt-1 font-mono-tech text-[11px]">
                {[
                  { en: '01 · Curiosity in hardware & PC architecture', ar: '01 · شغف الطفولة بالهاردوير ومعمارية الكمبيوتر' },
                  { en: '02 · 10 years diagnostics, Windows & custom builds', ar: '02 · 10 سنوات في التشخيص والتجميع والأنظمة' },
                  { en: '03 · B.Sc. Information Systems & ALX software track', ar: '03 · بكالوريوس نظم المعلومات ومسار ALX' },
                  { en: '04 · Web platforms, automation & AI-assisted code', ar: '04 · تطوير الويب والأتمتة والذكاء الاصطناعي' },
                ].map((item, idx) => (
                  <p
                    key={idx}
                    className={`transition-colors duration-300 ${
                      stageStep >= idx ? 'text-[#38BDF8]' : 'text-[var(--text-muted)] opacity-50'
                    }`}
                  >
                    {isAr ? item.ar : item.en}
                  </p>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(profileData?.socialLinks ?? []).map((s: any) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-medium transition hover:border-[#377DFF] hover:text-[#377DFF]"
                  >
                    <span>{s.platform}</span>
                    <ExternalLink className="h-3 w-3" />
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

      {/* Motherboard-Inspired Skills Matrix (No fabricated percentages) */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <div>
          <p className="font-mono-tech text-xs uppercase text-[#377DFF]">
            {isAr ? 'مصفوفة المهارات' : 'MOTHERBOARD SKILL MATRIX'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold">
            {isAr ? 'المهارات والتقنيات' : 'Skills & Technologies'}
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {(['core', 'project', 'learning'] as const).map((tier) => {
            const tierLabel =
              tier === 'core'
                ? isAr
                  ? 'المهارات الأساسية المؤكدة'
                  : 'Core Confirmed Skills'
                : tier === 'project'
                  ? isAr
                    ? 'تقنيات مستخدمة في المشاريع'
                    : 'Project Technologies'
                  : isAr
                    ? 'قيد التطوير والتعلم'
                    : 'Currently Deepening';
            const items = skills.filter((s) => s.tier === tier);
            return (
              <div key={tier} className="surface-panel rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-[#377DFF]">{tierLabel}</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {items.map((sk) => (
                    <span
                      key={String(sk.slug)}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono-tech text-xs"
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

      {/* System History Timeline */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <div>
          <p className="font-mono-tech text-xs uppercase text-[#377DFF]">SYSTEM HISTORY</p>
          <h2 className="mt-1 font-display text-2xl font-bold">
            {isAr ? 'الرحلة التقنية' : 'Personal & Technical Journey'}
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-5">
          {events.map((ev) => (
            <div key={String(ev.slug)} className="surface-panel rounded-xl p-4">
              <span className="font-mono-tech text-[11px] font-bold text-[#377DFF]">
                {String(ev.stage_label)}
              </span>
              <h3 className="mt-2 font-display text-sm font-bold">
                {isAr ? String(ev.title_ar) : String(ev.title_en)}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(ev.description_ar) : String(ev.description_en)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Education & Achievements */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#377DFF]" />
          <h2 className="font-display text-2xl font-bold">
            {isAr ? 'التعليم والشهادات' : 'Education & Qualifications'}
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {education.map((ed) => (
            <div key={String(ed.id)} className="surface-panel rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-xs text-[#377DFF]">
                  {isAr ? String(ed.institution_ar) : String(ed.institution_en)}
                </span>
                <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tech text-[10px]">
                  {String(ed.verification_status)}
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold">
                {isAr ? String(ed.degree_ar) : String(ed.degree_en)}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {isAr ? String(ed.description_ar) : String(ed.description_en)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Live GitHub System Monitor */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase text-[#377DFF]">LIVE GITHUB MONITOR</p>
            <h2 className="mt-1 font-display text-2xl font-bold">
              @{github?.username || 'emadcode'}
            </h2>
          </div>
          {github?.syncedAt && (
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              Sync ({github.source}): {new Date(github.syncedAt).toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SceneContainer
              className="h-[280px] w-full"
              cameraPosition={[0, 1.8, 4.5]}
              ariaLabel="3D GitHub Language Distribution"
              fallback={
                <div className="surface-panel flex h-full flex-col justify-center gap-2 rounded-xl p-5">
                  {(github?.languages ?? []).map((l: any) => (
                    <div key={l.name} className="flex justify-between font-mono-tech text-xs">
                      <span>{l.name}</span>
                      <span className="text-[#377DFF]">{l.count} repos</span>
                    </div>
                  ))}
                </div>
              }
            >
              <GitHubMatrixScene languages={github?.languages ?? []} />
            </SceneContainer>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {(github?.repositories ?? []).slice(0, 6).map((repo: any) => (
              <a
                key={repo.name}
                href={repo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="surface-panel flex flex-col justify-between rounded-xl p-4 transition hover:border-[#377DFF]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-sm font-bold text-[#377DFF]">{repo.name}</span>
                    <span className="inline-flex items-center gap-1 font-mono-tech text-xs text-[var(--text-muted)]">
                      <Star className="h-3 w-3" /> {repo.stars}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {repo.description || 'Public repository'}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between font-mono-tech text-[11px] text-[var(--text-muted)]">
                  <span>{repo.language || 'Code'}</span>
                  <span className="inline-flex items-center gap-1">
                    <GitBranch className="h-3 w-3" /> {repo.forks}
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

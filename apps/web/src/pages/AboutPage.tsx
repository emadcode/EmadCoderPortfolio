import { useQuery } from '@tanstack/react-query';
import { ExternalLink, GitBranch, GraduationCap, Star } from 'lucide-react';
import { useState } from 'react';
import { InteractivePortrait } from '../components/InteractivePortrait.js';
import { AvatarPlaceholderScene } from '../components/three/AvatarPlaceholderScene.js';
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

export function AboutPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const [pose, setPose] = useState<'idle' | 'wave' | 'focus'>('idle');
  const [show3DPlaceholder, setShow3DPlaceholder] = useState(false);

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
      {/* Borderless Editorial Identity Section + True 3D Depth Portrait Reconstruction */}
      <section className="grid items-center gap-10 py-6 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <p className="font-mono-tech text-xs uppercase tracking-[0.22em] text-[#377DFF]">
            {isAr ? '01 / الهوية الشخصية' : '01 / SYSTEM IDENTITY'}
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
                {Number(profile?.hardware_years ?? 10)} <span className="text-sm font-normal text-[var(--text-muted)]">{isAr ? 'سنوات' : 'yrs'}</span>
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'خبرة البرمجة' : 'Programming'}
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold">
                {Number(profile?.programming_years ?? 3)} <span className="text-sm font-normal text-[var(--text-muted)]">{isAr ? 'سنوات' : 'yrs'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            <button
              type="button"
              onClick={() => setShow3DPlaceholder(!show3DPlaceholder)}
              className="rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 font-mono-tech text-[10px] text-[var(--text-muted)] hover:border-[#38BDF8] hover:text-[#38BDF8]"
            >
              {show3DPlaceholder
                ? isAr ? 'العودة للبورتريه 3D' : 'Show 3D Portrait'
                : isAr ? 'معاينة الأفاتار المؤقت' : 'Preview 3D Avatar'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          {!show3DPlaceholder ? (
            <InteractivePortrait size="editorial" />
          ) : (
            <div className="space-y-3">
              <div className="flex justify-center gap-1.5">
                {(['idle', 'wave', 'focus'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPose(p)}
                    className={`rounded-full px-3 py-1 font-mono-tech text-xs uppercase ${
                      pose === p ? 'bg-[#377DFF] text-white' : 'border border-[var(--border-subtle)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <SceneContainer
                className="h-[420px] w-full"
                cameraPosition={[0, 1.1, 3.6]}
                ariaLabel="Neutral 3D Avatar Placeholder"
                fallback={
                  <div className="surface-panel flex h-full items-center justify-center rounded-xl p-6 text-center text-sm text-[var(--text-secondary)]">
                    Temporary neutral avatar placeholder.
                  </div>
                }
              >
                <AvatarPlaceholderScene pose={pose} />
              </SceneContainer>
            </div>
          )}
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

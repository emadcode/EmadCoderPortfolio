import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Cpu, Gamepad2, Layers, Monitor, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Magnetic } from '../components/MagneticButton.js';
import { ScrollHud } from '../components/ScrollHud.js';
import { EmadStudioScene, type StudioZone } from '../components/three/EmadStudioScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { fetchProfileWithFallback, fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  { id: 'ch-boot', label: 'BOOT' },
  { id: 'ch-identity', label: 'IDENTITY' },
  { id: 'ch-hardware', label: 'HARDWARE' },
  { id: 'ch-systems', label: 'SYSTEMS' },
  { id: 'ch-gaming', label: 'GAMING' },
  { id: 'ch-signal', label: 'SIGNAL' },
];

export function HomePage() {
  const { language, reducedMotion, setClassicMode, setTerminalOpen } = useAppStore();
  const isAr = language === 'ar';
  const t = translations[language].hero;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [activeZone, setActiveZone] = useState<StudioZone>('overview');

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });

  const profile = profileData?.profile;
  const featuredProjects = (projectsData?.projects ?? []).filter((p) => p.featured).slice(0, 3);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal-chapter').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 82%',
              once: true,
            },
          },
        );
      });
    }, containerRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={containerRef} className="relative overflow-x-clip">
      <ScrollHud chapters={CHAPTERS} />

      {/* Persistent Full-Viewport 3D Studio Backdrop */}
      <div className="pointer-events-none fixed inset-0 top-[57px] z-0 opacity-85">
        <SceneContainer
          className="h-full w-full rounded-none border-0"
          cameraPosition={[3.8, 2.35, 5.2]}
          ariaLabel="Emad Coder Interactive 3D Hardware & Code Studio"
          fallback={
            <div className="grid-blueprint flex h-full w-full items-center justify-center bg-[var(--bg-primary)] p-8 text-center">
              <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                {translations[language].common.webglFallback}
              </p>
            </div>
          }
        >
          <EmadStudioScene
            scrollProgress={scrollProgress}
            exploded={exploded}
            activeZone={activeZone}
            onSelectZone={setActiveZone}
          />
        </SceneContainer>
        {/* Editorial readability scrim */}
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[var(--bg-primary)]/92 via-[var(--bg-primary)]/68 to-transparent'
              : 'bg-gradient-to-r from-[var(--bg-primary)]/92 via-[var(--bg-primary)]/68 to-transparent'
          }`}
        />
      </div>

      {/* Foreground Editorial Storytelling Chapters */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {/* 01 / BOOT */}
        <section id="ch-boot" className="flex min-h-[calc(100vh-64px)] flex-col justify-center py-14">
          <div className="max-w-2xl space-y-6">
            <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs">
              <span className="inline-flex items-center gap-2 text-[#10B981]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                01 / 06 · {t.status}
              </span>
              <span className="text-[var(--text-muted)]">|</span>
              <span className="text-[#F59E0B]">CAIRO, EG</span>
            </div>

            <h1 className="font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl">
              {String(profile?.brand_name || 'EMAD CODER')}
            </h1>

            <p className="font-display text-2xl font-semibold text-[#377DFF] sm:text-3xl">
              {isAr
                ? String(profile?.tagline_primary_ar || 'أُصلِح. أبني. أُبرمج.')
                : String(profile?.tagline_primary_en || 'I Fix. I Build. I Code.')}
            </p>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'من شغف الطفولة بفك وتركيب الكمبيوتر إلى 10 سنوات خبرة عملية في الهاردوير و3 سنوات في تطوير الويب والأنظمة المدعومة بالذكاء الاصطناعي.'
                : 'From childhood hardware curiosity to 10 years of hands-on PC engineering and 3 years of building web platforms, Telegram bots, and AI-assisted software.'}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Magnetic>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#377DFF]/25 hover:bg-[#5390FF]"
                >
                  <span>{t.exploreBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Magnetic>

              <Magnetic>
                <button
                  type="button"
                  onClick={() => setExploded(!exploded)}
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-5 py-3 font-mono-tech text-xs font-semibold backdrop-blur hover:border-[#F59E0B] hover:text-[#F59E0B]"
                >
                  <Layers className="h-4 w-4" />
                  <span>{exploded ? t.assembleBtn : t.explodeBtn}</span>
                </button>
              </Magnetic>

              <button
                type="button"
                onClick={() => setTerminalOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-4 py-3 font-mono-tech text-xs text-[var(--text-secondary)] backdrop-blur hover:border-[#377DFF]"
              >
                <Terminal className="h-4 w-4" />
                <span>CLI</span>
              </button>

              <button
                type="button"
                onClick={() => setClassicMode(true)}
                className="font-mono-tech text-xs text-[var(--text-muted)] underline-offset-4 hover:text-[#377DFF] hover:underline"
              >
                {t.classicBtn}
              </button>
            </div>
          </div>
        </section>

        {/* 02 / IDENTITY — Personal Story & System Architecture */}
        <section id="ch-identity" className="reveal-chapter border-t border-[var(--border-subtle)]/70 py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
                02 / 06 · {isAr ? 'الهوية والقصة الشخصية' : 'PERSONAL ARCHITECTURE'}
              </p>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                {isAr
                  ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                  : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
              </h2>
              <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
              </p>
              <div className="pt-2">
                <Link to="/about" className="inline-flex items-center gap-2 text-sm font-semibold text-[#377DFF] hover:underline">
                  <span>{isAr ? 'اقرأ القصة الكاملة والمهارات وGitHub' : 'Full Story, Skills & Live GitHub'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Verified System Bus Specification (Hairline table, not generic cards) */}
            <div className="lg:col-span-6">
              <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-md">
                {[
                  [isAr ? 'الخبرة العملية في الهاردوير' : 'Hardware & PC Building', `${Number(profile?.hardware_years ?? 10)} Years`],
                  [isAr ? 'خبرة البرمجة وتطوير الويب' : 'Software & Web Development', `${Number(profile?.programming_years ?? 3)} Years`],
                  [isAr ? 'التعليم الجامعي' : 'Academic Degree', "B.Sc. Information Systems"],
                  [isAr ? 'التدريب الهندسي' : 'Engineering Program', 'ALX Learning Experience'],
                  [isAr ? 'التخصص الحديث' : 'Modern Workflow', 'AI-Assisted Dev & Vibe Coding'],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5 last:border-b-0"
                  >
                    <span className="text-xs text-[var(--text-muted)]">{label}</span>
                    <span className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 03 / HARDWARE — Interactive Hardware & Diagnostic Lab */}
        <section id="ch-hardware" className="reveal-chapter border-t border-[var(--border-subtle)]/70 py-20">
          <div className="max-w-2xl space-y-5">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#F59E0B]">
              03 / 06 · {isAr ? 'من الهاردوير إلى الأداء' : 'SILICON & DIAGNOSTICS'}
            </p>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              {isAr
                ? '10 سنوات بين المعالجات، اللوحات الأم، وأنظمة التشغيل'
                : 'Ten years inside desktop rigs, laptops, and operating systems.'}
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'تجميع الأجهزة الاحترافية، تشخيص أعطال اللابتوب والكمبيوتر، تثبيت Windows والتعريفات، وتحسين الأداء.'
                : 'Custom PC assembly, component compatibility planning, laptop & desktop troubleshooting, clean Windows & driver deployment, and system optimization.'}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/hardware"
                className="inline-flex items-center gap-2 rounded-md border border-[#377DFF] bg-[#377DFF]/15 px-5 py-2.5 text-sm font-semibold text-[#377DFF] hover:bg-[#377DFF] hover:text-white"
              >
                <Cpu className="h-4 w-4" />
                <span>{isAr ? 'مُجمّع الكمبيوتر التفاعلي 3D' : 'Open 3D PC Builder'}</span>
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-5 py-2.5 text-sm font-semibold hover:border-[#F59E0B]"
              >
                <Wrench className="h-4 w-4" />
                <span>{isAr ? 'معمل تشخيص اللابتوب' : 'Laptop Diagnostic Lab'}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 04 / SYSTEMS — Editorial Case Study Rows (No generic cards) */}
        <section id="ch-systems" className="reveal-chapter border-t border-[var(--border-subtle)]/70 py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
                04 / 06 · {isAr ? 'مكتبة الأنظمة والمشاريع' : 'SELECTED SYSTEMS'}
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
                {isAr ? 'دراسات الحالة البرمجية' : 'Engineered Platforms & Case Studies'}
              </h2>
            </div>
            <Link to="/projects" className="font-mono-tech text-xs text-[#377DFF] hover:underline">
              VIEW ALL PROJECTS →
            </Link>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-md">
            {featuredProjects.map((proj, idx) => {
              const techs = Array.isArray(proj.technologies) ? proj.technologies.slice(0, 4) : [];
              return (
                <div
                  key={String(proj.slug)}
                  className="grid items-center gap-4 px-5 py-6 transition hover:bg-[var(--bg-elevated)]/60 md:grid-cols-12"
                >
                  <span className="font-mono-tech text-sm font-bold text-[#377DFF] md:col-span-1">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="md:col-span-4">
                    <h3 className="font-display text-xl font-bold">
                      {isAr ? String(proj.title_ar) : String(proj.title_en)}
                    </h3>
                    {proj.visibility === 'private_showcase' && (
                      <span className="mt-1 inline-flex items-center gap-1 font-mono-tech text-[11px] text-[#F59E0B]">
                        <ShieldCheck className="h-3 w-3" />
                        {isAr ? 'نظرة عامة معتمدة' : 'Approved Private Overview'}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] md:col-span-5">
                    {isAr ? String(proj.summary_ar) : String(proj.summary_en)}
                    <span className="mt-2 flex flex-wrap gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                      {techs.map((tech: string) => (
                        <span key={tech}>#{tech}</span>
                      ))}
                    </span>
                  </p>
                  <div className="flex justify-start md:col-span-2 md:justify-end">
                    <Link
                      to={`/projects/${String(proj.slug)}`}
                      className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#377DFF] hover:underline"
                    >
                      <span>{translations[language].common.viewDetails}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 05 / GAMING — PlayStation & PC Culture */}
        <section id="ch-gaming" className="reveal-chapter border-t border-[var(--border-subtle)]/70 py-20">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
                05 / 06 · {isAr ? 'عالم الألعاب' : 'OFF THE CLOCK'}
              </p>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                {isAr ? 'PC & PlayStation Gaming' : 'PlayStation & PC Gaming Culture'}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Marvel&apos;s Spider-Man 2 · Pragmata · God of War · Resident Evil
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/gaming"
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold border border-[var(--border-subtle)] hover:border-[#377DFF]"
                >
                  <Gamepad2 className="h-4 w-4 text-[#377DFF]" />
                  <span>{isAr ? 'ادخل غرفة الألعاب 3D' : 'Enter 3D Gaming Zone'}</span>
                </Link>
                <Link
                  to="/os"
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-5 py-2.5 text-sm font-semibold hover:border-[#377DFF]"
                >
                  <Monitor className="h-4 w-4 text-[#377DFF]" />
                  <span>EMAD OS</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 06 / SIGNAL — Direct Contact */}
        <section id="ch-signal" className="reveal-chapter border-t border-[var(--border-subtle)]/70 py-20">
          <div className="max-w-2xl space-y-5">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              06 / 06 · {isAr ? 'تواصل مباشر' : 'OPEN SIGNAL'}
            </p>
            <h2 className="font-display text-3xl font-bold sm:text-5xl">
              {isAr ? 'من الهاردوير إلى العوالم الرقمية.' : 'From Hardware to Digital Worlds.'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'هل لديك مشروع ويب، بوت تيليجرام، تجميعة PC، أو مشكلة تقنية؟ تواصل مباشرة.'
                : 'Available for web development, Telegram bots, custom PC builds, and technical diagnostics.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Magnetic>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5390FF]"
                >
                  <span>{t.contactBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Magnetic>
              <a
                href="mailto:emad.abdelhalim.dev@gmail.com"
                className="font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[#377DFF]"
              >
                emad.abdelhalim.dev@gmail.com
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

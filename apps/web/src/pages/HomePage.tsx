import { VERIFIED_GAMING_LIBRARY } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Monitor,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BezelPanel } from '../components/BezelPanel.js';
import { GamingShowcase, type ShowcaseGame } from '../components/GamingShowcase.js';
import { GitHubSignals } from '../components/GitHubSignals.js';
import { HeroStageLoader } from '../components/HeroStageLoader.js';
import { InteractivePortrait } from '../components/InteractivePortrait.js';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { Magnetic } from '../components/MagneticButton.js';
import { ScrollHud } from '../components/ScrollHud.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { TerminalPane } from '../components/TerminalWidget.js';
import { ArachnidMaskScene } from '../components/three/ArachnidMaskScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { SiliconCoreScene, type CoreStratumId } from '../components/three/SiliconCoreScene.js';
import { fetchGamingWithFallback, fetchProfileWithFallback, fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { EMAD_DURATION, EMAD_STAGGER, gsap, registerMotion, ScrollTrigger } from '../lib/motion.js';
import { useAppStore } from '../store/useAppStore.js';

const CHAPTERS = [
  { id: 'ch-boot', label: 'INTRO' },
  { id: 'ch-identity', label: 'IDENTITY' },
  { id: 'ch-silicon', label: 'SILICON' },
  { id: 'ch-systems', label: 'SYSTEMS' },
  { id: 'ch-signals', label: 'SIGNALS' },
  { id: 'ch-gaming', label: 'GAMING' },
  { id: 'ch-signal', label: 'SIGNAL' },
];

const STRATUM_INFO: Record<CoreStratumId, { en: string; ar: string }> = {
  cpu: { en: 'IHS / CPU — Core Processing & Thermal Architecture', ar: 'المعالج — معمارية النواة والتبريد' },
  gpu: { en: 'SILICON DIE — Graphics, WebGL Shaders & Parallel Compute', ar: 'شريحة السيليكون — الرسوميات والحوسبة' },
  bus: { en: 'COPPER BUS — Compatibility, DDR Memory & High-Speed I/O', ar: 'ناقل البيانات — التوافق والذاكرة والتخزين' },
  os: { en: 'CARBON PCB — Windows Systems, Diagnostics & Automation', ar: 'اللوحة الأم — أنظمة التشغيل والتشخيص والأتمتة' },
  ai: { en: 'AI LAYER — Vibe Coding, Telegram Bots & Cloud Workers', ar: 'طبقة الذكاء الاصطناعي — الأتمتة والسحابة' },
};

const BUS_TRACE = [
  {
    idx: '00',
    node: 'childhood::curiosity()',
    labelEn: 'Early passion for hardware',
    labelAr: 'شغف الطفولة بالكمبيوتر',
    meta: 'ORIGIN',
  },
  {
    idx: '01',
    node: 'hardware::diagnostics()',
    labelEn: 'Custom PCs, laptops & OS support',
    labelAr: 'تجميع الأجهزة وتشخيص الأعطال والأنظمة',
    meta: '10 YRS',
  },
  {
    idx: '02',
    node: 'education::info_systems()',
    labelEn: "Bachelor's Degree in Information Systems",
    labelAr: 'بكالوريوس نظم المعلومات',
    meta: 'B.SC.',
  },
  {
    idx: '03',
    node: 'engineering::web_and_bots()',
    labelEn: 'Web platforms, JavaScript, Python & bots',
    labelAr: 'تطوير الويب وJavaScript وPython والبوتات',
    meta: '3 YRS',
  },
  {
    idx: '04',
    node: 'systems::ai_vibe_coding()',
    labelEn: 'Bots, automation & interactive 3D web',
    labelAr: 'البوتات والأتمتة وتجارب 3D',
    meta: 'NOW',
  },
];

const LAB_TABS = [
  {
    id: 'pc',
    labelEn: 'PC Architecture',
    labelAr: 'معمارية الكمبيوتر',
    titleEn: 'Component-level planning with verified compatibility.',
    titleAr: 'تخطيط متكامل وتوافق مضمون للقطع.',
    descEn: 'Socket pairing, DDR4/DDR5 selection, VRM thermals, PSU headroom calculation, and clean airflow assembly.',
    descAr: 'اختيار المقبس المناسب، الذاكرة، التبريد، حساب قدرة مزود الطاقة، وتنظيم الكابلات.',
    to: '/hardware',
    ctaEn: 'Open 3D PC Builder',
    ctaAr: 'افتح مُجمّع الـ PC',
  },
  {
    id: 'laptop',
    labelEn: 'Laptop Diagnostics',
    labelAr: 'تشخيص اللابتوب',
    titleEn: 'Systematic hardware & OS troubleshooting.',
    titleAr: 'تشخيص منهجي للأعطال البرمجية والعتادية.',
    descEn: 'Clean Windows installations, verified driver configuration, thermal throttling inspection, and SSD/RAM upgrades.',
    descAr: 'تثبيت Windows النظيف، تعريفات الأجهزة، فحص الحرارة، وترقيات التخزين والذاكرة.',
    to: '/services',
    ctaEn: 'Open Diagnostic Lab',
    ctaAr: 'افتح معمل الصيانة',
  },
  {
    id: 'os',
    labelEn: 'EMAD OS & CLI',
    labelAr: 'نظام EMAD OS',
    titleEn: 'Operating-system mindset translated to the browser.',
    titleAr: 'تجربة نظام تشغيل كاملة داخل المتصفح.',
    descEn: 'Explore draggable windows, simulated shell commands, CV viewer, and portfolio modules inside EMAD OS.',
    descAr: 'نوافذ قابلة للسحب، طرفية تفاعلية، وعارض سيرة ذاتية داخل المتصفح.',
    to: '/os',
    ctaEn: 'Launch EMAD OS',
    ctaAr: 'تشغيل EMAD OS',
  },
] as const;

export function HomePage() {
  const { language, theme, reducedMotion } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const t = translations[language].hero;
  const baseUrl = import.meta.env.BASE_URL;

  const containerRef = useRef<HTMLDivElement>(null);
  const identityStageRef = useRef<HTMLElement>(null);
  const identityProgressRef = useRef(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroModel, setHeroModel] = useState<'mask' | 'core'>('mask');
  const [spiderSense, setSpiderSense] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedStratum, setSelectedStratum] = useState<CoreStratumId | null>('gpu');
  const [activeLabTab, setActiveLabTab] = useState<'pc' | 'laptop' | 'os'>('pc');
  const [activeProjIdx, setActiveProjIdx] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });
  const { data: gamingData } = useQuery({ queryKey: ['gaming'], queryFn: fetchGamingWithFallback });

  const profile = profileData?.profile;
  const projects = projectsData?.projects ?? [];
  const activeProj = projects[activeProjIdx] ?? projects[0];
  const lab = LAB_TABS.find((x) => x.id === activeLabTab) ?? LAB_TABS[0];

  const showcaseGames: ShowcaseGame[] = (
    gamingData?.games && gamingData.games.length > 0 ? gamingData.games : VERIFIED_GAMING_LIBRARY
  ).map((g: any) => {
    const seed = VERIFIED_GAMING_LIBRARY.find((s) => s.slug === g.slug);
    return {
      slug: String(g.slug),
      title: String(g.title),
      platform: String(g.platform || 'PlayStation / PC'),
      genre: String(g.genre || 'Action'),
      releaseYear: g.releaseYear || seed?.releaseYear,
      taglineEn: g.taglineEn || seed?.taglineEn,
      taglineAr: g.taglineAr || seed?.taglineAr,
      description_en: String(g.description_en || g.descriptionEn || seed?.descriptionEn || ''),
      description_ar: String(g.description_ar || g.descriptionAr || seed?.descriptionAr || ''),
      accent_color: String(g.accent_color || g.accentColor || seed?.accentColor || '#377DFF'),
      coverImage: g.coverImage || seed?.coverImage,
      heroImage: g.heroImage || seed?.heroImage,
    };
  });

  // Throttled scroll progress for smooth 3D hero transition
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Scroll-driven True3DPortrait progress (0 -> 1, exact 1:1 reverse on scroll up)
  useEffect(() => {
    registerMotion();
    const el = identityStageRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 80px',
      end: 'bottom 70%',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        identityProgressRef.current = self.progress;
      },
    });
    identityProgressRef.current = st.progress;
    return () => st.kill();
  }, []);

  // Authored GSAP choreography: subtle hero exit parallax + staggered bus-trace rows
  useEffect(() => {
    registerMotion();
    if (reducedMotion || !containerRef.current) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const root = containerRef.current;
      if (!root) return;

      const traceRows = root.querySelectorAll<HTMLElement>('[data-trace-row]');
      if (traceRows.length > 0) {
        gsap.from(traceRows, {
          x: isAr ? 18 : -18,
          opacity: 0,
          duration: EMAD_DURATION.standard,
          ease: 'emadExpo',
          stagger: EMAD_STAGGER.rows,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: traceRows[0],
            start: 'top 86%',
            once: true,
          },
        });
      }

      const heroCopy = root.querySelector<HTMLElement>('[data-hero-copy]');
      if (heroCopy && window.matchMedia('(min-width: 1024px)').matches) {
        gsap.to(heroCopy, {
          y: -36,
          ease: 'none',
          scrollTrigger: {
            trigger: '#ch-boot',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    });

    return () => mm.revert();
  }, [isAr, reducedMotion]);

  const copyEmail = () => {
    navigator.clipboard?.writeText('emad.abdelhalim.dev@gmail.com').catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  return (
    <div ref={containerRef} className="relative overflow-x-clip">
      <ScrollHud chapters={CHAPTERS} />

      {/* ============================================================
          INTRO — Editorial Personal Identity + Real 3D Bust
         ============================================================ */}
      <section
        id="ch-boot"
        className="relative mx-auto flex min-h-[540px] max-w-7xl items-center px-4 py-8 sm:px-6 lg:min-h-[min(calc(100vh-64px),840px)] lg:px-8 lg:py-12"
      >
        <div className="grid w-full min-w-0 grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT 7 COLS: Real Portrait + Display Typography + Minimal CTAs */}
          <div data-hero-copy className="min-w-0 space-y-7 lg:col-span-7">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div
                className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[#0E1320] shadow-xl transition-transform duration-300 hover:-translate-y-0.5 hover:scale-[1.03] sm:h-32 sm:w-32 lg:h-36 lg:w-36"
                data-cursor="VIEW"
              >
                <img
                  src={`${baseUrl}images/emad-github-avatar.jpg`}
                  alt="Emad Abdelhalim Ahmed official portrait"
                  className="h-full w-full object-cover object-top"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 end-2 h-3 w-3 rounded-full border-2 border-[#08090C] bg-[#10B981]"
                />
              </div>
              <div className="min-w-0 max-w-full space-y-1">
                <p
                  className={`font-mono-tech text-xs font-semibold text-[var(--text-primary)] ${
                    isAr ? 'tracking-normal' : 'uppercase tracking-[0.14em]'
                  }`}
                >
                  {isAr ? 'عماد عبد الحليم أحمد' : 'Emad Abdelhalim Ahmed'}
                </p>
                <p className="break-words text-xs text-[var(--text-muted)] sm:text-sm">
                  {isAr
                    ? 'القاهرة، مصر · متخصص هاردوير ومطور بالذكاء الاصطناعي'
                    : 'Cairo, Egypt · Hardware Specialist & AI-Assisted Developer'}
                </p>
                <a
                  href="#ch-identity"
                  className="inline-flex min-h-8 items-center font-mono-tech text-[11px] font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
                >
                  {isAr ? 'استكشف القصة وخاصية Depth Scan ←' : 'Read personal story & Depth Scan →'}
                </a>
                {spiderSense && (
                  <p className="font-mono-tech text-[10px] font-bold tracking-wider text-[#EF4444]">
                    SPIDER-SENSE ONLINE
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <SplitHeading
                as="h1"
                trigger="mount"
                className="font-display font-bold leading-[0.95] tracking-[-0.04em]"
                style={{ fontSize: 'clamp(2.75rem, 5.8vw, 5.25rem)' }}
              >
                {isAr ? (
                  <>
                    <span className="text-[var(--text-primary)]">عماد</span>{' '}
                    <span className="text-[var(--accent)]">كودر</span>
                  </>
                ) : (
                  <>
                    <span className="text-[var(--text-primary)]">Emad</span>{' '}
                    <span className="text-[var(--accent)]">Coder</span>
                  </>
                )}
              </SplitHeading>

              <p className="font-display text-xl font-medium tracking-tight text-[var(--text-secondary)] sm:text-2xl">
                {isAr
                  ? String(profile?.tagline_primary_ar || 'أُصلِح. أبني. أُبرمج.')
                  : String(profile?.tagline_primary_en || 'I Fix. I Build. I Code.')}
              </p>

              <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-[15px]">
                {isAr
                  ? 'أجمع بين 10 سنوات من الخبرة العملية في الهاردوير وتجميع الأجهزة و3 سنوات في تطوير الويب والأنظمة المدعومة بالذكاء الاصطناعي.'
                  : 'Combining 10 years of hands-on PC hardware and diagnostics with 3 years of building web platforms, Telegram bots, and interactive digital worlds.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Magnetic>
                <a
                  href="#ch-systems"
                  className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 sm:px-6 sm:py-3"
                  style={{
                    backgroundColor: isLight ? '#0B0E14' : '#F5F7FA',
                    color: isLight ? '#F5F7FA' : '#08090C',
                  }}
                >
                  <span>{t.exploreBtn}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </a>
              </Magnetic>

              <Magnetic>
                <Link
                  to="/contact"
                  className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] sm:px-6 sm:py-3"
                >
                  <span>{t.contactBtn}</span>
                </Link>
              </Magnetic>

              <button
                type="button"
                onClick={() => setHeroModel(heroModel === 'mask' ? 'core' : 'mask')}
                className="min-h-11 px-2 font-mono-tech text-[11px] text-[var(--text-muted)] underline-offset-4 transition hover:text-[var(--accent-text)] hover:underline"
              >
                {heroModel === 'mask'
                  ? isAr ? 'عرض نواة المعالج 3D' : 'View Silicon Core'
                  : isAr ? 'عرض المجسم الرئيسي 3D' : 'View 3D Hero Bust'}
              </button>

              {heroModel === 'core' && (
                <button
                  type="button"
                  onClick={() => setExploded(!exploded)}
                  className="min-h-11 px-2 font-mono-tech text-[11px] text-[var(--accent-secondary)] underline-offset-4 hover:underline"
                >
                  {exploded ? t.assembleBtn : t.explodeBtn}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--hairline)] pt-5 font-mono-tech text-[11px] text-[var(--text-muted)]">
              {isAr ? (
                <>
                  <span><strong className="num text-[var(--text-primary)]">10 سنوات</strong> هاردوير</span>
                  <span><strong className="num text-[var(--text-primary)]">3 سنوات</strong> برمجة</span>
                  <span><strong className="text-[var(--text-primary)]">بكالوريوس</strong> نظم المعلومات</span>
                </>
              ) : (
                <>
                  <span><strong className="num text-[var(--text-primary)]">10 yrs</strong> Hardware</span>
                  <span><strong className="num text-[var(--text-primary)]">3 yrs</strong> Programming</span>
                  <span><strong className="text-[var(--text-primary)]">B.Sc.</strong> Information Systems</span>
                </>
              )}
            </div>
          </div>

          {/* RIGHT 5 COLS: Dedicated Aspect-Aware 3D Bust Stage */}
          <div className="relative mx-auto w-full min-w-0 max-w-md lg:col-span-5 lg:max-w-none" data-cursor="3D">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 rounded-full opacity-45 blur-3xl sm:inset-10"
              style={{
                background:
                  heroModel === 'mask'
                    ? 'radial-gradient(circle, rgba(220,38,38,0.22) 0%, rgba(55,125,255,0.16) 55%, transparent 75%)'
                    : 'radial-gradient(circle, rgba(55,125,255,0.26) 0%, rgba(245,158,11,0.14) 55%, transparent 75%)',
              }}
            />

            <div className="relative">
              <HeroStageLoader enabled={heroModel === 'mask'} />
              <SceneContainer
                transparent
                fov={heroModel === 'mask' ? 34 : 42}
                className={`relative z-10 h-[340px] w-full sm:h-[440px] md:h-[480px] lg:h-[560px] ${
                  heroModel === 'mask' ? '[mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]' : ''
                }`}
                cameraPosition={heroModel === 'mask' ? [0, 0.08, 2.55] : [0, 2.8, 7.6]}
                ariaLabel={
                  heroModel === 'mask'
                    ? 'Interactive 3D Spider-Man Head and Shoulders Bust'
                    : 'Interactive 3D Explodable Silicon Processor Core'
                }
                fallback={
                  <img
                    src={`${baseUrl}images/studio-workstation.jpg`}
                    alt="Custom desktop PC workstation"
                    className="h-full w-full rounded-2xl object-cover"
                  />
                }
              >
                {heroModel === 'mask' ? (
                  <ArachnidMaskScene
                    scrollProgress={scrollProgress}
                    onPulse={(clicks) => {
                      if (clicks >= 3) setSpiderSense(true);
                    }}
                  />
                ) : (
                  <SiliconCoreScene
                    scrollProgress={scrollProgress}
                    exploded={exploded}
                    selectedStratum={selectedStratum}
                    onSelectStratum={setSelectedStratum}
                  />
                )}
              </SceneContainer>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
              <span>
                {heroModel === 'mask'
                  ? isAr
                    ? 'حرّك المؤشر للتتبع · انقر للتفاعل'
                    : 'Move pointer to track · Click for reaction'
                  : selectedStratum
                    ? isAr ? STRATUM_INFO[selectedStratum].ar : STRATUM_INFO[selectedStratum].en
                    : isAr ? 'نواة السيليكون التفاعلية' : 'Interactive Silicon Core'}
              </span>
              {heroModel === 'mask' && (
                <span>
                  {isAr ? 'نموذج ثلاثي الأبعاد: ' : '3D model: '}
                  <bdi dir="ltr">
                    <a
                      href="https://sketchfab.com/3d-models/spider-man-spider-man-no-way-home-2cb11e591cc44357bffc6e23931a78e2"
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-[var(--accent-text)]"
                    >
                      Spiderware
                    </a>{' '}
                    (CC-BY-4.0)
                  </bdi>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          IDENTITY — Scroll-Driven 3D Point-Cloud Portrait & Bus Trace
         ============================================================ */}
      <section
        id="ch-identity"
        ref={identityStageRef}
        className="relative mx-auto max-w-7xl scroll-mt-20 border-t border-[var(--hairline)] px-4 sm:px-6 lg:min-h-[190vh]"
      >
        <div className="flex items-center py-8 lg:sticky lg:top-20 lg:min-h-[calc(100vh-5rem)] lg:py-12">
          <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="min-w-0 space-y-6 lg:col-span-6">
              <SplitHeading
                as="h2"
                className="font-display text-3xl font-bold leading-tight tracking-[-0.03em] sm:text-5xl"
              >
                {isAr
                  ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                  : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
              </SplitHeading>

              <p className="max-w-prose text-base leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
              </p>

              {/* Hardware-to-Code System Bus Trace */}
              <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                {BUS_TRACE.map((row) => (
                  <div
                    key={row.idx}
                    data-trace-row
                    className="grid grid-cols-12 items-center gap-2 py-3.5 text-xs transition-colors hover:bg-[var(--accent-soft)]/35 hover:px-2"
                  >
                    <span className="num col-span-1 font-mono-tech text-[var(--text-muted)]">{row.idx}</span>
                    <div className="col-span-8 min-w-0">
                      <p className="break-words font-mono-tech text-[11px] font-semibold text-[var(--accent-text)] sm:text-xs">
                        <bdi dir="ltr">{row.node}</bdi>
                      </p>
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        {isAr ? row.labelAr : row.labelEn}
                      </p>
                    </div>
                    <span className="num col-span-3 text-end font-mono-tech font-semibold text-[var(--accent-secondary)]">
                      {row.meta}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                to="/about"
                className="group inline-flex min-h-10 items-center gap-2 font-mono-tech text-xs font-semibold text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                <span>{isAr ? 'استكشف صفحة الهوية والأفاتار والتعليم' : 'Full profile, journey & education'}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>

            <div className="row-start-1 flex min-w-0 items-center justify-center lg:col-span-6 lg:row-auto">
              <InteractivePortrait scrollProgressRef={identityProgressRef} size="editorial" />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SILICON & LAB — Hardware Photography + Interactive Domain Tabs
         ============================================================ */}
      <section id="ch-silicon" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <BezelPanel coreClassName="overflow-hidden p-0">
              <div className="relative overflow-hidden bg-[#080B12]">
                <img
                  src={`${baseUrl}images/hardware-circuit.jpg`}
                  alt="Detailed computer circuit board and processor architecture"
                  loading="lazy"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </BezelPanel>
            <p className="px-1 font-mono-tech text-[11px] text-[var(--text-muted)]">
              {isAr
                ? 'تشخيص الهاردوير، تخطيط التوافق، وأنظمة التشغيل'
                : 'Hardware diagnostics, compatibility planning & operating systems'}
            </p>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap gap-5 border-b border-[var(--hairline)]">
              {LAB_TABS.map((item) => {
                const active = activeLabTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveLabTab(item.id)}
                    className={`min-h-11 border-b-2 pb-2 font-mono-tech text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isAr ? item.labelAr : item.labelEn}
                  </button>
                );
              })}
            </div>

            <SplitHeading
              as="h2"
              className="font-display text-3xl font-bold leading-tight tracking-[-0.025em] sm:text-4xl"
            >
              {isAr ? lab.titleAr : lab.titleEn}
            </SplitHeading>

            <p className="max-w-prose text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr ? lab.descAr : lab.descEn}
            </p>

            <div className="pt-2">
              <Link
                to={lab.to}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                {activeLabTab === 'pc' && <Cpu className="h-4 w-4" aria-hidden="true" />}
                {activeLabTab === 'laptop' && <Wrench className="h-4 w-4" aria-hidden="true" />}
                {activeLabTab === 'os' && <Monitor className="h-4 w-4" aria-hidden="true" />}
                <span>{isAr ? lab.ctaAr : lab.ctaEn}</span>
                <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SELECTED SYSTEMS — Real Screenshots + Editorial Tab Rail
         ============================================================ */}
      <section id="ch-systems" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SplitHeading
            as="h2"
            className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-5xl"
          >
            {isAr ? 'مشاريع حقيقية بلقطات حية' : 'Real Platforms. Real Screenshots.'}
          </SplitHeading>
          <Link
            to="/projects"
            className="inline-flex min-h-10 items-center gap-1.5 font-mono-tech text-xs font-semibold text-[var(--accent-text)] hover:underline"
          >
            <span>{isAr ? 'كل المشاريع' : 'All case studies'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Clean Underline Project Selector Rail */}
        <div
          role="tablist"
          aria-label={isAr ? 'اختر مشروعاً للعرض' : 'Select project'}
          className="mb-10 flex flex-wrap gap-x-6 gap-y-1 border-b border-[var(--hairline)]"
        >
          {projects.map((p, idx) => {
            const active = idx === activeProjIdx;
            return (
              <button
                key={String(p.slug)}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveProjIdx(idx)}
                className={`inline-flex min-h-11 items-center gap-2 border-b-2 font-mono-tech text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className={`num ${active ? 'text-[var(--accent-text)]' : ''}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{String(p.title_en).split(' — ')[0]}</span>
              </button>
            );
          })}
        </div>

        {activeProj && (
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {activeProj.slug === 'smart-cash-gateway' ? (
                <SmartCashArchitectureVisual />
              ) : activeProj.slug === 'larose-js' ? (
                <LaRoseLibraryVisual />
              ) : !activeProj.previewImage ? (
                <SmartCashArchitectureVisual />
              ) : (
                <BezelPanel coreClassName="overflow-hidden p-0">
                  <div className="group bg-[#0A0E17]">
                    <div className="flex items-center justify-between border-b border-white/10 bg-[#111520] px-4 py-2.5">
                      <div className="flex gap-1.5" aria-hidden="true">
                        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#377DFF]" />
                      </div>
                      <span className="truncate px-3 font-mono-tech text-[11px] text-[#8B93A1]">
                        {String(activeProj.live_url || activeProj.repo_url || activeProj.slug)}
                      </span>
                      <span className="shrink-0 font-mono-tech text-[10px] text-[#10B981]">LIVE</span>
                    </div>
                    <div className="overflow-hidden bg-[#06080C]">
                      <img
                        src={`${baseUrl}${String(activeProj.previewImage).replace(/^\//, '')}`}
                        alt={String(activeProj.title_en)}
                        className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                </BezelPanel>
              )}
            </div>

            <div className="space-y-5 lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
                <span className="num text-[var(--accent-text)]">
                  {String(activeProjIdx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
                </span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="uppercase text-[var(--text-muted)]">{String(activeProj.project_status || 'active')}</span>
                {activeProj.visibility === 'private_showcase' && (
                  <span className="inline-flex items-center gap-1 text-[var(--accent-secondary)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Private Overview
                  </span>
                )}
              </div>

              <h3 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {isAr ? String(activeProj.title_ar) : String(activeProj.title_en)}
              </h3>

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(activeProj.summary_ar) : String(activeProj.summary_en)}
              </p>

              <p className="border-s-2 border-[var(--accent)] ps-4 text-xs leading-relaxed text-[var(--text-muted)]">
                {isAr ? String(activeProj.solution_ar) : String(activeProj.solution_en)}
              </p>

              <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                {(Array.isArray(activeProj.technologies) ? activeProj.technologies : []).join(' · ')}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={`/projects/${String(activeProj.slug)}`}
                  className="group inline-flex min-h-11 items-center gap-2 border-b-2 border-[var(--accent)] text-sm font-semibold text-[var(--text-primary)] transition hover:text-[var(--accent-text)]"
                >
                  <span>{translations[language].common.viewDetails}</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                </Link>
                {activeProj.live_url ? (
                  <a
                    href={String(activeProj.live_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
                {activeProj.repo_url ? (
                  <a
                    href={String(activeProj.repo_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ============================================================
          LIVE SIGNALS — Public GitHub API
         ============================================================ */}
      <section id="ch-signals" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="mb-10">
          <SplitHeading
            as="h2"
            className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-4xl"
          >
            {isAr ? 'نشاط مباشر من GitHub' : 'Live Activity from @emadcode'}
          </SplitHeading>
        </div>
        <GitHubSignals />
      </section>

      {/* ============================================================
          GAMING SANCTUARY — Official Art & 3D Fanned Cover Deck
         ============================================================ */}
      <section id="ch-gaming" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="mb-10">
          <SplitHeading
            as="h2"
            className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-5xl"
          >
            {isAr ? 'الألعاب المفضلة على PC و PlayStation' : 'Off The Clock — Favorite Worlds'}
          </SplitHeading>
        </div>
        <GamingShowcase games={showcaseGames} showLoungeLink />
      </section>

      {/* ============================================================
          OPEN SIGNAL — Closing Split + Embedded Terminal in BezelPanel
         ============================================================ */}
      <section id="ch-signal" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-6">
            <SplitHeading
              as="h2"
              className="font-display font-bold leading-[0.97] tracking-[-0.035em]"
              style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
            >
              {isAr ? (
                <>
                  من الهاردوير <span className="text-[var(--accent)]">إلى العوالم الرقمية.</span>
                </>
              ) : (
                <>
                  From Hardware to <span className="text-[var(--accent)]">Digital Worlds.</span>
                </>
              )}
            </SplitHeading>
            <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'متاح لتطوير المواقع، بوتات تيليجرام، تجميع أجهزة الكمبيوتر الاحترافية، وتشخيص الأعطال.'
                : 'Reach out for web development, Telegram bots, custom PC builds, or technical diagnostics.'}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-xs font-semibold transition hover:border-[var(--accent)] sm:text-sm"
              >
                <bdi dir="ltr" className="truncate">emad.abdelhalim.dev@gmail.com</bdi>
                {copiedEmail ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                )}
              </button>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                <span>{t.contactBtn}</span>
                <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 font-mono-tech text-xs text-[var(--text-muted)]">
              <a href="https://github.com/emadcode" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 hover:text-[var(--accent-text)]">
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a href="https://www.linkedin.com/in/emad-abdel-halim-" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 hover:text-[var(--accent-text)]">
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a href="https://wa.me/201028835231" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 hover:text-[var(--accent-text)]">
                <span>WhatsApp</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link to="/os" className="inline-flex min-h-9 items-center gap-1 hover:text-[var(--accent-text)]">
                <span>EMAD OS</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <BezelPanel className="min-w-0 lg:col-span-6" coreClassName="overflow-hidden p-0">
            <div className="bg-[#08090C]">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#11141B] px-4 py-2.5 font-mono-tech text-xs">
                <span className="text-[#5A97FF]">● EMAD@SYSTEM: ~</span>
                <span className="text-[#8E97A6]">Try: neofetch, gaming, projects</span>
              </div>
              <div className="h-[340px]">
                <TerminalPane embedded />
              </div>
            </div>
          </BezelPanel>
        </div>
      </section>
    </div>
  );
}

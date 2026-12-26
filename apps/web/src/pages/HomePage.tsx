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
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BezelPanel } from '../components/BezelPanel.js';
import { GamingShowcase, type ShowcaseGame } from '../components/GamingShowcase.js';
import { GitHubSignals } from '../components/GitHubSignals.js';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { Magnetic } from '../components/MagneticButton.js';
import { ScrollHud } from '../components/ScrollHud.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { SplitHeading } from '../components/SplitHeading.js';
import { SystemArchitectureSchematic } from '../components/SystemArchitectureSchematic.js';
import { TerminalPane } from '../components/TerminalWidget.js';
import type { CoreStratumId } from '../components/three/SiliconCoreScene.js';
import { fetchGamingWithFallback, fetchProfileWithFallback, fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { EMAD_DURATION, EMAD_STAGGER, gsap, registerMotion, ScrollTrigger } from '../lib/motion.js';
import { isWeakDevice, isWebGLAvailable } from '../lib/webgl.js';
import { useAppStore } from '../store/useAppStore.js';

const LazyHero3DStage = lazy(() => import('../components/three/Hero3DStage.js'));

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
  const { language, theme, reducedMotion, classicMode } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const t = translations[language].hero;
  const baseUrl = import.meta.env.BASE_URL;

  const containerRef = useRef<HTMLDivElement>(null);
  const [canRenderHero3D] = useState(() => isWebGLAvailable() && !isWeakDevice());
  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroModel, setHeroModel] = useState<'mask' | 'core'>('mask');
  const [spiderSense, setSpiderSense] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedStratum, setSelectedStratum] = useState<CoreStratumId | null>('gpu');
  const [activeLabTab, setActiveLabTab] = useState<'pc' | 'laptop' | 'os'>('pc');
  const [fixedTickets, setFixedTickets] = useState<Record<string, boolean>>({});
  const [copiedEmail, setCopiedEmail] = useState(false);

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });
  const { data: gamingData } = useQuery({ queryKey: ['gaming'], queryFn: fetchGamingWithFallback });

  const profile = profileData?.profile;
  const projects = projectsData?.projects ?? [];
  const featuredTicketSlugs = new Set(['smartservicesbot', 'smart-cash-gateway', 'larose-js']);
  const primaryTickets = projects.filter((p) => featuredTicketSlugs.has(String(p.slug)));
  const secondaryTickets = projects.filter((p) => !featuredTicketSlugs.has(String(p.slug)));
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

  // Authored GSAP choreography: subtle hero exit parallax, bus-trace fill, and staggered rows
  useEffect(() => {
    registerMotion();
    const root = containerRef.current;
    if (!root) return;

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const fillLine = root.querySelector<HTMLElement>('[data-timeline-fill]');
    if (prefersReduced) {
      if (fillLine) fillLine.style.transform = 'scaleY(1)';
      return;
    }

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (fillLine) {
        gsap.fromTo(
          fillLine,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: fillLine.parentElement ?? fillLine,
              start: 'top 78%',
              end: 'bottom 62%',
              scrub: true,
            },
          },
        );
      }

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

  // Repair ticket Open -> Fixed scroll transition (respects reduced motion)
  useEffect(() => {
    if (projects.length === 0) return;
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      const allFixed: Record<string, boolean> = {};
      for (const p of projects) allFixed[String(p.slug)] = true;
      setFixedTickets(allFixed);
      return;
    }

    registerMotion();
    const root = containerRef.current;
    if (!root) return;
    const triggers: ScrollTrigger[] = [];
    const cards = root.querySelectorAll<HTMLElement>('[data-repair-ticket]');
    cards.forEach((card) => {
      const slug = card.dataset.repairTicket;
      if (!slug) return;
      const st = ScrollTrigger.create({
        trigger: card,
        start: 'top 80%',
        once: true,
        onEnter: () => {
          setFixedTickets((prev) => (prev[slug] ? prev : { ...prev, [slug]: true }));
        },
      });
      triggers.push(st);
    });
    return () => {
      triggers.forEach((st) => st.kill());
    };
  }, [projects, reducedMotion]);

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
                className="group relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl border border-[var(--hairline-strong)] shadow-xl transition-transform duration-300 hover:-translate-y-0.5 sm:w-32 lg:w-36"
                data-cursor="VIEW"
              >
                <img
                  src={`${baseUrl}images/emad-github-avatar.jpg`}
                  alt="Emad Abdelhalim Ahmed"
                  className="h-full w-full object-cover object-top"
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
                  {isAr ? 'اقرأ القصة الكاملة ←' : 'Read personal story →'}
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
                  ? 'أُصلِح وأُجمّع أجهزة الكمبيوتر، وأبني المواقع وبوتات تيليجرام.'
                  : 'I repair and build PCs, and I make websites and Telegram bots.'}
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

            {!classicMode && canRenderHero3D ? (
              <Suspense
                fallback={
                  <img
                    src={`${baseUrl}images/studio-workstation.jpg`}
                    alt="Custom desktop PC workstation"
                    className="h-[340px] w-full rounded-2xl object-cover sm:h-[440px] md:h-[480px] lg:h-[560px]"
                  />
                }
              >
                <LazyHero3DStage
                  heroModel={heroModel}
                  scrollProgress={scrollProgress}
                  exploded={exploded}
                  selectedStratum={selectedStratum}
                  onSelectStratum={setSelectedStratum}
                  onSpiderSense={() => setSpiderSense(true)}
                  fallback={
                    <img
                      src={`${baseUrl}images/studio-workstation.jpg`}
                      alt="Custom desktop PC workstation"
                      className="h-full w-full rounded-2xl object-cover"
                    />
                  }
                />
              </Suspense>
            ) : (
              <img
                src={`${baseUrl}images/studio-workstation.jpg`}
                alt="Custom desktop PC workstation"
                className="h-[340px] w-full rounded-2xl border border-[var(--hairline-strong)] object-cover sm:h-[440px] md:h-[480px] lg:h-[560px]"
              />
            )}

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
          IDENTITY — Verified Story, Bus Trace & Architecture Schematic
         ============================================================ */}
      <section
        id="ch-identity"
        className="relative mx-auto max-w-7xl scroll-mt-20 border-t border-[var(--hairline)] px-4 py-20 sm:px-6 lg:py-24"
      >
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

              {/* Hardware-to-Code System Bus Trace with Scroll-Filling Rail */}
              <div className="relative divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] ps-5">
                <div
                  aria-hidden="true"
                  className="absolute bottom-3 start-0 top-3 w-[2px] overflow-hidden rounded-full bg-[var(--hairline-strong)]"
                >
                  <div
                    data-timeline-fill
                    className="h-full w-full origin-top rounded-full bg-[var(--accent)]"
                    style={{ transform: reducedMotion ? 'scaleY(1)' : 'scaleY(0)' }}
                  />
                </div>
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

            <div className="flex min-w-0 items-center justify-center lg:col-span-6">
              <SystemArchitectureSchematic isAr={isAr} />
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
          SELECTED SYSTEMS — Repair Tickets (Symptom / Fix / Result)
         ============================================================ */}
      <section id="ch-systems" className="relative mx-auto max-w-7xl border-t border-[var(--hairline)] px-4 py-24 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <SplitHeading
              as="h2"
              className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-5xl"
            >
              {isAr ? 'تذاكر المشاريع والأنظمة' : 'Project Repair Tickets'}
            </SplitHeading>
            <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'كل مشروع موثّق بنموذج صيانة عملي: المشكلة، الحل، والنتيجة الفعلية من بيانات المشروع.'
                : 'Each project documented like a workshop repair ticket: symptom, fix, and verified result.'}
            </p>
          </div>
          <Link
            to="/projects"
            className="inline-flex min-h-10 items-center gap-1.5 font-mono-tech text-xs font-semibold text-[var(--accent-text)] hover:underline"
          >
            <span>{isAr ? 'كل المشاريع' : 'All case studies'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Featured Repair Tickets */}
        <div className="space-y-8">
          {primaryTickets.map((proj, idx) => {
            const slug = String(proj.slug);
            const isPrivate = proj.visibility === 'private_showcase';
            const isFixed = Boolean(fixedTickets[slug]);
            const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
            return (
              <article
                key={slug}
                data-repair-ticket={slug}
                className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-xs">
                    <span className="num font-semibold text-[var(--text-muted)]">
                      {`TICKET #${String(idx + 1).padStart(2, '0')}`}
                    </span>
                    <span className="text-[var(--hairline-strong)]">·</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {isAr ? String(proj.title_ar) : String(proj.title_en)}
                    </span>
                    {isPrivate && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {isAr ? 'خاص — بدون روابط خارجية' : 'Private — No External Links'}
                      </span>
                    )}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-tech text-[11px] font-semibold transition-all duration-200 ${
                      isFixed
                        ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500 scale-100 opacity-100'
                        : 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#F59E0B] scale-95 opacity-90'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${isFixed ? 'bg-emerald-500' : 'bg-[#F59E0B]'}`}
                    />
                    {isFixed ? (isAr ? 'تم الإصلاح' : 'Fixed') : (isAr ? 'مفتوحة' : 'Open')}
                  </span>
                </div>

                <div className="grid items-stretch gap-6 p-5 sm:p-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    {slug === 'smart-cash-gateway' ? (
                      <SmartCashArchitectureVisual />
                    ) : slug === 'larose-js' ? (
                      <LaRoseLibraryVisual />
                    ) : proj.previewImage ? (
                      <div className="overflow-hidden rounded-xl border border-[var(--hairline)] bg-[#06080C]">
                        <img
                          src={`${baseUrl}${String(proj.previewImage).replace(/^\//, '')}`}
                          alt={String(proj.title_en)}
                          loading="lazy"
                          className="aspect-[16/10] w-full object-cover object-top"
                        />
                      </div>
                    ) : (
                      <SmartCashArchitectureVisual />
                    )}
                  </div>

                  <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                    <dl className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-primary)]/50 p-3.5">
                        <dt className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                          {isAr ? 'المشكلة (Symptom)' : 'Symptom'}
                        </dt>
                        <dd className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isAr ? String(proj.problem_ar || proj.summary_ar) : String(proj.problem_en || proj.summary_en)}
                        </dd>
                      </div>
                      <div className="space-y-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-primary)]/50 p-3.5">
                        <dt className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                          {isAr ? 'الحل (Fix)' : 'Fix'}
                        </dt>
                        <dd className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isAr ? String(proj.solution_ar || '') : String(proj.solution_en || '')}
                        </dd>
                      </div>
                      <div className="space-y-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-primary)]/50 p-3.5">
                        <dt className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
                          {isAr ? 'النتيجة (Result)' : 'Result'}
                        </dt>
                        <dd className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isAr ? String(proj.results_ar || proj.summary_ar) : String(proj.results_en || proj.summary_en)}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4">
                      <p className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                        {techs.join(' · ')}
                      </p>
                      <div className="flex flex-wrap items-center gap-4">
                        <Link
                          to={`/projects/${slug}`}
                          className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] underline-offset-4 hover:text-[var(--accent-text)] hover:underline"
                        >
                          <span>{translations[language].common.viewDetails}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        {!isPrivate && proj.live_url ? (
                          <a
                            href={String(proj.live_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
                          >
                            <span>{translations[language].common.liveDemo}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                        {!isPrivate && proj.repo_url ? (
                          <a
                            href={String(proj.repo_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                          >
                            <span>GitHub</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Secondary Compact Tickets */}
        {secondaryTickets.length > 0 && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {secondaryTickets.map((proj, idx) => {
              const slug = String(proj.slug);
              const isPrivate = proj.visibility === 'private_showcase';
              const isFixed = Boolean(fixedTickets[slug]);
              const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
              return (
                <article
                  key={slug}
                  data-repair-ticket={slug}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="num font-mono-tech text-xs font-semibold text-[var(--text-muted)]">
                        {`TICKET #${String(primaryTickets.length + idx + 1).padStart(2, '0')}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold transition-all duration-200 ${
                          isFixed
                            ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-500'
                            : 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#F59E0B]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${isFixed ? 'bg-emerald-500' : 'bg-[#F59E0B]'}`}
                        />
                        {isFixed ? (isAr ? 'تم الإصلاح' : 'Fixed') : (isAr ? 'مفتوحة' : 'Open')}
                      </span>
                    </div>

                    {proj.previewImage ? (
                      <div className="overflow-hidden rounded-xl border border-[var(--hairline)] bg-[#06080C]">
                        <img
                          src={`${baseUrl}${String(proj.previewImage).replace(/^\//, '')}`}
                          alt={String(proj.title_en)}
                          loading="lazy"
                          className="aspect-[16/9] w-full object-cover object-top"
                        />
                      </div>
                    ) : null}

                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                      {isAr ? String(proj.title_ar) : String(proj.title_en)}
                    </h3>

                    <dl className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      <div>
                        <dt className="inline font-mono-tech text-[10px] font-semibold uppercase text-[#F59E0B]">
                          {isAr ? 'المشكلة: ' : 'Symptom: '}
                        </dt>
                        <dd className="inline">
                          {isAr ? String(proj.problem_ar || proj.summary_ar) : String(proj.problem_en || proj.summary_en)}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                          {isAr ? 'الحل: ' : 'Fix: '}
                        </dt>
                        <dd className="inline">
                          {isAr ? String(proj.solution_ar || '') : String(proj.solution_en || '')}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-mono-tech text-[10px] font-semibold uppercase text-emerald-500">
                          {isAr ? 'النتيجة: ' : 'Result: '}
                        </dt>
                        <dd className="inline">
                          {isAr ? String(proj.results_ar || proj.summary_ar) : String(proj.results_en || proj.summary_en)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3">
                    <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {techs.slice(0, 4).join(' · ')}
                    </p>
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/projects/${slug}`}
                        className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                      >
                        <span>{translations[language].common.viewDetails}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {!isPrivate && proj.repo_url ? (
                        <a
                          href={String(proj.repo_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                        >
                          <span>GitHub</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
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

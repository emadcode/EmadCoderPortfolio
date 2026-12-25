import { VERIFIED_GAMING_LIBRARY } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Layers,
  Monitor,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GamingShowcase, type ShowcaseGame } from '../components/GamingShowcase.js';
import { GitHubSignals } from '../components/GitHubSignals.js';
import { InteractivePortrait } from '../components/InteractivePortrait.js';
import { LaRoseLibraryVisual } from '../components/LaRoseLibraryVisual.js';
import { Magnetic } from '../components/MagneticButton.js';
import { ScrollHud } from '../components/ScrollHud.js';
import { SmartCashArchitectureVisual } from '../components/SmartCashArchitectureVisual.js';
import { TerminalPane } from '../components/TerminalWidget.js';
import { ArachnidMaskScene } from '../components/three/ArachnidMaskScene.js';
import { SiliconCoreScene, type CoreStratumId } from '../components/three/SiliconCoreScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { fetchGamingWithFallback, fetchProfileWithFallback, fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  { id: 'ch-boot', label: 'BOOT' },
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
    node: 'engineering::code_and_alx()',
    labelEn: 'Web platforms, JS, Python & ALX program',
    labelAr: 'تطوير الويب وPython وتجربة ALX',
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
  const { language, theme, reducedMotion, setClassicMode, setTerminalOpen } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const t = translations[language].hero;
  const baseUrl = import.meta.env.BASE_URL;

  const containerRef = useRef<HTMLDivElement>(null);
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
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          },
        );
      });
    }, containerRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  const copyEmail = () => {
    navigator.clipboard?.writeText('emad.abdelhalim.dev@gmail.com').catch(() => {});
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  return (
    <div ref={containerRef} className="relative overflow-x-clip">
      <ScrollHud chapters={CHAPTERS} />

      {/* ============================================================
          01 / BOOT — Full-Bleed Unobstructed 3D Silicon Core Hero
         ============================================================ */}
      <section id="ch-boot" className="relative flex min-h-[calc(100vh-58px)] items-end overflow-hidden pb-24 pt-20 sm:pb-20" data-cursor="3D">
        {/* Crystal-Clear Unobstructed 3D Canvas */}
        <div className="absolute inset-0 z-0">
          <SceneContainer
            className="h-full w-full rounded-none border-0 bg-transparent"
            cameraPosition={heroModel === 'mask' ? [0, 0.25, 4.35] : [0, 1.15, 4.8]}
            ariaLabel={heroModel === 'mask' ? 'Interactive 3D Arachnid-Inspired Hero Mask' : 'Interactive 3D Explodable Silicon Processor Core'}
            fallback={
              <img
                src={`${baseUrl}images/hardware-circuit.jpg`}
                alt="Computer hardware circuit board"
                className="h-full w-full object-cover opacity-50"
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
          {/* Theme-aware readability fade — keeps 3D core vivid while guaranteeing text contrast */}
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-80 ${
              isLight
                ? 'bg-gradient-to-t from-[#F2F5FA] via-[#F2F5FA]/80 to-transparent'
                : 'bg-gradient-to-t from-[#06080C] via-[#06080C]/55 to-transparent'
            }`}
          />
        </div>

        {/* Hero Typography & Actions */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-between gap-10 px-4 sm:px-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs">
              <span dir="ltr" className="inline-flex items-center gap-2 text-[#10B981]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                01 / 07 · {t.status}
              </span>
              <span className="text-[var(--text-muted)]">|</span>
              <span className="text-[#F59E0B]">CAIRO, EG</span>
            </div>

            <h1
              className="font-display font-bold leading-[0.9] tracking-tight"
              style={{ fontSize: 'clamp(3.2rem, 8.8vw, 7.2rem)' }}
            >
              <span className="text-[var(--text-primary)]">EMAD</span>
              <span className="text-[#377DFF]">CODER</span>
            </h1>

            <p className="font-display text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
              {isAr
                ? String(profile?.tagline_primary_ar || 'أُصلِح. أبني. أُبرمج.')
                : String(profile?.tagline_primary_en || 'I Fix. I Build. I Code.')}{' '}
              <span className="text-[var(--text-muted)] font-normal">
                — {isAr ? 'متخصص هاردوير ومطور ويب وذكاء اصطناعي.' : 'Hardware Specialist & AI-Assisted Developer.'}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Magnetic>
                <a
                  href="#ch-systems"
                  className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#377DFF]/30 hover:bg-[#5390FF]"
                >
                  <span>{t.exploreBtn}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Magnetic>

              <Magnetic>
                <button
                  type="button"
                  onClick={() => setHeroModel(heroModel === 'mask' ? 'core' : 'mask')}
                  className="inline-flex items-center gap-2 rounded-md border border-[#EF4444]/60 bg-[#0A0E17]/80 px-5 py-3 font-mono-tech text-xs font-semibold text-[#F87171] backdrop-blur hover:bg-[#EF4444]/15"
                >
                  <Cpu className="h-4 w-4" />
                  <span>{heroModel === 'mask' ? 'Switch to Silicon Core' : 'Switch to Arachnid Mask'}</span>
                </button>
              </Magnetic>

              {heroModel === 'core' && (
                <Magnetic>
                  <button
                    type="button"
                    onClick={() => setExploded(!exploded)}
                    className="inline-flex items-center gap-2 rounded-md border border-[#F59E0B]/50 bg-[#0A0E17]/80 px-5 py-3 font-mono-tech text-xs font-semibold text-[#F59E0B] backdrop-blur hover:bg-[#F59E0B]/15"
                  >
                    <Layers className="h-4 w-4" />
                    <span>{exploded ? t.assembleBtn : t.explodeBtn}</span>
                  </button>
                </Magnetic>
              )}

              <button
                type="button"
                onClick={() => setTerminalOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-3 font-mono-tech text-xs text-[var(--text-secondary)] backdrop-blur hover:border-[#377DFF]"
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

          {/* Right Live Interactive Readout */}
          <div className="flex flex-col items-start gap-2 font-mono-tech text-[11px] lg:items-end lg:pb-12">
            {spiderSense && (
              <span className="rounded-full border border-[#EF4444]/60 bg-[#EF4444]/15 px-3 py-1 text-[10px] font-bold tracking-wider text-[#FCA5A5]">
                SPIDER-SENSE ONLINE · EASTER EGG
              </span>
            )}
            <span className="text-[#38BDF8]">
              {heroModel === 'mask'
                ? isAr
                  ? 'قناع تفاعلي ثلاثي الأبعاد مستوحى من عالم العنكبوت — يتحرك مع المؤشر'
                  : 'ORIGINAL ARACHNID-INSPIRED 3D MASK · MOVE OR CLICK'
                : selectedStratum
                  ? isAr
                    ? STRATUM_INFO[selectedStratum].ar
                    : STRATUM_INFO[selectedStratum].en
                  : ''}
            </span>
            <span className="text-[var(--text-muted)]">
              {isAr ? 'اضغط للتفاعل أو مرّر للاستكشاف' : 'CLICK TO PULSE · SCROLL TO EXPLORE ↓'}
            </span>
          </div>
        </div>
      </section>

      {/* ============================================================
          02 / IDENTITY — Hardware-to-Code Bus Trace + Real Workstation Photo
         ============================================================ */}
      <section id="ch-identity" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              02 / 07 · {isAr ? 'الهوية والمسار' : 'IDENTITY & TRACE'}
            </p>
            <h2 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
              {isAr
                ? String(profile?.full_name_ar || 'عماد عبد الحليم أحمد')
                : String(profile?.full_name_en || 'Emad Abdelhalim Ahmed')}
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr ? String(profile?.bio_ar || '') : String(profile?.bio_en || '')}
            </p>

            {/* Original Hardware-to-Code System Bus Trace */}
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {BUS_TRACE.map((row) => (
                <div key={row.idx} className="grid grid-cols-12 items-center gap-2 py-3.5 text-xs">
                  <span className="col-span-1 font-mono-tech text-[var(--text-muted)]">{row.idx}</span>
                  <div className="col-span-8">
                    <p className="font-mono-tech font-semibold text-[#38BDF8]">{row.node}</p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">
                      {isAr ? row.labelAr : row.labelEn}
                    </p>
                  </div>
                  <span className="col-span-3 text-right font-mono-tech font-bold text-[#F59E0B]">
                    {row.meta}
                  </span>
                </div>
              ))}
            </div>

            <Link
              to="/about"
              className="inline-flex items-center gap-2 font-mono-tech text-xs font-semibold text-[#377DFF] hover:underline"
            >
              <span>{isAr ? 'استكشف صفحة الهوية والأفاتار والتعليم' : 'FULL PROFILE, AVATAR & EDUCATION →'}</span>
            </Link>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <InteractivePortrait size="lg" />
            <div className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#0A0E17] shadow-2xl">
              <img
                src={`${baseUrl}images/studio-workstation.jpg`}
                alt="Custom desktop PC workstation and hardware environment"
                className="aspect-[16/8] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080C] via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 font-mono-tech text-[10px]">
                <span className="rounded bg-black/65 px-2.5 py-1 text-white backdrop-blur">
                  HARDWARE LAB · 10 YRS HANDS-ON
                </span>
                <span className="text-[#F59E0B]">CAIRO // EGYPT</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          03 / SILICON & LAB — Hardware Photo + Interactive Domain Tabs
         ============================================================ */}
      <section id="ch-silicon" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
              <img
                src={`${baseUrl}images/hardware-circuit.jpg`}
                alt="Detailed computer circuit board and processor architecture"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#06080C]/80 via-transparent to-[#377DFF]/20" />
              <div className="absolute left-5 top-5 rounded-full border border-[#F59E0B]/40 bg-black/75 px-3 py-1 font-mono-tech text-[11px] uppercase tracking-wider text-[#F59E0B] backdrop-blur">
                03 / 07 · SILICON &amp; DIAGNOSTICS
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div className="flex flex-wrap gap-2">
              {LAB_TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLabTab(item.id)}
                  className={`rounded-md border px-3.5 py-2 font-mono-tech text-xs font-semibold transition ${
                    activeLabTab === item.id
                      ? 'border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
                  }`}
                >
                  {isAr ? item.labelAr : item.labelEn}
                </button>
              ))}
            </div>

            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              {isAr ? lab.titleAr : lab.titleEn}
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {isAr ? lab.descAr : lab.descEn}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={lab.to}
                className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF]"
              >
                {activeLabTab === 'pc' && <Cpu className="h-4 w-4" />}
                {activeLabTab === 'laptop' && <Wrench className="h-4 w-4" />}
                {activeLabTab === 'os' && <Monitor className="h-4 w-4" />}
                <span>{isAr ? lab.ctaAr : lab.ctaEn}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          04 / SYSTEMS — Full-Viewport Split Showcase with REAL Screenshots
         ============================================================ */}
      <section id="ch-systems" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              04 / 07 · {isAr ? 'مكتبة الأنظمة والمشاريع' : 'SELECTED SYSTEMS'}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold sm:text-5xl">
              {isAr ? 'مشاريع حقيقية بلقطات حية' : 'Real Platforms. Real Screenshots.'}
            </h2>
          </div>
          <Link to="/projects" className="font-mono-tech text-xs font-semibold text-[#377DFF] hover:underline">
            {isAr ? 'كل المشاريع ←' : 'ALL CASE STUDIES →'}
          </Link>
        </div>

        {/* Project Switcher Tabs */}
        <div className="mb-8 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
          {projects.map((p, idx) => (
            <button
              key={String(p.slug)}
              type="button"
              onClick={() => setActiveProjIdx(idx)}
              className={`rounded-md px-3.5 py-2 font-mono-tech text-xs font-semibold transition ${
                idx === activeProjIdx
                  ? 'bg-[#377DFF] text-white'
                  : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
              }`}
            >
              {String(idx + 1).padStart(2, '0')} · {String(p.title_en).split(' — ')[0]}
            </button>
          ))}
        </div>

        {activeProj && (
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Real Screenshot Browser Mockup / Safe Schematic */}
            <div className="lg:col-span-7">
              {activeProj.slug === 'smart-cash-gateway' ? (
                <SmartCashArchitectureVisual />
              ) : activeProj.slug === 'larose-js' ? (
                <LaRoseLibraryVisual />
              ) : !activeProj.previewImage ? (
                <SmartCashArchitectureVisual />
              ) : (
                <div className="group overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#0C101A] shadow-2xl shadow-black/50 transition duration-500 hover:border-[#377DFF]/60">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[#111520] px-4 py-2.5">
                    <div className="flex gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#377DFF]" />
                    </div>
                    <span className="truncate font-mono-tech text-[11px] text-[#8B93A1]">
                      {String(activeProj.live_url || activeProj.repo_url || activeProj.slug)}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[#10B981]">LIVE</span>
                  </div>
                  <div className="overflow-hidden bg-[#06080C]">
                    <img
                      src={`${baseUrl}${String(activeProj.previewImage).replace(/^\//, '')}`}
                      alt={String(activeProj.title_en)}
                      className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Editorial Narrative */}
            <div className="space-y-5 lg:col-span-5">
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
                <span className="text-[#377DFF]">
                  {String(activeProjIdx + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
                </span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="uppercase text-[var(--text-muted)]">{String(activeProj.project_status || 'active')}</span>
                {activeProj.visibility === 'private_showcase' && (
                  <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Private Overview
                  </span>
                )}
              </div>

              <h3 className="font-display text-3xl font-bold sm:text-4xl">
                {isAr ? String(activeProj.title_ar) : String(activeProj.title_en)}
              </h3>

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {isAr ? String(activeProj.summary_ar) : String(activeProj.summary_en)}
              </p>

              <p className="border-s-2 border-[#377DFF] ps-4 text-xs leading-relaxed text-[var(--text-muted)]">
                {isAr ? String(activeProj.solution_ar) : String(activeProj.solution_en)}
              </p>

              <div className="flex flex-wrap gap-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {(Array.isArray(activeProj.technologies) ? activeProj.technologies : []).map((tech: string) => (
                  <span key={tech} className="rounded border border-[var(--border-subtle)] px-2 py-0.5">
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={`/projects/${String(activeProj.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#377DFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF]"
                >
                  <span>{translations[language].common.viewDetails}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                {activeProj.live_url ? (
                  <a
                    href={String(activeProj.live_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium hover:border-[#377DFF]"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : null}
                {activeProj.repo_url ? (
                  <a
                    href={String(activeProj.repo_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium hover:border-[#377DFF]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ============================================================
          05 / SIGNALS — Live GitHub API Activity & Towers
         ============================================================ */}
      <section id="ch-signals" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="mb-8">
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
            05 / 07 · {isAr ? 'نشاط GitHub المباشر' : 'LIVE GITHUB SIGNALS'}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            {isAr ? 'بيانات حية من @emadcode' : 'Real Public Activity from @emadcode'}
          </h2>
        </div>
        <GitHubSignals />
      </section>

      {/* ============================================================
          06 / OFF THE CLOCK — Cinematic Gaming Showcase with REAL Covers
         ============================================================ */}
      <section id="ch-gaming" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="mb-8">
          <p className="font-mono-tech text-xs uppercase tracking-widest text-[#F59E0B]">
            06 / 07 · {isAr ? 'عالم الألعاب' : 'GAMING SANCTUARY'}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold sm:text-5xl">
            {isAr ? 'الألعاب المفضلة على PC و PlayStation' : 'Off The Clock — Favorite Worlds'}
          </h2>
        </div>
        <GamingShowcase games={showcaseGames} showLoungeLink />
      </section>

      {/* ============================================================
          07 / SIGNAL — Closing Split + Embedded Live Terminal
         ============================================================ */}
      <section id="ch-signal" className="reveal-chapter relative mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-24 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              07 / 07 · {isAr ? 'قناة اتصال مفتوحة' : 'OPEN SIGNAL'}
            </p>
            <h2
              className="font-display font-bold leading-[0.95] tracking-tight"
              style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
            >
              {isAr ? (
                <>
                  من الهاردوير <span className="text-[#377DFF]">إلى العوالم الرقمية.</span>
                </>
              ) : (
                <>
                  From Hardware to <span className="text-[#377DFF]">Digital Worlds.</span>
                </>
              )}
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
              {isAr
                ? 'متاح لتطوير المواقع، بوتات تيليجرام، تجميع أجهزة الكمبيوتر الاحترافية، وتشخيص الأعطال.'
                : 'Reach out for web development, Telegram bots, custom PC builds, or technical diagnostics.'}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 font-mono-tech text-sm font-semibold hover:border-[#377DFF]"
              >
                <span>emad.abdelhalim.dev@gmail.com</span>
                {copiedEmail ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4 text-[#377DFF]" />}
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF]"
              >
                <span>{t.contactBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 font-mono-tech text-xs text-[var(--text-muted)]">
              <a href="https://github.com/emadcode" target="_blank" rel="noreferrer" className="hover:text-[#377DFF]">
                GitHub ↗
              </a>
              <a href="https://www.linkedin.com/in/emad-abdel-halim-" target="_blank" rel="noreferrer" className="hover:text-[#377DFF]">
                LinkedIn ↗
              </a>
              <a href="https://wa.me/201028835231" target="_blank" rel="noreferrer" className="hover:text-[#377DFF]">
                WhatsApp ↗
              </a>
              <Link to="/os" className="hover:text-[#377DFF]">
                EMAD OS ↗
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#222836] bg-[#08090C] shadow-2xl lg:col-span-6">
            <div className="flex items-center justify-between border-b border-[#222836] bg-[#11141B] px-4 py-2.5 font-mono-tech text-xs">
              <span className="text-[#377DFF]">● EMAD@SYSTEM: ~</span>
              <span className="text-[#8B93A1]">Try: neofetch, gaming, projects</span>
            </div>
            <div className="h-[340px]">
              <TerminalPane embedded />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

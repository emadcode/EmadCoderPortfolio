import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Cpu, Layers, Monitor, ShieldCheck, Terminal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroRigScene, type RigComponentId } from '../components/three/HeroRigScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { fetchProfileWithFallback, fetchProjectsWithFallback } from '../lib/api.js';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

const PART_DETAILS: Record<RigComponentId, { titleEn: string; titleAr: string; descEn: string; descAr: string }> = {
  cpu: {
    titleEn: 'CPU — Core Processing',
    titleAr: 'المعالج — نواة الأداء',
    descEn: 'Socket selection, thermal paste application, VRM pairing, and multi-core workload tuning.',
    descAr: 'اختيار المقبس المناسب، تبريد المعالج، وتوزيع الأحمال البرمجية.',
  },
  gpu: {
    titleEn: 'GPU — Graphics & Compute',
    titleAr: 'كرت الشاشة — الرسوميات والحوسبة',
    descEn: 'PCIe bandwidth, driver stability, display calibration, and gaming/3D rendering optimization.',
    descAr: 'توافق PCIe، استقرار التعريفات، وتحسين أداء الألعاب والتصميم.',
  },
  motherboard: {
    titleEn: 'Motherboard — System Architecture',
    titleAr: 'اللوحة الأم — معمارية النظام',
    descEn: 'Chipset lanes, BIOS/UEFI configuration, form-factor fitment, and peripheral I/O diagnostics.',
    descAr: 'تخطيط المسارات، إعدادات BIOS/UEFI، وتشخيص الأعطال.',
  },
  ram: {
    titleEn: 'Memory — Dual-Channel DDR',
    titleAr: 'الذاكرة العشوائية — DDR',
    descEn: 'DDR4/DDR5 compatibility, XMP/EXPO stability, and capacity planning for dev & gaming.',
    descAr: 'توافق DDR4/DDR5، استقرار الترددات، وتخطيط السعة للبرمجة والألعاب.',
  },
  ssd: {
    titleEn: 'NVMe Storage — Fast I/O',
    titleAr: 'تخزين NVMe — سرعة الإقلاع',
    descEn: 'Clean OS partitioning, NVMe thermal pads, and health diagnostics.',
    descAr: 'تقسيم الأقراص النظيف، تثبيت النظام، وفحص سلامة التخزين.',
  },
  cooling: {
    titleEn: 'Thermal & Airflow System',
    titleAr: 'نظام التبريد وتدفق الهواء',
    descEn: 'Fan curves, AIO vs air cooler clearance, and acoustic/thermal balancing.',
    descAr: 'منحنيات المراوح، اختيار التبريد الهوائي أو المائي، وخفض الحرارة.',
  },
  psu: {
    titleEn: 'Power Supply Unit',
    titleAr: 'مزود الطاقة PSU',
    descEn: 'Wattage headroom calculation, 80+ efficiency, and clean modular cabling.',
    descAr: 'حساب القدرة المناسبة للأحمال، الكفاءة، وتنظيم الكابلات.',
  },
};

export function HomePage() {
  const { language, bootDismissed, dismissBoot, setClassicMode, setTerminalOpen } = useAppStore();
  const isAr = language === 'ar';
  const t = translations[language].hero;
  const [exploded, setExploded] = useState(false);
  const [selectedPart, setSelectedPart] = useState<RigComponentId | null>('cpu');

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: fetchProfileWithFallback });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: fetchProjectsWithFallback });

  const profile = profileData?.profile;
  const featuredProjects = (projectsData?.projects ?? []).filter((p) => p.featured).slice(0, 3);

  return (
    <div className="grid-blueprint">
      {/* Non-blocking System Boot Strip */}
      {!bootDismissed && (
        <div className="border-b border-[#377DFF]/30 bg-[#0E131E] px-4 py-2 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-tech text-[#C8CDD4]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#10B981]" />
              <span>BIOS_CHECK: OK</span>
              <span className="text-[#377DFF]">|</span>
              <span>EMAD CODER — SYSTEM ONLINE</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setClassicMode(true)}
                className="font-mono-tech text-[#377DFF] hover:underline"
              >
                {t.classicBtn}
              </button>
              <button
                type="button"
                onClick={dismissBoot}
                className="rounded border border-[#23262D] px-2 py-0.5 font-mono-tech text-[#C8CDD4] hover:border-[#377DFF]"
              >
                {t.skipBoot}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        <div className="space-y-6 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#377DFF]/40 bg-[#377DFF]/10 px-3 py-1 font-mono-tech text-xs text-[#377DFF]">
            <span className="h-2 w-2 rounded-full bg-[#377DFF]" />
            <span>{t.status}</span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              {String(profile?.brand_name || 'EMAD CODER')}
            </h1>
            <p className="font-display text-xl font-semibold text-[#377DFF]">
              {isAr
                ? String(profile?.tagline_primary_ar || 'أُصلِح. أبني. أُبرمج.')
                : String(profile?.tagline_primary_en || 'I Fix. I Build. I Code.')}
            </p>
            <p className="text-base text-[var(--text-secondary)]">
              {isAr
                ? String(profile?.tagline_secondary_ar || 'من عالم الهاردوير إلى العوالم الرقمية.')
                : String(profile?.tagline_secondary_en || 'From Hardware to Digital Worlds.')}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {isAr ? String(profile?.headline_ar || t.headline) : String(profile?.headline_en || t.headline)}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="surface-panel rounded-lg p-3.5">
              <p className="font-mono-tech text-xl font-bold text-[#377DFF]">
                {Number(profile?.hardware_years ?? 10)} {isAr ? 'سنوات' : 'Years'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">{t.hwExp}</p>
            </div>
            <div className="surface-panel rounded-lg p-3.5">
              <p className="font-mono-tech text-xl font-bold text-[#377DFF]">
                {Number(profile?.programming_years ?? 3)} {isAr ? 'سنوات' : 'Years'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">{t.swExp}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 rounded-lg bg-[#377DFF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5390FF]"
            >
              <span>{t.exploreBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold hover:border-[#377DFF]"
            >
              <span>{t.contactBtn}</span>
            </Link>
            <button
              type="button"
              onClick={() => setTerminalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:border-[#377DFF]"
            >
              <Terminal className="h-4 w-4" />
              <span>CLI</span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Rig */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['cpu', 'gpu', 'motherboard', 'ram', 'ssd', 'cooling', 'psu'] as RigComponentId[]).map((part) => (
                <button
                  key={part}
                  type="button"
                  onClick={() => setSelectedPart(part)}
                  className={`rounded px-2.5 py-1 font-mono-tech text-xs uppercase transition ${
                    selectedPart === part
                      ? 'bg-[#377DFF] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#377DFF]'
                  }`}
                >
                  {part}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setExploded(!exploded)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#377DFF]/50 bg-[#377DFF]/10 px-3 py-1 font-mono-tech text-xs font-semibold text-[#377DFF] hover:bg-[#377DFF]/20"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{exploded ? t.assembleBtn : t.explodeBtn}</span>
            </button>
          </div>

          <SceneContainer
            className="h-[400px] w-full sm:h-[440px]"
            ariaLabel="Interactive 3D Custom Desktop Computer"
            fallback={
              <div className="surface-panel flex h-full flex-col justify-center rounded-xl p-6">
                <p className="font-mono-tech text-xs text-[#377DFF]">{translations[language].common.webglFallback}</p>
                <h2 className="mt-2 font-display text-xl font-bold">
                  {selectedPart ? (isAr ? PART_DETAILS[selectedPart].titleAr : PART_DETAILS[selectedPart].titleEn) : 'Custom PC Rig'}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {selectedPart ? (isAr ? PART_DETAILS[selectedPart].descAr : PART_DETAILS[selectedPart].descEn) : ''}
                </p>
              </div>
            }
          >
            <HeroRigScene exploded={exploded} selectedPart={selectedPart} onSelectPart={setSelectedPart} />
          </SceneContainer>

          {selectedPart && (
            <div className="surface-panel flex items-start justify-between gap-4 rounded-xl p-4">
              <div>
                <p className="font-mono-tech text-xs uppercase text-[#377DFF]">{selectedPart} module</p>
                <h3 className="font-display text-base font-semibold">
                  {isAr ? PART_DETAILS[selectedPart].titleAr : PART_DETAILS[selectedPart].titleEn}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {isAr ? PART_DETAILS[selectedPart].descAr : PART_DETAILS[selectedPart].descEn}
                </p>
              </div>
              <Link
                to="/hardware"
                className="shrink-0 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:border-[#377DFF]"
              >
                {isAr ? 'معمارية الهاردوير' : 'PC Builder →'}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Featured Projects */}
      <section className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-14 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-wider text-[#377DFF]">
              {isAr ? 'مكتبة البرمجيات' : 'SOFTWARE LIBRARY'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {isAr ? 'المشاريع المميزة' : 'Featured Systems & Projects'}
            </h2>
          </div>
          <Link to="/projects" className="text-sm font-semibold text-[#377DFF] hover:underline">
            {isAr ? 'عرض الكل' : 'All Projects →'}
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {featuredProjects.map((proj) => (
            <article key={String(proj.slug)} className="surface-panel flex flex-col justify-between rounded-xl p-6">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs uppercase text-[#377DFF]">
                    {String(proj.project_status || 'active')}
                  </span>
                  {proj.visibility === 'private_showcase' && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#23262D] px-2 py-0.5 text-[10px] text-[#C8CDD4]">
                      <ShieldCheck className="h-3 w-3 text-[#377DFF]" />
                      {isAr ? 'مشروع خاص' : 'Private'}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl font-bold">
                  {isAr ? String(proj.title_ar) : String(proj.title_en)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(proj.summary_ar) : String(proj.summary_en)}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                <Link
                  to={`/projects/${String(proj.slug)}`}
                  className="text-sm font-semibold text-[#377DFF] hover:underline"
                >
                  {translations[language].common.viewDetails} →
                </Link>
                {proj.live_url ? (
                  <a
                    href={String(proj.live_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {translations[language].common.liveDemo} ↗
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Quick Entry Cards to Key Interactive Experiences */}
      <section className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-14 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          <Link to="/services" className="surface-panel group rounded-xl p-6 transition hover:border-[#377DFF]">
            <Cpu className="h-6 w-6 text-[#377DFF]" />
            <h3 className="mt-4 font-display text-lg font-bold">
              {isAr ? 'معمل التشخيص والصيانة' : 'Diagnostic Lab'}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'استكشف مكونات اللابتوب واطلب خدمات تثبيت Windows أو تشخيص الأعطال.'
                : 'Interactive 3D laptop internals, verified repair & OS services, and service requests.'}
            </p>
          </Link>

          <Link to="/hardware" className="surface-panel group rounded-xl p-6 transition hover:border-[#377DFF]">
            <Layers className="h-6 w-6 text-[#377DFF]" />
            <h3 className="mt-4 font-display text-lg font-bold">
              {isAr ? 'مُجمّع الكمبيوتر التفاعلي' : 'Interactive PC Builder'}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'اختر المعالج واللوحة الأم وكرت الشاشة مع فحص التوافق الفوري ومشاركة التجميعة.'
                : 'Configure CPU, Motherboard, GPU, RAM, PSU, and Cooling with live compatibility checks.'}
            </p>
          </Link>

          <Link to="/os" className="surface-panel group rounded-xl p-6 transition hover:border-[#377DFF]">
            <Monitor className="h-6 w-6 text-[#377DFF]" />
            <h3 className="mt-4 font-display text-lg font-bold">EMAD OS</h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {isAr
                ? 'نظام تشغيل تفاعلي داخل المتصفح بنوافذ قابلة للسحب، الطرفية، وعارض السيرة الذاتية.'
                : 'Optional browser-based OS with draggable windows, terminal, CV viewer, and apps.'}
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}

import {
  EGYPTIAN_HARDWARE_RETAILERS,
  EGYPTIAN_MARKET_LAPTOPS,
  EUROPEAN_HARDWARE_RETAILERS,
  type EgyptianLaptopProduct,
} from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Box, ExternalLink, GitCompare, HardDrive, Image as ImageIcon, Info, Layers, Maximize2, Search, ShieldCheck, Video, Wrench, X, ZoomIn } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HardwareReviewsPanel } from '../components/HardwareReviewsPanel.js';
import { SplitHeading } from '../components/SplitHeading.js';
import type { LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { apiFetch, fetchServicesWithFallback, hasLiveBackend } from '../lib/api.js';
import { isWeakDevice, isWebGLAvailable } from '../lib/webgl.js';
import { useAppStore } from '../store/useAppStore.js';

const LazyLaptop3DShowroom = lazy(() => import('../components/three/Laptop3DShowroom.js'));

const LAPTOP_NOTES: Record<LaptopPartId, { en: string; ar: string }> = {
  display: {
    en: 'Display & GPU Driver Diagnostics — panel resolution, refresh rate, backlight, dead pixels, and graphics driver stability.',
    ar: 'فحص الشاشة وتعريفات كرت الشاشة ودقة العرض والبكسلات الميتة واستقرار الصورة.',
  },
  keyboard: {
    en: 'Keyboard, Trackpad & Input Checks — key response, firmware drivers, and palm-rejection tuning.',
    ar: 'فحص الكيبورد ولوحة اللمس وتعريفات الإدخال.',
  },
  ports: {
    en: 'I/O Ports & Charging Diagnostics — USB-C/Thunderbolt, HDMI output, audio jack, RJ-45, and charger detection.',
    ar: 'فحص المنافذ والشحن وUSB-C وHDMI والصوت والشبكة.',
  },
  ssd: {
    en: 'NVMe / SATA Storage — SMART health check, Windows clean install, cloning, and safe partitioning.',
    ar: 'فحص سلامة قرص التخزين، تثبيت Windows النظيف، والترقيات الآمنة.',
  },
  ram: {
    en: 'Memory Diagnostics & Upgrades — stability checks and SO-DIMM expansion where chassis allows.',
    ar: 'فحص استقرار الذاكرة وترقيتها للأجهزة التي تدعم الترقية.',
  },
  cooling: {
    en: 'Thermal Diagnostics — fan inspection, dust clearing, repaste, and thermal throttling analysis under load.',
    ar: 'فحص التبريد وتنظيف المراوح وتجديد المعجون الحراري ومعالجة هبوط الأداء.',
  },
  battery: {
    en: 'Power & Battery Health — wear-level inspection, cycle reports, and power-plan tuning.',
    ar: 'فحص كفاءة البطارية ودورات الشحن وضبط خطط الطاقة.',
  },
};

type CategoryFilter = 'all' | 'saved' | EgyptianLaptopProduct['category'];

const CATEGORY_TABS: Array<{ id: CategoryFilter; en: string; ar: string }> = [
  { id: 'all', en: 'All Models', ar: 'الكل' },
  { id: 'saved', en: 'Saved', ar: 'المحفوظة' },
  { id: 'business', en: 'Business', ar: 'أعمال' },
  { id: 'gaming', en: 'Gaming', ar: 'ألعاب' },
  { id: 'thin_light', en: 'Thin & Light', ar: 'نحيف وخفيف' },
  { id: 'workstation', en: 'Workstation', ar: 'محطة عمل' },
  { id: 'budget', en: 'Budget', ar: 'اقتصادي' },
  { id: 'refurbished', en: 'Refurbished', ar: 'مجدد/استيراد' },
];

export function ServicesPage() {
  const {
    language,
    theme,
    classicMode,
    market,
    setMarket,
    laptopViewerCommand,
    clearLaptopViewerCommand,
  } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;
  const isStaticMode = !hasLiveBackend();
  const [canUse3D] = useState(() => isWebGLAvailable() && !isWeakDevice());
  const [visualMode, setVisualMode] = useState<'gallery' | '3d' | 'internals' | 'videos'>('gallery');
  const [galleryZoomed, setGalleryZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageRetryTick, setImageRetryTick] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [cpuBrandFilter, setCpuBrandFilter] = useState<'all' | 'Intel' | 'AMD' | 'Apple'>('all');
  const [gpuBrandFilter, setGpuBrandFilter] = useState<'all' | 'NVIDIA' | 'AMD' | 'Intel' | 'Apple'>('all');
  const [ramFilter, setRamFilter] = useState<'all' | '8' | '16'>('all');
  const [laptopSearch, setLaptopSearch] = useState('');
  const [showCompare, setShowCompare] = useState(false);
  const [compareA, setCompareA] = useState(EGYPTIAN_MARKET_LAPTOPS[2].id);
  const [compareB, setCompareB] = useState(EGYPTIAN_MARKET_LAPTOPS[3].id);
  const [savedLaptopIds, setSavedLaptopIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('emadcoder_saved_laptops_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const toggleSavedLaptop = (id: string) => {
    setSavedLaptopIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('emadcoder_saved_laptops_v1', JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
  };
  const [selectedLaptopId, setSelectedLaptopId] = useState<string>(EGYPTIAN_MARKET_LAPTOPS[2].id); // LOQ 15IRX9
  const [selectedPart, setSelectedPart] = useState<LaptopPartId | null>(null);
  const [recentLaptopIds, setRecentLaptopIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('emadcoder_recent_laptops_v1');
      return raw ? (JSON.parse(raw) as string[]).slice(0, 5) : [];
    } catch {
      return [];
    }
  });

  const recordRecentLaptop = (id: string) => {
    setRecentLaptopIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 5);
      try {
        localStorage.setItem('emadcoder_recent_laptops_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const { data } = useQuery({ queryKey: ['services'], queryFn: fetchServicesWithFallback });
  const services = data?.services ?? [];

  const { data: marketData } = useQuery({
    queryKey: ['market-laptops'],
    queryFn: async () => {
      if (!hasLiveBackend()) {
        return { laptops: EGYPTIAN_MARKET_LAPTOPS, retailers: EGYPTIAN_HARDWARE_RETAILERS };
      }
      try {
        return await apiFetch<{
          ok: boolean;
          laptops: EgyptianLaptopProduct[];
          retailers: typeof EGYPTIAN_HARDWARE_RETAILERS;
        }>('/api/v1/market/laptops');
      } catch {
        return { laptops: EGYPTIAN_MARKET_LAPTOPS, retailers: EGYPTIAN_HARDWARE_RETAILERS };
      }
    },
  });

  const allLaptops = marketData?.laptops ?? EGYPTIAN_MARKET_LAPTOPS;
  const egRetailers = marketData?.retailers ?? EGYPTIAN_HARDWARE_RETAILERS;
  const activeRetailers = market === 'eu' ? EUROPEAN_HARDWARE_RETAILERS : egRetailers;

  const filteredLaptops = useMemo(() => {
    const base =
      categoryFilter === 'all'
        ? allLaptops
        : categoryFilter === 'saved'
          ? allLaptops.filter((l) => savedLaptopIds.includes(l.id))
          : allLaptops.filter((l) => l.category === categoryFilter);
    const facetFiltered = base.filter((l) => {
      if (cpuBrandFilter !== 'all' && l.cpuBrand !== cpuBrandFilter) return false;
      if (gpuBrandFilter !== 'all' && l.gpuBrand !== gpuBrandFilter) return false;
      if (ramFilter === '8' && l.ramGb < 8) return false;
      if (ramFilter === '16' && l.ramGb < 16) return false;
      return true;
    });
    const q = laptopSearch.trim().toLowerCase();
    if (!q) return facetFiltered;
    return facetFiltered.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.modelNumber.toLowerCase().includes(q) ||
        l.brand.toLowerCase().includes(q) ||
        l.specs.cpu.toLowerCase().includes(q) ||
        l.specs.gpu.toLowerCase().includes(q),
    );
  }, [allLaptops, categoryFilter, cpuBrandFilter, gpuBrandFilter, ramFilter, laptopSearch, savedLaptopIds]);

  const cmpModelA = allLaptops.find((l) => l.id === compareA) ?? allLaptops[0];
  const cmpModelB = allLaptops.find((l) => l.id === compareB) ?? allLaptops[1];

  const activeLaptop = allLaptops.find((l) => l.id === selectedLaptopId) ?? allLaptops[0];

  const selectLaptop = (lap: EgyptianLaptopProduct, requestedTab?: 'gallery' | '3d' | 'internals' | 'videos', requestedHotspot?: LaptopPartId | null) => {
    setSelectedLaptopId(lap.id);
    recordRecentLaptop(lap.id);
    setGalleryZoomed(false);
    setLightboxOpen(false);
    setImageError(false);
    setImageRetryTick(0);

    const nextMode = requestedTab ?? visualMode;
    if (nextMode === '3d' && lap.visualAssetClass === 'photography_only') {
      setVisualMode('gallery');
    } else if (nextMode === 'internals' && !lap.hasVerifiedInternals) {
      setVisualMode('gallery');
    } else {
      setVisualMode(nextMode);
    }

    if (requestedHotspot && (lap.verifiedHotspots as LaptopPartId[]).includes(requestedHotspot)) {
      setSelectedPart(requestedHotspot);
    } else {
      setSelectedPart(null);
    }
  };

  // Keep viewer synchronized with E.C.O control_laptop_viewer commands
  useEffect(() => {
    if (!laptopViewerCommand) return;
    const target = laptopViewerCommand.laptopId
      ? allLaptops.find((l) => l.id === laptopViewerCommand.laptopId) ?? activeLaptop
      : activeLaptop;
    selectLaptop(target, laptopViewerCommand.tab, laptopViewerCommand.hotspot ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    clearLaptopViewerCommand();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laptopViewerCommand, allLaptops, clearLaptopViewerCommand]);

  // Safety guard: reset image error and disable unsupported tabs whenever activeLaptop changes
  useEffect(() => {
    setImageError(false);
    setGalleryZoomed(false);
    if (visualMode === '3d' && activeLaptop.visualAssetClass === 'photography_only') {
      setVisualMode('gallery');
    } else if (visualMode === 'internals' && !activeLaptop.hasVerifiedInternals) {
      setVisualMode('gallery');
    }
    if (selectedPart && !(activeLaptop.verifiedHotspots as LaptopPartId[]).includes(selectedPart) && visualMode !== 'internals') {
      setSelectedPart(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLaptop.id]);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    serviceSlug: '',
    deviceType: '',
    issueSummary: '',
    preferredContact: 'email' as 'email' | 'whatsapp' | 'phone',
    consent: false,
  });
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const prefillForLaptop = (lap: EgyptianLaptopProduct) => {
    setForm((f) => ({ ...f, deviceType: `${lap.name} (${lap.modelNumber})` }));
    document.getElementById('service-request')?.scrollIntoView({ behavior: 'smooth' });
  };

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.consent || !services.some((service) => String(service.slug) === form.serviceSlug)) return;
    if (isStaticMode) {
      const subject = encodeURIComponent(`Service Request: ${form.serviceSlug} (${form.deviceType || 'Device'})`);
      const body = encodeURIComponent(
        [
          `Name: ${form.name}`,
          `Email: ${form.email}`,
          form.phone ? `Phone: ${form.phone}` : '',
          `Service: ${form.serviceSlug}`,
          `Device: ${form.deviceType}`,
          `Preferred Contact: ${form.preferredContact}`,
          '',
          form.issueSummary,
        ]
          .filter(Boolean)
          .join('\n'),
      );
      window.location.href = `mailto:emad.abdelhalim.dev@gmail.com?subject=${subject}&body=${body}`;
      setStatusMsg({
        kind: 'ok',
        text: isAr
          ? 'تم فتح تطبيق البريد بطلب الصيانة جاهزاً للإرسال مباشرة.'
          : 'Opened your email app with your service request ready to send directly.',
      });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; id: string; emailDeliveryStatus: string }>(
        '/api/v1/service-requests',
        { method: 'POST', body: JSON.stringify(form) },
      );
      if (!res.ok || !res.id) throw new Error('Service request was not saved');
      setStatusMsg({
        kind: 'ok',
        text:
          res.emailDeliveryStatus === 'sent'
            ? isAr
              ? 'تم تسجيل طلبك وإرسال إشعار بالبريد الإلكتروني.'
              : 'Service request saved and email notification sent.'
            : isAr
              ? `تم حفظ طلبك في النظام (${res.id}). (إشعار البريد غير مفعل حالياً في هذه البيئة)`
              : `Service request saved (${res.id}). Note: email provider is not configured in this environment.`,
      });
      setForm((f) => ({ ...f, deviceType: '', issueSummary: '' }));
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? `${err.message} ${isAr ? 'بياناتك محفوظة كما هي.' : 'Your draft is preserved.'}`
            : isAr
              ? 'تعذر الإرسال، بياناتك ما زالت محفوظة.'
              : 'Submission failed. Your draft is preserved.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 lg:py-14">
      {/* 1. Interactive 3D Laptop Inspection + Exact Model Specs */}
      <section className="grid items-start gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <SplitHeading
              as="h1"
              trigger="mount"
              className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] sm:text-5xl"
            >
              {isAr ? 'دليل اللابتوب والصيانة — سوق مصر' : 'Laptop & PC Support'}
            </SplitHeading>
            <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {isAr
                ? 'استكشف موديلات حقيقية متوفرة في مصر بمواصفاتها الفعلية، إمكانية الترقية، ومقارنة روابط المتاجر المصرية المعتمدة بدون أسعار وهمية.'
                : 'Inspect verified laptop models sold in Egypt with exact model numbers, upgradeability notes, direct Egyptian retailer links, and interactive 3D hardware inspection.'}
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--hairline)] pb-3">
              <div className="space-y-0.5">
                <p className="font-mono-tech text-[11px] font-medium text-[var(--accent-text)]">
                  {`${activeLaptop.brand} · ${activeLaptop.modelNumber}`}
                </p>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {activeLaptop.name}
                </h2>
              </div>
              {activeLaptop.condition === 'refurbished' && (
                <span className="rounded border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--accent-secondary)]">
                  {isAr ? 'مجدد / استيراد' : 'Refurbished'}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'المعالج' : 'CPU'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{activeLaptop.specs.cpu}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'كرت الشاشة' : 'GPU'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{activeLaptop.specs.gpu}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'الذاكرة' : 'RAM'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{activeLaptop.specs.ram}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'التخزين' : 'Storage'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{activeLaptop.specs.storage}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'الشاشة' : 'Display'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${activeLaptop.specs.display} · ${activeLaptop.specs.refreshRate}`}</dd>
              </div>
              <div>
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'البطارية والوزن' : 'Battery & Weight'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${activeLaptop.specs.battery} · ${activeLaptop.specs.weight}`}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'المنافذ والتبريد' : 'Ports & Cooling'}</dt>
                <dd dir="ltr" className="text-start text-[var(--text-secondary)]">{`${activeLaptop.specs.ports} — ${activeLaptop.specs.cooling}`}</dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-[var(--hairline)] pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="flex items-start gap-2">
                <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{isAr ? activeLaptop.upgradeabilityAr : activeLaptop.upgradeabilityEn}</span>
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
                <span>{isAr ? activeLaptop.warrantyNoteAr : activeLaptop.warrantyNoteEn}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => prefillForLaptop(activeLaptop)}
                className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                {isAr ? 'طلب صيانة أو ترقية لهذا الموديل' : 'Request Support / Upgrade'}
              </button>
              <Link
                to={`/hardware/${activeLaptop.id}`}
                className="inline-flex min-h-10 items-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                {isAr ? 'صفحة المواصفات الكاملة' : 'Full Specs'}
              </Link>
              <a
                href={activeLaptop.manufacturerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--accent-text)] hover:underline"
              >
                <span>{isAr ? 'المواصفات الرسمية' : 'Manufacturer Specs'}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
              {`${isAr ? 'آخر تحديث للمواصفات' : 'Specs last updated'}: ${activeLaptop.lastUpdated}`}
            </p>
          </div>

          {selectedPart && (
            <div className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <p>{isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          {/* Prominent Model + SKU + Visual Asset Class Header Above Viewer */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {activeLaptop.name}
              </p>
              <p dir="ltr" className="truncate text-start font-mono-tech text-[11px] text-[var(--accent-text)]">
                {`SKU ${activeLaptop.modelNumber} · ${activeLaptop.brand}`}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-semibold ${
                activeLaptop.visualAssetClass === 'photography_only'
                  ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : isLight
                    ? 'border-[#B45309]/45 bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FBBF24]'
              }`}
            >
              {activeLaptop.visualAssetClass === 'photography_only'
                ? isAr ? 'صور مرجعية فقط' : 'Photography Only'
                : activeLaptop.visualAssetClass === 'exact_3d'
                  ? isAr ? 'نموذج 3D مطابق' : 'Exact 3D Model'
                  : isAr ? 'تقريب 3D للهيكل' : 'Approximate 3D'}
            </span>
          </div>

          {/* 4-Tab Visual Mode Bar (Honest Product-First Default) */}
          <div className="overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
            <div
              role="tablist"
              aria-label={isAr ? 'وضع معاينة الجهاز' : 'Device visual mode'}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2"
            >
              <div className="flex flex-wrap items-center gap-1">
                {([
                  { id: 'gallery' as const, en: 'Product Gallery', ar: 'معرض المنتج', Icon: ImageIcon, disabled: false, reasonEn: '', reasonAr: '' },
                  {
                    id: '3d' as const,
                    en: '3D Preview (Approx.)',
                    ar: 'معاينة 3D (تقريبي)',
                    Icon: Box,
                    disabled: activeLaptop.visualAssetClass === 'photography_only',
                    reasonEn: 'No verified 3D chassis approximation for this model — showing photography only.',
                    reasonAr: 'لا يتوفر نموذج 3D تقريبي لهذا الطراز — تُعرض الصور المرجعية فقط.',
                  },
                  {
                    id: 'internals' as const,
                    en: 'Internals Cutaway',
                    ar: 'المخطط الداخلي',
                    Icon: Layers,
                    disabled: !activeLaptop.hasVerifiedInternals,
                    reasonEn: 'Verified internal layout schematic unavailable for this chassis.',
                    reasonAr: 'لا يتوفر مخطط داخلي موثق لهذا الجهاز.',
                  },
                  { id: 'videos' as const, en: 'Video Reviews', ar: 'مراجعات الفيديو', Icon: Video, disabled: false, reasonEn: '', reasonAr: '' },
                ]).map((tab) => {
                  const active = visualMode === tab.id;
                  const TabIcon = tab.Icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      disabled={tab.disabled}
                      title={tab.disabled ? (isAr ? tab.reasonAr : tab.reasonEn) : undefined}
                      onClick={() => {
                        if (tab.disabled) return;
                        setVisualMode(tab.id);
                        setGalleryZoomed(false);
                      }}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                        tab.disabled
                          ? 'cursor-not-allowed border-transparent text-[var(--text-muted)] opacity-50'
                          : active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <TabIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAr ? tab.ar : tab.en}</span>
                    </button>
                  );
                })}
              </div>
              <span className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono-tech text-[9px] text-[var(--text-muted)]">
                {visualMode === 'gallery'
                  ? activeLaptop.photoType === 'exact_sku'
                    ? isAr ? 'صورة SKU مطابقة' : 'Exact SKU Photo'
                    : activeLaptop.photoType === 'family_image'
                      ? isAr ? 'صورة السلسلة' : 'Family Image'
                      : isAr ? 'مرجع الفئة' : 'Category Reference'
                  : visualMode === 'videos'
                    ? activeLaptop.reviewMatchType === 'exact_sku'
                      ? isAr ? 'مطابقة SKU دقيقة' : 'Exact SKU Match'
                      : isAr ? 'سلسلة / فئة' : 'Series / Family'
                    : isAr ? 'تقريب 3D' : 'Approx. 3D'}
              </span>
            </div>

            {activeLaptop.visualAssetClass === 'photography_only' && (
              <p className="border-b border-[var(--hairline)] bg-[var(--bg-elevated)]/60 px-4 py-1.5 text-[11px] text-[var(--text-secondary)]">
                {isAr
                  ? 'معاينة 3D والمخطط الداخلي معطلان لهذا الموديل لتجنّب عرض هيكل غير مطابق له فعلياً.'
                  : '3D preview and internals cutaway are disabled for this SKU rather than showing an inaccurate generic chassis.'}
              </p>
            )}

            {visualMode === 'gallery' && (
              <div className="relative bg-[var(--bg-primary)]">
                <div className="relative h-[360px] w-full overflow-hidden sm:h-[440px]">
                  {imageError ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                      <ImageIcon className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
                      <p className="text-xs text-[var(--text-secondary)]">
                        {isAr ? 'تعذر تحميل صورة الجهاز.' : 'Could not load product image.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setImageError(false);
                          setImageRetryTick((t) => t + 1);
                        }}
                        className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        {isAr ? 'إعادة المحاولة' : 'Retry image'}
                      </button>
                    </div>
                  ) : (
                    <img
                      key={`${activeLaptop.id}-${imageRetryTick}`}
                      src={`${baseUrl}${activeLaptop.image}${imageRetryTick > 0 ? `?r=${imageRetryTick}` : ''}`}
                      alt={`${activeLaptop.name} (${activeLaptop.modelNumber})`}
                      onError={() => setImageError(true)}
                      onClick={() => setGalleryZoomed((z) => !z)}
                      className={`h-full w-full cursor-zoom-in object-cover opacity-100 transition-transform duration-300 ${
                        galleryZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                      }`}
                    />
                  )}
                  <div className="absolute bottom-3 end-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGalleryZoomed((z) => !z)}
                      aria-label={galleryZoomed ? 'Reset zoom' : 'Zoom image'}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/20 bg-black/65 px-2.5 text-[11px] font-medium text-white backdrop-blur transition hover:bg-black/80"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{galleryZoomed ? '1×' : '1.5×'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={isAr ? 'عرض بملء الشاشة' : 'Open fullscreen gallery'}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-black/65 text-white backdrop-blur transition hover:bg-black/80"
                    >
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  <span>{isAr ? activeLaptop.photoSourceAr : activeLaptop.photoSourceEn}</span>
                  <span>{isAr ? 'انقر للتكبير' : 'Click image to zoom'}</span>
                </div>
              </div>
            )}

            {(visualMode === '3d' || visualMode === 'internals') && (
              <div
                style={{
                  background: isLight
                    ? 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E7E9EE 72%, #D7DCE5 100%)'
                    : 'radial-gradient(circle at 50% 40%, #1B212E 0%, #0E121B 64%, #080A0F 100%)',
                }}
              >
                {!classicMode && canUse3D ? (
                  <Suspense
                    fallback={
                      <img
                        src={`${baseUrl}${activeLaptop.image}`}
                        alt={activeLaptop.name}
                        className="h-[360px] w-full object-cover sm:h-[440px]"
                      />
                    }
                  >
                    <LazyLaptop3DShowroom
                      laptopId={activeLaptop.id}
                      isAr={isAr}
                      modelVariant={activeLaptop.modelVariant}
                      selectedPart={selectedPart}
                      onSelectPart={setSelectedPart}
                      defaultInternals={visualMode === 'internals'}
                      verifiedHotspots={activeLaptop.verifiedHotspots}
                      fallback={
                        <img
                          src={`${baseUrl}${activeLaptop.image}`}
                          alt={activeLaptop.name}
                          className="h-full w-full object-cover"
                        />
                      }
                    />
                  </Suspense>
                ) : (
                  <img
                    src={`${baseUrl}${activeLaptop.image}`}
                    alt={activeLaptop.name}
                    className="h-[360px] w-full object-cover sm:h-[440px]"
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  <span>
                    {isAr
                      ? 'تقريب 3D للهيكل (CC-BY-4.0) · لا يُعرض كنموذج رسمي مطابق للشركة'
                      : 'Chassis 3D Approximation (CC-BY-4.0) · Not an exact OEM CAD model'}
                  </span>
                  {!classicMode && canUse3D && (
                    <span>{isAr ? 'اسحب للدوران 360° · + / - للتقريب' : 'Drag to orbit 360° · + / - to zoom'}</span>
                  )}
                </div>
              </div>
            )}

            {visualMode === 'videos' && (
              <div className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                    {activeLaptop.reviewMatchType === 'exact_sku'
                      ? isAr
                        ? 'نوع المطابقة: مراجعات دقيقة لنفس رقم الموديل (Exact SKU)'
                        : 'Match type: Exact SKU review search'
                      : isAr
                        ? 'نوع المطابقة: مراجعات لنفس السلسلة / الفئة (Series / Family) — تحقق من مواصفات الـ SKU'
                        : 'Match type: Series / Family review search — confirm exact SKU specs'}
                  </span>
                </div>
                <HardwareReviewsPanel
                  key={activeLaptop.id}
                  query={`${activeLaptop.name} ${activeLaptop.modelNumber}`}
                  isAr={isAr}
                  compact
                />
              </div>
            )}
          </div>

          {/* Multi-Market Retailer Availability & Links (Egypt EGP <-> Europe EUR) */}
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono-tech text-[11px] font-semibold text-[var(--text-primary)]">
                  {market === 'eu'
                    ? isAr ? 'متاجر السوق الأوروبي (EUR)' : 'European Retailers (EUR)'
                    : isAr ? 'روابط متاجر السوق المصري (EGP)' : 'Egyptian Market Retailers (EGP)'}
                </p>
                <div
                  role="group"
                  aria-label={isAr ? 'اختيار السوق' : 'Market region'}
                  className="inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)]"
                >
                  <button
                    type="button"
                    aria-pressed={market === 'eg'}
                    onClick={() => setMarket('eg', 'EGP')}
                    className={`px-2 py-0.5 font-mono-tech text-[10px] font-semibold transition ${
                      market === 'eg' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-primary)] text-[var(--text-muted)]'
                    }`}
                  >
                    EG · EGP
                  </button>
                  <button
                    type="button"
                    aria-pressed={market === 'eu'}
                    onClick={() => setMarket('eu', 'EUR')}
                    className={`px-2 py-0.5 font-mono-tech text-[10px] font-semibold transition ${
                      market === 'eu' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-primary)] text-[var(--text-muted)]'
                    }`}
                  >
                    EU · EUR
                  </button>
                </div>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">
                {market === 'eg' && activeLaptop.lowestVerifiedPriceEgp
                  ? `${isAr ? 'أقل سعر موثق' : 'Lowest verified'}: ${activeLaptop.lowestVerifiedPriceEgp.toLocaleString('en-US')} EGP (${activeLaptop.lowestVerifiedRetailer})`
                  : isAr
                    ? 'السعر المباشر غير متاح — تحقق من المتجر'
                    : 'Live price unavailable — check retailer directly'}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {activeRetailers.map((r) => {
                const offer = market === 'eg' ? activeLaptop.retailerOffers?.find((o) => o.retailer === r.id) : undefined;
                const href =
                  offer?.productUrl ||
                  r.searchUrlTemplate.replace(
                    '{QUERY}',
                    encodeURIComponent(`${activeLaptop.name} ${activeLaptop.modelNumber}`),
                  );
                return (
                  <a
                    key={r.id}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-col justify-between gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)] px-3 py-2 text-xs transition hover:border-[var(--accent)]"
                  >
                    <div className="flex items-center justify-between gap-1 font-medium text-[var(--text-primary)]">
                      <span className="truncate">{r.shortName}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {offer?.priceEgp
                        ? `${offer.priceEgp.toLocaleString('en-US')} EGP${offer.isStale ? ' (stale)' : ''}`
                        : isAr
                          ? 'تحقق من المتجر'
                          : 'Check price'}
                    </span>
                  </a>
                );
              })}
            </div>
            {market === 'eu' && (
              <p className="mt-2.5 text-[10px] text-[var(--text-muted)]">
                {isAr
                  ? 'ملاحظة: الأسعار الأوروبية باليورو تخضع لضريبة القيمة المضافة المحلية، وعند الشحن لمصر قد تُضاف جمارك وتكاليف شحن وتختلف شروط الضمان.'
                  : 'Note: EU listings reflect European VAT and 2-year statutory warranty; shipping, customs duties, and local warranty differ if importing to Egypt.'}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Verified Egyptian Market Laptop Catalog */}
      <section className="space-y-6 border-t border-[var(--hairline)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SplitHeading as="h2" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {isAr ? 'موديلات لابتوب متداولة في مصر' : 'Egyptian Market Laptop Catalog'}
          </SplitHeading>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                id="svc-laptop-search"
                name="laptopSearch"
                type="search"
                value={laptopSearch}
                onChange={(e) => setLaptopSearch(e.target.value)}
                placeholder={isAr ? 'ابحث بالموديل أو المعالج...' : 'Search model, CPU, GPU...'}
                className="h-9 w-52 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] ps-8 pe-3 text-xs text-[var(--text-primary)]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              aria-pressed={showCompare}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                showCompare
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'مقارنة موديلين' : 'Compare Laptops'}</span>
            </button>
          </div>
        </div>

        <div role="tablist" aria-label={isAr ? 'فئة اللابتوب' : 'Laptop category'} className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--hairline-strong)]'
                }`}
              >
                {tab.id === 'saved' ? `${isAr ? tab.ar : tab.en} (${savedLaptopIds.length})` : isAr ? tab.ar : tab.en}
              </button>
            );
          })}
        </div>

        {/* Multi-Facet Laptop Filters (CPU / GPU / RAM) */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'المعالج' : 'CPU'}</span>
            <select
              id="svc-filter-cpu"
              name="cpuBrandFilter"
              value={cpuBrandFilter}
              onChange={(e) => setCpuBrandFilter(e.target.value as 'all' | 'Intel' | 'AMD' | 'Apple')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              <option value="Intel">Intel</option>
              <option value="AMD">AMD</option>
              <option value="Apple">Apple</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'كرت الشاشة' : 'GPU'}</span>
            <select
              id="svc-filter-gpu"
              name="gpuBrandFilter"
              value={gpuBrandFilter}
              onChange={(e) => setGpuBrandFilter(e.target.value as 'all' | 'NVIDIA' | 'AMD' | 'Intel' | 'Apple')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              <option value="NVIDIA">NVIDIA</option>
              <option value="AMD">AMD</option>
              <option value="Intel">Intel</option>
              <option value="Apple">Apple</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">RAM</span>
            <select
              id="svc-filter-ram"
              name="ramFilter"
              value={ramFilter}
              onChange={(e) => setRamFilter(e.target.value as 'all' | '8' | '16')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'Any'}</option>
              <option value="8">8GB+</option>
              <option value="16">16GB+</option>
            </select>
          </label>
          {(cpuBrandFilter !== 'all' || gpuBrandFilter !== 'all' || ramFilter !== 'all' || laptopSearch.trim()) && (
            <button
              type="button"
              onClick={() => {
                setCpuBrandFilter('all');
                setGpuBrandFilter('all');
                setRamFilter('all');
                setLaptopSearch('');
              }}
              className="font-mono-tech text-[11px] text-[var(--accent-text)] hover:underline"
            >
              {isAr ? 'مسح الفلاتر' : 'Reset filters'}
            </button>
          )}
        </div>

        {showCompare && (
          <div className="overflow-x-auto rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4">
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <select
                id="svc-compare-a"
                name="compareLaptopA"
                aria-label="First laptop to compare"
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {allLaptops.map((l) => (
                  <option key={l.id} value={l.id}>{`${l.name} (${l.modelNumber})`}</option>
                ))}
              </select>
              <select
                id="svc-compare-b"
                name="compareLaptopB"
                aria-label="Second laptop to compare"
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                {allLaptops.map((l) => (
                  <option key={l.id} value={l.id}>{`${l.name} (${l.modelNumber})`}</option>
                ))}
              </select>
            </div>
            <table className="w-full min-w-[460px] text-start text-xs">
              <thead>
                <tr className="border-b border-[var(--hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                  <th className="py-2 text-start">{isAr ? 'المواصفة' : 'Spec'}</th>
                  <th className="py-2 text-start text-[var(--text-primary)]">{cmpModelA.name}</th>
                  <th className="py-2 text-start text-[var(--text-primary)]">{cmpModelB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {[
                  ['CPU', isAr ? 'المعالج' : 'CPU', cmpModelA.specs.cpu, cmpModelB.specs.cpu],
                  ['GPU', isAr ? 'كرت الشاشة' : 'GPU', cmpModelA.specs.gpu, cmpModelB.specs.gpu],
                  ['RAM', isAr ? 'الذاكرة' : 'RAM', cmpModelA.specs.ram, cmpModelB.specs.ram],
                  ['Storage', isAr ? 'التخزين' : 'Storage', cmpModelA.specs.storage, cmpModelB.specs.storage],
                  ['Display', isAr ? 'الشاشة' : 'Display', `${cmpModelA.specs.display} · ${cmpModelA.specs.refreshRate}`, `${cmpModelB.specs.display} · ${cmpModelB.specs.refreshRate}`],
                  ['Battery', isAr ? 'البطارية' : 'Battery', cmpModelA.specs.battery, cmpModelB.specs.battery],
                  ['Weight', isAr ? 'الوزن' : 'Weight', cmpModelA.specs.weight, cmpModelB.specs.weight],
                ].map(([k, label, aVal, bVal]) => (
                  <tr key={k}>
                    <td className="py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">{label}</td>
                    <td dir="ltr" className="py-2 text-start text-[var(--text-primary)]">{aVal}</td>
                    <td dir="ltr" className="py-2 text-start text-[var(--text-primary)]">{bVal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {filteredLaptops.map((lap) => {
            const active = lap.id === activeLaptop.id;
            return (
              <div
                key={lap.id}
                className={`flex flex-col gap-4 py-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  active ? 'bg-[var(--accent-soft)]/50 px-3 -mx-3 rounded-lg' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <img
                    src={`${baseUrl}${lap.image}`}
                    alt={lap.name}
                    loading="lazy"
                    className="h-14 w-20 shrink-0 rounded-lg border border-[var(--hairline)] object-cover"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                        {lap.name}
                      </h3>
                      <span dir="ltr" className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {lap.modelNumber}
                      </span>
                      {lap.condition === 'refurbished' && (
                        <span className="font-mono-tech text-[10px] text-[var(--accent-secondary)]">
                          {isAr ? 'مجدد' : 'Refurbished'}
                        </span>
                      )}
                    </div>
                    <p dir="ltr" className="truncate text-start text-xs text-[var(--text-secondary)]">
                      {`${lap.specs.cpu} · ${lap.specs.gpu} · ${lap.specs.ram}`}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={savedLaptopIds.includes(lap.id) ? `Remove ${lap.name} from saved` : `Save ${lap.name}`}
                    aria-pressed={savedLaptopIds.includes(lap.id)}
                    onClick={() => toggleSavedLaptop(lap.id)}
                    className={`inline-flex min-h-9 items-center justify-center rounded-lg border px-2.5 transition ${
                      savedLaptopIds.includes(lap.id)
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--hairline)] text-[var(--text-muted)] hover:border-[var(--hairline-strong)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectLaptop(lap);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="min-h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                  >
                    {active ? (isAr ? 'معروض الآن' : 'Viewing') : (isAr ? 'معاينة المواصفات' : 'Inspect Model')}
                  </button>
                  <Link
                    to={`/hardware/${lap.id}`}
                    className="min-h-9 inline-flex items-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:underline"
                  >
                    {isAr ? 'التفاصيل' : 'Full Specs'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => prefillForLaptop(lap)}
                    className="min-h-9 text-xs font-medium text-[var(--accent-text)] hover:underline"
                  >
                    {isAr ? 'طلب صيانة' : 'Request help'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Viewed Models */}
      {recentLaptopIds.length >= 2 && (
        <section className="space-y-3 border-t border-[var(--hairline)] pt-10">
          <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {isAr ? 'تمت معاينتها مؤخراً' : 'Recently Viewed Models'}
          </p>
          <div className="flex flex-wrap gap-2">
            {recentLaptopIds
              .map((id) => allLaptops.find((l) => l.id === id))
              .filter((l): l is EgyptianLaptopProduct => Boolean(l))
              .map((lap) => (
                <button
                  key={lap.id}
                  type="button"
                  onClick={() => {
                    selectLaptop(lap);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
                >
                  {lap.name}
                </button>
              ))}
          </div>
        </section>
      )}

      {/* 3. Verified Services — Clean Hairline Numbered Index */}
      <section className="space-y-8 border-t border-[var(--hairline)] pt-14">
        <SplitHeading as="h2" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {isAr ? 'الخدمات المتاحة' : 'Verified Technical Services'}
        </SplitHeading>
        <div className="grid gap-x-10 border-y border-[var(--hairline)] md:grid-cols-2">
          {services.map((sv, idx) => (
            <div
              key={String(sv.slug)}
              className="flex items-start gap-4 border-b border-[var(--hairline)] py-6"
            >
              <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono-tech text-xs text-[var(--accent-text)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                  <span>{isAr ? String(sv.title_ar) : String(sv.title_en)}</span>
                  <Wrench className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isAr ? String(sv.description_ar) : String(sv.description_en)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Accessible Service Request Form */}
      <section id="service-request" className="border-t border-[var(--hairline)] pt-14">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <form onSubmit={submitRequest} aria-busy={submitting} className="space-y-6">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {isAr ? 'طلب خدمة صيانة أو دعم فني' : 'Request Diagnostic / Technical Service'}
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="svc-name" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isAr ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  id="svc-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={isAr ? 'اكتب اسمك' : 'Your full name'}
                  className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="svc-email" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  id="svc-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="svc-phone" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isAr ? 'الهاتف / واتساب (اختياري)' : 'Phone / WhatsApp (optional)'}
                </label>
                <input
                  id="svc-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+20 100 000 0000"
                  className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="svc-type" className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isAr ? 'نوع الخدمة' : 'Service Type'}
                </label>
                <select
                  id="svc-type"
                  name="serviceSlug"
                  required
                  value={form.serviceSlug}
                  onChange={(e) => setForm({ ...form, serviceSlug: e.target.value })}
                  className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
                >
                  <option value="">{isAr ? 'اختار الخدمة' : 'Choose a service'}</option>
                  {services.map((s) => (
                    <option key={String(s.slug)} value={String(s.slug)}>
                      {isAr ? String(s.title_ar) : String(s.title_en)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="svc-device" className="block text-xs font-medium text-[var(--text-secondary)]">
                {isAr ? 'موديل الجهاز' : 'Device Model'}
              </label>
              <input
                id="svc-device"
                name="deviceType"
                type="text"
                required
                value={form.deviceType}
                onChange={(e) => setForm({ ...form, deviceType: e.target.value })}
                placeholder={isAr ? 'مثال: Lenovo LOQ 15IRX9 / Custom PC' : 'e.g. Lenovo LOQ 15IRX9 / Custom PC'}
                className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="svc-issue" className="block text-xs font-medium text-[var(--text-secondary)]">
                {isAr ? 'وصف المشكلة' : 'Issue Summary'}
              </label>
              <textarea
                id="svc-issue"
                name="issueSummary"
                rows={4}
                required
                value={form.issueSummary}
                onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
                placeholder={isAr ? 'اشرح المشكلة أو المطلوب بالتفصيل...' : 'Describe the issue or technical requirement...'}
                className="w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <label htmlFor="svc-consent" className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--text-secondary)]">
              <input
                id="svc-consent"
                name="consent"
                type="checkbox"
                required
                checked={form.consent}
                onChange={(event) => setForm({ ...form, consent: event.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                {isAr
                  ? 'أوافق على استخدام بياناتي للرد على الطلب.'
                  : 'I agree to be contacted about this request.'}
              </span>
            </label>

            <div className="space-y-3">
              {isStaticMode && (
                <p className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {isAr
                    ? 'الاستضافة الحالية ثابتة (GitHub Pages): يفتح زر الإرسال طلب الصيانة في البريد الإلكتروني مباشرة.'
                    : 'Static hosting mode (GitHub Pages): submitting opens a pre-filled email request directly — no backend required.'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={submitting || !form.consent || services.length === 0}
                  className="min-h-11 rounded-lg bg-[var(--accent)] px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {submitting
                    ? isAr ? 'جاري الإرسال...' : 'Submitting...'
                    : isStaticMode
                      ? isAr ? 'إرسال الطلب عبر البريد' : 'Send Request via Email'
                      : isAr ? 'إرسال الطلب' : 'Submit Service Request'}
                </button>
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-sm ${statusMsg?.kind === 'error' ? 'text-red-500' : 'text-[var(--accent-text)]'}`}
                >
                  {statusMsg?.text}
                </p>
              </div>
            </div>
          </form>
        </div>
      </section>
      {/* Fullscreen Product Gallery Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLaptop.name}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close fullscreen view'}
            className="absolute end-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white hover:bg-white/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <figure onClick={(e) => e.stopPropagation()} className="max-h-[90vh] max-w-5xl space-y-3">
            <img
              src={`${baseUrl}${activeLaptop.image}`}
              alt={`${activeLaptop.name} (${activeLaptop.modelNumber})`}
              className="max-h-[80vh] w-auto rounded-xl border border-white/15 object-contain"
            />
            <figcaption className="text-center font-mono-tech text-xs text-white/80">
              {`${activeLaptop.name} (${activeLaptop.modelNumber}) — ${activeLaptop.specs.cpu} · ${activeLaptop.specs.gpu}`}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}

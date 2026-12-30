import './catalog-motion.css';
import { laptopPhotos } from '../lib/laptopPhotos.js';
import {
  EGYPTIAN_HARDWARE_RETAILERS,
  EGYPTIAN_MARKET_LAPTOPS,
  EUROPEAN_HARDWARE_RETAILERS,
  getLaptopWorkloadProfile,
  type EgyptianLaptopProduct,
} from '@emadcoder/shared/hardware';
import { laptopCatalogRenderPath } from '../lib/laptopCatalogRenders.js';
import { useLaptopManifestMap } from '../lib/assetManifestClient.js';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Box, Check, Copy, ExternalLink, GitCompare, HardDrive, Image as ImageIcon, Info, Layers, LayoutGrid, List, Search, ShieldCheck, Video, Wrench } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HardwareEvidencePanel } from '../components/HardwareEvidencePanel.js';
import { HardwareReviewsPanel } from '../components/HardwareReviewsPanel.js';
import { LaptopStudioCard } from '../components/LaptopStudioCard.js';
import { LaptopTechnicalDiagram } from '../components/LaptopTechnicalDiagram.js';
import { ProductGalleryViewer } from '../components/ProductGalleryViewer.js';
import { SplitHeading } from '../components/SplitHeading.js';
import type { LaptopComponentInspectorMeta } from '../components/three/Laptop3DShowroom.js';
import type { DisassemblyStepId, LaptopPartId } from '../components/three/LaptopDiagnosticScene.js';
import { apiFetch, fetchServicesWithFallback, hasLiveBackend, localServicesData, publicRead } from '../lib/api.js';
import { isWeakDevice, isWebGLAvailable } from '../lib/webgl.js';
import { useAppStore } from '../store/useAppStore.js';

const loadLaptopShowroom = () => import('../components/three/Laptop3DShowroom.js');
const LazyLaptop3DShowroom = lazy(loadLaptopShowroom);
const LazyCadWorkbench = lazy(() => import('../components/three/CadWorkbench.js'));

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
  motherboard: {
    en: 'Mainboard / PCB Inspection — power delivery, connector integrity, and BIOS update readiness.',
    ar: 'فحص اللوحة الأم ودوائر الطاقة وسلامة المنافذ وجاهزية تحديث BIOS.',
  },
  wifi: {
    en: 'Wireless Module (M.2 Wi-Fi) — card form factor, antenna leads, and Bluetooth/Wi-Fi 6E upgrade options.',
    ar: 'بطاقة الشبكة اللاسلكية (M.2 Wi-Fi) — المقاس وتوصيلات الهوائي وخيارات الترقية.',
  },
  cover: {
    en: 'Bottom D-Cover — secured with captive Phillips screws; houses perforated intake grilles and rubber feet.',
    ar: 'الغطاء السفلي (D-Cover) — مثبت بمسامير Phillips ويحتوي على فتحات سحب الهواء.',
  },
  speakers: {
    en: 'Acoustic Stereo Speakers — speaker enclosures, amplifier tuning, and distortion/grille checks.',
    ar: 'السماعات الداخلية — فحص الصوت الستيريو والشبك الصوتي وعدم وجود تشويش.',
  },
};

function localizeSpecValue(val: string, isAr: boolean): string {
  if (!isAr) return val;
  return val
    .replace(/Not verified without SKU/g, 'غير مؤكد بدون SKU')
    .replace(/\(series options:/g, '(خيارات السلسلة:')
    .replace(/options vary by exact SKU/g, 'تختلف حسب رقم الـ SKU')
    .replace(/starting weight/g, 'الوزن الابتدائي')
    .replace(/optional by MTM/g, 'اختياري حسب MTM')
    .replace(/Integrated GPU \(shared CPU TDP\)/g, 'كرت مدمج (يشارك طاقة المعالج)');
}

type CategoryFilter = 'all' | 'saved' | EgyptianLaptopProduct['category'];

const CATEGORY_TABS: Array<{ id: CategoryFilter; en: string; ar: string }> = [
  { id: 'all', en: 'All Models', ar: 'الكل' },
  { id: 'saved', en: 'Saved', ar: 'المحفوظة' },
  { id: 'gaming', en: 'Gaming', ar: 'ألعاب' },
  { id: 'workstation', en: 'Workstation', ar: 'محطة عمل' },
  { id: 'creator', en: 'Creator', ar: 'صنّاع المحتوى' },
  { id: 'business', en: 'Business', ar: 'أعمال' },
  { id: 'student', en: 'Student', ar: 'طلاب' },
  { id: 'thin_light', en: 'Thin & Light', ar: 'نحيف وخفيف' },
  { id: 'budget', en: 'Budget', ar: 'اقتصادي' },
  { id: 'refurbished', en: 'Refurbished', ar: 'مجدد/استيراد' },
];

type SortOption = 'recommended' | 'name' | 'ram' | 'storage' | 'weight' | 'screen';

function parseWeightKg(raw: string): number {
  const m = raw.match(/(\d+(?:\.\d+)?)\s*kg/i);
  return m ? Number(m[1]) : 99;
}

function parseTgpWatts(raw: string): number {
  const m = raw.match(/(\d+)\s*W/i);
  return m ? Number(m[1]) : 0;
}

export function ServicesPage() {
  const {
    language,
    classicMode,
    market,
    setMarket,
    laptopViewerCommand,
    clearLaptopViewerCommand,
  } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const [searchParams] = useSearchParams();
  const isStaticMode = !hasLiveBackend();
  const [canUse3D, setCanUse3D] = useState(() => isWebGLAvailable() && !isWeakDevice());
  const [visualMode, setVisualMode] = useState<'gallery' | '3d' | 'internals' | 'diagram' | 'videos'>('gallery');
  const [expandedWorkspace, setExpandedWorkspace] = useState(false);
  const [showCadLab, setShowCadLab] = useState(false);
  const [pendingDisassemblyStep, setPendingDisassemblyStep] = useState<DisassemblyStepId | undefined>(undefined);
  const [pendingThermalMode, setPendingThermalMode] = useState(false);
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');
  const [visibleCount, setVisibleCount] = useState(8);
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [screenFilter, setScreenFilter] = useState<'all' | '13_14' | '15' | '16_plus'>('all');
  const [budgetFilter, setBudgetFilter] = useState<'all' | 'under_35k' | '35k_60k' | 'over_60k'>('all');
  const [compareCopied, setCompareCopied] = useState(false);

  useEffect(() => {
    const onResize = () => setCanUse3D(isWebGLAvailable() && !isWeakDevice());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [portSide, setPortSide] = useState<'left' | 'right'>('right');
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);
  const [selectedConfigByLaptop, setSelectedConfigByLaptop] = useState<Record<string, number>>(() => {
    try {
      const raw = sessionStorage.getItem('emadcoder_catalog_variants_v1');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(() => {
    try {
      return (sessionStorage.getItem('emadcoder_cat_filter_v1') as CategoryFilter) || 'all';
    } catch {
      return 'all';
    }
  });
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [cpuBrandFilter, setCpuBrandFilter] = useState<'all' | 'Intel' | 'AMD' | 'Apple' | 'Qualcomm'>(() => {
    try {
      return (sessionStorage.getItem('emadcoder_cat_cpu_v1') as 'all' | 'Intel' | 'AMD' | 'Apple' | 'Qualcomm') || 'all';
    } catch {
      return 'all';
    }
  });
  const [gpuBrandFilter, setGpuBrandFilter] = useState<'all' | 'NVIDIA' | 'AMD' | 'Intel' | 'Apple' | 'Qualcomm'>(() => {
    try {
      return (sessionStorage.getItem('emadcoder_cat_gpu_v1') as 'all' | 'NVIDIA' | 'AMD' | 'Intel' | 'Apple' | 'Qualcomm') || 'all';
    } catch {
      return 'all';
    }
  });
  const [ramFilter, setRamFilter] = useState<'all' | '8' | '16' | '32'>(() => {
    try {
      return (sessionStorage.getItem('emadcoder_cat_ram_v1') as 'all' | '8' | '16' | '32') || 'all';
    } catch {
      return 'all';
    }
  });
  const [storageFilter, setStorageFilter] = useState<'all' | '256' | '512' | '1000'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [laptopSearch, setLaptopSearch] = useState(() => {
    try {
      return sessionStorage.getItem('emadcoder_cat_search_v1') || '';
    } catch {
      return '';
    }
  });
  const [showCompare, setShowCompare] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([
    EGYPTIAN_MARKET_LAPTOPS[2].id,
    EGYPTIAN_MARKET_LAPTOPS[3].id,
  ]);
  const toggleCompareLaptop = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };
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
  const [selectedLaptopId, setSelectedLaptopId] = useState<string>(() => {
    try {
      const saved = sessionStorage.getItem('emadcoder_active_laptop_v1');
      if (saved && EGYPTIAN_MARKET_LAPTOPS.some((l) => l.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return EGYPTIAN_MARKET_LAPTOPS[2].id;
  });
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

  const { data } = useQuery({ queryKey: ['services'], queryFn: fetchServicesWithFallback, placeholderData: localServicesData, initialData: !hasLiveBackend() ? localServicesData : undefined, enabled: hasLiveBackend(), staleTime: 5 * 60_000 });
  const services = data?.services ?? [];

  const { data: marketData } = useQuery({
    queryKey: ['market-laptops'],
    enabled: hasLiveBackend(),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!hasLiveBackend()) {
        return { laptops: EGYPTIAN_MARKET_LAPTOPS, retailers: EGYPTIAN_HARDWARE_RETAILERS };
      }
      try {
        return await publicRead<{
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

  const allBrands = useMemo(
    () => Array.from(new Set(allLaptops.map((l) => l.brand))).sort((a, b) => a.localeCompare(b)),
    [allLaptops],
  );

  const availableFamilies = useMemo(() => {
    const src = brandFilter === 'all' ? allLaptops : allLaptops.filter((l) => l.brand === brandFilter);
    return Array.from(new Set(src.map((l) => l.productFamily).filter((x): x is string => Boolean(x)))).sort((a, b) => a.localeCompare(b));
  }, [allLaptops, brandFilter]);

  useEffect(() => {
    const compareParam = searchParams.get('compare');
    if (compareParam) {
      const ids = compareParam
        .split(',')
        .map((s) => s.trim())
        .filter((id) => allLaptops.some((l) => l.id === id))
        .slice(0, 4);
      if (ids.length > 0) {
        setCompareIds(ids);
        setShowCompare(true);
        window.setTimeout(() => {
          document.getElementById('laptop-compare')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        }, 120);
      }
    }
    const previewId = searchParams.get('previewLaptop');
    if (previewId && allLaptops.some((l) => l.id === previewId)) {
      setSelectedLaptopId(previewId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, allLaptops.length]);

  const filteredLaptops = useMemo(() => {
    const base =
      categoryFilter === 'all'
        ? allLaptops
        : categoryFilter === 'saved'
          ? allLaptops.filter((l) => savedLaptopIds.includes(l.id))
          : allLaptops.filter((l) => l.category === categoryFilter);
    const facetFiltered = base.filter((l) => {
      if (brandFilter !== 'all' && l.brand !== brandFilter) return false;
      if (familyFilter !== 'all' && l.productFamily !== familyFilter) return false;
      if (cpuBrandFilter !== 'all' && l.cpuBrand !== cpuBrandFilter) return false;
      if (gpuBrandFilter !== 'all' && l.gpuBrand !== gpuBrandFilter) return false;
      if (ramFilter === '8' && l.ramGb < 8) return false;
      if (ramFilter === '16' && l.ramGb < 16) return false;
      if (ramFilter === '32' && l.ramGb < 32) return false;
      if (storageFilter === '256' && l.storageGb < 256) return false;
      if (storageFilter === '512' && l.storageGb < 512) return false;
      if (storageFilter === '1000' && l.storageGb < 1000) return false;
      if (screenFilter === '13_14' && l.screenInches > 14.5) return false;
      if (screenFilter === '15' && (l.screenInches <= 14.5 || l.screenInches >= 15.9)) return false;
      if (screenFilter === '16_plus' && l.screenInches < 15.9) return false;
      if (budgetFilter !== 'all') {
        const p = l.lowestVerifiedPriceEgp;
        if (!p) return false;
        if (budgetFilter === 'under_35k' && p >= 35000) return false;
        if (budgetFilter === '35k_60k' && (p < 35000 || p > 60000)) return false;
        if (budgetFilter === 'over_60k' && p <= 60000) return false;
      }
      return true;
    });
    const q = laptopSearch.trim().toLowerCase();
    const matched = !q
      ? facetFiltered
      : facetFiltered.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.modelNumber.toLowerCase().includes(q) ||
          l.brand.toLowerCase().includes(q) ||
          l.specs.cpu.toLowerCase().includes(q) ||
          l.specs.gpu.toLowerCase().includes(q),
      );
    const sorted = [...matched];
    switch (sortBy) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'ram':
        sorted.sort((a, b) => b.ramGb - a.ramGb);
        break;
      case 'storage':
        sorted.sort((a, b) => b.storageGb - a.storageGb);
        break;
      case 'weight':
        sorted.sort((a, b) => parseWeightKg(a.chassisSpecs.weight) - parseWeightKg(b.chassisSpecs.weight));
        break;
      case 'screen':
        sorted.sort((a, b) => b.screenInches - a.screenInches);
        break;
      default:
        break;
    }
    return sorted;
  }, [allLaptops, categoryFilter, brandFilter, cpuBrandFilter, gpuBrandFilter, ramFilter, storageFilter, laptopSearch, savedLaptopIds, sortBy]);

  useEffect(() => {
    setVisibleCount(8);
  }, [categoryFilter, brandFilter, cpuBrandFilter, gpuBrandFilter, ramFilter, storageFilter, laptopSearch, sortBy]);

  const comparedLaptops = useMemo(
    () =>
      compareIds
        .map((id) => allLaptops.find((l) => l.id === id))
        .filter((l): l is EgyptianLaptopProduct => Boolean(l)),
    [compareIds, allLaptops],
  );

  const visibleLaptops = useMemo(() => filteredLaptops.slice(0, visibleCount), [filteredLaptops, visibleCount]);

  const laptopManifestMap = useLaptopManifestMap();
  const manifestLoaded = Object.keys(laptopManifestMap).length > 0;
  const activeLaptop = allLaptops.find((l) => l.id === selectedLaptopId) ?? allLaptops[0];
  const activeAssetManifest = laptopManifestMap[activeLaptop.id];
  const activePoster = laptopCatalogRenderPath(activeLaptop.id) || activeLaptop.image;
  const warmLaptopViewer = () => { if (!classicMode && canUse3D) void loadLaptopShowroom().catch(() => {}); };
  const hasDedicated3D =
    !manifestLoaded ||
    Boolean(
      activeAssetManifest &&
        activeAssetManifest.accuracyStatus !== 'unavailable' &&
        activeAssetManifest.assetPath,
    );
  const activeConfigIdx = selectedConfigByLaptop[activeLaptop.id] ?? 0;
  const activeConfig =
    activeLaptop.regionalConfigurations[activeConfigIdx] ?? activeLaptop.regionalConfigurations[0];

  const isRamSoldered = activeLaptop.internalDetails.ramDetailEn.toLowerCase().includes('soldered on board');
  const hasSecondarySsdBay = activeLaptop.internalDetails.ssdDetailEn.toLowerCase().includes('2× m.2');
  const rawBattery = activeConfig?.battery || activeLaptop.specs.battery;
  const batteryShortLabel = rawBattery.toLowerCase().includes('not verified')
    ? (rawBattery.match(/\d+\s*Wh[^)]*/i)?.[0] || 'Li-Polymer (Verify SKU)').replace(/\s*options?$/i, '').trim() + ' · Verify SKU'
    : rawBattery.length > 28
      ? rawBattery.split('(')[0].trim()
      : rawBattery;

  const componentSpecs = useMemo<Partial<Record<LaptopPartId, LaptopComponentInspectorMeta>>>(() => {
    const warnings = isAr ? activeLaptop.upgradeWarningsAr : activeLaptop.upgradeWarningsEn;
    return {
      cover: {
        titleEn: 'Bottom Chassis Cover (D-Cover)',
        titleAr: 'الغطاء السفلي (D-Cover)',
        specText: isAr ? activeLaptop.chassisSpecs.materialsAr : activeLaptop.chassisSpecs.materialsEn,
        functionEn: 'Protects internal electronics, carries captive screws, and provides perforated air intake grilles.',
        functionAr: 'يحمي المكونات الداخلية ويحتوي على فتحات سحب الهواء ومسامير التثبيت.',
        upgradeEn: 'Remove evenly with a plastic pry tool after powering off. Refer to Service Manual screw sequence.',
        upgradeAr: 'يُفك بأداة بلاستيكية برفق بعد إغلاق الجهاز تماماً وفق دليل الصيانة الرسمي.',
      },
      motherboard: {
        titleEn: 'System Board (Motherboard)',
        titleAr: 'اللوحة الأم (Motherboard)',
        specText: activeConfig?.cpu || activeLaptop.specs.cpu,
        functionEn: 'Connects the soldered CPU/SoC, memory channels, storage lanes, wireless module, cooling header, and I/O ports.',
        functionAr: 'تربط المعالج والذاكرة والتخزين والبطارية وكرت الشبكة ومنافذ الإدخال والإخراج.',
        upgradeEn: 'CPU is typically BGA-soldered on modern laptops. Inspect power delivery and connector latches before servicing.',
        upgradeAr: 'المعالج غالباً ملحوم على اللوحة الأم في أجهزة اللابتوب الحديثة.',
        referenceImage: 'images/hardware/parts/motherboard.jpg',
      },
      ram: {
        titleEn: 'Memory (SO-DIMM RAM)',
        titleAr: 'الذاكرة العشوائية (RAM)',
        specText: activeConfig?.ram || activeLaptop.specs.ram,
        functionEn: 'Holds active OS data, applications, and browser tabs for low-latency CPU access.',
        functionAr: 'تخزن البيانات النشطة للنظام والبرامج للوصول السريع من المعالج.',
        upgradeEn: isAr ? activeLaptop.internalDetails.ramDetailAr : activeLaptop.internalDetails.ramDetailEn,
        upgradeAr: activeLaptop.internalDetails.ramDetailAr,
        referenceImage: 'images/hardware/parts/ram.jpg',
        warningEn: warnings?.find((w) => w.toLowerCase().includes('ram') || w.toLowerCase().includes('ddr')),
        warningAr: warnings?.find((w) => w.includes('رام') || w.includes('DDR') || w.includes('الذاكرة')),
      },
      ssd: {
        titleEn: `NVMe SSD (${activeLaptop.ssdFormFactor || 'M.2'})`,
        titleAr: `وحدة التخزين SSD (${activeLaptop.ssdFormFactor || 'M.2'})`,
        specText: activeConfig?.storage || activeLaptop.specs.storage,
        functionEn: 'Stores the operating system, apps, and user files with high-speed PCIe NVMe flash memory.',
        functionAr: 'تخزن نظام التشغيل والبرامج والملفات بسرعة عالية عبر PCIe NVMe.',
        upgradeEn: isAr ? activeLaptop.internalDetails.ssdDetailAr : activeLaptop.internalDetails.ssdDetailEn,
        upgradeAr: activeLaptop.internalDetails.ssdDetailAr,
        referenceImage: 'images/hardware/parts/ssd.jpg',
        warningEn: warnings?.find((w) => w.toLowerCase().includes('m.2') || w.toLowerCase().includes('ssd')),
        warningAr: warnings?.find((w) => w.includes('M.2') || w.includes('التخزين')),
      },
      cooling: {
        titleEn: 'Thermal & Cooling System',
        titleAr: 'نظام التبريد والمروحة',
        specText: `${activeLaptop.chassisSpecs.cooling} (${activeLaptop.coolingFansCount ?? 1} fan${(activeLaptop.coolingFansCount ?? 1) === 1 ? '' : 's'})`,
        functionEn: 'Transfers heat from the CPU/GPU die through copper heat pipes to aluminum exhaust fins.',
        functionAr: 'ينقل الحرارة من المعالج عبر الأنابيب النحاسية إلى زعانف التشتيت والمروحة.',
        upgradeEn: isAr ? activeLaptop.internalDetails.coolingDetailAr : activeLaptop.internalDetails.coolingDetailEn,
        upgradeAr: activeLaptop.internalDetails.coolingDetailAr,
        referenceImage: 'images/hardware/parts/cooling.jpg',
      },
      battery: {
        titleEn: 'Li-Polymer Battery Pack',
        titleAr: 'البطارية الداخلية',
        specText: batteryShortLabel,
        functionEn: 'Supplies portable DC power through a keyed JBAT1 harness. Must be disconnected before internal upgrades.',
        functionAr: 'توفر الطاقة المحمولة للجهاز ويجب فصلها تماماً قبل لمس أي مكون داخلي.',
        upgradeEn: isAr ? activeLaptop.internalDetails.batteryDetailAr : activeLaptop.internalDetails.batteryDetailEn,
        upgradeAr: activeLaptop.internalDetails.batteryDetailAr,
        warningEn: 'Enable Service Mode (where supported) or unplug JBAT1 before removing RAM/SSD.',
        warningAr: 'فعّل وضع الصيانة Service Mode أو افصل كابل البطارية قبل فك الرام أو التخزين.',
      },
      wifi: {
        titleEn: 'Wireless Module (Wi-Fi 6E)',
        titleAr: 'بطاقة الشبكة اللاسلكية (Wi-Fi)',
        specText: activeLaptop.wifiModuleDetailEn || 'M.2 2230 WLAN',
        functionEn: 'Provides Wi-Fi and Bluetooth connectivity through dual MAIN/AUX coaxial antenna leads routed to the display.',
        functionAr: 'توفر اتصال Wi-Fi وBluetooth عبر سلكي هوائي MAIN وAUX.',
        upgradeEn: isAr ? activeLaptop.wifiModuleDetailAr || 'تحقق من قابلية الترقية حسب الموديل.' : activeLaptop.wifiModuleDetailEn || 'Confirm socketed vs soldered WLAN card by SKU.',
        upgradeAr: activeLaptop.wifiModuleDetailAr || 'تحقق من قابلية الترقية حسب الموديل.',
      },
      speakers: {
        titleEn: 'Stereo Speaker Modules',
        titleAr: 'السماعات الستيريو',
        specText: isAr ? activeLaptop.speakersDetailAr || 'سماعتان مدمجتان' : activeLaptop.speakersDetailEn || 'Dual stereo enclosures',
        functionEn: 'Outputs left and right acoustic channels from the lower palmrest corners.',
        functionAr: 'تخرج الصوت الستيريو من الزوايا السفلية للهيكل.',
        upgradeEn: 'Replaceable as a modular speaker assembly if crackling or distorted.',
        upgradeAr: 'قابلة للاستبدال كوحدة متكاملة في حال وجود تشويش أو تلف.',
      },
    };
  }, [activeLaptop, activeConfig, batteryShortLabel, isAr]);

  const setLaptopConfigIdx = (laptopId: string, idx: number) => {
    setSelectedConfigByLaptop((prev) => {
      const next = { ...prev, [laptopId]: idx };
      try {
        sessionStorage.setItem('emadcoder_catalog_variants_v1', JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
  };

  // Persist catalog filters & search so returning from /hardware/:id restores state cleanly
  useEffect(() => {
    try {
      sessionStorage.setItem('emadcoder_cat_filter_v1', categoryFilter);
      sessionStorage.setItem('emadcoder_cat_cpu_v1', cpuBrandFilter);
      sessionStorage.setItem('emadcoder_cat_gpu_v1', gpuBrandFilter);
      sessionStorage.setItem('emadcoder_cat_ram_v1', ramFilter);
      sessionStorage.setItem('emadcoder_cat_search_v1', laptopSearch);
    } catch {
      // ignore
    }
  }, [categoryFilter, cpuBrandFilter, gpuBrandFilter, ramFilter, laptopSearch]);

  // Restore scroll position once when returning to /services from a detail page
  useEffect(() => {
    try {
      const savedY = Number(sessionStorage.getItem('emadcoder_services_scroll_v1') || '0');
      if (savedY > 0) {
        sessionStorage.removeItem('emadcoder_services_scroll_v1');
        window.setTimeout(() => window.scrollTo({ top: savedY, behavior: 'auto' }), 80);
      }
    } catch {
      // ignore
    }
  }, []);

  const selectLaptop = (
    lap: EgyptianLaptopProduct,
    requestedTab?: 'gallery' | '3d' | 'internals' | 'diagram' | 'videos',
    requestedHotspot?: LaptopPartId | null,
    opts?: { disassemblyStep?: DisassemblyStepId; thermalMode?: boolean },
  ) => {
    setSelectedLaptopId(lap.id);
    try {
      sessionStorage.setItem('emadcoder_active_laptop_v1', lap.id);
    } catch {
      // ignore
    }
    recordRecentLaptop(lap.id);

    const nextMode = requestedTab ?? 'gallery';
    const nextAsset = laptopManifestMap[lap.id];
    const nextHas3D = !manifestLoaded || Boolean(nextAsset && nextAsset.accuracyStatus !== 'unavailable' && nextAsset.assetPath);
    if ((nextMode === '3d' || nextMode === 'internals') && !nextHas3D) {
      setVisualMode('gallery');
    } else {
      setVisualMode(nextMode);
    }

    setPendingDisassemblyStep(opts?.disassemblyStep);
    setPendingThermalMode(Boolean(opts?.thermalMode));

    if (requestedHotspot && (nextMode === 'internals' || nextMode === 'diagram' || (lap.verifiedHotspots as LaptopPartId[]).includes(requestedHotspot))) {
      setSelectedPart(requestedHotspot);
    } else {
      setSelectedPart(null);
    }
  };

  // Keep viewer synchronized with HardwareDetailPage navigation commands
  useEffect(() => {
    if (!laptopViewerCommand) return;
    if (laptopViewerCommand.brandFilter) {
      setBrandFilter(laptopViewerCommand.brandFilter);
    }
    if (laptopViewerCommand.compareIds && laptopViewerCommand.compareIds.length > 0) {
      setCompareIds(laptopViewerCommand.compareIds.slice(0, 4));
      setShowCompare(true);
      window.setTimeout(() => {
        document.getElementById('laptop-compare')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }, 120);
      clearLaptopViewerCommand();
      return;
    }
    const target = laptopViewerCommand.laptopId
      ? allLaptops.find((l) => l.id === laptopViewerCommand.laptopId) ?? activeLaptop
      : activeLaptop;
    selectLaptop(target, laptopViewerCommand.tab, laptopViewerCommand.hotspot ?? null, {
      disassemblyStep: laptopViewerCommand.disassemblyStep,
      thermalMode: laptopViewerCommand.thermalMode,
    });
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    clearLaptopViewerCommand();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laptopViewerCommand, allLaptops, clearLaptopViewerCommand]);

  // Safety guard: clear old hotspot/component selection and fall back to photography only if no dedicated GLB exists
  useEffect(() => {
    if ((visualMode === '3d' || visualMode === 'internals') && !hasDedicated3D) {
      setVisualMode('gallery');
    }
    setSelectedPart(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLaptop.id, hasDedicated3D]);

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
    document.getElementById('service-request')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
    <div className="ec-catalog mx-auto max-w-7xl space-y-12 overflow-x-hidden px-4 py-6 sm:px-6 lg:py-8">
      <section className="grid min-w-0 items-start gap-5 lg:grid-cols-12 lg:gap-7">
        <header className="min-w-0 border-b border-[var(--hairline)] pb-5 lg:col-span-12">
          <p className="mb-2 text-sm text-[var(--text-secondary)]">{isAr ? 'دليل اللابتوب والصيانة — سوق مصر' : 'Laptop & PC Support'} · <bdi>{activeLaptop.modelNumber}</bdi></p>
          <h1 tabIndex={-1} className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-4xl"><bdi>{activeLaptop.name}</bdi></h1>
        </header>
        <div className={expandedWorkspace ? 'hidden' : 'order-2 min-w-0 space-y-5 lg:col-span-5'}>
          <div className="space-y-4 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold">{isAr ? 'مواصفات الجهاز' : 'Device specifications'}</h2>
              {activeLaptop.condition === 'refurbished' && (
                <span className="rounded border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--status-warning)]">
                  {isAr ? 'مجدد / استيراد' : 'Refurbished'}
                </span>
              )}
            </div>

            {activeLaptop.regionalConfigurations.length > 1 && (
              <div className="space-y-1.5 border-b border-[var(--hairline)] pb-3">
                <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                  {isAr ? 'النسخ / التكوينات الموثقة' : 'Configuration Variant'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeLaptop.regionalConfigurations.map((cfg, idx) => (
                    <button
                      key={cfg.sku}
                      type="button"
                      aria-pressed={activeConfigIdx === idx}
                      onClick={() => setLaptopConfigIdx(activeLaptop.id, idx)}
                      className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-medium transition ${activeConfigIdx === idx
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                        }`}
                    >
                      {cfg.sku}
                    </button>
                  ))}
                </div>
                {activeConfig && (
                  <div className="space-y-1">
                    {activeConfig.configStatus && (
                      <span
                        className={`inline-block rounded border px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold uppercase ${activeConfig.configStatus === 'confirmed'
                          ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                          : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                          }`}
                      >
                        {activeConfig.configStatus === 'confirmed'
                          ? isAr ? 'تكوين مؤكد' : 'Confirmed configuration'
                          : activeConfig.configStatus === 'series_option'
                            ? isAr ? 'خيار ضمن السلسلة' : 'Series option'
                            : isAr ? 'غير مؤكد بدون SKU' : 'Not verified'}
                      </span>
                    )}
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {isAr ? activeConfig.regionNoteAr : activeConfig.regionNoteEn}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Clean 8-Item Primary Specifications Hierarchy */}
            <div className="space-y-2.5">
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'المواصفات الأساسية' : 'Primary Specifications'}
              </p>
              <dl className="grid grid-cols-1 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] text-xs sm:grid-cols-2 sm:gap-x-5 sm:divide-y-0">
                {[
                  { label: isAr ? 'المعالج' : 'Processor', value: activeConfig?.cpu || activeLaptop.specs.cpu },
                  {
                    label: isAr ? 'كرت الشاشة' : 'Graphics',
                    value: `${activeConfig?.gpu || activeLaptop.specs.gpu} · ${activeConfig?.gpuTgp || activeLaptop.gpuTgp || (isAr ? 'غير متوفر' : 'Unavailable')}`,
                  },
                  { label: isAr ? 'الذاكرة (RAM)' : 'Memory (RAM)', value: activeConfig?.ram || activeLaptop.specs.ram },
                  { label: isAr ? 'التخزين' : 'Storage', value: activeConfig?.storage || activeLaptop.specs.storage },
                  {
                    label: isAr ? 'الشاشة' : 'Display',
                    value: activeConfig?.display || activeLaptop.panelDetails || `${activeLaptop.specs.display} · ${activeLaptop.specs.refreshRate}`,
                  },
                  { label: isAr ? 'البطارية' : 'Battery', value: activeConfig?.battery || activeLaptop.specs.battery },
                  { label: isAr ? 'الوزن' : 'Weight', value: activeLaptop.chassisSpecs.weight },
                  { label: isAr ? 'الاتصال والمنافذ' : 'Connectivity', value: activeLaptop.chassisSpecs.ports },
                ].map((spec) => (
                  <div key={spec.label} className="py-2.5 sm:border-b sm:border-[var(--hairline)]">
                    <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{spec.label}</dt>
                    <dd dir={isAr && /غير مؤكد/.test(localizeSpecValue(spec.value, true)) ? 'rtl' : 'ltr'} className="mt-0.5 text-start font-medium text-[var(--text-primary)]">
                      {localizeSpecValue(spec.value, isAr)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Expandable Advanced Technical Specifications */}
            <details className="group rounded-lg border border-[var(--hairline)] bg-[var(--bg-elevated)]/40 px-3.5 py-2.5 text-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <span>{isAr ? 'مواصفات تقنية متقدمة وتفاصيل الهيكل' : 'Advanced Technical Specifications'}</span>
                <span className="transition group-open:rotate-180">▾</span>
              </summary>
              <dl className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[var(--hairline)] pt-3 sm:grid-cols-2">
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'الخامات والأبعاد' : 'Chassis & Dimensions'}</dt>
                  <dd className="text-[var(--text-secondary)]">
                    {isAr ? activeLaptop.chassisSpecs.materialsAr : activeLaptop.chassisSpecs.materialsEn}
                    <span dir="ltr" className="block font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {activeLaptop.chassisSpecs.dimensionsMm}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'التبريد' : 'Thermal Assembly'}</dt>
                  <dd dir="ltr" className="text-start text-[var(--text-secondary)]">{activeLaptop.chassisSpecs.cooling}</dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'مقاس التخزين' : 'SSD Form Factor'}</dt>
                  <dd dir="ltr" className="text-start text-[var(--text-secondary)]">{activeLaptop.ssdFormFactor || 'See manual'}</dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'السماعات' : 'Speakers'}</dt>
                  <dd className="text-[var(--text-secondary)]">
                    {isAr
                      ? activeLaptop.speakersDetailAr || 'ستيريو مدمج'
                      : activeLaptop.speakersDetailEn || 'Integrated stereo speakers'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'العائلة وسنة الإصدار' : 'Family & Release'}</dt>
                  <dd className="text-[var(--text-secondary)]">
                    {`${activeLaptop.productFamily || activeLaptop.brand}${activeLaptop.releaseYear ? ` · ${activeLaptop.releaseYear}` : ''}`}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'معمارية المعالج' : 'CPU Architecture'}</dt>
                  <dd className="text-[var(--text-secondary)]">{activeLaptop.cpuArchitecture || 'See OEM sheet'}</dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'الشاحن واللاسلكي' : 'Charger & Wireless'}</dt>
                  <dd dir="ltr" className="text-start text-[var(--text-secondary)]">
                    {`${activeLaptop.chargerWatts ? `${activeLaptop.chargerWatts}W AC · ` : ''}${activeLaptop.wifiBluetooth || 'Wi-Fi 6 / BT'}`}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{isAr ? 'النظام والألوان' : 'OS & Colors'}</dt>
                  <dd className="text-[var(--text-secondary)]">
                    {`${activeLaptop.osCompatibility || 'Windows 11'}${activeLaptop.availableColors?.length ? ` · ${activeLaptop.availableColors.join(', ')}` : ''}`}
                  </dd>
                </div>
              </dl>
            </details>

            <div className="space-y-2 border-t border-[var(--hairline)] pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="flex items-start gap-2">
                <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{isAr ? activeLaptop.upgradeabilityAr : activeLaptop.upgradeabilityEn}</span>
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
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
                onClick={() => {
                  try {
                    sessionStorage.setItem('emadcoder_services_scroll_v1', String(window.scrollY));
                  } catch {
                    // ignore
                  }
                }}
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
              {`${isAr ? 'المصدر' : 'Source'}: ${activeLaptop.specSourceName} · ${isAr ? 'تم التحقق' : 'Verified'}: ${activeLaptop.verifiedDate}`}
            </p>
          </div>
        </div>

        <div className={expandedWorkspace ? 'min-w-0 space-y-4 lg:col-span-12' : 'min-w-0 space-y-4 lg:col-span-7'}>
          {!['gallery'].includes(visualMode) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {activeLaptop.name}
              </p>
              <p dir="ltr" className="truncate text-start font-mono-tech text-[11px] text-[var(--accent-text)]">
                <bdi>{isAr ? activeLaptop.identifierLabelAr : activeLaptop.identifierLabelEn}</bdi>{' '}
                <bdi dir="ltr">{activeLaptop.modelNumber}</bdi>{' '}
                · {activeLaptop.brand}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-semibold ${visualMode === 'internals' && !hasDedicated3D
                ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                : visualMode === 'gallery'
                  ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : visualMode === 'videos'
                    ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : !hasDedicated3D
                      ? 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                }`}
            >
              {visualMode === 'gallery'
                ? isAr ? 'معرض الجهاز' : 'Product Gallery'
                : visualMode === 'internals'
                  ? !hasDedicated3D
                    ? isAr ? 'المعاينة الداخلية غير متوفرة' : 'Internal view unavailable'
                    : isAr ? 'نموذج مرجعي مستقل' : 'Dedicated Reference 3D'
                  : visualMode === 'diagram'
                    ? isAr ? 'مخطط تقني تقريبي' : 'Illustrative Diagram'
                    : visualMode === 'videos'
                      ? activeLaptop.reviewMatchType === 'exact_sku'
                        ? isAr ? 'مطابقة SKU دقيقة' : 'Exact SKU Match'
                        : isAr ? 'سلسلة / فئة' : 'Series / Family'
                      : hasDedicated3D
                        ? isAr ? 'نموذج 3D مرجعي (ليس CAD)' : 'Reference 3D (Not OEM CAD)'
                        : isAr ? 'نموذج 3D غير متوفر' : '3D Model Unavailable'}
            </span>
          </div>

          )}
          {/* 5-Tab Workspace Bar (Real Photography, 3D Preview, 3D Disassembly, Technical Diagram, Video Reviews) */}
          <div className="overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
            <div
              role="tablist"
              aria-label={isAr ? 'وضع معاينة الجهاز' : 'Device visual mode'}
              className="flex flex-wrap items-center gap-1 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] p-2"
            >
              {([
                { id: 'gallery' as const, en: 'Product Gallery', ar: 'معرض الجهاز', Icon: ImageIcon, disabled: false, reasonEn: '', reasonAr: '' },
                {
                  id: '3d' as const,
                  en: '3D Preview',
                  ar: 'معاينة 3D',
                  Icon: Box,
                  disabled: !hasDedicated3D,
                  reasonEn: 'No dedicated 3D asset exists for this exact model — showing photography only.',
                  reasonAr: 'لا يتوفر مجسم 3D مخصص لهذا الإصدار — تُعرض الصور المرجعية فقط.',
                },
                {
                  id: 'internals' as const,
                  en: '3D Disassembly',
                  ar: 'تفكيك 3D',
                  Icon: Layers,
                  disabled: !hasDedicated3D,
                  reasonEn: 'No dedicated internal 3D asset exists for this model.',
                  reasonAr: 'لا يتوفر مجسم تفكيك داخلي مخصص لهذا الإصدار.',
                },
                {
                  id: 'diagram' as const,
                  en: 'Technical Diagram',
                  ar: 'مخطط تقني',
                  Icon: Wrench,
                  disabled: false,
                  reasonEn: '',
                  reasonAr: '',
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
                    onPointerEnter={tab.id === '3d' || tab.id === 'internals' ? warmLaptopViewer : undefined}
                    onFocus={tab.id === '3d' || tab.id === 'internals' ? warmLaptopViewer : undefined}
                    onClick={() => {
                      if (tab.disabled) return;
                      setVisualMode(tab.id);
                      setSelectedPart(null);
                    }}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition ${tab.disabled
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

            {visualMode === 'gallery' && (
              <ProductGalleryViewer key={activeLaptop.id}
                title={`${activeLaptop.name} (${activeLaptop.modelNumber})`}
                items={activeLaptop.gallery}
                renderModelId={activeLaptop.id}
                isAr={isAr}
                photoTypeLabel={
                  activeLaptop.photoType === 'exact_sku'
                    ? isAr ? 'صورة SKU مطابقة' : 'Exact SKU Photo'
                    : activeLaptop.photoType === 'family_image'
                      ? isAr ? 'صورة السلسلة' : 'Family Image'
                      : isAr ? 'مرجع الفئة' : 'Category Reference'
                }
                sourceName={activeLaptop.specSourceName}
                sourceNote={isAr ? activeLaptop.photoSourceAr : activeLaptop.photoSourceEn}
                verifiedDate={activeLaptop.verifiedDate}
                manufacturerUrl={activeLaptop.manufacturerUrl}
                studioFallback={{
                  brand: activeLaptop.brand,
                  productFamily: activeLaptop.productFamily,
                  releaseYear: activeLaptop.releaseYear,
                  name: activeLaptop.name,
                  modelNumber: activeLaptop.modelNumber,
                  category: activeLaptop.category,
                  screenInches: activeLaptop.screenInches,
                  cpu: activeConfig?.cpu || activeLaptop.specs.cpu,
                  gpu: activeConfig?.gpu || activeLaptop.specs.gpu,
                  fanCount: activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1,
                  accentColor: activeLaptop.accentColor,
                  chassisColorHex: activeLaptop.chassisColorHex,
                  availableColors: activeLaptop.availableColors,
                }}
                onJumpTo3DPreset={
                  hasDedicated3D
                    ? (preset) => {
                      setVisualMode('3d');
                      setSelectedPart(preset);
                    }
                    : undefined
                }
              />
            )}

            {visualMode === '3d' && (
              <div
                style={{
                  background:
                    'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 68%, var(--studio-bg-edge) 100%)',
                }}
              >
                {!classicMode && canUse3D && activeAssetManifest?.assetPath ? (
                  <Suspense
                    fallback={
                      activePoster ? (
                        <img
                          src={`${baseUrl}${activePoster}`}
                          alt={`${activeLaptop.name} — ${isAr ? 'معاينة مرجعية' : 'reference preview'}`}
                          decoding="async"
                          className="h-[360px] w-full object-cover sm:h-[440px]"
                        />
                      ) : (
                        <div className="h-[360px] sm:h-[440px]">
                          <LaptopStudioCard
                            brand={activeLaptop.brand}
                            name={activeLaptop.name}
                            modelNumber={activeLaptop.modelNumber}
                            category={activeLaptop.category}
                            screenInches={activeLaptop.screenInches}
                            cpu={activeConfig?.cpu || activeLaptop.specs.cpu}
                            gpu={activeConfig?.gpu || activeLaptop.specs.gpu}
                            fanCount={activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1}
                            accentColor={activeLaptop.accentColor}
                            manufacturerUrl={activeLaptop.manufacturerUrl}
                            isAr={isAr}
                          />
                        </div>
                      )
                    }
                  >
                    <LazyLaptop3DShowroom
                      laptopId={activeLaptop.id}
                      laptopName={activeLaptop.name}
                      modelNumber={activeLaptop.modelNumber}
                      isAr={isAr}
                      assetManifest={activeAssetManifest}
                      internalLayout={activeLaptop.internalLayout}
                      gallery={activeLaptop.gallery}
                      fanCount={activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1}
                      defaultThermalMode={pendingThermalMode}
                      expandedWorkspace={expandedWorkspace}
                      onToggleExpandWorkspace={() => setExpandedWorkspace((v) => !v)}
                      selectedPart={selectedPart}
                      onSelectPart={setSelectedPart}
                      defaultInternals={false}
                      portSide={portSide}
                      onChangePortSide={(side) => {
                        setPortSide(side);
                        setSelectedPortId(null);
                      }}
                      verifiedHotspots={activeLaptop.verifiedHotspots}
                      fallback={
                        activePoster ? (
                          <img
                            src={`${baseUrl}${activePoster}`}
                            alt={activeLaptop.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <LaptopStudioCard
                            brand={activeLaptop.brand}
                            productFamily={activeLaptop.productFamily}
                            releaseYear={activeLaptop.releaseYear}
                            name={activeLaptop.name}
                            modelNumber={activeLaptop.modelNumber}
                            category={activeLaptop.category}
                            screenInches={activeLaptop.screenInches}
                            cpu={activeConfig?.cpu || activeLaptop.specs.cpu}
                            gpu={activeConfig?.gpu || activeLaptop.specs.gpu}
                            fanCount={activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1}
                            accentColor={activeLaptop.accentColor}
                            chassisColorHex={activeLaptop.chassisColorHex}
                            availableColors={activeLaptop.availableColors}
                            manufacturerUrl={activeLaptop.manufacturerUrl}
                            isAr={isAr}
                          />
                        )
                      }
                    />
                  </Suspense>
                ) : activePoster ? (
                  <img
                    src={`${baseUrl}${activePoster}`}
                    alt={activeLaptop.name}
                    className="h-[360px] w-full object-cover sm:h-[440px]"
                  />
                ) : (
                  <div className="h-[360px] sm:h-[440px]">
                    <LaptopStudioCard
                      brand={activeLaptop.brand}
                      name={activeLaptop.name}
                      modelNumber={activeLaptop.modelNumber}
                      category={activeLaptop.category}
                      screenInches={activeLaptop.screenInches}
                      cpu={activeConfig?.cpu || activeLaptop.specs.cpu}
                      gpu={activeConfig?.gpu || activeLaptop.specs.gpu}
                      fanCount={activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1}
                      accentColor={activeLaptop.accentColor}
                      manufacturerUrl={activeLaptop.manufacturerUrl}
                      isAr={isAr}
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  <span>
                    {activeAssetManifest?.assetPath
                      ? isAr
                        ? `نموذج مرجعي مستقل (${activeLaptop.modelNumber}) · مبني على الأبعاد الموثقة وليس CAD رسمياً`
                        : `Dedicated reference-based 3D model (${activeLaptop.modelNumber}) · Built from verified specs, not OEM CAD`
                      : !manifestLoaded
                        ? isAr ? 'جاري تحميل بيانات المجسم…' : 'Loading model information…'
                        : isAr
                          ? 'نموذج 3D مخصص غير متوفر — تُعرض الصور المرجعية فقط'
                          : 'Dedicated 3D model unavailable — showing reference photos only'}
                  </span>
                  {!classicMode && canUse3D && activeAssetManifest?.assetPath && (
                    <span>{isAr ? 'اسحب للدوران 360° · + / - للتقريب' : 'Drag to orbit 360° · + / - to zoom'}</span>
                  )}
                </div>
              </div>
            )}

            {visualMode === 'internals' && (
              <div>
                {!hasDedicated3D ? (
                  <div className="flex flex-col items-center justify-center gap-3 border-b border-[var(--hairline)] bg-[var(--studio-bg)] px-6 py-12 text-center">
                    <Layers className="h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
                    <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {isAr ? 'المعاينة الداخلية غير متوفرة' : 'Internal view unavailable'}
                    </p>
                    <p className="max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isAr ? activeLaptop.internalDetails.sourceNoteAr : activeLaptop.internalDetails.sourceNoteEn}
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 68%, var(--studio-bg-edge) 100%)',
                    }}
                  >
                    {!classicMode && canUse3D && activeAssetManifest?.assetPath ? (
                      <Suspense
                        fallback={
                          <div className="relative flex h-[430px] w-full flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-muted)] sm:h-[520px]">
                            {activePoster && <img src={`${baseUrl}${activePoster}`} alt={activeLaptop.name} className="max-h-[80%] w-full object-contain" decoding="async" />}
                            <Layers className="h-6 w-6 opacity-50" aria-hidden="true" />
                            <span>{isAr ? 'جاري تحميل العارض ثلاثي الأبعاد...' : 'Loading 3D inspection workspace...'}</span>
                          </div>
                        }
                      >
                        <LazyLaptop3DShowroom
                          laptopId={activeLaptop.id}
                          laptopName={activeLaptop.name}
                          modelNumber={activeLaptop.modelNumber}
                          isAr={isAr}
                          assetManifest={activeAssetManifest}
                          internalLayout={activeLaptop.internalLayout}
                          gallery={activeLaptop.gallery}
                          fanCount={activeLaptop.internalLayout?.fanCount ?? activeLaptop.coolingFansCount ?? 1}
                          ssdFormFactor={activeLaptop.ssdFormFactor ?? 'M.2 2230'}
                          ramSoldered={activeLaptop.internalLayout?.ramSoldered ?? isRamSoldered}
                          batteryLabel={batteryShortLabel}
                          serviceManualUrl={activeLaptop.serviceManualUrl}
                          componentSpecs={componentSpecs}
                          selectedPart={selectedPart}
                          onSelectPart={setSelectedPart}
                          defaultInternals
                          defaultStep={pendingDisassemblyStep}
                          defaultThermalMode={pendingThermalMode}
                          expandedWorkspace={expandedWorkspace}
                          onToggleExpandWorkspace={() => setExpandedWorkspace((v) => !v)}
                          verifiedHotspots={activeLaptop.verifiedHotspots}
                          fallback={
                            <div className="flex h-[300px] items-center justify-center p-6 text-center text-xs text-[var(--text-secondary)]">
                              {isAr ? activeLaptop.internalDetails.sourceNoteAr : activeLaptop.internalDetails.sourceNoteEn}
                            </div>
                          }
                        />
                      </Suspense>
                    ) : (
                      <div className="flex h-[240px] flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[var(--text-secondary)]">
                        <Layers className="h-6 w-6 text-[var(--text-muted)]" aria-hidden="true" />
                        <span>{isAr ? activeLaptop.internalDetails.sourceNoteAr : activeLaptop.internalDetails.sourceNoteEn}</span>
                      </div>
                    )}
                    <div className="border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {isAr ? activeLaptop.internalDetails.sourceNoteAr : activeLaptop.internalDetails.sourceNoteEn}
                    </div>
                  </div>
                )}

                {/* Always-readable verified internal component breakdown directly below viewer (ideal on mobile & desktop!) */}
                <div className="grid gap-2.5 border-t border-[var(--hairline)] bg-[var(--bg-elevated)]/45 p-4 sm:grid-cols-2">
                  {([
                    {
                      id: 'motherboard' as const,
                      labelEn: 'Motherboard / PCB',
                      labelAr: 'اللوحة الأم (Motherboard)',
                      text: isAr
                        ? `${activeLaptop.brand} ${activeLaptop.modelNumber} — راجع حالة المنافذ الملحومة أو القابلة للاستبدال قبل الترقية.`
                        : `${activeLaptop.brand} ${activeLaptop.modelNumber} — verify soldered vs socketed layout against manufacturer service manual before upgrading.`,
                    },
                    {
                      id: 'ram' as const,
                      labelEn: 'Memory (RAM)',
                      labelAr: 'الذاكرة (RAM)',
                      text: isAr ? activeLaptop.internalDetails.ramDetailAr : activeLaptop.internalDetails.ramDetailEn,
                    },
                    {
                      id: 'ssd' as const,
                      labelEn: 'Storage (SSD Slots)',
                      labelAr: 'التخزين (منافذ SSD)',
                      text: isAr ? activeLaptop.internalDetails.ssdDetailAr : activeLaptop.internalDetails.ssdDetailEn,
                    },
                    {
                      id: 'battery' as const,
                      labelEn: 'Battery',
                      labelAr: 'البطارية',
                      text: isAr ? activeLaptop.internalDetails.batteryDetailAr : activeLaptop.internalDetails.batteryDetailEn,
                    },
                    {
                      id: 'cooling' as const,
                      labelEn: 'Cooling Assembly',
                      labelAr: 'نظام التبريد',
                      text: isAr ? activeLaptop.internalDetails.coolingDetailAr : activeLaptop.internalDetails.coolingDetailEn,
                    },
                    ...(activeLaptop.wifiModuleDetailEn
                      ? [
                        {
                          id: 'wifi' as const,
                          labelEn: 'Wi-Fi Module (M.2)',
                          labelAr: 'بطاقة Wi-Fi (M.2)',
                          text: isAr
                            ? activeLaptop.wifiModuleDetailAr || activeLaptop.wifiModuleDetailEn
                            : activeLaptop.wifiModuleDetailEn,
                        },
                      ]
                      : []),
                    {
                      id: 'speakers' as const,
                      labelEn: 'Stereo Speakers',
                      labelAr: 'السماعات',
                      text: isAr
                        ? activeLaptop.speakersDetailAr || 'نظام صوتي ستيريو مدمج في الجزء الأمامي السفلي.'
                        : activeLaptop.speakersDetailEn || 'Integrated front-bottom stereo speaker enclosures.',
                    },
                  ]).map((item) => {
                    const focused = selectedPart === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPart(item.id)}
                        className={`rounded-lg border p-3 text-start transition ${focused
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--hairline)] bg-[var(--bg-surface)] hover:border-[var(--hairline-strong)]'
                          }`}
                      >
                        <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                          {isAr ? item.labelAr : item.labelEn}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.text}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {visualMode === 'diagram' && (
              <div>
                <LaptopTechnicalDiagram
                  modelName={activeLaptop.name}
                  modelNumber={activeLaptop.modelNumber}
                  fanCount={activeLaptop.coolingFansCount ?? (activeLaptop.modelVariant === 'gaming' ? 2 : 1)}
                  ssdFormFactor={activeLaptop.ssdFormFactor ?? 'M.2 2230'}
                  ramSoldered={isRamSoldered}
                  hasSecondarySsdBay={hasSecondarySsdBay}
                  batteryLabel={batteryShortLabel}
                  selectedPart={selectedPart}
                  onSelectPart={setSelectedPart}
                  isAr={isAr}
                />
                {selectedPart && componentSpecs[selectedPart] && (
                  <div className="border-t border-[var(--hairline)] bg-[var(--bg-elevated)]/55 px-4 py-3 text-xs">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                      {isAr ? componentSpecs[selectedPart]!.titleAr : componentSpecs[selectedPart]!.titleEn}
                    </p>
                    <p className="mt-1 font-medium text-[var(--text-primary)]">{componentSpecs[selectedPart]!.specText}</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {isAr ? componentSpecs[selectedPart]!.upgradeAr : componentSpecs[selectedPart]!.upgradeEn}
                    </p>
                  </div>
                )}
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
                  key={`${activeLaptop.id}-${activeConfig?.sku ?? ''}`}
                  query={`${activeLaptop.name} ${activeConfig?.sku ?? activeLaptop.modelNumber}`}
                  isAr={isAr}
                  compact
                />
              </div>
            )}
            <HardwareEvidencePanel
              id={activeLaptop.id}
              manufacturerUrl={activeLaptop.manufacturerUrl}
              isAr={isAr}
            />
          </div>

          <section id="cad-lab" className="scroll-mt-24 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4">
            {showCadLab ? (
              <Suspense
                fallback={
                  <p role="status" className="p-4 text-xs text-[var(--text-secondary)]">
                    {isAr ? 'جاري تحميل مختبر ملفات STEP الرسمية...' : 'Loading Official STEP CAD Workbench...'}
                  </p>
                }
              >
                <LazyCadWorkbench isAr={isAr} />
              </Suspense>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                    {isAr ? 'مختبر ملفات STEP الهندسية الرسمية' : 'Official STEP CAD Workbench'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {isAr
                      ? 'افتح ملفات STEP/STP الرسمية (مثل Framework 12/13 أو ملفك المحلي) داخل المتصفح عبر محرك OCCT.'
                      : 'Inspect authentic manufacturer STEP/STP CAD assemblies (Framework 12/13 or your local file) in-browser via OCCT WASM.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCadLab(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
                >
                  <Box className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  <span>{isAr ? 'تشغيل مختبر STEP' : 'Open STEP CAD Lab'}</span>
                </button>
              </div>
            )}
          </section>

          {selectedPart && visualMode === '3d' && (
            <div className="space-y-3 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <p>{isAr ? LAPTOP_NOTES[selectedPart].ar : LAPTOP_NOTES[selectedPart].en}</p>
              </div>
              {selectedPart === 'ports' && activeLaptop.verifiedPorts && activeLaptop.verifiedPorts.length > 0 && (
                <div className="space-y-2 border-t border-[var(--hairline)] pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--text-primary)]">
                      {isAr ? 'المنافذ الموثقة حسب الجانب' : 'Verified Connectors by Side'}
                    </span>
                    <div className="inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
                      {(['left', 'right'] as const).map((side) => (
                        <button
                          key={side}
                          type="button"
                          aria-pressed={portSide === side}
                          onClick={() => {
                            setPortSide(side);
                            setSelectedPortId(null);
                          }}
                          className={`px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${portSide === side
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                          {side === 'left' ? (isAr ? 'الجانب الأيسر' : 'Left Side') : (isAr ? 'الجانب الأيمن' : 'Right Side')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeLaptop.verifiedPorts
                      .filter((p) => p.side === portSide)
                      .map((port) => {
                        const isPortSel = selectedPortId === port.id;
                        return (
                          <button
                            key={port.id}
                            type="button"
                            aria-pressed={isPortSel}
                            onClick={() => setSelectedPortId(port.id)}
                            className={`rounded-lg border p-2.5 text-start transition ${isPortSel
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--hairline)] bg-[var(--bg-surface)] hover:border-[var(--hairline-strong)]'
                              }`}
                          >
                            <p className="font-mono-tech text-[11px] font-semibold text-[var(--text-primary)]">
                              {isAr ? port.labelAr : port.labelEn}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                              {isAr ? port.specAr : port.specEn}
                            </p>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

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
                    aria-pressed={market === 'eg'} onClick={() => setMarket('eg', 'EGP')}
                    className={`px-3 py-2 font-mono-tech text-xs font-semibold transition ${market === 'eg' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-primary)] text-[var(--text-muted)]'
                      }`}
                  >
                    EG · EGP
                  </button>
                  <button
                    type="button"
                    aria-pressed={market === 'eu'}
                    aria-pressed={market === 'eu'} onClick={() => setMarket('eu', 'EUR')}
                    className={`px-3 py-2 font-mono-tech text-xs font-semibold transition ${market === 'eu' ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-primary)] text-[var(--text-muted)]'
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
            <p className="mt-2.5 text-[10px] text-[var(--text-muted)]">
              {market === 'eu'
                ? isAr
                  ? 'ملاحظة: الأسعار الأوروبية باليورو تخضع لضريبة القيمة المضافة المحلية، وعند الشحن لمصر قد تُضاف جمارك وتكاليف شحن وتختلف شروط الضمان. سجل الأسعار يتفعّل عند ربط مزود معتمد.'
                  : 'Note: EU listings reflect European VAT and 2-year statutory warranty; shipping, customs duties, and local warranty differ if importing to Egypt. Price history activates once an authorized feed syncs.'
                : isAr
                  ? `البحث يستخدم رقم الموديل المختار (${activeConfig?.sku ?? activeLaptop.modelNumber}). سجل الأسعار وحالة المخزون يتفعّلان تلقائياً عند ربط واجهة تسعير معتمدة.`
                  : `Search links target the selected identifier (${activeConfig?.sku ?? activeLaptop.modelNumber}). Live stock and price history activate automatically when an authorized retailer feed is configured.`}
            </p>
          </div>
        </div>
      </section>

      {/* 1.5 Dedicated Upgradeability Center & Honest 8-Workload Performance Matrix */}
      <section className="grid gap-10 border-t border-[var(--hairline)] pt-12 lg:grid-cols-12">
        {/* Upgradeability Center */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {isAr ? 'مركز القابلية للترقية والصيانة' : 'Upgradeability Center'}
            </h2>
            {activeLaptop.serviceManualUrl && (
              <a
                href={activeLaptop.serviceManualUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono-tech text-[11px] font-semibold text-[var(--accent-text)] hover:underline"
              >
                <span>{isAr ? 'دليل الصيانة الرسمي' : 'Service Manual'}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <dl className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] text-xs">
            {[
              { label: isAr ? 'منافذ والحد الأقصى للرام' : 'Memory Slots & Max RAM', value: activeLaptop.upgradeSlots.ramSlots },
              { label: isAr ? 'تفاصيل الرام (ملحوم/قابل للتغيير)' : 'RAM Layout', value: isAr ? activeLaptop.internalDetails.ramDetailAr : activeLaptop.internalDetails.ramDetailEn },
              { label: isAr ? 'مقاس ومنافذ SSD' : 'SSD Format & Slots', value: `${activeLaptop.ssdFormFactor || 'Verify SKU'} · ${activeLaptop.upgradeSlots.storageSlots}` },
              { label: isAr ? 'البطارية والاستبدال' : 'Battery Replacement', value: isAr ? activeLaptop.internalDetails.batteryDetailAr : activeLaptop.internalDetails.batteryDetailEn },
              { label: isAr ? 'بطاقة Wi-Fi' : 'Wi-Fi Upgrade', value: isAr ? activeLaptop.wifiModuleDetailAr || 'تحقق من رقم الموديل' : activeLaptop.wifiModuleDetailEn || 'Confirm exact SKU in service manual' },
              { label: isAr ? 'صيانة التبريد' : 'Cooling Maintenance', value: isAr ? activeLaptop.internalDetails.coolingDetailAr : activeLaptop.internalDetails.coolingDetailEn },
            ].map((row) => (
              <div key={row.label} className="py-2.5">
                <dt className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">{row.label}</dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">{row.value}</dd>
              </div>
            ))}
          </dl>

          {activeLaptop.upgradeWarningsEn && activeLaptop.upgradeWarningsEn.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3.5 text-xs text-[var(--status-warning)]">
              <p className="font-mono-tech text-[10px] font-semibold uppercase">
                {isAr ? 'تنبيهات التوافق قبل الشراء' : 'Compatibility Warnings'}
              </p>
              <ul className="list-disc space-y-1 ps-4 text-[11px] leading-relaxed">
                {(isAr ? activeLaptop.upgradeWarningsAr || activeLaptop.upgradeWarningsEn : activeLaptop.upgradeWarningsEn).map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Performance & Benchmarks (8 Workloads — Zero Fabricated Scores) */}
        <div className="space-y-4 lg:col-span-7">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {isAr ? 'الأداء والاختبارات المرجعية' : 'Performance & Benchmarks'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {isAr
                ? 'لا نختلق أرقام FPS أو نتائج Cinebench أو درجات حرارة. تعرض البطاقات قدرات العتاد الموثقة مع روابط المراجع المستقلة.'
                : 'Zero fabricated FPS, Cinebench, temperature, or battery-hour numbers. Cards summarize verified hardware class with independent review source links.'}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {getLaptopWorkloadProfile(activeLaptop).map((wl) => (
              <div
                key={wl.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {isAr ? wl.labelAr : wl.labelEn}
                    </span>
                    <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[var(--accent-text)]">
                      {isAr ? wl.ratingAr : wl.ratingEn}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {isAr ? wl.noteAr : wl.noteEn}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  <span>
                    {wl.measuredScore
                      ? wl.measuredScore
                      : isAr
                        ? 'القياس الفعلي قيد الإضافة'
                        : 'Measured score pending'}
                  </span>
                  <a
                    href={wl.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-[var(--accent-text)] hover:underline"
                  >
                    <span>{`${wl.sourceName} (${wl.verifiedDate})`}</span>
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Verified Egyptian Market Laptop Catalog */}
      <section className="space-y-6 border-t border-[var(--hairline)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <SplitHeading as="h2" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {isAr ? 'موديلات لابتوب متداولة في مصر' : 'Egyptian Market Laptop Catalog'}
            </SplitHeading>
            <p className="text-xs text-[var(--text-muted)]">
              {isAr
                ? `${allLaptops.length} موديل موثق عبر ${allBrands.length} شركات مصنّعة — بدون تكرار صور بين العلامات التجارية.`
                : `${allLaptops.length} verified models across ${allBrands.length} brands — model-specific reference renders and verified photos.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                id="svc-laptop-search"
                name="laptopSearch"
                type="search"
                list="svc-laptop-autocomplete"
                value={laptopSearch}
                onChange={(e) => setLaptopSearch(e.target.value)}
                placeholder={isAr ? 'ابحث بالموديل أو المعالج...' : 'Search model, CPU...'}
                className="h-9 w-56 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] ps-8 pe-3 text-xs text-[var(--text-primary)]"
              />
              <datalist id="svc-laptop-autocomplete">
                {allBrands.map((b) => (
                  <option key={`brand-${b}`} value={b} />
                ))}
                {allLaptops.map((l) => (
                  <option key={`name-${l.id}`} value={l.name}>{`${l.brand} · ${l.modelNumber}`}</option>
                ))}
                {allLaptops.map((l) => (
                  <option key={`model-${l.id}`} value={l.modelNumber}>{l.name}</option>
                ))}
              </datalist>
            </div>
            <div role="group" aria-label={isAr ? 'طريقة العرض' : 'Catalog layout'} className="inline-flex overflow-hidden rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
              <button
                type="button"
                aria-pressed={viewLayout === 'grid'}
                aria-label={isAr ? 'عرض شبكي' : 'Grid view'}
                onClick={() => setViewLayout('grid')}
                className={`inline-flex h-9 w-9 items-center justify-center transition ${viewLayout === 'grid' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={viewLayout === 'list'}
                aria-label={isAr ? 'عرض قائمة' : 'List view'}
                onClick={() => setViewLayout('list')}
                className={`inline-flex h-9 w-9 items-center justify-center transition ${viewLayout === 'list' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowCompare((v) => !v)}
              aria-pressed={showCompare}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${showCompare
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              <span aria-live="polite" aria-atomic="true">{isAr ? `مقارنة (${compareIds.length}/4)` : `Compare (${compareIds.length}/4)`}</span>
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
                className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition ${active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--hairline-strong)]'
                  }`}
              >
                {tab.id === 'saved' ? `${isAr ? tab.ar : tab.en} (${savedLaptopIds.length})` : isAr ? tab.ar : tab.en}
              </button>
            );
          })}
        </div>

        {/* Multi-Facet Laptop Filters (Brand / CPU / GPU / RAM / Storage / Sort) */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'الماركة' : 'Brand'}</span>
            <select
              id="svc-filter-brand"
              name="brandFilter"
              value={brandFilter}
              onChange={(e) => {
                setBrandFilter(e.target.value);
                setFamilyFilter('all');
              }}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? `الكل (${allBrands.length})` : `All (${allBrands.length})`}</option>
              {allBrands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'العائلة' : 'Family'}</span>
            <select
              id="svc-filter-family"
              name="familyFilter"
              value={familyFilter}
              onChange={(e) => setFamilyFilter(e.target.value)}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              {availableFamilies.map((fam) => (
                <option key={fam} value={fam}>{fam}</option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'الشاشة' : 'Size'}</span>
            <select
              id="svc-filter-screen"
              name="screenFilter"
              value={screenFilter}
              onChange={(e) => setScreenFilter(e.target.value as 'all' | '13_14' | '15' | '16_plus')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'Any'}</option>
              <option value="13_14">13"–14"</option>
              <option value="15">15"–15.6"</option>
              <option value="16_plus">16"+</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'الميزانية' : 'Budget'}</span>
            <select
              id="svc-filter-budget"
              name="budgetFilter"
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value as 'all' | 'under_35k' | '35k_60k' | 'over_60k')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'Any'}</option>
              <option value="under_35k">{isAr ? 'أقل من 35k ج.م' : '< 35k EGP'}</option>
              <option value="35k_60k">{isAr ? '35k–60k ج.م' : '35k–60k EGP'}</option>
              <option value="over_60k">{isAr ? '+60k ج.م' : '60k+ EGP'}</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'المعالج' : 'CPU'}</span>
            <select
              id="svc-filter-cpu"
              name="cpuBrandFilter"
              value={cpuBrandFilter}
              onChange={(e) => setCpuBrandFilter(e.target.value as 'all' | 'Intel' | 'AMD' | 'Apple' | 'Qualcomm')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              <option value="Intel">Intel</option>
              <option value="AMD">AMD</option>
              <option value="Apple">Apple</option>
              <option value="Qualcomm">Qualcomm</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'كرت الشاشة' : 'GPU'}</span>
            <select
              id="svc-filter-gpu"
              name="gpuBrandFilter"
              value={gpuBrandFilter}
              onChange={(e) => setGpuBrandFilter(e.target.value as 'all' | 'NVIDIA' | 'AMD' | 'Intel' | 'Apple' | 'Qualcomm')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              <option value="NVIDIA">NVIDIA</option>
              <option value="AMD">AMD</option>
              <option value="Intel">Intel</option>
              <option value="Apple">Apple</option>
              <option value="Qualcomm">Qualcomm</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">RAM</span>
            <select
              id="svc-filter-ram"
              name="ramFilter"
              value={ramFilter}
              onChange={(e) => setRamFilter(e.target.value as 'all' | '8' | '16' | '32')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'Any'}</option>
              <option value="8">8GB+</option>
              <option value="16">16GB+</option>
              <option value="32">32GB+</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'التخزين' : 'SSD'}</span>
            <select
              id="svc-filter-storage"
              name="storageFilter"
              value={storageFilter}
              onChange={(e) => setStorageFilter(e.target.value as 'all' | '256' | '512' | '1000')}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="all">{isAr ? 'الكل' : 'Any'}</option>
              <option value="256">256GB+</option>
              <option value="512">512GB+</option>
              <option value="1000">1TB+</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono-tech text-[10px] uppercase">{isAr ? 'الترتيب' : 'Sort'}</span>
            <select
              id="svc-sort-by"
              name="sortBy"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
            >
              <option value="recommended">{isAr ? 'المقترح' : 'Recommended'}</option>
              <option value="name">{isAr ? 'الاسم' : 'Name (A–Z)'}</option>
              <option value="ram">{isAr ? 'أعلى RAM' : 'Highest RAM'}</option>
              <option value="storage">{isAr ? 'أكبر تخزين' : 'Largest Storage'}</option>
              <option value="weight">{isAr ? 'الأخف وزناً' : 'Lightest Weight'}</option>
              <option value="screen">{isAr ? 'أكبر شاشة' : 'Largest Screen'}</option>
            </select>
          </label>
          {(brandFilter !== 'all' || familyFilter !== 'all' || screenFilter !== 'all' || budgetFilter !== 'all' || cpuBrandFilter !== 'all' || gpuBrandFilter !== 'all' || ramFilter !== 'all' || storageFilter !== 'all' || laptopSearch.trim() || sortBy !== 'recommended') && (
            <button
              type="button"
              onClick={() => {
                setBrandFilter('all');
                setFamilyFilter('all');
                setScreenFilter('all');
                setBudgetFilter('all');
                setCpuBrandFilter('all');
                setGpuBrandFilter('all');
                setRamFilter('all');
                setStorageFilter('all');
                setSortBy('recommended');
                setLaptopSearch('');
              }}
              className="font-mono-tech text-[11px] text-[var(--accent-text)] hover:underline"
            >
              {isAr ? 'مسح الفلاتر' : 'Reset filters'}
            </button>
          )}
        </div>
        {budgetFilter !== 'all' && (
          <p className="text-[11px] text-[var(--status-warning)]">
            {isAr
              ? 'ملاحظة: فلترة الميزانية تعتمد على الأسعار الموثقة فقط — لا توجد أسعار مباشرة متاحة حالياً في الوضع الثابت، لذا لا نختلق أسعاراً.'
              : 'Budget filter uses verified live EGP prices only — zero fabricated prices are substituted when live retailer feeds are unconfigured.'}
          </p>
        )}

        {/* Up-to-4-Laptop Side-by-Side Comparison Matrix + Workload Recommendations */}
        {showCompare && (
          <div id="laptop-compare" className="scroll-mt-24 space-y-4 overflow-x-auto rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {isAr ? 'مقارنة جنبًا إلى جنب (حتى 4 أجهزة)' : 'Side-by-Side Comparison Matrix (up to 4)'}
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {isAr ? 'تُظلّل الصفوف المختلفة لسهولة الفحص. الأرقام غير الموثقة تُعرض بصراحة.' : 'Differing rows are softly highlighted. Unverified scores and live prices remain marked pending.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {compareIds.length < 4 && (
                  <select
                    id="svc-compare-add"
                    name="addCompareLaptop"
                    aria-label={isAr ? 'إضافة جهاز للمقارنة' : 'Add laptop to compare'}
                    value=""
                    onChange={(e) => {
                      if (e.target.value) toggleCompareLaptop(e.target.value);
                    }}
                    className="h-8 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 text-xs"
                  >
                    <option value="">{isAr ? '+ إضافة جهاز...' : '+ Add laptop...'}</option>
                    {allLaptops
                      .filter((l) => !compareIds.includes(l.id))
                      .map((l) => (
                        <option key={l.id} value={l.id}>{`${l.brand} — ${l.name}`}</option>
                      ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}${window.location.pathname}?compare=${compareIds.join(',')}`;
                    navigator.clipboard?.writeText(url).catch(() => { });
                    setCompareCopied(true);
                    window.setTimeout(() => setCompareCopied(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>{compareCopied ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'نسخ رابط المقارنة' : 'Copy Compare Link')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompare(false)}
                  className="rounded-lg border border-[var(--hairline-strong)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>

            {comparedLaptops.length >= 2 && <CompareStudio key={comparedLaptops.map(l=>l.id).join(',')} devices={comparedLaptops} isAr={isAr} />}
            {comparedLaptops.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                {isAr ? 'اختر جهازاً واحداً على الأقل من القائمة أعلاه للمقارنة.' : 'Select at least one laptop above to populate the comparison table.'}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-start text-xs">
                    <thead>
                      <tr className="border-b border-[var(--hairline-strong)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                        <th className="w-36 py-2.5 pe-3 text-start">{isAr ? 'المواصفة' : 'Spec'}</th>
                        {comparedLaptops.map((lap) => (
                          <th key={lap.id} className="min-w-[165px] py-2.5 pe-3 text-start align-top">
                            <div className="flex items-start justify-between gap-1.5">
                              <div>
                                <span className="block font-display text-xs font-bold normal-case text-[var(--text-primary)]">{lap.name}</span>
                                <span className="block font-mono-tech text-[9px] text-[var(--accent-text)]">{`${lap.brand} · ${lap.modelNumber}`}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleCompareLaptop(lap.id)}
                                aria-label={`Remove ${lap.name} from comparison`}
                                className="rounded px-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--status-danger)]"
                              >
                                ×
                              </button>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline)]">
                      {([
                        { key: 'brand', label: isAr ? 'الماركة والموديل' : 'Brand / Model', fn: (l: EgyptianLaptopProduct) => `${l.brand} (${l.modelNumber})` },
                        {
                          key: 'cpu',
                          label: isAr ? 'المعالج' : 'CPU',
                          fn: (l: EgyptianLaptopProduct) =>
                            (l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.cpu || l.specs.cpu,
                        },
                        {
                          key: 'gpu',
                          label: isAr ? 'كرت الشاشة' : 'GPU',
                          fn: (l: EgyptianLaptopProduct) =>
                            (l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.gpu || l.specs.gpu,
                        },
                        {
                          key: 'tgp',
                          label: 'GPU TGP',
                          fn: (l: EgyptianLaptopProduct) =>
                            (l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.gpuTgp || l.gpuTgp || 'Unavailable',
                        },
                        {
                          key: 'ram',
                          label: isAr ? 'الذاكرة والترقية' : 'RAM & Slots',
                          fn: (l: EgyptianLaptopProduct) =>
                            `${(l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.ram || l.specs.ram} (${l.upgradeSlots.ramSlots})`,
                        },
                        {
                          key: 'ssd',
                          label: isAr ? 'التخزين والمنافذ' : 'Storage & Slots',
                          fn: (l: EgyptianLaptopProduct) =>
                            `${(l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.storage || l.specs.storage} (${l.upgradeSlots.storageSlots})`,
                        },
                        {
                          key: 'display',
                          label: isAr ? 'الشاشة' : 'Display',
                          fn: (l: EgyptianLaptopProduct) =>
                            (l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.display || l.panelDetails || `${l.specs.display} · ${l.specs.refreshRate}`,
                        },
                        {
                          key: 'battery',
                          label: isAr ? 'البطارية' : 'Battery',
                          fn: (l: EgyptianLaptopProduct) =>
                            (l.regionalConfigurations[selectedConfigByLaptop[l.id] ?? 0] ?? l.regionalConfigurations[0])?.battery || l.specs.battery,
                        },
                        { key: 'weight', label: isAr ? 'الوزن' : 'Weight', fn: (l: EgyptianLaptopProduct) => l.chassisSpecs.weight },
                        {
                          key: 'cooling',
                          label: isAr ? 'التبريد' : 'Cooling',
                          fn: (l: EgyptianLaptopProduct) =>
                            l.internalLayout
                              ? `${l.internalLayout.fanCount} fan${l.internalLayout.fanCount === 1 ? '' : 's'} · ${l.internalLayout.heatpipeCount} pipes · ${l.internalLayout.exhaustVents} vent${l.internalLayout.exhaustVents === 1 ? '' : 's'}`
                              : l.chassisSpecs.cooling,
                        },
                        { key: 'ports', label: isAr ? 'المنافذ' : 'Ports', fn: (l: EgyptianLaptopProduct) => l.chassisSpecs.ports },
                        { key: 'bench', label: isAr ? 'الاختبارات' : 'Benchmarks', fn: () => (isAr ? 'القياس الفعلي قيد الإضافة' : 'Measured score pending') },
                        {
                          key: 'price',
                          label: isAr ? 'السعر الموثق' : 'Verified Price',
                          fn: (l: EgyptianLaptopProduct) =>
                            market === 'eg' && l.lowestVerifiedPriceEgp
                              ? `${l.lowestVerifiedPriceEgp.toLocaleString('en-US')} EGP`
                              : isAr ? 'غير متوفر' : 'Unavailable',
                        },
                        { key: 'warranty', label: isAr ? 'الضمان' : 'Warranty', fn: (l: EgyptianLaptopProduct) => (isAr ? l.warrantyNoteAr : l.warrantyNoteEn) },
                      ]).map((row) => {
                        const vals = comparedLaptops.map(row.fn);
                        const differs = new Set(vals).size > 1;
                        return (
                          <tr key={row.key} className={differs ? 'bg-[var(--accent-soft)]/25' : ''}>
                            <td className="py-2 pe-3 font-mono-tech text-[10px] font-medium text-[var(--text-muted)]">{row.label}</td>
                            {vals.map((v, i) => (
                              <td key={`${row.key}-${comparedLaptops[i].id}`} dir="ltr" className="py-2 pe-3 text-start text-[11px] leading-snug text-[var(--text-primary)]">
                                {v}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Spec-Based Workload Recommendations */}
                {(() => {
                  const gamingPick = [...comparedLaptops].sort((a, b) => parseTgpWatts(b.gpuTgp) - parseTgpWatts(a.gpuTgp))[0];
                  const creatorPick =
                    comparedLaptops.find((l) => /oled|dci-p3|100%\s*srgb/i.test(l.panelDetails || l.specs.display) && (l.gpuBrand === 'NVIDIA' || l.gpuBrand === 'Apple')) ??
                    gamingPick;
                  const portablePick = [...comparedLaptops].sort((a, b) => parseWeightKg(a.chassisSpecs.weight) - parseWeightKg(b.chassisSpecs.weight))[0];
                  const upgradePick =
                    comparedLaptops.find((l) => !l.internalLayout?.ramSoldered && (l.internalLayout?.ssdSlots ?? 1) >= 2) ??
                    comparedLaptops.find((l) => !l.internalLayout?.ramSoldered) ??
                    comparedLaptops[0];
                  return (
                    <div className="grid gap-2 border-t border-[var(--hairline)] pt-3 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { en: 'Gaming & 3D (TGP)', ar: 'الألعاب و3D (TGP)', lap: gamingPick },
                        { en: 'Creator & Editing', ar: 'المونتاج وصنّاع المحتوى', lap: creatorPick },
                        { en: 'Most Portable', ar: 'الأخف تنقلاً', lap: portablePick },
                        { en: 'Best Upgradeability', ar: 'الأفضل للترقية', lap: upgradePick },
                      ].map((rec) => (
                        <div key={rec.en} className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)] px-3 py-2 text-[11px]">
                          <p className="font-mono-tech text-[9px] uppercase text-[var(--accent-text)]">{isAr ? rec.ar : rec.en}</p>
                          <p className="mt-0.5 truncate font-semibold text-[var(--text-primary)]">{rec.lap.name}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* Catalog Results: Responsive Grid OR Compact List */}
        {visibleLaptops.length === 0 ? (
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center text-sm text-[var(--text-muted)]">
            {isAr ? 'لا توجد أجهزة تطابق الفلاتر الحالية.' : 'No laptops match the active filters.'}
          </div>
        ) : viewLayout === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleLaptops.map((lap) => {
              const active = lap.id === activeLaptop.id;
              const rowConfigIdx = selectedConfigByLaptop[lap.id] ?? 0;
              const rowConfig = lap.regionalConfigurations[rowConfigIdx] ?? lap.regionalConfigurations[0];
              const isSaved = savedLaptopIds.includes(lap.id);
              const isCompared = compareIds.includes(lap.id);
              const renderPath = laptopCatalogRenderPath(lap.id);
              const real = laptopPhotos[lap.id];
              const hasExactPhoto = (Boolean(real) || lap.photoType === 'exact_sku' && Boolean(lap.image)) && !failedThumbIds[lap.id + ':photo'];
              const hasRender = Boolean(renderPath) && !failedThumbIds[lap.id + ':render'];
              const useRender = !hasExactPhoto && hasRender;
              const thumbPath = hasExactPhoto ? (real?.url ?? lap.image) : useRender ? renderPath : undefined;
              const hasPhoto = Boolean(thumbPath);
              const rowPrice =
                market === 'eg' && lap.lowestVerifiedPriceEgp
                  ? `${lap.lowestVerifiedPriceEgp.toLocaleString('en-US')} EGP`
                  : isAr ? 'السعر غير متوفر' : 'Price unavailable';

              return (
                <article
                  key={lap.id}
                  style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 450px' }}
                  className={`flex flex-col overflow-hidden rounded-xl border bg-[var(--bg-surface)] transition ${active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/40' : 'border-[var(--hairline-strong)] hover:border-[var(--accent)]/60'}`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--studio-bg)]">
                    {hasPhoto ? (
                      <>
                        <img
                          src={`${baseUrl}${thumbPath}`}
                          alt={`${lap.name} (${lap.modelNumber}) — ${useRender ? (isAr ? 'رندر ثلاثي الأبعاد مرجعي' : 'reference 3D render') : (isAr ? 'صورة المنتج' : 'product photo')}`}
                          loading="lazy"
                          decoding="async"
                          onError={() => setFailedThumbIds((p) => ({ ...p, [lap.id + (useRender ? ':render' : ':photo')]: true }))}
                          className="h-full w-full object-contain"
                        />
                        <span className="pointer-events-none absolute bottom-2 start-2 rounded bg-[var(--bg-surface)]/92 px-1.5 py-0.5 font-mono-tech text-[9px] font-medium text-[var(--text-primary)] shadow-sm">
                          {useRender ? (isAr ? 'رندر 3D مرجعي' : 'Reference 3D render') : real ? (isAr ? 'صورة للسلسلة' : 'Family photo') : (isAr ? 'صورة SKU' : 'Exact SKU photo')}
                        </span>
                      </>
                    ) : (
                      <LaptopStudioCard
                        compact
                        brand={lap.brand}
                        productFamily={lap.productFamily}
                        releaseYear={lap.releaseYear}
                        name={lap.name}
                        modelNumber={lap.modelNumber}
                        category={lap.category}
                        screenInches={lap.screenInches}
                        cpu={rowConfig?.cpu || lap.specs.cpu}
                        gpu={rowConfig?.gpu || lap.specs.gpu}
                        fanCount={lap.internalLayout?.fanCount ?? lap.coolingFansCount ?? 1}
                        accentColor={lap.accentColor}
                        chassisColorHex={lap.chassisColorHex}
                        isAr={isAr}
                      />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-mono-tech text-[10px] font-semibold text-[var(--accent-text)]">{lap.brand}</span>
                        <span dir="ltr" className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--text-secondary)]">
                          {lap.modelNumber}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold leading-snug text-[var(--text-primary)]">{lap.name}</h3>
                      <p dir="ltr" className="line-clamp-2 text-start text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {`${rowConfig?.cpu || lap.specs.cpu} · ${rowConfig?.gpu || lap.specs.gpu}`}
                      </p>
                      <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {`${lap.ramGb}GB RAM · ${lap.storageGb >= 1000 ? `${lap.storageGb / 1000}TB` : `${lap.storageGb}GB`} SSD · ${rowPrice}`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--hairline)] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          selectLaptop(lap, 'gallery');
                          requestAnimationFrame(() => {
                            const target = document.querySelector<HTMLElement>('.ec-catalog h1');
                            target?.focus({preventScroll:true});
                            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                              document.querySelector('.ec-catalog .ec-gallery')?.animate([{opacity:0.5,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});
                          });
                          window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                        }}
                        className={`min-h-8 flex-1 rounded-lg px-3 text-[11px] font-semibold transition ${active
                          ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                          : 'bg-[var(--text-primary)] text-[var(--bg-primary)] hover:bg-[var(--accent)] hover:text-white'
                          }`}
                      >
                        {isAr ? 'عرض' : 'Inspect'}
                      </button>
                      <button
                        type="button"
                        aria-pressed={isCompared}
                        disabled={!isCompared && compareIds.length >= 4}
                        onClick={() => toggleCompareLaptop(lap.id)}
                        className={`inline-flex min-h-11 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition disabled:opacity-40 ${isCompared
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                          }`}
                      >
                        {isCompared ? <Check className="h-3 w-3" aria-hidden="true" /> : <GitCompare className="h-3 w-3" aria-hidden="true" />}
                        <span>{isAr ? 'قارن' : 'Compare'}</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? (isAr ? 'إزالة من المحفوظة' : 'Remove bookmark') : (isAr ? 'حفظ' : 'Bookmark')}
                        onClick={() => toggleSavedLaptop(lap.id)}
                        className={`inline-flex min-h-8 w-8 items-center justify-center rounded-lg border transition ${isSaved
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                          }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {visibleLaptops.map((lap) => {
              const active = lap.id === activeLaptop.id;
              const rowConfigIdx = selectedConfigByLaptop[lap.id] ?? 0;
              const rowConfig = lap.regionalConfigurations[rowConfigIdx] ?? lap.regionalConfigurations[0];
              const isSaved = savedLaptopIds.includes(lap.id);
              const isCompared = compareIds.includes(lap.id);
              const renderPath = laptopCatalogRenderPath(lap.id);
              const real = laptopPhotos[lap.id];
              const hasExactPhoto = (Boolean(real) || lap.photoType === 'exact_sku' && Boolean(lap.image)) && !failedThumbIds[lap.id + ':photo'];
              const hasRender = Boolean(renderPath) && !failedThumbIds[lap.id + ':render'];
              const useRender = !hasExactPhoto && hasRender;
              const thumbPath = hasExactPhoto ? (real?.url ?? lap.image) : useRender ? renderPath : undefined;
              const hasPhoto = Boolean(thumbPath);
              const rowPrice =
                market === 'eg' && lap.lowestVerifiedPriceEgp
                  ? `${lap.lowestVerifiedPriceEgp.toLocaleString('en-US')} EGP`
                  : isAr ? 'السعر غير متوفر' : 'Price unavailable';

              return (
                <div
                  key={lap.id}
                  className={`flex flex-col gap-4 py-4 transition sm:flex-row sm:items-center sm:justify-between ${active ? 'rounded-xl bg-[var(--accent-soft)]/55 px-3 -mx-3' : ''}`}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--studio-bg)] sm:h-20 sm:w-36">
                      {hasPhoto ? (
                        <>
                        <img
                          src={`${baseUrl}${thumbPath}`}
                          alt={`${lap.name} (${lap.modelNumber}) — ${useRender ? (isAr ? 'رندر ثلاثي الأبعاد مرجعي' : 'reference 3D render') : (isAr ? 'صورة المنتج' : 'product photo')}`}
                          loading="lazy"
                          decoding="async"
                          onError={() => setFailedThumbIds((p) => ({ ...p, [lap.id + (useRender ? ':render' : ':photo')]: true }))}
                          className="h-full w-full object-contain"
                        />
                        <span className="absolute bottom-1 start-1 rounded bg-[var(--bg-surface)]/95 px-1 py-0.5 text-[8px] text-[var(--text-primary)]">
                          {useRender ? (isAr ? 'رندر مرجعي' : '3D render') : real ? (isAr ? 'صورة للسلسلة' : 'Family photo') : (isAr ? 'صورة SKU' : 'SKU photo')}
                        </span>
                        </>
                      ) : (
                        <LaptopStudioCard
                          compact
                          brand={lap.brand}
                          name={lap.name}
                          modelNumber={lap.modelNumber}
                          category={lap.category}
                          screenInches={lap.screenInches}
                          cpu={rowConfig?.cpu || lap.specs.cpu}
                          gpu={rowConfig?.gpu || lap.specs.gpu}
                          fanCount={lap.internalLayout?.fanCount ?? lap.coolingFansCount ?? 1}
                          accentColor={lap.accentColor}
                          isAr={isAr}
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{lap.name}</h3>
                        <span dir="ltr" className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                          {`${lap.brand} · ${lap.modelNumber}`}
                        </span>
                      </div>
                      <p dir="ltr" className="text-start text-xs text-[var(--text-secondary)]">
                        {`${rowConfig?.cpu || lap.specs.cpu} · ${rowConfig?.gpu || lap.specs.gpu} · ${rowConfig?.ram || lap.specs.ram}`}
                      </p>
                      <span className="block font-mono-tech text-[10px] text-[var(--text-muted)]">{rowPrice}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    <button
                      type="button"
                      aria-pressed={isCompared}
                      disabled={!isCompared && compareIds.length >= 4}
                      onClick={() => toggleCompareLaptop(lap.id)}
                      className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition disabled:opacity-40 ${isCompared
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                        }`}
                    >
                      {isCompared ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{isAr ? 'قارن' : 'Compare'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => toggleSavedLaptop(lap.id)}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${isSaved
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                        }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isSaved ? (isAr ? 'محفوظ' : 'Saved') : (isAr ? 'حفظ' : 'Save')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        selectLaptop(lap, 'gallery');
                          requestAnimationFrame(() => {
                            const target = document.querySelector<HTMLElement>('.ec-catalog h1');
                            target?.focus({preventScroll:true});
                            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                              document.querySelector('.ec-catalog .ec-gallery')?.animate([{opacity:0.5,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});
                          });
                        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                      }}
                      className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition ${active
                        ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                        : 'bg-[var(--text-primary)] text-[var(--bg-primary)] hover:bg-[var(--accent)] hover:text-white'
                        }`}
                    >
                      {isAr ? 'عرض اللابتوب' : 'View laptop'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[var(--text-muted)]">
          <span className="font-mono-tech text-[11px]">
            {isAr
              ? `عرض ${visibleLaptops.length} من أصل ${filteredLaptops.length} موديل`
              : `Showing ${visibleLaptops.length} of ${filteredLaptops.length} models`}
          </span>
          {filteredLaptops.length > visibleCount && (
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 8)}
              className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              {isAr ? 'عرض المزيد' : `Show more (${filteredLaptops.length - visibleCount} remaining)`}
            </button>
          )}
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
                    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
                  className={`text-sm ${statusMsg?.kind === 'error' ? 'text-[var(--status-danger)]' : 'text-[var(--accent-text)]'}`}
                >
                  {statusMsg?.text}
                </p>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function CompareStudio({devices,isAr}:{devices:readonly EgyptianLaptopProduct[];isAr:boolean}) {
  const [pair,setPair]=useState([0,1]);
  const [split,setSplit]=useState(50);
  const [failed,setFailed]=useState(false);
  const paths=pair.map(i=>laptopCatalogRenderPath(devices[i]?.id));
  return <details className="ec-split rounded-lg border border-[var(--hairline-strong)] p-3">
    <summary className="cursor-pointer py-3 text-sm font-semibold">{isAr?'مقارنة الشكل بالسحب':'Slide to compare designs'}</summary>
    <div dir="ltr" className="grid grid-cols-2 gap-2">
      {pair.map((index,side)=><select key={side} value={index} aria-label={side===0?(isAr?'الجهاز الأيسر':'Left laptop'):(isAr?'الجهاز الأيمن':'Right laptop')}
        className="min-w-0 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2 text-sm"
        onChange={e=>{const next=[...pair];next[side]=Number(e.target.value);setPair(next);setFailed(false);setSplit(50)}}>
        {devices.map((l,i)=><option key={l.id} value={i} disabled={pair[1-side]===i}>{l.name}</option>)}
      </select>)}
    </div>
    {failed || paths.some(p=>!p) ? <p>{isAr?'المعاينة غير متاحة لهذا الاختيار':'Preview unavailable for this pair'}</p> :
    <div dir="ltr" className="relative mx-auto my-2 aspect-[16/10] max-w-2xl overflow-hidden rounded-lg bg-[var(--studio-bg)]">
      {paths.map((path,i)=><img key={path} loading="lazy" decoding="async" src={import.meta.env.BASE_URL+path} alt={devices[pair[i]].name}
        onError={()=>setFailed(true)} className="absolute inset-0 h-full w-full object-contain"
        style={{clipPath:i===0?'inset(0 '+(100-split)+'% 0 0)':'inset(0 0 0 '+split+'%)'}}/>)}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{left:split+'%'}}><span className="absolute top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/85 text-white">↔</span></div>
      <input type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))} aria-label={isAr?'موضع فاصل المقارنة':'Comparison divider'} aria-valuetext={split+'%'} className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"/>
    </div>}
    <p className="text-sm text-[var(--text-secondary)]">{isAr?'رندرات مرجعية بمقياس تقريبي. اسحب الفاصل أو استخدم الأسهم.':'Reference renders, not to scale. Drag the divider or use arrow keys.'}</p>
  </details>
}

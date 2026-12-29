import { gpuPhotos } from '../lib/gpuPhotos.js';
import {
  CURATED_HARDWARE_VIDEO_TOPICS,
  EUROPEAN_HARDWARE_RETAILERS,
  PC_BUILD_CATEGORIES,
  RGB_PRESETS,
  VERIFIED_PC_COMPONENTS,
  decodeBuildFromQuery,
  encodeBuildToQuery,
  getEffectiveComponentPriceEgp,
  recommendBuildByBudgetAndWorkload,
  searchHardwareCatalog,
  validatePCCompatibility,
  type PCComponentCategory,
  type PCComponentSpec,
  type PCWorkloadId,
} from '@emadcoder/shared/hardware';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Fan,
  GitCompare,
  HardDrive,
  HelpCircle,
  Monitor,
  PackageCheck,
  Redo2,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HardwareReviewsPanel } from '../components/HardwareReviewsPanel.js';
import { SplitHeading } from '../components/SplitHeading.js';
import type { CameraPresetId, RigComponentId } from '../components/three/HardwareShowroomScene.js';
import { apiFetch, fetchPCComponentsWithFallback, hasLiveBackend, publicRead } from '../lib/api.js';
import { isWeakDevice, isWebGLAvailable } from '../lib/webgl.js';
import { useAppStore } from '../store/useAppStore.js';

const loadHardwareShowroom = () => import('../components/three/Hardware3DShowroom.js');
const LazyHardware3DShowroom = lazy(loadHardwareShowroom);

const SAVED_BUILDS_KEY = 'emadcoder_saved_pc_builds_v1';

interface SavedBuildRecord {
  id: string;
  name: string;
  workload: PCWorkloadId;
  createdAt: string;
  selection: Record<PCComponentCategory, string>;
}

const SLOTS: Array<{
  key: PCComponentCategory;
  labelEn: string;
  labelAr: string;
  defaultImg: string;
  rigPart?: RigComponentId;
}> = [
  { key: 'cpu', labelEn: 'Processor (CPU)', labelAr: 'المعالج (CPU)', defaultImg: 'images/hardware/parts/cpu.jpg', rigPart: 'cpu' },
  { key: 'motherboard', labelEn: 'Motherboard', labelAr: 'اللوحة الأم', defaultImg: 'images/hardware/parts/motherboard.jpg', rigPart: 'motherboard' },
  { key: 'gpu', labelEn: 'Graphics Card (GPU)', labelAr: 'كرت الشاشة (GPU)', defaultImg: 'images/hardware/parts/gpu.jpg', rigPart: 'gpu' },
  { key: 'ram', labelEn: 'Memory (RAM)', labelAr: 'الذاكرة العشوائية (RAM)', defaultImg: 'images/hardware/parts/ram.jpg', rigPart: 'ram' },
  { key: 'storage', labelEn: 'Primary SSD (NVMe / SATA)', labelAr: 'التخزين الأساسي (SSD)', defaultImg: 'images/hardware/parts/ssd.jpg', rigPart: 'storage' },
  { key: 'hdd', labelEn: 'Secondary HDD (Optional)', labelAr: 'قرص إضافي (HDD)', defaultImg: 'images/hardware/parts/ssd.jpg' },
  { key: 'psu', labelEn: 'Power Supply (PSU)', labelAr: 'مزود الطاقة (PSU)', defaultImg: 'images/hardware/parts/psu.jpg', rigPart: 'psu' },
  { key: 'cooling', labelEn: 'CPU Cooling', labelAr: 'تبريد المعالج', defaultImg: 'images/hardware/parts/cooling.jpg', rigPart: 'cooling' },
  { key: 'case', labelEn: 'PC Case', labelAr: 'الصندوق (Case)', defaultImg: 'images/hardware/parts/case.jpg', rigPart: 'case' },
  { key: 'fans', labelEn: 'Case Fans (Optional)', labelAr: 'مراوح الصندوق', defaultImg: 'images/hardware/parts/cooling.jpg' },
  { key: 'accessory', labelEn: 'Monitor / Display', labelAr: 'الشاشة / الملحقات', defaultImg: 'images/hardware/builds/gaming-1440p.jpg' },
];

const WORKLOADS: Array<{ id: PCWorkloadId; labelEn: string; labelAr: string }> = [
  { id: 'gaming', labelEn: 'Gaming', labelAr: 'ألعاب' },
  { id: 'programming', labelEn: 'Programming', labelAr: 'برمجة' },
  { id: 'ai', labelEn: 'AI & ML', labelAr: 'ذكاء اصطناعي' },
  { id: 'video_editing', labelEn: 'Video Editing', labelAr: 'مونتاج' },
  { id: 'streaming', labelEn: 'Streaming', labelAr: 'بث مباشر' },
  { id: '3d_rendering', labelEn: '3D Rendering', labelAr: 'ريندر 3D' },
  { id: 'workstation', labelEn: 'Workstation', labelAr: 'محطة عمل' },
];

const BUDGET_STEPS = [45000, 65000, 90000, 125000, 180000];

const DEFAULT_SELECTION: Record<PCComponentCategory, string> = {
  cpu: 'cpu-r7-7800x3d',
  motherboard: 'mb-b650-tomahawk',
  gpu: 'gpu-rtx-4070-super',
  ram: 'ram-32gb-ddr5',
  storage: 'ssd-2tb-nvme',
  hdd: 'hdd-none',
  psu: 'psu-850w-gold',
  case: 'case-airflow-atx',
  cooling: 'cool-240-aio',
  fans: 'fans-3pack-120-pwm',
  accessory: 'acc-1440p-180',
};

function formatPriceLabel(comp: PCComponentSpec | undefined, isAr: boolean): { text: string; tone: 'live' | 'stale' | 'included' | 'unavailable' } {
  if (!comp || comp.specs.isNoneOption) {
    return { text: isAr ? 'مرفق / بدون' : 'Included', tone: 'included' };
  }
  const eff = getEffectiveComponentPriceEgp(comp);
  if (eff.price === null) {
    return { text: isAr ? 'سعر أمازون مصر غير متاح' : 'Live price unavailable', tone: 'unavailable' };
  }
  return {
    text: `${eff.price.toLocaleString('en-US')} ${isAr ? 'ج.م' : 'EGP'}`,
    tone: eff.kind === 'stale' ? 'stale' : 'live',
  };
}

function summarizeSpecs(comp: PCComponentSpec): string {
  const bits: string[] = [];
  if (comp.specs.socket) bits.push(comp.specs.socket);
  if (comp.specs.chipset) bits.push(comp.specs.chipset);
  if (comp.specs.cores) bits.push(`${comp.specs.cores}C`);
  if (comp.specs.ramType) bits.push(comp.specs.ramType);
  if (comp.specs.vramGb) bits.push(`${comp.specs.vramGb}GB VRAM`);
  if (comp.specs.lengthMm) bits.push(`${comp.specs.lengthMm}mm`);
  if (comp.specs.tdpWatts) bits.push(`${comp.specs.tdpWatts}W TDP`);
  if (comp.specs.wattage) bits.push(`${comp.specs.wattage}W`);
  if (comp.specs.formFactor) bits.push(comp.specs.formFactor);
  if (comp.specs.interface) bits.push(comp.specs.interface);
  if (comp.specs.radiatorMm) bits.push(`${comp.specs.radiatorMm}mm AIO`);
  if (comp.specs.coolerHeightMm) bits.push(`${comp.specs.coolerHeightMm}mm Air`);
  if (comp.specs.fanCount) bits.push(`${comp.specs.fanCount}× ${comp.specs.fanSizeMm ?? 120}mm`);
  return bits.join(' · ');
}

function loadSavedBuilds(): SavedBuildRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_BUILDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function HardwarePage() {
  const {
    language,
    classicMode,
    market,
    setMarket,
    ownedPcSlots,
    toggleOwnedPcSlot,
    setOwnedPcSlot,
    pendingComponentChange,
    clearPendingComponentChange,
    setActivePcSelection,
  } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const [searchParams, setSearchParams] = useSearchParams();

  const { data } = useQuery({ queryKey: ['pc-components'], queryFn: fetchPCComponentsWithFallback, enabled: hasLiveBackend(), staleTime: 5 * 60_000, refetchOnWindowFocus: false });
  const components = useMemo<PCComponentSpec[]>(
    () => (data?.components && data.components.length > 0 ? data.components : VERIFIED_PC_COMPONENTS).map((part) => {
      if (part.category !== 'gpu') return part;
      const visual = VERIFIED_PC_COMPONENTS.find((candidate) => candidate.id === part.id && candidate.image?.startsWith('images/hardware/gpus/'));
      return visual ? { ...part, image: gpuPhotos[part.id]?.file ?? visual.image, modelAssetPath: visual.modelAssetPath, modelFidelity: visual.modelFidelity, modelAttribution: visual.modelAttribution } : part;
    }),
    [data],
  );

  // Reference-only EUR->EGP rate (cached 6h in KV on live backend)
  const { data: fxData } = useQuery({
    queryKey: ['market-fx'],
    enabled: hasLiveBackend(),
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!hasLiveBackend()) return null;
      try {
        return await publicRead<{ ok: boolean; rate: number | null; source: string; updatedAt: string | null }>(
          '/api/v1/market/fx',
        );
      } catch {
        return null;
      }
    },
    staleTime: 1000 * 60 * 30,
  });

  const byId = useMemo(() => {
    const map = new Map<string, PCComponentSpec>();
    for (const c of components) map.set(c.id, c);
    return map;
  }, [components]);

  const [selection, setSelection] = useState<Record<PCComponentCategory, string>>(DEFAULT_SELECTION);
  const [pastHistory, setPastHistory] = useState<Array<Record<PCComponentCategory, string>>>([]);
  const [futureHistory, setFutureHistory] = useState<Array<Record<PCComponentCategory, string>>>([]);
  const [isEditedCopy, setIsEditedCopy] = useState(false);
  const [isSwitching3D, setIsSwitching3D] = useState(false);
  const [viewerResetKey, setViewerResetKey] = useState(0);
  const [isolatedPart, setIsolatedPart] = useState<RigComponentId | null>(null);
  const buildSwitchVersionRef = useRef(0);
  const viewerSectionRef = useRef<HTMLElement>(null);
  const editorSectionRef = useRef<HTMLElement>(null);
  const compareSectionRef = useRef<HTMLDivElement>(null);

  const applySelectionWithHistory = (
    next:
      | Record<PCComponentCategory, string>
      | ((prev: Record<PCComponentCategory, string>) => Record<PCComponentCategory, string>),
    opts?: { markEdited?: boolean },
  ) => {
    setSelection((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      if (JSON.stringify(resolved) === JSON.stringify(prev)) return prev;
      setPastHistory((h) => [...h.slice(-19), prev]);
      setFutureHistory([]);
      return resolved;
    });
    if (opts?.markEdited !== false) {
      setIsEditedCopy(true);
    }
  };

  const handleUndo = () => {
    setPastHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFutureHistory((f) => [selection, ...f.slice(0, 19)]);
      setSelection(previous);
      return h.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setFutureHistory((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPastHistory((h) => [...h.slice(-19), selection]);
      setSelection(next);
      return f.slice(1);
    });
  };

  // GPU & CPU Explorer + Fuzzy Search state
  const [explorerTab, setExplorerTab] = useState<'gpu' | 'cpu' | 'all'>(()=>searchParams.get('category')==='all'?'all':searchParams.get('category')==='cpu'?'cpu':'gpu');
  const [explorerBrand, setExplorerBrand] = useState<'all' | 'NVIDIA' | 'AMD' | 'Intel'>('all');
  const [explorerQuery, setExplorerQuery] = useState(()=>searchParams.get('q') ?? '');
  useEffect(()=>{
    if(!searchParams.has('category') && !searchParams.has('q'))return;
    const cat=searchParams.get('category');setExplorerTab(cat==='cpu'?'cpu':cat==='gpu'?'gpu':'all');setExplorerBrand('all');setExplorerQuery(searchParams.get('q')??'');
    const t=window.setTimeout(()=>document.getElementById('hw-explorer-section')?.scrollIntoView({block:'start'}),100);
    return ()=>window.clearTimeout(t);
  },[searchParams]);

  const [activeVideoTopicId, setActiveVideoTopicId] = useState<string>(CURATED_HARDWARE_VIDEO_TOPICS[0].id);
  const [openReviewId, setOpenReviewId] = useState<string | null>(null);
  const [activeReviewPanelQuery, setActiveReviewPanelQuery] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>('gaming-1440p');
  const [workload, setWorkload] = useState<PCWorkloadId>('gaming');
  const [budgetEgp, setBudgetEgp] = useState<number>(90000);
  const [preferUpgradePath, setPreferUpgradePath] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  // Picker drawer state
  const [pickerSlot, setPickerSlot] = useState<PCComponentCategory | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [compatibleOnly, setCompatibleOnly] = useState(false);

  // Saved & multi-build compare state
  const [savedBuilds, setSavedBuilds] = useState<SavedBuildRecord[]>(() => loadSavedBuilds());
  const [buildNameInput, setBuildNameInput] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>(['gaming-4k']);
  const [compareAddId, setCompareAddId] = useState<string>('budget-gaming');
  const [showCompare, setShowCompare] = useState(false);
  const [copiedState, setCopiedState] = useState<'link' | 'md' | null>(null);

  // 3D Configurator state (prominent centerpiece, lazy-loaded!)
  const [canUse3D] = useState(() => isWebGLAvailable() && !isWeakDevice());
  const [viewerEnabled, setViewerEnabled] = useState(false);
  const warmViewer = () => { if (canUse3D && !classicMode) void loadHardwareShowroom().catch(() => {}); };
  const [exploded, setExploded] = useState(false);
  const [glassRemoved, setGlassRemoved] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [selectedPart, setSelectedPart] = useState<RigComponentId>('gpu');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [rgbColor, setRgbColor] = useState(RGB_PRESETS[2].color);
  const [rgbMode, setRgbMode] = useState<'static' | 'breathing' | 'off'>('static');
  const [rgbBrightness, setRgbBrightness] = useState(0.85);

  // Hydrate from URL ?build=... once on load
  useEffect(() => {
    const encoded = searchParams.get('build');
    if (!encoded) return;
    const decoded = decodeBuildFromQuery(encoded);
    if (Object.keys(decoded).length > 0) {
      setSelection((prev) => ({ ...prev, ...decoded }));
      setBanner(isAr ? 'تم تحميل التجميعة من رابط المشاركة.' : 'Loaded shared PC build from URL.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track active build selection in shared store
  useEffect(() => {
    setActivePcSelection({ ...selection });
  }, [selection, setActivePcSelection]);

  // Respond to HardwareDetailPage "Use in PC Builder" action
  useEffect(() => {
    if (!pendingComponentChange) return;
    const { category, componentId } = pendingComponentChange;
    const target = byId.get(componentId);
    if (target) {
      applySelectionWithHistory((prev) => ({ ...prev, [category]: componentId }));
      const matchedSlot = SLOTS.find((s) => s.key === category);
      if (matchedSlot?.rigPart) setSelectedPart(matchedSlot.rigPart);
      setBanner(
        isAr ? `تم تحديث ${category.toUpperCase()} إلى ${target.name}.` : `Updated ${category.toUpperCase()} to ${target.name}.`,
      );
    }
    clearPendingComponentChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingComponentChange, byId, clearPendingComponentChange, isAr]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(savedBuilds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedBuilds]);

  const toSelectedObjects = (sel: Record<PCComponentCategory, string>) => ({
    cpu: byId.get(sel.cpu),
    motherboard: byId.get(sel.motherboard),
    gpu: byId.get(sel.gpu),
    ram: byId.get(sel.ram),
    storage: byId.get(sel.storage),
    hdd: sel.hdd ? byId.get(sel.hdd) : undefined,
    psu: byId.get(sel.psu),
    case: byId.get(sel.case),
    cooling: byId.get(sel.cooling),
    fans: sel.fans ? byId.get(sel.fans) : undefined,
    accessory: byId.get(sel.accessory),
  });

  const compatibility = useMemo(
    () => validatePCCompatibility(toSelectedObjects(selection), { ownedCategories: ownedPcSlots }),
    [byId, selection, ownedPcSlots],
  );

  const explorerResults = useMemo(() => {
    return searchHardwareCatalog(explorerQuery, {
      category: explorerTab === 'all' ? 'all' : explorerTab,
      components,
      laptops: [],
      limit: 24,
    })
      .filter((r) => r.kind === 'component' && r.component)
      .map((r) => r.component!)
      .filter((c) => {
        if (explorerBrand === 'all') return true;
        const b = c.brand.toLowerCase();
        return b === explorerBrand.toLowerCase() || b.includes(explorerBrand.toLowerCase());
      });
  }, [explorerQuery, explorerTab, explorerBrand, components]);

  const activeVideoTopic =
    CURATED_HARDWARE_VIDEO_TOPICS.find((t) => t.id === activeVideoTopicId) ?? CURATED_HARDWARE_VIDEO_TOPICS[0];

  const activePreset = useMemo(
    () => PC_BUILD_CATEGORIES.find((p) => p.id === activePresetId) ?? PC_BUILD_CATEGORIES[3],
    [activePresetId],
  );

  // Derive live 3D visual parameters directly from selected components
  const selectedGpu = byId.get(selection.gpu);
  const showGpu = Boolean(selectedGpu?.image && (isEditedCopy || selection.gpu !== activePreset.selection.gpu));
  const previewImage = showGpu ? selectedGpu!.image : activePreset.image;
  const previewAlt = showGpu ? selectedGpu!.name : isAr ? activePreset.titleAr : activePreset.titleEn;
  const selectedCooler = byId.get(selection.cooling);
  const selectedHdd = byId.get(selection.hdd);
  const selectedFans = byId.get(selection.fans);
  const selectedCase = byId.get(selection.case);
  const selectedRam = byId.get(selection.ram);

  const gpuVariant: 'fe' | 'trio' =
    selectedGpu?.modelAssetPath?.includes('gpu-rtx-fe') ? 'fe' : 'trio';
  const coolerVariant: 'air' | 'aio' =
    selectedCooler?.specs.coolerType === 'air' ? 'air' : 'aio';
  const hasHdd = Boolean(selectedHdd && !selectedHdd.specs.isNoneOption);
  const fanCount = selectedFans && !selectedFans.specs.isNoneOption ? selectedFans.specs.fanCount ?? 3 : 2;
  const isCompactCase = selectedCase?.id === 'case-compact-matx';
  const swapKey = `${selection.cpu}|${selection.gpu}|${selection.cooling}|${selection.case}|${selection.hdd}|${selection.fans}`;

  const fidelitySummary = useMemo(() => {
    const core = [
      byId.get(selection.case),
      byId.get(selection.motherboard),
      byId.get(selection.cpu),
      byId.get(selection.gpu),
      byId.get(selection.ram),
      byId.get(selection.storage),
      byId.get(selection.psu),
      byId.get(selection.cooling),
    ].filter((x): x is PCComponentSpec => Boolean(x));
    const exactCount = core.filter((x) => x.modelFidelity === 'exact_licensed').length;
    return { exactCount, approxCount: core.length - exactCount };
  }, [byId, selection]);

  const handleApplyRecommendation = () => {
    const rec = recommendBuildByBudgetAndWorkload(
      budgetEgp,
      workload,
      components,
      PC_BUILD_CATEGORIES,
      preferUpgradePath,
    );
    setActivePresetId(rec.preset.id);
    setSelection({
      ...DEFAULT_SELECTION,
      ...rec.preset.selection,
      hdd: rec.preset.selection.hdd ?? 'hdd-none',
      fans: rec.preset.selection.fans ?? 'fans-3pack-120-pwm',
    });
    const budgetSuffix = rec.pricingAvailable
      ? `(${rec.totalEgp.toLocaleString('en-US')} EGP${rec.withinBudget ? ' — within budget' : ' — closest match'})`
      : isAr
        ? '(أسعار أمازون مصر المباشرة غير متاحة — تم الترتيب حسب الفئة والاستخدام)'
        : '(live Amazon.eg prices unavailable — ranked by workload tier)';
    setBanner(
      isAr
        ? `تم اقتراح "${rec.preset.titleAr}" ${budgetSuffix}`
        : `Loaded "${rec.preset.titleEn}" ${budgetSuffix}`,
    );
  };

  const handleLoadPreset = (
    presetId: string,
    opts?: { mode?: 'preview' | 'edit'; scrollTo?: 'viewer' | 'editor' | 'none' },
  ) => {
    const preset = PC_BUILD_CATEGORIES.find((p) => p.id === presetId);
    if (!preset) return;
    const version = ++buildSwitchVersionRef.current;
    const nextSel: Record<PCComponentCategory, string> = {
      ...DEFAULT_SELECTION,
      ...preset.selection,
      hdd: preset.selection.hdd ?? 'hdd-none',
      fans: preset.selection.fans ?? 'fans-3pack-120-pwm',
    };
    setActivePresetId(presetId);
    setIsolatedPart(null);
    applySelectionWithHistory(nextSel, { markEdited: opts?.mode === 'edit' });
    setIsEditedCopy(opts?.mode === 'edit');
    setIsSwitching3D(true);
    const rgb = RGB_PRESETS.find((r) => r.id === preset.defaultRgbPreset);
    if (rgb) {
      setRgbColor(rgb.color);
      setRgbMode(rgb.mode);
      setRgbBrightness(rgb.brightness);
    }
    setBanner(
      opts?.mode === 'edit'
        ? isAr
          ? `تم فتح نسخة قابلة للتعديل من "${preset.titleAr}" (التجميعة الأصلية محفوظة).`
          : `Editing copy of "${preset.titleEn}" (original preset preserved).`
        : isAr
          ? `تم تحميل "${preset.titleAr}" في العارض ثلاثي الأبعاد.`
          : `Loaded "${preset.titleEn}" in 3D viewer.`,
    );
    window.setTimeout(() => {
      if (buildSwitchVersionRef.current === version) {
        setIsSwitching3D(false);
      }
    }, 380);
    if (opts?.scrollTo === 'viewer') {
      setViewerEnabled(true);
      viewerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (opts?.scrollTo === 'editor') {
      editorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleCompareBuild = (targetId: string, openPanel = true) => {
    setCompareIds((prev) => {
      if (prev.includes(targetId)) {
        return openPanel ? prev : prev.filter((id) => id !== targetId);
      }
      return [...prev.slice(-2), targetId];
    });
    if (openPanel) {
      setShowCompare(true);
      window.setTimeout(() => {
        compareSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const removeCompareBuild = (targetId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== targetId));
  };

  const handleSaveBuild = async () => {
    const cleanName =
      buildNameInput.trim() ||
      (isAr
        ? `تجميعة ${WORKLOADS.find((w) => w.id === workload)?.labelAr ?? ''}`
        : `${WORKLOADS.find((w) => w.id === workload)?.labelEn ?? 'Custom'} Build`);
    const record: SavedBuildRecord = {
      id: `local-${Date.now()}`,
      name: cleanName,
      workload,
      createdAt: new Date().toISOString(),
      selection: { ...selection },
    };
    setSavedBuilds((prev) => [record, ...prev].slice(0, 12));
    setBuildNameInput('');

    if (hasLiveBackend()) {
      try {
        const res = await apiFetch<{ ok: boolean; shareCode: string }>('/api/v1/pc-configurations', {
          method: 'POST',
          body: JSON.stringify({
            components: {
              cpuId: selection.cpu,
              motherboardId: selection.motherboard,
              gpuId: selection.gpu,
              ramId: selection.ram,
              storageId: selection.storage,
              hddId: selection.hdd,
              psuId: selection.psu,
              caseId: selection.case,
              coolingId: selection.cooling,
              fansId: selection.fans,
            },
            notes: cleanName,
            requestBuildQuote: false,
          }),
        });
        setBanner(
          isAr
            ? `تم حفظ "${cleanName}" محلياً وعلى الخادم (كود: ${res.shareCode}).`
            : `Saved "${cleanName}" locally and to server (code: ${res.shareCode}).`,
        );
        return;
      } catch {
        // fallback cleanly
      }
    }
    setBanner(
      isAr ? `تم حفظ "${cleanName}" في متصفحك.` : `Saved "${cleanName}" in your browser.`,
    );
  };

  const handleShareLink = async () => {
    const encoded = encodeBuildToQuery(selection);
    setSearchParams({ build: encoded }, { replace: true });
    const url = `${window.location.origin}${window.location.pathname}?build=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedState('link');
      window.setTimeout(() => setCopiedState(null), 1800);
      setBanner(isAr ? 'تم نسخ رابط المشاركة الفريد!' : 'Unique share link copied to clipboard.');
    } catch {
      setBanner(url);
    }
  };

  const handleCopyMarkdown = async () => {
    const lines = [
      `# EMAD CODER PC Build (${WORKLOADS.find((w) => w.id === workload)?.labelEn ?? workload})`,
      '',
      '| Category | Component | Amazon.eg Price (EGP) | Link |',
      '| --- | --- | --- | --- |',
      ...SLOTS.map((slot) => {
        const comp = byId.get(selection[slot.key]);
        const p = formatPriceLabel(comp, false);
        const link = comp?.amazonEgUrl ? `[Amazon.eg](${comp.amazonEgUrl})` : '—';
        return `| ${slot.labelEn} | ${comp?.name ?? 'None'} | ${p.text} | ${link} |`;
      }),
      '',
      `**Estimated Load / Recommended PSU:** ~${compatibility.estimatedTdpWatts}W / ${compatibility.recommendedPsuWatts}W`,
      `**Compatibility Status:** ${compatibility.verificationStatus}`,
      `**Total Price:** ${compatibility.pricingAvailable ? `${compatibility.estimatedTotalEgp.toLocaleString('en-US')} EGP (${compatibility.priceType})` : 'Live Amazon.eg pricing unavailable'}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedState('md');
      window.setTimeout(() => setCopiedState(null), 1800);
      setBanner(isAr ? 'تم نسخ القائمة بصيغة Markdown.' : 'Build list copied as Markdown.');
    } catch {
      setBanner(isAr ? 'تعذر النسخ التلقائي.' : 'Could not copy automatically.');
    }
  };

  const handleDownload = (format: 'json' | 'txt') => {
    const content =
      format === 'json'
        ? JSON.stringify(
            {
              generatedBy: 'EMAD CODER — 3D PC Configurator',
              exportedAt: new Date().toISOString(),
              workload,
              components: SLOTS.map((s) => {
                const c = byId.get(selection[s.key]);
                return {
                  slot: s.labelEn,
                  id: selection[s.key],
                  name: c?.name ?? null,
                  livePriceEgp: c?.livePriceEgp ?? null,
                  priceStatus: c?.priceStatus ?? 'unavailable',
                  amazonEgUrl: c?.amazonEgUrl ?? null,
                  manufacturerUrl: c?.manufacturerUrl ?? null,
                  modelFidelity: c?.modelFidelity ?? null,
                };
              }),
              compatibility,
            },
            null,
            2,
          )
        : [
            `EMAD CODER PC BUILD — ${workload.toUpperCase()}`,
            `Power Load: ~${compatibility.estimatedTdpWatts}W | Recommended PSU: ${compatibility.recommendedPsuWatts}W`,
            `Compatibility: ${compatibility.verificationStatus}`,
            `Total Price: ${compatibility.pricingAvailable ? `${compatibility.estimatedTotalEgp.toLocaleString('en-US')} EGP (${compatibility.priceType})` : 'Live Amazon.eg pricing unavailable'}`,
            '',
            ...SLOTS.map((s) => {
              const c = byId.get(selection[s.key]);
              return `${s.labelEn}: ${c?.name ?? 'None'} — ${formatPriceLabel(c, false).text}${c?.amazonEgUrl ? ` (${c.amazonEgUrl})` : ''}`;
            }),
          ].join('\n');

    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emadcoder-pc-build.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pickerCandidates = useMemo(() => {
    if (!pickerSlot) return [];
    const q = pickerQuery.trim().toLowerCase();
    return components
      .filter((c) => c.category === pickerSlot)
      .filter((c) => !q || `${c.name} ${c.brand} ${c.descriptionEn} ${c.descriptionAr}`.toLowerCase().includes(q))
      .map((c) => {
        const trial = validatePCCompatibility(toSelectedObjects({ ...selection, [pickerSlot]: c.id }));
        return { comp: c, trialCompatible: trial.compatible, trialIssues: trial.issues.filter((i) => i.severity === 'error') };
      })
      .filter((item) => (!compatibleOnly ? true : item.trialCompatible));
  }, [pickerSlot, pickerQuery, components, compatibleOnly, selection, byId]);

  const compareTargets = useMemo(() => {
    return compareIds
      .map((id) => {
        const saved = savedBuilds.find((b) => b.id === id);
        if (saved) {
          return {
            id,
            label: saved.name,
            selection: saved.selection,
            compat: validatePCCompatibility(toSelectedObjects(saved.selection)),
          };
        }
        const preset = PC_BUILD_CATEGORIES.find((p) => p.id === id);
        if (!preset) return null;
        const sel: Record<PCComponentCategory, string> = {
          ...DEFAULT_SELECTION,
          ...preset.selection,
          hdd: preset.selection.hdd ?? 'hdd-none',
          fans: preset.selection.fans ?? 'fans-included',
        };
        return {
          id,
          label: isAr ? preset.titleAr : preset.titleEn,
          selection: sel,
          compat: validatePCCompatibility(toSelectedObjects(sel)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [compareIds, savedBuilds, byId, isAr]);

  const statusTone =
    compatibility.verificationStatus === 'incompatible'
      ? { labelEn: 'Incompatible', labelAr: 'غير متوافق', cls: 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger)]', Icon: AlertTriangle }
      : compatibility.verificationStatus === 'incomplete'
        ? { labelEn: 'Incomplete Specs', labelAr: 'مواصفات غير مكتملة', cls: 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]', Icon: HelpCircle }
        : compatibility.verificationStatus === 'warnings'
          ? { labelEn: 'Compatible with Notes', labelAr: 'متوافق مع تنبيهات', cls: 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]', Icon: AlertTriangle }
          : { labelEn: 'Compatibility Verified', labelAr: 'توافق مؤكد', cls: 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]', Icon: CheckCircle2 };

  const StatusIcon = statusTone.Icon;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[var(--hairline)] pb-6">
        <div className="max-w-2xl space-y-2.5">
          <SplitHeading as="h1" trigger="mount" className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-5xl">
            {isAr ? 'مُجمّع الكمبيوتر 3D التفاعلي' : 'Realistic 3D PC Configurator'}
          </SplitHeading>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {isAr
              ? 'عاين تخطيطًا ثلاثي الأبعاد تقريبيًا لتجميعتك، كابلات، مراوح RGB، وفحص توافق ومصادر تسعير Amazon Egypt الموثقة.'
              : 'Inspect a representative 3D layout of your selected PC build with spinning RGB fans, braided cables, live swap animations, verified compatibility checks, and direct Amazon.eg links.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={isAr ? 'السوق والعملة' : 'Market and currency'}
            className="inline-flex min-h-10 overflow-hidden rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)]"
          >
            <button
              type="button"
              aria-pressed={market === 'eg'}
              onClick={() => setMarket('eg', 'EGP')}
              className={`px-3 font-mono-tech text-xs font-semibold transition ${
                market === 'eg' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isAr ? 'مصر · EGP' : 'Egypt · EGP'}
            </button>
            <button
              type="button"
              aria-pressed={market === 'eu'}
              onClick={() => setMarket('eu', 'EUR')}
              className={`px-3 font-mono-tech text-xs font-semibold transition ${
                market === 'eu' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isAr ? 'أوروبا · EUR' : 'Europe · EUR'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
          >
            <GitCompare className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{isAr ? 'مقارنة التجميعات' : 'Compare Builds'}</span>
          </button>
        </div>
      </header>

      {banner && (
        <div
          role="status"
          dir="auto"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss'}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Centerpiece Interactive 3D PC Configurator (Lazy-Loaded + Weak-Device Fallback) */}
      <section ref={viewerSectionRef} aria-label="Interactive 3D PC Preview" className="scroll-mt-20">
        {viewerEnabled && !classicMode && canUse3D && (
          <div className="mb-2 flex justify-end">
            <button type="button" onClick={() => setViewerEnabled(false)} className="rounded-md border border-[var(--hairline-strong)] px-3 py-1.5 text-xs text-[var(--text-primary)]">
              {isAr ? 'إيقاف المعاينة 3D مؤقتًا' : 'Pause 3D preview'}
            </button>
          </div>
        )}
        {!classicMode && canUse3D && viewerEnabled ? (
          <Suspense
            fallback={
              <div className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
                <img
                  src={`${baseUrl}${previewImage}`}
                  alt={previewAlt}
                  className="h-60 md:h-80 w-full object-contain"
                />
              </div>
            }
          >
            <LazyHardware3DShowroom
              isAr={isAr}
              activeBuildName={isAr ? activePreset.titleAr : activePreset.titleEn}
              isEditedCopy={isEditedCopy}
              isLoadingBuild={isSwitching3D}
              selectedPartModelName={
                selectedPart === 'case'
                  ? selectedCase?.name
                  : selectedPart === 'motherboard'
                    ? byId.get(selection.motherboard)?.name
                    : selectedPart === 'cpu'
                      ? byId.get(selection.cpu)?.name
                      : selectedPart === 'gpu'
                        ? selectedGpu?.name
                        : selectedPart === 'ram'
                          ? selectedRam?.name
                          : selectedPart === 'storage'
                            ? byId.get(selection.storage)?.name
                            : selectedPart === 'psu'
                              ? byId.get(selection.psu)?.name
                              : selectedCooler?.name
              }
              selectedPartFidelity={
                (selectedPart === 'case'
                  ? selectedCase?.modelFidelity
                  : selectedPart === 'motherboard'
                    ? byId.get(selection.motherboard)?.modelFidelity
                    : selectedPart === 'cpu'
                      ? byId.get(selection.cpu)?.modelFidelity
                      : selectedPart === 'gpu'
                        ? selectedGpu?.modelFidelity
                        : selectedPart === 'ram'
                          ? selectedRam?.modelFidelity
                          : selectedPart === 'storage'
                            ? byId.get(selection.storage)?.modelFidelity
                            : selectedPart === 'psu'
                              ? byId.get(selection.psu)?.modelFidelity
                              : selectedCooler?.modelFidelity) ?? 'dimension_approximation'
              }
              isolatedPart={isolatedPart}
              onToggleIsolatePart={() =>
                setIsolatedPart((cur) => (cur ? null : selectedPart))
              }
              resetKey={viewerResetKey}
              onRetry3D={() => setViewerResetKey((k) => k + 1)}
              exploded={exploded}
              onToggleExploded={() => setExploded((v) => !v)}
              glassRemoved={glassRemoved}
              onToggleGlass={() => setGlassRemoved((v) => !v)}
              showHotspots={showHotspots}
              onToggleHotspots={() => setShowHotspots((v) => !v)}
              selectedPart={selectedPart}
              onSelectPart={setSelectedPart}
              cameraPreset={cameraPreset}
              onChangeCameraPreset={setCameraPreset}
              rgbColor={rgbColor}
              onChangeRgbColor={setRgbColor}
              rgbMode={rgbMode}
              onChangeRgbMode={setRgbMode}
              rgbBrightness={rgbBrightness}
              onChangeRgbBrightness={setRgbBrightness}
              gpuVariant={gpuVariant}
              gpuModelPath={selectedGpu?.modelAssetPath?.startsWith('models/hardware/gpus/') ? selectedGpu.modelAssetPath : undefined}
              gpuLengthMm={selectedGpu?.specs.lengthMm ?? 300}
              coolerVariant={coolerVariant}
              radiatorMm={selectedCooler?.specs.radiatorMm ?? 240}
              ramModules={selectedRam?.specs.ramModules ?? 2}
              hasHdd={hasHdd}
              fanCount={fanCount}
              isCompactCase={isCompactCase}
              swapKey={swapKey}
              chassisTone={activePreset.chassisTone}
              fidelitySummary={fidelitySummary}
              fallback={
                <img
                  src={`${baseUrl}${previewImage}`}
                  alt={previewAlt}
                  className="h-full w-full object-contain"
                />
              }
            />
          </Suspense>
        ) : (
          <div className="grid overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] md:grid-cols-2 lg:grid-cols-[1.15fr_1fr]">
            <div className="flex items-center justify-center bg-black">
              <img src={baseUrl + previewImage} alt={previewAlt} fetchPriority="high" decoding="async" className="h-[clamp(190px,56vw,290px)] w-full object-contain md:h-[320px] lg:h-[344px]" />
            </div>
            <div className="flex min-w-0 flex-col justify-center gap-4 p-4 sm:p-6 lg:px-8">
              <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">{isEditedCopy || showGpu ? (isAr ? 'تجميعتك الحالية' : 'Your build') : previewAlt}</h2>
              <dl className="divide-y divide-[var(--hairline)]">
                {(['gpu','cpu','ram','storage'] as const).map(key => (
                  <div key={key} className="grid grid-cols-[5rem_minmax(0,1fr)] items-baseline gap-2 py-2 text-sm leading-5">
                    <dt className="text-[var(--text-secondary)]">{({gpu:isAr?'الرسوميات':'GPU',cpu:isAr?'المعالج':'CPU',ram:isAr?'الذاكرة':'Memory',storage:isAr?'التخزين':'Storage'})[key]}</dt>
                    <dd dir="ltr" className="break-words font-medium text-[var(--text-primary)]">{byId.get(selection[key])?.name ?? '—'}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap items-center gap-3">
                {!classicMode && canUse3D && <button type="button" onPointerEnter={warmViewer} onFocus={warmViewer} onClick={() => setViewerEnabled(true)} className="min-h-11 w-full rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] sm:w-auto">{isAr ? 'فتح المعاينة 3D' : 'Open 3D preview'}</button>}
                <span className="text-xs text-[var(--text-secondary)]">{showGpu ? (isAr ? 'معاينة كارت الشاشة' : 'Selected GPU preview') : (isAr ? 'صورة مرجعية للتجميعة' : 'Reference build image')}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Workload, Upgrade Path & EGP Budget Configurator */}
      <section className="rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {isAr ? 'الاستخدام الأساسي' : 'Target Workload'}
            </p>
            <div className="flex flex-wrap gap-2">
              {WORKLOADS.map((w) => {
                const active = workload === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setWorkload(w.id)}
                    className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isAr ? w.labelAr : w.labelEn}
                  </button>
                );
              })}
            </div>
            <label htmlFor="hw-prefer-upgrade" className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                id="hw-prefer-upgrade"
                name="preferUpgradePath"
                type="checkbox"
                checked={preferUpgradePath}
                onChange={(e) => setPreferUpgradePath(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>
                {isAr
                  ? 'تفضيل منصة حديثة قابلة للترقية المستقبلية (AM5 / DDR5)'
                  : 'Prefer future-ready upgrade path (AM5 / DDR5)'}
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="space-y-1.5">
              <span className="block font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? 'الميزانية (ج.م)' : 'Budget (EGP)'}
              </span>
              <input
                id="hw-budget-input"
                name="budgetEgp"
                type="number"
                min={20000}
                max={400000}
                step={5000}
                value={budgetEgp}
                onChange={(e) => setBudgetEgp(Math.max(20000, Number(e.target.value) || 0))}
                className="num h-10 w-40 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 font-mono-tech text-sm font-semibold text-[var(--text-primary)]"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_STEPS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBudgetEgp(b)}
                  className={`num min-h-10 rounded-lg border px-2.5 font-mono-tech text-[11px] transition ${
                    budgetEgp === b
                      ? 'border-[var(--accent)] text-[var(--accent-text)]'
                      : 'border-[var(--hairline)] text-[var(--text-muted)] hover:border-[var(--hairline-strong)]'
                  }`}
                >
                  {`${Math.round(b / 1000)}k`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleApplyRecommendation}
              className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'اقتراح تجميعة' : 'Recommend Build'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Side-by-Side Multi-Build Comparison Drawer */}
      <div ref={compareSectionRef} className="scroll-mt-20">
        {showCompare && (
          <section className="overflow-hidden rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                <GitCompare className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{isAr ? 'مقارنة التجميعات جنباً إلى جنب' : 'Side-by-Side Build Comparison'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="hw-compare-select"
                  name="compareTarget"
                  value={compareAddId}
                  onChange={(e) => setCompareAddId(e.target.value)}
                  aria-label={isAr ? 'اختر التجميعة للإضافة' : 'Select build to add'}
                  className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 text-xs text-[var(--text-primary)]"
                >
                  <optgroup label={isAr ? 'التجميعات المرجعية' : 'Recommended Presets'}>
                    {PC_BUILD_CATEGORIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isAr ? p.titleAr : p.titleEn}
                      </option>
                    ))}
                  </optgroup>
                  {savedBuilds.length > 0 && (
                    <optgroup label={isAr ? 'تجميعاتك المحفوظة' : 'Saved Builds'}>
                      {savedBuilds.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => toggleCompareBuild(compareAddId, true)}
                  className="h-9 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  {isAr ? 'إضافة للمقارنة' : 'Add to Compare'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompare(false)}
                  aria-label={isAr ? 'إغلاق المقارنة' : 'Close comparison'}
                  className="rounded-lg border border-[var(--hairline)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              {compareTargets.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                  {isAr
                    ? 'لم تتم إضافة تجميعات للمقارنة بعد — اختر تجميعة من الأعلى أو اضغط "مقارنة" على أي بطاقة.'
                    : 'No builds added to compare yet — pick a build above or click Compare on any preset card.'}
                </div>
              ) : (
                <table className="w-full min-w-[680px] text-start text-xs">
                  <thead className="border-b border-[var(--hairline)] font-mono-tech text-[11px] uppercase text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-3 text-start">{isAr ? 'القطعة' : 'Slot'}</th>
                      <th className="px-4 py-3 text-start text-[var(--accent-text)]">
                        {isAr ? 'الحالية' : 'Current Build'}
                        {isEditedCopy && (
                          <span className="ms-1.5 rounded bg-[var(--status-warning-bg)] px-1.5 py-0.5 text-[9px] text-[var(--status-warning)]">
                            {isAr ? 'معدّلة' : 'Edited'}
                          </span>
                        )}
                      </th>
                      {compareTargets.map((target) => (
                        <th key={target.id} className="px-4 py-3 text-start">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate">{target.label}</span>
                            <button
                              type="button"
                              onClick={() => removeCompareBuild(target.id)}
                              aria-label={`Remove ${target.label} from compare`}
                              className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)]">
                    {SLOTS.map((slot) => {
                      const a = byId.get(selection[slot.key]);
                      const hasDiff = compareTargets.some(
                        (t) => byId.get(t.selection[slot.key])?.id !== a?.id,
                      );
                      return (
                        <tr key={slot.key} className={hasDiff ? 'bg-[var(--accent-soft)]/30' : ''}>
                          <td className="px-4 py-2.5 font-medium text-[var(--text-muted)]">
                            {isAr ? slot.labelAr : slot.labelEn}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-primary)]">
                            <div>{a?.name ?? '—'}</div>
                            <div className="num font-mono-tech text-[10px] text-[var(--text-muted)]">
                              {formatPriceLabel(a, isAr).text}
                            </div>
                          </td>
                          {compareTargets.map((target) => {
                            const b = byId.get(target.selection[slot.key]);
                            return (
                              <td key={target.id} className="px-4 py-2.5 text-[var(--text-secondary)]">
                                <div>{b?.name ?? '—'}</div>
                                <div className="num font-mono-tech text-[10px] text-[var(--text-muted)]">
                                  {formatPriceLabel(b, isAr).text}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                    <tr className="bg-[var(--bg-elevated)] font-semibold">
                      <td className="px-4 py-2.5">{isAr ? 'الطاقة والتوافق والسعر' : 'Power, Status & Total'}</td>
                      <td className="num px-4 py-2.5 font-mono-tech text-[11px]">
                        <div>{`~${compatibility.estimatedTdpWatts}W / ${compatibility.recommendedPsuWatts}W PSU`}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {`${compatibility.verificationStatus} · ${compatibility.pricingAvailable ? `${compatibility.estimatedTotalEgp.toLocaleString('en-US')} EGP` : isAr ? 'السعر غير متوفر' : 'Price unavailable'}`}
                        </div>
                      </td>
                      {compareTargets.map((target) => (
                        <td key={target.id} className="num px-4 py-2.5 font-mono-tech text-[11px]">
                          <div>{`~${target.compat.estimatedTdpWatts}W / ${target.compat.recommendedPsuWatts}W PSU`}</div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {`${target.compat.verificationStatus} · ${target.compat.pricingAvailable ? `${target.compat.estimatedTotalEgp.toLocaleString('en-US')} EGP` : isAr ? 'السعر غير متوفر' : 'Price unavailable'}`}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Main Split: 11-Slot Builder + Live Compatibility & Pricing Summary */}
      <section ref={editorSectionRef} className="grid scroll-mt-20 items-start gap-8 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs font-semibold">
              <Cpu className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{isAr ? 'قائمة القطع (11 خانة)' : 'Component List (11 Slots)'}</span>
              {isEditedCopy && (
                <span className="rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-warning)]">
                  {isAr ? `تعديل نسخة: ${activePreset.titleAr}` : `Editing copy: ${activePreset.titleEn}`}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={pastHistory.length === 0}
                aria-label={isAr ? 'تراجع' : 'Undo'}
                title={isAr ? 'تراجع' : 'Undo'}
                className="inline-flex items-center gap-1 rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-1 font-mono-tech text-[10px] text-[var(--text-secondary)] transition hover:border-[var(--accent)] disabled:opacity-40"
              >
                <Undo2 className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'تراجع' : 'Undo'}</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={futureHistory.length === 0}
                aria-label={isAr ? 'إعادة' : 'Redo'}
                title={isAr ? 'إعادة' : 'Redo'}
                className="inline-flex items-center gap-1 rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-1 font-mono-tech text-[10px] text-[var(--text-secondary)] transition hover:border-[var(--accent)] disabled:opacity-40"
              >
                <Redo2 className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'إعادة' : 'Redo'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  applySelectionWithHistory(DEFAULT_SELECTION);
                  setActivePresetId('gaming-1440p');
                  setBanner(isAr ? 'تمت إعادة ضبط التجميعة.' : 'Build reset to default 1440p configuration.');
                }}
                className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-[var(--hairline)]">
            {SLOTS.map((slot) => {
              const comp = byId.get(selection[slot.key]);
              const imgPath = comp?.image || slot.defaultImg;
              const priceInfo = formatPriceLabel(comp, isAr);
              return (
                <div
                  key={slot.key}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-elevated)]/60 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {slot.key === 'hdd' ||
                    slot.key === 'fans' ||
                    slot.key === 'accessory' ||
                    slot.key === 'cooling' ? (
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--accent-text)]">
                        {slot.key === 'hdd' ? (
                          <HardDrive className="h-5 w-5" aria-hidden="true" />
                        ) : slot.key === 'accessory' ? (
                          <Monitor className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Fan className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>
                    ) : (
                      <img
                        src={`${baseUrl}${imgPath}`}
                        alt={comp?.name ?? slot.labelEn}
                        loading="lazy"
                        className="h-12 w-16 shrink-0 rounded-lg border border-[var(--hairline)] object-cover"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {isAr ? slot.labelAr : slot.labelEn}
                        </p>
                        {comp && !comp.specs.isNoneOption && (
                          <span className="rounded border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--text-muted)]">
                            {comp.modelFidelity === 'exact_licensed'
                              ? isAr ? 'مجسم مرخّص' : 'Licensed 3D'
                              : isAr ? 'تقريب أبعاد' : '3D Approx.'}
                          </span>
                        )}
                      </div>
                      <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                        {comp?.name ?? (isAr ? 'اختر قطعة' : 'Select part')}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
                        {comp && (
                          <span className="font-mono-tech text-[var(--text-secondary)]">
                            {summarizeSpecs(comp) || comp.brand}
                          </span>
                        )}
                        {comp && !comp.specs.isNoneOption && (
                          <a
                            href={
                              market === 'eu'
                                ? `https://www.amazon.de/s?k=${encodeURIComponent(comp.name)}`
                                : comp.amazonEgUrl || `https://www.amazon.eg/s?k=${encodeURIComponent(comp.name)}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-mono-tech font-medium text-[var(--status-warning)] hover:underline"
                          >
                            <span>{market === 'eu' ? 'Amazon.de' : 'Amazon.eg'}</span>
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        )}
                        {comp?.manufacturerUrl && (
                          <a
                            href={comp.manufacturerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-mono-tech text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                          >
                            <span>{isAr ? 'الشركة' : 'Specs'}</span>
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        )}
                        {comp && !comp.specs.isNoneOption && (
                          <Link
                            to={`/hardware/${comp.id}`}
                            className="inline-flex items-center gap-0.5 font-mono-tech font-semibold text-[var(--accent-text)] hover:underline"
                          >
                            <span>{isAr ? 'التفاصيل' : 'Full Specs'}</span>
                          </Link>
                        )}
                        {comp?.lowestVerifiedPriceEgp && comp.lowestVerifiedRetailer && (
                          <span className="rounded bg-[var(--status-success-bg)] px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold text-[var(--status-success)]">
                            {`${isAr ? 'الأقل' : 'Lowest'}: ${comp.lowestVerifiedPriceEgp.toLocaleString('en-US')} EGP · ${comp.lowestVerifiedRetailer}`}
                          </span>
                        )}
                        {comp?.retailerOffers && comp.retailerOffers.length > 0 && (
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            {comp.retailerOffers.slice(0, 4).map((o) => (
                              <a
                                key={o.retailer}
                                href={o.productUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                              >
                                {`${o.retailerName}: ${o.priceEgp ? `${o.priceEgp.toLocaleString('en-US')} EGP` : 'N/A'}`}
                              </a>
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                    <div className="text-start sm:text-end">
                      <p
                        className={`num font-mono-tech text-xs font-semibold ${
                          ownedPcSlots.includes(slot.key)
                            ? 'text-[var(--status-success)]'
                            : priceInfo.tone === 'unavailable'
                              ? 'text-[var(--text-muted)]'
                              : priceInfo.tone === 'stale'
                                ? 'text-[var(--status-warning)]'
                                : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {ownedPcSlots.includes(slot.key)
                          ? isAr ? 'مملوكة (0 ج.م)' : 'Owned (excluded)'
                          : priceInfo.text}
                      </p>
                      {comp?.priceDeltaEgp !== null && comp?.priceDeltaEgp !== undefined && comp.priceDeltaEgp !== 0 && (
                        <p
                          className={`inline-flex items-center gap-0.5 font-mono-tech text-[9px] ${
                            comp.priceDeltaEgp < 0 ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
                          }`}
                        >
                          {comp.priceDeltaEgp < 0 ? <TrendingDown className="h-2.5 w-2.5" /> : <TrendingUp className="h-2.5 w-2.5" />}
                          {comp.priceDeltaEgp > 0 ? '+' : ''}
                          {comp.priceDeltaEgp.toLocaleString('en-US')} EGP
                        </p>
                      )}
                      {comp?.availability === 'in_stock' && (
                        <p className="font-mono-tech text-[9px] text-[var(--status-success)]">
                          {isAr ? 'متوفر' : 'In Stock'}
                          {comp.seller ? ` · ${comp.seller}` : ''}
                        </p>
                      )}
                      {comp?.availability === 'out_of_stock' && (
                        <p className="font-mono-tech text-[9px] text-[var(--status-danger)]">
                          {isAr ? 'غير متوفر حالياً' : 'Out of Stock'}
                        </p>
                      )}
                    </div>
                    {comp && !comp.specs.isNoneOption && (
                      <button
                        type="button"
                        aria-pressed={ownedPcSlots.includes(slot.key)}
                        title={isAr ? 'أملك هذه القطعة بالفعل (تُستبعد من السعر ويبقى فحص التوافق)' : 'Already own this part (excluded from price, still validated)'}
                        onClick={() => toggleOwnedPcSlot(slot.key)}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-lg border px-2 font-mono-tech text-[10px] font-semibold transition ${
                          ownedPcSlots.includes(slot.key)
                            ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                            : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:border-[var(--status-success-border)] hover:text-[var(--status-success)]'
                        }`}
                      >
                        <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isAr ? 'مملوكة' : 'Owned'}</span>
                      </button>
                    )}
                    {!classicMode && canUse3D && slot.rigPart && (
                      <button
                        type="button"
                        aria-label={`Inspect ${slot.labelEn} in 3D`}
                        onClick={() => {
                          setViewerEnabled(true);
                          setSelectedPart(slot.rigPart!);
                          setCameraPreset('closeup');
                          window.scrollTo({ top: 140, behavior: 'smooth' });
                        }}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-2 text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPickerSlot(slot.key);
                        setPickerQuery('');
                      }}
                      className="min-h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                    >
                      {isAr ? 'تغيير' : 'Change'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Compatibility, Amazon.eg Pricing & Actions */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-4">
          <div className="space-y-4 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {market === 'eu'
                    ? isAr ? 'إجمالي السوق الأوروبي' : 'Europe Market Total'
                    : isAr ? 'الإجمالي من أمازون مصر' : 'Amazon.eg Total'}
                </p>
                <p className="num mt-0.5 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {compatibility.pricingAvailable
                    ? market === 'eu' && fxData?.ok && fxData.rate
                      ? `~€${Math.round(compatibility.estimatedTotalEgp / fxData.rate).toLocaleString('en-US')} EUR`
                      : `${compatibility.estimatedTotalEgp.toLocaleString('en-US')} ${isAr ? 'ج.م' : 'EGP'}`
                    : isAr
                      ? 'السعر المباشر غير متاح'
                      : 'Unavailable'}
                </p>
                {compatibility.ownedCount > 0 && (
                  <p className="mt-1 inline-flex items-center gap-1 font-mono-tech text-[10px] text-[var(--status-success)]">
                    <PackageCheck className="h-3 w-3" aria-hidden="true" />
                    {isAr
                      ? `${compatibility.ownedCount} قطعة مملوكة مستبعدة من التكلفة`
                      : `${compatibility.ownedCount} owned part(s) excluded from total`}
                  </p>
                )}
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tech text-[10px] font-semibold ${statusTone.cls}`}
              >
                <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? statusTone.labelAr : statusTone.labelEn}
              </span>
            </div>

            {market === 'eu' && (
              <div className="space-y-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)]/60 p-3 text-[10px]">
                <p className="font-mono-tech font-semibold text-[var(--text-primary)]">
                  {isAr ? 'متاجر أوروبا المرجعية' : 'European Retailers'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {EUROPEAN_HARDWARE_RETAILERS.map((r) => (
                    <a
                      key={r.id}
                      href={r.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(byId.get(selection.gpu)?.name || 'RTX 4070 SUPER'))}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 rounded border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono-tech text-[9px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                    >
                      <span>{r.shortName}</span>
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
                {fxData?.ok && fxData.rate && (
                  <p className="text-[var(--text-muted)]">
                    {`Reference FX only: 1 EUR ≈ ${fxData.rate} EGP (${fxData.source}). Not a live retailer price.`}
                  </p>
                )}
              </div>
            )}

            <p className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)]/60 px-3 py-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              {compatibility.pricingAvailable
                ? isAr
                  ? `تم تسعير ${compatibility.pricedCount} قطعة (${compatibility.missingPriceCount} بدون سعر مباشر). ${compatibility.hasStalePrices ? 'توجد أسعار قديمة (>48 ساعة).' : ''}`
                  : `${compatibility.pricedCount} part(s) priced (${compatibility.missingPriceCount} unavailable). ${compatibility.hasStalePrices ? 'Contains stale prices (>48h).' : ''}`
                : market === 'eu'
                  ? isAr
                    ? 'لا يتم اختلاق أسعار أوروبية مباشرة. استخدم روابط المتاجر الأوروبية (Amazon.de، Mindfactory، Alternate، Caseking، LDLC) للتحقق من الأسعار الحالية باليورو.'
                    : 'No live EU prices are fabricated. Use the European retailer links (Amazon.de, Mindfactory, Alternate, Caseking, LDLC) above or per-part Amazon.de links to check current EUR prices.'
                  : isAr
                    ? 'لا يتم اختلاق أسعار مباشرة أو توافر مخزون. فعّل واجهة تسعير Amazon Egypt المصرح بها عبر Cloudflare Secrets أو اضغط روابط Amazon.eg لكل قطعة.'
                    : 'No live prices or stock status are fabricated. Configure an authorized Amazon.eg API feed in Cloudflare Secrets, or click Amazon.eg links per part.'}
            </p>

            <dl className="grid grid-cols-2 gap-3 border-y border-[var(--hairline)] py-3.5 font-mono-tech text-xs">
              <div>
                <dt className="text-[10px] text-[var(--text-muted)]">{isAr ? 'الطاقة المقدّرة' : 'Est. Load'}</dt>
                <dd className="num font-semibold text-[var(--text-primary)]">~{compatibility.estimatedTdpWatts}W</dd>
              </div>
              <div>
                <dt className="text-[10px] text-[var(--text-muted)]">{isAr ? 'الباور الموصى به' : 'Rec. PSU'}</dt>
                <dd className="num font-semibold text-[var(--accent-text)]">{compatibility.recommendedPsuWatts}W</dd>
              </div>
              <div className="col-span-2 border-t border-[var(--hairline)] pt-2">
                <dt className="text-[10px] text-[var(--text-muted)]">
                  {isAr ? 'أساس حساب الطاقة المقدّرة (مقابل قدرة المزود الموصى بها)' : 'Power Estimate Basis (Draw vs Recommended PSU)'}
                </dt>
                <dd className="mt-0.5 text-[10px] leading-relaxed text-[var(--text-secondary)]">
                  {`CPU ${compatibility.powerBreakdown.cpuWatts}W + GPU ${compatibility.powerBreakdown.gpuWatts}W + System ${compatibility.powerBreakdown.systemOverheadWatts}W${compatibility.powerBreakdown.hddWatts ? ` + HDD ${compatibility.powerBreakdown.hddWatts}W` : ''}${compatibility.powerBreakdown.fansWatts ? ` + Fans ${compatibility.powerBreakdown.fansWatts}W` : ''} = ~${compatibility.powerBreakdown.estimatedDrawWatts}W draw · Recommended PSU: ${compatibility.powerBreakdown.recommendedPsuWatts}W (headroom)`}
                </dd>
              </div>
              <div className="col-span-2 border-t border-[var(--hairline)] pt-2">
                <dt className="text-[10px] text-[var(--text-muted)]">
                  {isAr ? 'تقدير الاستهلاك الشهري (4 ساعات/يوم استخدام مختلط)' : 'Est. Monthly Energy (4h/day mixed load)'}
                </dt>
                <dd className="num font-semibold text-[var(--text-secondary)]">
                  {`~${Math.round((compatibility.estimatedTdpWatts * 0.65 * 4 * 30) / 1000)} kWh/mo`}
                </dd>
              </div>
            </dl>

            {/* Dimensions, Connectors & Clearance Verification */}
            {(() => {
              const gpu = byId.get(selection.gpu);
              const pcCase = byId.get(selection.case);
              const cooler = byId.get(selection.cooling);
              const psu = byId.get(selection.psu);
              const mb = byId.get(selection.motherboard);
              const unavail = isAr ? 'غير متوفر' : 'Unavailable';
              const gpuLen = gpu?.specs.lengthMm;
              const caseMaxGpu = pcCase?.specs.maxGpuLengthMm;
              const radMm = cooler?.specs.radiatorMm;
              const caseMaxRad = pcCase?.specs.maxRadiatorMm;
              const coolerH = cooler?.specs.coolerHeightMm;
              const caseMaxCooler = pcCase?.specs.maxCoolerHeightMm;
              const gpuFit = gpuLen && caseMaxGpu ? gpuLen <= caseMaxGpu : null;
              const coolerFit =
                radMm && caseMaxRad
                  ? radMm <= caseMaxRad
                  : coolerH && caseMaxCooler
                    ? coolerH <= caseMaxCooler
                    : null;
              const mbFit =
                mb?.specs.formFactor && pcCase?.specs.supportedFormFactors
                  ? pcCase.specs.supportedFormFactors.includes(mb.specs.formFactor)
                  : null;
              const rows = [
                {
                  label: isAr ? 'خلوص كرت الشاشة' : 'GPU Clearance',
                  value: `${gpuLen ? `${gpuLen} mm` : unavail} / ${caseMaxGpu ? `${caseMaxGpu} mm` : unavail}`,
                  fit: gpuFit,
                  margin: gpuLen && caseMaxGpu ? caseMaxGpu - gpuLen : null,
                },
                {
                  label: radMm
                    ? isAr ? 'مقاس الرادياتير' : 'Radiator Support'
                    : isAr ? 'ارتفاع المبرد' : 'Cooler Height',
                  value: radMm
                    ? `${radMm} mm / ${caseMaxRad ? `${caseMaxRad} mm` : unavail}`
                    : `${coolerH ? `${coolerH} mm` : unavail} / ${caseMaxCooler ? `${caseMaxCooler} mm` : unavail}`,
                  fit: coolerFit,
                  margin: radMm && caseMaxRad ? caseMaxRad - radMm : coolerH && caseMaxCooler ? caseMaxCooler - coolerH : null,
                },
                {
                  label: isAr ? 'توافق اللوحة والكيس' : 'Board / Case',
                  value: `${mb?.specs.formFactor ?? unavail} / ${pcCase?.specs.supportedFormFactors?.join(', ') ?? unavail}`,
                  fit: mbFit,
                  margin: null,
                },
                {
                  label: isAr ? 'موصلات الطاقة' : 'Power Connectors',
                  value: `${gpu?.specs.powerConnector ?? unavail} ← ${psu?.specs.connectors ?? unavail}`,
                  fit: null as boolean | null,
                  margin: null,
                },
              ];
              return (
                <div className="space-y-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)]/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      {isAr ? 'الأبعاد والموصلات والخلوص' : 'Dimensions, Connectors & Clearances'}
                    </p>
                    <span className="font-mono-tech text-[9px] text-[var(--text-muted)]">
                      {`${isAr ? 'موثق' : 'Verified'}: ${gpu?.verifiedDate || gpu?.lastUpdated || unavail}`}
                    </span>
                  </div>
                  <dl className="space-y-1.5 text-[11px]">
                    {rows.map((r) => (
                      <div key={r.label} className="flex flex-wrap items-baseline justify-between gap-x-2 border-b border-[var(--hairline)] pb-1 last:border-b-0 last:pb-0">
                        <dt className="text-[var(--text-muted)]">{r.label}</dt>
                        <dd
                          dir="ltr"
                          className={`font-mono-tech text-[10px] font-medium ${
                            r.fit === true
                              ? 'text-[var(--status-success)]'
                              : r.fit === false
                                ? 'text-[var(--status-danger)]'
                                : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {r.value}
                          {r.margin !== null && <span className="block text-xs" dir={isAr ? 'rtl' : 'ltr'}>{r.margin >= 0 ? (isAr ? 'المساحة المتبقية: ' : 'Remaining: ') : (isAr ? 'يتجاوز الحد بـ ' : 'Exceeds limit by ')}{Math.abs(r.margin)} {isAr ? 'مم' : 'mm'}</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="font-mono-tech text-[9px] text-[var(--text-muted)]">
                    {`${isAr ? 'المصادر' : 'Sources'}: ${[gpu?.specSourceName || gpu?.brand, pcCase?.specSourceName || pcCase?.brand, psu?.specSourceName || psu?.brand].filter(Boolean).join(', ')}`}
                  </p>
                </div>
              );
            })()}

            {(compatibility.issues.length > 0 || compatibility.unverifiedChecks.length > 0) && (
              <div className="space-y-2">
                {compatibility.issues.map((issue) => (
                  <div
                    key={issue.code + issue.messageEn}
                    className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                      issue.severity === 'error'
                        ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                        : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                    }`}
                  >
                    {isAr ? issue.messageAr : issue.messageEn}
                  </div>
                ))}
                {compatibility.unverifiedChecks.map((note) => (
                  <div
                    key={note.code}
                    className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]"
                  >
                    <span className="font-mono-tech font-semibold">
                      {isAr ? 'غير مؤكد: ' : 'Unverified: '}
                    </span>
                    {isAr ? note.messageAr : note.messageEn}
                  </div>
                ))}
              </div>
            )}

            {compatibility.recommendations.length > 0 && (
              <div className="space-y-1.5 border-t border-[var(--hairline)] pt-3">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {isAr ? 'توصيات تحسين' : 'Recommendations'}
                </p>
                {compatibility.recommendations.map((rec, i) => (
                  <p key={i} className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    • {isAr ? rec.ar : rec.en}
                  </p>
                ))}
              </div>
            )}

            <div className="flex gap-2 border-t border-[var(--hairline)] pt-3">
              <input
                id="hw-build-name"
                name="buildName"
                type="text"
                placeholder={isAr ? 'اسم التجميعة...' : 'Build name...'}
                value={buildNameInput}
                onChange={(e) => setBuildNameInput(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={handleSaveBuild}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'حفظ' : 'Save'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] font-semibold transition hover:border-[var(--accent)]"
              >
                {copiedState === 'link' ? <Check className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Share2 className="h-3.5 w-3.5" />}
                <span>{isAr ? 'رابط المشاركة' : 'Share Link'}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] font-semibold transition hover:border-[var(--accent)]"
              >
                {copiedState === 'md' ? <Check className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{isAr ? 'نسخ Markdown' : 'Copy MD'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('txt')}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] font-semibold transition hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>TXT</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('json')}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] font-semibold transition hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {savedBuilds.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4">
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {isAr ? `تجميعات محفوظة (${savedBuilds.length})` : `Saved Builds (${savedBuilds.length})`}
              </p>
              <div className="divide-y divide-[var(--hairline)]">
                {savedBuilds.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSelection(b.selection);
                        setWorkload(b.workload);
                        setBanner(isAr ? `تم تحميل "${b.name}"` : `Loaded "${b.name}"`);
                      }}
                      className="min-w-0 truncate text-start font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
                    >
                      {b.name}
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          toggleCompareBuild(b.id, true);
                        }}
                        className="rounded border border-[var(--hairline)] px-2 py-0.5 font-mono-tech text-[10px] hover:border-[var(--accent)]"
                      >
                        {isAr ? 'مقارنة' : 'Diff'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${b.name}`}
                        onClick={() => setSavedBuilds((prev) => prev.filter((x) => x.id !== b.id))}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>

      {/* GPU & CPU Explorer + Fuzzy Search Engine (V5) */}
      <section id="hw-explorer-section" className="space-y-6 border-t border-[var(--hairline)] pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {isAr ? 'مستكشف المعالجات وكروت الشاشة + البحث الذكي' : 'GPU & CPU Explorer'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {isAr ? (
                'مواصفات معمارية مؤكدة من الشركات المصنّعة مع بحث مرن (مثال: rtx4070، 7800x3d، كرت شاشة، معالج).'
              ) : (
                <>
                  Verified manufacturer architecture specs with fuzzy EN/AR search (try{' '}
                  <code className="font-mono-tech">rtx4070</code>,{' '}
                  <code className="font-mono-tech">7800x3d</code>, or{' '}
                  <span dir="rtl">كرت شاشة</span>).
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label="Explorer category" className="inline-flex rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-0.5">
              {([
                { id: 'gpu' as const, en: 'GPUs', ar: 'كروت الشاشة' },
                { id: 'cpu' as const, en: 'CPUs', ar: 'المعالجات' },
                { id: 'all' as const, en: 'All Parts', ar: 'كل القطع' },
              ]).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={explorerTab === t.id}
                  onClick={() => {
                    setExplorerTab(t.id);
                    if (t.id === 'cpu' && explorerBrand === 'NVIDIA') setExplorerBrand('all');
                  }}
                  className={`rounded-md px-3 py-1.5 font-mono-tech text-[11px] font-semibold transition ${
                    explorerTab === t.id ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isAr ? t.ar : t.en}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-0.5" role="group" aria-label={isAr ? 'تصفية حسب الشركة' : 'Filter by manufacturer'}>
              {(['all', 'NVIDIA', 'AMD', 'Intel'] as const).map((brand) => (
                <button
                  key={brand}
                  type="button"
                  aria-pressed={explorerBrand === brand}
                  onClick={() => setExplorerBrand(brand)}
                  className={`rounded-md px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold transition ${
                    explorerBrand === brand ? 'bg-[var(--bg-elevated)] text-[var(--accent-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {brand === 'all' ? (isAr ? 'الكل' : 'All') : brand}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                id="hw-explorer-search"
                name="explorerSearch"
                type="search"
                value={explorerQuery}
                onChange={(e) => setExplorerQuery(e.target.value)}
                placeholder={isAr ? 'ابحث: rtx4070, 7800x3d, كرت...' : 'Search: rtx4070, 7800x3d...'}
                aria-label={isAr?"بحث قطع الهاردوير":"Search hardware parts"} className="min-h-11 w-56 max-w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] ps-8 pe-3 text-xs text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>

        {activeReviewPanelQuery && (
          <div className="space-y-2">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActiveReviewPanelQuery(null)}
                className="font-mono-tech text-[10px] text-[var(--text-muted)] hover:text-[var(--accent-text)]"
              >
                {isAr ? 'إغلاق لوحة المراجعات' : 'Close review panel'}
              </button>
            </div>
            <HardwareReviewsPanel query={activeReviewPanelQuery} isAr={isAr} />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {explorerResults.map((part) => {
            const isOwnedSelected = selection[part.category] === part.id && ownedPcSlots.includes(part.category);
            const reviewOpen = openReviewId === part.id;
            const photo = gpuPhotos[part.id];
            return (
              <article
                key={part.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4"
              >
                <div className="space-y-2.5">
                  {part.image && <Link to={`/hardware/${part.id}`} aria-label={`${isAr?'معاينة':'Inspect'} ${part.name}`} className="group relative block aspect-[16/10] overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--studio-bg)]">
                    <img src={`${baseUrl}${part.image}`} alt={photo?.edition ?? `${part.name} — ${part.category === 'gpu' ? 'illustrative board render, not a product photo' : 'reference visual'}`} loading="lazy" decoding="async" className="h-full w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-[1.03]" onError={e=>{e.currentTarget.style.display='none';}}/>
                    <span aria-hidden="true" className="absolute bottom-2 start-2 rounded bg-[var(--bg-surface)] px-2 py-1 text-[10px] text-[var(--text-primary)]">{photo ? photo.edition : part.category === 'gpu' ? (isAr ? 'رندر توضيحي · ليس صورة مصنع' : 'Illustrative board render') : (isAr?'معاينة مرجعية':'Reference visual')}</span>
                  </Link>}
                  {photo && <a className="block text-xs underline text-[var(--text-secondary)]" href={photo.source} target="_blank" rel="noopener noreferrer">{photo.credit} · WebP</a>}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-tech text-[10px] uppercase text-[var(--accent-text)]">
                        {`${part.brand} · ${part.specs.architecture ?? part.category.toUpperCase()}${part.specs.releaseYear ? ` (${part.specs.releaseYear})` : ''}`}
                      </p>
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{part.name}</h3>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-y border-[var(--hairline)] py-2.5 font-mono-tech text-[10px]">
                    {part.category === 'gpu' && (
                      <>
                        <div><dt className="text-[var(--text-muted)]">VRAM</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${part.specs.vramGb ?? '—'}GB ${part.specs.memoryType ?? ''}`}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">Bus / BW</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{part.specs.memoryBusBit ? `${part.specs.memoryBusBit}-bit / ${part.specs.memoryBandwidthGbps}GB/s` : '—'}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">Boost</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{part.specs.boostClockMhz ? `${part.specs.boostClockMhz} MHz` : '—'}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">PCIe / TDP</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${part.specs.pcieInterface ?? '—'} · ${part.specs.tdpWatts ?? '—'}W`}</dd></div>
                        {part.specs.upscalingTech && (
                          <div className="col-span-2"><dt className="text-[var(--text-muted)]">Features</dt><dd dir="ltr" className="text-start text-[var(--text-secondary)]">{`${part.specs.rayTracing ?? ''} · ${part.specs.upscalingTech}`}</dd></div>
                        )}
                        {part.targetResolution && (
                          <div><dt className="text-[var(--text-muted)]">{isAr ? 'الدقة' : 'Target'}</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{part.targetResolution}</dd></div>
                        )}
                        {part.specs.recommendedPsuWatts && (
                          <div><dt className="text-[var(--text-muted)]">Rec. PSU</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${part.specs.recommendedPsuWatts}W`}</dd></div>
                        )}
                      </>
                    )}
                    {part.category === 'cpu' && (
                      <>
                        <div><dt className="text-[var(--text-muted)]">Cores / Thr</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${part.specs.cores ?? '—'}C / ${part.specs.threads ?? '—'}T`}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">L3 Cache</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{part.specs.l3CacheMb ? `${part.specs.l3CacheMb} MB` : '—'}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">Boost</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{part.specs.boostClockMhz ? `${(part.specs.boostClockMhz / 1000).toFixed(2)} GHz` : '—'}</dd></div>
                        <div><dt className="text-[var(--text-muted)]">Socket / TDP</dt><dd dir="ltr" className="text-start text-[var(--text-primary)]">{`${part.specs.socket ?? '—'} · ${part.specs.tdpWatts ?? '—'}W`}</dd></div>
                        <div className="col-span-2"><dt className="text-[var(--text-muted)]">iGPU</dt><dd dir="ltr" className="text-start text-[var(--text-secondary)]">{part.specs.integratedGraphics ?? '—'}</dd></div>
                      </>
                    )}
                    {part.category !== 'gpu' && part.category !== 'cpu' && (
                      <div className="col-span-2 text-[var(--text-secondary)]">{summarizeSpecs(part) || part.descriptionEn}</div>
                    )}
                  </dl>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        applySelectionWithHistory((prev) => ({ ...prev, [part.category]: part.id }));
                        setOwnedPcSlot(part.category, false);
                        setBanner(isAr ? `تمت إضافة ${part.name} للتجميعة.` : `Added ${part.name} to your build.`);
                      }}
                      className="min-h-11 flex-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      {isAr ? 'أضف للتجميعة' : 'Add to Build'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={isOwnedSelected}
                      onClick={() => {
                        applySelectionWithHistory((prev) => ({ ...prev, [part.category]: part.id }));
                        setOwnedPcSlot(part.category, true);
                        setBanner(
                          isAr
                            ? `تم تحديد ${part.name} كقطعة مملوكة (مُستبعدة من الإجمالي).`
                            : `Marked ${part.name} as Already Owned (excluded from price, still validated).`,
                        );
                      }}
                      className={`inline-flex min-h-11 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        isOwnedSelected
                          ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                          : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--status-success-border)] hover:text-[var(--status-success)]'
                      }`}
                    >
                      <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAr ? 'أملكه' : 'Own It'}</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={reviewOpen}
                      aria-label={`Review videos for ${part.name}`}
                      onClick={() => setOpenReviewId((cur) => (cur === part.id ? null : part.id))}
                      className={`inline-flex min-h-11 items-center justify-center rounded-lg border px-2 py-1.5 transition ${
                        reviewOpen
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <Link
                      to={`/hardware/${part.id}`}
                      className="font-mono-tech text-[10px] font-semibold text-[var(--accent-text)] hover:underline"
                    >
                      {isAr ? 'المواصفات والمعاينة 3D' : 'Full specs & 3D'}
                    </Link>
                    {part.specs.recommendedPsuWatts && part.category === 'gpu' && (
                      <span className="font-mono-tech text-[9px] text-[var(--text-muted)]">
                        {isAr ? `باور مقترح: ${part.specs.recommendedPsuWatts}W` : `PSU: ${part.specs.recommendedPsuWatts}W+`}
                      </span>
                    )}
                  </div>
                  {part.manufacturerUrl && <a href={part.manufacturerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-[var(--accent-text)] underline">{isAr?'المصدر الرسمي':'Official product source'}</a>}
                  {reviewOpen && <HardwareReviewsPanel query={part.name} isAr={isAr} compact />}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Curated 7-Topic Hardware Video Library (Click-to-Load, Zero Auto-Load Iframes) */}
      <section id="hw-video-library" className="space-y-5 border-t border-[var(--hairline)] pt-12">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {isAr ? 'مكتبة فيديوهات الهاردوير' : 'Hardware Video Library'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isAr
              ? 'روابط بحث موثقة ومشغل تحميل عند الضغط فقط عبر قنوات مراجعة هاردوير معروفة — بدون أي إطارات YouTube تلقائية.'
              : 'Curated click-to-load video topics across trusted hardware reviewers — zero fabricated video IDs and zero auto-loading iframes.'}
          </p>
        </div>

        <div role="tablist" aria-label={isAr ? 'أقسام فيديوهات الهاردوير' : 'Hardware video categories'} className="flex flex-wrap gap-2">
          {CURATED_HARDWARE_VIDEO_TOPICS.map((topic) => {
            const active = activeVideoTopic.id === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveVideoTopicId(topic.id)}
                className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? topic.labelAr : topic.labelEn}
              </button>
            );
          })}
        </div>

        <HardwareReviewsPanel key={activeVideoTopic.id} query={activeVideoTopic.query} isAr={isAr} />
      </section>

      {/* Recommended Reference Builds Strip */}
      <section className="space-y-6 border-t border-[var(--hairline)] pt-12">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {isAr ? 'تجميعات مرجعية مقترحة (9 فئات)' : 'Recommended Reference Builds'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {isAr
              ? 'اضغط لتحميل أي تجميعة في المعاينة ثلاثية الأبعاد أو مقارنتها مع اختيارك الحالي.'
              : 'Load any reference preset directly into the 3D configurator or compare it side-by-side.'}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PC_BUILD_CATEGORIES.map((preset) => {
            const presetCompat = validatePCCompatibility(
              toSelectedObjects({
                ...DEFAULT_SELECTION,
                ...preset.selection,
                hdd: preset.selection.hdd ?? 'hdd-none',
                fans: preset.selection.fans ?? 'fans-included',
              }),
            );
            const active = activePresetId === preset.id;
            return (
              <article
                key={preset.id}
                className={`flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition-transform duration-200 hover:-translate-y-0.5 ${
                  active ? 'border-[var(--accent)]' : 'border-[var(--hairline-strong)]'
                }`}
              >
                <div className="relative">
                  <img
                    src={`${baseUrl}${preset.image}`}
                    alt={preset.titleEn}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <span className="pointer-events-none absolute bottom-2 start-2 rounded bg-[var(--bg-surface)]/92 px-2 py-0.5 font-mono-tech text-[9px] font-medium text-[var(--text-primary)] shadow-sm">
                    {isAr ? 'صورة فئة توضيحية' : 'Category illustration'}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                        {isAr ? preset.titleAr : preset.titleEn}
                      </h3>
                      <span className="num shrink-0 font-mono-tech text-[10px] font-semibold text-[var(--accent-text)]">
                        {presetCompat.pricingAvailable
                          ? `${presetCompat.estimatedTotalEgp.toLocaleString('en-US')} EGP`
                          : `~${presetCompat.estimatedTdpWatts}W`}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      {isAr ? preset.workloadAr : preset.workloadEn}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isAr ? preset.summaryAr : preset.summaryEn}
                    </p>
                    <p dir="ltr" className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {[
                        byId.get(preset.selection.cpu)?.name,
                        byId.get(preset.selection.gpu)?.name,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadPreset(preset.id, { mode: 'preview', scrollTo: 'viewer' })}
                      className="flex-1 min-w-[100px] rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      {isAr ? 'تحميل في 3D' : 'Load in 3D'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadPreset(preset.id, { mode: 'edit', scrollTo: 'editor' })}
                      className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
                    >
                      {isAr ? 'تعديل' : 'Edit build'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={compareIds.includes(preset.id)}
                      onClick={() => toggleCompareBuild(preset.id, true)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        compareIds.includes(preset.id)
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--hairline-strong)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {compareIds.includes(preset.id)
                        ? isAr ? 'في المقارنة' : 'In Compare'
                        : isAr ? 'مقارنة' : 'Compare'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Component Picker Modal */}
      {pickerSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={SLOTS.find((s) => s.key === pickerSlot)?.labelEn}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-5 py-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold">
                  {isAr
                    ? `اختر ${SLOTS.find((s) => s.key === pickerSlot)?.labelAr}`
                    : `Select ${SLOTS.find((s) => s.key === pickerSlot)?.labelEn}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                aria-label={isAr ? 'إغلاق' : 'Close picker'}
                className="rounded-lg border border-[var(--hairline)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-[var(--hairline)] px-5 py-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  id="hw-picker-search"
                  name="pickerSearch"
                  type="text"
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم القطعة أو الشركة...' : 'Search by model or brand...'}
                  className="h-9 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] ps-9 pe-3 text-xs text-[var(--text-primary)]"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={compatibleOnly}
                  onChange={(e) => setCompatibleOnly(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>{isAr ? 'المتوافقة فقط' : 'Compatible only'}</span>
              </label>
            </div>

            <div className="divide-y divide-[var(--hairline)] overflow-y-auto px-2 py-2">
              {pickerCandidates.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  {isAr ? 'لا توجد قطع مطابقة لخيارات البحث.' : 'No components match your filter.'}
                </p>
              ) : (
                pickerCandidates.map(({ comp, trialCompatible, trialIssues }) => {
                  const selected = selection[pickerSlot] === comp.id;
                  const p = formatPriceLabel(comp, isAr);
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => {
                        applySelectionWithHistory((prev) => ({ ...prev, [pickerSlot]: comp.id }));
                        const matchedSlot = SLOTS.find((s) => s.key === pickerSlot);
                        if (matchedSlot?.rigPart) {
                          setSelectedPart(matchedSlot.rigPart);
                        }
                        setPickerSlot(null);
                      }}
                      className={`flex w-full items-center justify-between gap-4 rounded-xl px-3.5 py-3 text-start transition hover:bg-[var(--bg-elevated)] ${
                        selected ? 'bg-[var(--accent-soft)]' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={`${baseUrl}${comp.image || SLOTS.find((s) => s.key === pickerSlot)?.defaultImg}`}
                          alt={comp.name}
                          className="h-11 w-14 shrink-0 rounded-lg border border-[var(--hairline)] object-cover"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)]">
                            {comp.name}
                          </p>
                          <p className="truncate font-mono-tech text-[10px] text-[var(--text-muted)]">
                            {summarizeSpecs(comp) || comp.brand}
                          </p>
                          {!trialCompatible && (
                            <p className="text-[10px] text-[var(--status-danger)]">
                              {trialIssues[0]?.[isAr ? 'messageAr' : 'messageEn'] ?? (isAr ? 'غير متوافق' : 'Incompatible')}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className="num font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                          {p.text}
                        </p>
                        <p
                          className={`font-mono-tech text-[10px] ${
                            trialCompatible ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
                          }`}
                        >
                          {trialCompatible ? (isAr ? 'متوافق' : 'Compatible') : (isAr ? 'تعارض' : 'Conflict')}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

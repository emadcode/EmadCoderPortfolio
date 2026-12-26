import {
  PC_BUILD_CATEGORIES,
  RGB_PRESETS,
  validatePCCompatibility,
  type PCComponentSpec,
} from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  Layers,
  Lightbulb,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  HardwareShowroomScene,
  type CameraPresetId,
  type RigComponentId,
} from '../components/three/HardwareShowroomScene.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { apiFetch, fetchPCComponentsWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

const CATEGORIES: Array<{ key: PCComponentSpec['category']; labelEn: string; labelAr: string }> = [
  { key: 'cpu', labelEn: 'Processor (CPU)', labelAr: 'المعالج' },
  { key: 'motherboard', labelEn: 'Motherboard', labelAr: 'اللوحة الأم' },
  { key: 'gpu', labelEn: 'Graphics Card (GPU)', labelAr: 'كرت الشاشة' },
  { key: 'ram', labelEn: 'Memory (RAM)', labelAr: 'الذاكرة العشوائية' },
  { key: 'storage', labelEn: 'Storage (NVMe / SATA)', labelAr: 'التخزين' },
  { key: 'psu', labelEn: 'Power Supply (PSU)', labelAr: 'مزود الطاقة' },
  { key: 'case', labelEn: 'Case', labelAr: 'الصندوق' },
  { key: 'cooling', labelEn: 'Cooling', labelAr: 'التبريد' },
  { key: 'accessory', labelEn: 'Monitor / Accessories', labelAr: 'الشاشة والملحقات' },
];

const PART_PHOTOS: Record<RigComponentId, string> = {
  gpu: 'images/hardware/parts/gpu.jpg',
  motherboard: 'images/hardware/parts/motherboard.jpg',
  cpu: 'images/hardware/parts/cpu.jpg',
  ram: 'images/hardware/parts/ram.jpg',
  cooling: 'images/hardware/parts/cooling.jpg',
  storage: 'images/hardware/parts/ssd.jpg',
  psu: 'images/hardware/parts/psu.jpg',
  case: 'images/hardware/parts/case.jpg',
};

const PART_LABELS: Record<RigComponentId, { en: string; ar: string; roleEn: string; roleAr: string }> = {
  case: {
    en: 'Chassis / Airflow',
    ar: 'الصندوق والتهوية',
    roleEn: 'Houses all hardware, channels front-to-rear airflow, and frames components behind tempered glass.',
    roleAr: 'يحتوي جميع القطع، ويوجه تدفق الهواء من الأمام للخلف مع لوح زجاجي جانبي.',
  },
  motherboard: {
    en: 'Motherboard',
    ar: 'اللوحة الأم',
    roleEn: 'Connects CPU, RAM, GPU, storage, power delivery (VRMs), and rear I/O into one unified platform.',
    roleAr: 'تربط المعالج والرام وكرت الشاشة والتخزين ووحدات الطاقة والمنافذ في منصة واحدة.',
  },
  cpu: {
    en: 'Processor (CPU)',
    ar: 'المعالج المركزي',
    roleEn: 'Executes OS logic, compilation, multitasking, and game simulation threads.',
    roleAr: 'ينفّذ عمليات النظام والبرمجة وتعدد المهام ومحاكاة الألعاب.',
  },
  gpu: {
    en: 'Graphics Card (GPU)',
    ar: 'كرت الشاشة',
    roleEn: 'Handles 3D rendering, high-refresh gaming, video encoding, and local AI/CUDA acceleration.',
    roleAr: 'يتولى الرسوميات ثلاثية الأبعاد، الألعاب عالية الدقة، المونتاج، وتسريع الذكاء الاصطناعي.',
  },
  ram: {
    en: 'Memory (RAM)',
    ar: 'الذاكرة العشوائية',
    roleEn: 'Provides high-bandwidth active working memory for apps, VMs, browsers, and game assets.',
    roleAr: 'توفر ذاكرة سريعة للبرامج والأنظمة الافتراضية والتطبيقات المفتوحة.',
  },
  storage: {
    en: 'NVMe / SATA Storage',
    ar: 'التخزين السريع',
    roleEn: 'Stores operating system, projects, datasets, and games with rapid Gen4 NVMe throughput.',
    roleAr: 'يخزن نظام التشغيل والمشاريع والألعاب بسرعة قراءة وكتابة عالية.',
  },
  cooling: {
    en: 'CPU Cooling',
    ar: 'تبريد المعالج',
    roleEn: 'Dissipates thermal load quietly using heatpipes or liquid radiators to prevent throttling.',
    roleAr: 'يشتت الحرارة بهدوء باستخدام المبردات الهوائية أو المائية لمنع هبوط الأداء.',
  },
  psu: {
    en: 'Power Supply (PSU)',
    ar: 'مزود الطاقة',
    roleEn: 'Delivers clean, regulated wattage with headroom and native PCIe/12VHPWR cables.',
    roleAr: 'يوفر طاقة مستقرة مع هامش أمان وكابلات أصلية لكرت الشاشة واللوحة الأم.',
  },
};

const CAMERA_BUTTONS: Array<{ id: Exclude<CameraPresetId, 'closeup'>; labelEn: string; labelAr: string }> = [
  { id: 'hero', labelEn: '3/4 View', labelAr: 'منظور ثلاثي' },
  { id: 'front', labelEn: 'Front', labelAr: 'أمامي' },
  { id: 'side', labelEn: 'Internal', labelAr: 'داخلي' },
  { id: 'rear', labelEn: 'Rear', labelAr: 'خلفي' },
  { id: 'top', labelEn: 'Top', labelAr: 'علوي' },
];

export function HardwarePage() {
  const { language, theme, pendingPcSelection, setPendingPcSelection } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;
  const [ecoBanner, setEcoBanner] = useState<string | null>(null);

  const [activePresetId, setActivePresetId] = useState<string>('gaming-1440p');
  const [exploded, setExploded] = useState(false);
  const [glassRemoved, setGlassRemoved] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [selectedPart, setSelectedPart] = useState<RigComponentId>('gpu');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');

  // RGB Studio State
  const [rgbPresetId, setRgbPresetId] = useState<string>('arctic-white');
  const [rgbColor, setRgbColor] = useState('#E2E8F0');
  const [rgbMode, setRgbMode] = useState<'static' | 'breathing' | 'off'>('static');
  const [rgbBrightness, setRgbBrightness] = useState(0.85);

  const { data } = useQuery({ queryKey: ['pc-components'], queryFn: fetchPCComponentsWithFallback });
  const components = data?.components ?? [];

  const [selection, setSelection] = useState<Record<PCComponentSpec['category'], string>>({
    cpu: 'cpu-r7-7800x3d',
    motherboard: 'mb-b650-tomahawk',
    gpu: 'gpu-rtx-4070-super',
    ram: 'ram-32gb-ddr5',
    storage: 'ssd-2tb-nvme',
    hdd: 'hdd-none',
    psu: 'psu-850w-gold',
    case: 'case-airflow-atx',
    cooling: 'cool-240-aio',
    fans: 'fans-included',
    accessory: 'acc-1440p-180',
  });

  const [shareCode, setShareCode] = useState<string | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  useEffect(() => {
    if (components.length === 0) return;
    setSelection((prev) => {
      const next = { ...prev };
      for (const cat of CATEGORIES) {
        const list = components.filter((c) => c.category === cat.key);
        if (list.length > 0 && !list.some((c) => c.id === next[cat.key])) {
          next[cat.key] = list[0].id;
        }
      }
      return next;
    });
  }, [components]);

  useEffect(() => {
    if (!pendingPcSelection) return;
    setActivePresetId(pendingPcSelection.presetId);
    setSelection((prev) => ({
      ...prev,
      ...(pendingPcSelection.selection as Partial<Record<PCComponentSpec['category'], string>>),
    }));
    const preset = PC_BUILD_CATEGORIES.find((p) => p.id === pendingPcSelection.presetId);
    if (preset) {
      const rgb = RGB_PRESETS.find((r) => r.id === preset.defaultRgbPreset);
      if (rgb) {
        setRgbPresetId(rgb.id);
        setRgbColor(rgb.color);
        setRgbMode(rgb.mode);
        setRgbBrightness(rgb.brightness);
      }
    }
    setEcoBanner(
      isAr
        ? `تم تحميل تجميعة E.C.O: ${pendingPcSelection.titleAr}`
        : `Loaded E.C.O suggested build: ${pendingPcSelection.titleEn}`,
    );
    setPendingPcSelection(null);
  }, [pendingPcSelection, setPendingPcSelection, isAr]);

  const byId = useMemo(() => {
    const map = new Map<string, PCComponentSpec>();
    for (const c of components) map.set(c.id, c);
    return map;
  }, [components]);

  const activeBuild = useMemo(
    () => PC_BUILD_CATEGORIES.find((p) => p.id === activePresetId) ?? PC_BUILD_CATEGORIES[3],
    [activePresetId],
  );

  const compatibility = useMemo(
    () =>
      validatePCCompatibility({
        cpu: byId.get(selection.cpu),
        motherboard: byId.get(selection.motherboard),
        gpu: byId.get(selection.gpu),
        ram: byId.get(selection.ram),
        storage: byId.get(selection.storage),
        psu: byId.get(selection.psu),
        case: byId.get(selection.case),
        cooling: byId.get(selection.cooling),
        accessory: byId.get(selection.accessory),
      }),
    [byId, selection],
  );

  // Synchronized 3D model variants driven by the selected components
  const gpuVariant: 'fe' | 'trio' = selection.gpu.includes('4060') || selection.gpu.includes('4090')
    ? activeBuild.gpuModelVariant
    : 'trio';
  const coolerVariant: 'air' | 'aio' = selection.cooling.includes('air') ? 'air' : 'aio';

  const applyRgbPreset = (presetId: string) => {
    const p = RGB_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setRgbPresetId(p.id);
    setRgbColor(p.color);
    setRgbMode(p.mode);
    setRgbBrightness(p.brightness);
  };

  const selectBuild = (presetId: string, scrollTarget: 'showroom' | 'builder') => {
    const preset = PC_BUILD_CATEGORIES.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setSelection({
      ...preset.selection,
      hdd: preset.selection.hdd ?? 'hdd-none',
      fans: preset.selection.fans ?? 'fans-included',
    });
    applyRgbPreset(preset.defaultRgbPreset);
    setCameraPreset('hero');
    document.getElementById(scrollTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const inspectComponent = (partId: RigComponentId) => {
    setSelectedPart(partId);
    setCameraPreset('closeup');
  };

  const selectedSpec = byId.get(selection[selectedPart]);
  const selectedMeta = PART_LABELS[selectedPart];

  const downloadJson = () => {
    const payload = {
      generatedBy: 'EMAD CODER — Hardware Showroom & PC Builder',
      exportedAt: new Date().toISOString(),
      preset: activePresetId,
      selectedComponents: CATEGORIES.map((cat) => ({
        category: cat.labelEn,
        component: byId.get(selection[cat.key])?.name ?? selection[cat.key],
      })),
      compatibility,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emadcoder-pc-build-${activePresetId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveConfig = async (requestBuildQuote: boolean) => {
    setSubmitMsg(null);
    setShareCode(null);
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
            psuId: selection.psu,
            caseId: selection.case,
            coolingId: selection.cooling,
          },
          requestBuildQuote,
          ...(requestBuildQuote ? { name: reqName, email: reqEmail, notes: reqNotes } : {}),
        }),
      });
      if (!res.ok || !res.shareCode) throw new Error('Configuration was not saved');
      setShareCode(res.shareCode);
      setSubmitMsg(
        requestBuildQuote
          ? isAr
            ? `تم حفظ التجميعة وإرسال طلبك! كود المشاركة: ${res.shareCode}`
            : `Build request submitted! Share code: ${res.shareCode}`
          : isAr
            ? `تم حفظ التجميعة! كود المشاركة: ${res.shareCode}`
            : `Configuration saved! Share code: ${res.shareCode}`,
      );
      if (requestBuildQuote) setQuoteOpen(false);
    } catch {
      setSubmitMsg(requestBuildQuote
        ? (isAr ? 'تعذر إرسال طلب التجميعة. حاول مرة تانية أو تواصل مع عماد.' : 'The build request could not be sent. Try again or contact Emad.')
        : (isAr ? 'تعذر حفظ التجميعة. تقدر تنزّل المواصفات كملف JSON.' : 'The build could not be saved. You can still download the configuration as JSON.'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 lg:py-12">
      {ecoBanner && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2.5 text-xs font-medium text-[#38BDF8]"
        >
          <span>{ecoBanner}</span>
          <button
            type="button"
            onClick={() => setEcoBanner(null)}
            className="font-mono-tech text-[10px] underline"
          >
            {isAr ? 'إخفاء' : 'Dismiss'}
          </button>
        </div>
      )}
      {/* =================================================================
          1. STUDIO HARDWARE SHOWROOM (Real CC-BY-4.0 GLB Assembly)
         ================================================================= */}
      <section id="showroom" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#377DFF]">
              INTERACTIVE PC HARDWARE SHOWROOM
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
              {isAr ? 'معرض الهاردوير وتجميع الأجهزة' : 'PC Building & Hardware Showroom'}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--text-muted)]">
              {isAr
                ? 'استكشف تجميعة حقيقية من مجسمات 3D مرخصة (CC-BY-4.0) مع إضاءة استوديو، إزالة الزجاج الجانبي، فك ميكانيكي للقطع، وفحص التوافق الكامل.'
                : 'Explore a real studio-lit 3D PC assembly built from attributed CC-BY-4.0 hardware models — toggle tempered glass, mechanical exploded view, camera angles, RGB presets, and live compatibility.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
              {isAr ? 'التجميعة المختارة' : 'Selected build'} <strong className="text-[var(--text-primary)]">{isAr ? activeBuild.titleAr : activeBuild.titleEn}</strong>
            </span>
          </div>
        </div>

        <figure className="relative isolate overflow-hidden bg-[#111622] text-white">
          <img
            key={activeBuild.id}
            src={`${baseUrl}${activeBuild.image}`}
            alt=""
            className="aspect-[5/4] w-full object-cover sm:aspect-[2/1] lg:aspect-[8/3]"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent px-5 pb-5 pt-16 sm:px-8 sm:pb-8">
            <p className="text-sm text-white/80">{isAr ? 'صورة توضيحية للتجميعة' : 'Illustrative build photo'}</p>
            <p className="font-display text-2xl font-bold sm:text-4xl">
              {isAr ? activeBuild.titleAr : activeBuild.titleEn}
            </p>
          </figcaption>
        </figure>

        {/* Main Showroom Grid: 8-Col Real 3D Stage + 4-Col Component Inspector */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <div
              className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-2xl"
              style={{
                background: isLight
                  ? 'radial-gradient(circle at 55% 42%, #FFFFFF 0%, #E2E8F0 65%, #CBD5E1 100%)'
                  : 'radial-gradient(circle at 55% 40%, #1F2636 0%, #111622 58%, #090C12 100%)',
              }}
            >
              {/* Normal-flow Top Studio Controls Bar (zero overlap on mobile or exploded view!) */}
              <div
                className={`relative z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 backdrop-blur-md ${
                  isLight
                    ? 'border-black/10 bg-white/85 text-[#0F172A]'
                    : 'border-white/10 bg-[#0A0D14]/80 text-[#CBD5E1]'
                }`}
              >
                <div
                  className={`flex flex-wrap items-center gap-1 rounded-full border p-1 ${
                    isLight
                      ? 'border-black/10 bg-black/[0.03] text-[#0F172A]'
                      : 'border-white/15 bg-white/[0.04] text-[#CBD5E1]'
                  }`}
                >
                  {CAMERA_BUTTONS.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setCameraPreset(btn.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-semibold transition ${
                        cameraPreset === btn.id
                          ? 'bg-[#377DFF] text-white'
                          : isLight
                            ? 'text-[#334155] hover:text-[#0F172A]'
                            : 'text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      <Camera className="h-3 w-3" />
                      {isAr ? btn.labelAr : btn.labelEn}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setCameraPreset('hero');
                      setExploded(false);
                      setGlassRemoved(true);
                    }}
                    aria-label="Reset camera view"
                    className={`rounded-full p-1.5 transition ${
                      isLight ? 'text-[#334155] hover:bg-black/5' : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGlassRemoved(!glassRemoved)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-tech text-[10px] font-semibold backdrop-blur-md transition ${
                      glassRemoved
                        ? isLight
                          ? 'border-[#0284C7]/60 bg-[#E0F2FE] text-[#0369A1]'
                          : 'border-[#38BDF8]/60 bg-[#38BDF8]/20 text-[#BAE6FD]'
                        : isLight
                          ? 'border-black/15 bg-white/85 text-[#0F172A]'
                          : 'border-white/15 bg-[#0A0D14]/80 text-[#E2E8F0]'
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    {glassRemoved ? (isAr ? 'إعادة الزجاج' : 'Install Glass') : isAr ? 'إزالة الزجاج' : 'Remove Glass'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExploded(!exploded)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono-tech text-[10px] font-semibold backdrop-blur-md transition ${
                      exploded
                        ? 'border-[#F59E0B] bg-[#F59E0B] text-[#08090C]'
                        : isLight
                          ? 'border-[#2563EB]/50 bg-white/85 text-[#1D4ED8] hover:bg-[#EFF6FF]'
                          : 'border-[#377DFF]/50 bg-[#0A0D14]/80 text-[#93C5FD] hover:bg-[#377DFF]/25'
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    {exploded ? (isAr ? 'تجميع الجهاز' : 'Assemble PC') : isAr ? 'فك وتفصيل' : 'Exploded View'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHotspots(!showHotspots)}
                    className={`rounded-full border px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold backdrop-blur-md transition ${
                      showHotspots
                        ? isLight
                          ? 'border-black/25 bg-[#0F172A] text-white'
                          : 'border-white/30 bg-white/15 text-white'
                        : isLight
                          ? 'border-black/15 bg-white/85 text-[#475569]'
                          : 'border-white/15 bg-[#0A0D14]/80 text-[#94A3B8]'
                    }`}
                  >
                    {isAr ? 'نقاط الشرح' : 'Labels'}
                  </button>
                </div>
              </div>

              <SceneContainer
                transparent
                fov={36}
                className="h-[460px] w-full sm:h-[540px] lg:h-[600px]"
                cameraPosition={[3.9, 1.35, -4.4]}
                ariaLabel="Interactive 3D PC Hardware Showroom"
                fallback={
                  <img
                    src={`${baseUrl}${activeBuild.image}`}
                    alt={activeBuild.titleEn}
                    className="h-full w-full object-cover"
                  />
                }
              >
                <HardwareShowroomScene
                  exploded={exploded}
                  glassRemoved={glassRemoved}
                  showHotspots={showHotspots}
                  selectedPart={selectedPart}
                  onSelectPart={inspectComponent}
                  cameraPreset={cameraPreset}
                  gpuVariant={gpuVariant}
                  coolerVariant={coolerVariant}
                  chassisTone={activeBuild.chassisTone}
                  rgbColor={rgbColor}
                  rgbMode={rgbMode}
                  rgbBrightness={rgbBrightness}
                />
              </SceneContainer>

              {/* Subtle Bottom Credit & Status Bar */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 font-mono-tech text-[10px] backdrop-blur-sm ${
                  isLight
                    ? 'border-black/10 bg-white/80 text-[#475569]'
                    : 'border-white/10 bg-[#0A0D14]/70 text-[#94A3B8]'
                }`}
              >
                <span>Drag to orbit · Scroll to zoom · Click any part to inspect</span>
                <span>
                  Illustrative CC-BY-4.0 GLB refs: MUSHROOM_BUILDS, _surovic_, meu9MM98, Denzerru, ImRedHawk, Nouraiz, apleesee, lime.ball.animations
                </span>
              </div>
            </div>

            {/* RGB Studio Bar */}
            <div className="surface-panel flex flex-wrap items-center justify-between gap-4 rounded-xl p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold uppercase text-[var(--text-primary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[#377DFF]" />
                  {isAr ? 'إضاءة RGB:' : 'RGB Studio:'}
                </span>
                {RGB_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyRgbPreset(p.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${
                      rgbPresetId === p.id
                        ? 'border-[#377DFF] bg-[#377DFF]/15 font-semibold text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[#377DFF]/50'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full border border-white/30" style={{ backgroundColor: p.color }} />
                    {isAr ? p.labelAr : p.labelEn}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  Color
                  <input
                    id="rgb-color-picker"
                    name="rgb-color"
                    type="color"
                    value={rgbColor}
                    onChange={(e) => {
                      setRgbColor(e.target.value);
                      if (rgbMode === 'off') setRgbMode('static');
                      setRgbPresetId('custom');
                    }}
                    className="h-6 w-8 cursor-pointer rounded border border-[var(--border-subtle)] bg-transparent"
                  />
                </label>
                <select
                  id="rgb-mode-select"
                  name="rgb-mode"
                  value={rgbMode}
                  onChange={(e) => setRgbMode(e.target.value as 'static' | 'breathing' | 'off')}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 font-mono-tech text-[10px]"
                >
                  <option value="static">Static</option>
                  <option value="breathing">Breathing</option>
                  <option value="off">Off</option>
                </select>
                <label className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                  Bright
                  <input
                    id="rgb-brightness"
                    name="rgb-brightness"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={rgbBrightness}
                    onChange={(e) => setRgbBrightness(Number(e.target.value))}
                    className="w-20 accent-[#377DFF]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Live Component Inspector with Real Studio Product Photo */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="surface-panel overflow-hidden rounded-2xl">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1320]">
                <img
                  src={`${baseUrl}${PART_PHOTOS[selectedPart]}`}
                  alt={selectedMeta.en}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08090C]/90 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-[#377DFF] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-white">
                  {isAr ? selectedMeta.ar : selectedMeta.en}
                </span>
                <p className="absolute bottom-2.5 left-3 right-3 font-mono-tech text-[10px] text-[#CBD5E1]">
                  Illustrative reference photo — exact SKU specs listed below
                </p>
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    {selectedSpec ? selectedSpec.name : selectedMeta.en}
                  </h2>
                  {selectedSpec && (
                    <p className="font-mono-tech text-[11px] text-[#377DFF]">
                      {selectedSpec.brand} · {selectedPart.toUpperCase()}
                    </p>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {selectedSpec
                    ? isAr
                      ? selectedSpec.descriptionAr
                      : selectedSpec.descriptionEn
                    : isAr
                      ? selectedMeta.roleAr
                      : selectedMeta.roleEn}
                </p>
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? 'دور القطعة داخل الجهاز' : 'Function inside the system'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {isAr ? selectedMeta.roleAr : selectedMeta.roleEn}
                  </p>
                </div>

                {/* Quick Part Selector Chips */}
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <p className="mb-2 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? 'افحص قطعة محددة' : 'Inspect component'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(PART_LABELS) as RigComponentId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => inspectComponent(id)}
                        className={`rounded-md px-2 py-1 font-mono-tech text-[10px] uppercase transition ${
                          selectedPart === id
                            ? 'bg-[#377DFF] font-bold text-white'
                            : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
                        }`}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Compatibility Status Summary */}
            <div
              className={`rounded-xl border p-4 ${
                compatibility.compatible
                  ? 'border-[#10B981]/40 bg-[#10B981]/10'
                  : 'border-[#EF4444]/40 bg-[#EF4444]/10'
              }`}
            >
              <div className="flex items-center gap-2 font-display text-sm font-bold">
                {compatibility.compatible ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    <span>{isAr ? 'توافق كامل بين القطع' : 'All Selected Parts Compatible'}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                    <span>{isAr ? 'يوجد تعارض في التوافق' : 'Compatibility Warnings'}</span>
                  </>
                )}
              </div>
              <p className="mt-1 font-mono-tech text-xs text-[var(--text-secondary)]">
                Est. Load: ~{compatibility.estimatedTdpWatts}W · PSU Rec: {compatibility.recommendedPsuWatts}W+
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* =================================================================
          2. 9 VISUALLY DISTINCT PC BUILD GALLERY CARDS
         ================================================================= */}
      <section className="space-y-6 border-t border-[var(--border-subtle)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#F59E0B]">
              9 REFERENCE BUILD CONFIGURATIONS
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-4xl">
              {isAr ? '9 تجميعات كمبيوتر بهوية بصرية مختلفة' : 'Nine Distinct PC Builds'}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[var(--text-muted)]">
              {isAr
                ? 'تجميعات استرشادية مقترحة حسب الاستخدام — وليست ادعاءً لتجميعات عملاء سابقة أو أسعار سوق أو أرقام FPS.'
                : 'Illustrative recommended configurations tailored by workload — not claims of past customer builds, live prices, or fabricated FPS benchmarks.'}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PC_BUILD_CATEGORIES.map((cat) => {
            const active = activePresetId === cat.id;
            const cpu = byId.get(cat.selection.cpu);
            const gpu = byId.get(cat.selection.gpu);
            const ram = byId.get(cat.selection.ram);
            const ssd = byId.get(cat.selection.storage);
            const cool = byId.get(cat.selection.cooling);

            return (
              <article
                key={cat.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition duration-300 hover:-translate-y-1 hover:shadow-2xl ${
                  active ? 'border-[#377DFF] ring-1 ring-[#377DFF]/40' : 'border-[var(--border-subtle)]'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0E14]">
                  <img
                    src={`${baseUrl}${cat.image}`}
                    alt={cat.titleEn}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090C]/90 via-[#08090C]/20 to-transparent" />
                  <span
                    className="absolute left-3 top-3 h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: cat.accentColor }}
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 font-mono-tech text-[9px] uppercase text-[#E2E8F0] backdrop-blur-sm">
                    Reference Build
                  </span>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="font-display text-lg font-bold text-white">
                      {isAr ? cat.titleAr : cat.titleEn}
                    </h3>
                    <p className="mt-0.5 font-mono-tech text-[10px] text-[#CBD5E1]">
                      {isAr ? cat.workloadAr : cat.workloadEn}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isAr ? cat.summaryAr : cat.summaryEn}
                    </p>
                    <dl className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 font-mono-tech text-[10px]">
                      <div>
                        <dt className="text-[var(--text-muted)]">CPU</dt>
                        <dd className="truncate text-[var(--text-primary)]">{cpu?.name.replace('AMD ', '').replace('Intel ', '') ?? cat.highlights[0]}</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">GPU</dt>
                        <dd className="truncate text-[var(--text-primary)]">{gpu?.name.replace('NVIDIA GeForce ', '').replace('AMD Radeon ', '') ?? cat.highlights[1]}</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">RAM</dt>
                        <dd className="truncate text-[var(--text-primary)]">{ram?.specs.capacity ?? '32GB'}</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Storage / Cool</dt>
                        <dd className="truncate text-[var(--text-primary)]">
                          {ssd?.specs.capacity ?? '1TB'} · {cool?.specs.coolerType === 'aio' ? `${cool.specs.radiatorMm}mm AIO` : 'Air'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selectBuild(cat.id, 'showroom')}
                      className="flex-1 rounded-full bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5390FF]"
                    >
                      {isAr ? 'عرض في 3D' : 'View Build'}
                    </button>
                    <button
                      type="button"
                      onClick={() => selectBuild(cat.id, 'builder')}
                      className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[#377DFF]"
                    >
                      {isAr ? 'تخصيص' : 'Customize'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          3. SYNCHRONIZED INTERACTIVE PC BUILDER (9 Slots + Full Validation)
         ================================================================= */}
      <section id="builder" className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#377DFF]">
              SYNCHRONIZED PC CONFIGURATOR
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {isAr ? 'مُجمّع الكمبيوتر التفاعلي المتقدم' : 'Interactive PC Builder'}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {isAr
                ? 'تغيير أي قطعة هنا يحدّث المعرض ثلاثي الأبعاد وفحص التوافق وتقدير الطاقة فوراً.'
                : 'Every component change updates compatibility checks, wattage headroom, and the 3D Showroom preview above.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:border-[#377DFF]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isAr ? 'تنزيل JSON' : 'Download Config'}</span>
            </button>
            <button
              type="button"
              onClick={() => saveConfig(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold hover:border-[#377DFF]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{isAr ? 'حفظ ومشاركة' : 'Share Build'}</span>
            </button>
            <button
              type="button"
              onClick={() => setQuoteOpen(!quoteOpen)}
              className="rounded-full bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
            >
              {isAr ? 'طلب تجميع مخصص' : 'Request Custom Build'}
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const options = components.filter((c) => c.category === cat.key);
            const current = byId.get(selection[cat.key]);
            const selectId = `pc-select-${cat.key}`;
            const partThumb = cat.key !== 'accessory' ? PART_PHOTOS[cat.key as RigComponentId] : undefined;
            return (
              <div key={cat.key} className="surface-panel flex flex-col justify-between rounded-xl p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={selectId} className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase text-[#377DFF]">
                      <Cpu className="h-3.5 w-3.5" />
                      {isAr ? cat.labelAr : cat.labelEn}
                    </label>
                    {partThumb && (
                      <button
                        type="button"
                        onClick={() => {
                          inspectComponent(cat.key as RigComponentId);
                          document.getElementById('showroom')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="font-mono-tech text-[10px] text-[var(--text-muted)] hover:text-[#377DFF]"
                      >
                        Inspect 3D →
                      </button>
                    )}
                  </div>
                  <select
                    id={selectId}
                    name={selectId}
                    value={selection[cat.key]}
                    onChange={(e) => setSelection((prev) => ({ ...prev, [cat.key]: e.target.value }))}
                    className="mt-2.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm focus:border-[#377DFF] focus:outline-none"
                  >
                    {options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
                {current && (
                  <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                    {isAr ? current.descriptionAr : current.descriptionEn}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Full Compatibility & Recommendations Report */}
        <div
          className={`rounded-2xl border p-5 ${
            compatibility.compatible
              ? 'border-[#10B981]/40 bg-[#10B981]/10'
              : 'border-[#EF4444]/40 bg-[#EF4444]/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-base font-bold">
              {compatibility.compatible ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                  <span>{isAr ? 'جميع القطع المختارة متوافقة' : 'All Selected Parts Are Compatible'}</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-5 w-5 text-[#EF4444]" />
                  <span>{isAr ? 'تم اكتشاف تعارضات في التوافق' : 'Compatibility Issues Detected'}</span>
                </>
              )}
            </div>
            <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
              Estimated Load: ~{compatibility.estimatedTdpWatts}W · Recommended PSU: {compatibility.recommendedPsuWatts}W+
            </p>
          </div>
          {compatibility.issues.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-xs">
              {compatibility.issues.map((issue) => (
                <li key={issue.code} className={issue.severity === 'error' ? 'text-[#FCA5A5]' : 'text-[#FCD34D]'}>
                  • [{issue.severity.toUpperCase()}] {isAr ? issue.messageAr : issue.messageEn}
                </li>
              ))}
            </ul>
          )}
          {compatibility.recommendations.length > 0 && (
            <div className="mt-3 border-t border-white/10 pt-3 text-xs text-[var(--text-secondary)]">
              <p className="mb-1 inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase text-[#38BDF8]">
                <Lightbulb className="h-3 w-3" /> Recommendations
              </p>
              {compatibility.recommendations.map((rec, i) => (
                <p key={i}>• {isAr ? rec.ar : rec.en}</p>
              ))}
            </div>
          )}
        </div>

        {shareCode && <p className="font-mono-tech text-xs text-[#377DFF]">Build Code: {shareCode}</p>}
        {submitMsg && <p className="text-xs text-[#10B981]">{submitMsg}</p>}

        {quoteOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveConfig(true);
            }}
            className="surface-panel space-y-4 rounded-2xl p-6"
          >
            <h3 className="font-display text-lg font-bold">
              {isAr ? 'إرسال طلب التجميعة لعماد' : 'Submit Custom PC Build Request'}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                id="pc-req-name"
                name="name"
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder={isAr ? 'الاسم' : 'Your Name'}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
              <input
                id="pc-req-email"
                name="email"
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder={isAr ? 'البريد الإلكتروني' : 'Your Email'}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </div>
            <textarea
              id="pc-req-notes"
              name="notes"
              rows={3}
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              placeholder={isAr ? 'ملاحظات إضافية...' : 'Usage goals, preferred brands, or notes...'}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-[#377DFF] px-6 py-2 text-sm font-semibold text-white hover:bg-[#5390FF]"
            >
              {isAr ? 'إرسال الطلب' : 'Send Build Request'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

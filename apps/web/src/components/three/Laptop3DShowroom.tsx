import type {
  LaptopAssetManifestEntry,
  LaptopGalleryItem,
  LaptopInternalLayoutProfile,
} from '@emadcoder/shared';
import {
  AlertTriangle,
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Flame,
  Focus,
  Info,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  PanelLeft,
  RotateCcw,
  ShieldAlert,
  Sun,
  Wind,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  DISASSEMBLY_ORDER,
  LAPTOP_HOTSPOTS,
  LaptopDiagnosticScene,
  type DisassemblyStepId,
  type LaptopLightingPreset,
  type LaptopPartId,
} from './LaptopDiagnosticScene.js';
import { laptopCatalogRenderPath } from '../../lib/laptopCatalogRenders.js';
import { SceneContainer } from './SceneContainer.js';
import type { LaptopScreenMode } from './laptopScreenArt.js';

export interface LaptopComponentInspectorMeta {
  titleEn: string;
  titleAr: string;
  specText: string;
  functionEn: string;
  functionAr: string;
  upgradeEn: string;
  upgradeAr: string;
  referenceImage?: string;
  warningEn?: string;
  warningAr?: string;
}

export interface Laptop3DShowroomProps {
  laptopId?: string;
  laptopName?: string;
  modelNumber?: string;
  assetManifest?: LaptopAssetManifestEntry;
  internalLayout?: LaptopInternalLayoutProfile;
  gallery?: LaptopGalleryItem[];
  fanCount?: 0 | 1 | 2 | 3;
  ssdFormFactor?: 'M.2 2230' | 'M.2 2242' | 'M.2 2280' | 'Soldered';
  ramSoldered?: boolean;
  batteryLabel?: string;
  serviceManualUrl?: string;
  componentSpecs?: Partial<Record<LaptopPartId, LaptopComponentInspectorMeta>>;
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId | null) => void;
  fallback: ReactNode;
  isAr?: boolean;
  defaultInternals?: boolean;
  defaultStep?: DisassemblyStepId;
  defaultThermalMode?: boolean;
  expandedWorkspace?: boolean;
  onToggleExpandWorkspace?: () => void;
  portSide?: 'left' | 'right';
  onChangePortSide?: (side: 'left' | 'right') => void;
  verifiedHotspots?: LaptopPartId[];
}

const STEP_LABELS: Record<DisassemblyStepId, { en: string; ar: string; part: LaptopPartId | null }> = {
  assembled: { en: '1. Assembled', ar: '1. مُجمّع', part: null },
  cover: { en: '2. Remove Cover', ar: '2. فك الغطاء', part: 'cover' },
  battery: { en: '3. Disconnect Battery', ar: '3. فصل البطارية', part: 'battery' },
  ram: { en: '4. Inspect RAM', ar: '4. فحص الرام', part: 'ram' },
  ssd: { en: '5. Inspect SSD', ar: '5. فحص SSD', part: 'ssd' },
  wifi: { en: '6. Wi-Fi Card', ar: '6. بطاقة Wi-Fi', part: 'wifi' },
  cooling: { en: '7. Cooling', ar: '7. التبريد', part: 'cooling' },
  motherboard: { en: '8. Motherboard', ar: '8. اللوحة الأم', part: 'motherboard' },
};

const COMPONENT_TREE: Array<{
  groupEn: string;
  groupAr: string;
  items: Array<{ id: LaptopPartId; en: string; ar: string }>;
}> = [
  {
    groupEn: 'Chassis & Exterior',
    groupAr: 'الهيكل والخارج',
    items: [
      { id: 'display', en: 'Display', ar: 'الشاشة' },
      { id: 'keyboard', en: 'Keyboard & Pad', ar: 'الكيبورد' },
      { id: 'ports', en: 'I/O Ports', ar: 'المنافذ' },
      { id: 'cover', en: 'Bottom Cover', ar: 'الغطاء السفلي' },
    ],
  },
  {
    groupEn: 'Core System',
    groupAr: 'النظام الأساسي',
    items: [
      { id: 'motherboard', en: 'System Board', ar: 'اللوحة الأم' },
      { id: 'cooling', en: 'Cooling & Fan', ar: 'التبريد والمروحة' },
    ],
  },
  {
    groupEn: 'Serviceable & Upgrades',
    groupAr: 'الترقية والصيانة',
    items: [
      { id: 'ram', en: 'RAM (SO-DIMM)', ar: 'الرام' },
      { id: 'ssd', en: 'M.2 NVMe SSD', ar: 'التخزين SSD' },
      { id: 'wifi', en: 'Wi-Fi 6E Card', ar: 'بطاقة Wi-Fi' },
      { id: 'battery', en: 'Battery Pack', ar: 'البطارية' },
      { id: 'speakers', en: 'Stereo Speakers', ar: 'السماعات' },
    ],
  },
];

export default function Laptop3DShowroom({
  laptopId,
  laptopName,
  modelNumber,
  assetManifest,
  internalLayout,
  gallery,
  fanCount = 1,
  ssdFormFactor = 'M.2 2230',
  ramSoldered = false,
  serviceManualUrl,
  componentSpecs,
  selectedPart,
  onSelectPart,
  fallback,
  isAr = false,
  defaultInternals = false,
  defaultStep,
  defaultThermalMode = false,
  expandedWorkspace = false,
  onToggleExpandWorkspace,
  portSide: externalPortSide,
  onChangePortSide,
  verifiedHotspots = ['display', 'keyboard', 'ports', 'cooling'],
}: Laptop3DShowroomProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hotspotButtonsRef = useRef<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>({});
  const leaderLinesRef = useRef<Partial<Record<LaptopPartId, SVGLineElement | null>>>({});
  const anchorDotsRef = useRef<Partial<Record<LaptopPartId, SVGCircleElement | null>>>({});

  const [showHotspots, setShowHotspots] = useState(true);
  const [internalPortSide, setInternalPortSide] = useState<'left' | 'right'>('right');
  const [disassemblyStep, setDisassemblyStep] = useState<DisassemblyStepId>(
    defaultStep ?? (defaultInternals ? 'cover' : 'assembled'),
  );
  const [lidOpen, setLidOpen] = useState(true);
  const [screenMode, setScreenMode] = useState<LaptopScreenMode>('wallpaper');
  const [explodeDistance, setExplodeDistance] = useState(0);
  const [showAirflow, setShowAirflow] = useState(defaultThermalMode);
  const [thermalMode, setThermalMode] = useState(defaultThermalMode);
  const [treeOpen, setTreeOpen] = useState(true);
  const [teardownRefOpen, setTeardownRefOpen] = useState(false);
  const [assetInfoOpen, setAssetInfoOpen] = useState(false);
  const [screenshotFeedback, setScreenshotFeedback] = useState(false);
  const [isolatedPart, setIsolatedPart] = useState<LaptopPartId | null>(null);
  const [lightingPreset, setLightingPreset] = useState<LaptopLightingPreset>('studio');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraView, setCameraView] = useState<'front' | 'rear'>('front');
  const [resetKey, setResetKey] = useState(0);
  const loadKey = `${assetManifest?.assetPath || ''}:${resetKey}`;
  const [readyKey, setReadyKey] = useState('');
  const onModelReady = useCallback(() => setReadyKey(loadKey), [loadKey]);
  const posterPath = laptopCatalogRenderPath(laptopId);
  const [zoomCommand, setZoomCommand] = useState<{ dir: 'in' | 'out' | 'reset'; ts: number } | null>(null);

  const portSide = externalPortSide ?? internalPortSide;
  const setPortSide = (side: 'left' | 'right') => {
    setInternalPortSide(side);
    onChangePortSide?.(side);
  };

  const stepIndex = DISASSEMBLY_ORDER.indexOf(disassemblyStep);
  const bottomCoverRemoved = disassemblyStep !== 'assembled';

  useEffect(() => {
    setZoomCommand({ dir: 'reset', ts: Date.now() });
    setDisassemblyStep(defaultStep ?? (defaultInternals ? 'cover' : 'assembled'));
    setExplodeDistance(0);
    setIsolatedPart(null);
    setShowAirflow(defaultThermalMode);
    setThermalMode(defaultThermalMode);
    setAssetInfoOpen(false);
    setCameraView('front');
    setLidOpen(true);
    setScreenMode('wallpaper');
  }, [laptopId, assetManifest?.assetPath, defaultInternals, defaultStep, defaultThermalMode]);

  // Strict no-generic-fallback gate: if this laptop has no dedicated GLB asset, show honest notice + real reference photos
  if (!assetManifest || assetManifest.accuracyStatus === 'unavailable' || !assetManifest.assetPath) {
    return (
      <div className="overflow-hidden bg-[var(--bg-surface)]" data-testid="laptop-3d-unavailable">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Box className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isAr
              ? 'نموذج 3D مخصص غير متوفر لهذا الموديل'
              : 'Dedicated 3D model unavailable for this laptop'}
          </span>
          <span className="font-mono-tech text-[10px]">
            {modelNumber || laptopName || 'SKU'}
          </span>
        </div>
        <div className="p-4">
          <p className="mb-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'تمت إزالة المجسم العام المشترك لضمان دقة المواصفات الهندسية. لا يتوفر مجسم مخصص لهذا الإصدار بعد، لذلك نعرض الصور المرجعية والمواصفات الموثقة فقط.'
              : 'Shared generic chassis fallbacks have been removed for engineering honesty. No dedicated 3D asset exists for this exact model yet, so reference photography and verified documentation are shown instead.'}
          </p>
          <div className="overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--studio-bg)]">
            {fallback}
          </div>
          {serviceManualUrl && (
            <div className="mt-3 flex justify-end">
              <a
                href={serviceManualUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-semibold text-[var(--accent-text)] hover:underline"
              >
                <span>{isAr ? 'دليل الخدمة الرسمي من الشركة المصنّعة' : 'Official Service Manual'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  const captureScreenshot = () => {
    const canvas = hostRef.current?.querySelector('canvas');
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(modelNumber || laptopName || 'laptop').replace(/[^a-zA-Z0-9_-]/g, '_')}-3d.png`;
      a.click();
      setScreenshotFeedback(true);
      window.setTimeout(() => setScreenshotFeedback(false), 1800);
    } catch {
      // ignore tainted canvas errors
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && hostRef.current?.requestFullscreen) {
        await hostRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if fullscreen denied
    }
  };

  const goToStep = (next: DisassemblyStepId) => {
    setDisassemblyStep(next);
    const meta = STEP_LABELS[next];
    onSelectPart(meta.part);
    if (next === 'cooling') setShowAirflow(true);
    if (next === 'assembled') {
      setExplodeDistance(0);
      setIsolatedPart(null);
      setShowAirflow(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setZoomCommand({ dir: 'in', ts: Date.now() });
    } else if (e.key === '-') {
      e.preventDefault();
      setZoomCommand({ dir: 'out', ts: Date.now() });
    } else if (e.key === '0') {
      e.preventDefault();
      onSelectPart(null);
      setIsolatedPart(null);
      setZoomCommand({ dir: 'reset', ts: Date.now() });
    }
  };

  const baseUrl = import.meta.env.BASE_URL;
  const activeMeta = selectedPart ? componentSpecs?.[selectedPart] : undefined;

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={
        isAr
          ? 'ورشة فحص اللابتوب ثلاثي الأبعاد — استخدم + و - للتقريب و 0 لإعادة الضبط'
          : 'Interactive 3D laptop inspection workspace — use +, -, and 0 keys to zoom or reset view'
      }
      className={`outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        isFullscreen ? 'flex h-screen w-screen flex-col bg-[var(--bg-surface)]' : ''
      }`}
    >
      {/* Model Identity & Accuracy Bar (per-model dedicated GLB manifest info) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tech text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">{assetManifest.modelNumber}</span>
          <span className="text-[var(--text-muted)]">·</span>
          <span>{assetManifest.generation}</span>
          <span className="hidden text-[var(--text-muted)] sm:inline">·</span>
          <span className="hidden sm:inline">
            {`${assetManifest.dimensionsMm.width} × ${assetManifest.dimensionsMm.depth} × ${assetManifest.dimensionsMm.heightFront}–${assetManifest.dimensionsMm.heightRear} mm`}
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span>
            {assetManifest.fanCount === 0
              ? isAr ? 'صامت (0 مروحة)' : 'Fanless (0)'
              : assetManifest.fanCount === 3
                ? isAr ? 'Tri-Fan (3 مراوح)' : 'Tri-Fan (3)'
                : isAr ? `${assetManifest.fanCount} مروحة` : `${assetManifest.fanCount} Fan${assetManifest.fanCount === 1 ? '' : 's'}`}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={assetInfoOpen}
          onClick={() => setAssetInfoOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tech text-[9px] font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
        >
          <Info className="h-3 w-3 text-[var(--accent-text)]" aria-hidden="true" />
          <span>
            {assetManifest.accuracyStatus === 'oem_cad_verified'
              ? isAr ? 'CAD رسمي موثق' : 'Verified OEM CAD'
              : isAr ? 'نموذج مرجعي (ليس CAD رسمياً)' : 'Reference-Based Model (Not OEM CAD)'}
          </span>
        </button>
      </div>

      {assetInfoOpen && (
        <div className="space-y-1.5 border-b border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
          <p className="font-medium text-[var(--text-primary)]">
            {isAr ? assetManifest.accuracyDisclosureAr : assetManifest.accuracyDisclosureEn}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
            <span>{`Asset: ${assetManifest.assetPath}`}</span>
            <span>{`Archetype: ${assetManifest.archetype}`}</span>
            <span>{`Geometry: ${assetManifest.vertexCount.toLocaleString()} verts / ${assetManifest.triangleCount.toLocaleString()} tris`}</span>
            <span>{`Size: ${(assetManifest.fileSizeBytes / 1024).toFixed(1)} KB`}</span>
            <span>{`SHA-256: ${assetManifest.assetSha256?.slice(0, 12)}…`}</span>
          </div>
          <p className="text-[10px] text-[var(--text-muted)]">
            {`${assetManifest.source} · ${assetManifest.license} · Verified ${assetManifest.verifiedDate}`}
          </p>
        </div>
      )}

      {/* Compact Row 1: Studio Toolbar (Mode, Explode Slider, Airflow, Lighting, Camera) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {defaultInternals && (
            <>
              <div className="flex items-center gap-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1">
                <label htmlFor="laptop-explode-slider" className="font-mono-tech text-[10px] font-medium text-[var(--text-secondary)]">
                  {isAr ? 'التفكيك' : 'Explode'}
                </label>
                <input
                  id="laptop-explode-slider"
                  name="explodeDistance"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(explodeDistance * 100)}
                  onChange={(e) => setExplodeDistance(Number(e.target.value) / 100)}
                  className="h-1.5 w-20 cursor-pointer accent-[var(--accent)] sm:w-28"
                />
                <span className="w-8 text-end font-mono-tech text-[10px] font-semibold text-[var(--text-primary)]">
                  {Math.round(explodeDistance * 100)}%
                </span>
              </div>
              <button
                type="button"
                aria-pressed={explodeDistance > 0.5}
                onClick={() => setExplodeDistance((v) => (v > 0.5 ? 0 : 0.85))}
                className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 font-mono-tech text-[10px] font-medium transition ${
                  explodeDistance > 0.5
                    ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>{explodeDistance > 0.5 ? (isAr ? 'تجميع' : 'Assemble') : (isAr ? 'تفكيك' : 'Explode')}</span>
              </button>
              <button
                type="button"
                aria-pressed={thermalMode}
                onClick={() => {
                  const next = !thermalMode;
                  setThermalMode(next);
                  setShowAirflow(next);
                  if (next) onSelectPart('cooling');
                }}
                className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[10px] font-medium transition ${
                  thermalMode
                    ? 'border-orange-500/60 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                <Flame className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'حراري' : 'Thermal'}</span>
              </button>
              <button
                type="button"
                aria-pressed={showAirflow}
                onClick={() => setShowAirflow((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[10px] font-medium transition ${
                  showAirflow
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                <Wind className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'الهواء' : 'Airflow'}</span>
              </button>
              <button
                type="button"
                aria-pressed={treeOpen}
                onClick={() => setTreeOpen((v) => !v)}
                title={isAr ? 'إظهار/إخفاء قائمة القطع' : 'Toggle component tree'}
                className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[10px] font-medium transition ${
                  treeOpen
                    ? 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                    : 'border-[var(--hairline)] text-[var(--text-muted)]'
                }`}
              >
                <PanelLeft className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">{isAr ? 'القائمة' : 'Parts'}</span>
              </button>
              <button
                type="button"
                aria-pressed={teardownRefOpen}
                onClick={() => setTeardownRefOpen((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[10px] font-medium transition ${
                  teardownRefOpen
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                <span>{isAr ? 'مرجع التفكيك' : 'Teardown Ref'}</span>
              </button>
              <button
                type="button"
                aria-pressed={lidOpen}
                onClick={() => setLidOpen((v) => !v)}
                className="inline-flex h-8 items-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 font-mono-tech text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                {lidOpen ? (isAr ? 'إغلاق الشاشة' : 'Close Lid') : (isAr ? 'فتح الشاشة' : 'Open Lid')}
              </button>
            </>
          )}
          {!defaultInternals && (
            <div className="flex flex-wrap items-center gap-1">
              <div className="me-1 inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
                {(['front', 'rear'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={cameraView === v && !selectedPart}
                    onClick={() => {
                      onSelectPart(null);
                      setCameraView(v);
                    }}
                    className={`h-7 px-2 font-mono-tech text-[10px] font-medium transition ${
                      cameraView === v && !selectedPart ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {v === 'front' ? (isAr ? 'أمامي' : 'Front') : (isAr ? 'خلفي' : 'Rear')}
                  </button>
                ))}
              </div>
              {(['display', 'keyboard', 'ports', 'cooling'] as LaptopPartId[])
                .filter((id) => verifiedHotspots.includes(id))
                .map((id) => {
                  const arLabels: Record<string, string> = {
                    display: 'الشاشة',
                    keyboard: 'الكيبورد',
                    ports: 'المنافذ',
                    cooling: 'التبريد',
                  };
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selectedPart === id}
                      onClick={() => onSelectPart(selectedPart === id ? null : id)}
                      className={`h-8 rounded-md px-2.5 font-mono-tech text-[10px] font-medium capitalize transition ${
                        selectedPart === id
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      {isAr ? (arLabels[id] ?? id) : id}
                    </button>
                  );
                })}
              {selectedPart === 'ports' && (
                <div className="ms-1 inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
                  {(['left', 'right'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      aria-pressed={portSide === side}
                      onClick={() => setPortSide(side)}
                      className={`h-7 px-2 font-mono-tech text-[10px] font-medium ${
                        portSide === side ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {side === 'left' ? (isAr ? 'يسار' : 'Left') : (isAr ? 'يمين' : 'Right')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right utility controls */}
        <div className="flex flex-wrap items-center gap-1">
          {selectedPart && defaultInternals && (
            <button
              type="button"
              aria-pressed={Boolean(isolatedPart)}
              onClick={() => setIsolatedPart((cur) => (cur ? null : selectedPart))}
              className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 font-mono-tech text-[10px] font-medium transition ${
                isolatedPart
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              <Focus className="h-3 w-3" aria-hidden="true" />
              <span>{isolatedPart ? (isAr ? 'إظهار الكل' : 'Show All') : (isAr ? 'عزل' : 'Isolate')}</span>
            </button>
          )}
          <div role="group" aria-label={isAr ? 'إضاءة الاستوديو' : 'Studio lighting'} className="inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
            {([
              { id: 'studio' as const, en: 'Studio', ar: 'استوديو' },
              { id: 'warm' as const, en: 'Warm', ar: 'دافئ' },
              { id: 'technical' as const, en: 'Tech', ar: 'تقني' },
            ]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={lightingPreset === opt.id}
                onClick={() => setLightingPreset(opt.id)}
                className={`h-8 px-2 font-mono-tech text-[10px] font-medium transition ${
                  lightingPreset === opt.id ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.id === 'studio' && <Sun className="me-1 inline h-2.5 w-2.5" aria-hidden="true" />}
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'in', ts: Date.now() })}
            aria-label={isAr ? 'تكبير' : 'Zoom in'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'out', ts: Date.now() })}
            aria-label={isAr ? 'تصغير' : 'Zoom out'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectPart(null);
              setIsolatedPart(null);
              setZoomCommand({ dir: 'reset', ts: Date.now() });
            }}
            aria-label={isAr ? 'إعادة ضبط المنظور' : 'Reset view'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 font-mono-tech text-[10px] font-medium ${
              showHotspots
                ? 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                : 'border-[var(--hairline)] text-[var(--text-muted)]'
            }`}
          >
            {showHotspots ? <MapPin className="h-3 w-3" aria-hidden="true" /> : <Eye className="h-3 w-3" aria-hidden="true" />}
            <span>{isAr ? 'نقاط' : 'Pins'}</span>
          </button>
          <button
            type="button"
            onClick={captureScreenshot}
            aria-label={isAr ? 'حفظ لقطة شاشة' : 'Capture PNG screenshot'}
            title={screenshotFeedback ? (isAr ? 'تم الحفظ!' : 'Saved PNG!') : (isAr ? 'حفظ صورة PNG' : 'Capture PNG')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {onToggleExpandWorkspace && (
            <button
              type="button"
              aria-pressed={expandedWorkspace}
              onClick={onToggleExpandWorkspace}
              className={`inline-flex h-8 items-center rounded-md border px-2 text-[10px] font-medium transition ${
                expandedWorkspace
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
              }`}
            >
              {expandedWorkspace ? (isAr ? 'إظهار المواصفات' : 'Show Specs') : (isAr ? 'توسيع العرض' : 'Expand')}
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Compact Row 2: Guided Disassembly Stepper (in Internals / Disassembly mode) */}
      {defaultInternals && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-1 overflow-x-auto">
            {DISASSEMBLY_ORDER.map((stepId) => {
              const active = disassemblyStep === stepId;
              return (
                <button
                  key={stepId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => goToStep(stepId)}
                  className={`whitespace-nowrap rounded-md px-2 py-1 font-mono-tech text-[10px] font-medium transition ${
                    active
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isAr ? STEP_LABELS[stepId].ar : STEP_LABELS[stepId].en}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={stepIndex <= 0}
              onClick={() => goToStep(DISASSEMBLY_ORDER[Math.max(0, stepIndex - 1)])}
              aria-label={isAr ? 'الخطوة السابقة' : 'Previous step'}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={stepIndex >= DISASSEMBLY_ORDER.length - 1}
              onClick={() => goToStep(DISASSEMBLY_ORDER[Math.min(DISASSEMBLY_ORDER.length - 1, stepIndex + 1)])}
              aria-label={isAr ? 'الخطوة التالية' : 'Next step'}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goToStep('assembled')}
              className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-1 font-mono-tech text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {isAr ? 'إعادة التجميع' : 'Reassemble'}
            </button>
          </div>
        </div>
      )}

      {/* Thermal Mode Honest Banner */}
      {defaultInternals && thermalMode && (
        <div className="flex items-start gap-2 border-b border-orange-500/30 bg-orange-500/10 px-3 py-2 text-[11px] text-orange-700 dark:text-orange-300">
          <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p className="leading-snug">
            {isAr
              ? `وضع الفحص الحراري (${internalLayout?.fanCount ?? fanCount} مروحة · ${internalLayout?.exhaustVents ?? 1} مخارج · ${internalLayout?.heatpipeCount ?? 2} أنابيب): حركة الهواء توضيحية فقط وليست محاكاة أو قياس درجات حرارة.`
              : `Thermal inspection (${internalLayout?.fanCount ?? fanCount} fan${(internalLayout?.fanCount ?? fanCount) === 1 ? '' : 's'} · ${internalLayout?.exhaustVents ?? 1} vent${(internalLayout?.exhaustVents ?? 1) === 1 ? '' : 's'} · ${internalLayout?.heatpipeCount ?? 2} heatpipes): Illustrative airflow only — not a measured thermal simulation (zero fabricated °C values).`}
          </p>
        </div>
      )}

      {/* Model-Specific Safety & Disassembly Progress Notice */}
      {defaultInternals && stepIndex >= 1 && (
        <div className="space-y-1 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-[11px] text-[var(--status-warning)]">
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isAr ? `الخطوة ${stepIndex + 1} من ${DISASSEMBLY_ORDER.length}` : `Step ${stepIndex + 1} of ${DISASSEMBLY_ORDER.length}`}</span>
            </span>
            <span>{isAr ? `${internalLayout?.bottomScrewCount ?? 8} مسامير سفلية` : `${internalLayout?.bottomScrewCount ?? 8} base screws`}</span>
          </div>
          {internalLayout && (
            <p className="leading-snug text-[var(--text-primary)]/85">
              {isAr ? internalLayout.disassemblyNoteAr : internalLayout.disassemblyNoteEn}
            </p>
          )}
          <div className="h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${Math.round(((stepIndex + 1) / DISASSEMBLY_ORDER.length) * 100)}%` }}
            />
          </div>
          <p className="text-[10px] font-medium text-amber-950/85 dark:text-amber-200/90">
            {isAr
              ? 'محاكاة تعليمية ثلاثية الأبعاد — ليست تعليمات صيانة معتمدة من الشركة المصنّعة. راجع دليل الخدمة الرسمي قبل فتح الجهاز.'
              : 'Educational 3D visualization — not manufacturer-approved repair instructions. Consult the official Service Manual before servicing.'}
          </p>
        </div>
      )}

      {!defaultInternals && <div role="group" aria-label={isAr ? 'معاينة الشاشة' : 'Screen preview'} className="flex flex-wrap items-center gap-1.5 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-3 py-2">
        <span className="me-1 text-xs font-medium text-[var(--text-secondary)]">{isAr ? 'الشاشة' : 'Display'}</span>
        {([
          ['wallpaper', 'Wallpaper', 'خلفية'],
          ['specs', 'Specifications', 'المواصفات'],
          ['test', 'Color bars', 'ألوان الاختبار'],
          ['off', 'Screen off', 'إطفاء الشاشة'],
        ] as const).map(([mode,en,ar]) => <button key={mode} type="button" aria-pressed={screenMode === mode} onClick={() => setScreenMode(mode)} className="min-h-11 rounded-md border border-[var(--hairline-strong)] px-2.5 text-xs aria-pressed:border-[var(--accent)] aria-pressed:bg-[var(--bg-elevated)] aria-pressed:text-[var(--accent-text)]" title={mode==='test'?(isAr?'عرض توضيحي وليس اختبارًا معايرًا':'Illustrative bars, not a calibrated test'):undefined}>{isAr?ar:en}</button>)}
        <button type="button" aria-pressed={!lidOpen} onClick={() => { if (lidOpen) { onSelectPart(null); setCameraView('front'); } setLidOpen(v=>!v); }} className="min-h-11 rounded-md border border-[var(--hairline-strong)] px-2.5 text-xs">{lidOpen?(isAr?'إغلاق الغطاء':'Close lid'):(isAr?'فتح الغطاء':'Open lid')}</button>
      </div>}

      {/* Main Workspace Grid: Collapsible Component Tree + Large 3D Viewport */}
      <div className={`grid ${defaultInternals && treeOpen ? 'lg:grid-cols-[200px_1fr]' : 'grid-cols-1'} ${isFullscreen ? 'min-h-0 flex-1' : ''}`}>
        {defaultInternals && treeOpen && (
          <aside
            aria-label={isAr ? 'شجرة مكونات الجهاز' : 'Component navigation tree'}
            className="max-h-[210px] overflow-y-auto border-b border-[var(--hairline)] bg-[var(--bg-surface)] p-2.5 lg:max-h-[540px] lg:border-b-0 lg:border-e"
          >
            {laptopName && (
              <div className="mb-2 border-b border-[var(--hairline)] pb-2">
                <p className="truncate font-display text-xs font-bold text-[var(--text-primary)]">{laptopName}</p>
                {modelNumber && <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">{modelNumber}</p>}
              </div>
            )}
            <div className="space-y-3">
              {COMPONENT_TREE.map((group) => (
                <div key={group.groupEn}>
                  <p className="mb-1 px-1.5 font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {isAr ? group.groupAr : group.groupEn}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = selectedPart === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectPart(active ? null : item.id)}
                          className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-start text-[11px] font-medium transition ${
                            active
                              ? 'bg-[var(--accent)] text-white'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{isAr ? item.ar : item.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Large 3D Viewport + SVG Leader Lines + Collision-Free Pins */}
        <div className={`relative ${isFullscreen ? 'min-h-0 flex-1' : ''}`}>
          <SceneContainer
            renderOnDemand={!defaultInternals && !thermalMode && !showAirflow}
            transparent
            fov={35}
            resetKey={resetKey}
            onRetry={() => setResetKey((k) => k + 1)}
            className={isFullscreen ? 'h-full w-full' : 'h-[400px] w-full sm:h-[460px]'}
            cameraPosition={[3.15, 2.05, 3.85]}
            ariaLabel="Interactive 3D Laptop Disassembly Stage"
            fallback={fallback}
            loadingOverlay={readyKey !== loadKey ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--studio-bg)]">
                {posterPath ? <img src={import.meta.env.BASE_URL + posterPath} alt={laptopName || modelNumber || 'Laptop'} className="max-h-[85%] w-full object-contain" /> : fallback}
                <span role="status" className="text-xs text-[var(--text-secondary)]">{isAr ? 'جاري تحميل المجسم…' : 'Loading 3D model…'}</span>
              </div>
            ) : undefined}
          >
            <LaptopDiagnosticScene
              assetManifest={assetManifest}
              onReady={onModelReady}
              internalLayout={internalLayout}
              thermalMode={thermalMode}
              selectedPart={selectedPart}
              onSelectPart={(p) => onSelectPart(p)}
              showHotspots={showHotspots}
              openInternals={defaultInternals}
              disassemblyStep={disassemblyStep}
              bottomCoverRemoved={bottomCoverRemoved}
              lidOpen={lidOpen}
              explodeDistance={explodeDistance}
              isolatedPart={isolatedPart}
              lightingPreset={lightingPreset}
              screenMode={screenMode}
              showAirflow={showAirflow}
              portSide={portSide}
              cameraViewOverride={cameraView}
              verifiedHotspots={verifiedHotspots}
              zoomCommand={zoomCommand}
              hotspotButtonsRef={hotspotButtonsRef}
              leaderLinesRef={leaderLinesRef}
              anchorDotsRef={anchorDotsRef}
            />
          </SceneContainer>

          {/* SVG Leader Lines Layer */}
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-hidden" aria-hidden="true">
            {LAPTOP_HOTSPOTS.map((h) => (
              <g key={h.id}>
                <line
                  ref={(el) => {
                    leaderLinesRef.current[h.id] = el;
                  }}
                  stroke={selectedPart === h.id ? 'var(--accent)' : 'var(--text-secondary)'}
                  strokeWidth={selectedPart === h.id ? 1.5 : 1}
                  strokeDasharray={selectedPart === h.id ? undefined : '2 2'}
                  style={{ opacity: 0 }}
                />
                <circle
                  ref={(el) => {
                    anchorDotsRef.current[h.id] = el;
                  }}
                  r={3}
                  fill={selectedPart === h.id ? 'var(--accent)' : 'var(--text-primary)'}
                  style={{ opacity: 0 }}
                />
              </g>
            ))}
          </svg>

          {/* Collision-Free Projected React Hotspot Pills */}
          <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {LAPTOP_HOTSPOTS.map((h) => {
              const active = selectedPart === h.id;
              return (
                <button
                  key={h.id}
                  ref={(el) => {
                    hotspotButtonsRef.current[h.id] = el;
                  }}
                  type="button"
                  aria-pressed={active}
                  tabIndex={-1}
                  onClick={() => onSelectPart(h.id)}
                  style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
                  className={`absolute flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold shadow-sm backdrop-blur-md transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[var(--accent)]'}`} />
                  {isAr ? h.labelAr : h.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Real Teardown Photography & Official Service Manual Reference Drawer */}
      {defaultInternals && teardownRefOpen && (() => {
        const teardownPhotos = (gallery ?? []).filter(
          (g) => g.angle === 'internals' || g.angle === 'cooling' || g.angle === 'bottom',
        );
        return (
          <div className="space-y-3 border-t border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                  {isAr ? 'مرجع التفكيك الحقيقي ووثائق الصيانة' : 'Real Teardown & Service Documentation'}
                </p>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {`${laptopName || 'Laptop'} ${modelNumber ? `(${modelNumber})` : ''}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeardownRefOpen(false)}
                className="rounded-md border border-[var(--hairline-strong)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
            {teardownPhotos.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {teardownPhotos.map((p) => (
                  <figure key={`${p.angle}-${p.url}`} className="overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)]">
                    <img src={p.url.startsWith('http') ? p.url : `${baseUrl}${p.url.replace(/^\//, '')}`} alt={isAr ? p.captionAr : p.captionEn} className="h-44 w-full object-cover" />
                    <figcaption className="px-2.5 py-1.5 text-[10px] text-[var(--text-muted)]">
                      {`${isAr ? p.captionAr : p.captionEn}${p.sourceName ? ` · ${p.sourceName}` : ''}`}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-xs text-amber-950 dark:text-amber-200">
                {isAr
                  ? 'صورة التفكيك الحقيقية لنفس رقم SKU غير متوفرة محلياً بعد — يمكن رفع صورة موثقة من لوحة الإدارة (/admin). لا نعرض صورة جهاز مختلف كمرجع بديل.'
                  : 'Verified SKU teardown photograph pending upload via /admin. No unrelated laptop teardown image is substituted.'}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
              <span>
                {`${isAr ? 'المسامير:' : 'Screws:'} ${internalLayout?.bottomScrewCount ?? 'Verify'} · ${isAr ? 'التخزين:' : 'SSD:'} ${ssdFormFactor} · ${isAr ? 'الرام:' : 'RAM:'} ${ramSoldered ? (isAr ? 'ملحومة' : 'Soldered') : (isAr ? 'SO-DIMM قابلة للترقية' : 'Socketed SO-DIMM')}`}
              </span>
              {serviceManualUrl && (
                <a
                  href={serviceManualUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono-tech text-[10px] font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>{isAr ? 'دليل الخدمة الرسمي' : 'Official Service Manual'}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        );
      })()}

      {/* Contextual Component Information Drawer (Real Ref Photo + Verified Spec + Function + Upgradeability) */}
      {selectedPart && activeMeta && defaultInternals && (
        <div className="border-t border-[var(--hairline-strong)] bg-[var(--bg-elevated)] p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            {activeMeta.referenceImage && (
              <div className="w-full shrink-0 overflow-hidden rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] sm:w-36">
                <img
                  src={`${baseUrl}${activeMeta.referenceImage}`}
                  alt={isAr ? activeMeta.titleAr : activeMeta.titleEn}
                  className="h-24 w-full object-cover"
                />
                <p className="bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-tech text-[8px] text-[var(--text-muted)]">
                  {isAr ? 'صورة مرجعية للقطعة' : 'Reference part photo'}
                </p>
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono-tech text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                    {isAr ? activeMeta.titleAr : activeMeta.titleEn}
                  </p>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{activeMeta.specText}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPart(null);
                    setIsolatedPart(null);
                  }}
                  aria-label={isAr ? 'إغلاق التفاصيل' : 'Close inspector'}
                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{isAr ? 'الوظيفة: ' : 'Function: '}</strong>
                {isAr ? activeMeta.functionAr : activeMeta.functionEn}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{isAr ? 'الترقية والتوافق: ' : 'Upgradeability: '}</strong>
                {isAr ? activeMeta.upgradeAr : activeMeta.upgradeEn}
              </p>
              {(activeMeta.warningEn || activeMeta.warningAr) && (
                <p className="flex items-start gap-1.5 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1.5 text-[11px] text-[var(--status-warning)]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isAr ? activeMeta.warningAr || activeMeta.warningEn : activeMeta.warningEn}</span>
                </p>
              )}
              {serviceManualUrl && (
                <a
                  href={serviceManualUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-0.5 font-mono-tech text-[10px] font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>{isAr ? 'دليل الخدمة الرسمي من الشركة المصنّعة' : 'Official Manufacturer Service Manual'}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


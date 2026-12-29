import { RGB_PRESETS } from '@emadcoder/shared/hardware';
import { Focus, Loader2, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore.js';
import {
  HOTSPOT_LABELS,
  HardwareShowroomScene,
  type CameraPresetId,
  type RigComponentId,
} from './HardwareShowroomScene.js';
import { SceneContainer } from './SceneContainer.js';
import { HARDWARE_MODELS, preloadHardwareGLTF } from './hardwareLoader.js';

export interface Hardware3DShowroomProps {
  isAr?: boolean;
  activeBuildName?: string;
  isEditedCopy?: boolean;
  isLoadingBuild?: boolean;
  selectedPartModelName?: string;
  selectedPartFidelity?: 'exact_licensed' | 'dimension_approximation';
  isolatedPart?: RigComponentId | null;
  onToggleIsolatePart?: () => void;
  onRetry3D?: () => void;
  resetKey?: number;
  exploded: boolean;
  onToggleExploded?: () => void;
  glassRemoved: boolean;
  onToggleGlass?: () => void;
  showHotspots: boolean;
  onToggleHotspots?: () => void;
  selectedPart: RigComponentId;
  onSelectPart: (part: RigComponentId) => void;
  cameraPreset: CameraPresetId;
  onChangeCameraPreset?: (preset: CameraPresetId) => void;
  rgbColor: string;
  onChangeRgbColor?: (color: string) => void;
  rgbMode: 'static' | 'breathing' | 'off';
  onChangeRgbMode?: (mode: 'static' | 'breathing' | 'off') => void;
  rgbBrightness: number;
  onChangeRgbBrightness?: (value: number) => void;
  gpuVariant: 'fe' | 'trio';
  gpuModelPath?: string;
  gpuLengthMm?: number;
  coolerVariant: 'air' | 'aio';
  radiatorMm?: number;
  ramModules?: number;
  hasHdd?: boolean;
  fanCount?: number;
  isCompactCase?: boolean;
  swapKey?: string;
  chassisTone: 'dark' | 'white' | 'graphite';
  fidelitySummary?: { exactCount: number; approxCount: number };
  fallback: ReactNode;
}

const CAMERA_BUTTONS: Array<{ id: Exclude<CameraPresetId, 'closeup'>; en: string; ar: string }> = [
  { id: 'hero', en: '3/4 View', ar: 'ثلاثي' },
  { id: 'front', en: 'Front', ar: 'أمامي' },
  { id: 'side', en: 'Internal', ar: 'داخلي' },
  { id: 'rear', en: 'Rear', ar: 'خلفي' },
  { id: 'top', en: 'Top', ar: 'علوي' },
];

export default function Hardware3DShowroom(props: Hardware3DShowroomProps) {
  const { qualityPreset, setQualityPreset, triggerHardwareCameraReset } = useAppStore();
  const hostRef = useRef<HTMLDivElement>(null);
  const hotspotButtonsRef = useRef<Partial<Record<RigComponentId, HTMLButtonElement | null>>>({});
  const leaderLinesRef = useRef<Partial<Record<RigComponentId, SVGLineElement | null>>>({});
  const anchorDotsRef = useRef<Partial<Record<RigComponentId, SVGCircleElement | null>>>({});
  const [explodeSlider, setExplodeSlider] = useState(props.exploded ? 1 : 0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const models: Record<RigComponentId, string> = {
      case: HARDWARE_MODELS.caseMeshify,
      motherboard: HARDWARE_MODELS.motherboardStrix,
      cpu: HARDWARE_MODELS.cpuProcessor,
      gpu: props.gpuVariant === 'trio' ? HARDWARE_MODELS.gpuTrio : HARDWARE_MODELS.gpuFe,
      ram: HARDWARE_MODELS.ramVengeance,
      storage: HARDWARE_MODELS.ssd990Pro,
      psu: HARDWARE_MODELS.psuAtx,
      cooling: props.coolerVariant === 'aio' ? HARDWARE_MODELS.coolerAio : HARDWARE_MODELS.coolerAir,
    };
    if (props.isolatedPart) preloadHardwareGLTF(models[props.isolatedPart]);
    else Object.values(models).forEach(preloadHardwareGLTF);
  }, [props.gpuVariant, props.coolerVariant, props.isolatedPart]);

  useEffect(() => {
    setExplodeSlider(props.exploded ? 1 : 0);
  }, [props.exploded]);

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

  const isAr = Boolean(props.isAr);

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === '0') {
          e.preventDefault();
          props.onChangeCameraPreset?.('hero');
          triggerHardwareCameraReset();
        }
      }}
      className={`overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
        isFullscreen ? 'flex h-screen w-screen flex-col rounded-none' : ''
      }`}
    >
      {/* Active Build & Part Status Bar */}
      {(props.activeBuildName || props.selectedPartModelName) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="truncate font-display font-bold text-[var(--text-primary)]">
              {props.activeBuildName || (isAr ? 'التجميعة الحالية' : 'Active Build')}
            </span>
            {props.isEditedCopy && (
              <span className="rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--status-warning)]">
                {isAr ? 'نسخة معدّلة' : 'Edited copy'}
              </span>
            )}
            {props.isLoadingBuild && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--accent-text)]">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                <span>{isAr ? 'جاري تحديث المجسم...' : 'Loading build assets...'}</span>
              </span>
            )}
          </div>

          {props.selectedPartModelName && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono-tech uppercase text-[var(--text-muted)]">
                {props.selectedPart}:
              </span>
              <span dir="ltr" className="font-medium text-[var(--text-primary)]">
                {props.selectedPartModelName}
              </span>
              {props.selectedPartFidelity && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold ${
                    props.selectedPartFidelity === 'exact_licensed'
                      ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                      : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                  }`}
                >
                  {props.selectedPartFidelity === 'exact_licensed'
                    ? isAr ? 'مجسم 3D مرخّص' : 'Licensed GLB'
                    : isAr ? 'نموذج تقريبي' : 'Dimension proxy'}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Top Camera & Panel Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {CAMERA_BUTTONS.map((btn) => {
            const active = props.cameraPreset === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => props.onChangeCameraPreset?.(btn.id)}
                className={`rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                }`}
              >
                {isAr ? btn.ar : btn.en}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              props.onChangeCameraPreset?.('hero');
              triggerHardwareCameraReset();
            }}
            aria-label={isAr ? 'إعادة ضبط الكاميرا' : 'Reset camera'}
            title={isAr ? 'إعادة ضبط الكاميرا (0)' : 'Reset camera (0)'}
            className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {props.onToggleIsolatePart && (
            <button
              type="button"
              aria-pressed={Boolean(props.isolatedPart)}
              onClick={props.onToggleIsolatePart}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                props.isolatedPart
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              <Focus className="h-3 w-3" aria-hidden="true" />
              <span>{props.isolatedPart ? (isAr ? 'إظهار الكل' : 'Show All') : (isAr ? 'عزل القطعة' : 'Isolate')}</span>
            </button>
          )}
          {props.onToggleGlass && (
            <button
              type="button"
              aria-pressed={props.glassRemoved}
              onClick={props.onToggleGlass}
              className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono-tech text-[10px] font-medium hover:border-[var(--accent)]"
            >
              {props.glassRemoved ? (isAr ? 'إغلاق الزجاج' : 'Close Glass') : (isAr ? 'فتح الزجاج' : 'Open Glass')}
            </button>
          )}
          {props.onToggleExploded && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-0.5">
              <label htmlFor="pc-explode-slider" className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                {isAr ? 'تفكيك' : 'Explode'}
              </label>
              <input
                id="pc-explode-slider"
                name="pcExplodeDistance"
                type="range"
                min={0}
                max={100}
                value={Math.round(explodeSlider * 100)}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  setExplodeSlider(val);
                  if (val > 0.5 && !props.exploded) props.onToggleExploded?.();
                  else if (val === 0 && props.exploded) props.onToggleExploded?.();
                }}
                className="h-1.5 w-16 cursor-pointer accent-[var(--accent)]"
              />
              <span className="w-7 text-end font-mono-tech text-[9px] font-semibold text-[var(--text-primary)]">
                {Math.round(explodeSlider * 100)}%
              </span>
            </div>
          )}
          {props.onToggleHotspots && (
            <button
              type="button"
              aria-pressed={props.showHotspots}
              onClick={props.onToggleHotspots}
              className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono-tech text-[10px] font-medium hover:border-[var(--accent)]"
            >
              {props.showHotspots ? (isAr ? 'إخفاء النقاط' : 'Hide Pins') : (isAr ? 'إظهار النقاط' : 'Show Pins')}
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
            className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* 3D PBR Stage (neutral studio cyclorama + native React projected pins) */}
      <div
        className={`relative ${isFullscreen ? 'min-h-0 flex-1' : ''}`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 68%, var(--studio-bg-edge) 100%)',
        }}
      >
        <SceneContainer
          preferPerformance
          transparent
          fov={35}
          resetKey={props.resetKey}
          onRetry={props.onRetry3D}
          cameraPosition={[2.55, 1.48, 3.05]}
          className={isFullscreen ? 'h-full w-full rounded-none border-0' : 'h-[360px] w-full rounded-none border-0 sm:h-[420px] lg:h-[460px]'}
          ariaLabel="Interactive 3D PC Hardware Configurator"
          fallback={props.fallback}
        >
          <HardwareShowroomScene
            exploded={props.exploded}
            explodeDistance={explodeSlider}
            glassRemoved={props.glassRemoved}
            showHotspots={props.showHotspots}
            selectedPart={props.selectedPart}
            onSelectPart={props.onSelectPart}
            cameraPreset={props.cameraPreset}
            rgbColor={props.rgbColor}
            rgbMode={props.rgbMode}
            rgbBrightness={props.rgbBrightness}
            gpuVariant={props.gpuVariant}
            gpuModelPath={props.gpuModelPath}
            gpuLengthMm={props.gpuLengthMm}
            coolerVariant={props.coolerVariant}
            radiatorMm={props.radiatorMm}
            ramModules={props.ramModules}
            hasHdd={props.hasHdd}
            fanCount={props.fanCount}
            isCompactCase={props.isCompactCase}
            swapKey={props.swapKey}
            chassisTone={props.chassisTone}
            isolatedPart={props.isolatedPart}
            hotspotButtonsRef={hotspotButtonsRef}
            leaderLinesRef={leaderLinesRef}
            anchorDotsRef={anchorDotsRef}
          />
        </SceneContainer>

        {/* SVG Leader Lines */}
        <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-hidden" aria-hidden="true">
          {HOTSPOT_LABELS.map((h) => (
            <g key={h.id}>
              <line
                ref={(el) => {
                  leaderLinesRef.current[h.id] = el;
                }}
                stroke={props.selectedPart === h.id ? 'var(--accent)' : 'var(--text-secondary)'}
                strokeWidth={props.selectedPart === h.id ? 1.4 : 1}
                strokeDasharray="2 2"
                style={{ opacity: 0 }}
              />
              <circle
                ref={(el) => {
                  anchorDotsRef.current[h.id] = el;
                }}
                r={2.8}
                fill={props.selectedPart === h.id ? 'var(--accent)' : 'var(--text-primary)'}
                style={{ opacity: 0 }}
              />
            </g>
          ))}
        </svg>

        {/* Native React projected hotspot overlay */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {HOTSPOT_LABELS.map((h) => {
            const active = props.selectedPart === h.id;
            const visible = props.showHotspots && (!props.isolatedPart || props.isolatedPart === h.id);
            return (
              <button
                key={h.id}
                ref={(el) => {
                  hotspotButtonsRef.current[h.id] = el;
                }}
                type="button"
                tabIndex={visible ? 0 : -1}
                aria-hidden={!visible}
                onClick={() => props.onSelectPart(h.id)}
                style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
                className={`absolute flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold shadow-sm backdrop-blur-md transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-md'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[var(--accent)]'}`} />
                {isAr ? h.labelAr : h.label}
              </button>
            );
          })}
        </div>

        {/* Transient build loading overlay */}
        {props.isLoadingBuild && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--bg-surface)]/95 px-3 py-1 font-mono-tech text-[11px] font-medium text-[var(--text-primary)] shadow-sm">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-text)]" aria-hidden="true" />
              <span>{isAr ? 'جاري تحميل قطع التجميعة...' : 'Syncing build geometry...'}</span>
            </span>
          </div>
        )}
      </div>

      {/* RGB Studio & Honest Model Fidelity Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tech uppercase text-[var(--text-muted)]">RGB</span>
          {props.onChangeRgbMode && (
            <button
              type="button"
              aria-pressed={props.rgbMode === 'off'}
              onClick={() => props.onChangeRgbMode?.(props.rgbMode === 'off' ? 'static' : 'off')}
              className={`rounded border px-1.5 py-0.5 font-mono-tech text-[10px] font-medium transition ${
                props.rgbMode === 'off'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
              }`}
            >
              {props.rgbMode === 'off' ? (isAr ? 'إضاءة: إيقاف' : 'RGB Off') : (isAr ? 'إطفاء' : 'Turn Off')}
            </button>
          )}
          {RGB_PRESETS.slice(0, 5).map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={isAr ? preset.labelAr : preset.labelEn}
              aria-label={isAr ? preset.labelAr : preset.labelEn}
              onClick={() => {
                props.onChangeRgbColor?.(preset.color);
                props.onChangeRgbMode?.(preset.mode);
                props.onChangeRgbBrightness?.(preset.brightness);
              }}
              className="h-4 w-4 rounded-full border border-[var(--hairline-strong)] transition hover:scale-110"
              style={{ backgroundColor: preset.color }}
            />
          ))}
          {props.onChangeRgbColor && (
            <input
              id="hw-rgb-color"
              name="rgbColor"
              type="color"
              aria-label="Custom RGB color"
              value={props.rgbColor}
              onChange={(e) => {
                props.onChangeRgbColor?.(e.target.value);
                if (props.rgbMode === 'off') props.onChangeRgbMode?.('static');
              }}
              className="h-5 w-6 cursor-pointer rounded border border-[var(--hairline-strong)] bg-transparent p-0"
            />
          )}
          {props.onChangeRgbMode && (
            <select
              id="hw-rgb-mode"
              name="rgbMode"
              aria-label="RGB lighting mode"
              value={props.rgbMode}
              onChange={(e) => props.onChangeRgbMode?.(e.target.value as 'static' | 'breathing' | 'off')}
              className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-1.5 py-0.5 font-mono-tech text-[10px]"
            >
              <option value="static">{isAr ? 'ثابت' : 'Static'}</option>
              <option value="breathing">{isAr ? 'متنفس' : 'Breathing'}</option>
              <option value="off">{isAr ? 'إيقاف' : 'Off'}</option>
            </select>
          )}
          {props.onChangeRgbBrightness && (
            <input
              id="hw-rgb-brightness"
              name="rgbBrightness"
              type="range"
              aria-label="RGB brightness"
              min={0.1}
              max={1}
              step={0.05}
              value={props.rgbBrightness}
              onChange={(e) => props.onChangeRgbBrightness?.(Number(e.target.value))}
              className="w-16 accent-[var(--accent)]"
            />
          )}
          <select
            id="hw-3d-quality"
            name="qualityTier"
            aria-label={isAr ? 'جودة الرسوميات 3D' : '3D graphics quality'}
            value={qualityPreset === 'low' ? 'performance' : qualityPreset === 'high' ? 'ultra' : qualityPreset === 'auto' ? 'performance' : qualityPreset}
            onChange={(e) => setQualityPreset(e.target.value as 'performance' | 'balanced' | 'ultra')}
            className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-1.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-primary)]"
          >
            <option value="performance">{isAr ? 'أداء' : 'Performance'}</option>
            <option value="balanced">{isAr ? 'متوازن' : 'Balanced'}</option>
            <option value="ultra">{isAr ? 'فائق' : 'Ultra'}</option>
          </select>
        </div>

        <p className="font-mono-tech text-[var(--text-muted)]">
          {props.fidelitySummary
            ? isAr
              ? `${props.fidelitySummary.exactCount} مجسم مرخّص · ${props.fidelitySummary.approxCount} تقريب أبعاد (CC-BY-4.0)`
              : `${props.fidelitySummary.exactCount} licensed GLB · ${props.fidelitySummary.approxCount} dimension approx. (CC-BY-4.0)`
            : 'Licensed CC-BY-4.0 GLB models + dimension-scaled approximations'}
        </p>
      </div>
    </div>
  );
}

import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { RGB_PRESETS } from '@emadcoder/shared';
import { useAppStore } from '../../store/useAppStore.js';
import {
  HardwareShowroomScene,
  type CameraPresetId,
  type RigComponentId,
} from './HardwareShowroomScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Hardware3DShowroomProps {
  isAr?: boolean;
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
  const { qualityPreset, setQualityPreset } = useAppStore();
  const hostRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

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
      className={`overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] ${
        isFullscreen ? 'flex h-screen w-screen flex-col rounded-none' : ''
      }`}
    >
      {/* Top Camera & Panel Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {CAMERA_BUTTONS.map((btn) => {
            const active = props.cameraPreset === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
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
            onClick={() => props.onChangeCameraPreset?.('hero')}
            aria-label={isAr ? 'إعادة ضبط الكاميرا' : 'Reset camera'}
            className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-1.5 text-[var(--text-secondary)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {props.onToggleGlass && (
            <button
              type="button"
              onClick={props.onToggleGlass}
              className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono-tech text-[10px] font-medium hover:border-[var(--accent)]"
            >
              {props.glassRemoved ? (isAr ? 'إغلاق الزجاج' : 'Close Glass') : (isAr ? 'فتح الزجاج' : 'Open Glass')}
            </button>
          )}
          {props.onToggleExploded && (
            <button
              type="button"
              onClick={props.onToggleExploded}
              className={`rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium ${
                props.exploded
                  ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              {props.exploded ? (isAr ? 'تجميع' : 'Assemble') : (isAr ? 'تفكيك' : 'Explode')}
            </button>
          )}
          {props.onToggleHotspots && (
            <button
              type="button"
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

      {/* 3D PBR Stage (neutral studio cyclorama) */}
      <div
        className={isFullscreen ? 'min-h-0 flex-1' : ''}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 68%, var(--studio-bg-edge) 100%)',
        }}
      >
        <SceneContainer
          transparent
          fov={35}
          cameraPosition={[2.55, 1.48, 3.05]}
          className={isFullscreen ? 'h-full w-full rounded-none border-0' : 'h-[360px] w-full rounded-none border-0 sm:h-[420px] lg:h-[460px]'}
          ariaLabel="Interactive 3D PC Hardware Configurator"
          fallback={props.fallback}
        >
          <HardwareShowroomScene
            exploded={props.exploded}
            glassRemoved={props.glassRemoved}
            showHotspots={props.showHotspots}
            selectedPart={props.selectedPart}
            onSelectPart={props.onSelectPart}
            cameraPreset={props.cameraPreset}
            rgbColor={props.rgbColor}
            rgbMode={props.rgbMode}
            rgbBrightness={props.rgbBrightness}
            gpuVariant={props.gpuVariant}
            gpuLengthMm={props.gpuLengthMm}
            coolerVariant={props.coolerVariant}
            radiatorMm={props.radiatorMm}
            ramModules={props.ramModules}
            hasHdd={props.hasHdd}
            fanCount={props.fanCount}
            isCompactCase={props.isCompactCase}
            swapKey={props.swapKey}
            chassisTone={props.chassisTone}
          />
        </SceneContainer>
      </div>

      {/* RGB Studio & Honest Model Fidelity Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tech uppercase text-[var(--text-muted)]">RGB</span>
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
            value={qualityPreset === 'low' ? 'performance' : qualityPreset === 'high' ? 'ultra' : qualityPreset === 'auto' ? 'balanced' : qualityPreset}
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

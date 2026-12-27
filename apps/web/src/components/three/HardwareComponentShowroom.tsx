import { Eye, MapPin, Maximize2, Minimize2, RotateCcw, Sun, ZoomIn, ZoomOut } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCategoryHotspots,
  HardwareComponentScene,
  type InspectableCategory,
} from './HardwareComponentScene.js';
import type { LaptopLightingPreset } from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface HardwareComponentShowroomProps {
  category: InspectableCategory;
  name: string;
  modelUrl?: string;
  fidelity: 'exact_licensed' | 'dimension_approximation';
  attribution?: string;
  isAr?: boolean;
  fallback: ReactNode;
}

export default function HardwareComponentShowroom({
  category,
  name,
  modelUrl,
  fidelity,
  attribution,
  isAr = false,
  fallback,
}: HardwareComponentShowroomProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hotspotButtonsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const leaderLinesRef = useRef<Record<string, SVGLineElement | null>>({});
  const anchorDotsRef = useRef<Record<string, SVGCircleElement | null>>({});

  const [showHotspots, setShowHotspots] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null);
  const [lightingPreset, setLightingPreset] = useState<LaptopLightingPreset>('studio');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ dir: 'in' | 'out' | 'reset'; ts: number } | null>(null);

  const hotspots = useMemo(() => getCategoryHotspots(category), [category]);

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
      // ignore
    }
  };

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === '+' || e.key === '=') setZoomCommand({ dir: 'in', ts: Date.now() });
        else if (e.key === '-') setZoomCommand({ dir: 'out', ts: Date.now() });
        else if (e.key === '0') setZoomCommand({ dir: 'reset', ts: Date.now() });
      }}
      className={`overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        isFullscreen ? 'flex h-screen w-screen flex-col bg-[var(--bg-surface)]' : ''
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <span
          className={`rounded border px-2 py-0.5 font-mono-tech text-[9px] font-semibold ${
            fidelity === 'exact_licensed'
              ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
              : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
          }`}
        >
          {fidelity === 'exact_licensed'
            ? isAr ? 'مجسم 3D مرخّص (CC-BY-4.0)' : 'Licensed 3D (CC-BY-4.0)'
            : isAr ? 'نموذج 3D تقريبي · ليس CAD رسمي' : 'Approx. 3D · Not OEM CAD'}
        </span>

        <div className="flex flex-wrap items-center gap-1">
          <div className="inline-flex overflow-hidden rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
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
                className={`h-7 px-2 font-mono-tech text-[9px] font-medium ${
                  lightingPreset === opt.id ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.id === 'studio' && <Sun className="me-0.5 inline h-2.5 w-2.5" aria-hidden="true" />}
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setZoomCommand({ dir: 'in', ts: Date.now() })} aria-label="Zoom in" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)]">
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setZoomCommand({ dir: 'out', ts: Date.now() })} aria-label="Zoom out" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)]">
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setZoomCommand({ dir: 'reset', ts: Date.now() })} aria-label="Reset camera" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)]">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" aria-pressed={showHotspots} onClick={() => setShowHotspots((v) => !v)} className="inline-flex h-7 items-center gap-1 rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 font-mono-tech text-[9px]">
            {showHotspots ? <MapPin className="h-3 w-3" aria-hidden="true" /> : <Eye className="h-3 w-3" aria-hidden="true" />}
          </button>
          <button type="button" onClick={toggleFullscreen} aria-label="Toggle fullscreen" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)]">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div
        className={`relative ${isFullscreen ? 'min-h-0 flex-1' : ''}`}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 68%, var(--studio-bg-edge) 100%)',
        }}
      >
        <SceneContainer
          transparent
          fov={35}
          resetKey={resetKey}
          onRetry={() => setResetKey((k) => k + 1)}
          cameraPosition={[2.4, 1.35, 2.7]}
          className={isFullscreen ? 'h-full w-full' : 'h-[320px] w-full sm:h-[360px]'}
          ariaLabel={`3D inspector for ${name}`}
          fallback={fallback}
        >
          <HardwareComponentScene
            category={category}
            modelUrl={modelUrl}
            showHotspots={showHotspots}
            selectedHotspot={selectedHotspot}
            lightingPreset={lightingPreset}
            zoomCommand={zoomCommand}
            hotspotButtonsRef={hotspotButtonsRef}
            leaderLinesRef={leaderLinesRef}
            anchorDotsRef={anchorDotsRef}
          />
        </SceneContainer>

        <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-hidden" aria-hidden="true">
          {hotspots.map((h) => (
            <g key={h.id}>
              <line
                ref={(el) => {
                  leaderLinesRef.current[h.id] = el;
                }}
                stroke={selectedHotspot === h.id ? 'var(--accent)' : 'var(--text-secondary)'}
                strokeWidth={1.2}
                strokeDasharray="2 2"
                style={{ opacity: 0 }}
              />
              <circle
                ref={(el) => {
                  anchorDotsRef.current[h.id] = el;
                }}
                r={3}
                fill={selectedHotspot === h.id ? 'var(--accent)' : 'var(--text-primary)'}
                style={{ opacity: 0 }}
              />
            </g>
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {hotspots.map((h) => {
            const active = selectedHotspot === h.id;
            return (
              <button
                key={h.id}
                ref={(el) => {
                  hotspotButtonsRef.current[h.id] = el;
                }}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedHotspot(active ? null : h.id)}
                style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
                className={`absolute flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold shadow-sm backdrop-blur-md ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)]'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[var(--accent)]'}`} />
                {isAr ? h.labelAr : h.label}
              </button>
            );
          })}
        </div>
      </div>

      {attribution && (
        <p className="border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-tech text-[9px] text-[var(--text-muted)]">
          {attribution}
        </p>
      )}
    </div>
  );
}

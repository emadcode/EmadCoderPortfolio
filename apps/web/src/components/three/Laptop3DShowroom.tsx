import { Eye, Focus, Layers, MapPin, Maximize2, Minimize2, RotateCcw, Sun, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  LAPTOP_HOTSPOTS,
  LaptopDiagnosticScene,
  type LaptopLightingPreset,
  type LaptopPartId,
} from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Laptop3DShowroomProps {
  laptopId?: string;
  modelVariant: 'gaming' | 'pro';
  fanCount?: 0 | 1 | 2;
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId | null) => void;
  fallback: ReactNode;
  isAr?: boolean;
  defaultInternals?: boolean;
  portSide?: 'left' | 'right';
  onChangePortSide?: (side: 'left' | 'right') => void;
  verifiedHotspots?: LaptopPartId[];
}

const EXTERIOR_BAR: Array<{ id: LaptopPartId | null; en: string; ar: string }> = [
  { id: null, en: 'Overview', ar: 'نظرة عامة' },
  { id: 'display', en: 'Display', ar: 'الشاشة' },
  { id: 'keyboard', en: 'Keyboard', ar: 'الكيبورد' },
  { id: 'ports', en: 'Ports', ar: 'المنافذ' },
  { id: 'cooling', en: 'Cooling', ar: 'التبريد' },
];

const INTERNALS_BAR: Array<{ id: LaptopPartId | null; en: string; ar: string }> = [
  { id: null, en: 'Overview', ar: 'نظرة عامة' },
  { id: 'motherboard', en: 'Motherboard', ar: 'اللوحة الأم' },
  { id: 'ram', en: 'RAM', ar: 'الرام' },
  { id: 'ssd', en: 'SSD', ar: 'التخزين' },
  { id: 'battery', en: 'Battery', ar: 'البطارية' },
  { id: 'wifi', en: 'Wi-Fi', ar: 'Wi-Fi' },
  { id: 'speakers', en: 'Speakers', ar: 'السماعات' },
  { id: 'cooling', en: 'Cooling', ar: 'التبريد' },
];

export default function Laptop3DShowroom({
  laptopId,
  modelVariant,
  fanCount = 1,
  selectedPart,
  onSelectPart,
  fallback,
  isAr = false,
  defaultInternals = false,
  portSide: externalPortSide,
  onChangePortSide,
  verifiedHotspots = ['display', 'keyboard', 'ports', 'cooling'],
}: Laptop3DShowroomProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hotspotButtonsRef = useRef<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>({});

  const [showHotspots, setShowHotspots] = useState(true);
  const [internalPortSide, setInternalPortSide] = useState<'left' | 'right'>('right');
  const [bottomCoverRemoved, setBottomCoverRemoved] = useState(true);
  const [lidOpen, setLidOpen] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [isolatedPart, setIsolatedPart] = useState<LaptopPartId | null>(null);
  const [lightingPreset, setLightingPreset] = useState<LaptopLightingPreset>('studio');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ dir: 'in' | 'out' | 'reset'; ts: number } | null>(null);

  const portSide = externalPortSide ?? internalPortSide;
  const setPortSide = (side: 'left' | 'right') => {
    setInternalPortSide(side);
    onChangePortSide?.(side);
  };

  useEffect(() => {
    setZoomCommand({ dir: 'reset', ts: Date.now() });
    setBottomCoverRemoved(true);
    setExploded(false);
    setIsolatedPart(null);
    setLidOpen(true);
  }, [laptopId, modelVariant, defaultInternals]);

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

  const allowedBar = defaultInternals
    ? INTERNALS_BAR
    : EXTERIOR_BAR.filter((c) => c.id === null || verifiedHotspots.includes(c.id));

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

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={
        isAr
          ? 'عارض اللابتوب ثلاثي الأبعاد — استخدم + و - للتقريب و 0 لإعادة الضبط'
          : 'Interactive 3D laptop viewer — use +, -, and 0 keys to zoom or reset view'
      }
      className={`outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        isFullscreen ? 'flex h-screen w-screen flex-col bg-[var(--bg-surface)]' : ''
      }`}
    >
      {/* Inspection Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {allowedBar.map((cam) => {
            const active = selectedPart === cam.id;
            return (
              <button
                key={cam.en}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onSelectPart(cam.id);
                  if (cam.id === null) {
                    setIsolatedPart(null);
                    setZoomCommand({ dir: 'reset', ts: Date.now() });
                  }
                }}
                className={`min-h-8 rounded-md px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? cam.ar : cam.en}
              </button>
            );
          })}
        </div>

        {/* Camera & Utility Controls */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'in', ts: Date.now() })}
            aria-label={isAr ? 'تكبير' : 'Zoom in'}
            title={isAr ? 'تكبير (+)' : 'Zoom in (+)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'out', ts: Date.now() })}
            aria-label={isAr ? 'تصغير' : 'Zoom out'}
            title={isAr ? 'تصغير (-)' : 'Zoom out (-)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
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
            title={isAr ? 'إعادة ضبط المنظور (0)' : 'Reset view (0)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 font-mono-tech text-[10px] font-medium transition ${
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
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'View fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Advanced Studio Controls Bar (Lid, Chassis, Explode, Isolate, Lighting, Side Ports) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[10px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {defaultInternals && (
            <>
              <button
                type="button"
                aria-pressed={!bottomCoverRemoved}
                onClick={() => setBottomCoverRemoved((v) => !v)}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 font-mono-tech font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>
                  {bottomCoverRemoved
                    ? isAr ? 'إظهار الغطاء' : 'Show Chassis'
                    : isAr ? 'إخفاء الغطاء' : 'Hide Chassis'}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={lidOpen}
                onClick={() => setLidOpen((v) => !v)}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 font-mono-tech font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {lidOpen ? (isAr ? 'إغلاق الشاشة' : 'Close Lid') : (isAr ? 'فتح الشاشة' : 'Open Lid')}
              </button>
              <button
                type="button"
                aria-pressed={exploded}
                onClick={() => setExploded((v) => !v)}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono-tech font-medium transition ${
                  exploded
                    ? 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                {exploded ? (isAr ? 'تجميع' : 'Assemble') : (isAr ? 'تفكيك 3D' : 'Explode View')}
              </button>
              {selectedPart && (
                <button
                  type="button"
                  aria-pressed={Boolean(isolatedPart)}
                  onClick={() => setIsolatedPart((cur) => (cur ? null : selectedPart))}
                  className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono-tech font-medium transition ${
                    isolatedPart
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                >
                  <Focus className="h-3 w-3" aria-hidden="true" />
                  <span>{isolatedPart ? (isAr ? 'إظهار الكل' : 'Show All') : (isAr ? 'عزل' : 'Isolate')}</span>
                </button>
              )}
            </>
          )}
          {!defaultInternals && selectedPart === 'ports' && (
            <div className="inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
              {(['left', 'right'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={portSide === side}
                  onClick={() => setPortSide(side)}
                  className={`h-7 px-2.5 font-mono-tech font-medium transition ${
                    portSide === side
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {side === 'left' ? (isAr ? 'الجانب الأيسر' : 'Left Side') : (isAr ? 'الجانب الأيمن' : 'Right Side')}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Sun className="h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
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
                className={`h-7 px-2 font-mono-tech font-medium transition ${
                  lightingPreset === opt.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expanded Usable 3D Viewport */}
      <div className={`relative ${isFullscreen ? 'min-h-0 flex-1' : ''}`}>
        <SceneContainer
          transparent
          fov={35}
          resetKey={resetKey}
          onRetry={() => setResetKey((k) => k + 1)}
          className={isFullscreen ? 'h-full w-full' : 'h-[420px] w-full sm:h-[500px]'}
          cameraPosition={[3.1, 1.95, 3.9]}
          ariaLabel="Interactive 3D Laptop Inspection Stage"
          fallback={fallback}
        >
          <LaptopDiagnosticScene
            modelVariant={modelVariant}
            fanCount={fanCount}
            selectedPart={selectedPart}
            onSelectPart={(p) => onSelectPart(p)}
            showHotspots={showHotspots}
            openInternals={defaultInternals}
            bottomCoverRemoved={bottomCoverRemoved}
            lidOpen={lidOpen}
            exploded={exploded}
            isolatedPart={isolatedPart}
            lightingPreset={lightingPreset}
            portSide={portSide}
            verifiedHotspots={verifiedHotspots}
            zoomCommand={zoomCommand}
            hotspotButtonsRef={hotspotButtonsRef}
          />
        </SceneContainer>

        {/* Native React projected hotspot overlay */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {LAPTOP_HOTSPOTS.map((h) => {
            const active = selectedPart === h.id;
            const isModeMatch = defaultInternals
              ? (bottomCoverRemoved || exploded) &&
                ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'speakers', 'battery'].includes(h.id)
              : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) &&
                verifiedHotspots.includes(h.id);
            const isVisible = showHotspots && isModeMatch && (!isolatedPart || isolatedPart === h.id);
            return (
              <button
                key={h.id}
                ref={(el) => {
                  hotspotButtonsRef.current[h.id] = el;
                }}
                type="button"
                tabIndex={isVisible ? 0 : -1}
                aria-hidden={!isVisible}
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
  );
}

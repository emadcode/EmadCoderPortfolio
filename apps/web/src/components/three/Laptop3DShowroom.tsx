import { Eye, Layers, MapPin, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LAPTOP_HOTSPOTS, LaptopDiagnosticScene, type LaptopPartId } from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Laptop3DShowroomProps {
  laptopId?: string;
  modelVariant: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId | null) => void;
  fallback: ReactNode;
  isAr?: boolean;
  defaultInternals?: boolean;
  portSide?: 'left' | 'right';
  onChangePortSide?: (side: 'left' | 'right') => void;
  verifiedHotspots?: LaptopPartId[];
}

const CAMERA_BAR: Array<{ id: LaptopPartId | null; en: string; ar: string }> = [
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
  { id: 'wifi', en: 'Wi-Fi', ar: 'Wi-Fi' },
  { id: 'battery', en: 'Battery', ar: 'البطارية' },
  { id: 'cooling', en: 'Cooling', ar: 'التبريد' },
];

export default function Laptop3DShowroom({
  laptopId,
  modelVariant,
  selectedPart,
  onSelectPart,
  fallback,
  isAr = false,
  defaultInternals = false,
  portSide: externalPortSide,
  onChangePortSide,
  verifiedHotspots = ['display', 'keyboard', 'ports', 'cooling'],
}: Laptop3DShowroomProps) {
  const [showHotspots, setShowHotspots] = useState(true);
  const [internalPortSide, setInternalPortSide] = useState<'left' | 'right'>('right');
  const [bottomCoverRemoved, setBottomCoverRemoved] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ dir: 'in' | 'out' | 'reset'; ts: number } | null>(null);
  const hotspotButtonsRef = useRef<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>({});

  const portSide = externalPortSide ?? internalPortSide;
  const setPortSide = (side: 'left' | 'right') => {
    setInternalPortSide(side);
    onChangePortSide?.(side);
  };

  useEffect(() => {
    setZoomCommand({ dir: 'reset', ts: Date.now() });
    setBottomCoverRemoved(true);
  }, [laptopId, modelVariant, defaultInternals]);

  const allowedBar = defaultInternals
    ? INTERNALS_BAR
    : CAMERA_BAR.filter((c) => c.id === null || verifiedHotspots.includes(c.id));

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
      setZoomCommand({ dir: 'reset', ts: Date.now() });
    }
  };

  return (
    <div
      className="space-y-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={
        isAr
          ? 'عارض اللابتوب ثلاثي الأبعاد — استخدم + و - للتقريب و 0 لإعادة الضبط'
          : 'Interactive 3D laptop viewer — use +, -, and 0 keys to zoom or reset view'
      }
    >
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
                  if (cam.id === null) setZoomCommand({ dir: 'reset', ts: Date.now() });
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

        <div className="flex flex-wrap items-center gap-1">
          {defaultInternals && (
            <button
              type="button"
              aria-pressed={!bottomCoverRemoved}
              onClick={() => setBottomCoverRemoved((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 font-mono-tech text-[10px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>
                {bottomCoverRemoved
                  ? isAr ? 'تركيب الغطاء' : 'Replace Cover'
                  : isAr ? 'فك الغطاء' : 'Remove Cover'}
              </span>
            </button>
          )}
          {!defaultInternals && selectedPart === 'ports' && (
            <div className="inline-flex overflow-hidden rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)]">
              {(['left', 'right'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={portSide === side}
                  onClick={() => setPortSide(side)}
                  className={`h-8 px-2 font-mono-tech text-[10px] font-medium transition ${
                    portSide === side
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {side === 'left' ? (isAr ? 'يسار' : 'Left') : (isAr ? 'يمين' : 'Right')}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'in', ts: Date.now() })}
            aria-label={isAr ? 'تكبير' : 'Zoom in'}
            title={isAr ? 'تكبير (+)' : 'Zoom in (+)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomCommand({ dir: 'out', ts: Date.now() })}
            aria-label={isAr ? 'تصغير' : 'Zoom out'}
            title={isAr ? 'تصغير (-)' : 'Zoom out (-)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectPart(null);
              setZoomCommand({ dir: 'reset', ts: Date.now() });
            }}
            aria-label={isAr ? 'إعادة ضبط المنظور' : 'Reset view'}
            title={isAr ? 'إعادة ضبط المنظور (0)' : 'Reset view (0)'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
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
        </div>
      </div>

      <div className="relative">
        <SceneContainer
          transparent
          fov={36}
          resetKey={resetKey}
          onRetry={() => setResetKey((k) => k + 1)}
          className="h-[360px] w-full sm:h-[440px]"
          cameraPosition={[3.2, 2.0, 4.1]}
          ariaLabel="Interactive 3D Laptop Diagnostic Showroom"
          fallback={fallback}
        >
          <LaptopDiagnosticScene
            modelVariant={modelVariant}
            selectedPart={selectedPart}
            onSelectPart={(p) => onSelectPart(p)}
            showHotspots={showHotspots}
            openInternals={defaultInternals}
            bottomCoverRemoved={bottomCoverRemoved}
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
              ? bottomCoverRemoved && ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'battery'].includes(h.id)
              : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) && verifiedHotspots.includes(h.id);
            const isVisible = showHotspots && isModeMatch;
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

import { Eye, MapPin, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Laptop3DShowroomProps {
  laptopId?: string;
  modelVariant: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId | null) => void;
  fallback: ReactNode;
  isAr?: boolean;
  defaultInternals?: boolean;
  verifiedHotspots?: LaptopPartId[];
}

const CAMERA_BAR: Array<{ id: LaptopPartId | null; en: string; ar: string }> = [
  { id: null, en: 'Overview', ar: 'نظرة عامة' },
  { id: 'display', en: 'Display', ar: 'الشاشة' },
  { id: 'keyboard', en: 'Keyboard', ar: 'الكيبورد' },
  { id: 'ports', en: 'Ports', ar: 'المنافذ' },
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
  verifiedHotspots = ['display', 'keyboard', 'ports', 'cooling'],
}: Laptop3DShowroomProps) {
  const [showHotspots, setShowHotspots] = useState(true);
  const [zoomCommand, setZoomCommand] = useState<{ dir: 'in' | 'out' | 'reset'; ts: number } | null>(null);

  useEffect(() => {
    setZoomCommand({ dir: 'reset', ts: Date.now() });
  }, [laptopId, modelVariant, defaultInternals]);

  const allowedBar = defaultInternals
    ? CAMERA_BAR.filter((c) => c.id === null)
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
        {/* Persistent Approximate 3D Label */}
        <span
          className="pointer-events-none absolute start-3 top-3 z-20 rounded-md border border-black/15 bg-black/70 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-white backdrop-blur-sm"
        >
          {defaultInternals
            ? isAr ? 'مخطط داخلي تقريبي 3D' : 'Approximate 3D Schematic'
            : isAr ? 'معاينة 3D تقريبية' : 'Approximate 3D'}
        </span>

        <SceneContainer
          transparent
          fov={36}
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
            verifiedHotspots={verifiedHotspots}
            zoomCommand={zoomCommand}
          />
        </SceneContainer>
      </div>
    </div>
  );
}

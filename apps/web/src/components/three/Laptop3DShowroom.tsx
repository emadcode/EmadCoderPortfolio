import { Eye, Layers, Laptop, MapPin } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { LaptopDiagnosticScene, type LaptopPartId } from './LaptopDiagnosticScene.js';
import { SceneContainer } from './SceneContainer.js';

export interface Laptop3DShowroomProps {
  modelVariant: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId | null) => void;
  fallback: ReactNode;
  isAr?: boolean;
}

const CAMERA_BAR: Array<{ id: LaptopPartId | null; en: string; ar: string }> = [
  { id: null, en: 'Overview', ar: 'نظرة عامة' },
  { id: 'display', en: 'Display', ar: 'الشاشة' },
  { id: 'keyboard', en: 'Keyboard', ar: 'الكيبورد' },
  { id: 'ports', en: 'Ports', ar: 'المنافذ' },
  { id: 'cooling', en: 'Thermals', ar: 'التبريد' },
];

export default function Laptop3DShowroom({
  modelVariant,
  selectedPart,
  onSelectPart,
  fallback,
  isAr = false,
}: Laptop3DShowroomProps) {
  const [openInternals, setOpenInternals] = useState(false);
  const [lidClosed, setLidClosed] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);

  return (
    <div className="space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {CAMERA_BAR.map((cam) => {
            const active = selectedPart === cam.id && !openInternals;
            return (
              <button
                key={cam.en}
                type="button"
                onClick={() => {
                  setOpenInternals(false);
                  onSelectPart(cam.id);
                }}
                className={`rounded-md px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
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

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={openInternals}
            onClick={() => {
              setLidClosed(false);
              setOpenInternals((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
              openInternals
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--hairline-strong)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            <Layers className="h-3 w-3" aria-hidden="true" />
            <span>{openInternals ? (isAr ? 'إغلاق الداخل' : 'Hide Internals') : (isAr ? 'المكونات الداخلية' : 'Internals')}</span>
          </button>
          <button
            type="button"
            aria-pressed={lidClosed}
            onClick={() => {
              setOpenInternals(false);
              setLidClosed((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-tech text-[10px] font-medium transition ${
              lidClosed
                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]'
                : 'border-[var(--hairline-strong)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
            }`}
          >
            <Laptop className="h-3 w-3" aria-hidden="true" />
            <span>{lidClosed ? (isAr ? 'فتح الغطاء' : 'Open Lid') : (isAr ? 'إغلاق الغطاء' : 'Close Lid')}</span>
          </button>
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono-tech text-[10px] font-medium transition ${
              showHotspots
                ? 'border-[var(--hairline-strong)] text-[var(--text-primary)]'
                : 'border-[var(--hairline)] text-[var(--text-muted)]'
            }`}
          >
            {showHotspots ? <MapPin className="h-3 w-3" aria-hidden="true" /> : <Eye className="h-3 w-3" aria-hidden="true" />}
            <span>{isAr ? 'نقاط' : 'Pins'}</span>
          </button>
        </div>
      </div>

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
          openInternals={openInternals}
          lidClosed={lidClosed}
        />
      </SceneContainer>
    </div>
  );
}

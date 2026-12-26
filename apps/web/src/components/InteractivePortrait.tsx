import { useState } from 'react';
import {
  useAppStore,
  type PortraitColorPresetId,
  type PortraitModeId,
} from '../store/useAppStore.js';
import { True3DPortrait } from './three/True3DPortrait.js';

interface InteractivePortraitProps {
  imageUrl?: string;
  size?: 'md' | 'lg' | 'editorial';
}

const MODES: Array<{ id: PortraitModeId; en: string; ar: string }> = [
  { id: 'hybrid', en: 'Hybrid Scan', ar: 'مسح هجين' },
  { id: 'points', en: 'Point Cloud', ar: 'سحابة نقاط' },
  { id: 'wireframe', en: 'Wireframe', ar: 'شبكة هندسية' },
  { id: 'original', en: 'Original', ar: 'الأصلية' },
];

const COLOR_DOTS: Array<{ id: PortraitColorPresetId; hex: string; label: string }> = [
  { id: 'electric-blue', hex: '#377DFF', label: 'Electric Blue' },
  { id: 'crimson', hex: '#E11D48', label: 'Crimson' },
  { id: 'ice-white', hex: '#CBD5E1', label: 'Ice White' },
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'monochrome', hex: '#64748B', label: 'Monochrome' },
];

/**
 * Pure borderless 3D digital identity portrait composed of illuminated points
 * and depth-aware geometric wireframe lines sculpted from Depth Anything V2.
 * Zero card, zero frame, zero glowing platform, zero photographic cutout.
 */
export function InteractivePortrait({ size = 'editorial' }: InteractivePortraitProps) {
  const {
    language,
    portraitDefaultMode,
    portraitColorPreset,
    setPortraitColorPreset,
  } = useAppStore();
  const isAr = language === 'ar';

  // Map legacy 'photo3d' cleanly to 'hybrid'
  const initialMode: PortraitModeId =
    portraitDefaultMode === 'photo3d' ? 'hybrid' : portraitDefaultMode || 'hybrid';
  const [mode, setMode] = useState<PortraitModeId>(initialMode);
  const [introSkipped, setIntroSkipped] = useState(false);

  return (
    <div className="relative mx-auto w-full max-w-[500px]">
      <True3DPortrait
        mode={mode}
        colorPreset={portraitColorPreset}
        introSkipped={introSkipped}
        onIntroComplete={() => setIntroSkipped(true)}
        size={size}
      />

      {/* Minimal hairline switcher floating cleanly below the bust */}
      <div className="mt-2 flex flex-col items-center gap-2">
        <div
          role="tablist"
          aria-label={isAr ? 'أوضاع عرض الهوية الرقمية ثلاثية الأبعاد' : '3D Digital Identity Modes'}
          className="flex flex-wrap items-center justify-center gap-1.5"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-full px-3 py-1 font-mono-tech text-[10px] font-medium transition ${
                mode === m.id
                  ? 'bg-[#377DFF] text-white'
                  : 'border border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)] hover:border-[#38BDF8] hover:text-[var(--text-primary)]'
              }`}
            >
              {isAr ? m.ar : m.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 font-mono-tech text-[10px] text-[var(--text-muted)]">
          <span>
            {isAr
              ? 'عمق حقيقي من صورة واحدة · Cairo'
              : 'Depth from one photo · Cairo'}
          </span>
          <span className="flex items-center gap-1.5">
            {COLOR_DOTS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`Color preset: ${c.label}`}
                title={c.label}
                onClick={() => setPortraitColorPreset(c.id)}
                className={`h-2.5 w-2.5 rounded-full transition ${
                  portraitColorPreset === c.id
                    ? 'scale-125 ring-2 ring-[#38BDF8]/70 ring-offset-1 ring-offset-[var(--bg-primary)]'
                    : 'opacity-65 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

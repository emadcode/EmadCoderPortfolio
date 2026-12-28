import type { LaptopGalleryAngle } from '@emadcoder/shared';
import { ExternalLink } from 'lucide-react';

export interface LaptopStudioCardProps {
  brand: string;
  productFamily?: string;
  releaseYear?: number;
  name: string;
  modelNumber: string;
  category: string;
  screenInches: number;
  cpu: string;
  gpu: string;
  fanCount?: 0 | 1 | 2 | 3;
  accentColor: string;
  chassisColorHex?: string;
  availableColors?: string[];
  angle?: LaptopGalleryAngle;
  manufacturerUrl?: string;
  isAr?: boolean;
  compact?: boolean;
}

const ANGLE_LABEL: Record<LaptopGalleryAngle, { en: string; ar: string }> = {
  overview: { en: 'Overview', ar: 'نظرة عامة' },
  front: { en: 'Front View', ar: 'أمامية' },
  rear: { en: 'Rear Exhaust', ar: 'خلفية' },
  left: { en: 'Left Ports', ar: 'الجانب الأيسر' },
  right: { en: 'Right Ports', ar: 'الجانب الأيمن' },
  side: { en: 'Side Profile', ar: 'جانبية' },
  keyboard: { en: 'Keyboard Deck', ar: 'الكيبورد' },
  display: { en: 'Display Panel', ar: 'الشاشة' },
  bottom: { en: 'Bottom Cover', ar: 'الغطاء السفلي' },
  internals: { en: 'Internal Layout', ar: 'التركيب الداخلي' },
  cooling: { en: 'Thermal Array', ar: 'نظام التبريد' },
  ports: { en: 'I/O Ports', ar: 'المنافذ' },
  charger: { en: 'Power Adapter', ar: 'الشاحن' },
};

/**
 * Distinct per-model industrial-design elevation card used whenever verified SKU OEM
 * photography is unavailable locally — eliminates cross-brand placeholder image reuse
 * while labeling clearly that official manufacturer photos are pending.
 */
export function LaptopStudioCard({
  brand,
  productFamily,
  releaseYear,
  name,
  modelNumber,
  category,
  screenInches,
  cpu,
  gpu,
  fanCount = 1,
  accentColor,
  chassisColorHex,
  availableColors,
  angle = 'overview',
  manufacturerUrl,
  isAr = false,
  compact = false,
}: LaptopStudioCardProps) {
  const isGaming = category === 'gaming' || category === 'workstation';
  const shortCpu = cpu.split('(')[0].trim();
  const shortGpu = gpu.split('(')[0].trim();
  const isPortOrSide = angle === 'left' || angle === 'right' || angle === 'side' || angle === 'ports';
  const isRear = angle === 'rear';
  const isBottomOrInternal = angle === 'bottom' || angle === 'internals' || angle === 'cooling';

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#141923] via-[#1B2230] to-[#0E1219] text-slate-100 ${
        compact ? 'p-3' : 'p-5 sm:p-6'
      }`}
    >
      {/* Brand accent rim */}
      <div
        className="pointer-events-none absolute -end-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: accentColor }}
      />

      {/* Top metadata */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded border border-white/15 bg-slate-950/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              {brand}
            </span>
            {productFamily && (
              <span className="truncate font-mono-tech text-[9px] font-medium text-slate-300">
                {`${productFamily}${releaseYear ? ` · ${releaseYear}` : ''}`}
              </span>
            )}
          </div>
          {!compact && (
            <p className="mt-1.5 truncate font-display text-sm font-bold text-white sm:text-base">
              {name}
            </p>
          )}
        </div>
        <span className="shrink-0 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-300">
          {compact ? `${screenInches}"` : isAr ? ANGLE_LABEL[angle].ar : ANGLE_LABEL[angle].en}
        </span>
      </div>

      {/* Industrial-design silhouette SVG unique to chassis class & angle */}
      <div className={`relative z-10 my-auto flex items-center justify-center ${compact ? 'py-2' : 'py-5'}`}>
        <svg
          viewBox="0 0 360 175"
          className={`w-full ${compact ? 'max-h-[78px]' : 'max-w-md max-h-[210px]'}`}
          role="img"
          aria-label={`${brand} ${modelNumber} silhouette`}
        >
          {isPortOrSide ? (
            <g>
              <rect x="24" y="88" width="312" height="22" rx="8" fill="#232B3A" stroke="#475569" strokeWidth="1.5" />
              <rect x="48" y="95" width="22" height="8" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
              <rect x="82" y="94" width="28" height="10" rx="2" fill="#0F172A" stroke={accentColor} strokeWidth="1.2" />
              <rect x="122" y="95" width="28" height="8" rx="2" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
              <circle cx="174" cy="99" r="5" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
              {isGaming && <rect x="256" y="94" width="54" height="10" rx="2" fill="#0B0F17" stroke="#334155" />}
            </g>
          ) : isRear ? (
            <g>
              <rect x="30" y="72" width="300" height="36" rx="10" fill="#1E2532" stroke="#475569" strokeWidth="1.5" />
              <rect x="52" y="82" width="88" height="16" rx="3" fill="#0A0E14" stroke="#334155" />
              <rect x="220" y="82" width="88" height="16" rx="3" fill="#0A0E14" stroke="#334155" />
              <rect x="156" y="84" width="48" height="12" rx="2" fill="#0F172A" stroke={accentColor} strokeWidth="1.2" />
            </g>
          ) : isBottomOrInternal ? (
            <g>
              <rect x="42" y="20" width="276" height="136" rx="14" fill="#19202C" stroke="#475569" strokeWidth="1.5" />
              {fanCount >= 1 && <circle cx={fanCount === 2 ? 112 : 180} cy="62" r="24" fill="#0E131B" stroke={accentColor} strokeWidth="1.5" />}
              {fanCount === 2 && <circle cx="248" cy="62" r="24" fill="#0E131B" stroke={accentColor} strokeWidth="1.5" />}
              <rect x="92" y="108" width="176" height="32" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
            </g>
          ) : angle === 'charger' ? (
            <g>
              <rect x="112" y="54" width="118" height="68" rx="10" fill="#1D2430" stroke="#475569" strokeWidth="1.6" />
              <path d="M 230 88 C 275 88, 280 120, 310 120" fill="none" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
              <path d="M 52 88 L 112 88" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
              <text x="171" y="92" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontFamily="monospace">AC ADAPTER</text>
            </g>
          ) : (
            <g>
              {/* Crisp clamshell perspective elevation */}
              <polygon
                points={isGaming ? '58,20 302,20 296,118 64,118' : '64,22 296,22 292,116 68,116'}
                fill="#0D121B"
                stroke={accentColor}
                strokeWidth="1.8"
              />
              <rect
                x="72"
                y="29"
                width="216"
                height="81"
                rx="3"
                fill="url(#screenGlow)"
              />
              <defs>
                <linearGradient id="screenGlow" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0.92" />
                </linearGradient>
              </defs>
              <text x="180" y="66" textAnchor="middle" fill="#F8FAFC" fontSize="15" fontWeight="700" fontFamily="sans-serif">
                {modelNumber}
              </text>
              <text x="180" y="84" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
                {`${screenInches}" · ${fanCount === 0 ? 'FANLESS' : `${fanCount} FAN${fanCount > 1 ? 'S' : ''}`}`}
              </text>
              <polygon points="44,122 316,122 332,148 28,148" fill={chassisColorHex || '#232A38'} stroke="#475569" strokeWidth="1.4" />
              <rect x="86" y="128" width="188" height="8" rx="2" fill="#131823" />
              <rect x="148" y="139" width="64" height="5" rx="2" fill="#334155" />
            </g>
          )}
        </svg>
      </div>

      {/* Bottom honest disclosure + optional color variants */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[9px] text-slate-400">
        <span className="truncate">
          {compact
            ? `${modelNumber} · Photo pending`
            : `${shortCpu} · ${shortGpu} · ${isAr ? 'الصور الرسمية قيد الإضافة' : 'Official OEM photography pending'}`}
        </span>
        {!compact && availableColors && availableColors.length > 0 && (
          <span className="hidden truncate font-mono-tech text-[8.5px] text-slate-300 sm:inline">
            {availableColors.slice(0, 3).join(' · ')}
          </span>
        )}
        {!compact && manufacturerUrl && (
          <a
            href={manufacturerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-300 hover:text-blue-200 hover:underline"
          >
            <span>{isAr ? 'صور الشركة الرسمية' : 'Official Gallery'}</span>
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}

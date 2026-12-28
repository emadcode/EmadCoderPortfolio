import type { LaptopPartId } from './three/LaptopDiagnosticScene.js';

interface LaptopTechnicalDiagramProps {
  modelName: string;
  modelNumber: string;
  fanCount: 0 | 1 | 2 | 3;
  ssdFormFactor: 'M.2 2230' | 'M.2 2242' | 'M.2 2280' | 'Soldered';
  ramSoldered: boolean;
  hasSecondarySsdBay?: boolean;
  batteryLabel: string;
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId) => void;
  isAr: boolean;
}

/**
 * Crisp 2D orthographic technical layout blueprint derived from each laptop's
 * verified architecture specs (fan count, RAM layout, SSD form factor, Wi-Fi, battery, speakers).
 * Clearly labeled as an illustrative layout — never represented as official OEM CAD.
 */
export function LaptopTechnicalDiagram({
  modelName,
  modelNumber,
  fanCount,
  ssdFormFactor,
  ramSoldered,
  hasSecondarySsdBay = false,
  batteryLabel,
  selectedPart,
  onSelectPart,
  isAr,
}: LaptopTechnicalDiagramProps) {
  const isSel = (id: LaptopPartId) => selectedPart === id;
  const fillFor = (id: LaptopPartId, base: string) => (isSel(id) ? '#377DFF' : base);
  const strokeFor = (id: LaptopPartId) => (isSel(id) ? '#93C5FD' : '#475569');

  const ssdWidth = ssdFormFactor === 'M.2 2230' ? 92 : ssdFormFactor === 'M.2 2242' ? 128 : 185;

  return (
    <div className="border-b border-[var(--hairline)] bg-[#0E131B] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-slate-300">
        <span>
          {isAr
            ? `مخطط تقني تقريبي — ${modelName} (${modelNumber})`
            : `ORTHOGRAPHIC LAYOUT — ${modelName} (${modelNumber})`}
        </span>
        <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-amber-300">
          {isAr ? 'مخطط توضيحي · ليس CAD رسمي' : 'Illustrative · Not OEM CAD'}
        </span>
      </div>

      <svg
        viewBox="0 0 760 470"
        className="mx-auto h-auto w-full max-w-3xl select-none"
        role="img"
        aria-label={isAr ? `مخطط تقني لمكونات ${modelName}` : `Technical internal layout diagram for ${modelName}`}
      >
        {/* Subtle blueprint grid */}
        <defs>
          <pattern id="bp-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="760" height="470" fill="url(#bp-grid)" rx="10" />

        {/* Outer Chassis Perimeter */}
        <rect x="28" y="24" width="704" height="422" rx="22" fill="#141B26" stroke="#334155" strokeWidth="2.5" />
        {/* Captive screw marks */}
        {[
          [50, 46], [260, 46], [500, 46], [710, 46],
          [50, 424], [260, 424], [500, 424], [710, 424],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
        ))}

        {/* System Board Outline */}
        <g
          className="cursor-pointer transition-opacity hover:opacity-95"
          onClick={() => onSelectPart('motherboard')}
        >
          <path
            d="M 68 80 L 692 80 L 692 268 L 650 296 L 190 296 L 160 264 L 68 264 Z"
            fill={fillFor('motherboard', '#0F2233')}
            stroke={strokeFor('motherboard')}
            strokeWidth="2"
          />
          <text x="380" y="102" textAnchor="middle" fill="#93C5FD" fontSize="11" fontFamily="monospace" fontWeight="600">
            SYSTEM BOARD (PCB)
          </text>
        </g>

        {/* CPU / SoC Coldplate Zone */}
        <g className="cursor-pointer" onClick={() => onSelectPart('cooling')}>
          <rect x="330" y="128" width="90" height="68" rx="6" fill="#7C4A28" stroke="#D97706" strokeWidth="1.6" />
          <text x="375" y="166" textAnchor="middle" fill="#FEF3C7" fontSize="11" fontFamily="monospace" fontWeight="700">
            CPU / SoC
          </text>
        </g>

        {/* Model-Matched Cooling Assembly */}
        <g className="cursor-pointer" onClick={() => onSelectPart('cooling')}>
          {fanCount >= 1 && (
            <>
              <rect x="96" y="42" width="142" height="28" rx="4" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
              <text x="167" y="60" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="monospace">
                HEATSINK FINS
              </text>
              <circle cx="167" cy="148" r="56" fill={fillFor('cooling', '#1F2937')} stroke={strokeFor('cooling')} strokeWidth="2" />
              <circle cx="167" cy="148" r="18" fill="#475569" />
              <text x="167" y="152" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">
                FAN 1
              </text>
              <path d="M 330 156 Q 260 156 220 140" fill="none" stroke="#EA580C" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
            </>
          )}
          {fanCount >= 2 && (
            <>
              <rect x="522" y="42" width="142" height="28" rx="4" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
              <text x="593" y="60" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="monospace">
                HEATSINK FINS
              </text>
              <circle cx="593" cy="148" r="56" fill={fillFor('cooling', '#1F2937')} stroke={strokeFor('cooling')} strokeWidth="2" />
              <circle cx="593" cy="148" r="18" fill="#475569" />
              <text x="593" y="152" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="monospace">
                FAN 2
              </text>
              <path d="M 420 156 Q 490 156 540 140" fill="none" stroke="#EA580C" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
            </>
          )}
          {fanCount === 3 && (
            <>
              <circle cx="380" cy="112" r="32" fill={fillFor('cooling', '#1F2937')} stroke={strokeFor('cooling')} strokeWidth="2" />
              <circle cx="380" cy="112" r="10" fill="#475569" />
              <text x="380" y="115" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="monospace">
                FAN 3
              </text>
            </>
          )}
          {fanCount === 0 && (
            <rect x="200" y="114" width="360" height="24" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="1.4" />
          )}
        </g>

        {/* RAM SO-DIMM Slots */}
        <g className="cursor-pointer" onClick={() => onSelectPart('ram')}>
          <rect x="204" y="214" width="176" height="32" rx="4" fill={fillFor('ram', ramSoldered ? '#1E293B' : '#065F46')} stroke={strokeFor('ram')} strokeWidth="1.6" />
          <text x="292" y="234" textAnchor="middle" fill="#ECFDF5" fontSize="10" fontFamily="monospace" fontWeight="600">
            {ramSoldered ? 'SOLDERED DRAM BANK' : 'SO-DIMM SLOT 1'}
          </text>
          <rect x="204" y="252" width="176" height="32" rx="4" fill={fillFor('ram', '#047857')} stroke={strokeFor('ram')} strokeWidth="1.6" />
          <text x="292" y="272" textAnchor="middle" fill="#ECFDF5" fontSize="10" fontFamily="monospace" fontWeight="600">
            {ramSoldered ? 'SO-DIMM SLOT (OPEN)' : 'SO-DIMM SLOT 2'}
          </text>
        </g>

        {/* M.2 NVMe SSD Bay(s) */}
        <g className="cursor-pointer" onClick={() => onSelectPart('ssd')}>
          <rect x="442" y="220" width={ssdWidth} height="36" rx="4" fill={fillFor('ssd', '#1E3A8A')} stroke={strokeFor('ssd')} strokeWidth="1.6" />
          <text x={442 + ssdWidth / 2} y="242" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontFamily="monospace" fontWeight="600">
            {ssdFormFactor}
          </text>
          {hasSecondarySsdBay && (
            <>
              <rect
                x="442"
                y="262"
                width={ssdWidth}
                height="24"
                rx="4"
                fill="rgba(30,58,138,0.28)"
                stroke="#60A5FA"
                strokeDasharray="4 3"
                strokeWidth="1.3"
              />
              <text x={442 + ssdWidth / 2} y="278" textAnchor="middle" fill="#93C5FD" fontSize="9" fontFamily="monospace">
                SLOT 2 (EXPANSION)
              </text>
            </>
          )}
        </g>

        {/* Wi-Fi 6E Card */}
        <g className="cursor-pointer" onClick={() => onSelectPart('wifi')}>
          <rect x="608" y="122" width="66" height="62" rx="4" fill={fillFor('wifi', '#0F4B43')} stroke={strokeFor('wifi')} strokeWidth="1.6" />
          <text x="641" y="150" textAnchor="middle" fill="#CCFBF1" fontSize="9.5" fontFamily="monospace" fontWeight="600">
            Wi-Fi 6E
          </text>
          <text x="641" y="164" textAnchor="middle" fill="#99F6E4" fontSize="8" fontFamily="monospace">
            M.2 2230
          </text>
        </g>

        {/* Multi-Cell Battery Pack */}
        <g className="cursor-pointer" onClick={() => onSelectPart('battery')}>
          <rect x="132" y="318" width="496" height="92" rx="10" fill={fillFor('battery', '#1F242D')} stroke={strokeFor('battery')} strokeWidth="2" />
          <line x1="297" y1="318" x2="297" y2="410" stroke="#334155" strokeWidth="1.5" />
          <line x1="463" y1="318" x2="463" y2="410" stroke="#334155" strokeWidth="1.5" />
          <text x="380" y="358" textAnchor="middle" fill="#F1F5F9" fontSize="13" fontFamily="monospace" fontWeight="700">
            {batteryLabel}
          </text>
          <text x="380" y="380" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">
            JBAT1 CABLE — DISCONNECT BEFORE SERVICING
          </text>
        </g>

        {/* Left & Right Stereo Speakers */}
        <g className="cursor-pointer" onClick={() => onSelectPart('speakers')}>
          <rect x="46" y="318" width="68" height="92" rx="8" fill={fillFor('speakers', '#252B36')} stroke={strokeFor('speakers')} strokeWidth="1.6" />
          <circle cx="80" cy="350" r="14" fill="#334155" stroke="#9A6B4A" strokeWidth="1.5" />
          <circle cx="80" cy="382" r="12" fill="#334155" stroke="#64748B" strokeWidth="1.2" />
          <rect x="646" y="318" width="68" height="92" rx="8" fill={fillFor('speakers', '#252B36')} stroke={strokeFor('speakers')} strokeWidth="1.6" />
          <circle cx="680" cy="350" r="14" fill="#334155" stroke="#9A6B4A" strokeWidth="1.5" />
          <circle cx="680" cy="382" r="12" fill="#334155" stroke="#64748B" strokeWidth="1.2" />
        </g>

        {/* Side I/O indicators */}
        <g className="cursor-pointer" onClick={() => onSelectPart('ports')}>
          <rect x="16" y="128" width="12" height="98" rx="3" fill={fillFor('ports', '#3B82F6')} />
          <rect x="732" y="128" width="12" height="122" rx="3" fill={fillFor('ports', '#3B82F6')} />
        </g>
      </svg>

      <p className="mt-2.5 text-center font-mono-tech text-[10px] text-slate-400">
        {isAr
          ? 'انقر على أي منطقة داخل المخطط لتحديد القطعة وعرض مواصفاتها الموثقة.'
          : 'Click any block on the blueprint to highlight that component and inspect its verified specs.'}
      </p>
    </div>
  );
}

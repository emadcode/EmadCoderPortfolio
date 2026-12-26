import { ShieldCheck } from 'lucide-react';

interface SmartCashArchitectureVisualProps {
  compact?: boolean;
}

export function SmartCashArchitectureVisual({ compact = false }: SmartCashArchitectureVisualProps) {
  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-[#222836] bg-[#070B14] ${
        compact ? 'aspect-[16/10] p-4' : 'aspect-[16/10] p-6 sm:p-8'
      }`}
    >
      {/* Background PCB Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(55,125,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(55,125,255,0.12) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      {/* Glow Spots */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[#377DFF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[#F59E0B]/15 blur-3xl" />

      <div className="relative z-10 mb-4 flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#F59E0B]">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Private Architecture Schematic · Approved Overview</span>
      </div>

      <svg
        viewBox="0 0 640 210"
        className="relative z-10 w-full max-w-xl"
        role="img"
        aria-label="Encrypted Android Companion to Cloud Event Processor to Authorized Platform webhook architecture"
      >
        <defs>
          <linearGradient id="beamBlue" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#377DFF" />
          </linearGradient>
          <linearGradient id="beamAmber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#377DFF" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>

        {/* Connection Lines */}
        <path d="M 162 105 L 250 105" stroke="url(#beamBlue)" strokeWidth="2.5" strokeDasharray="6 6">
          <animate attributeName="stroke-dashoffset" values="24;0" dur="1.4s" repeatCount="indefinite" />
        </path>
        <path d="M 390 105 L 478 105" stroke="url(#beamAmber)" strokeWidth="2.5" strokeDasharray="6 6">
          <animate attributeName="stroke-dashoffset" values="24;0" dur="1.4s" repeatCount="indefinite" />
        </path>

        {/* Node 1: Android Companion */}
        <g transform="translate(32, 42)">
          <rect width="130" height="126" rx="14" fill="#0F172A" stroke="#377DFF" strokeWidth="1.5" />
          <rect x="44" y="18" width="42" height="62" rx="6" fill="#080D1A" stroke="#38BDF8" strokeWidth="1.5" />
          <circle cx="65" cy="70" r="2.5" fill="#38BDF8" />
          <text x="65" y="100" textAnchor="middle" fill="#F5F7FA" fontSize="11" fontFamily="monospace" fontWeight="700">
            ANDROID NODE
          </text>
          <text x="65" y="114" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">
            Kotlin Companion
          </text>
        </g>

        {/* Node 2: Cloud Processor */}
        <g transform="translate(250, 32)">
          <rect width="140" height="146" rx="16" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
          <polygon points="70,28 102,46 102,78 70,96 38,78 38,46" fill="#080D1A" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="70" cy="62" r="9" fill="#377DFF" opacity="0.85">
            <animate attributeName="r" values="8;11;8" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <text x="70" y="118" textAnchor="middle" fill="#F5F7FA" fontSize="11" fontFamily="monospace" fontWeight="700">
            CLOUD BRIDGE
          </text>
          <text x="70" y="133" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">
            Isolated Verification
          </text>
        </g>

        {/* Node 3: Authorized Platform */}
        <g transform="translate(478, 42)">
          <rect width="130" height="126" rx="14" fill="#0F172A" stroke="#10B981" strokeWidth="1.5" />
          <rect x="34" y="28" width="62" height="12" rx="3" fill="#080D1A" stroke="#10B981" strokeWidth="1.3" />
          <rect x="34" y="47" width="62" height="12" rx="3" fill="#080D1A" stroke="#10B981" strokeWidth="1.3" />
          <rect x="34" y="66" width="62" height="12" rx="3" fill="#080D1A" stroke="#10B981" strokeWidth="1.3" />
          <text x="65" y="100" textAnchor="middle" fill="#F5F7FA" fontSize="11" fontFamily="monospace" fontWeight="700">
            CONSUMER API
          </text>
          <text x="65" y="114" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">
            Signed Webhook
          </text>
        </g>

        {/* Pulse Labels */}
        <text x="206" y="92" textAnchor="middle" fill="#38BDF8" fontSize="8" fontFamily="monospace">
          TLS EVENT
        </text>
        <text x="434" y="92" textAnchor="middle" fill="#F59E0B" fontSize="8" fontFamily="monospace">
          HMAC SIG
        </text>
      </svg>

      <p className="relative z-10 mt-3 text-center font-mono-tech text-[10px] text-[#8B93A1]">
        Zero credentials, transaction records, or private endpoints exposed.
      </p>
    </div>
  );
}

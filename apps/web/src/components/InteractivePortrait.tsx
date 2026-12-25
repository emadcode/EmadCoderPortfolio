import { ExternalLink, Scan, ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

interface InteractivePortraitProps {
  imageUrl?: string;
  size?: 'md' | 'lg';
}

export function InteractivePortrait({ imageUrl, size = 'lg' }: InteractivePortraitProps) {
  const { reducedMotion, language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const fallbackLocal = `${baseUrl}images/emad-github-avatar.jpg`;
  const [src, setSrc] = useState(imageUrl || fallbackLocal);
  const [depthScan, setDepthScan] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const ry = (nx - 0.5) * 14;
    const rx = (0.5 - ny) * 14;
    frameRef.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    setGlare({ x: nx * 100, y: ny * 100 });
  };

  const onLeave = () => {
    if (!frameRef.current) return;
    frameRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <div className={`relative mx-auto ${size === 'lg' ? 'max-w-sm' : 'max-w-[260px]'}`} data-cursor="VIEW">
      <div
        ref={frameRef}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#0A0E17] p-2.5 shadow-2xl transition-transform duration-200 ease-out will-change-transform"
      >
        {/* Corner Telemetry Brackets */}
        <span className="pointer-events-none absolute left-2 top-2 z-20 h-4 w-4 border-l-2 border-t-2 border-[#377DFF]" />
        <span className="pointer-events-none absolute right-2 top-2 z-20 h-4 w-4 border-r-2 border-t-2 border-[#F59E0B]" />
        <span className="pointer-events-none absolute bottom-2 left-2 z-20 h-4 w-4 border-b-2 border-l-2 border-[#F59E0B]" />
        <span className="pointer-events-none absolute bottom-2 right-2 z-20 h-4 w-4 border-b-2 border-r-2 border-[#377DFF]" />

        <div className="relative overflow-hidden rounded-xl bg-[#0D121D]">
          <img
            src={src}
            alt="Emad Abdelhalim Ahmed (Emad Coder) real profile photo from GitHub"
            onError={() => {
              if (src !== fallbackLocal) setSrc(fallbackLocal);
            }}
            className="aspect-square w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {/* Pointer-responsive subtle glare */}
          {!reducedMotion && (
            <div
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(56,189,248,0.22), transparent 55%)`,
              }}
            />
          )}
          {/* Toggleable Depth Scan Telemetry Overlay (never distorts face) */}
          {depthScan && (
            <div
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full w-full opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.45) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
              <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#38BDF8] shadow-[0_0_16px_4px_rgba(56,189,248,0.85)]" />
            </div>
          )}
          <button
            type="button"
            onClick={() => setDepthScan(!depthScan)}
            aria-pressed={depthScan}
            className={`absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-tech text-[9px] uppercase backdrop-blur transition ${
              depthScan
                ? 'border-[#38BDF8] bg-[#38BDF8]/25 text-white'
                : 'border-white/20 bg-black/55 text-[#CBD5E1] hover:border-[#38BDF8]'
            }`}
          >
            <Scan className="h-3 w-3" />
            <span>{depthScan ? 'SCAN ON' : 'DEPTH SCAN'}</span>
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06080C] via-[#06080C]/80 to-transparent p-3.5 pt-10">
            <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
              <span className="inline-flex items-center gap-1 font-medium text-[#34D399]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {isAr ? 'صورة GitHub الحقيقية' : 'VERIFIED GITHUB AVATAR'}
              </span>
              <a
                href="https://github.com/emadcode"
                target="_blank"
                rel="noreferrer"
                className="pointer-events-auto inline-flex items-center gap-1 font-medium text-[#60A5FA] hover:underline"
              >
                <span>@emadcode</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

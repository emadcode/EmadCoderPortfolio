import { Code2, Layers, Palette } from 'lucide-react';

export function LaRoseLibraryVisual() {
  return (
    <div className="relative flex min-h-[220px] flex-col justify-between gap-4 overflow-hidden rounded-xl border border-[#222836] bg-[#080B12] p-4 sm:aspect-[16/10] sm:p-7">
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#377DFF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-[#F59E0B]/12 blur-3xl" />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px]">
        <span className="rounded border border-[#377DFF]/40 bg-[#377DFF]/10 px-2.5 py-1 uppercase text-[#377DFF]">
          Open-Source React Library
        </span>
        <span className="text-[#8B93A1]">emadcode/LaRose.js</span>
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-4">
        <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 sm:p-4">
          <Layers className="h-4 w-4 text-[#377DFF] sm:h-5 sm:w-5" />
          <p className="mt-2 font-display text-xl font-bold text-white sm:mt-3 sm:text-3xl">58+</p>
          <p className="mt-0.5 break-words font-mono-tech text-[9px] uppercase leading-tight text-[#8B93A1] sm:text-[10px]">
            UI Components
          </p>
        </div>
        <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 sm:p-4">
          <Code2 className="h-4 w-4 text-[#F59E0B] sm:h-5 sm:w-5" />
          <p className="mt-2 font-display text-xl font-bold text-white sm:mt-3 sm:text-3xl">23+</p>
          <p className="mt-0.5 break-words font-mono-tech text-[9px] uppercase leading-tight text-[#8B93A1] sm:text-[10px]">
            Custom Hooks
          </p>
        </div>
        <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 sm:p-4">
          <Palette className="h-4 w-4 text-[#10B981] sm:h-5 sm:w-5" />
          <p className="mt-2 truncate font-display text-lg font-bold text-white sm:mt-3 sm:text-3xl">
            Theme
          </p>
          <p className="mt-0.5 break-words font-mono-tech text-[9px] uppercase leading-tight text-[#8B93A1] sm:text-[10px]">
            Design Tokens
          </p>
        </div>
      </div>

      <p className="relative z-10 font-mono-tech text-[10px] leading-relaxed text-[#8B93A1]">
        Verified GitHub Repository Showcase (live demo domain excluded after verification mismatch).
      </p>
    </div>
  );
}

import { Code2, Layers, Palette } from 'lucide-react';

export function LaRoseLibraryVisual() {
  return (
    <div className="relative flex aspect-[16/10] flex-col justify-between overflow-hidden rounded-xl border border-[#222836] bg-[#080B12] p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#377DFF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-[#F59E0B]/12 blur-3xl" />

      <div className="relative z-10 flex items-center justify-between font-mono-tech text-[10px]">
        <span className="rounded border border-[#377DFF]/40 bg-[#377DFF]/10 px-2.5 py-1 uppercase text-[#377DFF]">
          Open-Source React Library
        </span>
        <span className="text-[#8B93A1]">emadcode/LaRose.js</span>
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <Layers className="h-5 w-5 text-[#377DFF]" />
          <p className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">58+</p>
          <p className="font-mono-tech text-[10px] uppercase text-[#8B93A1]">UI Components</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <Code2 className="h-5 w-5 text-[#F59E0B]" />
          <p className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">23+</p>
          <p className="font-mono-tech text-[10px] uppercase text-[#8B93A1]">Custom Hooks</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
          <Palette className="h-5 w-5 text-[#10B981]" />
          <p className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">Theme</p>
          <p className="font-mono-tech text-[10px] uppercase text-[#8B93A1]">Design Tokens</p>
        </div>
      </div>

      <p className="relative z-10 font-mono-tech text-[10px] text-[#8B93A1]">
        Verified GitHub Repository Showcase (live demo domain excluded after verification mismatch).
      </p>
    </div>
  );
}

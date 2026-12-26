import { lazy, Suspense, useState } from 'react';

const LazyEcoAssistant = lazy(() =>
  import('./EcoAssistant.js').then((m) => ({ default: m.EcoAssistant })),
);

/**
 * Lightweight floating trigger so heavy E.C.O voice/hardware logic
 * (including VERIFIED_PC_COMPONENTS and zod validation) is NEVER fetched on initial paint.
 */
export function AIAssistantWidget() {
  const [activated, setActivated] = useState(false);

  if (activated) {
    return (
      <Suspense fallback={null}>
        <LazyEcoAssistant defaultOpen />
      </Suspense>
    );
  }

  return (
    <div className="fixed bottom-4 end-4 z-40 sm:bottom-5 sm:end-5">
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label="Open E.C.O Intelligent Assistant"
        className="group flex min-h-11 items-center gap-2 rounded-full border border-[var(--accent)]/45 bg-[#0A0F1A] px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:border-[var(--accent)] hover:bg-[#111827] sm:px-4"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" aria-hidden="true" />
        <span className="hidden font-mono-tech text-xs tracking-widest sm:inline">E.C.O</span>
      </button>
    </div>
  );
}

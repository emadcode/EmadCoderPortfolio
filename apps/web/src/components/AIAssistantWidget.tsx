import { lazy, Suspense, useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

const LazyEcoAssistant = lazy(() =>
  import('./EcoAssistant.js').then((m) => ({ default: m.EcoAssistant })),
);

/**
 * Lightweight floating trigger so heavy E.C.O voice/hardware logic
 * (including VERIFIED_PC_COMPONENTS and zod validation) is NEVER fetched on initial paint.
 */
export function AIAssistantWidget() {
  const [activated, setActivated] = useState(false);
  const { theme, language, ecoOpenRequest } = useAppStore();
  const isLight = theme === 'light';
  const isAr = language === 'ar';

  // Auto-mount & open lazy EcoAssistant whenever a page CTA requests it or Alt+E is pressed
  useEffect(() => {
    if (ecoOpenRequest && !activated) {
      setActivated(true);
    }
  }, [ecoOpenRequest, activated]);

  useEffect(() => {
    if (activated) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        setActivated(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activated]);

  if (activated) {
    return (
      <Suspense fallback={null}>
        <LazyEcoAssistant defaultOpen />
      </Suspense>
    );
  }

  return (
    <div className="fixed bottom-4 end-4 z-50 sm:bottom-5 sm:end-5">
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={isAr ? 'فتح المساعد الذكي E.C.O (Alt+E)' : 'Open E.C.O Intelligent Assistant (Alt+E)'}
        className={`group flex min-h-11 touch-manipulation items-center gap-2 rounded-full border px-3.5 py-2.5 text-sm font-semibold shadow-lg transition sm:px-4 ${
          isLight
            ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            : 'border-[var(--accent)]/45 bg-[#0A0F1A] text-white hover:border-[var(--accent)] hover:bg-[#111827]'
        }`}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]" aria-hidden="true" />
        <span className="hidden font-mono-tech text-xs tracking-widest sm:inline">E.C.O</span>
      </button>
    </div>
  );
}

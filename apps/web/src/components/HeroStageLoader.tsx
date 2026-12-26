import { useProgress } from '@react-three/drei';
import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

interface HeroStageLoaderProps {
  enabled: boolean;
}

/**
 * Tracks REAL GLB / HDRI / texture loading via drei's `useProgress()`.
 * Automatically unmounts when finished — zero stuck 000% or fake progress.
 */
export function HeroStageLoader({ enabled }: HeroStageLoaderProps) {
  const { active, progress, errors } = useProgress();
  const { language, theme } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!enabled || !active || progress >= 100) {
      setTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setTimedOut(true), 30000);
    return () => window.clearTimeout(timer);
  }, [enabled, active, progress]);

  if (!enabled || (!active && errors.length === 0) || (progress >= 100 && errors.length === 0)) {
    return null;
  }

  const pct = Math.min(100, Math.max(0, Math.round(progress)));
  const hasIssue = errors.length > 0 || timedOut;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl px-6 text-center backdrop-blur-sm transition-opacity duration-300 ${
        isLight ? 'bg-white/65 text-[#0F172A]' : 'bg-[#08090C]/60 text-[#F5F7FA]'
      }`}
    >
      {hasIssue ? (
        <div className="space-y-3">
          <p className="font-mono-tech text-xs text-[var(--text-secondary)]">
            {isAr ? 'استغرق تحميل المجسم وقتاً أطول من المعتاد.' : '3D model loading took longer than expected.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#377DFF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#5390FF]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      ) : (
        <div className="w-48 space-y-2.5">
          <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <span>{isAr ? 'تحميل المجسم 3D' : 'Loading 3D Asset'}</span>
            <span className="font-semibold text-[#377DFF]">{pct}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
            <div
              className="h-full rounded-full bg-[#377DFF] transition-all duration-200"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

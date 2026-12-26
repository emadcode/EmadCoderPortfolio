import { useEffect, useRef } from 'react';

/**
 * Compositor-only top scroll progress hairline.
 * Updates directly via requestAnimationFrame with zero React re-renders.
 */
export function RouteProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const progress = Math.min(1, Math.max(0, y / max));
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
      bar.style.opacity = y > 8 && max > 20 ? '1' : '0';
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-[#377DFF] opacity-0 transition-opacity duration-200 will-change-transform rtl:origin-right"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

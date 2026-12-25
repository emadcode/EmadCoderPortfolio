import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

export function CustomCursor() {
  const { cursorEnabled, reducedMotion } = useAppStore();
  const [isTouch, setIsTouch] = useState(true);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ tx: -100, ty: -100, rx: -100, ry: -100 });

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setIsTouch(coarse);
    if (coarse || !cursorEnabled || reducedMotion) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      pos.current.tx = e.clientX;
      pos.current.ty = e.clientY;
      setVisible(true);

      const el = (e.target as HTMLElement | null)?.closest('[data-cursor], a, button, input, select, textarea');
      if (!el) {
        setLabel('');
      } else if (el.matches('input, textarea, select')) {
        setLabel('TEXT');
      } else if (el.getAttribute('data-cursor')) {
        setLabel(el.getAttribute('data-cursor') || '');
      } else {
        setLabel('•');
      }
    };
    const onLeave = () => setVisible(false);

    const tick = () => {
      const p = pos.current;
      p.rx += (p.tx - p.rx) * 0.16;
      p.ry += (p.ty - p.ry) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${p.rx}px, ${p.ry}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${p.tx}px, ${p.ty}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [cursorEnabled, reducedMotion]);

  if (isTouch || !cursorEnabled || reducedMotion) return null;

  const isText = label === 'TEXT';
  const showBadge = label && label !== '•' && label !== 'TEXT';

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[9999] flex items-center justify-center rounded-full border transition-[width,height,opacity,background-color,border-color] duration-200 ${
          !visible || isText ? 'opacity-0' : 'opacity-100'
        } ${
          showBadge
            ? 'h-14 w-14 border-[#377DFF] bg-[#377DFF]/15 backdrop-blur-[2px]'
            : label === '•'
              ? 'h-10 w-10 border-[#377DFF]/80 bg-[#377DFF]/10'
              : 'h-7 w-7 border-[#38BDF8]/60 bg-transparent'
        }`}
      >
        {showBadge && (
          <span className="font-mono-tech text-[9px] font-bold tracking-wider text-white">
            {label}
          </span>
        )}
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[9999] h-1.5 w-1.5 rounded-full bg-[#377DFF] transition-opacity duration-150 ${
          !visible || isText || showBadge ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </>
  );
}

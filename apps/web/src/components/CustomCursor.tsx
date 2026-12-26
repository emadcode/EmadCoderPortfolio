import { useEffect, useRef, useState } from 'react';
import { gsap, registerMotion } from '../lib/motion.js';
import { pointerEngine } from '../lib/pointerEngine.js';
import { useAppStore } from '../store/useAppStore.js';

/**
 * Compositor-pure custom cursor powered by gsap.quickTo() + unified pointerEngine.
 * Avoids backdrop-filter repaints and React re-renders per pointer frame.
 */
export function CustomCursor() {
  const { cursorEnabled, reducedMotion } = useAppStore();
  const [isTouch, setIsTouch] = useState(true);
  const [label, setLabel] = useState('');
  const [visible, setVisible] = useState(false);

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const lastLabelRef = useRef('');
  const lastVisRef = useRef(false);

  useEffect(() => {
    registerMotion();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setIsTouch(coarse);
    if (coarse || !cursorEnabled || reducedMotion) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) return;

    gsap.set([ring, dot], { xPercent: -50, yPercent: -50, x: -120, y: -120 });

    const ringX = gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });
    const ringScale = gsap.quickTo(ring, 'scale', { duration: 0.22, ease: 'power2.out' });
    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });

    return pointerEngine.subscribe((snap) => {
      if (snap.insideViewport !== lastVisRef.current) {
        lastVisRef.current = snap.insideViewport;
        setVisible(snap.insideViewport);
      }
      if (snap.cursorLabel !== lastLabelRef.current) {
        lastLabelRef.current = snap.cursorLabel;
        setLabel(snap.cursorLabel);
      }

      ringX(snap.clientX);
      ringY(snap.clientY);
      ringScale(1 + Math.min(0.16, snap.speed * 0.07));
      dotX(snap.clientX);
      dotY(snap.clientY);
    });
  }, [cursorEnabled, reducedMotion]);

  if (isTouch || !cursorEnabled || reducedMotion) return null;

  const isText = label === 'TEXT';
  const showBadge = Boolean(label && label !== '•' && label !== 'TEXT');

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[9999] flex items-center justify-center rounded-full border transition-[width,height,opacity,background-color,border-color] duration-200 will-change-transform ${
          !visible || isText ? 'opacity-0' : 'opacity-100'
        } ${
          showBadge
            ? 'h-14 w-14 border-[var(--accent)] bg-[var(--accent)]/18'
            : label === '•'
              ? 'h-10 w-10 border-[var(--accent)]/80 bg-[var(--accent)]/10'
              : 'h-7 w-7 border-[#38BDF8]/55 bg-transparent'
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
        className={`pointer-events-none fixed left-0 top-0 z-[9999] h-1.5 w-1.5 rounded-full bg-[var(--accent)] transition-opacity duration-150 will-change-transform ${
          !visible || isText || showBadge ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </>
  );
}

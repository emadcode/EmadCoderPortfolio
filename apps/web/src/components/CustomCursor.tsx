import { useEffect, useRef, useState } from 'react';
import { pointerEngine } from '../lib/pointerEngine.js';
import { useAppStore } from '../store/useAppStore.js';

export function CustomCursor() {
  const { cursorEnabled, reducedMotion } = useAppStore();
  const [isTouch, setIsTouch] = useState(true);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringPos = useRef({ rx: -100, ry: -100 });
  const lastLabelRef = useRef('');
  const lastVisRef = useRef(false);

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setIsTouch(coarse);
    if (coarse || !cursorEnabled || reducedMotion) return;

    return pointerEngine.subscribe((snap) => {
      if (snap.insideViewport !== lastVisRef.current) {
        lastVisRef.current = snap.insideViewport;
        setVisible(snap.insideViewport);
      }
      if (snap.cursorLabel !== lastLabelRef.current) {
        lastLabelRef.current = snap.cursorLabel;
        setLabel(snap.cursorLabel);
      }

      const rp = ringPos.current;
      rp.rx += (snap.clientX - rp.rx) * 0.16;
      rp.ry += (snap.clientY - rp.ry) * 0.16;

      if (ringRef.current) {
        const stretch = 1 + Math.min(0.18, snap.speed * 0.08);
        ringRef.current.style.transform = `translate3d(${rp.rx}px, ${rp.ry}px, 0) translate(-50%, -50%) scale(${stretch.toFixed(3)})`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${snap.clientX}px, ${snap.clientY}px, 0) translate(-50%, -50%)`;
      }
    });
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

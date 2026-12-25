import { type ReactNode, useRef } from 'react';
import { playTick } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';

interface MagneticProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  strength?: number;
}

export function Magnetic({ children, className = '', onClick, strength = 0.28 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { reducedMotion, soundEnabled } = useAppStore();

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * strength;
    const y = (e.clientY - rect.top - rect.height / 2) * strength;
    ref.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  const onLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onMouseEnter={() => playTick(soundEnabled, 640)}
      onClick={() => {
        playTick(soundEnabled, 420);
        onClick?.();
      }}
      className={`inline-block transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

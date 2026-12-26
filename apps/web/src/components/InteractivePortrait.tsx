import { useRef, type MutableRefObject } from 'react';
import { useAppStore } from '../store/useAppStore.js';
import { True3DPortrait } from './three/True3DPortrait.js';

interface InteractivePortraitProps {
  scrollProgressRef?: MutableRefObject<number>;
  size?: 'md' | 'lg' | 'editorial';
}

/**
 * Clean, zero-chrome scroll-driven 3D digital identity portrait.
 * All public mode buttons, color circles, instructions, and badges are removed;
 * customization remains strictly inside the protected /admin Voice & Portrait Studio.
 */
export function InteractivePortrait({
  scrollProgressRef,
  size = 'editorial',
}: InteractivePortraitProps) {
  const defaultRef = useRef(0.5);
  const { portraitColorPreset } = useAppStore();

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <True3DPortrait
        scrollProgressRef={scrollProgressRef ?? defaultRef}
        colorPreset={portraitColorPreset}
        size={size}
      />
    </div>
  );
}

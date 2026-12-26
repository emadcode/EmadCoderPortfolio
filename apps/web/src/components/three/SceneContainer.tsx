import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import { detectDeviceDpr, isWeakDevice, isWebGLAvailable, resolveQualityTier } from '../../lib/webgl.js';
import { useAppStore } from '../../store/useAppStore.js';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface SceneContainerProps {
  children: ReactNode;
  fallback: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  transparent?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function SceneContainer({
  children,
  fallback,
  cameraPosition = [4.2, 2.5, 4.8],
  fov = 42,
  transparent = false,
  className = 'h-[420px] w-full',
  ariaLabel = 'Interactive 3D Scene',
}: SceneContainerProps) {
  const { classicMode, qualityPreset, reducedMotion, theme } = useAppStore();
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [weakDevice] = useState(() => isWeakDevice());
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const hostRef = useRef<HTMLDivElement>(null);
  const isLight = theme === 'light';
  const tier = resolveQualityTier(qualityPreset);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (classicMode || !webglSupported || weakDevice || contextLost) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden ${
        transparent
          ? 'bg-transparent'
          : `rounded-xl border border-[var(--hairline-strong)] ${isLight ? 'bg-[#E6E5E0]' : 'bg-[#11141B]'}`
      } ${className}`}
      role="region"
      aria-label={ariaLabel}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          shadows={tier === 'ultra' ? 'percentage' : tier === 'balanced'}
          dpr={detectDeviceDpr(qualityPreset)}
          frameloop={tabHidden || !inView ? 'never' : reducedMotion ? 'demand' : 'always'}
          camera={{ position: cameraPosition, fov }}
          gl={{
            antialias: tier !== 'performance',
            alpha: transparent,
            powerPreference: tier === 'performance' ? 'low-power' : 'high-performance',
            toneMapping: 4, // ACESFilmicToneMapping
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            gl.domElement.addEventListener('webglcontextlost', onLost, { once: true });
          }}
        >
          {!transparent && <color attach="background" args={[isLight ? '#E6E5E0' : '#11141B']} />}
          <hemisphereLight args={[isLight ? '#FFFFFF' : '#E5E7EB', isLight ? '#C9C8C2' : '#181C24', isLight ? 1.05 : 0.78]} />
          <ambientLight intensity={isLight ? 0.38 : 0.28} />
          <directionalLight position={[5, 8, 5]} intensity={isLight ? 1.65 : 1.75} color="#FFFDF8" castShadow={tier !== 'performance'} />
          <directionalLight position={[-5, 4, 3]} intensity={isLight ? 0.78 : 0.65} color="#EEF3FA" />
          <directionalLight position={[0, 3.5, -5.5]} intensity={isLight ? 0.85 : 0.95} color="#F8FAFC" />
          {children}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}

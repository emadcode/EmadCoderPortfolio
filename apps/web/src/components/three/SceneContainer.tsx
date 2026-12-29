import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { detectDeviceDpr, isWeakDevice, isWebGLAvailable, resolveQualityTier } from '../../lib/webgl.js';
import { useAppStore } from '../../store/useAppStore.js';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode; resetKey?: number; onRetry?: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { resetKey?: number }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="relative h-full w-full">
          {this.props.fallback}
          {this.props.onRetry && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRetry?.();
              }}
              className="absolute bottom-3 end-3 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-white shadow-md hover:bg-[var(--accent-hover)]"
            >
              Retry 3D
            </button>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

interface SceneContainerProps {
  children: ReactNode;
  fallback: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  transparent?: boolean;
  captureEnabled?: boolean;
  renderOnDemand?: boolean;
  loadingOverlay?: ReactNode;
  preferPerformance?: boolean;
  allowWeakDevice?: boolean;
  className?: string;
  ariaLabel?: string;
  resetKey?: number;
  onRetry?: () => void;
}

export function SceneContainer({
  children,
  fallback,
  cameraPosition = [4.2, 2.5, 4.8],
  fov = 42,
  transparent = false,
  captureEnabled = false,
  renderOnDemand = false,
  loadingOverlay,
  preferPerformance = false,
  allowWeakDevice = false,
  className = 'h-[420px] w-full',
  ariaLabel = 'Interactive 3D Scene',
  resetKey,
  onRetry,
}: SceneContainerProps) {
  const { classicMode, qualityPreset, reducedMotion, theme } = useAppStore();
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [weakDevice, setWeakDevice] = useState(() => isWeakDevice());
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const hostRef = useRef<HTMLDivElement>(null);
  const isLight = theme === 'light';
  const tier = resolveQualityTier(weakDevice || compact || (preferPerformance && qualityPreset === 'auto') ? 'performance' : qualityPreset);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [classicMode, contextLost, weakDevice, allowWeakDevice]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => { setWeakDevice(isWeakDevice()); setCompact(window.innerWidth < 768); };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (classicMode || !webglSupported || (weakDevice && !allowWeakDevice) || contextLost) {
    return (
      <div className={`relative ${className}`}>
        {fallback}
        {contextLost && (
          <button
            type="button"
            onClick={() => {
              setContextLost(false);
              onRetry?.();
            }}
            className="absolute bottom-3 end-3 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-white shadow-md hover:bg-[var(--accent-hover)]"
          >
            Retry 3D
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`relative touch-pan-y overflow-hidden ${
        transparent
          ? 'bg-transparent'
          : `rounded-xl border border-[var(--hairline-strong)] ${isLight ? 'bg-[#E6E5E0]' : 'bg-[#11141B]'}`
      } ${className}`}
      role="region"
      aria-label={ariaLabel}
    >
      <WebGLErrorBoundary fallback={fallback} resetKey={resetKey} onRetry={onRetry}>
        <Canvas
          shadows={tier === 'ultra' ? 'percentage' : tier === 'balanced'}
          dpr={detectDeviceDpr(tier)}
          frameloop={tabHidden || !inView ? 'never' : (reducedMotion || renderOnDemand) ? 'demand' : 'always'}
          camera={{ position: cameraPosition, fov }}
          gl={{
            antialias: tier !== 'performance',
            alpha: transparent,
            preserveDrawingBuffer: captureEnabled,
            powerPreference: tier === 'performance' ? 'low-power' : 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isLight ? 1.04 : 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          {children}
        </Canvas>
        {loadingOverlay && <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">{loadingOverlay}</div>}
      </WebGLErrorBoundary>
    </div>
  );
}

import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import { detectDeviceDpr, isWebGLAvailable } from '../../lib/webgl.js';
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
  className?: string;
  ariaLabel?: string;
}

export function SceneContainer({
  children,
  fallback,
  cameraPosition = [4.2, 2.5, 4.8],
  className = 'h-[420px] w-full',
  ariaLabel = 'Interactive 3D Scene',
}: SceneContainerProps) {
  const { classicMode, qualityPreset, reducedMotion, theme } = useAppStore();
  const [webglSupported] = useState(() => isWebGLAvailable());
  const [inView, setInView] = useState(true);
  const hostRef = useRef<HTMLDivElement>(null);
  const isLight = theme === 'light';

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

  if (classicMode || !webglSupported) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden rounded-xl border border-[var(--border-subtle)] ${
        isLight ? 'bg-[#E8EEF8]' : 'bg-[#0B0D12]'
      } ${className}`}
      role="region"
      aria-label={ariaLabel}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          shadows={qualityPreset !== 'low'}
          dpr={detectDeviceDpr(qualityPreset)}
          frameloop={!inView ? 'never' : reducedMotion ? 'demand' : 'always'}
          camera={{ position: cameraPosition, fov: 42 }}
          gl={{ antialias: qualityPreset !== 'low', powerPreference: 'high-performance' }}
        >
          <color attach="background" args={[isLight ? '#E8EEF8' : '#0E121B']} />
          <hemisphereLight args={[isLight ? '#FFFFFF' : '#93C5FD', isLight ? '#CBD5E1' : '#1E293B', isLight ? 1.2 : 0.8]} />
          <ambientLight intensity={isLight ? 0.8 : 0.45} />
          <directionalLight position={[6, 8, 5]} intensity={1.75} color="#FFF7ED" castShadow />
          <pointLight position={[-4, 3, 2]} intensity={1.6} color="#377DFF" />
          <pointLight position={[4, 2, -2]} intensity={1.1} color="#F59E0B" />
          {children}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}

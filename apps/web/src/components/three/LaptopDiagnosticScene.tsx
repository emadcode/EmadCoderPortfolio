import { ContactShadows, Environment, Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';

export type LaptopPartId = 'display' | 'keyboard' | 'ports' | 'cooling' | 'ssd' | 'ram' | 'battery';

interface LaptopDiagnosticSceneProps {
  modelVariant?: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
  showHotspots?: boolean;
  openInternals?: boolean;
}

const LAPTOP_CAMERA_VIEWS: Record<LaptopPartId | 'overview', { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [3.2, 2.0, 4.1], target: [0, 0.72, 0] },
  display: { pos: [0.0, 1.45, 3.2], target: [0, 1.05, -0.35] },
  keyboard: { pos: [0.35, 2.5, 2.1], target: [0, 0.25, 0.25] },
  ports: { pos: [3.2, 0.65, 0.4], target: [0.75, 0.15, 0] },
  cooling: { pos: [-2.8, 1.25, -2.6], target: [-0.2, 0.3, -0.45] },
  ssd: { pos: [-2.1, 1.65, 1.9], target: [0.15, 0.2, 0.1] },
  ram: { pos: [2.0, 1.65, 1.9], target: [-0.15, 0.2, 0.1] },
  battery: { pos: [0.3, 1.5, 2.8], target: [0, 0.15, 0.45] },
};

const LAPTOP_HOTSPOTS: Array<{ id: LaptopPartId; label: string; pos: [number, number, number] }> = [
  { id: 'display', label: 'Display', pos: [0, 1.38, -0.45] },
  { id: 'keyboard', label: 'Keyboard', pos: [0, 0.28, 0.38] },
  { id: 'ports', label: 'I/O Ports', pos: [1.18, 0.18, 0.1] },
  { id: 'cooling', label: 'Thermals', pos: [-0.85, 0.42, -0.58] },
  { id: 'ssd', label: 'NVMe', pos: [0.65, 0.28, 0.22] },
  { id: 'battery', label: 'Battery', pos: [0, 0.22, 0.92] },
];

function LaptopInner({
  modelVariant = 'gaming',
  selectedPart,
  onSelectPart,
  showHotspots = false,
}: LaptopDiagnosticSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.pos));
  const goalTarget = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.target));
  const transitioning = useRef(true);

  const { theme, reducedMotion } = useAppStore();
  const isLight = theme === 'light';

  useEffect(() => {
    const v = selectedPart ? LAPTOP_CAMERA_VIEWS[selectedPart] : LAPTOP_CAMERA_VIEWS.overview;
    goalPos.current.set(...v.pos);
    goalTarget.current.set(...v.target);
    transitioning.current = true;
  }, [selectedPart, modelVariant]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (transitioning.current && !userDragging.current && controlsRef.current) {
      camera.position.lerp(goalPos.current, reducedMotion ? 1 : 1 - Math.exp(-5 * delta));
      controlsRef.current.target.lerp(goalTarget.current, reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta));
      controlsRef.current.update();
      if (
        camera.position.distanceTo(goalPos.current) < 0.03 &&
        controlsRef.current.target.distanceTo(goalTarget.current) < 0.03
      ) {
        transitioning.current = false;
      }
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={1.9}
        maxDistance={7.5}
        maxPolarAngle={Math.PI * 0.49}
        onStart={() => {
          userDragging.current = true;
          transitioning.current = false;
        }}
        onEnd={() => {
          userDragging.current = false;
        }}
      />

      <Environment preset="studio" environmentIntensity={isLight ? 1.15 : 1.0} />
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E2E8F0', isLight ? '#CBD5E1' : '#1E293B', isLight ? 1.3 : 1.0]} />
      <directionalLight position={[4.5, 6.5, 4.5]} intensity={2.6} color="#FFF9F0" castShadow />
      <spotLight position={[-4, 3.5, -2.5]} intensity={2.6} angle={0.6} penumbra={0.8} color="#93C5FD" />

      {/* Grounded Contact Shadows sitting at EXACT y = 0 (alignBottomToZero guarantees zero clipping!) */}
      <ContactShadows
        position={[0, 0, 0]}
        opacity={isLight ? 0.42 : 0.72}
        scale={5.8}
        blur={2.4}
        far={2.6}
        color={isLight ? '#334155' : '#000000'}
      />

      <NormalizedGLBPart
        url={modelVariant === 'gaming' ? HARDWARE_MODELS.laptopGaming : HARDWARE_MODELS.laptopPro}
        targetMaxSize={2.7}
        alignBottomToZero
        rotation={modelVariant === 'gaming' ? [0, -Math.PI * 0.25, 0] : [0, 0, 0]}
        envIntensity={1.65}
      />

      {showHotspots &&
        LAPTOP_HOTSPOTS.map((h) => {
          const active = selectedPart === h.id;
          return (
            <Html key={h.id} position={h.pos} center style={{ pointerEvents: 'auto' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPart?.(h.id);
                }}
                className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold backdrop-blur-md transition ${
                  active
                    ? 'scale-105 border-[#377DFF] bg-[#377DFF] text-white'
                    : isLight
                      ? 'border-black/15 bg-white/90 text-[#0F172A]'
                      : 'border-white/25 bg-[#0B0E14]/85 text-[#F5F7FA]'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[#38BDF8]'}`} />
                {h.label}
              </button>
            </Html>
          );
        })}
    </>
  );
}

export function LaptopDiagnosticScene(props: LaptopDiagnosticSceneProps) {
  return (
    <Suspense fallback={null}>
      <LaptopInner {...props} />
    </Suspense>
  );
}

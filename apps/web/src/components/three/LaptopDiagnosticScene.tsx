import { ContactShadows, Environment, Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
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
  lidClosed?: boolean;
}

const LAPTOP_CAMERA_VIEWS: Record<
  LaptopPartId | 'overview' | 'internals',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [3.2, 2.0, 4.1], target: [0, 0.72, 0] },
  display: { pos: [0.0, 1.45, 3.2], target: [0, 1.05, -0.35] },
  keyboard: { pos: [0.35, 2.5, 2.1], target: [0, 0.25, 0.25] },
  ports: { pos: [3.2, 0.65, 0.4], target: [0.75, 0.15, 0] },
  cooling: { pos: [-2.8, 1.25, -2.6], target: [-0.2, 0.3, -0.45] },
  ssd: { pos: [-1.8, 2.0, 1.7], target: [0.22, 0.2, 0.12] },
  ram: { pos: [1.8, 2.0, 1.7], target: [-0.22, 0.2, 0.12] },
  battery: { pos: [0.3, 1.85, 2.5], target: [0, 0.15, 0.45] },
  internals: { pos: [0.0, 3.4, 2.1], target: [0, 0.2, 0.1] },
};

const LAPTOP_HOTSPOTS: Array<{ id: LaptopPartId; label: string; pos: [number, number, number] }> = [
  { id: 'display', label: 'Display', pos: [0, 1.42, -0.48] },
  { id: 'keyboard', label: 'Keyboard', pos: [-0.1, 0.36, 0.45] },
  { id: 'ports', label: 'I/O Ports', pos: [1.26, 0.2, 0.12] },
  { id: 'cooling', label: 'Thermals', pos: [-0.95, 0.44, -0.62] },
  { id: 'ram', label: 'SO-DIMM RAM', pos: [-0.45, 0.32, 0.02] },
  { id: 'ssd', label: 'M.2 NVMe', pos: [0.65, 0.32, 0.22] },
  { id: 'battery', label: 'Battery', pos: [0.02, 0.28, 0.96] },
];

function SoftLaptopFloorShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
      grad.addColorStop(0, 'rgba(0,0,0,0.52)');
      grad.addColorStop(0.58, 'rgba(0,0,0,0.2)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
      <planeGeometry args={[4.2, 4.2]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function LaptopInternalLayout({
  visible,
  onSelectPart,
}: {
  visible: boolean;
  onSelectPart?: (id: LaptopPartId) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { reducedMotion } = useAppStore();

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const targetY = visible ? 0.22 : -0.05;
    groupRef.current.position.y = THREE.MathUtils.damp(
      groupRef.current.position.y,
      targetY,
      reducedMotion ? 1 : 8,
      delta,
    );
  });

  if (!visible) return null;

  return (
    <group ref={groupRef} position={[0, 0.22, 0.1]}>
      {/* PCB Outline Tray */}
      <mesh position={[0, 0.02, -0.06]}>
        <boxGeometry args={[1.68, 0.025, 0.96]} />
        <meshStandardMaterial color="#0F172A" roughness={0.55} metalness={0.35} transparent opacity={0.92} />
      </mesh>
      {/* Dual Cooling Fans + Copper Heatpipes */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('cooling');
        }}
      >
        <mesh position={[-0.56, 0.05, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0.56, 0.05, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.055, -0.26]}>
          <boxGeometry args={[1.06, 0.02, 0.045]} />
          <meshStandardMaterial color="#C26D3A" metalness={0.88} roughness={0.22} />
        </mesh>
      </group>
      {/* Dual SO-DIMM RAM Modules */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('ram');
        }}
      >
        <mesh position={[-0.22, 0.05, 0.02]}>
          <boxGeometry args={[0.42, 0.024, 0.13]} />
          <meshStandardMaterial color="#10B981" metalness={0.35} roughness={0.4} emissive="#10B981" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[-0.22, 0.05, 0.19]}>
          <boxGeometry args={[0.42, 0.024, 0.13]} />
          <meshStandardMaterial color="#10B981" metalness={0.35} roughness={0.4} emissive="#10B981" emissiveIntensity={0.25} />
        </mesh>
      </group>
      {/* M.2 NVMe SSD Bay */}
      <mesh
        position={[0.44, 0.05, 0.08]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('ssd');
        }}
      >
        <boxGeometry args={[0.48, 0.025, 0.14]} />
        <meshStandardMaterial color="#377DFF" metalness={0.55} roughness={0.3} emissive="#377DFF" emissiveIntensity={0.35} />
      </mesh>
      {/* Lithium-Polymer Battery Pack */}
      <mesh
        position={[0, 0.045, 0.56]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('battery');
        }}
      >
        <boxGeometry args={[1.42, 0.045, 0.36]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.25} roughness={0.5} emissive="#F59E0B" emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
}

function LaptopInner({
  modelVariant = 'gaming',
  selectedPart,
  onSelectPart,
  showHotspots = false,
  openInternals = false,
  lidClosed = false,
}: LaptopDiagnosticSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const chassisRef = useRef<THREE.Group>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.pos));
  const goalTarget = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.target));
  const transitioning = useRef(true);

  const { theme, reducedMotion } = useAppStore();
  const isLight = theme === 'light';

  useEffect(() => {
    const viewKey = openInternals && !selectedPart ? 'internals' : selectedPart ?? 'overview';
    const v = LAPTOP_CAMERA_VIEWS[viewKey];
    goalPos.current.set(...v.pos);
    goalTarget.current.set(...v.target);
    transitioning.current = true;
  }, [selectedPart, modelVariant, openInternals]);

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
    if (chassisRef.current) {
      // Simulate closed-lid transport profile gently without distorting GLB mesh vertices
      const targetScaleY = lidClosed ? 0.3 : 1.0;
      const targetPosY = lidClosed ? 0.0 : 0.0;
      chassisRef.current.scale.y = THREE.MathUtils.damp(
        chassisRef.current.scale.y,
        targetScaleY,
        reducedMotion ? 1 : 6,
        delta,
      );
      chassisRef.current.position.y = THREE.MathUtils.damp(
        chassisRef.current.position.y,
        targetPosY,
        reducedMotion ? 1 : 6,
        delta,
      );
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

      {isLight ? (
        <ContactShadows
          position={[0, 0, 0]}
          opacity={0.34}
          scale={5.2}
          blur={2.8}
          far={2.6}
          color="#334155"
        />
      ) : (
        <SoftLaptopFloorShadow />
      )}

      <group ref={chassisRef}>
        <NormalizedGLBPart
          url={modelVariant === 'gaming' ? HARDWARE_MODELS.laptopGaming : HARDWARE_MODELS.laptopPro}
          targetMaxSize={2.7}
          alignBottomToZero
          rotation={modelVariant === 'gaming' ? [0, -Math.PI * 0.25, 0] : [0, 0, 0]}
          envIntensity={1.65}
        />
      </group>

      <LaptopInternalLayout visible={openInternals && !lidClosed} onSelectPart={onSelectPart} />

      {showHotspots &&
        !lidClosed &&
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

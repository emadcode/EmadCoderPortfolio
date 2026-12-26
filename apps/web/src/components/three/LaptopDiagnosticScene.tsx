import { Environment, Html, OrbitControls } from '@react-three/drei';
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
  verifiedHotspots?: LaptopPartId[];
  zoomCommand?: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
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

const LAPTOP_HOTSPOTS: Array<{ id: LaptopPartId; label: string; labelAr: string; pos: [number, number, number] }> = [
  { id: 'display', label: 'Display', labelAr: 'الشاشة', pos: [0, 1.48, -0.5] },
  { id: 'keyboard', label: 'Keyboard', labelAr: 'الكيبورد', pos: [0.1, 0.34, 0.42] },
  { id: 'ports', label: 'I/O Ports', labelAr: 'المنافذ', pos: [1.18, 0.24, 0.05] },
  { id: 'cooling', label: 'Thermals', labelAr: 'التبريد', pos: [-0.95, 0.46, -0.58] },
  { id: 'ram', label: 'SO-DIMM RAM', labelAr: 'رام SO-DIMM', pos: [-0.52, 0.36, -0.02] },
  { id: 'ssd', label: 'M.2 NVMe', labelAr: 'قرص NVMe', pos: [0.68, 0.36, 0.2] },
  { id: 'battery', label: 'Battery', labelAr: 'البطارية', pos: [0, 0.26, 0.92] },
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
  if (!visible) return null;

  return (
    <group position={[0, 0.18, 0]}>
      {/* Mainboard Chassis Frame (Cutaway Reference Schematic) */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[2.3, 0.06, 1.56]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.04, -0.14]}>
        <boxGeometry args={[2.02, 0.03, 0.98]} />
        <meshStandardMaterial color="#0F172A" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* Dual Cooling Fans + Copper Heatpipes */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('cooling');
        }}
      >
        <mesh position={[-0.64, 0.09, -0.36]}>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0.64, 0.09, -0.36]}>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.08, -0.32]}>
          <boxGeometry args={[1.18, 0.03, 0.07]} />
          <meshStandardMaterial color="#C26D3A" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.08, -0.22]}>
          <boxGeometry args={[0.92, 0.025, 0.055]} />
          <meshStandardMaterial color="#B45A28" metalness={0.9} roughness={0.24} />
        </mesh>
        {/* CPU / GPU Dies */}
        <mesh position={[-0.18, 0.095, -0.27]}>
          <boxGeometry args={[0.24, 0.03, 0.24]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[0.22, 0.095, -0.27]}>
          <boxGeometry args={[0.22, 0.03, 0.22]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>

      {/* Dual SO-DIMM RAM Modules */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('ram');
        }}
      >
        <mesh position={[-0.38, 0.08, 0.06]}>
          <boxGeometry args={[0.56, 0.035, 0.14]} />
          <meshStandardMaterial color="#10B981" metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[-0.38, 0.08, 0.24]}>
          <boxGeometry args={[0.56, 0.035, 0.14]} />
          <meshStandardMaterial color="#10B981" metalness={0.35} roughness={0.4} />
        </mesh>
      </group>

      {/* M.2 2280 NVMe SSD Bay */}
      <mesh
        position={[0.48, 0.08, 0.14]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('ssd');
        }}
      >
        <boxGeometry args={[0.62, 0.035, 0.18]} />
        <meshStandardMaterial color="#377DFF" metalness={0.55} roughness={0.3} />
      </mesh>

      {/* Lithium-Polymer Battery Pack */}
      <mesh
        position={[0, 0.085, 0.56]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('battery');
        }}
      >
        <boxGeometry args={[1.82, 0.075, 0.34]} />
        <meshStandardMaterial color="#D97706" metalness={0.22} roughness={0.5} />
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
  verifiedHotspots,
  zoomCommand,
}: LaptopDiagnosticSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.pos));
  const goalTarget = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.target));
  const transitioning = useRef(true);

  const { theme, language, reducedMotion } = useAppStore();
  const isLight = theme === 'light';
  const isAr = language === 'ar';

  useEffect(() => {
    const viewKey = openInternals ? 'internals' : selectedPart ?? 'overview';
    const v = LAPTOP_CAMERA_VIEWS[viewKey];
    goalPos.current.set(...v.pos);
    goalTarget.current.set(...v.target);
    transitioning.current = true;
  }, [selectedPart, modelVariant, openInternals]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.dir === 'reset') {
      const v = openInternals ? LAPTOP_CAMERA_VIEWS.internals : LAPTOP_CAMERA_VIEWS.overview;
      goalPos.current.set(...v.pos);
      goalTarget.current.set(...v.target);
      transitioning.current = true;
      return;
    }
    const target = controlsRef.current?.target ?? goalTarget.current;
    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.dir === 'in' ? 0.78 : 1.28;
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 1.9, 7.5);
    offset.setLength(nextLen);
    goalPos.current.copy(target).add(offset);
    goalTarget.current.copy(target);
    transitioning.current = true;
  }, [zoomCommand, camera, openInternals]);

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

  const verifiedSet = verifiedHotspots ? new Set<LaptopPartId>(verifiedHotspots) : null;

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

      <Suspense fallback={null}>
        <Environment preset="studio" environmentIntensity={isLight ? 1.15 : 1.0} />
      </Suspense>
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E2E8F0', isLight ? '#CBD5E1' : '#1E293B', isLight ? 1.3 : 1.0]} />
      <directionalLight position={[4.5, 6.5, 4.5]} intensity={2.6} color="#FFF9F0" castShadow />
      <spotLight position={[-4, 3.5, -2.5]} intensity={2.6} angle={0.6} penumbra={0.8} color="#93C5FD" />

      <SoftLaptopFloorShadow />

      {!openInternals ? (
        <Suspense fallback={null}>
          <NormalizedGLBPart
            key={modelVariant}
            url={modelVariant === 'gaming' ? HARDWARE_MODELS.laptopGaming : HARDWARE_MODELS.laptopPro}
            targetMaxSize={2.7}
            alignBottomToZero
            rotation={modelVariant === 'gaming' ? [0, -Math.PI * 0.25, 0] : [0, 0, 0]}
            envIntensity={1.65}
          />
        </Suspense>
      ) : (
        <LaptopInternalLayout visible onSelectPart={onSelectPart} />
      )}

      {/* Keep all <Html> portals stably mounted to avoid drei removeChild errors on tab/model switch */}
      {LAPTOP_HOTSPOTS.map((h) => {
        const isModeMatch = openInternals
          ? ['cooling', 'ram', 'ssd', 'battery'].includes(h.id)
          : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) && (!verifiedSet || verifiedSet.has(h.id));
        const visible = showHotspots && isModeMatch;
        const active = selectedPart === h.id;
        return (
          <Html
            key={h.id}
            position={h.pos}
            center
            style={{ pointerEvents: visible ? 'auto' : 'none', display: visible ? 'block' : 'none' }}
          >
            <button
              type="button"
              tabIndex={visible ? 0 : -1}
              aria-hidden={!visible}
              onClick={(e) => {
                e.stopPropagation();
                if (!visible) return;
                onSelectPart?.(h.id);
              }}
              className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold backdrop-blur-md transition ${
                visible ? '' : 'hidden'
              } ${
                active
                  ? 'scale-105 border-[#377DFF] bg-[#377DFF] text-white'
                  : isLight
                    ? 'border-black/15 bg-white/90 text-[#0F172A]'
                    : 'border-white/25 bg-[#0B0E14]/85 text-[#F5F7FA]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[#38BDF8]'}`} />
              {isAr ? h.labelAr : h.label}
            </button>
          </Html>
        );
      })}
    </>
  );
}

export function LaptopDiagnosticScene(props: LaptopDiagnosticSceneProps) {
  return <LaptopInner {...props} />;
}

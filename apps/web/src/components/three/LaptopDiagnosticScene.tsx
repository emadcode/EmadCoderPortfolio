import { Environment, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';

export type LaptopPartId =
  | 'display'
  | 'keyboard'
  | 'ports'
  | 'cooling'
  | 'motherboard'
  | 'wifi'
  | 'ssd'
  | 'ram'
  | 'battery';

export interface LaptopHotspotMeta {
  id: LaptopPartId;
  label: string;
  labelAr: string;
  pos: [number, number, number];
}

export const LAPTOP_HOTSPOTS: LaptopHotspotMeta[] = [
  { id: 'display', label: 'Display', labelAr: 'الشاشة', pos: [0, 1.48, -0.5] },
  { id: 'keyboard', label: 'Keyboard', labelAr: 'الكيبورد', pos: [0.1, 0.34, 0.42] },
  { id: 'ports', label: 'I/O Ports', labelAr: 'المنافذ', pos: [1.18, 0.24, 0.05] },
  { id: 'cooling', label: 'Thermals', labelAr: 'التبريد', pos: [-0.95, 0.46, -0.58] },
  { id: 'motherboard', label: 'Motherboard', labelAr: 'اللوحة الأم', pos: [0, 0.32, -0.05] },
  { id: 'ram', label: 'SO-DIMM RAM', labelAr: 'رام SO-DIMM', pos: [-0.46, 0.36, 0.08] },
  { id: 'ssd', label: 'M.2 NVMe', labelAr: 'قرص NVMe', pos: [0.56, 0.36, 0.14] },
  { id: 'wifi', label: 'Wi-Fi Card', labelAr: 'بطاقة Wi-Fi', pos: [0.78, 0.34, -0.18] },
  { id: 'battery', label: 'Battery', labelAr: 'البطارية', pos: [0, 0.28, 0.72] },
];

interface LaptopDiagnosticSceneProps {
  modelVariant?: 'gaming' | 'pro';
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
  showHotspots?: boolean;
  openInternals?: boolean;
  bottomCoverRemoved?: boolean;
  portSide?: 'left' | 'right';
  verifiedHotspots?: LaptopPartId[];
  zoomCommand?: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
  hotspotButtonsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>;
}

const LAPTOP_CAMERA_VIEWS: Record<
  LaptopPartId | 'overview' | 'internals' | 'ports_left' | 'ports_right',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [3.2, 2.0, 4.1], target: [0, 0.72, 0] },
  display: { pos: [0.0, 1.45, 3.2], target: [0, 1.05, -0.35] },
  keyboard: { pos: [0.35, 2.5, 2.1], target: [0, 0.25, 0.25] },
  ports: { pos: [3.2, 0.65, 0.4], target: [0.75, 0.15, 0] },
  ports_right: { pos: [3.2, 0.65, 0.35], target: [0.75, 0.15, 0] },
  ports_left: { pos: [-3.2, 0.65, 0.35], target: [-0.75, 0.15, 0] },
  cooling: { pos: [-2.4, 1.55, -2.2], target: [-0.15, 0.26, -0.38] },
  motherboard: { pos: [0.2, 2.6, 1.6], target: [0, 0.22, -0.05] },
  ssd: { pos: [1.5, 1.9, 1.45], target: [0.46, 0.24, 0.14] },
  wifi: { pos: [1.65, 1.75, -0.8], target: [0.72, 0.24, -0.16] },
  ram: { pos: [-1.5, 1.9, 1.45], target: [-0.38, 0.24, 0.12] },
  battery: { pos: [0.2, 1.85, 2.25], target: [0, 0.22, 0.56] },
  internals: { pos: [0.0, 3.35, 2.0], target: [0, 0.2, 0.08] },
};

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
  bottomCoverRemoved = true,
  selectedPart,
  onSelectPart,
}: {
  visible: boolean;
  bottomCoverRemoved?: boolean;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
}) {
  const coverRef = useRef<THREE.Group>(null);
  const { reducedMotion } = useAppStore();

  useFrame((_, rawDelta) => {
    if (!coverRef.current) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-7 * Math.min(rawDelta, 0.05));
    const goalY = bottomCoverRemoved ? 0.62 : 0.14;
    const goalZ = bottomCoverRemoved ? -0.95 : 0;
    coverRef.current.position.y = THREE.MathUtils.lerp(coverRef.current.position.y, goalY, k);
    coverRef.current.position.z = THREE.MathUtils.lerp(coverRef.current.position.z, goalZ, k);
    coverRef.current.scale.setScalar(
      THREE.MathUtils.lerp(coverRef.current.scale.x, bottomCoverRemoved ? 0.001 : 1, k),
    );
  });

  if (!visible) return null;

  return (
    <group position={[0, 0.18, 0]}>
      {/* Mainboard Chassis Frame (Illustrative Schematic) */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[2.3, 0.06, 1.56]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.45} />
      </mesh>
      <mesh
        position={[0, 0.04, -0.14]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('motherboard');
        }}
      >
        <boxGeometry args={[2.02, 0.03, 0.98]} />
        <meshStandardMaterial
          color={selectedPart === 'motherboard' ? '#1D4ED8' : '#0F172A'}
          roughness={0.46}
          metalness={0.35}
        />
      </mesh>

      {/* Cooling Fans + Copper Heatpipes */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('cooling');
        }}
      >
        <mesh position={[-0.64, 0.09, -0.36]}>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 28]} />
          <meshStandardMaterial
            color={selectedPart === 'cooling' ? '#475569' : '#334155'}
            metalness={0.8}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0.64, 0.09, -0.36]}>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 28]} />
          <meshStandardMaterial
            color={selectedPart === 'cooling' ? '#475569' : '#334155'}
            metalness={0.8}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0.08, -0.32]}>
          <boxGeometry args={[1.18, 0.03, 0.07]} />
          <meshStandardMaterial color="#C26D3A" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.08, -0.22]}>
          <boxGeometry args={[0.92, 0.025, 0.055]} />
          <meshStandardMaterial color="#B45A28" metalness={0.9} roughness={0.24} />
        </mesh>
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
          <meshStandardMaterial
            color={selectedPart === 'ram' ? '#34D399' : '#10B981'}
            metalness={0.35}
            roughness={0.36}
          />
        </mesh>
        <mesh position={[-0.38, 0.08, 0.24]}>
          <boxGeometry args={[0.56, 0.035, 0.14]} />
          <meshStandardMaterial
            color={selectedPart === 'ram' ? '#34D399' : '#10B981'}
            metalness={0.35}
            roughness={0.36}
          />
        </mesh>
      </group>

      {/* M.2 NVMe SSD Bay */}
      <mesh
        position={[0.48, 0.08, 0.14]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('ssd');
        }}
      >
        <boxGeometry args={[0.62, 0.035, 0.18]} />
        <meshStandardMaterial
          color={selectedPart === 'ssd' ? '#60A5FA' : '#377DFF'}
          metalness={0.55}
          roughness={0.28}
        />
      </mesh>

      {/* M.2 2230 Wi-Fi Card */}
      <mesh
        position={[0.78, 0.08, -0.18]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart?.('wifi');
        }}
      >
        <boxGeometry args={[0.24, 0.03, 0.22]} />
        <meshStandardMaterial
          color={selectedPart === 'wifi' ? '#FBBF24' : '#94A3B8'}
          metalness={0.62}
          roughness={0.3}
        />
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
        <meshStandardMaterial
          color={selectedPart === 'battery' ? '#F59E0B' : '#B45309'}
          metalness={0.22}
          roughness={0.48}
        />
      </mesh>

      {/* Removable Bottom Cover Panel */}
      <group ref={coverRef} position={[0, 0.14, 0]} visible={!bottomCoverRemoved}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.32, 0.04, 1.58]} />
          <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

function LaptopInner({
  modelVariant = 'gaming',
  selectedPart,
  onSelectPart,
  showHotspots = false,
  openInternals = false,
  bottomCoverRemoved = true,
  portSide = 'right',
  verifiedHotspots,
  zoomCommand,
  hotspotButtonsRef,
}: LaptopDiagnosticSceneProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.pos));
  const goalTarget = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.target));
  const transitioning = useRef(true);
  const projVec = useRef(new THREE.Vector3());

  const { theme, reducedMotion } = useAppStore();
  const isLight = theme === 'light';

  useEffect(() => {
    let viewKey: keyof typeof LAPTOP_CAMERA_VIEWS;
    if (selectedPart === 'ports' && !openInternals) {
      viewKey = portSide === 'left' ? 'ports_left' : 'ports_right';
    } else if (selectedPart) {
      viewKey = selectedPart;
    } else {
      viewKey = openInternals ? 'internals' : 'overview';
    }
    const v = LAPTOP_CAMERA_VIEWS[viewKey];
    goalPos.current.set(...v.pos);
    goalTarget.current.set(...v.target);
    transitioning.current = true;
  }, [selectedPart, modelVariant, openInternals, portSide]);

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
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 1.8, 7.5);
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

    const btns = hotspotButtonsRef?.current;
    if (btns) {
      const verifiedSet = verifiedHotspots ? new Set<LaptopPartId>(verifiedHotspots) : null;
      for (const h of LAPTOP_HOTSPOTS) {
        const el = btns[h.id];
        if (!el) continue;
        const isModeMatch = openInternals
          ? bottomCoverRemoved && ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'battery'].includes(h.id)
          : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) && (!verifiedSet || verifiedSet.has(h.id));
        const visible = showHotspots && isModeMatch;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const px = h.id === 'ports' ? (portSide === 'left' ? -1.18 : 1.18) : h.pos[0];
        projVec.current.set(px, h.pos[1], h.pos[2]).project(camera);
        if (projVec.current.z > 1 || projVec.current.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const x = (projVec.current.x * 0.5 + 0.5) * size.width;
        const y = (-projVec.current.y * 0.5 + 0.5) * size.height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={1.8}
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
        <Environment preset="studio" environmentIntensity={isLight ? 0.92 : 0.95} />
      </Suspense>
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E5E7EB', isLight ? '#C9C8C2' : '#1B202A', isLight ? 1.05 : 0.85]} />
      <directionalLight position={[4.5, 6.5, 4.5]} intensity={isLight ? 1.85 : 2.1} color="#FFFDF8" castShadow />
      <directionalLight position={[-4.5, 3.2, 2.5]} intensity={isLight ? 0.88 : 0.75} color="#EEF3FA" />
      <directionalLight position={[0, 3.5, -4.5]} intensity={isLight ? 0.95 : 1.05} color="#F8FAFC" />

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
        <LaptopInternalLayout
          visible
          bottomCoverRemoved={bottomCoverRemoved}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
        />
      )}
    </>
  );
}

export function LaptopDiagnosticScene(props: LaptopDiagnosticSceneProps) {
  return <LaptopInner {...props} />;
}

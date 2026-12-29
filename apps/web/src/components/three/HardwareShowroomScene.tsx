import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { pointerEngine } from '../../lib/pointerEngine.js';
import { useAppStore } from '../../store/useAppStore.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';
import { resolveHotspotScreenPositions } from './hotspotLayout.js';

export type RigComponentId =
  | 'case'
  | 'motherboard'
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'storage'
  | 'psu'
  | 'cooling';

export type CameraPresetId = 'hero' | 'front' | 'side' | 'rear' | 'top' | 'closeup';

export interface HardwareShowroomProps {
  exploded: boolean;
  explodeDistance?: number;
  glassRemoved?: boolean;
  showHotspots?: boolean;
  selectedPart: RigComponentId | null;
  onSelectPart?: (id: RigComponentId) => void;
  cameraPreset?: CameraPresetId;
  gpuVariant?: 'fe' | 'trio';
  gpuModelPath?: string;
  gpuLengthMm?: number;
  coolerVariant?: 'air' | 'aio';
  radiatorMm?: number;
  ramModules?: number;
  hasHdd?: boolean;
  fanCount?: number;
  isCompactCase?: boolean;
  swapKey?: string;
  chassisTone?: 'dark' | 'white' | 'graphite';
  rgbColor?: string;
  rgbMode?: 'static' | 'breathing' | 'off';
  rgbBrightness?: number;
  compactMode?: boolean;
  isolatedPart?: RigComponentId | null;
  hotspotButtonsRef?: React.MutableRefObject<Partial<Record<RigComponentId, HTMLButtonElement | null>>>;
  leaderLinesRef?: React.MutableRefObject<Partial<Record<RigComponentId, SVGLineElement | null>>>;
  anchorDotsRef?: React.MutableRefObject<Partial<Record<RigComponentId, SVGCircleElement | null>>>;
}

const CAMERA_PRESETS: Record<Exclude<CameraPresetId, 'closeup'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [3.9, 1.35, -4.4], target: [0.0, 0.0, 0.0] },
  front: { pos: [0.0, 0.25, -5.2], target: [0, 0.02, 0] },
  side: { pos: [5.0, 0.25, 0.0], target: [0, 0.02, 0] },
  rear: { pos: [-3.2, 1.15, 4.4], target: [0, 0.02, 0] },
  top: { pos: [1.4, 5.4, -2.5], target: [0, 0.02, 0] },
};

const PART_CAMERA_TARGETS: Record<RigComponentId, { pos: [number, number, number]; target: [number, number, number] }> = {
  case: { pos: [4.2, 1.6, -4.4], target: [0, 0.02, 0] },
  motherboard: { pos: [2.85, 0.4, -0.75], target: [-0.22, 0.22, 0.22] },
  cpu: { pos: [2.35, 0.62, -0.45], target: [-0.18, 0.36, 0.22] },
  gpu: { pos: [2.75, 0.05, -1.25], target: [0.08, -0.18, 0.2] },
  ram: { pos: [2.35, 0.68, -1.0], target: [-0.12, 0.36, -0.05] },
  storage: { pos: [2.35, 0.22, -0.8], target: [-0.16, 0.04, 0.1] },
  cooling: { pos: [2.7, 0.95, -1.1], target: [-0.02, 0.72, 0.1] },
  psu: { pos: [2.75, -0.68, 0.85], target: [-0.08, -0.82, 0.52] },
};

export const HOTSPOT_LABELS: Array<{ id: RigComponentId; label: string; labelAr: string; pos: [number, number, number] }> = [
  { id: 'cooling', label: 'Cooling', labelAr: 'التبريد', pos: [0.06, 0.96, 0.14] },
  { id: 'cpu', label: 'CPU', labelAr: 'المعالج', pos: [-0.12, 0.66, 0.38] },
  { id: 'ram', label: 'RAM', labelAr: 'الرام', pos: [-0.08, 0.46, -0.52] },
  { id: 'motherboard', label: 'Motherboard', labelAr: 'اللوحة الأم', pos: [-0.25, 0.22, 0.96] },
  { id: 'storage', label: 'NVMe', labelAr: 'التخزين', pos: [0.1, 0.04, 0.1] },
  { id: 'gpu', label: 'GPU', labelAr: 'كرت الشاشة', pos: [0.38, -0.22, 0.18] },
  { id: 'psu', label: 'PSU', labelAr: 'مزود الطاقة', pos: [0.04, -0.84, 0.58] },
  { id: 'case', label: 'Case', labelAr: 'الصندوق', pos: [-0.08, 0.12, -1.04] },
];

function SoftFloorShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(0,0,0,0.55)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.28, 0]}>
      <planeGeometry args={[4.4, 4.4]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function SpinningCaseFan({
  position,
  rotation,
  rgbColor,
  rgbMode,
  rgbBrightness,
  paused,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  rgbColor: string;
  rgbMode: 'static' | 'breathing' | 'off';
  rgbBrightness: number;
  paused: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (rotorRef.current && !paused) {
      rotorRef.current.rotation.z += delta * 7.2;
    }
    if (ringMatRef.current) {
      const pulse =
        rgbMode === 'off'
          ? 0
          : rgbMode === 'breathing' && !paused
            ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.clock.getElapsedTime() * 2.2))
            : 1;
      ringMatRef.current.emissive.set(rgbColor);
      ringMatRef.current.emissiveIntensity = pulse * rgbBrightness * 1.45;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Frame housing */}
      <mesh castShadow>
        <torusGeometry args={[0.19, 0.025, 10, 28]} />
        <meshStandardMaterial color="#181C25" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* RGB diffuser rim */}
      <mesh position={[0, 0, 0.015]}>
        <torusGeometry args={[0.175, 0.01, 8, 28]} />
        <meshStandardMaterial
          ref={ringMatRef}
          color={rgbMode === 'off' ? '#252A36' : rgbColor}
          emissive={rgbColor}
          emissiveIntensity={rgbMode === 'off' ? 0 : rgbBrightness}
          roughness={0.25}
        />
      </mesh>
      {/* Rotating impeller */}
      <group ref={rotorRef}>
        <mesh>
          <cylinderGeometry args={[0.048, 0.048, 0.036, 16]} />
          <meshStandardMaterial color="#202530" roughness={0.4} metalness={0.55} />
        </mesh>
        {Array.from({ length: 7 }).map((_, idx) => {
          const angle = (idx / 7) * Math.PI * 2;
          return (
            <group key={idx} rotation={[0, 0, angle]}>
              <mesh position={[0.1, 0, 0]} rotation={[0.42, 0, 0]}>
                <boxGeometry args={[0.12, 0.032, 0.008]} />
                <meshStandardMaterial color="#2D3545" roughness={0.45} metalness={0.35} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function BraidedCables({ visible }: { visible: boolean }) {
  const tubes = useMemo(() => {
    const curves = [
      // 24-pin ATX motherboard cable
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, -0.7, 0.25),
        new THREE.Vector3(-0.34, -0.45, -0.32),
        new THREE.Vector3(-0.3, 0.14, -0.34),
        new THREE.Vector3(-0.24, 0.22, -0.18),
      ]),
      // 8-pin EPS CPU cable
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.32, -0.58, 0.55),
        new THREE.Vector3(-0.38, 0.25, 0.62),
        new THREE.Vector3(-0.34, 0.68, 0.54),
        new THREE.Vector3(-0.26, 0.6, 0.42),
      ]),
      // GPU PCIe / 12VHPWR braided power lead
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, -0.74, 0.28),
        new THREE.Vector3(0.08, -0.62, -0.14),
        new THREE.Vector3(0.24, -0.36, -0.18),
        new THREE.Vector3(0.2, -0.18, -0.05),
      ]),
    ];
    return curves.map((curve, i) => ({
      id: i,
      geo: new THREE.TubeGeometry(curve, 24, i === 0 ? 0.028 : 0.017, 10, false),
    }));
  }, []);

  useEffect(() => {
    return () => {
      tubes.forEach((t) => t.geo.dispose());
    };
  }, [tubes]);

  if (!visible) return null;

  return (
    <group>
      {tubes.map((t) => (
        <mesh key={t.id} geometry={t.geo} castShadow>
          <meshStandardMaterial color="#151820" roughness={0.82} metalness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function SecondaryHddDrive({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.11, 0.52]} />
        <meshStandardMaterial color="#1D222B" roughness={0.45} metalness={0.75} />
      </mesh>
      <mesh position={[0, 0.058, 0]}>
        <boxGeometry args={[0.32, 0.01, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.85} />
      </mesh>
      {/* Label strip */}
      <mesh position={[0, 0.064, -0.04]}>
        <planeGeometry args={[0.26, 0.2]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.65} />
      </mesh>
    </group>
  );
}

function HardwareShowroomInner({
  exploded,
  explodeDistance,
  glassRemoved = false,
  showHotspots = true,
  selectedPart,
  onSelectPart,
  cameraPreset = 'hero',
  gpuVariant = 'trio',
  gpuModelPath,
  gpuLengthMm = 300,
  coolerVariant = 'aio',
  radiatorMm = 240,
  hasHdd = false,
  fanCount = 3,
  isCompactCase = false,
  swapKey = '',
  chassisTone = 'dark',
  rgbColor = '#377DFF',
  rgbMode = 'static',
  rgbBrightness = 0.85,
  compactMode = false,
  isolatedPart = null,
  hotspotButtonsRef,
  leaderLinesRef,
  anchorDotsRef,
}: HardwareShowroomProps) {
  const glassEdgeGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(0.026, 2.18, 2.04);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, []);
  useEffect(() => () => glassEdgeGeo.dispose(), [glassEdgeGeo]);
  const eAmt = typeof explodeDistance === 'number' ? THREE.MathUtils.clamp(explodeDistance, 0, 1) : exploded ? 1 : 0;
  const shouldDim = (id: RigComponentId) => Boolean(!isolatedPart && cameraPreset === 'closeup' && selectedPart && selectedPart !== id);
  const { camera, size } = useThree();
  const projVec = useRef(new THREE.Vector3());
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const rgbLightRef = useRef<THREE.PointLight>(null);
  const studioAccentRef = useRef<THREE.PointLight>(null);

  const glassRef = useRef<THREE.Group>(null);
  const moboRef = useRef<THREE.Group>(null);
  const cpuRef = useRef<THREE.Group>(null);
  const gpuRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const ssdRef = useRef<THREE.Group>(null);
  const hddRef = useRef<THREE.Group>(null);
  const coolerRef = useRef<THREE.Group>(null);
  const psuRef = useRef<THREE.Group>(null);

  const swapPulseRef = useRef(0);
  const prevSwapKeyRef = useRef(swapKey);

  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.target));
  const transitioningCam = useRef(true);

  const { theme, reducedMotion, hardwareCameraResetTick } = useAppStore();
  const isLight = theme === 'light';
  const chassisTint =
    chassisTone === 'white' ? '#CBD5E1' : chassisTone === 'graphite' ? '#64748B' : undefined;

  const gpuTargetSize = Math.max(1.02, Math.min(1.52, (gpuLengthMm / 300) * 1.28));
  const coolerTargetSize =
    coolerVariant === 'aio' ? (radiatorMm >= 360 ? 1.28 : 1.02) : 0.56;
  const towerScale = (compactMode ? 0.94 : 1.0) * (isCompactCase ? 0.9 : 1.0);

  useEffect(() => pointerEngine.subscribe(() => {}), []);

  useEffect(() => {
    if (prevSwapKeyRef.current !== swapKey) {
      prevSwapKeyRef.current = swapKey;
      if (!reducedMotion) {
        swapPulseRef.current = 1.0;
      }
    }
  }, [swapKey, reducedMotion]);

  useEffect(() => {
    if (hardwareCameraResetTick === 0) return;
    goalPos.current.set(...CAMERA_PRESETS.hero.pos);
    goalTarget.current.set(...CAMERA_PRESETS.hero.target);
    transitioningCam.current = true;
  }, [hardwareCameraResetTick]);

  useEffect(() => {
    const view =
      cameraPreset === 'closeup' && selectedPart
        ? PART_CAMERA_TARGETS[selectedPart]
        : CAMERA_PRESETS[cameraPreset === 'closeup' ? 'hero' : cameraPreset];
    goalPos.current.set(...view.pos);
    goalTarget.current.set(...view.target);
    transitioningCam.current = true;
  }, [cameraPreset, selectedPart]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const k = reducedMotion ? 1 : 6.5;

    if (swapPulseRef.current > 0.001) {
      swapPulseRef.current = THREE.MathUtils.damp(swapPulseRef.current, 0, 5.5, delta);
    } else {
      swapPulseRef.current = 0;
    }

    if (transitioningCam.current && !userDragging.current && controlsRef.current) {
      camera.position.lerp(goalPos.current, reducedMotion ? 1 : 1 - Math.exp(-4.8 * delta));
      controlsRef.current.target.lerp(goalTarget.current, reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta));
      controlsRef.current.update();
      if (
        camera.position.distanceTo(goalPos.current) < 0.03 &&
        controlsRef.current.target.distanceTo(goalTarget.current) < 0.03
      ) {
        transitioningCam.current = false;
      }
    }

    const e = eAmt;
    const gOut = glassRemoved || e > 0.05 ? 1 : 0;
    const swapOffset = swapPulseRef.current * 0.24;

    if (glassRef.current) {
      glassRef.current.position.x = THREE.MathUtils.damp(glassRef.current.position.x, 0.56 + gOut * (e ? 2.15 : 1.15), k, delta);
      glassRef.current.position.y = THREE.MathUtils.damp(glassRef.current.position.y, 0.04 + (glassRemoved && !e ? 0.14 : 0), k, delta);
    }
    if (moboRef.current) {
      moboRef.current.position.x = THREE.MathUtils.damp(moboRef.current.position.x, -0.34 + e * 0.45, k, delta);
    }
    if (cpuRef.current) {
      cpuRef.current.position.x = THREE.MathUtils.damp(cpuRef.current.position.x, -0.24 + e * 0.92 + swapOffset * 0.5, k, delta);
    }
    if (ramRef.current) {
      ramRef.current.position.x = THREE.MathUtils.damp(ramRef.current.position.x, -0.18 + e * 1.18, k, delta);
    }
    if (ssdRef.current) {
      ssdRef.current.position.x = THREE.MathUtils.damp(ssdRef.current.position.x, -0.24 + e * 1.05, k, delta);
    }
    if (hddRef.current) {
      hddRef.current.position.z = THREE.MathUtils.damp(hddRef.current.position.z, -0.32 - e * 0.72, k, delta);
    }
    if (gpuRef.current) {
      gpuRef.current.position.x = THREE.MathUtils.damp(gpuRef.current.position.x, 0.06 + e * 1.55 + swapOffset, k, delta);
    }
    if (coolerRef.current) {
      coolerRef.current.position.x = THREE.MathUtils.damp(coolerRef.current.position.x, 0.0 + e * (coolerVariant === 'aio' ? 0.45 : 1.25), k, delta);
      coolerRef.current.position.y = THREE.MathUtils.damp(
        coolerRef.current.position.y,
        (coolerVariant === 'aio' ? 0.86 : 0.46) + e * (coolerVariant === 'aio' ? 0.36 : 0.18) + swapOffset * 0.45,
        k,
        delta,
      );
    }
    if (psuRef.current) {
      psuRef.current.position.z = THREE.MathUtils.damp(psuRef.current.position.z, 0.56 + e * 1.15, k, delta);
    }

    const pulse =
      rgbMode === 'off'
        ? 0
        : rgbMode === 'breathing' && !reducedMotion
          ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2))
          : 1;
    if (rgbLightRef.current) {
      rgbLightRef.current.color.set(rgbColor);
      rgbLightRef.current.intensity = 8.5 * pulse * rgbBrightness;
    }
    if (studioAccentRef.current && !reducedMotion) {
      const snap = pointerEngine.getSnapshot();
      studioAccentRef.current.position.x = THREE.MathUtils.damp(studioAccentRef.current.position.x, 2.8 + snap.sx * 1.4, 4, delta);
      studioAccentRef.current.position.y = THREE.MathUtils.damp(studioAccentRef.current.position.y, 0.8 + snap.sy * 1.0, 4, delta);
    }

    // Project 3D hotspot anchors through collision-avoidance solver onto native React overlay buttons
    const btns = hotspotButtonsRef?.current;
    if (btns) {
      const lines = leaderLinesRef?.current;
      const dots = anchorDotsRef?.current;
      const inputs: Array<{ id: RigComponentId; anchorX: number; anchorY: number; pillWidth: number; pillHeight: number; priority: number }> = [];
      const activeIds = new Set<RigComponentId>();

      for (const h of HOTSPOT_LABELS) {
        const visible = Boolean(showHotspots && !compactMode && (!isolatedPart || isolatedPart === h.id));
        if (!visible) continue;
        const px = h.id === 'gpu' ? h.pos[0] + e * 1.48 : h.id === 'motherboard' ? h.pos[0] + e * 0.45 : h.id === 'ram' ? h.pos[0] + e * 1.18 : h.id === 'cpu' ? h.pos[0] + e * 0.92 : h.id === 'storage' ? h.pos[0] + e * 1.05 : h.id === 'cooling' ? h.pos[0] + e * (coolerVariant === 'aio' ? 0.45 : 1.25) : h.pos[0];
        const py = h.id === 'cooling' ? h.pos[1] + e * (coolerVariant === 'aio' ? 0.36 : 0.18) : h.pos[1];
        const pz = h.id === 'psu' ? h.pos[2] + e * 1.15 : h.pos[2];
        projVec.current.set(px * towerScale, py * towerScale, pz * towerScale).project(camera);
        if (projVec.current.z > 1 || projVec.current.z < -1) continue;
        activeIds.add(h.id);
        inputs.push({
          id: h.id,
          anchorX: (projVec.current.x * 0.5 + 0.5) * size.width,
          anchorY: (-projVec.current.y * 0.5 + 0.5) * size.height,
          pillWidth: Math.max(66, h.label.length * 6.8 + 24),
          pillHeight: 24,
          priority: selectedPart === h.id ? 10 : 1,
        });
      }

      const resolved = resolveHotspotScreenPositions(inputs, size.width, size.height, selectedPart, 14, 8);
      const map = new Map(resolved.map((r) => [r.id as RigComponentId, r]));

      for (const h of HOTSPOT_LABELS) {
        const el = btns[h.id];
        const line = lines?.[h.id];
        const dot = dots?.[h.id];
        const r = map.get(h.id);
        if (!activeIds.has(h.id) || !r) {
          if (el) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
          if (line) line.style.opacity = '0';
          if (dot) dot.style.opacity = '0';
          continue;
        }
        if (el) {
          el.style.transform = `translate3d(${r.labelX.toFixed(1)}px, ${r.labelY.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        }
        const dist = Math.hypot(r.labelX - r.anchorX, r.labelY - r.anchorY);
        if (line) {
          line.setAttribute('x1', r.anchorX.toFixed(1));
          line.setAttribute('y1', r.anchorY.toFixed(1));
          line.setAttribute('x2', r.labelX.toFixed(1));
          line.setAttribute('y2', r.labelY.toFixed(1));
          line.style.opacity = dist > 14 ? '0.6' : '0';
        }
        if (dot) {
          dot.setAttribute('cx', r.anchorX.toFixed(1));
          dot.setAttribute('cy', r.anchorY.toFixed(1));
          dot.style.opacity = dist > 14 ? '0.9' : '0';
        }
      }
    }
  });

  const handleSelect = (id: RigComponentId) => (e: any) => {
    e?.stopPropagation?.();
    onSelectPart?.(id);
  };

  const fanPositions: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
    { pos: [0, 0.35, -0.84], rot: [0, 0, 0] },
    { pos: [0, -0.05, -0.84], rot: [0, 0, 0] },
    { pos: [0, -0.45, -0.84], rot: [0, 0, 0] },
    { pos: [0, 0.48, 0.82], rot: [0, Math.PI, 0] },
    { pos: [0, 0.94, 0.36], rot: [Math.PI / 2, 0, 0] },
    { pos: [0, 0.94, -0.14], rot: [Math.PI / 2, 0, 0] },
  ];
  const visibleFans = fanCount > 0 ? fanPositions.slice(0, Math.min(6, fanCount)) : [];

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.2}
        maxDistance={9.5}
        maxPolarAngle={Math.PI * 0.49}
        onStart={() => {
          userDragging.current = true;
          transitioningCam.current = false;
        }}
        onEnd={() => {
          userDragging.current = false;
        }}
      />

      <Environment resolution={128} frames={1} environmentIntensity={isLight ? 0.9 : 0.92}>
        <Lightformer form="rect" intensity={2} position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 8, 1]} color="#FFFDF8" />
        <Lightformer form="rect" intensity={1.1} position={[-5, 2.5, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 5, 1]} color="#DBEAFE" />
        <Lightformer form="rect" intensity={1.4} position={[2, 3, -5]} scale={[8, 5, 1]} color="#F8FAFC" />
      </Environment>
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E5E7EB', isLight ? '#C9C8C2' : '#181C24', isLight ? 1.05 : 0.85]} />
      <directionalLight
        position={[5.5, 7.5, 5.5]}
        intensity={isLight ? 1.9 : 2.2}
        color="#FFFDF8"
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <directionalLight position={[-5.0, 3.8, 2.5]} intensity={isLight ? 0.88 : 0.72} color="#EEF3FA" />
      <directionalLight position={[-2.0, 3.6, -5.2]} intensity={isLight ? 0.95 : 1.05} color="#F8FAFC" />
      <pointLight ref={studioAccentRef} position={[3.2, 0.8, 2.5]} intensity={isLight ? 1.1 : 1.6} color="#FFFFFF" distance={9} />
      <pointLight ref={rgbLightRef} position={[0.18, 0.35, 0.08]} intensity={rgbMode === 'off' ? 0 : 2.4} color={rgbColor} distance={4.5} />

      <SoftFloorShadow />

      <group position={[0, 0, 0]} scale={towerScale}>
        {/* 1. Chassis */}
        {(!isolatedPart || isolatedPart === 'case') && (
          <NormalizedGLBPart
            url={HARDWARE_MODELS.caseMeshify}
            targetMaxSize={2.55}
            rotation={[0, 0, -Math.PI / 2]}
            selected={selectedPart === 'case'}
            dimmed={shouldDim('case')}
            tintColor={chassisTint}
            envIntensity={1.6}
            onClick={handleSelect('case')}
          />
        )}

        {/* 2. Motherboard */}
        {(!isolatedPart || isolatedPart === 'motherboard') && (
          <group ref={moboRef} position={[-0.34, 0.22, 0.22]}>
            <NormalizedGLBPart
              url={HARDWARE_MODELS.motherboardStrix}
              targetMaxSize={1.32}
              rotation={[0, 0, -Math.PI / 2]}
              selected={selectedPart === 'motherboard'}
              dimmed={shouldDim('motherboard')}
              envIntensity={1.65}
              onClick={handleSelect('motherboard')}
            />
          </group>
        )}

        {/* 3. CPU */}
        {(!isolatedPart || isolatedPart === 'cpu') && (
          <group ref={cpuRef} position={[-0.24, 0.44, 0.2]}>
            <NormalizedGLBPart
              url={HARDWARE_MODELS.cpuProcessor}
              targetMaxSize={0.26}
              rotation={[0, 0, -Math.PI / 2]}
              selected={selectedPart === 'cpu'}
              dimmed={shouldDim('cpu')}
              envIntensity={1.85}
              onClick={handleSelect('cpu')}
            />
          </group>
        )}

        {/* 4. RAM */}
        {(!isolatedPart || isolatedPart === 'ram') && (
          <group ref={ramRef} position={[-0.18, 0.44, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <NormalizedGLBPart
              url={HARDWARE_MODELS.ramVengeance}
              targetMaxSize={0.56}
              rotation={[0, Math.PI / 2, 0]}
              selected={selectedPart === 'ram'}
              dimmed={shouldDim('ram')}
              emissiveTint={rgbMode !== 'off' ? rgbColor : undefined}
              emissiveStrength={rgbMode !== 'off' ? 0.32 * rgbBrightness : 0}
              envIntensity={1.75}
              onClick={handleSelect('ram')}
            />
          </group>
        )}

        {/* 5. Primary NVMe SSD */}
        {(!isolatedPart || isolatedPart === 'storage') && (
          <group ref={ssdRef} position={[-0.24, 0.08, 0.1]}>
            <NormalizedGLBPart
              url={HARDWARE_MODELS.ssd990Pro}
              targetMaxSize={0.36}
              rotation={[0, Math.PI / 2, 0]}
              selected={selectedPart === 'storage'}
              dimmed={shouldDim('storage')}
              envIntensity={1.7}
              onClick={handleSelect('storage')}
            />
          </group>
        )}

        {/* 6. Secondary 3.5" SATA HDD (when selected) */}
        {hasHdd && (!isolatedPart || isolatedPart === 'storage') && (
          <group ref={hddRef} position={[-0.12, -0.84, -0.32]}>
            <SecondaryHddDrive position={[0, 0, 0]} />
          </group>
        )}

        {/* 7. Graphics Card (length-scaled to real mm!) */}
        {(!isolatedPart || isolatedPart === 'gpu') && (
          <group ref={gpuRef} position={[-0.04, -0.18, 0.22]}>
            <NormalizedGLBPart
              url={gpuModelPath ? `${import.meta.env.BASE_URL}${gpuModelPath}` : gpuVariant === 'trio' ? HARDWARE_MODELS.gpuTrio : HARDWARE_MODELS.gpuFe}
              targetMaxSize={gpuTargetSize}
              rotation={gpuModelPath || gpuVariant === 'trio' ? [Math.PI, 0, 0] : [0, -Math.PI / 2, 0]}
              selected={selectedPart === 'gpu'}
              dimmed={shouldDim('gpu')}
              envIntensity={1.75}
              onClick={handleSelect('gpu')}
            />
          </group>
        )}

        {/* 8. CPU Cooling (Air or AIO 240/360) */}
        {(!isolatedPart || isolatedPart === 'cooling') && (
          <group ref={coolerRef} position={[0.0, coolerVariant === 'aio' ? 0.86 : 0.46, 0.1]}>
            <NormalizedGLBPart
              url={coolerVariant === 'aio' ? HARDWARE_MODELS.coolerAio : HARDWARE_MODELS.coolerAir}
              targetMaxSize={coolerTargetSize}
              rotation={coolerVariant === 'aio' ? [0, Math.PI / 2, 0] : [0, 0, -Math.PI / 2]}
              selected={selectedPart === 'cooling'}
              dimmed={shouldDim('cooling')}
              envIntensity={1.7}
              onClick={handleSelect('cooling')}
            />
          </group>
        )}

        {/* 9. Modular ATX PSU */}
        {(!isolatedPart || isolatedPart === 'psu') && (
          <group ref={psuRef} position={[-0.08, -0.82, 0.56]}>
            <NormalizedGLBPart
              url={HARDWARE_MODELS.psuAtx}
              targetMaxSize={0.72}
              rotation={[0, Math.PI / 2, 0]}
              selected={selectedPart === 'psu'}
              dimmed={shouldDim('psu')}
              envIntensity={1.55}
              onClick={handleSelect('psu')}
            />
          </group>
        )}

        {/* 10. Spinning 120mm RGB Case Fans */}
        {!isolatedPart && visibleFans.map((fan, idx) => (
          <SpinningCaseFan
            key={idx}
            position={fan.pos}
            rotation={fan.rot}
            rgbColor={rgbColor}
            rgbMode={rgbMode}
            rgbBrightness={rgbBrightness}
            paused={reducedMotion}
          />
        ))}

        {/* 11. Internal Braided Power Cables */}
        <BraidedCables visible={!exploded && !isolatedPart} />

        {/* 12. Tempered Glass Side Panel */}
        <group ref={glassRef} position={[0.56, 0.04, 0]}>
          <mesh onClick={handleSelect('case')} visible={(!glassRemoved || exploded) && !isolatedPart}>
            <boxGeometry args={[0.024, 2.18, 2.04]} />
            <meshPhysicalMaterial
              color={isLight ? '#CBD5E1' : '#94A3B8'}
              transparent
              opacity={exploded ? 0.14 : 0.2}
              roughness={0.08}
              metalness={0.12}
              clearcoat={1}
              clearcoatRoughness={0.06}
              depthWrite={false}
            />
          </mesh>
          <lineSegments geometry={glassEdgeGeo} visible={(!glassRemoved || eAmt > 0.05) && !isolatedPart}>
            <lineBasicMaterial color={isLight ? '#475569' : '#64748B'} transparent opacity={0.5} />
          </lineSegments>
        </group>
      </group>
    </>
  );
}

export function HardwareShowroomScene(props: HardwareShowroomProps) {
  return (
    <Suspense fallback={null}>
      <HardwareShowroomInner {...props} />
    </Suspense>
  );
}

import { ContactShadows, Environment, Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { pointerEngine } from '../../lib/pointerEngine.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';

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
  glassRemoved?: boolean;
  showHotspots?: boolean;
  selectedPart: RigComponentId | null;
  onSelectPart?: (id: RigComponentId) => void;
  cameraPreset?: CameraPresetId;
  gpuVariant?: 'fe' | 'trio';
  coolerVariant?: 'air' | 'aio';
  chassisTone?: 'dark' | 'white' | 'graphite';
  rgbColor?: string;
  rgbMode?: 'static' | 'breathing' | 'off';
  rgbBrightness?: number;
  compactMode?: boolean;
}

// Standing upright tower centered vertically at y = 0 (floor at y = -1.32)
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

// Local coordinates inside upright Meshify C (+Z = REAR I/O & PSU bay, -Z = FRONT mesh, +X = glass side)
const HOTSPOT_LABELS: Array<{ id: RigComponentId; label: string; pos: [number, number, number] }> = [
  { id: 'cooling', label: 'Cooling', pos: [0.06, 0.96, 0.14] },
  { id: 'cpu', label: 'CPU', pos: [-0.12, 0.66, 0.38] },
  { id: 'ram', label: 'RAM', pos: [0.12, 0.42, -0.34] },
  { id: 'motherboard', label: 'Motherboard', pos: [-0.24, 0.22, 0.64] },
  { id: 'storage', label: 'NVMe', pos: [0.1, 0.04, 0.1] },
  { id: 'gpu', label: 'GPU', pos: [0.38, -0.22, 0.18] },
  { id: 'psu', label: 'PSU', pos: [0.04, -0.84, 0.58] },
  { id: 'case', label: 'Case', pos: [-0.08, 0.12, -1.04] },
];

function HardwareShowroomInner({
  exploded,
  glassRemoved = false,
  showHotspots = true,
  selectedPart,
  onSelectPart,
  cameraPreset = 'hero',
  gpuVariant = 'trio',
  coolerVariant = 'aio',
  chassisTone = 'dark',
  rgbColor = '#377DFF',
  rgbMode = 'static',
  rgbBrightness = 0.85,
  compactMode = false,
}: HardwareShowroomProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const rgbLightRef = useRef<THREE.PointLight>(null);
  const studioAccentRef = useRef<THREE.PointLight>(null);

  const glassRef = useRef<THREE.Group>(null);
  const moboRef = useRef<THREE.Group>(null);
  const cpuRef = useRef<THREE.Group>(null);
  const gpuRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const ssdRef = useRef<THREE.Group>(null);
  const coolerRef = useRef<THREE.Group>(null);
  const psuRef = useRef<THREE.Group>(null);

  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.hero.target));
  const transitioningCam = useRef(true);

  const { theme, reducedMotion, hardwareCameraResetTick } = useAppStore();
  const isLight = theme === 'light';
  const chassisTint =
    chassisTone === 'white' ? '#CBD5E1' : chassisTone === 'graphite' ? '#64748B' : undefined;

  useEffect(() => pointerEngine.subscribe(() => {}), []);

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

    // Mechanical assembly slide axes in upright tower frame (+X out glass side, +Y up, -Z rear)
    const e = exploded ? 1 : 0;
    const gOut = glassRemoved || exploded ? 1 : 0;

    if (glassRef.current) {
      glassRef.current.position.x = THREE.MathUtils.damp(glassRef.current.position.x, 0.56 + gOut * (e ? 2.15 : 1.15), k, delta);
      glassRef.current.position.y = THREE.MathUtils.damp(glassRef.current.position.y, 0.04 + (glassRemoved && !e ? 0.14 : 0), k, delta);
    }
    if (moboRef.current) {
      moboRef.current.position.x = THREE.MathUtils.damp(moboRef.current.position.x, -0.34 + e * 0.45, k, delta);
    }
    if (cpuRef.current) {
      cpuRef.current.position.x = THREE.MathUtils.damp(cpuRef.current.position.x, -0.24 + e * 0.92, k, delta);
    }
    if (ramRef.current) {
      ramRef.current.position.x = THREE.MathUtils.damp(ramRef.current.position.x, -0.18 + e * 1.18, k, delta);
    }
    if (ssdRef.current) {
      ssdRef.current.position.x = THREE.MathUtils.damp(ssdRef.current.position.x, -0.24 + e * 1.05, k, delta);
    }
    if (gpuRef.current) {
      gpuRef.current.position.x = THREE.MathUtils.damp(gpuRef.current.position.x, 0.06 + e * 1.55, k, delta);
    }
    if (coolerRef.current) {
      coolerRef.current.position.x = THREE.MathUtils.damp(coolerRef.current.position.x, 0.0 + e * (coolerVariant === 'aio' ? 0.45 : 1.25), k, delta);
      coolerRef.current.position.y = THREE.MathUtils.damp(coolerRef.current.position.y, (coolerVariant === 'aio' ? 0.86 : 0.46) + e * (coolerVariant === 'aio' ? 0.36 : 0.18), k, delta);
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
  });

  const handleSelect = (id: RigComponentId) => (e: any) => {
    e?.stopPropagation?.();
    onSelectPart?.(id);
  };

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

      {/* Balanced Studio Lighting + HDRI */}
      <Environment preset="studio" environmentIntensity={isLight ? 1.1 : 0.92} />
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E2E8F0', isLight ? '#CBD5E1' : '#1E293B', isLight ? 1.3 : 1.0]} />
      <directionalLight
        position={[5.5, 7.5, 5.5]}
        intensity={isLight ? 2.4 : 2.9}
        color="#FFF9F0"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <spotLight position={[-4.5, 4.2, -3.5]} intensity={2.8} angle={0.55} penumbra={0.85} color="#93C5FD" />
      <pointLight ref={studioAccentRef} position={[3.2, 0.8, 2.5]} intensity={2.0} color="#F8FAFC" distance={9} />
      <pointLight ref={rgbLightRef} position={[0.18, 0.35, 0.08]} intensity={3.2} color={rgbColor} distance={4.8} />

      {/* Subtle Non-Reflective Ground Shadows (zero glaring white slab!) */}
      <ContactShadows
        position={[0, -1.28, 0]}
        opacity={isLight ? 0.38 : 0.72}
        scale={7.0}
        blur={2.4}
        far={3.8}
        color={isLight ? '#334155' : '#000000'}
      />

      {/* =================================================================
          UPRIGHT REAL CC-BY-4.0 PC HARDWARE ASSEMBLY
          case-meshify.glb has: top=-X, bottom=+X, open glass=+Y, front=+Z/-Z
          Rotating [0, 0, -Math.PI/2] stands it 100% upright facing +X open!
         ================================================================= */}
      <group position={[0, 0, 0]} scale={compactMode ? 0.94 : 1.0}>
        {/* 1. Real Fractal Design Meshify C Chassis — stood upright! */}
        <NormalizedGLBPart
          url={HARDWARE_MODELS.caseMeshify}
          targetMaxSize={2.55}
          rotation={[0, 0, -Math.PI / 2]}
          selected={selectedPart === 'case'}
          tintColor={chassisTint}
          envIntensity={1.6}
          onClick={handleSelect('case')}
        />

        {/* 2. Real Asus Strix B550-F Gaming Motherboard — flush against rear I/O cutout (+Z) */}
        <group ref={moboRef} position={[-0.34, 0.22, 0.22]}>
          <NormalizedGLBPart
            url={HARDWARE_MODELS.motherboardStrix}
            targetMaxSize={1.32}
            rotation={[0, 0, -Math.PI / 2]}
            selected={selectedPart === 'motherboard'}
            envIntensity={1.65}
            onClick={handleSelect('motherboard')}
          />
        </group>

        {/* 3. Real PC CPU Processor — seated upright on socket */}
        <group ref={cpuRef} position={[-0.24, 0.44, 0.2]}>
          <NormalizedGLBPart
            url={HARDWARE_MODELS.cpuProcessor}
            targetMaxSize={0.26}
            rotation={[0, 0, -Math.PI / 2]}
            selected={selectedPart === 'cpu'}
            envIntensity={1.85}
            onClick={handleSelect('cpu')}
          />
        </group>

        {/* 4. Real Corsair Vengeance RGB Pro RAM — standing vertically in DIMM slots */}
        <group ref={ramRef} position={[-0.18, 0.44, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <NormalizedGLBPart
            url={HARDWARE_MODELS.ramVengeance}
            targetMaxSize={0.56}
            rotation={[0, Math.PI / 2, 0]}
            selected={selectedPart === 'ram'}
            emissiveTint={rgbMode !== 'off' ? rgbColor : undefined}
            emissiveStrength={rgbMode !== 'off' ? 0.32 * rgbBrightness : 0}
            envIntensity={1.75}
            onClick={handleSelect('ram')}
          />
        </group>

        {/* 5. Real Samsung 990 Pro M.2 NVMe SSD — mounted horizontally on board */}
        <group ref={ssdRef} position={[-0.24, 0.08, 0.1]}>
          <NormalizedGLBPart
            url={HARDWARE_MODELS.ssd990Pro}
            targetMaxSize={0.36}
            rotation={[0, Math.PI / 2, 0]}
            selected={selectedPart === 'storage'}
            envIntensity={1.7}
            onClick={handleSelect('storage')}
          />
        </group>

        {/* 6. Real Graphics Card — exact horizontal PCIe mount (fans -Y, backplate +Y, length Z, logo +X) */}
        <group ref={gpuRef} position={[-0.04, -0.18, 0.22]}>
          <NormalizedGLBPart
            url={gpuVariant === 'trio' ? HARDWARE_MODELS.gpuTrio : HARDWARE_MODELS.gpuFe}
            targetMaxSize={1.3}
            rotation={gpuVariant === 'trio' ? [Math.PI, 0, 0] : [0, -Math.PI / 2, 0]}
            selected={selectedPart === 'gpu'}
            envIntensity={1.75}
            onClick={handleSelect('gpu')}
          />
        </group>

        {/* 7. Real CPU Cooling — Liquid AIO tucked inside top roof or Air Cooler over CPU */}
        <group ref={coolerRef} position={[0.0, coolerVariant === 'aio' ? 0.86 : 0.46, 0.1]}>
          <NormalizedGLBPart
            url={coolerVariant === 'aio' ? HARDWARE_MODELS.coolerAio : HARDWARE_MODELS.coolerAir}
            targetMaxSize={coolerVariant === 'aio' ? 1.08 : 0.56}
            rotation={coolerVariant === 'aio' ? [0, Math.PI / 2, 0] : [0, 0, -Math.PI / 2]}
            selected={selectedPart === 'cooling'}
            envIntensity={1.7}
            onClick={handleSelect('cooling')}
          />
        </group>

        {/* 8. Real Modular ATX PSU — tucked cleanly inside rear bottom bay (+Z) */}
        <group ref={psuRef} position={[-0.08, -0.82, 0.56]}>
          <NormalizedGLBPart
            url={HARDWARE_MODELS.psuAtx}
            targetMaxSize={0.72}
            rotation={[0, Math.PI / 2, 0]}
            selected={selectedPart === 'psu'}
            envIntensity={1.55}
            onClick={handleSelect('psu')}
          />
        </group>

        {/* 9. Physical Tempered Glass Side Panel (upright along +X) */}
        <group ref={glassRef} position={[0.56, 0.04, 0]}>
          <mesh onClick={handleSelect('case')} visible={!glassRemoved || exploded}>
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
          <lineSegments visible={!glassRemoved || exploded}>
            <edgesGeometry args={[new THREE.BoxGeometry(0.026, 2.18, 2.04)]} />
            <lineBasicMaterial color={isLight ? '#475569' : '#64748B'} transparent opacity={0.5} />
          </lineSegments>
        </group>

        {/* Clean tiny fixed-size hotspots (NO distanceFactor!) */}
        {showHotspots && !compactMode &&
          HOTSPOT_LABELS.map((h) => {
            const active = selectedPart === h.id;
            return (
              <Html key={h.id} position={h.pos} center style={{ pointerEvents: 'auto' }}>
                <button
                  type="button"
                  onClick={handleSelect(h.id)}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono-tech text-[9px] font-semibold backdrop-blur-md transition ${
                    active
                      ? 'scale-105 border-[#377DFF] bg-[#377DFF] text-white shadow-md shadow-[#377DFF]/40'
                      : isLight
                        ? 'border-black/15 bg-white/90 text-[#0F172A] hover:border-[#377DFF]'
                        : 'border-white/25 bg-[#0B0E14]/85 text-[#F5F7FA] hover:border-[#377DFF]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-[#38BDF8]'}`} />
                  {h.label}
                </button>
              </Html>
            );
          })}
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

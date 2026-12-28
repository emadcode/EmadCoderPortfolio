import { laptopFootprintScale } from './laptopDimensions.js';
import type { LaptopInternalLayoutProfile } from '@emadcoder/shared';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';
import {
  createBatteryPbrSet,
  createKeyboardDeckPbrSet,
  createMotherboardPbrSet,
  createNvmeSsdPbrSet,
  createSodimmPbrSet,
  createVentPerforationMap,
  createWifiCardPbrSet,
} from './hardwarePbrTextures.js';
import { laptopCameraFrame } from './laptopCameraFrame.js';
import { resolveHotspotScreenPositions } from './hotspotLayout.js';

export type LaptopPartId =
  | 'display'
  | 'keyboard'
  | 'ports'
  | 'cover'
  | 'cooling'
  | 'motherboard'
  | 'wifi'
  | 'speakers'
  | 'ssd'
  | 'ram'
  | 'battery';

export type DisassemblyStepId =
  | 'assembled'
  | 'cover'
  | 'battery'
  | 'ram'
  | 'ssd'
  | 'wifi'
  | 'cooling'
  | 'motherboard';

export type LaptopLightingPreset = 'studio' | 'warm' | 'technical';

export interface LaptopHotspotMeta {
  id: LaptopPartId;
  label: string;
  labelAr: string;
  pos: [number, number, number];
}

export const DISASSEMBLY_ORDER: DisassemblyStepId[] = [
  'assembled',
  'cover',
  'battery',
  'ram',
  'ssd',
  'wifi',
  'cooling',
  'motherboard',
];

export const LAPTOP_HOTSPOTS: LaptopHotspotMeta[] = [
  { id: 'display', label: 'Display', labelAr: 'الشاشة', pos: [0, 1.38, -0.78] },
  { id: 'keyboard', label: 'Keyboard', labelAr: 'الكيبورد', pos: [0.05, 0.34, 0.14] },
  { id: 'ports', label: 'I/O Ports', labelAr: 'المنافذ', pos: [1.18, 0.22, -0.05] },
  { id: 'cover', label: 'Bottom Cover', labelAr: 'الغطاء السفلي', pos: [0.78, 0.18, 0.72] },
  { id: 'cooling', label: 'Cooling Fan', labelAr: 'التبريد', pos: [-0.66, 0.35, -0.44] },
  { id: 'motherboard', label: 'System Board', labelAr: 'اللوحة الأم', pos: [0.06, 0.29, -0.18] },
  { id: 'ram', label: 'SO-DIMM RAM', labelAr: 'الرام', pos: [-0.36, 0.34, 0.14] },
  { id: 'ssd', label: 'M.2 SSD', labelAr: 'التخزين SSD', pos: [0.54, 0.34, 0.14] },
  { id: 'wifi', label: 'Wi-Fi 6E', labelAr: 'Wi-Fi', pos: [0.78, 0.33, -0.22] },
  { id: 'speakers', label: 'Speakers', labelAr: 'السماعات', pos: [-0.94, 0.29, 0.56] },
  { id: 'battery', label: 'Battery', labelAr: 'البطارية', pos: [0, 0.31, 0.58] },
];

export interface LaptopDiagnosticSceneProps {
  modelVariant?: 'gaming' | 'pro';
  chassisDimensions?: string;
  internalLayout?: LaptopInternalLayoutProfile;
  thermalMode?: boolean;
  fanCount?: 0 | 1 | 2;
  ssdFormFactor?: 'M.2 2230' | 'M.2 2242' | 'M.2 2280' | 'Soldered';
  ramSoldered?: boolean;
  batteryLabel?: string;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
  showHotspots?: boolean;
  openInternals?: boolean;
  disassemblyStep?: DisassemblyStepId;
  bottomCoverRemoved?: boolean;
  lidOpen?: boolean;
  explodeDistance?: number;
  isolatedPart?: LaptopPartId | null;
  lightingPreset?: LaptopLightingPreset;
  showAirflow?: boolean;
  portSide?: 'left' | 'right';
  verifiedHotspots?: LaptopPartId[];
  zoomCommand?: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
  hotspotButtonsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>;
  leaderLinesRef?: React.MutableRefObject<Partial<Record<LaptopPartId, SVGLineElement | null>>>;
  anchorDotsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, SVGCircleElement | null>>>;
}

const LAPTOP_CAMERA_VIEWS: Record<
  LaptopPartId | 'overview' | 'internals' | 'exploded' | 'ports_left' | 'ports_right',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [3.15, 2.05, 3.85], target: [0, 0.52, 0] },
  display: { pos: [0.0, 1.38, 3.15], target: [0, 0.92, -0.45] },
  keyboard: { pos: [0.28, 2.55, 2.0], target: [0, 0.25, 0.12] },
  ports: { pos: [3.05, 0.62, 0.35], target: [0.82, 0.18, -0.05] },
  ports_right: { pos: [3.05, 0.62, 0.35], target: [0.82, 0.18, -0.05] },
  ports_left: { pos: [-3.05, 0.62, 0.35], target: [-0.82, 0.18, -0.05] },
  cover: { pos: [2.75, 2.15, 2.85], target: [0, 0.12, 0.08] },
  cooling: { pos: [-1.65, 1.95, -1.65], target: [-0.36, 0.26, -0.34] },
  motherboard: { pos: [0.2, 2.65, 1.45], target: [0, 0.22, -0.1] },
  ssd: { pos: [1.52, 1.88, 1.25], target: [0.54, 0.25, 0.14] },
  wifi: { pos: [1.65, 1.72, -0.78], target: [0.76, 0.24, -0.22] },
  ram: { pos: [-1.38, 1.85, 1.32], target: [-0.36, 0.26, 0.14] },
  speakers: { pos: [-1.58, 1.55, 1.88], target: [-0.58, 0.22, 0.56] },
  battery: { pos: [0.22, 1.85, 2.25], target: [0, 0.22, 0.56] },
  internals: { pos: [0.0, 3.25, 2.85], target: [0, 0.18, 0.04] },
  exploded: { pos: [4.35, 3.15, 4.65], target: [0, 0.68, 0.02] },
};

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeMotherboardShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Contoured L-ish laptop PCB outline matching typical Latitude/ThinkPad service layout
  s.moveTo(-1.02, -0.44);
  s.lineTo(1.02, -0.44);
  s.lineTo(1.02, 0.34);
  s.lineTo(0.88, 0.44);
  s.lineTo(-0.56, 0.44);
  s.lineTo(-0.62, 0.28);
  s.lineTo(-1.02, 0.28);
  s.closePath();
  return s;
}

function makeScrollFanShape(): THREE.Shape {
  const s = new THREE.Shape();
  const r = 0.24;
  s.absarc(0, 0, r, Math.PI * 0.2, Math.PI * 1.9, false);
  s.lineTo(0.28, -0.18);
  s.lineTo(0.28, 0.16);
  s.lineTo(r * Math.cos(Math.PI * 0.2), r * Math.sin(Math.PI * 0.2));
  return s;
}

/**
 * Helper to apply consistent ghost-dimming to every material in a subtree
 * when another component is focused.
 */
function applyDimState(
  root: THREE.Object3D | null,
  dimmed: boolean,
  highlight: boolean,
) {
  if (!root) return;
  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m.userData.__origTransparent === undefined) {
        m.userData.__origTransparent = m.transparent;
        m.userData.__origOpacity = m.opacity;
        m.userData.__origDepthWrite = m.depthWrite;
      }
      if (dimmed) {
        m.transparent = true;
        m.opacity = 0.16;
        m.depthWrite = false;
      } else {
        m.transparent = Boolean(m.userData.__origTransparent);
        m.opacity = typeof m.userData.__origOpacity === 'number' ? m.userData.__origOpacity : 1;
        m.depthWrite = m.userData.__origDepthWrite !== false;
      }
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const sm = m as THREE.MeshStandardMaterial;
        if (highlight && !dimmed) {
          sm.emissive.set('#377DFF');
          sm.emissiveIntensity = 0.12;
        } else if (!sm.userData.__keepEmissive) {
          sm.emissive.set('#000000');
          sm.emissiveIntensity = 0;
        }
      }
    }
  });
}

function CentrifugalBlowerFan({
  position,
  mirrorX = false,
  paused,
}: {
  position: [number, number, number];
  mirrorX?: boolean;
  paused: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const bladeCount = 24;

  const { shroudGeo, hubGeo, bladeGeo, screwGeo } = useMemo(() => {
    const shape = makeScrollFanShape();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.195, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const shroud = new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 28,
    });
    shroud.rotateX(-Math.PI / 2);
    return {
      shroudGeo: shroud,
      hubGeo: new THREE.CylinderGeometry(0.068, 0.068, 0.028, 24),
      bladeGeo: new THREE.BoxGeometry(0.115, 0.032, 0.008),
      screwGeo: new THREE.CylinderGeometry(0.015, 0.015, 0.01, 10),
    };
  }, []);

  useEffect(() => {
    if (!bladesRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.125, 0, Math.sin(a) * 0.125);
      dummy.rotation.set(0.16, -a - 0.35, 0);
      dummy.updateMatrix();
      bladesRef.current.setMatrixAt(i, dummy.matrix);
    }
    bladesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      shroudGeo.dispose();
      hubGeo.dispose();
      bladeGeo.dispose();
      screwGeo.dispose();
    };
  }, [shroudGeo, hubGeo, bladeGeo, screwGeo]);

  useFrame((_, rawDelta) => {
    if (!paused && rotorRef.current) {
      rotorRef.current.rotation.y += Math.min(rawDelta, 0.05) * (mirrorX ? -6.4 : 6.4);
    }
  });

  return (
    <group position={position} scale={[mirrorX ? -1 : 1, 1, 1]}>
      {/* Scroll volute aluminum shroud */}
      <mesh geometry={shroudGeo} position={[0, -0.025, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#252B36" metalness={0.82} roughness={0.3} />
      </mesh>
      {/* Inner recessed housing base */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.012, 32]} />
        <meshStandardMaterial color="#10141C" metalness={0.55} roughness={0.5} />
      </mesh>
      {/* Rotor hub + 24 instanced curved impeller blades */}
      <group ref={rotorRef} position={[0, 0.004, 0]}>
        <mesh geometry={hubGeo} castShadow>
          <meshStandardMaterial color="#475569" metalness={0.86} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.016, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.004, 20]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.2} />
        </mesh>
        <instancedMesh ref={bladesRef} args={[bladeGeo, undefined, bladeCount]}>
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.36} />
        </instancedMesh>
      </group>
      {/* 3 fan shroud mounting screws */}
      {[
        [-0.22, 0.032, 0.14],
        [0.24, 0.032, 0.13],
        [0.24, 0.032, -0.15],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} geometry={screwGeo} position={[x, y, z]}>
          <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function HeatsinkFinStack({
  position,
  finCount = 24,
  width = 0.56,
}: {
  position: [number, number, number];
  finCount?: number;
  width?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(0.008, 0.056, 0.11), []);

  useEffect(() => {
    if (!ref.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      const t = finCount > 1 ? i / (finCount - 1) : 0.5;
      dummy.position.set((t - 0.5) * width, 0, 0);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [finCount, width]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <instancedMesh ref={ref} args={[geo, undefined, finCount]} position={position} castShadow>
      <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.26} />
    </instancedMesh>
  );
}

function AirflowStreamlines({
  visible,
  fanCount,
  paused,
}: {
  visible: boolean;
  fanCount: 0 | 1 | 2;
  paused: boolean;
}) {
  const dotsRef = useRef<THREE.InstancedMesh>(null);
  const curves = useMemo(() => {
    const out: THREE.CatmullRomCurve3[] = [];
    if (fanCount >= 1) {
      // Cool intake curving into left blower
      out.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.68, 0.34, -0.34),
          new THREE.Vector3(-0.68, 0.16, -0.38),
          new THREE.Vector3(-0.66, 0.04, -0.58),
          new THREE.Vector3(-0.66, 0.04, -0.92),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.56, 0.28, -0.44),
          new THREE.Vector3(-0.62, 0.12, -0.46),
          new THREE.Vector3(-0.54, 0.04, -0.68),
          new THREE.Vector3(-0.52, 0.04, -0.96),
        ]),
      );
    }
    if (fanCount === 2) {
      out.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.68, 0.34, -0.34),
          new THREE.Vector3(0.68, 0.16, -0.38),
          new THREE.Vector3(0.66, 0.04, -0.58),
          new THREE.Vector3(0.66, 0.04, -0.92),
        ]),
      );
    }
    return out;
  }, [fanCount]);

  const { tubeGeos, dotGeo } = useMemo(() => {
    return {
      tubeGeos: curves.map((c) => new THREE.TubeGeometry(c, 28, 0.008, 6, false)),
      dotGeo: new THREE.SphereGeometry(0.018, 10, 10),
    };
  }, [curves]);

  useEffect(() => {
    return () => {
      tubeGeos.forEach((g) => g.dispose());
      dotGeo.dispose();
    };
  }, [tubeGeos, dotGeo]);

  const totalDots = curves.length * 4;
  const tmpPt = useMemo(() => new THREE.Vector3(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!visible || !dotsRef.current || curves.length === 0) return;
    const t = paused ? 0.5 : state.clock.getElapsedTime() * 0.55;
    let idx = 0;
    for (const c of curves) {
      for (let d = 0; d < 4; d++) {
        const u = (t + d * 0.25) % 1;
        c.getPointAt(u, tmpPt);
        dummy.position.copy(tmpPt);
        dummy.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.55);
        dummy.updateMatrix();
        dotsRef.current.setMatrixAt(idx, dummy.matrix);
        // Cool blue intake -> warm amber exhaust
        tmpColor.set(u < 0.45 ? '#38BDF8' : u < 0.72 ? '#FBBF24' : '#F97316');
        dotsRef.current.setColorAt(idx, tmpColor);
        idx++;
      }
    }
    dotsRef.current.instanceMatrix.needsUpdate = true;
    if (dotsRef.current.instanceColor) dotsRef.current.instanceColor.needsUpdate = true;
  });

  if (!visible || curves.length === 0) return null;

  return (
    <group>
      {tubeGeos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
      <instancedMesh ref={dotsRef} args={[dotGeo, undefined, totalDots]}>
        <meshBasicMaterial transparent opacity={0.9} />
      </instancedMesh>
    </group>
  );
}

function LaptopInternalLayout({
  visible,
  internalLayout,
  thermalMode = false,
  fanCount = 1,
  ssdFormFactor = 'M.2 2230',
  ramSoldered = false,
  batteryLabel = '54Wh 3-CELL · 11.4V',
  disassemblyStep = 'cover',
  bottomCoverRemoved = true,
  lidOpen = true,
  explodeDistance = 0,
  isolatedPart = null,
  showAirflow = false,
  selectedPart,
  onSelectPart,
}: {
  visible: boolean;
  internalLayout?: LaptopInternalLayoutProfile;
  thermalMode?: boolean;
  fanCount?: 0 | 1 | 2;
  ssdFormFactor?: 'M.2 2230' | 'M.2 2242' | 'M.2 2280' | 'Soldered';
  ramSoldered?: boolean;
  batteryLabel?: string;
  disassemblyStep?: DisassemblyStepId;
  bottomCoverRemoved?: boolean;
  lidOpen?: boolean;
  explodeDistance?: number;
  isolatedPart?: LaptopPartId | null;
  showAirflow?: boolean;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
}) {
  const coverRef = useRef<THREE.Group>(null);
  const screwsRef = useRef<THREE.Group>(null);
  const keyboardDeckRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const chassisRef = useRef<THREE.Group>(null);
  const boardRef = useRef<THREE.Group>(null);
  const coolingRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const ramUpperStickRef = useRef<THREE.Group>(null);
  const ssdRef = useRef<THREE.Group>(null);
  const ssdShieldRef = useRef<THREE.Group>(null);
  const ssdStickRef = useRef<THREE.Group>(null);
  const wifiRef = useRef<THREE.Group>(null);
  const batteryRef = useRef<THREE.Group>(null);
  const batteryPlugRef = useRef<THREE.Group>(null);
  const speakersRef = useRef<THREE.Group>(null);
  const smdInstRef = useRef<THREE.InstancedMesh>(null);
  const chokeInstRef = useRef<THREE.InstancedMesh>(null);
  const { reducedMotion } = useAppStore();

  // Generate paired PBR canvas texture sets (cached & disposed cleanly on unmount)
  const pbr = useMemo(() => {
    const mobo = createMotherboardPbrSet();
    const ram = createSodimmPbrSet(ramSoldered ? 'DDR4 · SO-DIMM' : 'DDR4/DDR5 · SO-DIMM');
    const ssd = createNvmeSsdPbrSet(ssdFormFactor);
    const battery = createBatteryPbrSet(batteryLabel);
    const wifi = createWifiCardPbrSet();
    const keyboard = createKeyboardDeckPbrSet();
    const ventMap = createVentPerforationMap(fanCount);
    return { mobo, ram, ssd, battery, wifi, keyboard, ventMap };
  }, [fanCount, ssdFormFactor, ramSoldered, batteryLabel]);

  // Procedural CAD-style geometries (disposed cleanly on unmount)
  const geos = useMemo(() => {
    const chassisOuter = makeRoundedRectShape(2.36, 1.62, 0.08);
    const chassisTub = new THREE.ExtrudeGeometry(chassisOuter, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    });
    chassisTub.rotateX(-Math.PI / 2);

    const coverOuter = makeRoundedRectShape(2.35, 1.61, 0.08);
    const coverGeo = new THREE.ExtrudeGeometry(coverOuter, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 16,
    });
    coverGeo.rotateX(-Math.PI / 2);

    const moboShape = makeMotherboardShape();
    const moboGeo = new THREE.ExtrudeGeometry(moboShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    moboGeo.rotateX(-Math.PI / 2);

    // Copper heat pipes routed cleanly from CPU die (-0.08, 0.03, -0.24) to fan fin exhaust
    const pipe1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.036, -0.2),
      new THREE.Vector3(-0.28, 0.038, -0.28),
      new THREE.Vector3(-0.56, 0.038, -0.44),
      new THREE.Vector3(-0.66, 0.038, -0.58),
    ]);
    const pipe2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.036, -0.14),
      new THREE.Vector3(-0.26, 0.036, -0.2),
      new THREE.Vector3(-0.48, 0.036, -0.34),
      new THREE.Vector3(-0.58, 0.036, -0.56),
    ]);
    const pipeRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.036, -0.18),
      new THREE.Vector3(0.28, 0.038, -0.28),
      new THREE.Vector3(0.56, 0.038, -0.44),
      new THREE.Vector3(0.66, 0.038, -0.58),
    ]);

    // Battery ribbon harness curving into JBAT1 motherboard header
    const batCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.02, 0.42),
      new THREE.Vector3(-0.02, 0.026, 0.34),
      new THREE.Vector3(0.02, 0.024, 0.28),
    ]);

    // Dual coaxial WLAN antenna leads (black MAIN + white AUX) routed to display hinge
    const antBlack = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.74, 0.022, -0.28),
      new THREE.Vector3(0.88, 0.024, -0.42),
      new THREE.Vector3(0.95, 0.024, -0.68),
    ]);
    const antWhite = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.82, 0.022, -0.28),
      new THREE.Vector3(0.92, 0.024, -0.44),
      new THREE.Vector3(0.98, 0.024, -0.68),
    ]);

    // Display eDP flex ribbon cable
    const edpCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.032, -0.74),
      new THREE.Vector3(0.24, 0.028, -0.58),
      new THREE.Vector3(0.22, 0.022, -0.44),
    ]);

    return {
      chassisTub,
      coverGeo,
      moboGeo,
      pipe1Geo: new THREE.TubeGeometry(pipe1, 24, 0.017, 10, false),
      pipe2Geo: new THREE.TubeGeometry(pipe2, 24, 0.013, 10, false),
      pipeRightGeo: new THREE.TubeGeometry(pipeRight, 24, 0.017, 10, false),
      batCableGeo: new THREE.TubeGeometry(batCable, 16, 0.012, 8, false),
      antBlackGeo: new THREE.TubeGeometry(antBlack, 18, 0.006, 6, false),
      antWhiteGeo: new THREE.TubeGeometry(antWhite, 18, 0.006, 6, false),
      edpCableGeo: new THREE.TubeGeometry(edpCable, 14, 0.01, 6, false),
      smdGeo: new THREE.BoxGeometry(0.022, 0.012, 0.014),
      chokeGeo: new THREE.BoxGeometry(0.056, 0.026, 0.052),
    };
  }, []);

  // Populate SMD capacitors/resistors & VRM chokes via InstancedMesh (2 draw calls total!)
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (smdInstRef.current) {
      let i = 0;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 12; col++) {
          const x = -0.84 + col * 0.148;
          const z = row < 2 ? -0.36 + row * 0.09 : 0.06 + (row - 2) * 0.11;
          dummy.position.set(x, 0.03, z);
          dummy.rotation.set(0, (col % 2) * (Math.PI / 2), 0);
          dummy.updateMatrix();
          smdInstRef.current.setMatrixAt(i++, dummy.matrix);
        }
      }
      smdInstRef.current.instanceMatrix.needsUpdate = true;
    }
    if (chokeInstRef.current) {
      const spots: Array<[number, number]> = [
        [-0.36, -0.26], [-0.36, -0.18], [-0.36, -0.1], [-0.36, -0.02],
        [-0.24, -0.34], [-0.16, -0.34], [-0.08, -0.34],
        [0.14, -0.32], [0.22, -0.32], [0.3, -0.32],
        [0.44, -0.28], [0.54, -0.28], [0.16, -0.06], [0.28, -0.06],
      ];
      spots.forEach(([x, z], idx) => {
        dummy.position.set(x, 0.034, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        chokeInstRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      chokeInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Dispose textures and geometries on unmount
  useEffect(() => {
    return () => {
      pbr.mobo.dispose();
      pbr.ram.dispose();
      pbr.ssd.dispose();
      pbr.battery.dispose();
      pbr.wifi.dispose();
      pbr.keyboard.dispose();
      pbr.ventMap.dispose();
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [pbr, geos]);

  const stepIdx = DISASSEMBLY_ORDER.indexOf(disassemblyStep);
  const coverIsOff = bottomCoverRemoved || stepIdx >= 1 || disassemblyStep === 'cover';
  const batteryUnplugged = stepIdx >= 2 || selectedPart === 'battery';
  const ramPopped = stepIdx >= 3 || selectedPart === 'ram';
  const ssdPopped = stepIdx >= 4 || selectedPart === 'ssd';
  const wifiPopped = stepIdx >= 5 || selectedPart === 'wifi';

  // Dim unrelated parts cleanly when a specific part is focused or thermalMode is active
  useEffect(() => {
    const dim = (id: LaptopPartId) =>
      thermalMode
        ? id !== 'cooling'
        : Boolean(!isolatedPart && selectedPart && selectedPart !== id);
    const hi = (id: LaptopPartId) => (thermalMode ? id === 'cooling' : selectedPart === id);
    applyDimState(chassisRef.current, dim('ports') && dim('keyboard') && dim('display'), false);
    applyDimState(boardRef.current, dim('motherboard'), hi('motherboard'));
    applyDimState(coolingRef.current, dim('cooling'), hi('cooling'));
    applyDimState(ramRef.current, dim('ram'), hi('ram'));
    applyDimState(ssdRef.current, dim('ssd'), hi('ssd'));
    applyDimState(wifiRef.current, dim('wifi'), hi('wifi'));
    applyDimState(batteryRef.current, dim('battery'), hi('battery'));
    applyDimState(speakersRef.current, dim('speakers'), hi('speakers'));
    applyDimState(coverRef.current, dim('cover'), hi('cover'));
    applyDimState(keyboardDeckRef.current, dim('keyboard'), hi('keyboard'));
    applyDimState(lidRef.current, dim('display'), hi('display'));
  }, [selectedPart, isolatedPart, thermalMode]);

  // Smooth spring/lerp transitions for continuous explode slider + guided disassembly
  useFrame((_, rawDelta) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-7 * Math.min(rawDelta, 0.05));
    const ex = THREE.MathUtils.clamp(explodeDistance, 0, 1);

    if (coverRef.current) {
      const targetY = coverIsOff ? -0.22 - ex * 0.62 : 0.14;
      const targetZ = coverIsOff && ex < 0.05 ? -0.1 : 0;
      const targetScale = coverIsOff && ex < 0.05 && disassemblyStep !== 'cover' && selectedPart !== 'cover' ? 0.001 : 1;
      coverRef.current.position.y = THREE.MathUtils.lerp(coverRef.current.position.y, targetY, k);
      coverRef.current.position.z = THREE.MathUtils.lerp(coverRef.current.position.z, targetZ, k);
      coverRef.current.scale.setScalar(THREE.MathUtils.lerp(coverRef.current.scale.x, targetScale, k));
    }
    if (screwsRef.current) {
      screwsRef.current.position.y = THREE.MathUtils.lerp(
        screwsRef.current.position.y,
        coverIsOff ? -0.34 - ex * 0.72 : 0.17,
        k,
      );
    }
    if (keyboardDeckRef.current) {
      keyboardDeckRef.current.position.y = THREE.MathUtils.lerp(keyboardDeckRef.current.position.y, 0.05 + ex * 0.56, k);
    }
    if (lidRef.current) {
      const targetRot = lidOpen ? -Math.PI * 0.58 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(lidRef.current.rotation.x, targetRot, k);
      lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, 0.08 + ex * 0.54, k);
    }
    if (boardRef.current) {
      boardRef.current.position.y = THREE.MathUtils.lerp(boardRef.current.position.y, 0.05 + ex * 0.12, k);
    }
    if (coolingRef.current) {
      coolingRef.current.position.y = THREE.MathUtils.lerp(coolingRef.current.position.y, 0.085 + ex * 0.42, k);
    }
    if (ramRef.current) {
      ramRef.current.position.y = THREE.MathUtils.lerp(ramRef.current.position.y, 0.09 + ex * 0.34, k);
    }
    if (ramUpperStickRef.current) {
      // Realistic 25° SO-DIMM spring-clip ejection angle during RAM inspection/step
      ramUpperStickRef.current.rotation.x = THREE.MathUtils.lerp(ramUpperStickRef.current.rotation.x, ramPopped ? -0.44 : 0, k);
      ramUpperStickRef.current.position.y = THREE.MathUtils.lerp(ramUpperStickRef.current.position.y, ramPopped ? 0.036 : 0.012, k);
    }
    if (ssdRef.current) {
      ssdRef.current.position.y = THREE.MathUtils.lerp(ssdRef.current.position.y, 0.09 + ex * 0.36, k);
    }
    if (ssdShieldRef.current) {
      ssdShieldRef.current.position.y = THREE.MathUtils.lerp(ssdShieldRef.current.position.y, ssdPopped ? 0.16 + ex * 0.12 : 0.028, k);
    }
    if (ssdStickRef.current) {
      ssdStickRef.current.rotation.z = THREE.MathUtils.lerp(ssdStickRef.current.rotation.z, ssdPopped ? 0.32 : 0, k);
      ssdStickRef.current.position.y = THREE.MathUtils.lerp(ssdStickRef.current.position.y, ssdPopped ? 0.04 : 0.008, k);
    }
    if (wifiRef.current) {
      wifiRef.current.position.y = THREE.MathUtils.lerp(wifiRef.current.position.y, 0.09 + ex * 0.3 + (wifiPopped ? 0.08 : 0), k);
    }
    if (batteryRef.current) {
      batteryRef.current.position.y = THREE.MathUtils.lerp(batteryRef.current.position.y, 0.085 + ex * 0.24, k);
    }
    if (batteryPlugRef.current) {
      batteryPlugRef.current.position.y = THREE.MathUtils.lerp(batteryPlugRef.current.position.y, batteryUnplugged ? 0.085 : 0.022, k);
    }
    if (speakersRef.current) {
      speakersRef.current.position.y = THREE.MathUtils.lerp(speakersRef.current.position.y, 0.07 + ex * 0.18, k);
    }
  });

  if (!visible) return null;

  const showPart = (id: LaptopPartId) => !isolatedPart || isolatedPart === id;
  const effFanCount = internalLayout?.fanCount ?? fanCount;
  const hasDgpu = Boolean(internalLayout?.hasDiscreteGpu);
  const exhaustVents = internalLayout?.exhaustVents ?? (effFanCount === 2 ? 2 : 1);
  const ramShieldType = internalLayout?.ramShieldType ?? 'none';
  const hasEmptyM2Footprint = Boolean(internalLayout?.ssdHasEmptyFootprint);
  const isTufLayout = internalLayout?.layoutId === 'tuf_a15_fa507nu';
  const isCyborgLayout = internalLayout?.layoutId === 'cyborg_15_a13vf';
  const ssdLength = ssdFormFactor === 'M.2 2230' ? 0.28 : ssdFormFactor === 'M.2 2242' ? 0.38 : 0.62;
  const totalScrews = internalLayout?.bottomScrewCount ?? 8;
  const captiveScrews: Array<[number, number]> = Array.from({ length: totalScrews }, (_, idx) => {
    const perSide = Math.ceil(totalScrews / 2);
    const col = idx < perSide ? idx : idx - perSide;
    const t = perSide > 1 ? col / (perSide - 1) : 0.5;
    return [-1.08 + t * 2.16, idx < perSide ? -0.7 : 0.7];
  });

  return (
    <group position={[0, 0.26, 0]}>
      {/* 1. Contoured Aluminum/Carbon Lower Chassis Tub + Side I/O Ports + Hinges */}
      {!isolatedPart && (
        <group ref={chassisRef}>
          <mesh geometry={geos.chassisTub} position={[0, -0.02, 0]} receiveShadow castShadow>
            <meshStandardMaterial color="#1D232E" roughness={0.36} metalness={0.68} />
          </mesh>
          {/* Rear Exhaust Louvers */}
          {[-0.66, 0.66].slice(0, Math.max(1, fanCount)).map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.015, -0.805]}>
              <boxGeometry args={[0.52, 0.036, 0.022]} />
              <meshStandardMaterial color="#0A0D13" metalness={0.4} roughness={0.7} />
            </mesh>
          ))}
          {/* Left I/O Port Housings: 2× Thunderbolt 4 / USB-C + Optional SmartCard */}
          <group
            position={[-1.185, 0.015, -0.18]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart?.('ports');
            }}
          >
            {[-0.14, 0.02].map((pz, i) => (
              <group key={i} position={[0, 0, pz]}>
                <mesh>
                  <boxGeometry args={[0.022, 0.022, 0.072]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.22} />
                </mesh>
                <mesh position={[-0.008, 0, 0]}>
                  <boxGeometry args={[0.01, 0.012, 0.056]} />
                  <meshStandardMaterial color="#0B0F17" metalness={0.3} roughness={0.6} />
                </mesh>
              </group>
            ))}
          </group>
          {/* Right I/O Port Housings: RJ-45, HDMI, 2× USB-A, 3.5mm Audio Jack */}
          <group
            position={[1.185, 0.015, -0.05]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart?.('ports');
            }}
          >
            <mesh position={[0, 0, -0.26]}>
              <boxGeometry args={[0.024, 0.034, 0.11]} />
              <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0, -0.09]}>
              <boxGeometry args={[0.024, 0.026, 0.105]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.24} />
            </mesh>
            <mesh position={[0, 0, 0.08]}>
              <boxGeometry args={[0.024, 0.026, 0.105]} />
              <meshStandardMaterial color="#1D4ED8" metalness={0.45} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.24]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, 0.028, 16]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.22} />
            </mesh>
          </group>
          {/* Dual Metallic Clutch Hinges */}
          {[-0.86, 0.86].map((hx) => (
            <group key={hx} position={[hx, 0.05, -0.76]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.028, 0.028, 0.22, 18]} />
                <meshStandardMaterial color="#64748B" metalness={0.88} roughness={0.24} />
              </mesh>
              <mesh position={[0, -0.02, 0.08]}>
                <boxGeometry args={[0.14, 0.012, 0.16]} />
                <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* Display eDP flex ribbon */}
          <mesh geometry={geos.edpCableGeo}>
            <meshStandardMaterial color="#D97706" roughness={0.45} metalness={0.25} />
          </mesh>
        </group>
      )}

      {/* 2. Top Keyboard & Glass Touchpad Deck (floats upward on explode or keyboard inspection) */}
      {(explodeDistance > 0.04 || selectedPart === 'keyboard') && !isolatedPart && (
        <group ref={keyboardDeckRef} position={[0, 0.05, 0]} onClick={(e) => { e.stopPropagation(); onSelectPart?.('keyboard'); }}>
          <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.28, 1.54]} />
            <meshStandardMaterial
              map={pbr.keyboard.map}
              bumpMap={pbr.keyboard.bumpMap}
              bumpScale={0.012}
              roughnessMap={pbr.keyboard.roughnessMap}
              metalnessMap={pbr.keyboard.metalnessMap}
              roughness={0.75}
              metalness={0.35}
              transparent
              opacity={explodeDistance > 0.04 ? 0.92 : 0.98}
            />
          </mesh>
        </group>
      )}

      {/* 3. Hinged Display Assembly */}
      {(explodeDistance > 0.04 || !lidOpen || selectedPart === 'display') && !isolatedPart && (
        <group ref={lidRef} position={[0, 0.08, -0.78]} onClick={(e) => { e.stopPropagation(); onSelectPart?.('display'); }}>
          <mesh position={[0, 0.022, 0.78]} castShadow>
            <boxGeometry args={[2.32, 0.03, 1.58]} />
            <meshStandardMaterial color="#27303F" metalness={0.68} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.005, 0.78]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.12, 1.36]} />
            <meshStandardMaterial
              color="#0B1120"
              emissive="#1E3A8A"
              emissiveIntensity={lidOpen ? 0.32 : 0}
              roughness={0.14}
              metalness={0.18}
            />
          </mesh>
        </group>
      )}

      {/* 4. Photorealistic Contoured System Board (Motherboard) + SMD InstancedMeshes + CPU + CMOS */}
      {showPart('motherboard') && (
        <group
          ref={boardRef}
          position={[0, 0.05, -0.14]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('motherboard');
          }}
        >
          <mesh geometry={geos.moboGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={pbr.mobo.map}
              bumpMap={pbr.mobo.bumpMap}
              bumpScale={0.012}
              roughnessMap={pbr.mobo.roughnessMap}
              metalnessMap={pbr.mobo.metalnessMap}
              roughness={0.7}
              metalness={0.35}
            />
          </mesh>
          {/* 48 Instanced SMD Capacitors & Resistors */}
          <instancedMesh ref={smdInstRef} args={[geos.smdGeo, undefined, 48]}>
            <meshStandardMaterial color="#C89E52" metalness={0.72} roughness={0.34} />
          </instancedMesh>
          {/* 14 Instanced VRM Chokes / Inductors */}
          <instancedMesh ref={chokeInstRef} args={[geos.chokeGeo, undefined, 14]} castShadow>
            <meshStandardMaterial color="#2B3340" metalness={0.55} roughness={0.44} />
          </instancedMesh>
          {/* CPU/SoC Package Substrate + Mirror Silicon Die */}
          <group position={[-0.08, 0.028, -0.14]}>
            <mesh>
              <boxGeometry args={[0.28, 0.012, 0.24]} />
              <meshStandardMaterial color="#0F4B36" roughness={0.48} metalness={0.28} />
            </mesh>
            <mesh position={[0, 0.01, 0]}>
              <boxGeometry args={[0.14, 0.01, 0.09]} />
              <meshStandardMaterial color="#9CA3AF" metalness={0.96} roughness={0.08} />
            </mesh>
          </group>
          {/* Discrete GPU Package + 4 GDDR6 VRAM Modules (LOQ / TUF / Cyborg / Precision) */}
          {hasDgpu && (
            <group position={[0.26, 0.028, -0.14]}>
              <mesh>
                <boxGeometry args={[0.26, 0.012, 0.24]} />
                <meshStandardMaterial color="#0A2540" roughness={0.44} metalness={0.3} />
              </mesh>
              <mesh position={[0, 0.01, 0]}>
                <boxGeometry args={[0.13, 0.01, 0.11]} />
                <meshStandardMaterial color="#64748B" metalness={0.95} roughness={0.1} />
              </mesh>
              {[[-0.1, -0.07], [0.1, -0.07], [-0.1, 0.07], [0.1, 0.07]].map(([vx, vz], i) => (
                <mesh key={i} position={[vx, 0.008, vz]}>
                  <boxGeometry args={[0.044, 0.009, 0.044]} />
                  <meshStandardMaterial color="#181C24" roughness={0.55} />
                </mesh>
              ))}
            </group>
          )}
          {/* Unpopulated Secondary M.2 PCB Footprint (MSI Cyborg 15 A13VF) */}
          {hasEmptyM2Footprint && (
            <mesh position={[0.54, 0.027, 0.34]}>
              <boxGeometry args={[0.56, 0.003, 0.18]} />
              <meshStandardMaterial color="#1E293B" roughness={0.8} metalness={0.15} />
            </mesh>
          )}
          {/* CR2032 CMOS Coin-Cell Battery */}
          <group position={[0.42, 0.032, -0.22]}>
            <mesh>
              <cylinderGeometry args={[0.072, 0.072, 0.02, 24]} />
              <meshStandardMaterial color="#181C24" roughness={0.55} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0.008, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.014, 24]} />
              <meshStandardMaterial color="#D1D5DB" metalness={0.95} roughness={0.14} />
            </mesh>
          </group>
          {/* Metallic SO-DIMM & M.2 Connector Headers */}
          <mesh position={[-0.36, 0.032, 0.22]}>
            <boxGeometry args={[0.58, 0.022, 0.04]} />
            <meshStandardMaterial color="#1E293B" roughness={0.42} metalness={0.45} />
          </mesh>
          <mesh position={[0.26, 0.032, 0.14]}>
            <boxGeometry args={[0.044, 0.024, 0.2]} />
            <meshStandardMaterial color="#1E293B" roughness={0.42} metalness={0.45} />
          </mesh>
          {/* Keyed White JBAT1 Battery Header */}
          <mesh position={[0.02, 0.032, 0.4]}>
            <boxGeometry args={[0.12, 0.022, 0.042]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.55} metalness={0.1} />
          </mesh>
        </group>
      )}

      {/* 5. Model-Matched Centrifugal Cooling Assembly + Copper Heat Pipes + Fin Stack + Airflow */}
      {showPart('cooling') && (
        <group
          ref={coolingRef}
          position={[0, 0.085, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('cooling');
          }}
        >
          {effFanCount >= 1 && (
            <>
              <CentrifugalBlowerFan
                position={[-0.66, 0.014, -0.4]}
                paused={reducedMotion}
              />
              <HeatsinkFinStack position={[-0.66, 0.014, -0.68]} finCount={24} width={0.52} />
              {/* Side Exhaust Fin Stack (4-vent TUF A15 OR dual-sink Cyborg 15) */}
              {(exhaustVents === 4 || isCyborgLayout) && (
                <group position={[-1.02, 0.014, -0.34]} rotation={[0, Math.PI / 2, 0]}>
                  <HeatsinkFinStack position={[0, 0, 0]} finCount={18} width={0.38} />
                </group>
              )}
              {/* Milled Copper CPU Coldplate + 4 Retention Screws */}
              <group position={[-0.08, 0.024, -0.18]}>
                <mesh castShadow>
                  <boxGeometry args={[0.3, 0.018, 0.26]} />
                  <meshStandardMaterial color="#C87544" metalness={0.92} roughness={0.22} />
                </mesh>
                {[[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]].map(([sx, sz], i) => (
                  <mesh key={i} position={[sx, 0.016, sz]}>
                    <cylinderGeometry args={[0.016, 0.016, 0.016, 12]} />
                    <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.2} />
                  </mesh>
                ))}
              </group>
              {/* Discrete GPU Copper Coldplate */}
              {hasDgpu && (
                <mesh position={[0.26, 0.024, -0.18]} castShadow>
                  <boxGeometry args={[0.28, 0.018, 0.24]} />
                  <meshStandardMaterial color="#C87544" metalness={0.92} roughness={0.22} />
                </mesh>
              )}
              <mesh geometry={geos.pipe1Geo} castShadow>
                <meshStandardMaterial color="#CF7845" metalness={0.94} roughness={0.18} />
              </mesh>
              <mesh geometry={geos.pipe2Geo} castShadow>
                <meshStandardMaterial color="#B86434" metalness={0.94} roughness={0.2} />
              </mesh>
              {/* TUF A15 extra shared copper heatpipes (5-pipe visual density) */}
              {isTufLayout && (
                <mesh position={[0.08, 0.036, -0.26]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.014, 0.014, 1.18, 12]} />
                  <meshStandardMaterial color="#D97F47" metalness={0.94} roughness={0.18} />
                </mesh>
              )}
            </>
          )}
          {effFanCount === 2 && (
            <>
              <CentrifugalBlowerFan
                position={[0.66, 0.014, -0.4]}
                mirrorX
                paused={reducedMotion}
              />
              <HeatsinkFinStack position={[0.66, 0.014, -0.68]} finCount={24} width={0.52} />
              {exhaustVents === 4 && (
                <group position={[1.02, 0.014, -0.34]} rotation={[0, Math.PI / 2, 0]}>
                  <HeatsinkFinStack position={[0, 0, 0]} finCount={18} width={0.38} />
                </group>
              )}
              <mesh geometry={geos.pipeRightGeo} castShadow>
                <meshStandardMaterial color="#CF7845" metalness={0.94} roughness={0.18} />
              </mesh>
            </>
          )}
          {effFanCount === 0 && (
            <mesh position={[0, 0.01, -0.22]} castShadow>
              <boxGeometry args={[1.28, 0.012, 0.56]} />
              <meshStandardMaterial color="#475569" metalness={0.86} roughness={0.28} />
            </mesh>
          )}
          <AirflowStreamlines
            visible={showAirflow && effFanCount > 0}
            fanCount={effFanCount}
            paused={reducedMotion}
          />
        </group>
      )}

      {/* 6. Realistic SO-DIMM RAM Modules + Pop-Up Ejection Animation */}
      {showPart('ram') && (
        <group
          ref={ramRef}
          position={[-0.36, 0.09, 0.14]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('ram');
          }}
        >
          {/* Lower slot: soldered BGA chips (ThinkPad 21JK) OR removable SO-DIMM */}
          {ramSoldered ? (
            <group position={[0, 0.002, -0.1]}>
              {[-0.2, -0.07, 0.07, 0.2].map((dx, i) => (
                <mesh key={i} position={[dx, 0, 0]}>
                  <boxGeometry args={[0.095, 0.014, 0.09]} />
                  <meshStandardMaterial color="#15181F" roughness={0.62} metalness={0.2} />
                </mesh>
              ))}
            </group>
          ) : (
            <mesh position={[0, 0.002, -0.09]} castShadow>
              <boxGeometry args={[0.56, 0.014, 0.2]} />
              <meshStandardMaterial
                map={pbr.ram.map}
                bumpMap={pbr.ram.bumpMap}
                bumpScale={0.008}
                roughnessMap={pbr.ram.roughnessMap}
                metalnessMap={pbr.ram.metalnessMap}
                roughness={0.68}
                metalness={0.5}
              />
            </mesh>
          )}

          {/* Upper Replaceable SO-DIMM Stick (pivots up 25° when inspecting RAM!) */}
          <group ref={ramUpperStickRef} position={[0, 0.012, 0.07]}>
            <mesh castShadow>
              <boxGeometry args={[0.56, 0.014, 0.2]} />
              <meshStandardMaterial
                map={pbr.ram.map}
                bumpMap={pbr.ram.bumpMap}
                bumpScale={0.008}
                roughnessMap={pbr.ram.roughnessMap}
                metalnessMap={pbr.ram.metalnessMap}
                roughness={0.68}
                metalness={0.5}
              />
            </mesh>
            {/* Stainless side retention spring clips */}
            {[-0.295, 0.295].map((cx) => (
              <mesh key={cx} position={[cx, 0, -0.01]}>
                <boxGeometry args={[0.018, 0.018, 0.16]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.94} roughness={0.2} />
              </mesh>
            ))}
          </group>
          {/* Model-Specific RAM Shielding Plate (LOQ / Cyborg metal plate, TUF black foil flap) */}
          {ramShieldType !== 'none' && (
            <mesh position={[0, ramPopped ? 0.14 : 0.032, 0]} castShadow>
              <boxGeometry args={[0.64, 0.008, 0.44]} />
              <meshStandardMaterial
                color={ramShieldType === 'metal_plate' ? '#64748B' : '#11141B'}
                metalness={ramShieldType === 'metal_plate' ? 0.88 : 0.12}
                roughness={ramShieldType === 'metal_plate' ? 0.28 : 0.72}
                transparent={ramPopped}
                opacity={ramPopped ? 0.42 : 0.94}
              />
            </mesh>
          )}
        </group>
      )}

      {/* 7. Realistic M.2 NVMe SSD + Removable Thermal Shield + Phillips Screw */}
      {showPart('ssd') && (
        <group
          ref={ssdRef}
          position={[0.54, 0.09, 0.14]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('ssd');
          }}
        >
          <group ref={ssdStickRef} position={[0, 0.008, 0]}>
            <mesh castShadow>
              <boxGeometry args={[ssdLength, 0.014, 0.2]} />
              <meshStandardMaterial
                map={pbr.ssd.map}
                bumpMap={pbr.ssd.bumpMap}
                bumpScale={0.008}
                roughnessMap={pbr.ssd.roughnessMap}
                metalnessMap={pbr.ssd.metalnessMap}
                roughness={0.65}
                metalness={0.48}
              />
            </mesh>
            {/* Silver mounting screw */}
            <mesh position={[ssdLength / 2 - 0.01, 0.014, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.014, 14]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.95} roughness={0.18} />
            </mesh>
          </group>
          {/* Removable Metallic Thermal Shield Plate */}
          <group ref={ssdShieldRef} position={[0, 0.028, 0]}>
            <mesh castShadow>
              <boxGeometry args={[ssdLength + 0.04, 0.01, 0.22]} />
              <meshStandardMaterial color="#3B4252" metalness={0.86} roughness={0.28} />
            </mesh>
          </group>
        </group>
      )}

      {/* 8. Realistic M.2 2230 Wi-Fi 6E Card + Dual Coaxial Antenna Leads */}
      {showPart('wifi') && (
        <group
          ref={wifiRef}
          position={[0.78, 0.09, -0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('wifi');
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.014, 0.22]} />
            <meshStandardMaterial
              map={pbr.wifi.map}
              bumpMap={pbr.wifi.bumpMap}
              bumpScale={0.008}
              roughnessMap={pbr.wifi.roughnessMap}
              metalnessMap={pbr.wifi.metalnessMap}
              roughness={0.62}
              metalness={0.6}
            />
          </mesh>
          <mesh position={[0, 0.014, -0.09]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 12]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.95} roughness={0.18} />
          </mesh>
          {/* Black (MAIN) & White (AUX) coax antenna leads */}
          <group position={[-0.78, -0.02, 0.22]}>
            <mesh geometry={geos.antBlackGeo}>
              <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.1} />
            </mesh>
            <mesh geometry={geos.antWhiteGeo}>
              <meshStandardMaterial color="#E2E8F0" roughness={0.5} metalness={0.1} />
            </mesh>
          </group>
        </group>
      )}

      {/* 9. Contoured Dual Stereo Acoustic Speaker Modules */}
      {showPart('speakers') && (
        <group
          ref={speakersRef}
          position={[0, 0.07, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('speakers');
          }}
        >
          {[-0.96, 0.96].map((sx, idx) => (
            <group key={idx} position={[sx, 0.016, 0.56]}>
              <mesh castShadow>
                <boxGeometry args={[0.19, 0.052, 0.36]} />
                <meshStandardMaterial color="#1F2530" roughness={0.56} metalness={0.34} />
              </mesh>
              <mesh position={[0, 0.028, -0.07]}>
                <cylinderGeometry args={[0.06, 0.06, 0.008, 22]} />
                <meshStandardMaterial color="#9A6B4A" metalness={0.78} roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.028, 0.09]}>
                <cylinderGeometry args={[0.052, 0.052, 0.008, 22]} />
                <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.38} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* 10. Multi-Cell Li-Polymer Battery Pack + Disconnectable JST Harness */}
      {showPart('battery') && (
        <group
          ref={batteryRef}
          position={[0, 0.085, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('battery');
          }}
        >
          <mesh position={[0, 0.018, 0.56]} castShadow receiveShadow>
            <boxGeometry args={[(internalLayout?.batteryWh ?? 54) >= 80 ? 1.88 : 1.66, 0.068, (internalLayout?.batteryWh ?? 54) >= 80 ? 0.39 : 0.34]} />
            <meshStandardMaterial
              map={pbr.battery.map}
              bumpMap={pbr.battery.bumpMap}
              bumpScale={0.014}
              roughnessMap={pbr.battery.roughnessMap}
              metalnessMap={pbr.battery.metalnessMap}
              roughness={0.72}
              metalness={0.22}
            />
          </mesh>
          {/* 4 Battery mounting screw tabs */}
          {[[-0.84, 0.44], [0.84, 0.44], [-0.84, 0.68], [0.84, 0.68]].map(([bx, bz], i) => (
            <mesh key={i} position={[bx, -0.006, bz]}>
              <cylinderGeometry args={[0.018, 0.018, 0.016, 12]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.94} roughness={0.2} />
            </mesh>
          ))}
          {/* Wire harness & keyed white JST plug (lifts cleanly on disconnect step!) */}
          <group ref={batteryPlugRef} position={[0, 0.022, 0]}>
            <mesh geometry={geos.batCableGeo}>
              <meshStandardMaterial color="#181C24" roughness={0.6} />
            </mesh>
            <mesh position={[0.02, 0.024, 0.27]}>
              <boxGeometry args={[0.11, 0.022, 0.036]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
            </mesh>
          </group>
        </group>
      )}

      {/* 11. Perforated Removable Bottom D-Cover + 8 Captive Phillips Screws */}
      <group ref={coverRef} position={[0, 0.14, 0]} onClick={(e) => { e.stopPropagation(); onSelectPart?.('cover'); }}>
        <mesh geometry={geos.coverGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={pbr.ventMap}
            metalness={0.56}
            roughness={0.42}
            transparent={explodeDistance > 0.04}
            opacity={explodeDistance > 0.04 ? 0.88 : 1}
          />
        </mesh>
      </group>
      {!isolatedPart && (
        <group ref={screwsRef} position={[0, 0.17, 0]} visible={!coverIsOff || explodeDistance > 0.04 || disassemblyStep === 'cover'}>
          {captiveScrews.map(([sx, sz], i) => (
            <mesh key={i} position={[sx, 0, sz]}>
              <cylinderGeometry args={[0.022, 0.022, 0.018, 12]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function LaptopInner({
  modelVariant = 'gaming',
  chassisDimensions,
  internalLayout,
  thermalMode = false,
  fanCount = 1,
  ssdFormFactor = 'M.2 2230',
  ramSoldered = false,
  batteryLabel = '54Wh 3-CELL · 11.4V',
  selectedPart,
  onSelectPart,
  showHotspots = false,
  openInternals = false,
  disassemblyStep = 'cover',
  bottomCoverRemoved = true,
  lidOpen = true,
  explodeDistance = 0,
  isolatedPart = null,
  lightingPreset = 'studio',
  showAirflow = false,
  portSide = 'right',
  verifiedHotspots,
  zoomCommand,
  hotspotButtonsRef,
  leaderLinesRef,
  anchorDotsRef,
}: LaptopDiagnosticSceneProps) {
  const { camera, size, invalidate } = useThree();
  const footprint = laptopFootprintScale(chassisDimensions);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.pos));
  const goalTarget = useRef(new THREE.Vector3(...LAPTOP_CAMERA_VIEWS.overview.target));
  const transitioning = useRef(true);
  const projVec = useRef(new THREE.Vector3());

  const { theme, reducedMotion, qualityPreset } = useAppStore();
  const lightweight = size.width < 500 || qualityPreset === 'performance';
  const isLight = theme === 'light';

  // Automatic camera framing pulls back smoothly as explodeDistance grows so entire model stays inside viewport
  useEffect(() => {
    let viewKey: keyof typeof LAPTOP_CAMERA_VIEWS;
    if (explodeDistance > 0.25 && !selectedPart) {
      viewKey = 'exploded';
    } else if (selectedPart === 'ports' && !openInternals) {
      viewKey = portSide === 'left' ? 'ports_left' : 'ports_right';
    } else if (selectedPart) {
      viewKey = selectedPart;
    } else {
      viewKey = openInternals ? 'internals' : 'overview';
    }
    const v = LAPTOP_CAMERA_VIEWS[viewKey];
    const frame = laptopCameraFrame(v, size.width, size.height, selectedPart ? 0 : explodeDistance);
    goalPos.current.set(...frame.pos);
    goalTarget.current.set(...frame.target);
    transitioning.current = true;
    invalidate();
  }, [selectedPart, modelVariant, openInternals, portSide, explodeDistance, size.width, size.height, invalidate]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.dir === 'reset') {
      const v = explodeDistance > 0.25
        ? LAPTOP_CAMERA_VIEWS.exploded
        : openInternals
          ? LAPTOP_CAMERA_VIEWS.internals
          : LAPTOP_CAMERA_VIEWS.overview;
      const frame = laptopCameraFrame(v, size.width, size.height, explodeDistance);
      goalPos.current.set(...frame.pos);
      goalTarget.current.set(...frame.target);
      transitioning.current = true;
      invalidate();
      return;
    }
    const target = controlsRef.current?.target ?? goalTarget.current;
    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.dir === 'in' ? 0.78 : 1.28;
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 1.5, 18.0));
    goalPos.current.copy(target).add(offset);
    goalTarget.current.copy(target);
    transitioning.current = true;
    invalidate();
  }, [zoomCommand, camera, openInternals, explodeDistance, size.width, size.height, invalidate]);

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
      } else {
        invalidate();
      }
    }

    const btns = hotspotButtonsRef?.current;
    if (!btns) return;
    const lines = leaderLinesRef?.current;
    const dots = anchorDotsRef?.current;

    const verifiedSet = verifiedHotspots ? new Set<LaptopPartId>(verifiedHotspots) : null;
    const ex = THREE.MathUtils.clamp(explodeDistance, 0, 1);

    const visibleInputs: Array<{
      id: LaptopPartId;
      anchorX: number;
      anchorY: number;
      pillWidth: number;
      pillHeight: number;
      priority: number;
    }> = [];
    const activeIds = new Set<LaptopPartId>();

    for (const h of LAPTOP_HOTSPOTS) {
      const isModeMatch = openInternals
        ? (bottomCoverRemoved || ex > 0.05 || disassemblyStep !== 'assembled')
          ? ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'speakers', 'battery'].includes(h.id) ||
            (h.id === 'cover' && (ex > 0.05 || disassemblyStep === 'cover'))
          : ['display', 'keyboard', 'ports', 'cover'].includes(h.id)
        : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) &&
          (!verifiedSet || verifiedSet.has(h.id));
      const show = showHotspots && isModeMatch && (!isolatedPart || isolatedPart === h.id);
      if (!show) continue;

      const px = h.id === 'ports' ? (portSide === 'left' ? -1.18 : 1.18) : h.pos[0];
      let py = h.pos[1];
      if (openInternals) {
        if (h.id === 'cooling') py += ex * 0.42;
        else if (h.id === 'ram') py += ex * 0.34;
        else if (h.id === 'ssd') py += ex * 0.36;
        else if (h.id === 'wifi') py += ex * 0.3;
        else if (h.id === 'battery') py += ex * 0.24;
        else if (h.id === 'speakers') py += ex * 0.18;
        else if (h.id === 'motherboard') py += ex * 0.12;
        else if (h.id === 'cover') py -= ex * 0.6;
      }

      projVec.current.set(px * footprint[0], py, h.pos[2] * footprint[2]).project(camera);
      if (projVec.current.z > 1 || projVec.current.z < -1) continue;

      const anchorX = (projVec.current.x * 0.5 + 0.5) * size.width;
      const anchorY = (-projVec.current.y * 0.5 + 0.5) * size.height;
      activeIds.add(h.id);
      visibleInputs.push({
        id: h.id,
        anchorX,
        anchorY,
        pillWidth: Math.max(72, h.label.length * 6.8 + 26),
        pillHeight: 24,
        priority: selectedPart === h.id ? 10 : 1,
      });
    }

    const resolved = resolveHotspotScreenPositions(
      visibleInputs,
      size.width,
      size.height,
      selectedPart,
      14,
      8,
    );
    const resolvedMap = new Map(resolved.map((r) => [r.id as LaptopPartId, r]));

    for (const h of LAPTOP_HOTSPOTS) {
      const el = btns[h.id];
      const line = lines?.[h.id];
      const dot = dots?.[h.id];
      const r = resolvedMap.get(h.id);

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
        line.style.opacity = dist > 14 ? '0.65' : '0';
      }
      if (dot) {
        dot.setAttribute('cx', r.anchorX.toFixed(1));
        dot.setAttribute('cy', r.anchorY.toFixed(1));
        dot.style.opacity = dist > 14 ? '0.9' : '0';
      }
    }
  });

  const keyColor =
    lightingPreset === 'warm' ? '#FFF1DC' : lightingPreset === 'technical' ? '#E0F2FE' : '#FFFDF8';
  const rimColor =
    lightingPreset === 'technical' ? '#BAE6FD' : lightingPreset === 'warm' ? '#FDE68A' : '#F8FAFC';

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan
        minDistance={1.5}
        maxDistance={18.0}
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
        <Environment resolution={lightweight ? 64 : 128} frames={1} environmentIntensity={isLight ? 0.68 : 0.72}>
          <Lightformer intensity={2.5} color="#ffffff" position={[0, 4, 3]} scale={[5, 3, 1]} rotation={[Math.PI / 3, 0, 0]} />
          <Lightformer intensity={1.8} color="#dceaff" position={[-4, 2, -2]} scale={[4, 2, 1]} rotation={[0, -Math.PI / 2, 0]} />
          <Lightformer intensity={0.7} color="#f5eee4" position={[4, 1, 1]} scale={[2, 4, 1]} rotation={[0, Math.PI / 2, 0]} />
        </Environment>
      </Suspense>
      <hemisphereLight
        args={[
          isLight ? '#FFFFFF' : '#E5E7EB',
          isLight ? '#C9C8C2' : '#1B202A',
          lightingPreset === 'technical' ? 1.05 : isLight ? 0.85 : 0.68,
        ]}
      />
      <directionalLight
        position={[4.5, 6.8, 4.5]}
        intensity={isLight ? 1.48 : 1.55}
        color={keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-4.5, 3.2, 2.5]} intensity={isLight ? 0.7 : 0.62} color="#EEF3FA" />
      <directionalLight position={[0, 3.5, -4.5]} intensity={isLight ? 0.8 : 0.9} color={rimColor} />

      {!lightweight && <ContactShadows
        position={[0, 0.002, 0]}
        opacity={isLight ? 0.36 : 0.52}
        scale={5.5}
        blur={2.1}
        far={2.4}
        color={isLight ? '#18181B' : '#000000'}
      />}

      <group scale={footprint}>
      {!openInternals ? (
        <Suspense fallback={null}>
          <NormalizedGLBPart
            key={modelVariant}
            url={modelVariant === 'gaming' ? HARDWARE_MODELS.laptopGaming : HARDWARE_MODELS.laptopPro}
            targetMaxSize={2.75}
            alignBottomToZero
            rotation={modelVariant === 'gaming' ? [0, -Math.PI * 0.25, 0] : [0, 0, 0]}
            envIntensity={1.65}
          />
        </Suspense>
      ) : (
        <LaptopInternalLayout
          visible
          internalLayout={internalLayout}
          thermalMode={thermalMode}
          fanCount={fanCount}
          ssdFormFactor={ssdFormFactor}
          ramSoldered={ramSoldered}
          batteryLabel={batteryLabel}
          disassemblyStep={disassemblyStep}
          bottomCoverRemoved={bottomCoverRemoved}
          lidOpen={lidOpen}
          explodeDistance={explodeDistance}
          isolatedPart={isolatedPart}
          showAirflow={showAirflow}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
        />
      )}
      </group>
    </>
  );
}

export function LaptopDiagnosticScene(props: LaptopDiagnosticSceneProps) {
  return <LaptopInner {...props} />;
}

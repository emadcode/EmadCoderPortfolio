import type { LaptopAssetManifestEntry, LaptopInternalLayoutProfile } from '@emadcoder/shared';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { laptopCatalogRenderPath } from '../../lib/laptopCatalogRenders.js';
import { retainLaptopGLB, resolveLaptopModelUrl } from './hardwareLoader.js';
import { createLaptopKeycapGeometry } from './laptopKeycaps.js';
import { createLaptopScreenArt, type LaptopScreenMode } from './laptopScreenArt.js';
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
  { id: 'cooling', label: 'Cooling', labelAr: 'التبريد', pos: [-0.66, 0.35, -0.44] },
  { id: 'motherboard', label: 'System Board', labelAr: 'اللوحة الأم', pos: [0.06, 0.29, -0.18] },
  { id: 'ram', label: 'RAM', labelAr: 'الرام', pos: [-0.36, 0.34, 0.14] },
  { id: 'ssd', label: 'SSD Storage', labelAr: 'التخزين SSD', pos: [0.54, 0.34, 0.14] },
  { id: 'wifi', label: 'Wi-Fi Card', labelAr: 'Wi-Fi', pos: [0.78, 0.33, -0.22] },
  { id: 'speakers', label: 'Speakers', labelAr: 'السماعات', pos: [-0.94, 0.29, 0.56] },
  { id: 'battery', label: 'Battery', labelAr: 'البطارية', pos: [0, 0.31, 0.58] },
];

export interface LaptopDiagnosticSceneProps {
  assetManifest: LaptopAssetManifestEntry;
  internalLayout?: LaptopInternalLayoutProfile;
  thermalMode?: boolean;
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
  screenMode?: LaptopScreenMode;
  showAirflow?: boolean;
  portSide?: 'left' | 'right';
  cameraViewOverride?: 'front' | 'rear' | null;
  verifiedHotspots?: LaptopPartId[];
  zoomCommand?: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
  hotspotButtonsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>;
  leaderLinesRef?: React.MutableRefObject<Partial<Record<LaptopPartId, SVGLineElement | null>>>;
  anchorDotsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, SVGCircleElement | null>>>;
}

const NODE_TO_PART: Record<string, LaptopPartId> = {
  lid_assembly: 'display',
  keyboard_deck: 'keyboard',
  ports_left: 'ports',
  ports_right: 'ports',
  ports_rear: 'ports',
  bottom_cover: 'cover',
  bottom_screws: 'cover',
  cooling_assembly: 'cooling',
  fan_rotor_0: 'cooling',
  fan_rotor_1: 'cooling',
  fan_rotor_2: 'cooling',
  ventilation: 'cooling',
  motherboard: 'motherboard',
  cpu_die: 'motherboard',
  gpu_die: 'motherboard',
  ram_assembly: 'ram',
  ssd_assembly: 'ssd',
  wifi_module: 'wifi',
  speakers: 'speakers',
  battery_pack: 'battery',
};

const PART_EXPLODE_Y: Record<LaptopPartId, number> = {
  display: 0.72,
  keyboard: 0.56,
  ports: 0.0,
  cover: -0.52,
  cooling: 0.36,
  motherboard: 0.08,
  wifi: 0.24,
  speakers: 0.14,
  ssd: 0.28,
  ram: 0.28,
  battery: 0.18,
};

function setSubtreeDim(root: THREE.Object3D | undefined, dimmed: boolean, highlighted: boolean, thermalTint?: THREE.Color | null) {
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
        m.opacity = 0.14;
        m.depthWrite = false;
      } else {
        m.transparent = Boolean(m.userData.__origTransparent);
        m.opacity = typeof m.userData.__origOpacity === 'number' ? m.userData.__origOpacity : 1;
        m.depthWrite = m.userData.__origDepthWrite !== false;
      }
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const sm = m as THREE.MeshStandardMaterial;
        if (m.userData.__origEmissive === undefined) {
          m.userData.__origEmissive = sm.emissive.getHex();
          m.userData.__origEmissiveInt = sm.emissiveIntensity;
        }
        if (thermalTint && !dimmed) {
          sm.emissive.copy(thermalTint);
          sm.emissiveIntensity = 0.42;
        } else if (highlighted && !dimmed && sm.name !== 'display_screen') {
          sm.emissive.set('#377DFF');
          sm.emissiveIntensity = 0.16;
        } else {
          sm.emissive.setHex(m.userData.__origEmissive as number);
          sm.emissiveIntensity = (m.userData.__origEmissiveInt as number) || 0;
        }
      }
    }
  });
}

function ExhaustAirflowParticles({
  vents,
  visible,
  paused,
}: {
  vents: LaptopAssetManifestEntry['exhaustVents'];
  visible: boolean;
  paused: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const perVent = 6;
  const count = Math.max(1, vents.length * perVent);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const phase = useRef(0);

  useEffect(() => {
    if (!meshRef.current) return;
    meshRef.current.count = vents.length * perVent;
  }, [vents.length]);

  useFrame((_, rawDelta) => {
    if (!visible || !meshRef.current || vents.length === 0) return;
    if (!paused) phase.current = (phase.current + Math.min(rawDelta, 0.05) * 1.4) % 1;
    let idx = 0;
    for (const v of vents) {
      const len = Math.hypot(v.dir[0], v.dir[1], v.dir[2]) || 1;
      const dx = v.dir[0] / len;
      const dy = v.dir[1] / len;
      const dz = v.dir[2] / len;
      for (let k = 0; k < perVent; k++) {
        const t = (phase.current + k / perVent) % 1;
        const dist = 0.04 + t * 0.42;
        const spread = ((k % 3) - 1) * 0.045;
        dummy.position.set(
          v.pos[0] + dx * dist + (v.side === 'rear' ? spread : 0),
          v.pos[1] + dy * dist + Math.sin(t * Math.PI) * 0.04,
          v.pos[2] + dz * dist + (v.side !== 'rear' ? spread : 0),
        );
        const s = (1 - t * 0.65) * 0.024;
        dummy.scale.set(s, s, s * 2.2);
        dummy.lookAt(
          dummy.position.x + dx,
          dummy.position.y + dy,
          dummy.position.z + dz,
        );
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!visible || vents.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#FB923C" transparent opacity={0.72} />
    </instancedMesh>
  );
}

function ModelSpecificLaptopGLB({
  assetManifest,
  screenMode = 'wallpaper',
  thermalMode = false,
  selectedPart,
  onSelectPart,
  openInternals = false,
  disassemblyStep = 'cover',
  bottomCoverRemoved = true,
  lidOpen = true,
  explodeDistance = 0,
  isolatedPart = null,
  showAirflow = false,
}: {
  assetManifest: LaptopAssetManifestEntry;
  screenMode?: LaptopScreenMode;
  thermalMode?: boolean;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
  openInternals?: boolean;
  disassemblyStep?: DisassemblyStepId;
  bottomCoverRemoved?: boolean;
  lidOpen?: boolean;
  explodeDistance?: number;
  isolatedPart?: LaptopPartId | null;
  showAirflow?: boolean;
}) {
  const { reducedMotion } = useAppStore();
  const { invalidate } = useThree();
  const modelUrl = resolveLaptopModelUrl(assetManifest.assetPath!) + (assetManifest.assetSha256 ? `?v=${assetManifest.assetSha256.slice(0, 12)}` : '');
  const gltf = useGLTF(modelUrl, false, false);

  // Clone scene + materials so selection/dimming/thermal tints never mutate cached GLTFs
  const { clonedScene, namedNodes, basePositions, fanRotors, ownedMaterials, ownedGeometries, screens } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const nodes: Record<string, THREE.Object3D> = {};
    const bases: Record<string, THREE.Vector3> = {};
    const rotors: THREE.Object3D[] = [];
    const mats: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const keyboards: THREE.Mesh[] = [];
    const screens: { material: THREE.MeshStandardMaterial; originalMap: THREE.Texture | null }[] = [];

    cloned.traverse((obj) => {
      if (obj.name) {
        nodes[obj.name] = obj;
        bases[obj.name] = obj.position.clone();
        if (obj.name.startsWith('fan_rotor_')) {
          rotors.push(obj);
        }
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const cloneOne = (m: THREE.Material) => {
          const nm = m.clone();
          if ((nm as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const sm = nm as THREE.MeshStandardMaterial;
            const isMetal = sm.name === 'hinge_steel' || sm.name === 'copper_pipe' || sm.name === 'gold_fingers' || sm.name === 'screw_steel' || sm.name === 'silicon_die';
            const shell = ['lid_metal','chassis_base','deck_surface','touchpad'].includes(sm.name);
            sm.envMapIntensity = isMetal ? 1.05 : shell ? .83 : .52;
            if (shell) {
              sm.roughness = THREE.MathUtils.clamp(sm.roughness - .13, .3, .76);
              if (sm.metalness > .15) sm.metalness = Math.min(.65, sm.metalness + .13);
            }
            if (sm.name === 'port_recess') { sm.roughness = .55; sm.envMapIntensity = .55; }
            if (sm.name === 'port_accent') { sm.roughness = .32; sm.envMapIntensity = .92; }
            if (sm.name === 'display_screen') screens.push({ material: sm, originalMap: sm.map });
            if (sm.name === 'display_screen') {
              sm.emissiveIntensity = 0.22;
              sm.roughness = 0.55;
            }
          }
          mats.push(nm);
          return nm;
        };
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(cloneOne)
          : cloneOne(mesh.material);
        if (!Array.isArray(mesh.material) && mesh.material.name === 'keyboard_tex') keyboards.push(mesh);
      }
    });

    // A single merged mesh follows the original UV atlas and stays inside its animated deck.
    for (const keyboard of keyboards) {
      keyboard.geometry.computeBoundingBox();
      if (!keyboard.geometry.boundingBox) continue;
      const geometry = createLaptopKeycapGeometry(assetManifest.modelId, keyboard.geometry.boundingBox);
      if (!geometry) continue;
      const caps = new THREE.Mesh(geometry, keyboard.material);
      caps.name = 'keycaps_detail';
      caps.castShadow = true;
      caps.receiveShadow = true;
      keyboard.add(caps);
      geometries.push(geometry);
    }
    return {
      clonedScene: cloned,
      namedNodes: nodes,
      basePositions: bases,
      fanRotors: rotors,
      ownedMaterials: mats, ownedGeometries: geometries, screens,
    };
  }, [gltf.scene, assetManifest.modelId]);
  const screenArt = useMemo(() => createLaptopScreenArt(assetManifest.modelId), [assetManifest.modelId]);
  useEffect(() => () => { screenArt.wallpaper.dispose(); screenArt.test.dispose(); }, [screenArt]);

  // Free owned clones on unmount; retain only a bounded set of original parsed models.
  useEffect(() => {
    const release = retainLaptopGLB(modelUrl, gltf.scene);
    return () => {
      for (const m of ownedMaterials) m.dispose();
      for (const g of ownedGeometries) g.dispose();
      release();
    };
  }, [ownedMaterials, ownedGeometries, modelUrl, gltf.scene]);

  const cpuHeat = useMemo(() => new THREE.Color('#EF4444'), []);
  const gpuHeat = useMemo(() => new THREE.Color('#F97316'), []);
  const pipeHeat = useMemo(() => new THREE.Color('#F59E0B'), []);

  // Apply visibility, dimming, isolation, and thermal tinting reactively
  useEffect(() => {
    const showInteriorView = openInternals || disassemblyStep !== 'assembled' || explodeDistance > 0.04;
    const hideTopShell = openInternals && explodeDistance < 0.05 && !isolatedPart && disassemblyStep !== 'assembled';

    const lid = namedNodes.lid_assembly;
    const deck = namedNodes.keyboard_deck;
    const hinges = namedNodes.hinges;
    const cover = namedNodes.bottom_cover;
    const screws = namedNodes.bottom_screws;

    if (lid) lid.visible = isolatedPart ? isolatedPart === 'display' : !hideTopShell;
    if (deck) deck.visible = isolatedPart ? isolatedPart === 'keyboard' : !hideTopShell;
    if (hinges) hinges.visible = isolatedPart ? false : !hideTopShell;
    if (cover) {
      cover.visible = isolatedPart
        ? isolatedPart === 'cover'
        : !bottomCoverRemoved || explodeDistance > 0.04 || disassemblyStep === 'cover' || !showInteriorView;
    }
    if (screws) {
      screws.visible = isolatedPart
        ? isolatedPart === 'cover'
        : !bottomCoverRemoved || explodeDistance > 0.04 || disassemblyStep === 'cover';
    }

    for (const [nodeName, obj] of Object.entries(namedNodes)) {
      const partId = NODE_TO_PART[nodeName];
      if (!partId || nodeName === 'lid_assembly' || nodeName === 'keyboard_deck' || nodeName === 'bottom_cover' || nodeName === 'bottom_screws') {
        continue;
      }
      if (isolatedPart) {
        obj.visible = partId === isolatedPart;
      } else {
        obj.visible = true;
      }
    }

    for (const [nodeName, obj] of Object.entries(namedNodes)) {
      const partId = NODE_TO_PART[nodeName];
      if (!partId) continue;
      const dimmed = Boolean(isolatedPart ? partId !== isolatedPart : selectedPart && openInternals && partId !== selectedPart);
      const highlighted = Boolean(selectedPart === partId);
      const thermalTint = thermalMode
        ? nodeName === 'cpu_die'
          ? cpuHeat
          : nodeName === 'gpu_die'
            ? gpuHeat
            : nodeName === 'cooling_assembly'
              ? pipeHeat
              : null
        : null;
      setSubtreeDim(obj, dimmed, highlighted, thermalTint);
    }
    invalidate();
  }, [
    namedNodes,
    openInternals,
    disassemblyStep,
    bottomCoverRemoved,
    explodeDistance,
    isolatedPart,
    selectedPart,
    thermalMode,
    cpuHeat,
    gpuHeat,
    pipeHeat,
    invalidate,
  ]);

  useEffect(() => {
    for (const {material,originalMap} of screens) {
      const map = screenMode === 'wallpaper' ? screenArt.wallpaper : screenMode === 'test' ? screenArt.test : screenMode === 'specs' ? originalMap : null;
      material.map = map;
      material.color.set(screenMode === 'off' ? '#07090b' : '#ffffff');
      material.emissiveMap = map;
      material.emissive.set(screenMode === 'off' ? '#000000' : '#ffffff');
      material.emissiveIntensity = screenMode === 'off' ? 0 : .7;
      material.userData.__origEmissive = material.emissive.getHex();
      material.userData.__origEmissiveInt = material.emissiveIntensity;
      material.roughness = .32;
      material.needsUpdate = true;
    }
    invalidate();
  }, [screens, screenMode, screenArt, invalidate]);

  // Smooth lid articulation, disassembly lifts, continuous explode offsets, and exact fan rotation
  const lidCurRot = useRef(-0.26);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const lerp = reducedMotion ? 1 : 1 - Math.exp(-7 * dt);
    let moving = false;
    const towards = (current: number, target: number) => {
      if (Math.abs(current - target) < .001 || reducedMotion) return target;
      moving = true;
      return THREE.MathUtils.lerp(current, target, lerp);
    };
    const ex = THREE.MathUtils.clamp(explodeDistance, 0, 1);

    // Lid hinge articulation around real pivot
    const lid = namedNodes.lid_assembly;
    if (lid) {
      const targetRot = lidOpen ? -0.26 : 1.56;
      lidCurRot.current = towards(lidCurRot.current, targetRot);
      lid.rotation.x = lidCurRot.current;
      const base = basePositions.lid_assembly;
      if (base) {
        lid.position.y = towards(lid.position.y, base.y + ex * PART_EXPLODE_Y.display);
      }
    }

    // Disassembly step target lifts (respect soldered parts — highlight in place!)
    const stepLift: Partial<Record<string, number>> = {};
    if (openInternals) {
      if (disassemblyStep === 'cover') stepLift.bottom_cover = -0.35;
      if (disassemblyStep === 'battery') stepLift.battery_pack = 0.22;
      if (disassemblyStep === 'ram' && !assetManifest.ramSoldered) stepLift.ram_assembly = 0.24;
      if (disassemblyStep === 'ssd' && assetManifest.ssdSlots > 0) stepLift.ssd_assembly = 0.24;
      if (disassemblyStep === 'wifi') stepLift.wifi_module = 0.22;
      if (disassemblyStep === 'cooling') stepLift.cooling_assembly = 0.28;
      if (disassemblyStep === 'motherboard') stepLift.motherboard = 0.14;
    }

    const animateNodeY = (nodeName: string, partId: LaptopPartId) => {
      const obj = namedNodes[nodeName];
      const base = basePositions[nodeName];
      if (!obj || !base) return;
      const targetY = base.y + ex * PART_EXPLODE_Y[partId] + (stepLift[nodeName] ?? 0);
      obj.position.y = towards(obj.position.y, targetY);
    };

    animateNodeY('keyboard_deck', 'keyboard');
    animateNodeY('bottom_cover', 'cover');
    animateNodeY('bottom_screws', 'cover');
    animateNodeY('cooling_assembly', 'cooling');
    animateNodeY('motherboard', 'motherboard');
    animateNodeY('cpu_die', 'motherboard');
    animateNodeY('gpu_die', 'motherboard');
    animateNodeY('ram_assembly', 'ram');
    animateNodeY('ssd_assembly', 'ssd');
    animateNodeY('wifi_module', 'wifi');
    animateNodeY('battery_pack', 'battery');
    animateNodeY('speakers', 'speakers');

    // Exact fan rotor rotation (0 fans on MacBook Air M3, 1 on Latitude/Cyborg, 2 dual, 3 on ROG Strix G16/ProArt P16!)
    if (!reducedMotion && fanRotors.length > 0 && (openInternals || showAirflow || thermalMode)) {
      const speed = thermalMode || showAirflow ? 14 : 4.5;
      for (let i = 0; i < fanRotors.length; i++) {
        fanRotors[i].rotation.y += dt * speed * (i === 1 ? -1 : 1);
      }
    }
    if (moving) invalidate();
  });

  const handleClick = (e: { stopPropagation: () => void; object: THREE.Object3D }) => {
    e.stopPropagation();
    let cur: THREE.Object3D | null = e.object;
    while (cur) {
      const mapped = NODE_TO_PART[cur.name];
      if (mapped) {
        onSelectPart?.(mapped);
        return;
      }
      cur = cur.parent;
    }
  };

  return (
    <group>
      <primitive object={clonedScene} onClick={handleClick} />
      <ExhaustAirflowParticles
        vents={assetManifest.exhaustVents}
        visible={showAirflow || thermalMode}
        paused={reducedMotion}
      />
    </group>
  );
}

function LaptopInner({
  assetManifest,
  thermalMode = false,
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
  screenMode = 'wallpaper',
  showAirflow = false,
  portSide = 'right',
  cameraViewOverride = null,
  verifiedHotspots,
  zoomCommand,
  hotspotButtonsRef,
  leaderLinesRef,
  anchorDotsRef,
}: LaptopDiagnosticSceneProps) {
  const { camera, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const goalPos = useRef(new THREE.Vector3(3.35, 2.2, 4.15));
  const goalTarget = useRef(new THREE.Vector3(0, 0.58, 0));
  const transitioning = useRef(true);
  const projVec = useRef(new THREE.Vector3());
  const tmpCurDir = useRef(new THREE.Vector3());
  const tmpGoalDir = useRef(new THREE.Vector3());
  const tmpQuat = useRef(new THREE.Quaternion());
  const tmpTarget = useRef(new THREE.Vector3());

  const { theme, reducedMotion, language } = useAppStore();
  const isLight = theme === 'light';

  // Scale camera distance dynamically from real physical dimensions so 13.4" XPS 13 and 16.1" OMEN 16 fit cleanly!
  const fitFactor = useMemo(() => {
    const maxMm = Math.max(assetManifest.dimensionsMm.width, assetManifest.dimensionsMm.depth);
    const aspect = size.width / Math.max(1, size.height);
    return THREE.MathUtils.clamp(maxMm / 335, 0.85, 1.18) * THREE.MathUtils.clamp(1.24 / Math.max(.75, aspect), 1.08, 1.55);
  }, [assetManifest.dimensionsMm.width, assetManifest.dimensionsMm.depth, size.width, size.height]);

  const getCameraGoal = (part: LaptopPartId | null, internals: boolean, ex: number, pSide: 'left' | 'right') => {
    const a = assetManifest.partAnchors;
    if (cameraViewOverride === 'rear' && !part && !internals) {
      return {
        pos: new THREE.Vector3(-3.05 * fitFactor, 2.05 * fitFactor, -4.35 * fitFactor),
        target: new THREE.Vector3(0, 0.56 * fitFactor, -0.08),
      };
    }
    if (ex > 0.25 && !part) {
      return {
        pos: new THREE.Vector3(4.35 * fitFactor, 3.05 * fitFactor, 4.95 * fitFactor),
        target: new THREE.Vector3(0, 0.35 + ex * 0.2, 0),
      };
    }
    if (part === 'ports' && !internals) {
      const sign = pSide === 'left' ? -1 : 1;
      const hw = (assetManifest.dimensionsMm.width / 120) * 0.5;
      return {
        pos: new THREE.Vector3(sign * (hw + 2.0), 0.55, 0.35),
        target: new THREE.Vector3(sign * hw * 0.75, 0.14, -0.05),
      };
    }
    if (part && a[part]) {
      const [ax, ay, az] = a[part];
      const offsetY = ex * PART_EXPLODE_Y[part];
      if (part === 'display') {
        return {
          pos: new THREE.Vector3(0, ay + 0.05, az + 3.05 * fitFactor),
          target: new THREE.Vector3(0, ay * 0.72 + offsetY * 0.5, az),
        };
      }
      if (part === 'keyboard') {
        return {
          pos: new THREE.Vector3(0.25, 2.35 * fitFactor, 1.85 * fitFactor),
          target: new THREE.Vector3(ax, ay + offsetY, az - 0.55),
        };
      }
      return {
        pos: new THREE.Vector3(ax + (ax >= 0 ? 0.95 : -0.95), 1.8 * fitFactor, az + 1.45),
        target: new THREE.Vector3(ax, ay + offsetY, az),
      };
    }
    if (internals) {
      return {
        pos: new THREE.Vector3(0, 4.05 * fitFactor, 3.15 * fitFactor),
        target: new THREE.Vector3(0, 0.08, -0.05),
      };
    }
    return {
      pos: new THREE.Vector3(3.15 * fitFactor, 2.05 * fitFactor, 4.05 * fitFactor),
      target: new THREE.Vector3(0, 0.66, -0.08),
    };
  };

  useEffect(() => {
    const g = getCameraGoal(selectedPart, openInternals, explodeDistance, portSide);
    goalPos.current.copy(g.pos);
    goalTarget.current.copy(g.target);
    transitioning.current = true;
    invalidate();
  }, [assetManifest.modelId, selectedPart, openInternals, portSide, explodeDistance, fitFactor, cameraViewOverride, lidOpen, disassemblyStep, lightingPreset, invalidate]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.dir === 'reset') {
      const g = getCameraGoal(null, openInternals, explodeDistance, portSide);
      goalPos.current.copy(g.pos);
      goalTarget.current.copy(g.target);
      transitioning.current = true;
      return;
    }
    const target = controlsRef.current?.target ?? goalTarget.current;
    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.dir === 'in' ? 0.78 : 1.28;
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 1.35, 9.5));
    goalPos.current.copy(target).add(offset);
    goalTarget.current.copy(target);
    transitioning.current = true;
    invalidate();
  }, [zoomCommand, camera, openInternals, explodeDistance, portSide, invalidate]);

  // Project geometry-driven hotspot pills from manifestEntry.partAnchors
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (transitioning.current && !userDragging.current && controlsRef.current) {
      const alpha = reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta);
      if (reducedMotion) {
        camera.position.copy(goalPos.current);
        controlsRef.current.target.copy(goalTarget.current);
        controlsRef.current.update();
        transitioning.current = false;
      } else {
        tmpTarget.current.copy(controlsRef.current.target).lerp(goalTarget.current, alpha);
        const curOff = tmpCurDir.current.copy(camera.position).sub(controlsRef.current.target);
        const goalOff = tmpGoalDir.current.copy(goalPos.current).sub(goalTarget.current);
        const curLen = curOff.length();
        const goalLen = goalOff.length();
        if (curLen > 0.05 && goalLen > 0.05) {
          curOff.divideScalar(curLen);
          goalOff.divideScalar(goalLen);
          if (curOff.dot(goalOff) < 0.25) {
            const newLen = THREE.MathUtils.lerp(curLen, goalLen, alpha);
            tmpQuat.current.setFromUnitVectors(curOff, goalOff);
            const stepQuat = new THREE.Quaternion().slerp(tmpQuat.current, alpha);
            curOff.applyQuaternion(stepQuat).normalize().multiplyScalar(newLen);
            camera.position.copy(tmpTarget.current).add(curOff);
          } else {
            camera.position.lerp(goalPos.current, alpha);
          }
        } else {
          camera.position.lerp(goalPos.current, alpha);
        }
        controlsRef.current.target.copy(tmpTarget.current);
        controlsRef.current.update();
        if (
          camera.position.distanceTo(goalPos.current) < 0.03 &&
          controlsRef.current.target.distanceTo(goalTarget.current) < 0.03
        ) {
          transitioning.current = false;
        }
      }
    }

    if (transitioning.current && !userDragging.current) invalidate();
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
      // The display and keyboard anchors describe an open lid; do not float them in empty space.
      if (!lidOpen && (h.id === 'display' || h.id === 'keyboard' || (!openInternals && h.id === 'cooling'))) continue;
      const isModeMatch = openInternals
        ? (bottomCoverRemoved || ex > 0.05 || disassemblyStep !== 'assembled')
          ? ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'speakers', 'battery'].includes(h.id) ||
            (h.id === 'cover' && (ex > 0.05 || disassemblyStep === 'cover'))
          : ['display', 'keyboard', 'ports', 'cover'].includes(h.id)
        : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) &&
          (!verifiedSet || verifiedSet.has(h.id));
      const show = showHotspots && isModeMatch && (!isolatedPart || isolatedPart === h.id);
      if (!show) continue;

      const anchor = assetManifest.partAnchors[h.id] ?? h.pos;
      const px = h.id === 'ports' ? (portSide === 'left' ? -Math.abs(anchor[0]) : Math.abs(anchor[0])) : anchor[0];
      const py = anchor[1] + ex * PART_EXPLODE_Y[h.id];
      const pz = anchor[2];

      projVec.current.set(px, py, pz).project(camera);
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

    const resolved = resolveHotspotScreenPositions(visibleInputs, size.width, size.height, selectedPart, 14, 8);
    const resolvedMap = new Map(resolved.map((r) => [r.id as LaptopPartId, r]));

    for (const h of LAPTOP_HOTSPOTS) {
      const el = btns[h.id];
      const line = lines?.[h.id];
      const dot = dots?.[h.id];
      const r = resolvedMap.get(h.id);
      if (!activeIds.has(h.id) || !r) {
        if (el) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; el.tabIndex = -1; el.setAttribute('aria-hidden','true'); }
        if (line) line.style.opacity = '0';
        if (dot) dot.style.opacity = '0';
        continue;
      }
      if (el) {
        el.style.transform = `translate3d(${r.labelX.toFixed(1)}px, ${r.labelY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.tabIndex = 0;
        el.removeAttribute('aria-hidden');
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
        minDistance={1.35}
        maxDistance={9.5}
        maxPolarAngle={Math.PI * 0.495}
        onStart={() => {
          userDragging.current = true;
          transitioning.current = false;
        }}
        onEnd={() => {
          userDragging.current = false;
        }}
      />

      <Environment resolution={128} frames={1} environmentIntensity={isLight ? 0.72 : 0.84}>
        <Lightformer form="rect" intensity={1.8} position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 10, 1]} color={keyColor} />
        <Lightformer form="rect" intensity={0.9} position={[-6, 3, 2]} rotation={[0, Math.PI / 2, 0]} scale={[10, 5, 1]} color="#DBEAFE" />
        <Lightformer form="rect" intensity={0.85} position={[6, 2.5, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 5, 1]} color={rimColor} />
        <Lightformer form="rect" intensity={1.35} position={[0, 3.6, -6.2]} rotation={[0, 0, 0]} scale={[12, 6, 1]} color={rimColor} />
      </Environment>
      <hemisphereLight
        args={[
          isLight ? '#FFFFFF' : '#E2E8F0',
          isLight ? '#C9C8C2' : '#1E2430',
          lightingPreset === 'technical' ? 0.92 : isLight ? 0.72 : 0.80,
        ]}
      />
      <directionalLight
        position={[3.2, 4.8, 5.2]}
        intensity={isLight ? 1.25 : 1.48}
        color={keyColor}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-4.5, 3.0, 2.2]} intensity={isLight ? 0.64 : 0.72} color="#DDE7F4" />
      <directionalLight position={[0, 3.2, -4.8]} intensity={isLight ? 0.95 : 1.05} color={rimColor} />

      <ContactShadows
        resolution={128}
        position={[0, 0.002, 0]}
        opacity={isLight ? 0.36 : 0.5}
        scale={6.0}
        blur={2.1}
        far={2.6}
        color={isLight ? '#18181B' : '#000000'}
      />

      <Suspense fallback={
        <Html fullscreen style={{ pointerEvents: 'none' }}>
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--studio-bg)]">
            {laptopCatalogRenderPath(assetManifest.modelId) && (
              <img src={import.meta.env.BASE_URL + laptopCatalogRenderPath(assetManifest.modelId)} alt={assetManifest.modelName} className="max-h-[85%] w-full object-contain" />
            )}
            <span role="status" className="text-xs text-[var(--text-secondary)]">{language === 'ar' ? 'جاري تحميل المجسم…' : 'Loading 3D model…'}</span>
          </div>
        </Html>
      }>
        <ModelSpecificLaptopGLB
          key={assetManifest.assetPath}
          assetManifest={assetManifest}
          screenMode={screenMode}
          thermalMode={thermalMode}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
          openInternals={openInternals}
          disassemblyStep={disassemblyStep}
          bottomCoverRemoved={bottomCoverRemoved}
          lidOpen={lidOpen}
          explodeDistance={explodeDistance}
          isolatedPart={isolatedPart}
          showAirflow={showAirflow}
        />
      </Suspense>
    </>
  );
}

export function LaptopDiagnosticScene(props: LaptopDiagnosticSceneProps) {
  return <LaptopInner {...props} />;
}


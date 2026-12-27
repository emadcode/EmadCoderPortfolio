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
  | 'speakers'
  | 'ssd'
  | 'ram'
  | 'battery';

export type LaptopLightingPreset = 'studio' | 'warm' | 'technical';

export interface LaptopHotspotMeta {
  id: LaptopPartId;
  label: string;
  labelAr: string;
  pos: [number, number, number];
}

export const LAPTOP_HOTSPOTS: LaptopHotspotMeta[] = [
  { id: 'display', label: 'Display', labelAr: 'الشاشة', pos: [0, 1.42, -0.58] },
  { id: 'keyboard', label: 'Keyboard', labelAr: 'الكيبورد', pos: [0.05, 0.34, 0.25] },
  { id: 'ports', label: 'I/O Ports', labelAr: 'المنافذ', pos: [1.18, 0.22, 0.05] },
  { id: 'cooling', label: 'Thermals', labelAr: 'التبريد', pos: [-0.62, 0.36, -0.36] },
  { id: 'motherboard', label: 'Motherboard', labelAr: 'اللوحة الأم', pos: [0, 0.32, -0.05] },
  { id: 'ram', label: 'RAM Slots', labelAr: 'الرام', pos: [-0.42, 0.35, 0.14] },
  { id: 'ssd', label: 'M.2 SSD', labelAr: 'التخزين SSD', pos: [0.5, 0.35, 0.14] },
  { id: 'wifi', label: 'Wi-Fi Card', labelAr: 'Wi-Fi', pos: [0.78, 0.35, -0.18] },
  { id: 'speakers', label: 'Speakers', labelAr: 'السماعات', pos: [-0.88, 0.3, 0.62] },
  { id: 'battery', label: 'Battery', labelAr: 'البطارية', pos: [0, 0.3, 0.6] },
];

interface LaptopDiagnosticSceneProps {
  modelVariant?: 'gaming' | 'pro';
  fanCount?: 0 | 1 | 2;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
  showHotspots?: boolean;
  openInternals?: boolean;
  bottomCoverRemoved?: boolean;
  lidOpen?: boolean;
  exploded?: boolean;
  isolatedPart?: LaptopPartId | null;
  lightingPreset?: LaptopLightingPreset;
  portSide?: 'left' | 'right';
  verifiedHotspots?: LaptopPartId[];
  zoomCommand?: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
  hotspotButtonsRef?: React.MutableRefObject<Partial<Record<LaptopPartId, HTMLButtonElement | null>>>;
}

const LAPTOP_CAMERA_VIEWS: Record<
  LaptopPartId | 'overview' | 'internals' | 'exploded' | 'ports_left' | 'ports_right',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [3.1, 1.95, 3.9], target: [0, 0.62, 0] },
  display: { pos: [0.0, 1.4, 3.1], target: [0, 0.96, -0.35] },
  keyboard: { pos: [0.35, 2.35, 1.95], target: [0, 0.25, 0.2] },
  ports: { pos: [3.1, 0.6, 0.35], target: [0.75, 0.16, 0] },
  ports_right: { pos: [3.1, 0.6, 0.35], target: [0.75, 0.16, 0] },
  ports_left: { pos: [-3.1, 0.6, 0.35], target: [-0.75, 0.16, 0] },
  cooling: { pos: [-1.85, 1.85, -1.75], target: [-0.18, 0.26, -0.32] },
  motherboard: { pos: [0.25, 2.6, 1.65], target: [0, 0.22, -0.08] },
  ssd: { pos: [1.55, 1.85, 1.4], target: [0.46, 0.24, 0.14] },
  wifi: { pos: [1.7, 1.7, -0.75], target: [0.74, 0.24, -0.18] },
  ram: { pos: [-1.5, 1.85, 1.4], target: [-0.38, 0.24, 0.14] },
  speakers: { pos: [-1.6, 1.55, 1.85], target: [-0.55, 0.22, 0.56] },
  battery: { pos: [0.2, 1.75, 2.25], target: [0, 0.22, 0.56] },
  internals: { pos: [0.0, 3.1, 1.95], target: [0, 0.22, 0.08] },
  exploded: { pos: [3.15, 2.35, 3.25], target: [0, 0.52, 0.02] },
};

function SoftLaptopFloorShadow({ isLight }: { isLight: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
      grad.addColorStop(0, isLight ? 'rgba(18,22,30,0.34)' : 'rgba(0,0,0,0.62)');
      grad.addColorStop(0.58, isLight ? 'rgba(18,22,30,0.14)' : 'rgba(0,0,0,0.25)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [isLight]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
      <planeGeometry args={[4.4, 4.4]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function SpinningBlowerFan({
  position,
  highlighted,
  paused,
}: {
  position: [number, number, number];
  highlighted: boolean;
  paused: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!paused && rotorRef.current) {
      rotorRef.current.rotation.y += Math.min(delta, 0.05) * 4.5;
    }
  });
  const blades = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <group position={position}>
      {/* Fan housing */}
      <mesh>
        <cylinderGeometry args={[0.25, 0.25, 0.068, 32]} />
        <meshStandardMaterial
          color={highlighted ? '#475569' : '#252C38'}
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[0, 0.036, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.01, 28]} />
        <meshStandardMaterial color="#0F141C" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Spinning impeller blades */}
      <group ref={rotorRef} position={[0, 0.044, 0]}>
        <mesh>
          <cylinderGeometry args={[0.058, 0.058, 0.02, 20]} />
          <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.22} />
        </mesh>
        {blades.map((b) => {
          const angle = (b / blades.length) * Math.PI * 2;
          return (
            <mesh
              key={b}
              position={[Math.cos(angle) * 0.115, 0, Math.sin(angle) * 0.115]}
              rotation={[0.35, -angle, 0]}
            >
              <boxGeometry args={[0.11, 0.008, 0.03]} />
              <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function LaptopInternalLayout({
  visible,
  fanCount = 1,
  bottomCoverRemoved = true,
  lidOpen = true,
  exploded = false,
  isolatedPart = null,
  selectedPart,
  onSelectPart,
}: {
  visible: boolean;
  fanCount?: 0 | 1 | 2;
  bottomCoverRemoved?: boolean;
  lidOpen?: boolean;
  exploded?: boolean;
  isolatedPart?: LaptopPartId | null;
  selectedPart: LaptopPartId | null;
  onSelectPart?: (id: LaptopPartId) => void;
}) {
  const coverRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const boardRef = useRef<THREE.Group>(null);
  const coolingRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const ssdRef = useRef<THREE.Group>(null);
  const wifiRef = useRef<THREE.Group>(null);
  const batteryRef = useRef<THREE.Group>(null);
  const speakersRef = useRef<THREE.Group>(null);
  const { reducedMotion } = useAppStore();

  useFrame((_, rawDelta) => {
    const k = reducedMotion ? 1 : 1 - Math.exp(-7 * Math.min(rawDelta, 0.05));
    const ex = exploded ? 1 : 0;

    if (coverRef.current) {
      const targetY = bottomCoverRemoved ? -0.35 - ex * 0.35 : 0.14;
      const targetZ = bottomCoverRemoved ? -1.05 : 0;
      coverRef.current.position.y = THREE.MathUtils.lerp(coverRef.current.position.y, targetY, k);
      coverRef.current.position.z = THREE.MathUtils.lerp(coverRef.current.position.z, targetZ, k);
      coverRef.current.scale.setScalar(
        THREE.MathUtils.lerp(coverRef.current.scale.x, bottomCoverRemoved && !exploded ? 0.001 : 1, k),
      );
    }
    if (lidRef.current) {
      // Hinge opens smoothly up to 108° or shuts flush to 0°
      const targetRot = lidOpen ? -Math.PI * 0.59 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(lidRef.current.rotation.x, targetRot, k);
      lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, 0.1 + ex * 0.85, k);
    }
    if (boardRef.current) {
      boardRef.current.position.y = THREE.MathUtils.lerp(boardRef.current.position.y, 0.04 + ex * 0.16, k);
    }
    if (coolingRef.current) {
      coolingRef.current.position.y = THREE.MathUtils.lerp(coolingRef.current.position.y, 0.08 + ex * 0.44, k);
    }
    if (ramRef.current) {
      ramRef.current.position.y = THREE.MathUtils.lerp(ramRef.current.position.y, 0.08 + ex * 0.34, k);
    }
    if (ssdRef.current) {
      ssdRef.current.position.y = THREE.MathUtils.lerp(ssdRef.current.position.y, 0.08 + ex * 0.38, k);
    }
    if (wifiRef.current) {
      wifiRef.current.position.y = THREE.MathUtils.lerp(wifiRef.current.position.y, 0.08 + ex * 0.32, k);
    }
    if (batteryRef.current) {
      batteryRef.current.position.y = THREE.MathUtils.lerp(batteryRef.current.position.y, 0.08 + ex * 0.24, k);
    }
    if (speakersRef.current) {
      speakersRef.current.position.y = THREE.MathUtils.lerp(speakersRef.current.position.y, 0.06 + ex * 0.2, k);
    }
  });

  if (!visible) return null;

  const showPart = (id: LaptopPartId) => !isolatedPart || isolatedPart === id;

  return (
    <group position={[0, 0.2, 0]}>
      {/* Lower Aluminum/Composite Chassis Frame + Side I/O Port Blocks + Corner Screws */}
      {!isolatedPart && (
        <group>
          <mesh position={[0, 0, 0]} receiveShadow castShadow>
            <boxGeometry args={[2.32, 0.06, 1.58]} />
            <meshStandardMaterial color="#1E2532" roughness={0.56} metalness={0.52} />
          </mesh>
          {/* Left & Right Side I/O Port Cutouts */}
          <mesh
            position={[-1.165, 0.012, -0.18]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart?.('ports');
            }}
          >
            <boxGeometry args={[0.025, 0.032, 0.42]} />
            <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh
            position={[1.165, 0.012, -0.05]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart?.('ports');
            }}
          >
            <boxGeometry args={[0.025, 0.032, 0.56]} />
            <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Mounting Screws */}
          {[
            [-1.08, 0.032, -0.7],
            [1.08, 0.032, -0.7],
            [-1.08, 0.032, 0.7],
            [1.08, 0.032, 0.7],
            [0, 0.032, -0.7],
            [0, 0.032, 0.7],
          ].map(([sx, sy, sz], i) => (
            <mesh key={i} position={[sx, sy, sz]}>
              <cylinderGeometry args={[0.018, 0.018, 0.01, 12]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.92} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}

      {/* Hinged Display Lid (only shown when exploded or inspecting display/closed lid) */}
      {(exploded || !lidOpen || selectedPart === 'display') && !isolatedPart && (
        <group ref={lidRef} position={[0, 0.1, -0.78]}>
          {/* Hinge cylinder */}
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 1.56, 20]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.28} />
          </mesh>
          {/* Lid shell extending forward in closed state, rotating up on hinge when open */}
          <mesh position={[0, 0.024, 0.78]} castShadow>
            <boxGeometry args={[2.3, 0.032, 1.56]} />
            <meshStandardMaterial color="#2C3545" metalness={0.62} roughness={0.34} />
          </mesh>
          {/* Inner Display Panel */}
          <mesh position={[0, 0.006, 0.78]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.08, 1.32]} />
            <meshStandardMaterial
              color="#0B1120"
              emissive="#1E3A8A"
              emissiveIntensity={lidOpen ? 0.35 : 0}
              roughness={0.18}
              metalness={0.15}
            />
          </mesh>
        </group>
      )}

      {/* Motherboard PCB */}
      {showPart('motherboard') && (
        <group
          ref={boardRef}
          position={[0, 0.04, -0.14]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('motherboard');
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.02, 0.026, 0.98]} />
            <meshStandardMaterial
              color={selectedPart === 'motherboard' ? '#1D4ED8' : '#0F1A2E'}
              roughness={0.48}
              metalness={0.35}
            />
          </mesh>
          {/* CPU/SoC Package */}
          <mesh position={[-0.14, 0.024, -0.12]}>
            <boxGeometry args={[0.26, 0.022, 0.24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.92} roughness={0.18} />
          </mesh>
          {/* VRM Inductors */}
          {[-0.4, -0.32, -0.24].map((vx) => (
            <mesh key={vx} position={[vx, 0.022, -0.28]}>
              <boxGeometry args={[0.055, 0.022, 0.055]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}

      {/* Model-Matched Cooling Assembly (0 fanless / 1 single-fan / 2 dual-fan) */}
      {showPart('cooling') && (
        <group
          ref={coolingRef}
          position={[0, 0.08, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('cooling');
          }}
        >
          {fanCount === 1 && (
            <>
              <SpinningBlowerFan
                position={[-0.64, 0.01, -0.36]}
                highlighted={selectedPart === 'cooling'}
                paused={reducedMotion}
              />
              <mesh position={[-0.22, 0.012, -0.28]}>
                <boxGeometry args={[0.72, 0.028, 0.068]} />
                <meshStandardMaterial color="#C26D3A" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[-0.26, 0.012, -0.19]}>
                <boxGeometry args={[0.58, 0.024, 0.048]} />
                <meshStandardMaterial color="#B45A28" metalness={0.9} roughness={0.26} />
              </mesh>
            </>
          )}
          {fanCount === 2 && (
            <>
              <SpinningBlowerFan
                position={[-0.64, 0.01, -0.36]}
                highlighted={selectedPart === 'cooling'}
                paused={reducedMotion}
              />
              <SpinningBlowerFan
                position={[0.64, 0.01, -0.36]}
                highlighted={selectedPart === 'cooling'}
                paused={reducedMotion}
              />
              <mesh position={[0, 0.012, -0.32]}>
                <boxGeometry args={[1.18, 0.03, 0.072]} />
                <meshStandardMaterial color="#C26D3A" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.012, -0.21]}>
                <boxGeometry args={[0.92, 0.026, 0.056]} />
                <meshStandardMaterial color="#B45A28" metalness={0.9} roughness={0.24} />
              </mesh>
            </>
          )}
          {fanCount === 0 && (
            <mesh position={[0, 0.008, -0.22]}>
              <boxGeometry args={[1.28, 0.014, 0.56]} />
              <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.28} />
            </mesh>
          )}
        </group>
      )}

      {/* Dual SO-DIMM RAM Modules */}
      {showPart('ram') && (
        <group
          ref={ramRef}
          position={[0, 0.08, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('ram');
          }}
        >
          <mesh position={[-0.38, 0, 0.06]}>
            <boxGeometry args={[0.56, 0.032, 0.14]} />
            <meshStandardMaterial
              color={selectedPart === 'ram' ? '#34D399' : '#059669'}
              metalness={0.38}
              roughness={0.36}
            />
          </mesh>
          <mesh position={[-0.38, 0, 0.24]}>
            <boxGeometry args={[0.56, 0.032, 0.14]} />
            <meshStandardMaterial
              color={selectedPart === 'ram' ? '#34D399' : '#059669'}
              metalness={0.38}
              roughness={0.36}
            />
          </mesh>
        </group>
      )}

      {/* M.2 NVMe SSD Bay */}
      {showPart('ssd') && (
        <group
          ref={ssdRef}
          position={[0, 0.08, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('ssd');
          }}
        >
          <mesh position={[0.48, 0, 0.14]}>
            <boxGeometry args={[0.62, 0.032, 0.18]} />
            <meshStandardMaterial
              color={selectedPart === 'ssd' ? '#60A5FA' : '#2563EB'}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
        </group>
      )}

      {/* M.2 2230 Wi-Fi Card + Antenna Lead Detail */}
      {showPart('wifi') && (
        <group
          ref={wifiRef}
          position={[0, 0.08, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('wifi');
          }}
        >
          <mesh position={[0.78, 0, -0.18]}>
            <boxGeometry args={[0.24, 0.028, 0.22]} />
            <meshStandardMaterial
              color={selectedPart === 'wifi' ? '#FBBF24' : '#94A3B8'}
              metalness={0.68}
              roughness={0.28}
            />
          </mesh>
        </group>
      )}

      {/* Left & Right Stereo Acoustic Speaker Modules */}
      {showPart('speakers') && (
        <group
          ref={speakersRef}
          position={[0, 0.06, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('speakers');
          }}
        >
          <mesh position={[-0.96, 0, 0.56]}>
            <boxGeometry args={[0.18, 0.048, 0.34]} />
            <meshStandardMaterial
              color={selectedPart === 'speakers' ? '#38BDF8' : '#334155'}
              metalness={0.42}
              roughness={0.52}
            />
          </mesh>
          <mesh position={[0.96, 0, 0.56]}>
            <boxGeometry args={[0.18, 0.048, 0.34]} />
            <meshStandardMaterial
              color={selectedPart === 'speakers' ? '#38BDF8' : '#334155'}
              metalness={0.42}
              roughness={0.52}
            />
          </mesh>
        </group>
      )}

      {/* Multi-Cell Lithium-Polymer Battery Pack */}
      {showPart('battery') && (
        <group
          ref={batteryRef}
          position={[0, 0.08, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart?.('battery');
          }}
        >
          <mesh position={[0, 0.01, 0.56]} castShadow>
            <boxGeometry args={[1.64, 0.072, 0.34]} />
            <meshStandardMaterial
              color={selectedPart === 'battery' ? '#F59E0B' : '#92400E'}
              metalness={0.24}
              roughness={0.48}
            />
          </mesh>
        </group>
      )}

      {/* Removable Bottom Chassis Cover */}
      <group
        ref={coverRef}
        position={[0, 0.14, 0]}
        visible={(!bottomCoverRemoved || exploded) && !isolatedPart}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.32, 0.036, 1.58]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.48}
            roughness={0.52}
            transparent={exploded}
            opacity={exploded ? 0.85 : 1}
          />
        </mesh>
      </group>
    </group>
  );
}

function LaptopInner({
  modelVariant = 'gaming',
  fanCount = 1,
  selectedPart,
  onSelectPart,
  showHotspots = false,
  openInternals = false,
  bottomCoverRemoved = true,
  lidOpen = true,
  exploded = false,
  isolatedPart = null,
  lightingPreset = 'studio',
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
    if (exploded && !selectedPart) {
      viewKey = 'exploded';
    } else if (selectedPart === 'ports' && !openInternals) {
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
  }, [selectedPart, modelVariant, openInternals, portSide, exploded]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.dir === 'reset') {
      const v = exploded
        ? LAPTOP_CAMERA_VIEWS.exploded
        : openInternals
          ? LAPTOP_CAMERA_VIEWS.internals
          : LAPTOP_CAMERA_VIEWS.overview;
      goalPos.current.set(...v.pos);
      goalTarget.current.set(...v.target);
      transitioning.current = true;
      return;
    }
    const target = controlsRef.current?.target ?? goalTarget.current;
    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.dir === 'in' ? 0.78 : 1.28;
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 1.6, 8.0);
    offset.setLength(nextLen);
    goalPos.current.copy(target).add(offset);
    goalTarget.current.copy(target);
    transitioning.current = true;
  }, [zoomCommand, camera, openInternals, exploded]);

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
          ? (bottomCoverRemoved || exploded) &&
            ['motherboard', 'cooling', 'ram', 'ssd', 'wifi', 'speakers', 'battery'].includes(h.id)
          : ['display', 'keyboard', 'ports', 'cooling'].includes(h.id) &&
            (!verifiedSet || verifiedSet.has(h.id));
        const visible = showHotspots && isModeMatch && (!isolatedPart || isolatedPart === h.id);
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
        minDistance={1.6}
        maxDistance={8.0}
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
        <Environment preset="studio" environmentIntensity={isLight ? 0.92 : 0.96} />
      </Suspense>
      <hemisphereLight
        args={[
          isLight ? '#FFFFFF' : '#E5E7EB',
          isLight ? '#C9C8C2' : '#1B202A',
          lightingPreset === 'technical' ? 1.2 : isLight ? 1.05 : 0.85,
        ]}
      />
      <directionalLight
        position={[4.5, 6.5, 4.5]}
        intensity={isLight ? 1.85 : 2.1}
        color={keyColor}
        castShadow
      />
      <directionalLight position={[-4.5, 3.2, 2.5]} intensity={isLight ? 0.9 : 0.78} color="#EEF3FA" />
      <directionalLight position={[0, 3.5, -4.5]} intensity={isLight ? 0.95 : 1.08} color={rimColor} />

      <SoftLaptopFloorShadow isLight={isLight} />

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
          fanCount={fanCount}
          bottomCoverRemoved={bottomCoverRemoved}
          lidOpen={lidOpen}
          exploded={exploded}
          isolatedPart={isolatedPart}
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

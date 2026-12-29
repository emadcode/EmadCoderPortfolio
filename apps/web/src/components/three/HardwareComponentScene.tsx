import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';
import { HARDWARE_MODELS, NormalizedGLBPart } from './hardwareLoader.js';
import { resolveHotspotScreenPositions } from './hotspotLayout.js';
import type { LaptopLightingPreset } from './LaptopDiagnosticScene.js';

export type InspectableCategory =
  | 'gpu'
  | 'motherboard'
  | 'cpu'
  | 'ram'
  | 'storage'
  | 'hdd'
  | 'psu'
  | 'cooling'
  | 'case';

export interface ComponentHotspotDef {
  id: string;
  label: string;
  labelAr: string;
  pos: [number, number, number];
}

export function getCategoryHotspots(category: InspectableCategory): ComponentHotspotDef[] {
  switch (category) {
    case 'gpu':
      return [
        { id: 'shroud', label: 'Shroud & Fans', labelAr: 'المراوح والغلاف', pos: [0.25, 0.08, 0.44] },
        { id: 'io', label: 'Display Outputs', labelAr: 'مخارج العرض', pos: [-1.05, 0.04, 0.0] },
        { id: 'power', label: 'Power Header', labelAr: 'منفذ الطاقة', pos: [0.35, 0.34, 0.08] },
        { id: 'pcie', label: 'PCIe Edge Pins', labelAr: 'منفذ PCIe', pos: [-0.25, -0.34, 0.0] },
      ];
    case 'motherboard':
      return [
        { id: 'socket', label: 'CPU Socket', labelAr: 'مقبس المعالج', pos: [-0.1, 0.34, 0.08] },
        { id: 'dimm', label: 'DIMM Slots', labelAr: 'منافذ الرام', pos: [0.34, 0.28, 0.08] },
        { id: 'pcie', label: 'PCIe ×16', labelAr: 'منفذ كرت الشاشة', pos: [-0.1, -0.22, 0.1] },
        { id: 'vrm', label: 'VRM Heatsink', labelAr: 'مشتت الطاقة', pos: [-0.52, 0.42, 0.14] },
      ];
    case 'ram':
      return [
        { id: 'heatsink', label: 'Heatspreader', labelAr: 'المشتت الحراري', pos: [0, 0.16, 0.14] },
        { id: 'pins', label: 'Gold Contacts', labelAr: 'الأطراف الذهبية', pos: [0, -0.32, 0.0] },
      ];
    case 'storage':
      return [
        { id: 'ctrl', label: 'Controller & NAND', labelAr: 'المتحكم والذاكرة', pos: [0.0, 0.08, 0.1] },
        { id: 'mkey', label: 'M.2 M-Key', labelAr: 'منفذ M.2', pos: [-0.88, 0.04, 0.0] },
      ];
    case 'psu':
      return [
        { id: 'fan', label: 'Intake Fan', labelAr: 'مروحة التبريد', pos: [0.0, 0.48, 0.0] },
        { id: 'modular', label: 'Modular Bays', labelAr: 'منافذ الكابلات', pos: [0.85, 0.0, 0.0] },
      ];
    case 'cooling':
      return [
        { id: 'block', label: 'Coldplate / Tower', labelAr: 'كتلة التبريد', pos: [0.0, -0.08, 0.1] },
        { id: 'fans', label: 'Cooling Fan(s)', labelAr: 'المراوح', pos: [0.22, 0.28, 0.22] },
      ];
    case 'case':
      return [
        { id: 'front', label: 'Airflow Front', labelAr: 'واجهة الهواء', pos: [0.0, 0.08, -0.92] },
        { id: 'interior', label: 'ATX Chamber', labelAr: 'المقصورة الداخلية', pos: [0.46, 0.06, 0.0] },
      ];
    case 'cpu':
      return [
        { id: 'ihs', label: 'Heat Spreader (IHS)', labelAr: 'السطح المعدني', pos: [0, 0.12, 0.0] },
        { id: 'pads', label: 'Substrate', labelAr: 'القاعدة', pos: [0.46, -0.06, 0.34] },
      ];
    case 'hdd':
      return [
        { id: 'body', label: 'Aluminum Enclosure', labelAr: 'الهيكل الألمنيوم', pos: [0, 0.22, 0] },
        { id: 'sata', label: 'SATA Data / Power', labelAr: 'منافذ SATA', pos: [0, -0.1, 0.72] },
      ];
  }
}

function ProceduralSataHdd() {
  const { labelTex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('3.5" SATA III HDD', 44, 118);
    ctx.font = '20px monospace';
    ctx.fillStyle = '#374151';
    ctx.fillText('7200 RPM · APPROXIMATE 3D', 44, 162);
    ctx.fillText('NOT EXACT OEM CAD MODEL', 44, 198);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 472, 472);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return { labelTex: tex };
  }, []);

  useEffect(() => () => labelTex.dispose(), [labelTex]);

  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.02, 0.26, 1.47]} />
        <meshStandardMaterial color="#1F242D" metalness={0.78} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.135, 0]} castShadow>
        <boxGeometry args={[0.92, 0.02, 1.36]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.148, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.74, 0.88]} />
        <meshStandardMaterial map={labelTex} roughness={0.65} metalness={0.05} />
      </mesh>
      {/* SATA gold connector pins */}
      <mesh position={[-0.14, -0.06, 0.74]}>
        <boxGeometry args={[0.42, 0.036, 0.05]} />
        <meshStandardMaterial color="#D9A84E" metalness={0.92} roughness={0.2} />
      </mesh>
    </group>
  );
}

interface HardwareComponentSceneProps {
  category: InspectableCategory;
  modelUrl?: string;
  showHotspots: boolean;
  selectedHotspot: string | null;
  lightingPreset: LaptopLightingPreset;
  zoomCommand: { dir: 'in' | 'out' | 'reset'; ts: number } | null;
  hotspotButtonsRef: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  leaderLinesRef: React.MutableRefObject<Record<string, SVGLineElement | null>>;
  anchorDotsRef: React.MutableRefObject<Record<string, SVGCircleElement | null>>;
}

function resolveModelUrl(category: InspectableCategory, override?: string): string | null {
  if (override) {
    const clean = override.replace(/^\/+/, '');
    return `${import.meta.env.BASE_URL}${clean}`;
  }
  switch (category) {
    case 'gpu':
      return HARDWARE_MODELS.gpuFe;
    case 'motherboard':
      return HARDWARE_MODELS.motherboardStrix;
    case 'cpu':
      return HARDWARE_MODELS.cpuProcessor;
    case 'ram':
      return HARDWARE_MODELS.ramVengeance;
    case 'storage':
      return HARDWARE_MODELS.ssd990Pro;
    case 'psu':
      return HARDWARE_MODELS.psuAtx;
    case 'cooling':
      return HARDWARE_MODELS.coolerAir;
    case 'case':
      return HARDWARE_MODELS.caseMeshify;
    case 'hdd':
      return null;
  }
}

export function HardwareComponentScene({
  category,
  modelUrl,
  showHotspots,
  selectedHotspot,
  lightingPreset,
  zoomCommand,
  hotspotButtonsRef,
  leaderLinesRef,
  anchorDotsRef,
}: HardwareComponentSceneProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const goalPos = useRef(new THREE.Vector3(2.4, 1.35, 2.7));
  const goalTarget = useRef(new THREE.Vector3(0, 0, 0));
  const transitioning = useRef(false);
  const projVec = useRef(new THREE.Vector3());
  const { theme, reducedMotion } = useAppStore();
  const isLight = theme === 'light';

  const resolvedUrl = resolveModelUrl(category, modelUrl);
  const hotspots = useMemo(() => getCategoryHotspots(category), [category]);

  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.dir === 'reset') {
      goalPos.current.set(2.4, 1.35, 2.7);
      goalTarget.current.set(0, 0, 0);
      transitioning.current = true;
      return;
    }
    const target = controlsRef.current?.target ?? goalTarget.current;
    const offset = camera.position.clone().sub(target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * (zoomCommand.dir === 'in' ? 0.78 : 1.28), 1.4, 7.5));
    goalPos.current.copy(target).add(offset);
    goalTarget.current.copy(target);
    transitioning.current = true;
  }, [zoomCommand, camera]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (transitioning.current && controlsRef.current) {
      camera.position.lerp(goalPos.current, reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta));
      controlsRef.current.target.lerp(goalTarget.current, reducedMotion ? 1 : 1 - Math.exp(-6 * delta));
      controlsRef.current.update();
      if (camera.position.distanceTo(goalPos.current) < 0.03) transitioning.current = false;
    }

    const inputs = hotspots
      .filter(() => showHotspots)
      .map((h) => {
        projVec.current.set(h.pos[0], h.pos[1], h.pos[2]).project(camera);
        return {
          h,
          visible: projVec.current.z >= -1 && projVec.current.z <= 1,
          ax: (projVec.current.x * 0.5 + 0.5) * size.width,
          ay: (-projVec.current.y * 0.5 + 0.5) * size.height,
        };
      })
      .filter((x) => x.visible);

    const resolved = resolveHotspotScreenPositions(
      inputs.map((x) => ({
        id: x.h.id,
        anchorX: x.ax,
        anchorY: x.ay,
        pillWidth: Math.max(78, x.h.label.length * 6.8 + 26),
        pillHeight: 24,
        priority: selectedHotspot === x.h.id ? 10 : 1,
      })),
      size.width,
      size.height,
      selectedHotspot,
      14,
      8,
    );
    const map = new Map(resolved.map((r) => [r.id, r]));

    for (const h of hotspots) {
      const btn = hotspotButtonsRef.current[h.id];
      const line = leaderLinesRef.current[h.id];
      const dot = anchorDotsRef.current[h.id];
      const r = map.get(h.id);
      if (!showHotspots || !r) {
        if (btn) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
        }
        if (line) line.style.opacity = '0';
        if (dot) dot.style.opacity = '0';
        continue;
      }
      if (btn) {
        btn.style.transform = `translate3d(${r.labelX.toFixed(1)}px, ${r.labelY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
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

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        enablePan
        minDistance={1.4}
        maxDistance={7.5}
        onStart={() => {
          transitioning.current = false;
        }}
      />
      <Environment resolution={256} frames={1} environmentIntensity={isLight ? 0.42 : 0.36}>
        <Lightformer form="rect" intensity={2.0} position={[0, 6, 3]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 8, 1]} color={keyColor} />
        <Lightformer form="rect" intensity={1.0} position={[-6, 2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 4, 1]} color="#DBEAFE" />
        <Lightformer form="rect" intensity={0.95} position={[5, 2, -4]} rotation={[0, -Math.PI * 0.75, 0]} scale={[8, 4, 1]} color="#F8FAFC" />
      </Environment>
      <hemisphereLight args={['#FFFFFF', isLight ? '#C9C8C2' : '#1B202A', lightingPreset === 'technical' ? 0.85 : 0.68]} />
      <directionalLight position={[3.8, 5.2, 4.4]} intensity={category === 'gpu' ? 2.3 : isLight ? 1.25 : 1.32} color={keyColor} castShadow />
      <directionalLight position={[-4.0, 2.5, -3.5]} intensity={0.62} color="#E2E8F0" />

      <ContactShadows position={[0, -0.78, 0]} opacity={isLight ? 0.34 : 0.5} scale={4.6} blur={2.2} far={2.4} />

      {resolvedUrl ? (
        <Suspense fallback={null}>
          <NormalizedGLBPart
            url={resolvedUrl}
            targetMaxSize={2.05}
            envIntensity={1.65}
            rotation={category === 'gpu' && modelUrl?.includes('/gpus/') ? [0.56, 0.25, 0] : category === 'motherboard' ? [0, 0, 0] : [0, 0.25, 0]}
          />
        </Suspense>
      ) : (
        <ProceduralSataHdd />
      )}
    </>
  );
}

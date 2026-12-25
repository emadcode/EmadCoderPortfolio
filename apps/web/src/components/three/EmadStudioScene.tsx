import { ContactShadows, Float, OrbitControls, RoundedBox, Sparkles } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

export type StudioZone = 'overview' | 'hardware' | 'code' | 'gaming';

interface EmadStudioSceneProps {
  scrollProgress: number; // 0..1
  exploded: boolean;
  activeZone: StudioZone;
  onSelectZone: (zone: StudioZone) => void;
}

function createMonitorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#09111F';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle grid
  ctx.strokeStyle = 'rgba(55, 125, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#377DFF';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('EMAD CODER // SYSTEM ONLINE', 24, 42);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '14px monospace';
  ctx.fillText('> hw.experience = "10 years"', 24, 82);
  ctx.fillStyle = '#10B981';
  ctx.fillText('> sw.experience = "3 years"', 24, 108);
  ctx.fillStyle = '#C8CDD4';
  ctx.fillText('> stack = [Three.js, React, Python, Workers]', 24, 134);
  ctx.fillText('> projects = [SmartServicesBot, LaRose.js]', 24, 160);
  ctx.fillStyle = '#38BDF8';
  ctx.fillText('> status: READY_FOR_INTERACTION _', 24, 200);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function EmadStudioScene({
  scrollProgress,
  exploded,
  activeZone,
  onSelectZone,
}: EmadStudioSceneProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const fan1Ref = useRef<THREE.Mesh>(null);
  const fan2Ref = useRef<THREE.Mesh>(null);
  const cpuRef = useRef<THREE.Group>(null);
  const gpuRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  const screenTex = useMemo(() => createMonitorTexture(), []);
  const shouldExplode = exploded || (scrollProgress > 0.18 && scrollProgress < 0.45);

  useFrame((state, delta) => {
    if (!reducedMotion) {
      if (fan1Ref.current) fan1Ref.current.rotation.z += delta * 7;
      if (fan2Ref.current) fan2Ref.current.rotation.z += delta * 7;
    }

    // Smooth scroll-driven camera choreography
    const targetCam = new THREE.Vector3(3.8, 2.35, 5.2);
    if (scrollProgress < 0.2) {
      targetCam.set(3.8 + state.pointer.x * 0.45, 2.35 + state.pointer.y * 0.25, 5.2);
    } else if (scrollProgress < 0.48) {
      // Glide toward PC Hardware Rig
      targetCam.set(-1.35 + state.pointer.x * 0.3, 1.35, 3.35);
    } else if (scrollProgress < 0.75) {
      // Pan to Monitor & Code Workstation
      targetCam.set(0.35 + state.pointer.x * 0.3, 1.45, 3.4);
    } else {
      // Glide toward Gaming Console & Controller
      targetCam.set(2.35 + state.pointer.x * 0.3, 1.25, 3.4);
    }

    camera.position.lerp(targetCam, 0.045);

    const t = shouldExplode ? 1 : 0;
    if (cpuRef.current) cpuRef.current.position.x = THREE.MathUtils.lerp(cpuRef.current.position.x, -0.15 + t * 0.75, 0.08);
    if (gpuRef.current) gpuRef.current.position.x = THREE.MathUtils.lerp(gpuRef.current.position.x, -0.02 + t * 1.1, 0.08);
    if (ramRef.current) ramRef.current.position.x = THREE.MathUtils.lerp(ramRef.current.position.x, -0.12 + t * 0.9, 0.08);
  });

  return (
    <>
      <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.05} />
      {/* Rich multi-point studio lighting so dark hardware pops */}
      <hemisphereLight args={['#93C5FD', '#1E293B', 0.85]} />
      <directionalLight position={[5, 8, 6]} intensity={1.9} color="#FFF7ED" castShadow />
      <pointLight position={[-3.5, 2.5, 2.5]} intensity={2.2} color="#377DFF" />
      <pointLight position={[3.2, 1.8, 2.2]} intensity={1.5} color="#F59E0B" />
      <spotLight position={[0, 6, -2]} intensity={1.8} angle={0.6} penumbra={0.8} color="#E0F2FE" />

      {!reducedMotion && <Sparkles count={36} scale={[7, 3.5, 4]} size={1.4} speed={0.25} color="#60A5FA" />}

      <group ref={rootRef} position={[0, -0.55, 0]}>
        {/* Studio Desk Surface */}
        <RoundedBox args={[6.4, 0.14, 2.6]} radius={0.04} position={[0, -0.07, 0]} receiveShadow>
          <meshStandardMaterial color="#1B212E" metalness={0.35} roughness={0.5} />
        </RoundedBox>
        {/* Desk Copper Trim Strip */}
        <mesh position={[0, -0.07, 1.305]}>
          <boxGeometry args={[6.2, 0.025, 0.01]} />
          <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.6} />
        </mesh>

        {/* === ZONE 1: CUSTOM PC RIG (Left) === */}
        <group
          position={[-1.95, 1.05, -0.1]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone('hardware');
          }}
        >
          {/* Brushed Titanium Frame */}
          <RoundedBox args={[1.15, 2.0, 1.65]} radius={0.05}>
            <meshStandardMaterial
              color={activeZone === 'hardware' ? '#25324B' : '#1E2533'}
              metalness={0.75}
              roughness={0.28}
            />
          </RoundedBox>
          {/* Glass Panel */}
          <mesh position={[0.59, 0, 0]} visible={!shouldExplode}>
            <boxGeometry args={[0.02, 1.85, 1.5]} />
            <meshPhysicalMaterial color="#38BDF8" transparent opacity={0.18} roughness={0.08} metalness={0.15} />
          </mesh>
          {/* Motherboard */}
          <mesh position={[-0.28, 0.1, -0.08]}>
            <boxGeometry args={[0.07, 1.25, 1.05]} />
            <meshStandardMaterial color="#273244" metalness={0.5} roughness={0.4} />
          </mesh>
          {/* CPU */}
          <group ref={cpuRef} position={[-0.15, 0.35, -0.1]}>
            <mesh>
              <boxGeometry args={[0.08, 0.25, 0.25]} />
              <meshStandardMaterial color="#E5E7EB" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
          {/* RAM */}
          <group ref={ramRef} position={[-0.12, 0.35, 0.2]}>
            <mesh>
              <boxGeometry args={[0.14, 0.32, 0.12]} />
              <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={0.85} />
            </mesh>
          </group>
          {/* GPU */}
          <group ref={gpuRef} position={[-0.02, -0.12, 0.04]}>
            <RoundedBox args={[0.38, 0.15, 0.9]} radius={0.02}>
              <meshStandardMaterial color="#333C4D" metalness={0.8} roughness={0.2} />
            </RoundedBox>
            <mesh position={[0.2, 0, 0]}>
              <boxGeometry args={[0.015, 0.04, 0.7]} />
              <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={1.2} />
            </mesh>
          </group>
          {/* Cooling Fans */}
          <mesh ref={fan1Ref} position={[0, 0.85, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 18]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.8} wireframe />
          </mesh>
          <mesh ref={fan2Ref} position={[0, 0.85, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 18]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.8} wireframe />
          </mesh>
        </group>

        {/* === ZONE 2: ULTRAWIDE CODE MONITOR + LAPTOP + KEYBOARD (Center) === */}
        <group
          position={[0.15, 0, -0.1]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone('code');
          }}
        >
          {/* Monitor */}
          <RoundedBox args={[2.15, 1.12, 0.07]} radius={0.03} position={[0, 0.86, -0.35]}>
            <meshStandardMaterial color="#18202E" metalness={0.65} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, 0.86, -0.31]}>
            <planeGeometry args={[2.0, 0.98]} />
            <meshStandardMaterial map={screenTex} emissive="#ffffff" emissiveMap={screenTex} emissiveIntensity={0.65} />
          </mesh>
          {/* Stand */}
          <mesh position={[0, 0.25, -0.4]}>
            <boxGeometry args={[0.16, 0.45, 0.08]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.02, -0.35]}>
            <boxGeometry args={[0.75, 0.04, 0.4]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.25} />
          </mesh>

          {/* Mechanical Keyboard */}
          <RoundedBox args={[1.05, 0.055, 0.36]} radius={0.015} position={[-0.1, 0.03, 0.35]}>
            <meshStandardMaterial color="#273040" metalness={0.5} roughness={0.35} />
          </RoundedBox>
          <mesh position={[-0.1, 0.06, 0.35]}>
            <boxGeometry args={[0.96, 0.01, 0.28]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={0.45} />
          </mesh>

          {/* Mouse */}
          <RoundedBox args={[0.16, 0.055, 0.26]} radius={0.025} position={[0.62, 0.03, 0.35]}>
            <meshStandardMaterial color="#E5E7EB" metalness={0.3} roughness={0.35} />
          </RoundedBox>

          {/* Diagnostic Laptop */}
          <group position={[-0.95, 0.02, 0.35]} rotation={[0, 0.42, 0]}>
            <RoundedBox args={[0.75, 0.035, 0.5]} radius={0.01}>
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
            </RoundedBox>
            <RoundedBox args={[0.75, 0.48, 0.025]} radius={0.01} position={[0, 0.24, -0.24]} rotation={[-0.2, 0, 0]}>
              <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
            </RoundedBox>
            <mesh position={[0, 0.24, -0.225]} rotation={[-0.2, 0, 0]}>
              <planeGeometry args={[0.68, 0.42]} />
              <meshStandardMaterial color="#0F172A" emissive="#38BDF8" emissiveIntensity={0.55} />
            </mesh>
          </group>
        </group>

        {/* === ZONE 3: GAMING MONOLITH & CONTROLLER (Right) === */}
        <group
          position={[2.15, 0, 0.1]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectZone('gaming');
          }}
        >
          {/* Console Monolith */}
          <RoundedBox args={[0.26, 1.05, 0.65]} radius={0.04} position={[0.15, 0.52, -0.2]}>
            <meshStandardMaterial color="#F5F7FA" roughness={0.3} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0.15, 0.52, -0.2]}>
            <boxGeometry args={[0.16, 0.98, 0.58]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          <mesh position={[0.23, 0.65, 0.11]}>
            <boxGeometry args={[0.02, 0.55, 0.02]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.5} />
          </mesh>

          {/* Floating Controller */}
          <Float speed={reducedMotion ? 0 : 2} rotationIntensity={0.2} floatIntensity={0.25}>
            <group position={[-0.28, 0.18, 0.45]} rotation={[0.2, -0.35, 0]}>
              <RoundedBox args={[0.52, 0.12, 0.34]} radius={0.05}>
                <meshStandardMaterial color="#F1F5F9" roughness={0.28} metalness={0.2} />
              </RoundedBox>
              <mesh position={[0, 0.065, 0]}>
                <boxGeometry args={[0.18, 0.02, 0.11]} />
                <meshStandardMaterial color="#0F172A" emissive="#377DFF" emissiveIntensity={0.9} />
              </mesh>
            </group>
          </Float>
        </group>

        <ContactShadows position={[0, -0.01, 0]} opacity={0.5} scale={10} blur={2.2} far={3} />
      </group>
    </>
  );
}

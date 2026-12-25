import { OrbitControls, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

export type RigComponentId = 'cpu' | 'gpu' | 'motherboard' | 'ram' | 'ssd' | 'cooling' | 'psu';

interface HeroRigSceneProps {
  exploded: boolean;
  selectedPart: RigComponentId | null;
  onSelectPart: (part: RigComponentId) => void;
}

export function HeroRigScene({ exploded, selectedPart, onSelectPart }: HeroRigSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const fan1Ref = useRef<THREE.Mesh>(null);
  const fan2Ref = useRef<THREE.Mesh>(null);
  const cpuRef = useRef<THREE.Group>(null);
  const gpuRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const ssdRef = useRef<THREE.Group>(null);
  const coolRef = useRef<THREE.Group>(null);
  const psuRef = useRef<THREE.Group>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useFrame((state, delta) => {
    if (!reducedMotion) {
      if (fan1Ref.current) fan1Ref.current.rotation.z += delta * 6;
      if (fan2Ref.current) fan2Ref.current.rotation.z += delta * 6;
      if (rootRef.current) {
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          state.pointer.x * 0.18 - 0.35,
          0.05,
        );
      }
    }

    const t = exploded ? 1 : 0;
    if (cpuRef.current) cpuRef.current.position.x = THREE.MathUtils.lerp(cpuRef.current.position.x, t * 0.9, 0.08);
    if (gpuRef.current) gpuRef.current.position.x = THREE.MathUtils.lerp(gpuRef.current.position.x, t * 1.4, 0.08);
    if (ramRef.current) ramRef.current.position.x = THREE.MathUtils.lerp(ramRef.current.position.x, t * 1.1, 0.08);
    if (ssdRef.current) ssdRef.current.position.z = THREE.MathUtils.lerp(ssdRef.current.position.z, 0.25 + t * 0.8, 0.08);
    if (coolRef.current) coolRef.current.position.y = THREE.MathUtils.lerp(coolRef.current.position.y, 0.85 + t * 0.65, 0.08);
    if (psuRef.current) psuRef.current.position.y = THREE.MathUtils.lerp(psuRef.current.position.y, -0.82 - t * 0.5, 0.08);
  });

  const highlight = (id: RigComponentId, base: string) =>
    selectedPart === id ? '#377DFF' : base;

  return (
    <>
      <OrbitControls enablePan={false} minDistance={3.2} maxDistance={8} />
      <group ref={rootRef} position={[0, -0.1, 0]}>
        {/* Chassis Frame */}
        <RoundedBox args={[1.35, 2.2, 1.9]} radius={0.05} position={[-0.2, 0, 0]}>
          <meshStandardMaterial color="#161920" metalness={0.7} roughness={0.35} />
        </RoundedBox>
        {/* Tempered Glass Side Panel */}
        <mesh position={[0.48, 0, 0]} visible={!exploded}>
          <boxGeometry args={[0.03, 2.05, 1.75]} />
          <meshPhysicalMaterial color="#1b2638" transparent opacity={0.28} roughness={0.1} metalness={0.2} />
        </mesh>

        {/* Motherboard */}
        <group
          position={[-0.35, 0.15, -0.1]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('motherboard');
          }}
        >
          <mesh>
            <boxGeometry args={[0.08, 1.35, 1.15]} />
            <meshStandardMaterial color={highlight('motherboard', '#202632')} metalness={0.4} roughness={0.5} />
          </mesh>
        </group>

        {/* CPU */}
        <group
          ref={cpuRef}
          position={[-0.26, 0.42, -0.12]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('cpu');
          }}
        >
          <mesh>
            <boxGeometry args={[0.08, 0.28, 0.28]} />
            <meshStandardMaterial color={highlight('cpu', '#C8CDD4')} metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* RAM Sticks */}
        <group
          ref={ramRef}
          position={[-0.24, 0.42, 0.22]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('ram');
          }}
        >
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[0.14, 0.36, 0.03]} />
            <meshStandardMaterial color={highlight('ram', '#2B3342')} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.14, 0.36, 0.03]} />
            <meshStandardMaterial color={highlight('ram', '#2B3342')} metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0.075, 0, 0]}>
            <boxGeometry args={[0.015, 0.34, 0.14]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={0.9} />
          </mesh>
        </group>

        {/* GPU */}
        <group
          ref={gpuRef}
          position={[-0.1, -0.1, 0.02]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('gpu');
          }}
        >
          <RoundedBox args={[0.42, 0.16, 0.95]} radius={0.02}>
            <meshStandardMaterial color={highlight('gpu', '#272D38')} metalness={0.75} roughness={0.28} />
          </RoundedBox>
          <mesh position={[0.215, 0, 0]}>
            <boxGeometry args={[0.01, 0.04, 0.7]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.1} />
          </mesh>
        </group>

        {/* NVMe SSD */}
        <group
          ref={ssdRef}
          position={[-0.28, -0.35, 0.25]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('ssd');
          }}
        >
          <mesh>
            <boxGeometry args={[0.05, 0.1, 0.36]} />
            <meshStandardMaterial color={highlight('ssd', '#1E3A5F')} metalness={0.5} roughness={0.4} />
          </mesh>
        </group>

        {/* Top Cooling Fans */}
        <group
          ref={coolRef}
          position={[-0.15, 0.85, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('cooling');
          }}
        >
          <mesh>
            <boxGeometry args={[0.55, 0.12, 1.1]} />
            <meshStandardMaterial color={highlight('cooling', '#1E232B')} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh ref={fan1Ref} position={[0, -0.07, -0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={0.4} wireframe />
          </mesh>
          <mesh ref={fan2Ref} position={[0, -0.07, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={0.4} wireframe />
          </mesh>
        </group>

        {/* PSU */}
        <group
          ref={psuRef}
          position={[-0.2, -0.82, -0.35]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('psu');
          }}
        >
          <RoundedBox args={[0.85, 0.42, 0.85]} radius={0.02}>
            <meshStandardMaterial color={highlight('psu', '#181B22')} metalness={0.65} roughness={0.4} />
          </RoundedBox>
        </group>

        {/* Companion Monitor & Keyboard */}
        <group position={[1.35, -0.15, -0.3]} rotation={[0, -0.28, 0]}>
          <RoundedBox args={[1.55, 0.92, 0.06]} radius={0.02} position={[0, 0.45, 0]}>
            <meshStandardMaterial color="#151820" metalness={0.6} roughness={0.35} />
          </RoundedBox>
          <mesh position={[0, 0.45, 0.035]}>
            <planeGeometry args={[1.42, 0.8]} />
            <meshStandardMaterial color="#0D192B" emissive="#1E40AF" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, -0.15, -0.05]}>
            <boxGeometry args={[0.14, 0.45, 0.08]} />
            <meshStandardMaterial color="#23262D" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.38, 0]}>
            <boxGeometry args={[0.65, 0.04, 0.35]} />
            <meshStandardMaterial color="#23262D" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Mechanical Keyboard */}
          <RoundedBox args={[0.95, 0.05, 0.34]} radius={0.01} position={[-0.1, -0.38, 0.52]}>
            <meshStandardMaterial color="#1F242D" metalness={0.5} roughness={0.4} />
          </RoundedBox>
          {/* Mouse */}
          <RoundedBox args={[0.16, 0.05, 0.24]} radius={0.02} position={[0.55, -0.38, 0.52]}>
            <meshStandardMaterial color="#23262D" metalness={0.5} roughness={0.35} />
          </RoundedBox>
        </group>

        {/* Desk Floor */}
        <mesh position={[0.4, -1.15, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial color="#0B0D12" roughness={0.85} metalness={0.1} />
        </mesh>
      </group>
    </>
  );
}

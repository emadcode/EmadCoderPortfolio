import { OrbitControls, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

interface AvatarPlaceholderSceneProps {
  pose: 'idle' | 'wave' | 'focus';
}

export function AvatarPlaceholderScene({ pose }: AvatarPlaceholderSceneProps) {
  const headRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Mesh>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 1.6) * 0.04;
    }
    if (headRef.current) {
      const targetY = pose === 'focus' ? 0 : state.pointer.x * 0.35;
      const targetX = pose === 'focus' ? 0.1 : -state.pointer.y * 0.2;
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetY, 0.08);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetX, 0.08);
    }
    if (armRef.current) {
      const targetZ = pose === 'wave' ? Math.sin(t * 6) * 0.35 + 2.2 : 0.18;
      armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, targetZ, 0.1);
    }
  });

  return (
    <>
      <OrbitControls enablePan={false} minDistance={2.5} maxDistance={5.5} />
      <group ref={bodyRef} position={[0, -0.35, 0]}>
        {/* Torso */}
        <RoundedBox args={[0.95, 1.1, 0.52]} radius={0.12} position={[0, 0.25, 0]}>
          <meshStandardMaterial color="#1F242D" metalness={0.5} roughness={0.4} />
        </RoundedBox>
        {/* Chest Core Indicator */}
        <mesh position={[0, 0.35, 0.27]}>
          <ringGeometry args={[0.08, 0.12, 24]} />
          <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.2} />
        </mesh>
        {/* Arms */}
        <RoundedBox args={[0.24, 0.9, 0.24]} radius={0.08} position={[-0.65, 0.25, 0]}>
          <meshStandardMaterial color="#2A303B" metalness={0.45} roughness={0.45} />
        </RoundedBox>
        <mesh ref={armRef} position={[0.65, 0.55, 0]}>
          <boxGeometry args={[0.24, 0.85, 0.24]} />
          <meshStandardMaterial color="#2A303B" metalness={0.45} roughness={0.45} />
        </mesh>
        {/* Neutral Placeholder Head */}
        <group ref={headRef} position={[0, 1.18, 0]}>
          <RoundedBox args={[0.64, 0.68, 0.62]} radius={0.16}>
            <meshStandardMaterial color="#C8CDD4" metalness={0.3} roughness={0.4} />
          </RoundedBox>
          {/* Neutral Visor */}
          <RoundedBox args={[0.48, 0.18, 0.08]} radius={0.04} position={[0, 0.04, 0.29]}>
            <meshStandardMaterial color="#0D1626" emissive="#377DFF" emissiveIntensity={0.75} />
          </RoundedBox>
        </group>
        {/* Pedestal */}
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[1.1, 1.25, 0.14, 32]} />
          <meshStandardMaterial color="#161920" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </>
  );
}

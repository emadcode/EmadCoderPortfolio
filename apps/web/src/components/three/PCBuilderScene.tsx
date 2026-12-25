import { OrbitControls, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface PCBuilderSceneProps {
  compatible: boolean;
  isCompactCase: boolean;
  isAioCooler: boolean;
  gpuBrandColor: string;
}

export function PCBuilderScene({
  compatible,
  isCompactCase,
  isAioCooler,
  gpuBrandColor,
}: PCBuilderSceneProps) {
  const rigRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (rigRef.current) {
      rigRef.current.rotation.y += delta * 0.12;
    }
  });

  const accent = compatible ? '#377DFF' : '#EF4444';
  const caseHeight = isCompactCase ? 1.85 : 2.25;

  return (
    <>
      <OrbitControls enablePan={false} minDistance={2.8} maxDistance={6.5} />
      <group ref={rigRef} position={[0, -0.1, 0]}>
        <RoundedBox args={[1.3, caseHeight, 1.85]} radius={0.05}>
          <meshStandardMaterial color="#161920" metalness={0.7} roughness={0.35} transparent opacity={0.45} />
        </RoundedBox>

        {/* Motherboard */}
        <mesh position={[-0.35, 0.1, -0.1]}>
          <boxGeometry args={[0.08, caseHeight * 0.62, 1.15]} />
          <meshStandardMaterial color="#1E2430" metalness={0.4} roughness={0.5} />
        </mesh>

        {/* Cooler: AIO vs Dual Tower Air */}
        {isAioCooler ? (
          <group>
            <mesh position={[-0.22, 0.35, -0.12]}>
              <cylinderGeometry args={[0.14, 0.14, 0.1, 20]} />
              <meshStandardMaterial color="#23262D" emissive={accent} emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[-0.1, caseHeight / 2 - 0.14, 0]}>
              <boxGeometry args={[0.55, 0.12, 1.1]} />
              <meshStandardMaterial color="#262B35" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        ) : (
          <RoundedBox args={[0.38, 0.38, 0.34]} radius={0.02} position={[-0.12, 0.35, -0.12]}>
            <meshStandardMaterial color="#9CA3AF" metalness={0.85} roughness={0.25} />
          </RoundedBox>
        )}

        {/* RAM */}
        <mesh position={[-0.22, 0.35, 0.22]}>
          <boxGeometry args={[0.14, 0.32, 0.12]} />
          <meshStandardMaterial color="#2B3342" emissive={accent} emissiveIntensity={0.35} />
        </mesh>

        {/* GPU */}
        <RoundedBox args={[0.42, 0.16, 0.96]} radius={0.02} position={[-0.1, -0.12, 0.04]}>
          <meshStandardMaterial color="#242A35" metalness={0.75} roughness={0.25} />
        </RoundedBox>
        <mesh position={[0.12, -0.12, 0.04]}>
          <boxGeometry args={[0.02, 0.04, 0.72]} />
          <meshStandardMaterial color={gpuBrandColor} emissive={gpuBrandColor} emissiveIntensity={1.1} />
        </mesh>

        {/* PSU */}
        <RoundedBox args={[0.85, 0.38, 0.85]} radius={0.02} position={[-0.15, -caseHeight / 2 + 0.25, -0.3]}>
          <meshStandardMaterial color="#14171D" metalness={0.6} roughness={0.4} />
        </RoundedBox>
      </group>
    </>
  );
}

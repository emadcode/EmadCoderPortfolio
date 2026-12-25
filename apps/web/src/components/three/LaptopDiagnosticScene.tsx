import { OrbitControls, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

export type LaptopPartId = 'display' | 'ssd' | 'ram' | 'cooling' | 'battery';

interface LaptopDiagnosticSceneProps {
  openInternals: boolean;
  selectedPart: LaptopPartId | null;
  onSelectPart: (part: LaptopPartId) => void;
}

export function LaptopDiagnosticScene({
  openInternals,
  selectedPart,
  onSelectPart,
}: LaptopDiagnosticSceneProps) {
  const lidRef = useRef<THREE.Group>(null);
  const deckRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (lidRef.current) {
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        openInternals ? -1.95 : -1.55,
        0.08,
      );
    }
    if (deckRef.current) {
      deckRef.current.position.y = THREE.MathUtils.lerp(
        deckRef.current.position.y,
        openInternals ? 0.55 : 0.08,
        0.08,
      );
    }
  });

  const colorFor = (part: LaptopPartId, base: string) =>
    selectedPart === part ? '#377DFF' : base;

  return (
    <>
      <OrbitControls enablePan={false} minDistance={2.5} maxDistance={6.5} />
      <group position={[0, -0.35, 0]}>
        {/* Lower Chassis */}
        <RoundedBox args={[2.6, 0.14, 1.8]} radius={0.04} position={[0, 0, 0]}>
          <meshStandardMaterial color="#181C24" metalness={0.7} roughness={0.35} />
        </RoundedBox>

        {/* Internal Battery */}
        <mesh
          position={[0, 0.08, 0.45]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('battery');
          }}
        >
          <boxGeometry args={[1.9, 0.05, 0.55]} />
          <meshStandardMaterial color={colorFor('battery', '#2A313D')} />
        </mesh>

        {/* Internal NVMe SSD */}
        <mesh
          position={[-0.7, 0.09, -0.2]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('ssd');
          }}
        >
          <boxGeometry args={[0.55, 0.04, 0.18]} />
          <meshStandardMaterial color={colorFor('ssd', '#1E3A5F')} />
        </mesh>

        {/* Internal SO-DIMM RAM */}
        <mesh
          position={[0.1, 0.09, -0.15]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('ram');
          }}
        >
          <boxGeometry args={[0.52, 0.04, 0.25]} />
          <meshStandardMaterial color={colorFor('ram', '#28382B')} />
        </mesh>

        {/* Dual Laptop Fans */}
        <group
          position={[0.65, 0.09, -0.45]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('cooling');
          }}
        >
          <mesh position={[-0.25, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.05, 20]} />
            <meshStandardMaterial color={colorFor('cooling', '#374151')} />
          </mesh>
          <mesh position={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.05, 20]} />
            <meshStandardMaterial color={colorFor('cooling', '#374151')} />
          </mesh>
        </group>

        {/* Removable Keyboard Deck */}
        <mesh ref={deckRef} position={[0, 0.08, 0]}>
          <boxGeometry args={[2.52, 0.04, 1.72]} />
          <meshStandardMaterial
            color="#23262D"
            transparent
            opacity={openInternals ? 0.35 : 0.98}
            metalness={0.5}
            roughness={0.4}
          />
        </mesh>

        {/* Display Lid */}
        <group ref={lidRef} position={[0, 0.08, -0.88]} rotation={[-1.55, 0, 0]}>
          <RoundedBox
            args={[2.58, 1.65, 0.07]}
            radius={0.03}
            position={[0, 0.82, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPart('display');
            }}
          >
            <meshStandardMaterial color={colorFor('display', '#141820')} metalness={0.7} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, 0.82, 0.04]}>
            <planeGeometry args={[2.4, 1.48]} />
            <meshStandardMaterial color="#0E1A2B" emissive="#2563EB" emissiveIntensity={0.35} />
          </mesh>
        </group>
      </group>
    </>
  );
}

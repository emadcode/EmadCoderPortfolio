import { OrbitControls, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface GamingRoomSceneProps {
  selectedGameSlug: string | null;
  onSelectGame: (slug: string) => void;
}

const GAME_CASES = [
  { slug: 'marvels-spider-man-2', color: '#E11D48', x: -1.1 },
  { slug: 'pragmata', color: '#377DFF', x: -0.6 },
  { slug: 'god-of-war', color: '#60A5FA', x: -0.1 },
  { slug: 'resident-evil', color: '#10B981', x: 0.4 },
];

export function GamingRoomScene({ selectedGameSlug, onSelectGame }: GamingRoomSceneProps) {
  const controllerRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (controllerRef.current) {
      controllerRef.current.position.y = 0.02 + Math.sin(state.clock.getElapsedTime() * 1.8) * 0.03;
    }
  });

  return (
    <>
      <OrbitControls enablePan={false} minDistance={2.8} maxDistance={6.5} />
      <group position={[0, -0.45, 0]}>
        {/* Gaming Desk */}
        <RoundedBox args={[4.2, 0.14, 1.9]} radius={0.03} position={[0, -0.1, 0]}>
          <meshStandardMaterial color="#181C24" metalness={0.4} roughness={0.6} />
        </RoundedBox>

        {/* Console Tower (Original PlayStation-inspired monolith) */}
        <group position={[-1.45, 0.52, -0.35]}>
          <RoundedBox args={[0.24, 1.1, 0.68]} radius={0.03}>
            <meshStandardMaterial color="#F5F7FA" roughness={0.35} metalness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.14, 1.04, 0.62]} />
            <meshStandardMaterial color="#111318" roughness={0.4} />
          </mesh>
          <mesh position={[0.075, 0.2, 0.31]}>
            <boxGeometry args={[0.015, 0.5, 0.02]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.4} />
          </mesh>
        </group>

        {/* Gaming Display */}
        <group position={[0.2, 0.65, -0.45]}>
          <RoundedBox args={[1.9, 1.05, 0.06]} radius={0.02}>
            <meshStandardMaterial color="#12151C" metalness={0.6} roughness={0.3} />
          </RoundedBox>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[1.76, 0.92]} />
            <meshStandardMaterial color="#0A1628" emissive="#377DFF" emissiveIntensity={0.4} />
          </mesh>
        </group>

        {/* Controller */}
        <group ref={controllerRef} position={[0.3, 0.04, 0.35]}>
          <RoundedBox args={[0.52, 0.12, 0.34]} radius={0.05}>
            <meshStandardMaterial color="#E5E7EB" roughness={0.3} metalness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0.065, 0]}>
            <boxGeometry args={[0.16, 0.02, 0.1]} />
            <meshStandardMaterial color="#111318" emissive="#377DFF" emissiveIntensity={0.7} />
          </mesh>
        </group>

        {/* Virtual Game Cases on Shelf */}
        <group position={[0.25, 0.2, 0.45]}>
          {GAME_CASES.map((g) => {
            const active = selectedGameSlug === g.slug;
            return (
              <RoundedBox
                key={g.slug}
                args={[0.12, 0.42, 0.32]}
                radius={0.015}
                position={[g.x, active ? 0.12 : 0, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectGame(g.slug);
                }}
              >
                <meshStandardMaterial
                  color={g.color}
                  emissive={active ? g.color : '#000000'}
                  emissiveIntensity={active ? 0.65 : 0}
                  roughness={0.35}
                />
              </RoundedBox>
            );
          })}
        </group>
      </group>
    </>
  );
}

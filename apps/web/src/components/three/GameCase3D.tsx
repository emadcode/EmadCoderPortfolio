import { OrbitControls, RoundedBox, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useRef } from 'react';
import * as THREE from 'three';

export interface GameCaseItem {
  slug: string;
  title: string;
  coverImage: string;
  accentColor: string;
}

function SingleGameCase3D({
  item,
  position,
  rotationY,
  active,
  onClick,
}: {
  item: GameCaseItem;
  position: [number, number, number];
  rotationY: number;
  active: boolean;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const coverUrl = `${import.meta.env.BASE_URL}${item.coverImage.replace(/^\//, '')}`;
  const texture = useTexture(coverUrl);
  texture.colorSpace = THREE.SRGBColorSpace;

  useFrame((state) => {
    if (!ref.current) return;
    const targetY = active ? 0.25 + Math.sin(state.clock.getElapsedTime() * 2) * 0.04 : 0;
    const targetZ = active ? position[2] + 0.55 : position[2];
    const targetScale = active ? 1.15 : 0.96;
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, targetY, 0.1);
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, targetZ, 0.1);
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, targetScale, 0.1));
  });

  return (
    <group
      ref={ref}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Physical Blu-Ray/Game Case Body */}
      <RoundedBox args={[1.18, 1.72, 0.11]} radius={0.025}>
        <meshStandardMaterial
          color={active ? item.accentColor : '#1E2533'}
          metalness={0.55}
          roughness={0.28}
        />
      </RoundedBox>
      {/* Real Cover Artwork Texture */}
      <mesh position={[0, 0, 0.058]}>
        <planeGeometry args={[1.1, 1.62]} />
        <meshStandardMaterial map={texture} roughness={0.22} metalness={0.05} />
      </mesh>
      {/* Subtle Top Case Reflection Band */}
      <mesh position={[0, 0.81, 0.059]}>
        <planeGeometry args={[1.12, 0.06]} />
        <meshStandardMaterial
          color={item.accentColor}
          emissive={item.accentColor}
          emissiveIntensity={active ? 1.6 : 0.6}
        />
      </mesh>
    </group>
  );
}

interface GameCaseShelf3DProps {
  games: GameCaseItem[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

export function GameCaseShelf3D({ games, selectedSlug, onSelect }: GameCaseShelf3DProps) {
  const count = games.length;
  const spread = 1.48;

  return (
    <>
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={1.15} maxPolarAngle={1.75} />
      <hemisphereLight args={['#E0F2FE', '#0F172A', 1.1]} />
      <directionalLight position={[4, 6, 6]} intensity={1.8} color="#FFFFFF" />
      <pointLight position={[-3, 2, 3]} intensity={1.8} color="#377DFF" />
      <pointLight position={[3, 1, 2]} intensity={1.2} color="#F59E0B" />

      <Suspense fallback={null}>
        <group position={[0, -0.05, 0]}>
          {games.map((game, idx) => {
            const offset = idx - (count - 1) / 2;
            const rotY = -offset * 0.22;
            const z = -Math.abs(offset) * 0.38;
            return (
              <SingleGameCase3D
                key={game.slug}
                item={game}
                position={[offset * spread, 0, z]}
                rotationY={rotY}
                active={selectedSlug === game.slug}
                onClick={() => onSelect(game.slug)}
              />
            );
          })}
          {/* Matte Display Plinth */}
          <mesh position={[0, -1.02, 0]}>
            <boxGeometry args={[7.2, 0.08, 2.2]} />
            <meshStandardMaterial color="#0F141F" metalness={0.6} roughness={0.35} />
          </mesh>
        </group>
      </Suspense>
    </>
  );
}

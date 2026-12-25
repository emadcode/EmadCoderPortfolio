import { OrbitControls, RoundedBox } from '@react-three/drei';

interface GitHubMatrixSceneProps {
  languages: Array<{ name: string; count: number }>;
}

export function GitHubMatrixScene({ languages }: GitHubMatrixSceneProps) {
  const items = languages.slice(0, 8);
  const maxCount = Math.max(1, ...items.map((i) => i.count));

  return (
    <>
      <OrbitControls enablePan={false} minDistance={3} maxDistance={7} />
      <group position={[-(items.length - 1) * 0.35, -0.7, 0]}>
        {items.map((lang, idx) => {
          const h = 0.25 + (lang.count / maxCount) * 1.8;
          return (
            <group key={lang.name} position={[idx * 0.7, h / 2, 0]}>
              <RoundedBox args={[0.42, h, 0.42]} radius={0.04}>
                <meshStandardMaterial
                  color={idx === 0 ? '#377DFF' : '#263248'}
                  emissive={idx === 0 ? '#377DFF' : '#1E3A8A'}
                  emissiveIntensity={idx === 0 ? 0.45 : 0.2}
                  metalness={0.5}
                  roughness={0.3}
                />
              </RoundedBox>
            </group>
          );
        })}
        <mesh position={[(items.length - 1) * 0.35, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 4]} />
          <meshStandardMaterial color="#0D1117" roughness={0.85} />
        </mesh>
      </group>
    </>
  );
}

import { OrbitControls, RoundedBox, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAppStore } from '../../store/useAppStore.js';

export interface GameCaseItem {
  slug: string;
  title: string;
  coverImage: string;
  artworkOrientation?: 'landscape' | 'portrait';
  accentColor: string;
}

const SHELF_TOP_Y = -0.78;

function SoftContactShadow({ width, depth, isLight }: { width: number; depth: number; isLight: boolean }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 32, 6, 64, 32, 60);
      grad.addColorStop(0, isLight ? 'rgba(20,23,31,0.32)' : 'rgba(0,0,0,0.62)');
      grad.addColorStop(0.6, isLight ? 'rgba(20,23,31,0.12)' : 'rgba(0,0,0,0.24)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [isLight]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SHELF_TOP_Y + 0.004, 0]}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

function SingleGameCase3D({
  item,
  targetX,
  targetZ,
  rotY,
  active,
  isLight,
  reducedMotion,
  visibleOnMobile,
  onClick,
}: {
  item: GameCaseItem;
  targetX: number;
  targetZ: number;
  rotY: number;
  active: boolean;
  isLight: boolean;
  reducedMotion: boolean;
  visibleOnMobile: boolean;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const coverUrl = `${import.meta.env.BASE_URL}${item.coverImage.replace(/^\//, '')}`;
  const texture = useTexture(coverUrl);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);

  const isLandscape = item.artworkOrientation === 'landscape';
  // Native aspect ratio physical cases: 2:3 portrait (600x900) vs 16:9 collector landscape (1438x810)
  const caseW = isLandscape ? 1.54 : 1.02;
  const caseH = isLandscape ? 0.87 : 1.53;
  const caseD = 0.11;
  const baseY = SHELF_TOP_Y + caseH / 2 + 0.006;

  useFrame((_, rawDelta) => {
    if (!ref.current) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-8 * Math.min(rawDelta, 0.05));
    const goalY = active ? baseY + (reducedMotion ? 0.03 : 0.05) : baseY;
    const goalScale = visibleOnMobile ? (active ? 1.06 : 0.94) : 0.001;
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, k);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, goalY, k);
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, targetZ, k);
    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, rotY, k);
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, goalScale, k));
  });

  const shellColor = isLight
    ? active ? '#2C313D' : '#3C424F'
    : active ? '#2A3140' : '#1E2430';

  return (
    <group visible={visibleOnMobile || active}>
      <group
        ref={ref}
        position={[targetX, baseY, targetZ]}
        rotation={[0, rotY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Physical Matte Case Body with Depth & Spine */}
        <RoundedBox args={[caseW, caseH, caseD]} radius={0.018} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color={shellColor} metalness={0.18} roughness={0.62} />
        </RoundedBox>

        {/* Subtle Colored Spine Accent Strip (left edge) */}
        <mesh position={[-caseW / 2 - 0.002, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[caseD * 0.72, caseH * 0.88]} />
          <meshStandardMaterial color={item.accentColor} roughness={0.55} metalness={0.1} />
        </mesh>

        {/* Front Cover Art — native aspect ratio, color-accurate, low-glare satin */}
        <mesh position={[0, 0, caseD / 2 + 0.003]}>
          <planeGeometry args={[caseW - 0.055, caseH - 0.055]} />
          <meshStandardMaterial
            map={texture}
            roughness={0.42}
            metalness={0.04}
            toneMapped={false}
          />
        </mesh>
      </group>
      {visibleOnMobile && (
        <group position={[targetX, 0, targetZ]}>
          <SoftContactShadow width={caseW * 1.18} depth={0.58} isLight={isLight} />
        </group>
      )}
    </group>
  );
}

interface GameCaseShelf3DProps {
  games: GameCaseItem[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
  isMobile?: boolean;
  resetTick?: number;
}

export function GameCaseShelf3D({
  games,
  selectedSlug,
  onSelect,
  isMobile = false,
  resetTick = 0,
}: GameCaseShelf3DProps) {
  const { theme, reducedMotion } = useAppStore();
  const isLight = theme === 'light';
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userDragging = useRef(false);
  const transitioning = useRef(false);

  const defaultCamPos = useMemo(
    () => (isMobile ? new THREE.Vector3(0, 0.16, 2.75) : new THREE.Vector3(0, 0.24, 3.95)),
    [isMobile],
  );
  const defaultTarget = useMemo(() => new THREE.Vector3(0, -0.04, 0), []);

  useEffect(() => {
    transitioning.current = true;
  }, [resetTick, isMobile]);

  useFrame((_, rawDelta) => {
    if (!transitioning.current || userDragging.current || !controlsRef.current) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-6 * Math.min(rawDelta, 0.05));
    camera.position.lerp(defaultCamPos, k);
    controlsRef.current.target.lerp(defaultTarget, k);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(defaultCamPos) < 0.02 &&
      controlsRef.current.target.distanceTo(defaultTarget) < 0.02
    ) {
      transitioning.current = false;
    }
  });

  // Compute balanced desktop layout (selected case leads slightly forward; neighbors sit beside it without overlapping)
  const activeIdx = Math.max(
    0,
    games.findIndex((g) => g.slug === selectedSlug),
  );

  const desktopPositions = useMemo(() => {
    const gap = 0.38;
    const widths = games.map((g) => (g.artworkOrientation === 'landscape' ? 1.54 : 1.02));
    const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, games.length - 1);
    let cursorX = -totalW / 2;
    return games.map((g, i) => {
      const w = widths[i];
      const x = cursorX + w / 2;
      cursorX += w + gap;
      const isActive = i === activeIdx;
      const rel = i - activeIdx;
      return {
        x,
        z: isActive ? 0.22 : -Math.abs(rel) * 0.06,
        rotY: isActive ? 0 : Math.max(-0.2, Math.min(0.2, -rel * 0.09)),
        width: w,
      };
    });
  }, [games, activeIdx]);

  const shelfColor = isLight ? '#DCD8CE' : '#1E2430';
  const shelfWidth = isMobile ? 2.6 : 6.5;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={1.2}
        maxPolarAngle={1.68}
        minAzimuthAngle={-0.65}
        maxAzimuthAngle={0.65}
        onStart={() => {
          userDragging.current = true;
          transitioning.current = false;
        }}
        onEnd={() => {
          userDragging.current = false;
        }}
      />

      {/* Tuned Warm Neutral Studio Lighting (Light Mode) vs Readable Dark Mode Studio */}
      {isLight ? (
        <>
          <hemisphereLight args={['#FFFFFF', '#D5D0C6', 1.25]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[3.5, 5.5, 5.2]} intensity={1.35} color="#FFFDF8" castShadow />
          <directionalLight position={[-4.0, 2.8, 3.6]} intensity={0.75} color="#F3F5F8" />
        </>
      ) : (
        <>
          <hemisphereLight args={['#E5E7EB', '#181C24', 1.15]} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[2.8, 4.5, 5.8]} intensity={1.5} color="#FFFFFF" castShadow />
          <directionalLight position={[-3.8, 2.5, 3.5]} intensity={0.85} color="#E2E8F0" />
          <directionalLight position={[0, 3.0, -4.5]} intensity={0.7} color="#CBD5E1" />
        </>
      )}

      <Suspense fallback={null}>
        <group>
          {games.map((game, idx) => {
            const isActive = idx === activeIdx;
            const dPos = desktopPositions[idx];
            return (
              <SingleGameCase3D
                key={game.slug}
                item={game}
                targetX={isMobile ? 0 : dPos.x}
                targetZ={isMobile ? (isActive ? 0.12 : -0.6) : dPos.z}
                rotY={isMobile ? 0 : dPos.rotY}
                active={isActive}
                isLight={isLight}
                reducedMotion={reducedMotion}
                visibleOnMobile={isMobile ? isActive : true}
                onClick={() => onSelect(game.slug)}
              />
            );
          })}

          {/* Slim Matte Display Shelf */}
          <mesh position={[0, SHELF_TOP_Y - 0.022, 0.06]} receiveShadow>
            <boxGeometry args={[shelfWidth, 0.044, 1.32]} />
            <meshStandardMaterial color={shelfColor} roughness={0.92} metalness={0.04} />
          </mesh>
        </group>
      </Suspense>
    </>
  );
}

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
const CASE_DEPTH = 0.11;
const PORTRAIT_W = 1.02;
const PORTRAIT_H = 1.53;
const LANDSCAPE_W = 1.56;
const LANDSCAPE_H = 0.88;

function TightContactShadow({
  width,
  depth,
  isLight,
}: {
  width: number;
  depth: number;
  isLight: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Soft outer penumbra
      ctx.save();
      ctx.translate(128, 64);
      ctx.scale(1.0, 0.5);
      const outer = ctx.createRadialGradient(0, 0, 26, 0, 0, 122);
      outer.addColorStop(0, isLight ? 'rgba(18, 21, 28, 0.58)' : 'rgba(0, 0, 0, 0.78)');
      outer.addColorStop(0.45, isLight ? 'rgba(18, 21, 28, 0.28)' : 'rgba(0, 0, 0, 0.42)');
      outer.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(0, 0, 122, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tight dark crease right along the case footprint so base feels welded to the shelf
      ctx.save();
      ctx.translate(128, 64);
      ctx.scale(1.0, 0.24);
      const core = ctx.createRadialGradient(0, 0, 10, 0, 0, 114);
      core.addColorStop(0, isLight ? 'rgba(12, 15, 22, 0.82)' : 'rgba(0, 0, 0, 0.92)');
      core.addColorStop(0.75, isLight ? 'rgba(12, 15, 22, 0.56)' : 'rgba(0, 0, 0, 0.70)');
      core.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, 114, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [isLight]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} renderOrder={2}>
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
  // Native aspect ratios: 2:3 portrait (600x900) vs 16:9 slim display frame (1438x810)
  const caseW = isLandscape ? LANDSCAPE_W : PORTRAIT_W;
  const caseH = isLandscape ? LANDSCAPE_H : PORTRAIT_H;

  useFrame((_, rawDelta) => {
    if (!ref.current) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-8 * Math.min(rawDelta, 0.05));
    // Always keep base strictly flush on SHELF_TOP_Y — slide forward along Z only.
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, k);
    ref.current.position.y = SHELF_TOP_Y;
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, targetZ, k);
    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, rotY, k);
    ref.current.scale.setScalar(visibleOnMobile ? 1 : 0.001);
  });

  const shellColor = isLight
    ? active ? '#252A36' : '#3A404E'
    : active ? '#2B3344' : '#1E2430';

  const standColor = isLight ? '#1E232D' : '#151A24';

  return (
    <group visible={visibleOnMobile || active}>
      {/* Group origin is strictly bottom-center on SHELF_TOP_Y */}
      <group
        ref={ref}
        position={[targetX, SHELF_TOP_Y, targetZ]}
        rotation={[0, rotY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Physical Matte Case Body (or Slim Display Frame for landscape art) */}
        <RoundedBox
          args={[caseW, caseH, CASE_DEPTH]}
          radius={0.018}
          smoothness={3}
          position={[0, caseH / 2, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color={shellColor} metalness={0.18} roughness={0.62} />
        </RoundedBox>

        {/* Flush bottom stand bar for landscape slim display frame */}
        {isLandscape && (
          <RoundedBox
            args={[caseW + 0.04, 0.022, CASE_DEPTH + 0.05]}
            radius={0.006}
            smoothness={2}
            position={[0, 0.011, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={standColor} metalness={0.28} roughness={0.55} />
          </RoundedBox>
        )}

        {/* Consistent Left Spine Accent Strip */}
        <mesh position={[-caseW / 2 - 0.002, caseH / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[CASE_DEPTH * 0.72, caseH * 0.88]} />
          <meshStandardMaterial color={item.accentColor} roughness={0.55} metalness={0.1} />
        </mesh>

        {/* Subtle Top Edge Highlight Detail */}
        <mesh position={[0, caseH + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[caseW - 0.06, CASE_DEPTH * 0.6]} />
          <meshStandardMaterial
            color={active ? (isLight ? '#4A5266' : '#475569') : (isLight ? '#525A6D' : '#2C3545')}
            roughness={0.48}
            metalness={0.15}
          />
        </mesh>

        {/* Front Cover Art — native aspect ratio, color-accurate, satin finish */}
        <mesh position={[0, caseH / 2, CASE_DEPTH / 2 + 0.003]}>
          <planeGeometry args={[caseW - 0.055, caseH - 0.055]} />
          <meshStandardMaterial
            map={texture}
            roughness={0.42}
            metalness={0.04}
            toneMapped={false}
          />
        </mesh>

        {/* Tight Grounded Contact Shadow moving in lockstep with the case */}
        <TightContactShadow
          width={caseW * 1.08}
          depth={CASE_DEPTH * 2.5}
          isLight={isLight}
        />
      </group>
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
    () => (isMobile ? new THREE.Vector3(0, 0.14, 2.85) : new THREE.Vector3(0, 0.18, 4.15)),
    [isMobile],
  );
  const defaultTarget = useMemo(() => new THREE.Vector3(0, -0.06, 0.06), []);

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

  const activeIdx = Math.max(
    0,
    games.findIndex((g) => g.slug === selectedSlug),
  );

  // Space cases strictly using their real widths; selected case glides forward across the shelf surface
  const desktopPositions = useMemo(() => {
    const gap = 0.42;
    const widths = games.map((g) => (g.artworkOrientation === 'landscape' ? LANDSCAPE_W : PORTRAIT_W));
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
        z: isActive ? 0.28 : -0.06,
        rotY: isActive ? 0 : Math.max(-0.18, Math.min(0.18, -rel * 0.07)),
        width: w,
      };
    });
  }, [games, activeIdx]);

  const shelfColor = isLight ? '#CFCAC0' : '#1E2430';
  const shelfWidth = isMobile ? 2.6 : 6.8;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={1.22}
        maxPolarAngle={1.66}
        minAzimuthAngle={-0.62}
        maxAzimuthAngle={0.62}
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
                targetZ={isMobile ? (isActive ? 0.16 : -0.45) : dPos.z}
                rotY={isMobile ? 0 : dPos.rotY}
                active={isActive}
                isLight={isLight}
                reducedMotion={reducedMotion}
                visibleOnMobile={isMobile ? isActive : true}
                onClick={() => onSelect(game.slug)}
              />
            );
          })}

          {/* Slim Matte Display Shelf — top surface sits exactly at SHELF_TOP_Y (-0.78), Z spans -0.56 to +0.74 */}
          <mesh position={[0, SHELF_TOP_Y - 0.022, 0.09]} receiveShadow>
            <boxGeometry args={[shelfWidth, 0.044, 1.3]} />
            <meshStandardMaterial color={shelfColor} roughness={0.92} metalness={0.04} />
          </mesh>
        </group>
      </Suspense>
    </>
  );
}

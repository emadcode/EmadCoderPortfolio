import { Float, Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

interface ArachnidMaskSceneProps {
  scrollProgress: number;
  onPulse?: (clickCount: number) => void;
}

function createMaskTextures() {
  const size = 1024;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dctx = diffCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Rich crimson tactical fabric base
  const bgGrad = dctx.createRadialGradient(size * 0.5, size * 0.48, 40, size * 0.5, size * 0.5, size * 0.65);
  bgGrad.addColorStop(0, '#DC2626');
  bgGrad.addColorStop(0.55, '#991B1B');
  bgGrad.addColorStop(1, '#450A0A');
  dctx.fillStyle = bgGrad;
  dctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  // Subtle woven honeycomb micro-texture
  dctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  bctx.fillStyle = '#606060';
  for (let y = 0; y < size; y += 10) {
    for (let x = (y % 20 === 0 ? 0 : 5); x < size; x += 10) {
      dctx.fillRect(x, y, 4, 4);
      bctx.fillRect(x, y, 4, 4);
    }
  }

  // Raised concentric & radial arachnid web pattern centered on nose bridge (UV 0.5, 0.52)
  const cx = size * 0.5;
  const cy = size * 0.52;
  const rays = 20;
  const rings = 11;

  const drawWeb = (ctx: CanvasRenderingContext2D, stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';

    // Radial spokes
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * size * 0.72, cy + Math.sin(a) * size * 0.72);
      ctx.stroke();
    }

    // Scalloped concentric rings
    for (let r = 1; r <= rings; r++) {
      const radius = r * 48;
      ctx.beginPath();
      for (let i = 0; i <= rays; i++) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = ((i + 1) / rays) * Math.PI * 2;
        const x0 = cx + Math.cos(a0) * radius;
        const y0 = cy + Math.sin(a0) * radius;
        const am = (a0 + a1) * 0.5;
        const rm = radius * 0.9; // inward curve gives classic web tension
        const xm = cx + Math.cos(am) * rm;
        const ym = cy + Math.sin(am) * rm;
        const x1 = cx + Math.cos(a1) * radius;
        const y1 = cy + Math.sin(a1) * radius;
        if (i === 0) ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(xm, ym, x1, y1);
      }
      ctx.stroke();
    }
  };

  drawWeb(dctx, '#0D0E12', 4.5);
  drawWeb(bctx, '#FFFFFF', 5.5);

  // Subtle side cobalt tactical seam shading for Emad Coder signature palette fusion
  const seam = dctx.createLinearGradient(0, 0, size, 0);
  seam.addColorStop(0, 'rgba(30, 58, 138, 0.35)');
  seam.addColorStop(0.14, 'rgba(0,0,0,0)');
  seam.addColorStop(0.86, 'rgba(0,0,0,0)');
  seam.addColorStop(1, 'rgba(30, 58, 138, 0.35)');
  dctx.fillStyle = seam;
  dctx.fillRect(0, 0, size, size);

  const diffuse = new THREE.CanvasTexture(diffCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.wrapS = THREE.RepeatWrapping;
  diffuse.wrapT = THREE.ClampToEdgeWrapping;
  diffuse.anisotropy = 4;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;

  return { diffuse, bump };
}

function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1.0, 64, 64);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Elongate vertically into anatomical cranium
    v.y *= 1.24;
    // Slightly flatten front-to-back sides for realistic jawline
    v.x *= 0.88;
    // Taper chin/jawline below equator
    if (v.y < 0) {
      const t = Math.min(1, Math.abs(v.y) / 1.24);
      v.x *= 1 - t * 0.28;
      if (v.z > 0) {
        v.z *= 1 - t * 0.12;
        v.z += (1 - t) * 0.08 * Math.max(0, 1 - Math.abs(v.x) * 1.4); // subtle nose bridge
      } else {
        v.z *= 1 - t * 0.2;
      }
    }
    // Slight brow ridge definition
    if (v.y > 0.12 && v.y < 0.42 && v.z > 0.45) {
      v.z += 0.045 * Math.cos((v.x / 0.8) * Math.PI * 0.5);
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createEyeShape(side: 1 | -1): THREE.Shape {
  const s = new THREE.Shape();
  // Classic sweeping tapered almond lens shape
  s.moveTo(0.0 * side, -0.06);
  s.bezierCurveTo(0.14 * side, -0.14, 0.34 * side, -0.02, 0.43 * side, 0.2);
  s.bezierCurveTo(0.32 * side, 0.24, 0.12 * side, 0.14, 0.0 * side, -0.06);
  return s;
}

export function ArachnidMaskScene({ scrollProgress, onPulse }: ArachnidMaskSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftLensRef = useRef<THREE.Group>(null);
  const rightLensRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const pointerInside = useRef(true);
  const pulseTime = useRef(0);
  const [clickCount, setClickCount] = useState(0);

  const { reducedMotion, mouseSensitivity, theme } = useAppStore();
  const isLight = theme === 'light';

  const { diffuse, bump } = useMemo(() => createMaskTextures(), []);
  const headGeo = useMemo(() => createSculptedHeadGeometry(), []);

  const { leftOuterGeo, rightOuterGeo, leftInnerGeo, rightInnerGeo } = useMemo(() => {
    const outerOpts = { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4 };
    const innerOpts = { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.01, bevelSegments: 3 };
    return {
      leftOuterGeo: new THREE.ExtrudeGeometry(createEyeShape(-1), outerOpts),
      rightOuterGeo: new THREE.ExtrudeGeometry(createEyeShape(1), outerOpts),
      leftInnerGeo: new THREE.ExtrudeGeometry(createEyeShape(-1), innerOpts),
      rightInnerGeo: new THREE.ExtrudeGeometry(createEyeShape(1), innerOpts),
    };
  }, []);

  useEffect(() => {
    const onLeave = () => {
      pointerInside.current = false;
    };
    const onEnter = () => {
      pointerInside.current = true;
    };
    window.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerenter', onEnter);
    return () => {
      window.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerenter', onEnter);
    };
  }, []);

  const handleMaskClick = () => {
    pulseTime.current = 1.0;
    const next = clickCount + 1;
    setClickCount(next);
    onPulse?.(next);
  };

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const sens = mouseSensitivity || 1;
    const px = pointerInside.current && !reducedMotion ? state.pointer.x : 0;
    const py = pointerInside.current && !reducedMotion ? state.pointer.y : 0;

    // Smooth head rotation tracking mouse horizontally & vertically
    if (groupRef.current) {
      const targetY = THREE.MathUtils.clamp(px * 0.48 * sens, -0.58, 0.58) + scrollProgress * 0.55;
      const targetX = THREE.MathUtils.clamp(-py * 0.28 * sens, -0.35, 0.35) + scrollProgress * 0.18;
      const idleRoll = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.025;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, 0.07);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.07);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, idleRoll, 0.05);
      const targetScale = THREE.MathUtils.lerp(1.12, 0.86, Math.min(1, scrollProgress * 1.4));
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.06));
    }

    // Dynamic eye-lens squint/focus when cursor approaches center or on click
    const distFromCenter = Math.hypot(px, py);
    const approachSquint = distFromCenter < 0.35 ? 0.86 : 1.0;
    const clickSquint = pulseTime.current > 0.25 ? 0.62 : 1.0;
    const lensScaleY = Math.min(approachSquint, clickSquint);

    if (leftLensRef.current && rightLensRef.current) {
      leftLensRef.current.scale.y = THREE.MathUtils.lerp(leftLensRef.current.scale.y, lensScaleY, 0.14);
      rightLensRef.current.scale.y = THREE.MathUtils.lerp(rightLensRef.current.scale.y, lensScaleY, 0.14);
    }

    // Web-sense pulse ring burst on click
    if (pulseTime.current > 0) {
      pulseTime.current = Math.max(0, pulseTime.current - delta * 1.35);
    }
    if (pulseRingRef.current) {
      const p = 1 - pulseTime.current;
      const active = pulseTime.current > 0.01;
      pulseRingRef.current.visible = active;
      if (active) {
        pulseRingRef.current.scale.setScalar(1.0 + p * 2.2);
        (pulseRingRef.current.material as THREE.MeshBasicMaterial).opacity = pulseTime.current * 0.8;
      }
    }

    if (haloRingRef.current && !reducedMotion) {
      haloRingRef.current.rotation.z += delta * 0.22;
    }

    if (lightRef.current && !reducedMotion) {
      lightRef.current.position.x = THREE.MathUtils.lerp(lightRef.current.position.x, px * 4.5, 0.09);
      lightRef.current.position.y = THREE.MathUtils.lerp(lightRef.current.position.y, 0.8 + py * 3.0, 0.09);
    }
  });

  return (
    <>
      {/* Studio cinematic lighting */}
      <hemisphereLight args={[isLight ? '#FFFFFF' : '#E0F2FE', '#1E293B', isLight ? 1.3 : 0.85]} />
      <directionalLight position={[4, 6, 5]} intensity={2.1} color="#FFF7ED" />
      <pointLight ref={lightRef} position={[2.5, 1.5, 3.2]} intensity={3.4} color="#38BDF8" distance={11} />
      <pointLight position={[-3.5, -0.8, 2.2]} intensity={2.6} color="#EF4444" distance={10} />
      <pointLight position={[0, 3.2, -2.5]} intensity={2.0} color="#F59E0B" distance={10} />

      {!reducedMotion && (
        <Sparkles count={40} scale={[6.5, 4.5, 3.5]} size={1.6} speed={0.28} color="#38BDF8" opacity={0.65} />
      )}

      <Float speed={reducedMotion ? 0 : 1.6} rotationIntensity={0.05} floatIntensity={0.18}>
        <group
          ref={groupRef}
          position={[1.05, 0.2, 0]}
          onClick={(e) => {
            e.stopPropagation();
            handleMaskClick();
          }}
        >
          {/* Subtle Orbital Web Telemetry Ring */}
          <mesh ref={haloRingRef} position={[0, 0, -0.35]}>
            <torusGeometry args={[1.65, 0.008, 12, 96]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.25} />
          </mesh>

          {/* Expanding Web-Sense Pulse Ring (on click) */}
          <mesh ref={pulseRingRef} position={[0, 0.1, 0.7]} visible={false}>
            <ringGeometry args={[0.92, 1.0, 48]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0} side={THREE.DoubleSide} />
          </mesh>

          {/* Main Sculpted Tactical Mask Head */}
          <mesh geometry={headGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={diffuse}
              bumpMap={bump}
              bumpScale={0.045}
              roughness={0.68}
              metalness={0.12}
            />
          </mesh>

          {/* Neck Base Collar */}
          <mesh position={[0, -1.16, -0.05]}>
            <cylinderGeometry args={[0.42, 0.56, 0.45, 32]} />
            <meshStandardMaterial color="#0F172A" roughness={0.75} metalness={0.2} />
          </mesh>

          {/* Left Beveled Eye Lens (Matte Black Frame + Expressive Glossy White/Cyan Lens) */}
          <group
            ref={leftLensRef}
            position={[-0.14, 0.14, 0.84]}
            rotation={[0.04, -0.32, 0.08]}
          >
            <mesh geometry={leftOuterGeo} scale={[1.08, 1.12, 1]}>
              <meshStandardMaterial color="#090B10" roughness={0.35} metalness={0.65} />
            </mesh>
            <mesh geometry={leftInnerGeo} position={[-0.015, 0.01, 0.032]} scale={[0.88, 0.86, 1]}>
              <meshPhysicalMaterial
                color="#F8FAFC"
                emissive="#E0F2FE"
                emissiveIntensity={0.42}
                roughness={0.1}
                metalness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.08}
              />
            </mesh>
          </group>

          {/* Right Beveled Eye Lens */}
          <group
            ref={rightLensRef}
            position={[0.14, 0.14, 0.84]}
            rotation={[0.04, 0.32, -0.08]}
          >
            <mesh geometry={rightOuterGeo} scale={[1.08, 1.12, 1]}>
              <meshStandardMaterial color="#090B10" roughness={0.35} metalness={0.65} />
            </mesh>
            <mesh geometry={rightInnerGeo} position={[0.015, 0.01, 0.032]} scale={[0.88, 0.86, 1]}>
              <meshPhysicalMaterial
                color="#F8FAFC"
                emissive="#E0F2FE"
                emissiveIntensity={0.42}
                roughness={0.1}
                metalness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.08}
              />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  );
}

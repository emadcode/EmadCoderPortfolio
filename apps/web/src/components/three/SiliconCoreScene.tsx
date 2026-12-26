import { Float, OrbitControls, RoundedBox, Sparkles } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

export type CoreStratumId = 'cpu' | 'gpu' | 'bus' | 'os' | 'ai';

interface SiliconCoreSceneProps {
  scrollProgress: number;
  exploded: boolean;
  selectedStratum: CoreStratumId | null;
  onSelectStratum: (id: CoreStratumId) => void;
}

const WAFER_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const WAFER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCobalt;
  uniform vec3 uCopper;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  float grid(vec2 uv, float scale, float width) {
    vec2 g = abs(fract(uv * scale - 0.5) - 0.5) / fwidth(uv * scale);
    return 1.0 - clamp(min(g.x, g.y) / width, 0.0, 1.0);
  }

  void main() {
    vec2 p = vUv - 0.5;
    float d = length(p);
    float major = grid(vUv, 8.0, 1.8);
    float minor = grid(vUv, 32.0, 0.9);
    float pulse = 0.5 + 0.5 * sin(uTime * 2.4 - d * 14.0);
    float scan = smoothstep(0.06, 0.0, abs(fract(vUv.x * 2.0 - uTime * 0.25) - 0.5));

    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.8);

    vec3 base = vec3(0.04, 0.06, 0.11);
    vec3 col = base;
    col += uCobalt * (major * 0.85 + minor * 0.22) * (0.65 + 0.55 * pulse);
    col += uCopper * scan * major * 1.15;
    col += uCobalt * fresnel * 0.9;

    // Glowing die core square
    float coreMask = smoothstep(0.16, 0.145, max(abs(p.x), abs(p.y)));
    col = mix(col, mix(uCobalt, uCopper, pulse * 0.45) * 1.1, coreMask * 0.45);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function SiliconCoreScene({
  scrollProgress,
  exploded,
  selectedStratum,
  onSelectStratum,
}: SiliconCoreSceneProps) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const waferRef = useRef<THREE.Mesh>(null);
  const busRef = useRef<THREE.Group>(null);
  const baseRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (persp.isPerspectiveCamera) {
      persp.fov = 42;
      persp.updateProjectionMatrix();
    }
    camera.position.set(0, 2.8, 7.6);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WAFER_VERTEX,
        fragmentShader: WAFER_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uCobalt: { value: new THREE.Color('#377DFF') },
          uCopper: { value: new THREE.Color('#F59E0B') },
        },
        extensions: { derivatives: true } as any,
      }),
    [],
  );

  // Micro-capacitor pin positions around the substrate perimeter
  const pins = useMemo(() => {
    const arr: Array<[number, number]> = [];
    for (let i = -3; i <= 3; i++) {
      arr.push([i * 0.28, -1.08], [i * 0.28, 1.08], [-1.08, i * 0.28], [1.08, i * 0.28]);
    }
    return arr;
  }, []);

  const explodeAmount = exploded
    ? 1
    : scrollProgress > 0.14 && scrollProgress < 0.55
      ? Math.min(1, (scrollProgress - 0.14) / 0.18)
      : 0;

  useFrame((state, delta) => {
    if (!reducedMotion) {
      shaderMat.uniforms.uTime.value += delta;
      if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.28;
      if (ring2Ref.current) ring2Ref.current.rotation.z -= delta * 0.18;
      if (groupRef.current) {
        const targetRotY = state.pointer.x * 0.35 + scrollProgress * 1.1;
        const targetRotX = 0.2 + state.pointer.y * 0.16;
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.05);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.05);
      }
      if (lightRef.current) {
        lightRef.current.position.x = THREE.MathUtils.lerp(lightRef.current.position.x, state.pointer.x * 4.2, 0.08);
        lightRef.current.position.y = THREE.MathUtils.lerp(lightRef.current.position.y, 1.5 + state.pointer.y * 2.5, 0.08);
      }
    }

    // Subtle camera breathing tied to scroll
    const targetCamZ = 7.6 + Math.min(1.4, scrollProgress * 1.5);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.04);

    // Explode layers smoothly along local Y axis
    const e = explodeAmount;
    if (lidRef.current) lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, 0.36 + e * 0.95, 0.08);
    if (waferRef.current) waferRef.current.position.y = THREE.MathUtils.lerp(waferRef.current.position.y, 0.12 + e * 0.28, 0.08);
    if (busRef.current) busRef.current.position.y = THREE.MathUtils.lerp(busRef.current.position.y, -0.06 - e * 0.25, 0.08);
    if (baseRef.current) baseRef.current.position.y = THREE.MathUtils.lerp(baseRef.current.position.y, -0.26 - e * 0.72, 0.08);
  });

  const isActive = (id: CoreStratumId) => selectedStratum === id;

  return (
    <>
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      {/* High-contrast 4-point studio lighting */}
      <hemisphereLight args={['#BAE6FD', '#1E293B', 1.1]} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} color="#FFFFFF" />
      <pointLight ref={lightRef} position={[2, 2, 3]} intensity={3.2} color="#38BDF8" distance={10} />
      <pointLight position={[-3.5, -1, 2.5]} intensity={2.5} color="#F59E0B" distance={9} />

      {!reducedMotion && (
        <Sparkles count={45} scale={[6, 4, 4]} size={1.8} speed={0.3} color="#60A5FA" opacity={0.7} />
      )}

      <Float speed={reducedMotion ? 0 : 1.4} rotationIntensity={0.08} floatIntensity={0.18}>
        <group ref={groupRef} position={[0, 0.05, 0]} scale={0.86}>
          {/* Orbital holographic telemetry rings */}
          <mesh ref={ring1Ref} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <torusGeometry args={[2.15, 0.012, 16, 96]} />
            <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.4} />
          </mesh>
          <mesh ref={ring2Ref} rotation={[Math.PI / 2.2, 0.2, 0]} position={[0, 0, 0]}>
            <torusGeometry args={[2.45, 0.008, 16, 96]} />
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={1.0} />
          </mesh>

          {/* LAYER 1: Brushed Titanium IHS Lid (CPU) */}
          <group
            ref={lidRef}
            position={[0, 0.36, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectStratum('cpu');
            }}
          >
            <RoundedBox args={[1.65, 0.12, 1.65]} radius={0.04}>
              <meshStandardMaterial
                color={isActive('cpu') ? '#E2E8F0' : '#94A3B8'}
                metalness={0.92}
                roughness={0.22}
              />
            </RoundedBox>
            {/* Copper accent bridge */}
            <mesh position={[0, 0.068, 0]}>
              <boxGeometry args={[0.92, 0.018, 0.12]} />
              <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={isActive('cpu') ? 1.8 : 0.85} metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Four corner mounting standoffs */}
            {[
              [-0.68, -0.68],
              [0.68, -0.68],
              [-0.68, 0.68],
              [0.68, 0.68],
            ].map(([x, z], idx) => (
              <mesh key={idx} position={[x, 0.07, z]}>
                <cylinderGeometry args={[0.06, 0.06, 0.03, 16]} />
                <meshStandardMaterial color="#38BDF8" emissive="#377DFF" emissiveIntensity={1.0} />
              </mesh>
            ))}
          </group>

          {/* LAYER 2: Custom GLSL Animated Silicon Wafer Die (GPU / Compute) */}
          <mesh
            ref={waferRef}
            position={[0, 0.12, 0]}
            material={shaderMat}
            onClick={(e) => {
              e.stopPropagation();
              onSelectStratum('gpu');
            }}
          >
            <boxGeometry args={[1.95, 0.08, 1.95]} />
          </mesh>

          {/* LAYER 3: Copper Heatpipe & Memory Bus Matrix */}
          <group
            ref={busRef}
            position={[0, -0.06, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectStratum('bus');
            }}
          >
            <RoundedBox args={[2.25, 0.06, 2.25]} radius={0.03}>
              <meshStandardMaterial
                color={isActive('bus') ? '#1E3A8A' : '#111827'}
                metalness={0.7}
                roughness={0.35}
              />
            </RoundedBox>
            {pins.map(([x, z], i) => (
              <mesh key={i} position={[x, 0.045, z]}>
                <boxGeometry args={[0.1, 0.04, 0.1]} />
                <meshStandardMaterial
                  color="#F59E0B"
                  emissive="#F59E0B"
                  emissiveIntensity={i % 3 === 0 ? 1.1 : 0.3}
                  metalness={0.9}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>

          {/* LAYER 4: Dark Carbon PCB Substrate (OS / AI Systems Base) */}
          <group
            ref={baseRef}
            position={[0, -0.26, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectStratum('os');
            }}
          >
            <RoundedBox args={[2.55, 0.1, 2.55]} radius={0.05}>
              <meshStandardMaterial
                color={isActive('os') ? '#1E293B' : '#0F172A'}
                metalness={0.6}
                roughness={0.38}
              />
            </RoundedBox>
            {/* Glowing perimeter trace */}
            <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.02, 1.07, 4, 1, Math.PI / 4]} />
              <meshStandardMaterial color="#377DFF" emissive="#377DFF" emissiveIntensity={1.5} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  );
}

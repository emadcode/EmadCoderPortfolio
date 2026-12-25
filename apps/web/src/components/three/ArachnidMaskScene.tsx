import { ContactShadows, Environment, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore.js';

interface ArachnidMaskSceneProps {
  scrollProgress: number;
  onPulse?: (clickCount: number) => void;
}

const MODEL_PATH = `${import.meta.env.BASE_URL}models/spider-hero.glb`;

function SpiderBustInner({ scrollProgress, onPulse }: ArachnidMaskSceneProps) {
  const { scene } = useGLTF(MODEL_PATH);
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);

  const headBone = useRef<THREE.Object3D | null>(null);
  const neckBone = useRef<THREE.Object3D | null>(null);
  const spineBone = useRef<THREE.Object3D | null>(null);
  const baseHeadQuat = useRef(new THREE.Quaternion());
  const baseNeckQuat = useRef(new THREE.Quaternion());
  const baseSpineQuat = useRef(new THREE.Quaternion());
  const eulerTmp = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const quatTmp = useMemo(() => new THREE.Quaternion(), []);

  const pointerInside = useRef(true);
  const clickImpulse = useRef(0);
  const [clickCount, setClickCount] = useState(0);

  const { reducedMotion, mouseSensitivity, theme } = useAppStore();
  const isLight = theme === 'light';

  // Clone once, hide stray manhole/web props, enhance PBR fabric sheen & frame exact head/shoulders bust
  const { bustScene, scaleFactor, offset } = useMemo(() => {
    const cloned = scene.clone(true);

    let foundHead: THREE.Object3D | null = null;
    let foundNeck: THREE.Object3D | null = null;
    let foundSpine: THREE.Object3D | null = null;

    cloned.traverse((obj) => {
      const name = (obj.name || '').toLowerCase();

      // Hide unrelated environment/prop meshes bundled with the CC-BY model
      if (
        name.includes('manhole') ||
        name.includes('spider_wp') ||
        name.includes('spider leg') ||
        name.includes('spider body')
      ) {
        obj.visible = false;
        return;
      }

      if (obj.name === 'Bip001 Head_043' || (/head/.test(name) && !name.includes('end') && !foundHead)) {
        foundHead = obj;
      } else if (obj.name === 'Bip001 Neck_042' || (/neck/.test(name) && !foundNeck)) {
        foundNeck = obj;
      } else if (obj.name === 'Bip001 Spine1_016' || (/spine1/.test(name) && !foundSpine)) {
        foundSpine = obj;
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const sm = m as THREE.MeshStandardMaterial;
            sm.envMapIntensity = 1.15;
            sm.needsUpdate = true;
          }
        });
      }
    });

    headBone.current = foundHead;
    neckBone.current = foundNeck;
    spineBone.current = foundSpine;
    if (foundHead) baseHeadQuat.current.copy((foundHead as THREE.Object3D).quaternion);
    if (foundNeck) baseNeckQuat.current.copy((foundNeck as THREE.Object3D).quaternion);
    if (foundSpine) baseSpineQuat.current.copy((foundSpine as THREE.Object3D).quaternion);

    // Measure full bounding box to auto-frame upper chest + shoulders + head cleanly
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const height = Math.max(size.y, 0.01);

    // Frame top ~38% (head + neck + shoulders) to fill the hero bust stage
    const desiredHeadWorldSize = 2.65;
    const sf = desiredHeadWorldSize / height;
    const headY = box.max.y - height * 0.22;

    return {
      bustScene: cloned,
      scaleFactor: sf,
      offset: new THREE.Vector3(-center.x * sf, -headY * sf, -center.z * sf),
    };
  }, [scene]);

  useEffect(() => {
    camera.position.set(0, 0.14, 1.55);
    camera.lookAt(0, 0.02, 0);
  }, [camera]);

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

  const handleClick = () => {
    clickImpulse.current = 1;
    const next = clickCount + 1;
    setClickCount(next);
    onPulse?.(next);
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const sens = mouseSensitivity || 1;
    const px = pointerInside.current && !reducedMotion ? state.pointer.x : 0;
    const py = pointerInside.current && !reducedMotion ? state.pointer.y : 0;

    if (clickImpulse.current > 0) {
      clickImpulse.current = Math.max(0, clickImpulse.current - delta * 2.2);
    }
    const nodBoost = Math.sin(clickImpulse.current * Math.PI) * -0.14;

    // Clamped natural head/neck yaw & pitch limits (15-24 deg yaw, 10-14 deg pitch)
    const yaw = THREE.MathUtils.clamp(px * 0.38 * sens, -0.4, 0.4);
    const pitch = THREE.MathUtils.clamp(-py * 0.22 * sens + nodBoost, -0.24, 0.22);
    const roll = THREE.MathUtils.clamp(-px * 0.06, -0.08, 0.08);

    // Subtle torso follow & breathing idle motion
    if (rootRef.current) {
      const idleY = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.015;
      rootRef.current.position.y = THREE.MathUtils.damp(rootRef.current.position.y, offset.y + idleY, 6, delta);
      const bodyYaw = yaw * 0.22 + scrollProgress * 0.25;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, bodyYaw, 5, delta);
    }

    // Apply smooth damped quaternion rotation directly to rigged Head & Neck bones
    if (headBone.current) {
      eulerTmp.set(pitch * 0.65, yaw * 0.65, roll * 0.7);
      quatTmp.setFromEuler(eulerTmp).premultiply(baseHeadQuat.current);
      headBone.current.quaternion.slerp(quatTmp, 1 - Math.exp(-8 * delta));
    }
    if (neckBone.current) {
      eulerTmp.set(pitch * 0.35, yaw * 0.35, roll * 0.3);
      quatTmp.setFromEuler(eulerTmp).premultiply(baseNeckQuat.current);
      neckBone.current.quaternion.slerp(quatTmp, 1 - Math.exp(-6 * delta));
    }
    if (spineBone.current && !reducedMotion) {
      const breath = Math.sin(t * 1.15) * 0.012;
      eulerTmp.set(breath, yaw * 0.08, 0);
      quatTmp.setFromEuler(eulerTmp).premultiply(baseSpineQuat.current);
      spineBone.current.quaternion.slerp(quatTmp, 1 - Math.exp(-4 * delta));
    }

    // Pointer-responsive key rim light
    if (keyLightRef.current && !reducedMotion) {
      keyLightRef.current.position.x = THREE.MathUtils.damp(keyLightRef.current.position.x, px * 2.4, 6, delta);
      keyLightRef.current.position.y = THREE.MathUtils.damp(keyLightRef.current.position.y, 0.5 + py * 1.6, 6, delta);
      keyLightRef.current.intensity = THREE.MathUtils.damp(
        keyLightRef.current.intensity,
        clickImpulse.current > 0.1 ? 3.8 : 2.1,
        8,
        delta,
      );
    }
  });

  return (
    <>
      <Environment preset="studio" environmentIntensity={isLight ? 0.95 : 0.72} />
      <directionalLight position={[2.8, 3.8, 3.2]} intensity={2.4} color="#FFF8F0" castShadow />
      <spotLight position={[-2.6, 2.2, 1.4]} intensity={2.8} angle={0.65} penumbra={0.85} color="#60A5FA" />
      <pointLight ref={keyLightRef} position={[1.2, 0.6, 2.0]} intensity={2.1} color="#E0F2FE" distance={7} />
      <pointLight position={[-1.4, -0.4, -1.8]} intensity={1.9} color="#EF4444" distance={6} />

      <group
        ref={rootRef}
        position={[offset.x, offset.y, offset.z]}
        scale={scaleFactor}
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
      >
        <primitive object={bustScene} />
      </group>

      <ContactShadows position={[0, -1.05, 0]} opacity={0.35} scale={3.5} blur={2.5} far={2} />
    </>
  );
}

export function ArachnidMaskScene(props: ArachnidMaskSceneProps) {
  return (
    <Suspense fallback={null}>
      <SpiderBustInner {...props} />
    </Suspense>
  );
}

useGLTF.preload(MODEL_PATH);

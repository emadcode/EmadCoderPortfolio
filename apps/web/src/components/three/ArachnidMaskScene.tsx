import { Environment, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useAppStore } from '../../store/useAppStore.js';

interface ArachnidMaskSceneProps {
  scrollProgress: number;
  onPulse?: (clickCount: number) => void;
}

interface BoneRigState {
  bone: THREE.Object3D;
  baseLocalQuat: THREE.Quaternion;
  parentWorldQuat: THREE.Quaternion;
  parentWorldQuatInv: THREE.Quaternion;
}

const MODEL_PATH = `${import.meta.env.BASE_URL}models/spider-hero.glb`;

function ArachnidBustInner({ scrollProgress, onPulse }: ArachnidMaskSceneProps) {
  const { scene } = useGLTF(MODEL_PATH);
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);

  const headRig = useRef<BoneRigState | null>(null);
  const neckRig = useRef<BoneRigState | null>(null);
  const spineRig = useRef<BoneRigState | null>(null);

  const eulerTmp = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const worldDeltaTmp = useMemo(() => new THREE.Quaternion(), []);
  const parentDeltaTmp = useMemo(() => new THREE.Quaternion(), []);
  const targetLocalTmp = useMemo(() => new THREE.Quaternion(), []);

  const viewportPointer = useRef({ x: 0, y: 0 });
  const pointerInside = useRef(true);
  const clickImpulse = useRef(0);
  const [clickCount, setClickCount] = useState(0);

  const { reducedMotion, mouseSensitivity, theme } = useAppStore();
  const isLight = theme === 'light';

  // Clone with SkeletonUtils so SkinnedMesh skeletons remain bound to cloned bones
  const { bustScene, scaleFactor, offset } = useMemo(() => {
    const cloned = cloneSkinned(scene);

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

    cloned.updateMatrixWorld(true);

    const captureRig = (bone: THREE.Object3D | null): BoneRigState | null => {
      if (!bone) return null;
      const parentWorldQuat = new THREE.Quaternion();
      if (bone.parent) {
        bone.parent.getWorldQuaternion(parentWorldQuat);
      }
      return {
        bone,
        baseLocalQuat: bone.quaternion.clone(),
        parentWorldQuat,
        parentWorldQuatInv: parentWorldQuat.clone().invert(),
      };
    };

    headRig.current = captureRig(foundHead);
    neckRig.current = captureRig(foundNeck);
    spineRig.current = captureRig(foundSpine);

    // Exact world-anchored bust framing from Bip001 Head_043 (never Box3, which stray joints corrupt)
    const headPos = new THREE.Vector3(-0.002, 1.766, 0.026);
    if (foundHead) {
      (foundHead as THREE.Object3D).getWorldPosition(headPos);
    }

    const anchor = new THREE.Vector3(headPos.x, headPos.y - 0.055, headPos.z);
    const sf = 2.2;

    return {
      bustScene: cloned,
      scaleFactor: sf,
      offset: new THREE.Vector3(-anchor.x * sf, -anchor.y * sf, -anchor.z * sf),
    };
  }, [scene]);

  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (persp.isPerspectiveCamera) {
      persp.fov = 34;
      persp.updateProjectionMatrix();
    }
    camera.position.set(0, 0.08, 2.25);
    camera.lookAt(0, 0.02, 0);
  }, [camera]);

  useEffect(() => {
    const updateFromClient = (clientX: number, clientY: number) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const nx = (clientX / w) * 2 - 1;
      const ny = -(clientY / h) * 2 + 1;
      viewportPointer.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      viewportPointer.current.y = THREE.MathUtils.clamp(ny, -1, 1);
      pointerInside.current = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updateFromClient(e.clientX, e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updateFromClient(t.clientX, t.clientY);
    };
    const onLeave = () => {
      pointerInside.current = false;
      viewportPointer.current.x = 0;
      viewportPointer.current.y = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  const handleClick = () => {
    clickImpulse.current = 1;
    const next = clickCount + 1;
    setClickCount(next);
    onPulse?.(next);
  };

  const applyWorldDelta = (
    rig: BoneRigState,
    pitch: number,
    yaw: number,
    roll: number,
    slerpAlpha: number,
  ) => {
    eulerTmp.set(pitch, yaw, roll, 'YXZ');
    worldDeltaTmp.setFromEuler(eulerTmp);
    parentDeltaTmp.copy(rig.parentWorldQuatInv).multiply(worldDeltaTmp).multiply(rig.parentWorldQuat);
    targetLocalTmp.copy(parentDeltaTmp).multiply(rig.baseLocalQuat);
    rig.bone.quaternion.slerp(targetLocalTmp, slerpAlpha);
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const sens = mouseSensitivity || 1;
    const px = pointerInside.current && !reducedMotion ? viewportPointer.current.x : 0;
    const py = pointerInside.current && !reducedMotion ? viewportPointer.current.y : 0;

    if (clickImpulse.current > 0) {
      clickImpulse.current = Math.max(0, clickImpulse.current - delta * 2.4);
    }
    const nodBoost = Math.sin(clickImpulse.current * Math.PI) * -0.14;

    // Clamped natural world-space yaw/pitch/roll limits
    const yaw = THREE.MathUtils.clamp(px * 0.44 * sens, -0.45, 0.45);
    const pitch = THREE.MathUtils.clamp(-py * 0.26 * sens + nodBoost, -0.28, 0.24);
    const roll = THREE.MathUtils.clamp(-px * 0.07, -0.09, 0.09);

    // Subtle torso follow & idle breathing motion
    if (rootRef.current) {
      const idleY = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.012;
      rootRef.current.position.y = THREE.MathUtils.damp(rootRef.current.position.y, offset.y + idleY, 6, delta);
      const bodyYaw = yaw * 0.12 + scrollProgress * 0.2;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, bodyYaw, 5, delta);
    }

    // Apply world-space delta quaternions transformed into each bone's parent frame
    if (headRig.current) {
      applyWorldDelta(headRig.current, pitch * 0.62, yaw * 0.62, roll * 0.65, 1 - Math.exp(-8 * delta));
    }
    if (neckRig.current) {
      applyWorldDelta(neckRig.current, pitch * 0.38, yaw * 0.38, roll * 0.35, 1 - Math.exp(-6 * delta));
    }
    if (spineRig.current && !reducedMotion) {
      const breath = Math.sin(t * 1.15) * 0.01;
      applyWorldDelta(spineRig.current, breath, yaw * 0.1, 0, 1 - Math.exp(-4 * delta));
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
    </>
  );
}

export function ArachnidMaskScene(props: ArachnidMaskSceneProps) {
  return (
    <Suspense fallback={null}>
      <ArachnidBustInner {...props} />
    </Suspense>
  );
}

useGLTF.preload(MODEL_PATH);

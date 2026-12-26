import { useGLTF } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const HARDWARE_MODEL_BASE = `${import.meta.env.BASE_URL}models/hardware/`;

export const HARDWARE_MODELS = {
  caseMeshify: `${HARDWARE_MODEL_BASE}case-meshify.glb`,
  motherboardStrix: `${HARDWARE_MODEL_BASE}motherboard-strix.glb`,
  gpuFe: `${HARDWARE_MODEL_BASE}gpu-rtx-fe.glb`,
  gpuTrio: `${HARDWARE_MODEL_BASE}gpu-msi-trio.glb`,
  coolerAio: `${HARDWARE_MODEL_BASE}cooler-aio.glb`,
  coolerAir: `${HARDWARE_MODEL_BASE}cooler-air.glb`,
  ramVengeance: `${HARDWARE_MODEL_BASE}ram-vengeance.glb`,
  ssd990Pro: `${HARDWARE_MODEL_BASE}ssd-990pro.glb`,
  cpuProcessor: `${HARDWARE_MODEL_BASE}cpu-processor.glb`,
  psuAtx: `${HARDWARE_MODEL_BASE}psu-atx.glb`,
  laptopGaming: `${HARDWARE_MODEL_BASE}laptop-gaming.glb`,
  laptopPro: `${HARDWARE_MODEL_BASE}laptop-pro.glb`,
} as const;

const configureMeshopt = (loader: { setMeshoptDecoder?: (decoder: unknown) => void }) => {
  loader.setMeshoptDecoder?.(MeshoptDecoder);
};

const LOCAL_DRACO_PATH = `${import.meta.env.BASE_URL}draco/`;

export function useHardwareGLTF(url: string) {
  // Uses self-hosted Draco decoder in public/draco/ (zero external gstatic CDN requests)
  // so Draco-compressed GLBs like laptop-gaming.glb render offline and under strict CSP.
  return useGLTF(url, LOCAL_DRACO_PATH, true, configureMeshopt as never);
}

interface NormalizedGLBPartProps {
  url: string;
  targetMaxSize: number;
  rotation?: [number, number, number];
  position?: [number, number, number];
  scaleMultiplier?: number;
  alignBottomToZero?: boolean;
  selected?: boolean;
  tintColor?: string;
  envIntensity?: number;
  emissiveTint?: string;
  emissiveStrength?: number;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}

/**
 * Loads a real CC-BY-4.0 GLB part, applies optional rotation BEFORE computing its final Box3,
 * centers X/Z (and Y, or rests bottom flush at Y=0 when `alignBottomToZero` is true),
 * uniformly scales its largest dimension to `targetMaxSize`, preserves PBR maps,
 * boosts env reflections so dark steel stays legible, and supports selection/RGB highlights.
 */
export function NormalizedGLBPart({
  url,
  targetMaxSize,
  rotation = [0, 0, 0],
  position = [0, 0, 0],
  scaleMultiplier = 1,
  alignBottomToZero = false,
  selected = false,
  tintColor,
  envIntensity = 1.5,
  emissiveTint,
  emissiveStrength = 0,
  onClick,
}: NormalizedGLBPartProps) {
  const { scene } = useHardwareGLTF(url);

  const { normalized, scale, offset } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.rotation.set(rotation[0], rotation[1], rotation[2]);
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    const sf = targetMaxSize / maxDim;

    cloned.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const cloneMat = (m: THREE.Material) => {
        const next = m.clone();
        if ((next as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const sm = next as THREE.MeshStandardMaterial;
          sm.envMapIntensity = envIntensity;
          if (sm.color) {
            const lum = sm.color.r * 0.299 + sm.color.g * 0.587 + sm.color.b * 0.114;
            if (lum < 0.05 && !sm.map) {
              sm.color.setHex(0x282d38);
            }
          }
          if (sm.metalness > 0.7 && sm.roughness < 0.15) {
            sm.roughness = 0.24;
          }
          sm.needsUpdate = true;
        }
        return next;
      };

      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(cloneMat)
        : cloneMat(mesh.material);
    });

    const ox = -center.x * sf;
    const oz = -center.z * sf;
    const oy = alignBottomToZero ? -box.min.y * sf : -center.y * sf;

    return {
      normalized: cloned,
      scale: sf,
      offset: new THREE.Vector3(ox, oy, oz),
    };
  }, [scene, targetMaxSize, envIntensity, alignBottomToZero, rotation[0], rotation[1], rotation[2]]);

  useMemo(() => {
    normalized.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const sm = m as THREE.MeshStandardMaterial;
          if (selected) {
            sm.emissive.set('#377DFF');
            sm.emissiveIntensity = 0.08;
          } else if (emissiveTint && emissiveStrength > 0) {
            sm.emissive.set(emissiveTint);
            sm.emissiveIntensity = emissiveStrength;
          } else {
            sm.emissive.set('#000000');
            sm.emissiveIntensity = 0;
          }
          if (tintColor) {
            const name = ((mesh.name || '') + (sm.name || '')).toLowerCase();
            if (name.includes('case') || name.includes('frame') || name.includes('body') || name.includes('metal')) {
              sm.color.lerp(new THREE.Color(tintColor), 0.14);
            }
          }
        }
      });
    });
  }, [normalized, selected, emissiveTint, emissiveStrength, tintColor]);

  return (
    <group position={position} scale={scaleMultiplier} onClick={onClick}>
      <primitive object={normalized} position={offset} scale={scale} />
    </group>
  );
}

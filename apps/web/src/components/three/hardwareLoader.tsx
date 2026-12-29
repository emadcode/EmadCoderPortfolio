import { useGLTF } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const HARDWARE_MODEL_BASE = `${import.meta.env.BASE_URL}models/hardware/`;
export const LAPTOP_MODEL_BASE = `${import.meta.env.BASE_URL}models/laptops/`;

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
} as const;

export function resolveLaptopModelUrl(assetPath: string): string {
  const clean = assetPath.replace(/^\//, '');
  return `${import.meta.env.BASE_URL}${clean}`;
}

export function clearLaptopGLB(url: string): void {
  try {
    useGLTF.clear(url);
  } catch {
    // ignore cache clear errors
  }
}

// Keep only a few recently parsed laptop GLBs. The public-media service worker
// covers the network cache; this avoids repeating parsing for immediate revisits.
const laptopModels = new Map<string, { scene: THREE.Object3D; users: number }>();
const MAX_RETAINED_LAPTOPS = 3;

function evictUnusedLaptopModels() {
  if (laptopModels.size <= MAX_RETAINED_LAPTOPS) return;
  for (const [url, entry] of laptopModels) {
    if (laptopModels.size <= MAX_RETAINED_LAPTOPS) break;
    if (entry.users > 0) continue;
    laptopModels.delete(url);
    clearLaptopGLB(url);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    entry.scene.traverse(object => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
        }
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
  }
}

export function retainLaptopGLB(url: string, scene: THREE.Object3D): () => void {
  const entry = laptopModels.get(url) ?? { scene, users: 0 };
  entry.users++;
  laptopModels.delete(url);
  laptopModels.set(url, entry);
  evictUnusedLaptopModels();
  return () => {
    entry.users = Math.max(0, entry.users - 1);
    evictUnusedLaptopModels();
  };
}

const configureMeshopt = (loader: { setMeshoptDecoder?: (decoder: unknown) => void }) => {
  loader.setMeshoptDecoder?.(MeshoptDecoder);
};

const LOCAL_DRACO_PATH = `${import.meta.env.BASE_URL}draco/`;

export function useHardwareGLTF(url: string) {
  // Uses self-hosted Draco decoder in public/draco/ (zero external gstatic CDN requests)
  // so Draco-compressed GLBs render offline and under strict CSP.
  return useGLTF(url, LOCAL_DRACO_PATH, true, configureMeshopt as never);
}

/** Start the selected PC components together, rather than a Suspense waterfall. */
export function preloadHardwareGLTF(url: string): void {
  useGLTF.preload(url, LOCAL_DRACO_PATH, true, configureMeshopt as never);
}

interface NormalizedGLBPartProps {
  url: string;
  targetMaxSize: number;
  rotation?: [number, number, number];
  position?: [number, number, number];
  scaleMultiplier?: number;
  alignBottomToZero?: boolean;
  selected?: boolean;
  dimmed?: boolean;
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
 * boosts env reflections so dark steel stays legible, supports selection/dimming/RGB highlights,
 * and properly disposes cloned materials on unmount.
 */
export function NormalizedGLBPart({
  url,
  targetMaxSize,
  rotation = [0, 0, 0],
  position = [0, 0, 0],
  scaleMultiplier = 1,
  alignBottomToZero = false,
  selected = false,
  dimmed = false,
  tintColor,
  envIntensity = 1.5,
  emissiveTint,
  emissiveStrength = 0,
  onClick,
}: NormalizedGLBPartProps) {
  const { scene } = useHardwareGLTF(url);

  const { normalized, scale, offset, clonedMaterials } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.rotation.set(rotation[0], rotation[1], rotation[2]);
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    const sf = targetMaxSize / maxDim;
    const mats: THREE.Material[] = [];

    cloned.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const cloneMat = (m: THREE.Material) => {
        const next = m.clone();
        next.userData.__origTransparent = next.transparent;
        next.userData.__origOpacity = next.opacity;
        next.userData.__origDepthWrite = next.depthWrite;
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
        mats.push(next);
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
      clonedMaterials: mats,
    };
  }, [scene, targetMaxSize, envIntensity, alignBottomToZero, rotation[0], rotation[1], rotation[2]]);

  // Dispose cloned materials on unmount or model swap to avoid GPU leaks
  useEffect(() => {
    return () => {
      for (const m of clonedMaterials) {
        m.dispose();
      }
    };
  }, [clonedMaterials]);

  useEffect(() => {
    for (const m of clonedMaterials) {
      if (dimmed) {
        m.transparent = true;
        m.opacity = 0.16;
        m.depthWrite = false;
      } else {
        m.transparent = Boolean(m.userData.__origTransparent);
        m.opacity = typeof m.userData.__origOpacity === 'number' ? m.userData.__origOpacity : 1;
        m.depthWrite = m.userData.__origDepthWrite !== false;
      }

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
          const name = (sm.name || '').toLowerCase();
          if (name.includes('case') || name.includes('frame') || name.includes('body') || name.includes('metal')) {
            sm.color.lerp(new THREE.Color(tintColor), 0.14);
          }
        }
      }
      m.needsUpdate = true;
    }
  }, [clonedMaterials, selected, dimmed, emissiveTint, emissiveStrength, tintColor]);

  return (
    <group position={position} scale={scaleMultiplier} onClick={onClick}>
      <primitive object={normalized} position={offset} scale={scale} />
    </group>
  );
}

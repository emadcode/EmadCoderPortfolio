import type { LaptopAssetManifestEntry } from '@emadcoder/shared';
import { useEffect, useState } from 'react';

export interface ComponentAssetManifestEntry {
  componentId: string;
  category: string;
  brand: string;
  name: string;
  assetPath: string;
  assetSha256: string;
  geometryFingerprint: string;
  vertexCount: number;
  triangleCount: number;
  fileSizeBytes: number;
  source: string;
  license: string;
  accuracyStatus: 'reference_based_model' | 'oem_cad_verified' | 'unavailable';
  accuracyDisclosureEn: string;
  accuracyDisclosureAr: string;
  verifiedDate: string;
}

let laptopPromise: Promise<Record<string, LaptopAssetManifestEntry>> | null = null;
let laptopCache: Record<string, LaptopAssetManifestEntry> | null = null;

async function fetchManifest<T>(path: string): Promise<T[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(import.meta.env.BASE_URL + path, { signal: controller.signal });
    if (!response.ok) throw new Error('Manifest unavailable');
    const entries: unknown = await response.json();
    if (!Array.isArray(entries) || entries.length === 0) throw new Error('Empty manifest');
    return entries as T[];
  } finally {
    clearTimeout(timer);
  }
}

let componentPromise: Promise<Record<string, ComponentAssetManifestEntry>> | null = null;
let componentCache: Record<string, ComponentAssetManifestEntry> | null = null;

export function loadLaptopManifest(): Promise<Record<string, LaptopAssetManifestEntry>> {
  if (laptopCache) return Promise.resolve(laptopCache);
  if (!laptopPromise) {
    laptopPromise = fetchManifest<LaptopAssetManifestEntry>('models/laptops/manifest.json')
      .then((entries: LaptopAssetManifestEntry[]) => {
        const map: Record<string, LaptopAssetManifestEntry> = {};
        for (const e of entries) map[e.modelId] = e;
        laptopCache = map;
        return map;
      })
      .catch(() => {
        laptopPromise = null;
        return {};
      });
  }
  return laptopPromise;
}

export function loadComponentManifest(): Promise<Record<string, ComponentAssetManifestEntry>> {
  if (componentCache) return Promise.resolve(componentCache);
  if (!componentPromise) {
    componentPromise = fetchManifest<ComponentAssetManifestEntry>('models/components/manifest.json')
      .then((entries: ComponentAssetManifestEntry[]) => {
        const map: Record<string, ComponentAssetManifestEntry> = {};
        for (const e of entries) map[e.componentId] = e;
        componentCache = map;
        return map;
      })
      .catch(() => {
        componentPromise = null;
        return {};
      });
  }
  return componentPromise;
}

export function useLaptopManifestMap(): Record<string, LaptopAssetManifestEntry> {
  const [map, setMap] = useState<Record<string, LaptopAssetManifestEntry>>(laptopCache ?? {});
  useEffect(() => {
    if (laptopCache) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    const load = () => {
      void loadLaptopManifest().then((m) => {
        if (!alive) return;
        setMap(m);
        if (Object.keys(m).length === 0 && attempts++ < 1) timer = setTimeout(load, 1500);
      });
    };
    load();
    window.addEventListener('online', load);
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener('online', load);
    };
  }, []);
  return map;
}

export function useLaptopAssetManifest(modelId: string | undefined): LaptopAssetManifestEntry | undefined {
  const map = useLaptopManifestMap();
  return modelId ? map[modelId] : undefined;
}

export function useComponentAssetManifest(componentId: string | undefined): ComponentAssetManifestEntry | undefined {
  const [map, setMap] = useState<Record<string, ComponentAssetManifestEntry>>(componentCache ?? {});
  useEffect(() => {
    if (componentCache) return;
    let alive = true;
    void loadComponentManifest().then((m) => {
      if (alive) setMap(m);
    });
    return () => {
      alive = false;
    };
  }, []);
  return componentId ? map[componentId] : undefined;
}

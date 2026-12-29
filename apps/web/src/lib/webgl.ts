export type QualityTierInput = 'performance' | 'balanced' | 'ultra' | 'auto' | 'high' | 'low';
export type ResolvedQualityTier = 'performance' | 'balanced' | 'ultra';

let cachedSupport: boolean | undefined;

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (cachedSupport !== undefined) return cachedSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl = window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
    cachedSupport = Boolean(gl);
    if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    return cachedSupport;
  } catch {
    cachedSupport = false;
    return false;
  }
}

export function isWeakDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData === true) return true;

  const isMobileViewport =
    window.innerWidth < 768 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  const lowCores = (nav.hardwareConcurrency ?? 4) <= 4;
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;

  return isMobileViewport && (lowCores || lowMemory);
}

export function resolveQualityTier(preset: QualityTierInput): ResolvedQualityTier {
  if (preset === 'performance' || preset === 'low') return 'performance';
  if (preset === 'ultra' || preset === 'high') return 'ultra';
  if (preset === 'balanced') return 'balanced';
  // 'auto': pick suitable tier from real device hints
  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowCores = (nav.hardwareConcurrency ?? 4) <= 4;
    const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
    if (lowCores || lowMem) return 'performance';
  }
  return 'balanced';
}

export function detectDeviceDpr(qualityPreset: QualityTierInput): [number, number] {
  const tier = resolveQualityTier(qualityPreset);
  if (tier === 'performance') return [1, 1];
  if (tier === 'ultra') return [1, 2];
  return [1, 1.5];
}

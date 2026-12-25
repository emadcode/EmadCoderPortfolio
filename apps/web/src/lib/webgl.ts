export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function detectDeviceDpr(qualityPreset: 'auto' | 'high' | 'low'): [number, number] {
  if (qualityPreset === 'low') return [1, 1];
  if (qualityPreset === 'high') return [1, 2];
  if (typeof navigator !== 'undefined' && (navigator.hardwareConcurrency || 4) <= 4) {
    return [1, 1.25];
  }
  return [1, 1.75];
}

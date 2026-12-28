export interface CadMesh {
  name: string;
  color?: [number, number, number];
  positions: Float32Array;
  normals?: Float32Array;
  indices: Uint32Array;
}
export type CadImportResult =
  | { ok: true; meshes: CadMesh[]; triangleCount: number }
  | { ok: false; error: string };

export const MAX_CAD_BYTES = 30 * 1024 * 1024;
export const MAX_CAD_TRIANGLES = 2_000_000;

export const FRAMEWORK_CAD = {
  name: 'Framework Laptop 13 Classic',
  source: 'https://github.com/FrameworkComputer/Framework-Laptop-13/blob/9680262347b80efe2314673bf1f26eb955165fca/Framework%20Laptop%2013%20CAD.stp',
  url: 'https://raw.githubusercontent.com/FrameworkComputer/Framework-Laptop-13/9680262347b80efe2314673bf1f26eb955165fca/Framework%20Laptop%2013%20CAD.stp',
  author: 'Framework Computer Inc.',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
} as const;

export function validateStepInput(name: string, size: number): string | null {
  if (!/\.(step|stp)$/i.test(name)) return 'format';
  if (!Number.isFinite(size) || size <= 0 || size > MAX_CAD_BYTES) return 'size';
  return null;
}

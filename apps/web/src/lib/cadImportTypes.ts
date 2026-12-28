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

export interface OfficialCadAsset {
  id: string; name: string; scopeEn: string; scopeAr: string; sizeBytes: number;
  source: string; url: string; author: string; license: string; licenseUrl: string;
  productUrl: string;
}
function frameworkAsset(id: string, name: string, repo: string, revision: string, file: string, sizeBytes: number, scopeEn: string, scopeAr: string, productUrl: string): OfficialCadAsset {
  const path = encodeURIComponent(file);
  return { id, name, sizeBytes, scopeEn, scopeAr, productUrl,
    source: `https://github.com/FrameworkComputer/${repo}/blob/${revision}/${path}`,
    url: `https://raw.githubusercontent.com/FrameworkComputer/${repo}/${revision}/${path}`,
    author: 'Framework Computer Inc.', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' };
}
export const OFFICIAL_CAD_ASSETS = [
  frameworkAsset('framework-13', 'Framework Laptop 13 Classic', 'Framework-Laptop-13', '9680262347b80efe2314673bf1f26eb955165fca', 'Framework Laptop 13 CAD.stp', 21301844, 'Exterior and published modules; not full circuit geometry.', 'الهيكل الخارجي والوحدات المنشورة، وليس كامل الدوائر الداخلية.', 'https://frame.work/laptop13'),
  frameworkAsset('framework-12', 'Framework Laptop 12', 'Framework-Laptop-12', '3b83df292241ed30c1183733bd648d7f9a7d8fbb', 'Framework Laptop 12 CAD.stp', 15552272, 'Exterior and published modules of the 12-inch convertible.', 'الهيكل والوحدات المنشورة للجهاز المتحول مقاس 12 بوصة.', 'https://frame.work/laptop12'),
  frameworkAsset('framework-16-top', 'Framework Laptop 16 — Top Cover', 'Framework-Laptop-16', '790482ba30cae5cabca4506f91c361cb836eac53', 'Framework Laptop 16 Top Cover.stp', 5282647, 'Top cover only; not a complete laptop assembly.', 'الغطاء العلوي فقط، وليس تجميعًا كاملًا للابتوب.', 'https://frame.work/laptop16'),
  frameworkAsset('framework-16-bottom', 'Framework Laptop 16 — Bottom Cover', 'Framework-Laptop-16', '790482ba30cae5cabca4506f91c361cb836eac53', 'Framework Laptop 16 Bottom Cover.stp', 13915856, 'Bottom cover only; not a complete laptop assembly.', 'الغطاء السفلي فقط، وليس تجميعًا كاملًا للابتوب.', 'https://frame.work/laptop16'),
] as const;
export const FRAMEWORK_CAD = OFFICIAL_CAD_ASSETS[0];

/** Bounds in millimeters, as normalized by the CAD kernel. */
export function cadBounds(meshes: CadMesh[]): [number, number, number] | null {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of meshes) for (let i = 0; i < mesh.positions.length; i++) {
    const axis = i % 3, v = mesh.positions[i];
    if (!Number.isFinite(v)) return null;
    min[axis] = Math.min(min[axis], v); max[axis] = Math.max(max[axis], v);
  }
  return min.every(Number.isFinite) ? [max[0]-min[0], max[1]-min[1], max[2]-min[2]] : null;
}
/** Lay closed, flat CAD parts on the ground without changing engineering dimensions. */
export function autoCadRotation(bounds: [number, number, number] | null): [number, number, number] {
  if (!bounds) return [0,0,0];
  const shortest = Math.min(...bounds), longest = Math.max(...bounds);
  if (!longest || shortest / longest > 0.25) return [0,0,0];
  return bounds[2] === shortest ? [-Math.PI/2,0,0] : bounds[0] === shortest ? [0,0,Math.PI/2] : [0,0,0];
}

export function validateStepInput(name: string, size: number): string | null {
  if (!/\.(step|stp)$/i.test(name)) return 'format';
  if (!Number.isFinite(size) || size <= 0 || size > MAX_CAD_BYTES) return 'size';
  return null;
}

/** Distance to fit the complete normalized assembly in either viewport dimension. */
export function cadFitDistance(bounds: [number, number, number] | null, aspect: number, exploded: number, fov=42): number {
  const dim = bounds ?? [3.1, 2.2, 0.3];
  const scale = 3.1 / Math.max(1e-6, ...dim);
  const radius = Math.hypot(...dim) * scale * 0.5 * (1 + 0.65 * Math.max(0, Math.min(1, exploded)));
  const halfVertical = fov * Math.PI / 360;
  const halfHorizontal = Math.atan(Math.tan(halfVertical) * Math.max(0.2, aspect));
  return Math.max(3, radius * 1.12 / Math.sin(Math.min(halfVertical, halfHorizontal)));
}

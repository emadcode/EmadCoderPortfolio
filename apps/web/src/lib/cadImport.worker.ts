import scriptUrl from 'occt-import-js/dist/occt-import-js.js?url';
import wasmUrl from 'occt-import-js/dist/occt-import-js.wasm?url';
import { MAX_CAD_BYTES, MAX_CAD_TRIANGLES, type CadImportResult, type CadMesh } from './cadImportTypes.js';

type RawMesh = {
  name?: string;
  color?: [number, number, number];
  attributes: { position: { array: number[] }; normal?: { array: number[] } };
  index: { array: number[] };
};
type Kernel = { ReadStepFile(data: Uint8Array, opts: Record<string, unknown>): { success: boolean; meshes: RawMesh[] } };
const worker = self as unknown as {
  importScripts(...urls: string[]): void;
  location: Location;
  occtimportjs?: (opts: { locateFile: (file: string) => string }) => Promise<Kernel>;
  onmessage: ((ev: MessageEvent<{ bytes: ArrayBuffer; lightweight: boolean }>) => void) | null;
  postMessage(data: CadImportResult, transfer?: Transferable[]): void;
};
worker.onmessage = async ({ data }) => {
  try {
    if (data.bytes.byteLength > MAX_CAD_BYTES || !data.bytes.byteLength) throw new Error('size');
    const header = new TextDecoder().decode(data.bytes.slice(0, 1024));
    if (!header.includes('ISO-10303-21')) throw new Error('format');
    // Unmodified, separately served JS/WASM from the pinned NPM package.
    const absolute = (url: string) => new URL(url, worker.location.href).href;
    worker.importScripts(absolute(scriptUrl));
    if (!worker.occtimportjs) throw new Error('kernel');
    const occt = await worker.occtimportjs({ locateFile: () => absolute(wasmUrl) });
    const result = occt.ReadStepFile(new Uint8Array(data.bytes), {
      linearUnit: 'millimeter',
      linearDeflectionType: 'bounding_box_ratio',
      linearDeflection: data.lightweight ? 0.004 : 0.0015,
      angularDeflection: data.lightweight ? 0.6 : 0.35,
    });
    if (!result.success || !result.meshes?.length) throw new Error('parse');
    const meshes: CadMesh[] = [];
    const transfer: Transferable[] = [];
    let triangleCount = 0;
    for (const raw of result.meshes) {
      if (!raw.attributes?.position?.array?.length || !raw.index?.array?.length) continue;
      triangleCount += raw.index.array.length / 3;
      if (triangleCount > MAX_CAD_TRIANGLES || meshes.length >= 2500) throw new Error('complexity');
      const positions = new Float32Array(raw.attributes.position.array);
      const indices = new Uint32Array(raw.index.array);
      const normals = raw.attributes.normal?.array ? new Float32Array(raw.attributes.normal.array) : undefined;
      if (positions.some(v => !Number.isFinite(v)) || indices.some(v => v >= positions.length / 3)) throw new Error('parse');
      if (positions.length % 3 || indices.length % 3) throw new Error('parse');
      meshes.push({ name: String(raw.name ?? '').slice(0, 180), color: raw.color, positions, normals, indices });
      transfer.push(positions.buffer, indices.buffer);
      if (normals) transfer.push(normals.buffer);
    }
    if (!meshes.length) throw new Error('parse');
    worker.postMessage({ ok: true, meshes, triangleCount }, transfer);
  } catch (err) {
    const name = err instanceof Error ? err.message : 'parse';
    worker.postMessage({ ok: false, error: ['size', 'format', 'kernel', 'parse', 'complexity'].includes(name) ? name : 'parse' });
  }
};

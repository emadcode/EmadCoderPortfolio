import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { FRAMEWORK_CAD, OFFICIAL_CAD_ASSETS, MAX_CAD_BYTES, validateStepInput, autoCadRotation, cadBounds, cadFitDistance } from './cadImportTypes.js';

describe('CAD source and local import validation', () => {
  it('accepts STEP/STP and rejects invalid or oversized inputs', () => {
    expect(validateStepInput('part.STP', 1024)).toBeNull();
    expect(validateStepInput('assembly.step', MAX_CAD_BYTES)).toBeNull();
    expect(validateStepInput('untrusted.glb', 100)).toBe('format');
    expect(validateStepInput('empty.step', 0)).toBe('size');
    expect(validateStepInput('large.step', MAX_CAD_BYTES + 1)).toBe('size');
  });
  it('pins the official Framework asset to a specific revision with attribution', () => {
    expect(FRAMEWORK_CAD.url).toContain('9680262347b80efe2314673bf1f26eb955165fca');
    expect(FRAMEWORK_CAD.source).toContain('FrameworkComputer/Framework-Laptop-13');
    expect(FRAMEWORK_CAD.licenseUrl).toBe('https://creativecommons.org/licenses/by/4.0/');
  });
  it('pins all four distinct manufacturer files with explicit scope and size limits', ()=>{
    expect(new Set(OFFICIAL_CAD_ASSETS.map(a=>a.url)).size).toBe(4);
    for(const asset of OFFICIAL_CAD_ASSETS){expect(asset.sizeBytes).toBeLessThanOrEqual(MAX_CAD_BYTES);expect(asset.url).toMatch(/raw\.githubusercontent\.com\/FrameworkComputer\/[^/]+\/[0-9a-f]{40}\//);}
    expect(OFFICIAL_CAD_ASSETS.filter(a=>a.id.startsWith('framework-16')).every(a=>a.scopeEn.includes('cover only'))).toBe(true);
  });
  it('reports CAD dimensions and rotates only flat models to horizontal', ()=>{
    expect(cadBounds([{name:'plate',positions:new Float32Array([-10,-1,-5,10,1,5]),indices:new Uint32Array([0,1,0])}])).toEqual([20,2,10]);
    expect(autoCadRotation([20,2,10])).toEqual([0,0,0]);
    expect(autoCadRotation([20,10,2])).toEqual([-Math.PI/2,0,0]);
    expect(autoCadRotation([20,15,10])).toEqual([0,0,0]);
  });
  it('fits exploded geometry and narrow mobile frames without clipping',()=>{
    const dims: [number,number,number] = [287,20.61,213.88];
    expect(cadFitDistance(dims, 1.1, 1)).toBeGreaterThan(cadFitDistance(dims, 1.1, 0));
    expect(cadFitDistance(dims, 0.7, 1)).toBeGreaterThan(cadFitDistance(dims, 2.4, 1));
    expect(cadFitDistance(dims, 1.1, 1)).toBeLessThan(35);
  });
  it('uses the real OCCT kernel to tessellate a known STEP cube from the pinned package', async () => {
    const require = createRequire(import.meta.url);
    const factory = require('occt-import-js');
    const root = resolve(dirname(require.resolve('occt-import-js')), '..');
    const bytes = readFileSync(resolve(root, 'test/testfiles/simple-basic-cube/cube.stp'));
    const occt = await factory();
    const result = occt.ReadStepFile(new Uint8Array(bytes), {
      linearUnit: 'millimeter', linearDeflectionType: 'bounding_box_ratio', linearDeflection: 0.004, angularDeflection: 0.6,
    });
    expect(result.success).toBe(true);
    expect(result.meshes.length).toBeGreaterThan(0);
    expect(result.meshes[0].attributes.position.array.length).toBeGreaterThan(0);
    expect(result.meshes[0].index.array.length % 3).toBe(0);
  }, 15_000);
});

import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { FRAMEWORK_CAD, MAX_CAD_BYTES, validateStepInput } from './cadImportTypes.js';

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

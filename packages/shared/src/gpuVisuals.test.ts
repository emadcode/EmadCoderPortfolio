import { describe, expect, it } from 'vitest';
import { VERIFIED_PC_COMPONENTS } from './seedData.js';

describe('GPU catalog visual identity', () => {
  it('maps each supported GPU to its own render and its own 3D model', () => {
    const gpus = VERIFIED_PC_COMPONENTS.filter((part) => part.category === 'gpu');
    expect(gpus.length).toBeGreaterThanOrEqual(9);
    expect(new Set(gpus.map((part) => part.image)).size).toBe(gpus.length);
    expect(new Set(gpus.map((part) => part.modelAssetPath)).size).toBe(gpus.length);
    for (const part of gpus) {
      expect(part.image).toBe(`images/hardware/gpus/${part.id}.webp`);
      expect(part.modelAssetPath).toBe(`models/hardware/gpus/${part.id}.glb`);
      expect(part.modelFidelity).toBe('dimension_approximation');
    }
  });
});

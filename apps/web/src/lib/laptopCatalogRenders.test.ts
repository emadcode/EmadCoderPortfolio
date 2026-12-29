import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { laptopCatalogRenderPath } from './laptopCatalogRenders.js';

describe('dedicated laptop catalog renders', () => {
  it('returns different paths for different laptop models', () => {
    const thinkpad = laptopCatalogRenderPath('lap-thinkpad-e14-g5');
    const loq = laptopCatalogRenderPath('lap-loq-15irx9');
    const dell = laptopCatalogRenderPath('lap-latitude-5440');
    expect(thinkpad).toBe('images/hardware/catalog/lap-thinkpad-e14-g5.webp');
    expect(new Set([thinkpad, loq, dell]).size).toBe(3);
  });
  it('ships 39 unique and readable WebP files with registered model IDs', () => {
    const directory = new URL('../../public/images/hardware/catalog/', import.meta.url);
    const names = readdirSync(directory).filter(name => name.endsWith('.webp'));
    expect(names).toHaveLength(39);
    const distinct = new Set<string>();
    for (const name of names) {
      expect(laptopCatalogRenderPath(name.slice(0, -5))).toBe('images/hardware/catalog/' + name);
      const bytes = readFileSync(new URL(name, directory));
      expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
      distinct.add(bytes.toString('base64'));
    }
    expect(distinct.size).toBe(39);
  });
  it('never substitutes another device or constructs arbitrary paths', () => {
    expect(laptopCatalogRenderPath('lap-unknown')).toBeUndefined();
    expect(laptopCatalogRenderPath('../other')).toBeUndefined();
    expect(laptopCatalogRenderPath(undefined)).toBeUndefined();
  });
});

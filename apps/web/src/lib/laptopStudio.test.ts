import { describe, it, expect } from 'vitest';
import { EGYPTIAN_MARKET_LAPTOPS } from '@emadcoder/shared';
import { studioImages, catalogPayload } from './laptopStudio.js';
import { verifiedLaptopPhotos } from './productGallery.js';
describe('store studio catalog', () => {
  it('generates two distinct reference views per catalog model without passing them off as photos', () => {
    const all = EGYPTIAN_MARKET_LAPTOPS.flatMap(laptop => studioImages(laptop.id));
    expect(new Set(all.map(image => image.url)).size).toBe(EGYPTIAN_MARKET_LAPTOPS.length * 2);
    expect(verifiedLaptopPhotos(all)).toEqual([]);
    expect(all.every(image=>!image.isExactSku)).toBe(true);
  });
  it('exports sourced specifications, distinct media categories and no invented stock', () => {
    const payload = catalogPayload(EGYPTIAN_MARKET_LAPTOPS);
    expect(payload.products).toHaveLength(EGYPTIAN_MARKET_LAPTOPS.length);
    for (const product of payload.products) {
      expect(product.source.url).toMatch(/^https:\/\//);
      expect(product.images.referenceRenders).toHaveLength(2);
      expect(product.configurations.every(config => config.stock === null)).toBe(true);
    }
  });
});

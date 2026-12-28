import { describe, expect, it } from 'vitest';
import { EGYPTIAN_MARKET_LAPTOPS } from '@emadcoder/shared';
import { capacityGb, compareLaptopFacts, hasMatchingPriceIdentifier, matchesVerifiedBudget, numericSpec } from './laptopComparison.js';

describe('laptop comparison evidence', () => {
  const model = EGYPTIAN_MARKET_LAPTOPS[0];
  it('does not assign unknown prices a fake zero value', () => {
    expect(matchesVerifiedBudget({ ...model, lowestVerifiedPriceEgp: null }, 25000, false)).toBe(false);
    expect(matchesVerifiedBudget({ ...model, lowestVerifiedPriceEgp: null }, 25000, true)).toBe(true);
    expect(matchesVerifiedBudget({ ...model, lowestVerifiedPriceEgp: 25001 }, 25000, true)).toBe(false);
    expect(matchesVerifiedBudget({ ...model, lowestVerifiedPriceEgp: 25000 }, 25000, false)).toBe(true);
  });
  it('does not assign a model-level retailer offer to another SKU', () => {
    const l = { ...model, regionalConfigurations: [{ ...model.regionalConfigurations[0], sku: model.modelNumber }, { ...model.regionalConfigurations[0], sku: 'different-sku' }] };
    expect(hasMatchingPriceIdentifier(l, 0)).toBe(true);
    expect(hasMatchingPriceIdentifier(l, 1)).toBe(false);
  });
  it('parses measured quantities and rejects absent values', () => {
    expect(capacityGb('1TB NVMe')).toBe(1000);
    expect(numericSpec('52.5Wh', 'Wh')).toBe(52.5);
    expect(numericSpec('Unknown', 'kg')).toBeNull();
  });
  it('compares selected configurations and avoids declaring winners with missing data', () => {
    const a = { ...model, id: 'a', name: 'A', regionalConfigurations: [{...model.regionalConfigurations[0], ram: '8GB' }, {...model.regionalConfigurations[0], ram: '32GB'}] };
    const b = { ...model, id: 'b', name: 'B', regionalConfigurations: [{...model.regionalConfigurations[0], ram: '16GB', battery: 'Unknown'}] };
    const facts = compareLaptopFacts([a,b], {a: 1});
    expect(facts.find(f => f.key === 'memory')?.winners).toEqual(['A']);
    expect(facts.find(f => f.key === 'battery')?.best).toBeNull();
  });
  it('includes official expanded entries without fabricated prices or unlicensed photos', () => {
    for (const id of ['lap-thinkpad-t14-g5-21ml00ekiu', 'lap-macbook-air-m4-13']) {
      const laptop = EGYPTIAN_MARKET_LAPTOPS.find(l => l.id === id);
      expect(laptop?.manufacturerUrl).toMatch(/^https:\/\//);
      expect(laptop?.lowestVerifiedPriceEgp).toBeNull();
      expect(laptop?.gallery.every(photo => Boolean(photo.license && photo.sourceUrl))).toBe(true);
      if (id.includes('m4')) expect(laptop?.gallery[0]?.license).toBe('CC0 1.0');
    }
  });
});

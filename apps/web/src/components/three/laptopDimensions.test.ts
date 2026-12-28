import { expect, it } from 'vitest';
import { laptopFootprintScale } from './laptopDimensions.js';

it('scales illustrative chassis by documented width and depth without distorting screen height', () => {
  expect(laptopFootprintScale('330 × 226 × 18 mm')).toEqual([1, 1, 1]);
  expect(laptopFootprintScale('359.86 × 258.7 × 21.9–23.9 mm')[0]).toBeGreaterThan(1);
  expect(laptopFootprintScale('304.1 × 215 × 11.3 mm')[0]).toBeLessThan(1);
  expect(laptopFootprintScale('unavailable')).toEqual([1,1,1]);
});

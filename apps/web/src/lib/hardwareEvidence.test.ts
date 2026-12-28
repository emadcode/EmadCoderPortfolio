import { describe, expect, it } from 'vitest';
import { EGYPTIAN_MARKET_LAPTOPS } from '@emadcoder/shared';
import { HARDWARE_EVIDENCE } from './hardwareEvidence.js';
describe('hardware evidence catalog',()=>{
  it('covers every catalog model with direct https references',()=>{
    for(const laptop of EGYPTIAN_MARKET_LAPTOPS){
      const assets=HARDWARE_EVIDENCE[laptop.id];
      expect(assets?.length, laptop.id).toBeGreaterThan(0);
      expect(assets.every(a=>a.url.startsWith('https://')&&!!a.match&&!!a.provider)).toBe(true);
    }
  });
  it('does not conflate official 3D with downloadable OEM CAD',()=>{
    expect(HARDWARE_EVIDENCE['lap-latitude-5440'].filter(a=>a.kind==='oem-3d')).toHaveLength(2);
    expect(Object.values(HARDWARE_EVIDENCE).flat().filter(a=>a.kind==='oem-3d').every(a=>new URL(a.url).hostname==='www.dell.com')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { EGYPTIAN_MARKET_LAPTOPS } from '@emadcoder/shared';
import { getLaptopVisualProfile, matchesLaptopSearch } from './laptopVisuals.js';
describe('model-specific visual references and catalog search',()=>{
  it('covers every catalog id with geometry and wallpaper, retaining distinct form factors',()=>{
    const profiles=EGYPTIAN_MARKET_LAPTOPS.map(l=>getLaptopVisualProfile(l.id));
    expect(profiles.every(Boolean)).toBe(true);
    expect(new Set(profiles.map(p=>p.rear)).size).toBeGreaterThan(4);
    expect(getLaptopVisualProfile('lap-macbook-air-m3-13')?.camera).toBe('notch');
    expect(getLaptopVisualProfile('lap-loq-15irx9')?.rear).toBeGreaterThan(.1);
    expect(getLaptopVisualProfile('lap-thinkpad-e14-g5')?.trackpoint).toBe(true);
  });
  it('matches configurations and compact English/Arabic model queries without inventing a match',()=>{
    const loq=EGYPTIAN_MARKET_LAPTOPS.find(l=>l.id==='lap-loq-15irx9')!;
    expect(matchesLaptopSearch(loq,'RTX4060')).toBe(true);
    expect(matchesLaptopSearch(loq,'lenovo 15irx9')).toBe(true);
    expect(matchesLaptopSearch(loq,'٤٠٦٠')).toBe(true);
    expect(matchesLaptopSearch(loq,'rtx 9999')).toBe(false);
  });
});

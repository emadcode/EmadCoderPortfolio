import profiles from './laptopVisualProfiles.json';
import type { EgyptianLaptopProduct } from '@emadcoder/shared';

export type LaptopVisualProfile = (typeof profiles)[keyof typeof profiles];
export const laptopVisualProfiles: Record<string, LaptopVisualProfile> = profiles;

export function getLaptopVisualProfile(id: string) {
  return laptopVisualProfiles[id];
}

/** Matches multi-word model codes, hardware and region-specific configurations without invented aliases. */
export function matchesLaptopSearch(laptop: EgyptianLaptopProduct, query: string) {
  const normalize = (s: string) => s.toLowerCase().normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670]/g, '').replace(/[أإآ]/g, 'ا')
    .replace(/[٠-٩]/g, n => String(n.charCodeAt(0)-0x660))
    .replace(/[×–—_/-]/g, ' ').replace(/\s+/g, ' ').trim();
  const text = normalize([laptop.name, laptop.brand, laptop.modelNumber, laptop.category, laptop.condition,
    laptop.specs.cpu, laptop.specs.gpu, laptop.specs.ram, laptop.specs.storage, laptop.specs.display,
    laptop.chassisSpecs.ports, laptop.panelDetails, laptop.gpuTgp, laptop.identifierLabelAr,
    ...laptop.regionalConfigurations.flatMap(c=>[c.sku,c.cpu,c.gpu,c.ram,c.storage,c.display]),
    getLaptopVisualProfile(laptop.id)?.featureAr, getLaptopVisualProfile(laptop.id)?.featureEn,
  ].filter(Boolean).join(' '));
  const terms = normalize(query).split(' ').filter(Boolean);
  return terms.every(term => text.includes(term) || text.replace(/\s/g,'').includes(term));
}

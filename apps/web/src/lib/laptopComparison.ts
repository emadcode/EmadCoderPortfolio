import type { EgyptianLaptopProduct } from '@emadcoder/shared';

export function selectedLaptopConfig(laptop: EgyptianLaptopProduct, index?: number) {
  return laptop.regionalConfigurations[index ?? 0] ?? laptop.regionalConfigurations[0];
}

export function capacityGb(value: string): number | null {
  const match = value.match(/(\d+(?:\.\d+)?)\s*(GB|TB)\b/i);
  return match ? Number(match[1]) * (match[2].toUpperCase() === 'TB' ? 1000 : 1) : null;
}

export function numericSpec(value: string, unit: 'kg' | 'Wh'): number | null {
  const match = value.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*' + unit + '\\b', 'i'));
  return match ? Number(match[1]) : null;
}

/** Only compare direct quantities for the selected configuration; do not imply measured performance. */
export function compareLaptopFacts(laptops: EgyptianLaptopProduct[], indexes: Record<string, number>) {
  const measures = [
    { key: 'memory', en: 'Most RAM', ar: 'أكبر ذاكرة', unit: 'GB', value: (l: EgyptianLaptopProduct) => capacityGb(selectedLaptopConfig(l, indexes[l.id])?.ram || l.specs.ram), min: false },
    { key: 'storage', en: 'Most storage', ar: 'أكبر تخزين', unit: 'GB', value: (l: EgyptianLaptopProduct) => capacityGb(selectedLaptopConfig(l, indexes[l.id])?.storage || l.specs.storage), min: false },
    { key: 'weight', en: 'Lowest listed weight', ar: 'أقل وزن مُعلن', unit: 'kg', value: (l: EgyptianLaptopProduct) => numericSpec(l.chassisSpecs.weight, 'kg'), min: true },
    { key: 'battery', en: 'Largest battery capacity', ar: 'أكبر سعة بطارية', unit: 'Wh', value: (l: EgyptianLaptopProduct) => numericSpec(selectedLaptopConfig(l, indexes[l.id])?.battery || l.specs.battery, 'Wh'), min: false },
  ];
  return measures.map(m => {
    const known = laptops.map(l => ({ laptop: l, value: m.value(l) })).filter((v): v is { laptop: EgyptianLaptopProduct; value: number } => v.value !== null && v.value > 0);
    // No claim of a winner if any compared device lacks the required evidence.
    const best = known.length === laptops.length && known.length > 1
      ? (m.min ? Math.min(...known.map(k => k.value)) : Math.max(...known.map(k => k.value))) : null;
    return { ...m, best, winners: best === null ? [] : known.filter(k => k.value === best).map(k => k.laptop.name) };
  });
}

export function matchesVerifiedBudget(laptop: EgyptianLaptopProduct, max: number, includeUnknown: boolean): boolean {
  if (!Number.isFinite(max) || max <= 0) return true;
  const price = laptop.lowestVerifiedPriceEgp;
  return typeof price === 'number' && Number.isFinite(price) && price > 0 ? price <= max : includeUnknown;
}

/** The market feed is indexed by laptop model, not arbitrary regional variants. */
export function hasMatchingPriceIdentifier(laptop: EgyptianLaptopProduct, configIndex?: number): boolean {
  const config = selectedLaptopConfig(laptop, configIndex);
  return !config || config.sku === laptop.modelNumber;
}
